// Optional integration check. Build the site first, run from backend/ and
// leave port 4180 free. All traffic stays inside the test or on loopback.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { resolve, sep } from 'node:path'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { prepareAction } from '../src/actions.ts'
import { DAILY_BUDGET, MICRO, defaultModel, estimate } from '../src/neurons.ts'
import { rewriteModel } from '../src/rewrite.ts'
import { budgetDay } from '../src/usage.ts'
import { credential, ledgerFor, meter, sandbox } from './worker-fixture.mjs'

const pages = process.env.TEST_PAGES === '1'
const appOrigin = pages ? 'https://resumesuper.github.io' : 'http://127.0.0.1:4180'
const api = pages ? 'https://resumesuper-api.resumesuper.workers.dev' : 'http://127.0.0.1:18787'
const short = 'I helped customers find products and also restocked 12 shelves before closing.'
const full = 'During the summer holidays at a neighborhood store, ' + short
const revised = 'Helped customers find products and restocked 12 shelves before closing.'

function hold(bullet) {
  const { read, ...input } = prepareAction('/v1/rewrite', {
    language: 'en',
    consent: true,
    retry: true,
    bullet,
    requirement: '',
  })
  return estimate(rewriteModel, input)
}

async function editor(t) {
  if (!pages) {
    const server = await preview({
      root: '..',
      build: { outDir: 'tmp/browser-build' },
      preview: { host: '127.0.0.1', port: 4180, strictPort: true },
    })
    t.after(() => server.close())
  }
  const { mf, status, calls, outputs, usages } = await sandbox(t, { appOrigin })
  const token = await credential('fictional-writer')
  assert.equal((await status(token)).status, 200)
  const db = await ledgerFor(mf)
  const browser = await chromium.launch({
    channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  })
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: appOrigin, offline: pages, serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  const codes = []
  await page.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin === appOrigin) {
      if (!pages) return route.continue()
      const root = resolve('../tmp/pages')
      const file = resolve(
        root,
        '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''),
      )
      assert.ok(file.startsWith(root + sep))
      assert.equal(req.method(), 'GET')
      return route.fulfill({ path: file })
    }
    if (url.href === 'https://accounts.google.com/gsi/client') {
      // Preserve the actual cross-origin frame, CSP and postMessage handshake.
      // Only the Google library and its test identity are simulated here.
      return route.fulfill({
        contentType: 'application/javascript',
        body: `
       let verify
       window.google={accounts:{id:{
        initialize:options=>{verify=options.callback},
        renderButton:parent=>{
         const b=document.createElement('button')
         b.textContent='Test login'
         b.onclick=()=>verify({credential:${JSON.stringify(token)}})
         parent.append(b)
        }
       }}}
      `,
      })
    }
    if (url.origin !== api) return route.abort()
    const headers = await req.allHeaders()
    // Playwright can intercept navigation before Chromium attaches Fetch
    // Metadata. Model the omitted browser header only for a child document.
    if (req.isNavigationRequest() && req.frame().parentFrame()) headers['sec-fetch-dest'] ??= 'iframe'
    const response = await mf.dispatchFetch(url.href, {
      method: req.method(),
      headers,
      body: req.postDataBuffer() ?? undefined,
    })
    if (req.method() === 'POST') codes.push(response.status)
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: Buffer.from(await response.arrayBuffer()),
    })
  })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = page.locator('#resume [data-kind=work] .bullet .body').first()
  return { page, line, db, mf, status, token, outputs, usages, codes, calls }
}

