import { expect, test, type Page } from '@playwright/test'
import { makeDraft } from '../src/backup'
import { createResume, entry, section } from '../src/model'
import { mockAI, signInAI } from './ai-mock'

async function compare(page: Page) {
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  return page.locator('#job-description')
}

test('the local comparison separates roles, recognizes bilingual conditions and never uses a title or negation as evidence', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.role').fill('SQL Developer')
  const line = page.locator('.bullet .body').first()
  await line.fill('I have never used SQL.')
  const input = await compare(page)
  await input.fill(
    'Role: Analyst\nSQL required. Excel preferred.\nRole: Clerk\nOrder processing required.\nRole: Designer\nPortfolio in PDF.\nRole: Engineer\nC++ required.',
  )
  const select = page.locator('[data-job-scope] select')
  await input.press('Control+Enter')
  await expect(select).toBeFocused()
  await select.selectOption({ label: 'Analyst' })
  await page.locator('#job-compare').click()
  const results = page.locator('[data-job-local]')
  await expect(results.locator('[data-level=required]')).toContainText('SQL required.')
  await expect(results.locator('[data-level=preferred]')).toContainText('Excel preferred.')
  await expect(results).not.toContainText(/processing|Portfolio|Engineer/)
  await expect(results.locator('.tailor-line')).toHaveCount(0)
  await select.selectOption({ label: 'Designer' })
  await expect(page.locator('#job-results')).toBeHidden()
  await page.locator('#job-compare').click()
  await expect(results.locator('[data-level=instruction]')).toContainText('Portfolio in PDF.')
  await input.fill('SQL diutamakan. Excel wajib. D3 atau S1.')
  await input.press('Control+Enter')
  await expect(results.locator('[data-level=required]')).toContainText('Excel wajib.')
  await expect(results.locator('[data-level=preferred]')).toContainText('SQL diutamakan.')
  await expect(results.locator('[data-level=alternative]')).toContainText('D3 atau S1.')
  await page.keyboard.press('Escape')
  await expect(line).toHaveText('I have never used SQL.')
})

async function profile(page: Page) {
  const data = createResume(false)
  data.name = 'Shop profile'
  data.profile.fullName = 'Raisa Putri'
  data.profile.role = 'Order processing'
  const shop = entry('work', 'Assistant', 'Family store', '', '', [
    'Menerima pesanan melalui WhatsApp.',
    'Packed boxes.',
  ])
  shop.format = { '0': [{ start: 0, end: 8, bold: true }] }
  data.sections = [
    section('work', shop, {
      ...entry('work', 'Hidden job', '', '', '', ['Took orders for the mayor.']),
      hidden: true,
    }),
    section('skills', entry('skills', '', '', '', '', ['Cash handling, Excel'])),
  ]
  const draft = makeDraft(data)
  draft.revision = 1
  await page.goto('/dashboard/')
  await expect(page.locator('#dashboard')).toBeVisible()
  await page.evaluate(
    (draft) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction(['drafts', 'meta'], 'readwrite')
          tx.objectStore('drafts').add(draft)
          tx.objectStore('meta').put(draft.id, 'profile-id')
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error)
        }
      }),
    draft,
  )
  await page.reload()
  await page.locator('[data-action=profile]:visible').first().click()
  await page.locator('.career-match summary').press('Enter')
  return page.locator('.career-match > label textarea')
}

test('a profile previews exclusions, can keep a related line, undo and preserve selection through design', async ({
  page,
}) => {
  const input = await profile(page)
  const text = 'Order processing required. Cash handling preferred.'
  await input.fill(text)
  await page.locator('[data-find]').press('Enter')
  const card = page.locator('[data-job-local] [data-level=required]')
  await expect(card).toContainText('Menerima pesanan melalui WhatsApp.')
  await expect(card).not.toContainText('mayor')
  const plan = page.locator('[data-exclusions]')
  await expect(plan).toContainText('WhatsApp')
  await card.getByRole('button', { name: 'Keep line' }).press('Enter')
  await expect(plan).not.toContainText('WhatsApp')
  await expect(plan).toContainText('Packed boxes')
  await page.locator('[data-only]').press('Enter')
  const paper = page.locator('.career-paper')
  await expect(paper).toContainText('WhatsApp')
  await expect(paper).not.toContainText('Packed boxes')
  await page.locator('[data-undo-filter]').press('Enter')
  await expect(paper).toContainText('Packed boxes')
  await page.locator('[data-only]').press('Enter')
  await page.locator('[data-design]').click()
  await page.locator('.studio [data-return]').click()
  await expect(input).toHaveValue(text)
  await expect(paper).not.toContainText('Packed boxes')
  await page.locator('[data-copy]').click()
  await expect(page.locator('#resume')).toContainText('WhatsApp')
  await expect(page.locator('#resume')).not.toContainText(/Packed boxes|mayor|preferred/)
})