test('browser → Worker → SQLite handles the last shared reservation, an oversized edit and a funded retry', async (t) => {
  const { page, line, db, mf, status, token, outputs, usages, codes, calls } = await editor(t)
  const { BUDGET } = await mf.getBindings('resumesuper-ai')
  const ledger = BUDGET.getByName(budgetDay())
  const other = 'e'.repeat(64)
  const key = randomUUID()
  const large = hold(full)
  const small = hold(short)
  assert.ok(large > small)
  // Simulate one busy day and a concurrent account holding the rest.
  await db.exec('UPDATE meter SET starts = 800, cost = ? WHERE id = 1', DAILY_BUDGET - large)
  assert.equal((await ledger.reserve(other, key, large)).blocked, 'global_limit')
  await line.fill(full)
  await page.locator('#resume [data-kind=work] [data-action=line-menu]').first().press('Enter')
  await page.locator('dialog[open] [data-action=rewrite]').press('Enter')
  const box = page.locator('#ai-rewrite')
  await page.frameLocator('.ai-auth iframe').getByRole('button').press('Enter')
  const message = box.locator('.ai-status')
  await expect(message).toContainText('shared daily AI budget is fully in use')
  await expect(box.locator('[data-generate]')).toBeHidden()
  assert.equal(calls.length, 0)

  await ledger.settle(other, key, { retry: false, success: true, measured: large - small })
  await box.locator('[data-balance]').click()
  await expect(message).toContainText('3 of 3 credits left')
  const consent = box.locator('[data-consent]')
  const generate = box.locator('[data-generate]')
  await consent.check()
  await generate.click()
  await expect(message).toContainText('No credit was used')
  await expect(consent).not.toBeChecked()
  await expect(page.locator('[data-account]')).toContainText('3/3')
  assert.equal(calls.length, 0)
  assert.deepEqual(codes, [429])
  assert.deepEqual(await meter(db), { starts: 801, cost: DAILY_BUDGET - small })

  // The shorter redacted input now fits exactly. Its actual usage leaves room
  // for the retry. One valid proposal costs one credit across both calls.
  await box.locator('[data-bullet]').fill(short)
  outputs.push(
    JSON.stringify({ rewrite: 'Helped customers restock 999 shelves.' }),
    JSON.stringify({ rewrite: revised }),
  )
  usages.push({ neurons: 7.125 }, { neurons: 1.625 })
  await consent.check()
  await generate.click()
  await expect(box.locator('[data-after]')).toHaveValue(revised)
  await expect(page.locator('[data-account]')).toContainText('2/3')
  assert.deepEqual(codes, [429, 200])
  assert.deepEqual(
    calls.map((call) => call.model),
    [rewriteModel, defaultModel],
  )
  assert.equal(calls[0].input.messages[1].content, calls[1].input.messages[1].content)
  assert.ok(!JSON.stringify(calls).includes('summer holidays'))
  assert.deepEqual(await meter(db), { starts: 803, cost: DAILY_BUDGET - small + 8.75 * MICRO })
  await box.locator('[data-keep]').click()
  await expect(line).toHaveText(full)
  assert.equal((await status(token)).data.remaining, 2)
})

test('approved job import through signed analysis and rewrite to an independent standard PDF', async (t) => {
  const { page, line, db, status, token, outputs, usages, codes, calls } = await editor(t)
  const id = '12345678-1234-4000-a000-000000000001'
  const quote = 'Layanan pelanggan wajib.'
  let lookups = 0
  await page.route('https://api.lever.co/v0/postings/demo/' + id + '?mode=json', (route) => {
    lookups++
    return route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        id,
        text: 'Counter assistant',
        descriptionPlain: quote,
        additionalPlain: 'Submit a PDF with subject KIOSK-18.',
      },
    })
  })
  await page.locator('#resume .fullName').fill('Fictional Writer')
  await line.fill(short)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=ai-tailor]').press('Enter')
  const flow = page.locator('#tailor-copy')
  await flow.locator('#tailor-post').fill('https://jobs.lever.co/demo/' + id + '?ref=ignored')
  assert.equal(lookups, 0)
  await flow.locator('[data-load]').click()
  await flow.locator('[data-use]').click()
  assert.equal(lookups, 1)
  await flow.locator('[data-analysis-help] summary').click()
  const analyze = flow.locator('[data-job-ai]')
  await analyze.locator('.ai-start').click()
  await analyze.locator('textarea').fill(quote)
  await page.frameLocator('.ai-auth iframe').getByRole('button').press('Enter')
  assert.equal(calls.length, 0)
  outputs.push(
    JSON.stringify([
      { source: '1', level: 'unclear', english: 'Customer service', indonesian: 'Melayani pelanggan' },
    ]),
    JSON.stringify({ rewrite: revised }),
  )
  usages.push({ neurons: 0.5 }, { neurons: 6.25 })
  await analyze.locator('[data-generate]').click()
  await expect(flow.locator('[data-results] article[data-level=required] blockquote')).toHaveText(short)
  assert.equal((await status(token)).data.remaining, 2)
  assert.ok(!JSON.stringify(calls).includes('12 shelves'))
  await flow.locator('[data-rewrite]').click()
  const edit = page.locator('#ai-rewrite')
  await expect(edit.locator('[data-requirement]')).toHaveValue(quote)
  await edit.locator('[data-consent]').check()
  await edit.locator('[data-generate]').click()
  await expect(edit.locator('[data-after]')).toHaveValue(revised)
  await edit.locator('[data-apply]').click()
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-directions]')).toContainText('KIOSK-18')
  await flow.locator('[data-name] input').fill('Counter application')
  await flow.locator('[data-standard]').check()
  const [pdf] = await Promise.all([page.waitForEvent('download'), flow.locator('[data-pdf]').click()])
  const file = await getDocument({ data: new Uint8Array(await readFile(await pdf.path())) }).promise
  const text = (await (await file.getPage(1)).getTextContent()).items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  assert.ok(text.includes(revised))
  assert.doesNotMatch(text, /KIOSK-18|Layanan pelanggan|I helped customers/)
  assert.deepEqual(codes, [200, 200])
  assert.equal((await status(token)).data.remaining, 1)
  assert.deepEqual(await meter(db), { starts: 2, cost: 6.75 * MICRO })
  assert.doesNotMatch(JSON.stringify(calls), /Fictional Writer|KIOSK-18|Counter assistant|jobs\.lever\.co/)
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('.doc-main').filter({ hasText: 'My Resume' }).click()
  await expect(line).toHaveText(short)
})

test('a consented comparison maps selected evidence back to a private edit and a separate PDF', async (t) => {
  const { page, line, db, status, token, outputs, usages, codes, calls } = await editor(t)
  const requirements = ['Customer service required.', 'Bookkeeping skills required.']
  const direction = 'Submit a PDF with subject TEST-2.'
  const other = 'Packed cartons for delivery.'
  const approved = 'I helped customers find products.'
  const bullets = page.locator('#resume [data-kind=work] .bullet .body')
  const submitted = []
  page.on('request', (r) => {
    if (r.url() === api + '/v1/tailor' && r.method() === 'POST') submitted.push(r.postDataJSON())
  })
  await page.locator('#resume .fullName').fill('Fictional Writer')
  await page.locator('#resume .email').fill('writer@example.org')
  await line.fill(other)
  await line.press('End')
  await line.press('Enter')
  await bullets.nth(1).fill(short)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=ai-tailor]').press('Enter')
  const flow = page.locator('#tailor-copy')
  await flow.locator('#tailor-post').fill([...requirements, direction].join('\n'))
  await flow.locator('[data-compare]').click()
  const context = flow.locator('[data-context-ai]')
  await context.locator('.ai-start').click()
  await expect(context.locator('[data-context-requirement]')).toHaveCount(2)
  const examples = context.locator('[data-context-example]')
  await expect(examples).toHaveCount(2)
  await expect(examples.first()).toHaveValue(other)
  await expect(examples.last()).toHaveValue(short)
  await context.getByRole('checkbox', { name: /^Example 1\b/ }).uncheck()
  await page.frameLocator('[data-context-ai] .ai-auth iframe').getByRole('button').press('Enter')
  const consent = context.locator('[data-context-consent]')
  const generate = context.locator('[data-generate]')
  await expect(generate).toBeVisible()
  await expect(generate).toBeDisabled()
  await consent.check()
  await examples.last().fill(approved)
  await expect(consent).not.toBeChecked()
  await expect(generate).toBeDisabled()
  assert.deepEqual(submitted, [])
  assert.equal(calls.length, 0)

  // The first (and only) submitted example belongs to the second original bullet.
  outputs.push(
    JSON.stringify([
      { task: '1', line: '1', verdict: 'direct' },
      { task: '2', line: '0', verdict: 'unrelated' },
    ]),
  )
  usages.push({ neurons: 2.25 })
  await consent.check()
  await generate.click()
  const cards = flow.locator('[data-results] article')
  const match = cards.filter({ hasText: requirements[0] })
  const gap = cards.filter({ hasText: requirements[1] })
  await expect(match.locator('[data-context-verdict="match"]')).toBeVisible()
  await expect(gap.locator('[data-context-verdict="gap"]')).toBeVisible()
  await expect(match.locator('blockquote')).toHaveText(short)
  assert.deepEqual(submitted, [{ consent: true, language: 'en', requirements, examples: [approved] }])
  assert.equal(calls.length, 1)
  const prompt = JSON.stringify(calls[0].input.messages)
  for (const text of [...requirements, approved]) assert.ok(prompt.includes(text))
  assert.doesNotMatch(prompt, /Fictional Writer|writer@example|Packed cartons|12 shelves|TEST-2|Submit a PDF/)
  await expect(match.locator('[data-edit]')).toBeDisabled()
  await match.locator('[data-check-match] input').check()
  await match.locator('[data-edit]').click()
  const edit = page.locator('#ai-rewrite')
  await expect(edit.locator('[data-before]')).toHaveText(short)
  await edit.locator('[data-after]').fill(revised)
  await edit.locator('[data-apply]').click()
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-directions]')).toContainText(direction)
  await expect(flow.locator('[data-comparison] blockquote')).toHaveText(revised)
  await flow.locator('[data-name] input').fill('Service application')
  await expect(flow.locator('[name=copy-layout]').first()).toBeChecked()
  const [pdf] = await Promise.all([page.waitForEvent('download'), flow.locator('[data-pdf]').click()])
  const file = await getDocument({ data: new Uint8Array(await readFile(await pdf.path())) }).promise
  const text = (await (await file.getPage(1)).getTextContent()).items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  assert.ok(text.includes(other))
  assert.ok(text.includes(revised))
  assert.doesNotMatch(text, /TEST-2|Bookkeeping skills|Customer service required|I helped customers/)
  assert.deepEqual(codes, [200])
  assert.equal((await status(token)).data.remaining, 2)
  assert.deepEqual(await meter(db), { starts: 1, cost: 2.25 * MICRO })
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('.doc-main').filter({ hasText: 'My Resume' }).click()
  await expect(bullets).toHaveText([other, short])
})