test('signed-in analysis sends only the chosen job excerpt, then reviews evidence locally before offering tools', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = page.locator('.bullet .body').first()
  await line.fill('Took orders via WhatsApp.')
  const input = await compare(page)
  const excerpt = 'Role: Shop assistant\nOrder processing required.'
  await input.fill(excerpt + '\nRole: Guide\nPublic speaking required.')
  await page.locator('[data-job-scope] select').selectOption({ label: 'Shop assistant' })
  await page.getByRole('button', { name: 'Analyze requirements with AI' }).click()
  await signInAI(page)
  expect(calls).toEqual([])
  await page.getByRole('button', { name: 'Analyze excerpt · 1 credit' }).click()
  const card = page.locator('[data-job-ai] .tailor-card')
  await expect(card).toContainText('Took orders via WhatsApp.')
  expect(calls).toEqual([{ language: 'en', excerpt }])
  await expect(card).toContainText('Does this example show order processing?')
  await expect(card.getByRole('button')).toHaveCount(2)
  await card.getByRole('button', { name: 'Skip' }).click()
  await expect(card).not.toContainText('WhatsApp')
  await card.getByRole('button', { name: 'Undo skip' }).press('Enter')
  const match = card.getByRole('button', { name: 'Yes, it matches' })
  await expect(match).toBeFocused()
  await match.press('Enter')
  await expect(card.getByRole('button', { name: 'Watch with Smart Fit' })).toBeVisible()
  await expect(card.getByRole('button', { name: 'Rewrite with AI' })).toBeVisible()
  await expect(page.locator('#fit-status')).toHaveCount(0)
  await input.fill('Another role')
  await expect(card).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(line).toHaveText('Took orders via WhatsApp.')
  expect(calls).toHaveLength(1)
})

test('an expired sign-in preserves redactions and never resends the excerpt automatically', async ({
  page,
}) => {
  const calls = await mockAI(page, { status: 401 })
  await page.goto('/editor/?example=1')
  // Review exists in the static shell before it can receive keyboard events.
  await expect(page.locator('.review-btn')).toBeVisible()
  const input = await compare(page)
  await input.fill('Contact Mira. Order processing required.')
  const open = page.getByRole('button', { name: 'Analyze requirements with AI' })
  const excerpt = page.locator('[data-job-ai] textarea')
  await open.click()
  await excerpt.fill('Order processing required.')
  await signInAI(page)
  await page.locator('[data-generate]').click()
  await expect(page.locator('.ai-signed-out')).toContainText('Sign in again')
  await open.click()
  await expect(excerpt).toHaveValue('Order processing required.')
  await signInAI(page)
  await expect(page.locator('[data-generate]')).toBeEnabled()
  expect(calls).toEqual([{ language: 'en', excerpt: 'Order processing required.' }])
  await expect(input).toHaveValue('Contact Mira. Order processing required.')
})

test('a long Greenhouse posting stays intact, shares only a highlighted passage and discards a stale import', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const input = await profile(page)
  const endpoint = 'https://boards-api.greenhouse.io/v1/boards/example/jobs/123456'
  const excerpt = 'Order processing required.'
  const content = 'About the role. '.repeat(2200) + excerpt
  let unblock!: () => void
  const pending = new Promise<void>((resolve) => {
    unblock = resolve
  })
  let requestCount = 0
  await page.route(endpoint, async (route) => {
    if (++requestCount > 1) await pending
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { id: 123456, title: 'Order clerk', content },
    })
  })
  const load = async () => {
    await page.getByRole('button', { name: 'Import job link' }).click()
    await page
      .getByLabel('Public job link')
      .fill('https://job-boards.greenhouse.io/example/jobs/123456?source=discard')
    await page.getByRole('button', { name: 'Load job' }).click()
  }
  await load()
  await page.getByRole('button', { name: 'Use this posting' }).click()
  await expect(input).toHaveValue('Order clerk\n' + content)
  await input.evaluate(
    (field: HTMLTextAreaElement, n) => field.setSelectionRange(field.value.length - n, field.value.length),
    excerpt.length,
  )
  await page.getByRole('button', { name: 'Use selected text' }).click()
  await page.getByRole('button', { name: 'Analyze requirements with AI' }).click()
  await expect(page.locator('[data-job-ai] textarea')).toHaveValue(excerpt)
  await signInAI(page)
  expect(calls).toEqual([])
  await page.locator('[data-generate]').click()
  await expect(page.locator('[data-job-ai] .tailor-line')).toContainText('WhatsApp')
  expect(calls).toEqual([{ language: 'en', excerpt }])
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await expect(input).toHaveValue('Order clerk\n' + content)
  try {
    await load()
    await expect.poll(() => requestCount).toBe(2)
    await input.fill('Use the newer posting.')
  } finally {
    unblock()
  }
  await expect(page.locator('.job-import input')).toHaveCount(0)
  await expect(input).toHaveValue('Use the newer posting.')
  expect(calls).toHaveLength(1)
})
