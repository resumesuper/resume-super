import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'
import { mockAI, signInAI } from './ai-mock'

const before =
  'I was responsible for checking 24 orders every morning and recording changes in a spreadsheet.'
const after = 'Checked 24 orders each morning and recorded changes in a spreadsheet.'
const quote = 'Order processing required.'
const line = (page: Page) => page.locator('#resume [data-kind=work] .bullet .body').first()
const box = (page: Page) => page.locator('#tailor-copy')
const rows = (page: Page) => box(page).locator('[data-results] article')
async function prepare(page: Page) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('#resume .fullName').fill('Ari Example')
  await page.locator('#resume .email').fill('ari@example.org')
  await line(page).fill(before)
  await expect(page.locator('#status')).toHaveText('Saved locally')
}
async function local(page: Page) {
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=ai-tailor]').press('Enter')
  await box(page)
    .locator('#tailor-post')
    .fill(quote + '\nSubmit a PDF.')
  await box(page).locator('#tailor-post').press('Control+Enter')
  await expect(rows(page).first().locator('blockquote')).toHaveText(before)
}
async function manual(page: Page, next = after) {
  await rows(page).first().locator('[data-edit]').click()
  const edit = page.locator('#ai-rewrite')
  await expect(edit.locator('iframe')).toHaveCount(0)
  await expect(edit.locator('[data-apply]')).toHaveText(/Use in copy|Pakai untuk latihan|Pakai di salinan/)
  await edit.locator('[data-after]').fill(next)
  await edit.locator('[data-apply]').click()
  await expect(rows(page).first().locator('blockquote')).toHaveText(next)
}

test('homepage to Greenhouse, redacted analysis, approved rewrite and PDF copy keep the master intact', async ({
  page,
}) => {
  const calls = await mockAI(page, { rewrite: after })
  const jobs: string[] = []
  await page.route('https://boards-api.greenhouse.io/**', async (route) => {
    jobs.push(route.request().url())
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { id: 76543, title: 'Clerk', content: '&lt;p&gt;' + quote + '&lt;/p&gt;' },
    })
  })
  await prepare(page)
  await line(page).selectText()
  await page.keyboard.press('Control+b')
  await expect(line(page).locator('strong')).toHaveText(before)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.goto('/')
  await page.locator('.tailor-links a[href*="tailor=1"]').click()
  const flow = box(page)
  await expect(flow).toBeVisible()
  await expect(flow.locator('#tailor-title')).toHaveText('Tailor my resume')
  await expect(page).toHaveURL(/\/dashboard\/$/)
  await expect(flow.locator('[data-source] option:checked')).toHaveText('My Resume')
  await flow.getByRole('button', { name: 'Import job link' }).click()
  await flow
    .getByLabel('Public job link')
    .fill('https://job-boards.greenhouse.io/demo/jobs/76543?utm_campaign=do-not-keep')
  await flow.locator('[data-load]').click()
  await flow.locator('[data-use]').click()
  await expect(flow.locator('#tailor-post')).toHaveValue('Clerk\n' + quote)
  expect(jobs).toEqual(['https://boards-api.greenhouse.io/v1/boards/demo/jobs/76543'])
  await flow.locator('[data-analysis-help] summary').click()
  const ai = flow.locator('[data-job-ai]')
  await ai.locator('.ai-start').click()
  await ai.locator('textarea').fill(quote)
  await signInAI(page)
  expect(calls).toEqual([])
  await ai.locator('[data-generate]').click()
  await expect(flow.locator('[data-summary]')).toContainText('Job analysis · 1 credit used')
  await expect(rows(page).locator('h4')).toHaveText(quote)
  await expect(rows(page).locator('blockquote')).toHaveText(before)
  await rows(page).locator('[data-rewrite]').click()
  const edit = page.locator('#ai-rewrite')
  await expect(edit.locator('[data-requirement]')).toHaveValue(quote)
  await expect(edit.locator('[data-bullet]')).toHaveValue(before)
  await expect(edit.locator('[data-consent]')).not.toBeChecked()
  await edit.locator('[data-consent]').check()
  await edit.locator('[data-generate]').click()
  await expect(edit.locator('[data-after]')).toHaveValue(after)
  await expect(edit.locator('[data-apply]')).toHaveText('Use in copy')
  await edit.locator('[data-apply]').click()
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-comparison] p')).toHaveText(before)
  await expect(flow.locator('[data-comparison] blockquote')).toHaveText(after)
  await flow.locator('[data-name] input').fill('Clerk application')
  expect(calls).toEqual([
    { language: 'en', excerpt: quote },
    { language: 'en', bullet: before, requirement: quote, consent: true, retry: true },
  ])
  await expect(page.locator('.doc-main')).toHaveCount(1)
  const [pdf] = await Promise.all([page.waitForEvent('download'), flow.locator('[data-pdf]').click()])
  const doc = await getDocument({ data: new Uint8Array(await readFile(await pdf.path())) }).promise
  const content = await (await doc.getPage(1)).getTextContent()
  const text = content.items
    .map((i) => ('str' in i ? i.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  expect(text).toContain('Checked 24 orders each morning')
  expect(text).not.toContain('Order processing required')
  await expect(page.locator('#doc-title')).toHaveText('Clerk application')
  await expect(line(page).locator('strong')).toHaveText(after)
  await expect(page.locator('[data-account]')).toContainText('1/3')
  await expect(flow).toHaveCount(0)
  await page.locator('[data-action=library]:visible').first().click()
  await expect(page.locator('.doc-main')).toHaveCount(2)
  await page.locator('.doc-main').filter({ hasText: 'My Resume' }).click()
  await expect(line(page).locator('strong')).toHaveText(before)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(quote)
})
test('guest edits are provisional, reversible, keyboard accessible and never sent', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('http') && new URL(req.url()).port !== '4180') requests.push(req.url())
  })
  await prepare(page)
  await page.setViewportSize({ width: 375, height: 667 })
  await local(page)
  const first = rows(page).first()
  await expect(first.locator('blockquote')).toBeInViewport({ ratio: 0.95 })
  await expect(first.locator('[data-edit]')).toBeInViewport({ ratio: 0.95 })
  await expect(first.locator('[data-edit]')).toHaveClass(/ui-primary/)
  await expect(box(page).locator('[data-review]')).toHaveText('Review unchanged copy')
  await expect(box(page).locator('[data-review]')).not.toHaveClass(/ui-primary/)
  await expect(rows(page).last().locator('[data-rewrite]')).toHaveCount(0)
  await manual(page)
  await expect(box(page).locator('[data-review]')).toHaveText('Review 1 change')
  await expect(box(page).locator('[data-review]')).toBeInViewport({ ratio: 0.95 })
  await expect(line(page)).toHaveText(before)
  await page.keyboard.press('Escape')
  await box(page).locator('[data-stay]').press('Enter')
  await box(page).locator('[data-review]').press('Enter')
  await box(page).getByRole('button', { name: 'Keep original' }).click()
  await expect(box(page).locator('[data-comparison] article')).toHaveCount(0)
  await box(page).locator('[data-back]').click()
  await manual(page)
  await box(page).locator('[data-next]').press('Enter')
  await box(page).locator('[data-create]').press('Enter')
  await expect(line(page)).toHaveText(after)
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.reload()
  await expect(line(page)).toHaveText(after)
  expect(requests).toEqual([])
})
test('failed generation can continue with private edits and discard without writing a copy', async ({
  page,
}) => {
  const calls = await mockAI(page, { status: 503 })
  await prepare(page)
  await local(page)
  await rows(page).first().locator('[data-rewrite]').click()
  await signInAI(page)
  const edit = page.locator('#ai-rewrite')
  await edit.locator('[data-consent]').check()
  await edit.locator('[data-generate]').click()
  await expect(edit.locator('.ai-status')).toContainText('unavailable')
  await edit.locator('[data-manual]').click()
  await edit.locator('[data-after]').fill('Edited privately.')
  await edit.locator('[data-apply]').click()
  await page.keyboard.press('Escape')
  await box(page).locator('[data-leave]').click()
  await expect(line(page)).toHaveText(before)
  await page.locator('[data-action=library]:visible').first().click()
  await expect(page.locator('.doc-main')).toHaveCount(1)
  expect(calls).toHaveLength(1)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(
    'Edited privately',
  )
})
test('Back keeps the selected role and redactions, and reopening a result uses no extra attempt', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await prepare(page)
  await local(page)
  const flow = box(page)
  await flow.locator('[data-back-job]').click()
  await flow
    .locator('#tailor-post')
    .fill('Role: Clerk\nContact Mira.\n' + quote + '\nRole: Designer\nMake posters.')
  const role = flow.locator('[data-job-scope] select')
  await role.selectOption({ index: 1 })
  await flow.locator('[data-analysis-help] summary').click()
  const ai = flow.locator('[data-job-ai]')
  await ai.locator('.ai-start').click()
  await ai.locator('textarea').fill(quote)
  await signInAI(page)
  await ai.locator('[data-generate]').click()
  await expect(rows(page).locator('h4')).toHaveText(quote)
  await flow.locator('[data-back-job]').click()
  await expect(ai.locator('textarea')).toHaveValue(quote)
  await expect(role.locator('option:checked')).toContainText('Clerk')
  await ai.getByRole('button', { name: 'Review these suggestions again' }).click()
  await expect(rows(page).locator('h4')).toHaveText(quote)
  await manual(page)
  await rows(page).locator('[data-rewrite]').click()
  await page.locator('#ai-rewrite [data-logout]').click()
  await expect(page.locator('#ai-rewrite')).toHaveCount(0)
  await expect(flow.locator('[data-comparison] blockquote')).toHaveText(after)
  await flow.locator('[data-back]').click()
  await flow.locator('[data-back-job]').click()
  await flow.locator('[data-leave]').click()
  await expect(ai.locator('.ai-out')).toHaveCount(0)
  await ai.locator('.ai-start').click()
  await expect(ai.locator('textarea')).toHaveValue(quote)
  expect(calls).toEqual([{ language: 'en', excerpt: quote }])
})

test('browser Back waits for discard confirmation before leaving the source document', async ({ page }) => {
  await prepare(page)
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('.doc-main').click()
  await expect(line(page)).toHaveText(before)
  await local(page)
  await manual(page)
  await page.goBack()
  await expect(box(page).locator('[data-stay]')).toBeVisible()
  await expect(page).toHaveURL(/\/editor\/$/)
  await box(page).locator('[data-stay]').click()
  await expect(rows(page).first().locator('blockquote')).toHaveText(after)
  await page.keyboard.press('Escape')
  await box(page).locator('[data-leave]').click()
  await expect(line(page)).toHaveText(before)
  await page.goBack()
  await expect(page.locator('.doc-main')).toHaveCount(1)
})

test('practice can be left for an import or a blank resume without creating a sample draft', async ({
  page,
}) => {
  await page.goto('/dashboard/?tailor=1')
  await box(page).locator('[data-new=import-file]').click()
  await expect(box(page)).toHaveCount(0)
  await expect(page.locator('dialog[open]')).toContainText(/PDF|Word/)
  await page.keyboard.press('Escape')
  await page.locator('#dashboard [data-action=ai-tailor]').click()
  await box(page).locator('[data-new=new]').click()
  await expect(box(page)).toHaveCount(0)
  await expect(page.locator('dialog[open]')).toBeVisible()
  await expect(page.locator('.doc-main')).toHaveCount(0)
})

test('an edit in another tab blocks copying the outdated revision', async ({ page, context }) => {
  await prepare(page)
  await local(page)
  await manual(page)
  const other = await context.newPage()
  await other.goto('/editor/')
  await line(other).fill('Updated in a different tab.')
  await expect(other.locator('#status')).toHaveText('Saved locally')
  await box(page).locator('[data-review]').click()
  await box(page).locator('[data-create]').click()
  await expect(box(page).locator('[data-error]')).toContainText('another tab')
  await expect(box(page).locator('[data-comparison]')).toContainText(after)
  await other.locator('[data-action=library]:visible').first().click()
  await expect(other.locator('.doc-main')).toHaveCount(1)
})
test('Indonesian phone practice clears on exit and never creates a document', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/?tailor=1')
  const flow = box(page)
  await expect(flow.locator('#tailor-title')).toHaveText('Sesuaikan CV saya')
  await flow.locator('[data-sample]').click()
  await flow.locator('[data-compare]').click()
  await expect(rows(page).first().locator('blockquote')).toContainText('24 pesanan')
  const first = rows(page).first()
  await first.getByText('Bandingkan contoh lengkap', { exact: false }).click()
  await expect(first.locator('[data-options] button')).toHaveCount(2)
  const heading = first.locator('[data-options] button small').first()
  expect(await heading.evaluate((el) => el.clientWidth / el.parentElement!.clientWidth)).toBeGreaterThan(0.75)
  expect(await flow.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await first.locator('[data-skip]').click()
  await expect(first.locator('select')).toHaveValue('')
  await expect(first.locator('blockquote')).toBeHidden()
  await first.locator('summary').click()
  await first.getByRole('button', { name: /24 pesanan/ }).click()
  await manual(page, 'Memeriksa 24 pesanan setiap pagi dan mencatat perubahan di lembar kerja.')
  expect(await flow.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-create]')).toBeHidden()
  await flow.locator('[data-finish]').click()
  await expect(flow).toHaveCount(0)
  await expect(page.locator('.doc-main')).toHaveCount(0)
})

test('keyboard search can choose a full unranked example privately and keep the original intact', async ({
  page,
}) => {
  const sent: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('http') && new URL(req.url()).port !== '4180') sent.push(req.url())
  })
  await prepare(page)
  const bullets = page.locator('#resume [data-kind=work] .bullet .body')
  const other =
    'Worked with the warehouse team on the returns desk during the busy season to reconcile manifests.'
  for (const text of ['Weighed boxes.', 'Set up displays.', 'Drove a van.', 'Collected tickets.', other]) {
    await bullets.last().press('End')
    await bullets.last().press('Enter')
    await bullets.last().fill(text)
  }
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await local(page)
  const card = rows(page).first()
  await expect(rows(page).last().locator('summary')).toHaveCount(0)
  await card.locator('summary').press('Enter')
  const search = card.getByRole('searchbox')
  await search.fill('private-search-only')
  await expect(card.getByRole('status')).toContainText('No examples found')
  await search.fill('MANIFESTS')
  await card.getByRole('button', { name: /reconcile manifests/ }).press('Enter')
  await expect(card.locator('select')).toBeFocused()
  await expect(card.locator('blockquote')).toHaveText(other)
  await expect(card.locator('[data-reason]')).toBeHidden()
  const revised = 'Reconciled manifests at the warehouse returns desk.'
  await manual(page, revised)
  await card.locator('summary').press('Enter')
  await expect(search).toHaveValue('')
  await expect(card.locator('[aria-current=true]')).toContainText(revised)
  await box(page).locator('[data-review]').press('Enter')
  await expect(box(page).locator('[data-comparison] p')).toHaveText(other)
  await expect(box(page).locator('[data-comparison] blockquote')).toHaveText(revised)
  await expect(bullets.last()).toHaveText(other)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(
    'private-search-only',
  )
  expect(sent).toEqual([])
})

test('a Lever link through a guest edit to a standard PDF keeps the application checklist private', async ({
  page,
}) => {
  const id = '12345678-1234-4000-a000-000000000001'
  const sent: string[] = []
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:4180)/, async (route) => {
    const url = route.request().url()
    sent.push(url)
    if (url !== 'https://api.lever.co/v0/postings/demo/' + id + '?mode=json') return route.abort()
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        id,
        text: 'Packing clerk',
        lists: [
          {
            text: 'Requirements',
            content: '<li>Pengendalian persediaan wajib.</li><li>Order processing required.</li>',
          },
        ],
        additionalPlain: 'Send a PDF by Friday. Email subject: WIDGET-42.',
      },
    })
  })
  await prepare(page)
  await page.goto('/dashboard/?tailor=1')
  const flow = box(page)
  await flow.locator('#tailor-post').fill('https://jobs.lever.co/demo/' + id + '/apply?ref=secret')
  await flow.locator('#tailor-post').press('Control+Enter')
  await expect(flow.locator('[data-load]')).toBeFocused()
  expect(sent).toEqual([])
  await flow.locator('[data-load]').press('Enter')
  await flow.locator('[data-use]').click()
  await flow.locator('[data-compare]').click()
  const gap = rows(page).filter({ hasText: 'Pengendalian persediaan wajib.' })
  await expect(gap.locator('select')).toHaveValue('')
  await gap.locator('select').selectOption({ label: 'New bullet · Work Experience · 1' })
  await expect(gap.locator('[data-rewrite]')).toBeHidden()
  await gap.locator('[data-edit]').press('Enter')
  const newLine = 'Counted shelf stock every Friday.'
  await page.locator('#ai-rewrite [data-after]').fill(newLine)
  await page.locator('#ai-rewrite [data-apply]').press('Enter')
  const matched = rows(page).filter({ hasText: quote })
  await expect(matched.locator('[data-reason]')).toContainText('Order processing')
  await flow.locator('[data-review]').press('Enter')
  await expect(flow.locator('[data-directions]')).toContainText('WIDGET-42')
  await expect(flow.locator('[data-comparison] blockquote')).toHaveText(newLine)
  await expect(flow.locator('[data-thumb] .paper-preview')).toHaveCount(2)
  await flow.locator('[data-standard]').check()
  await flow.locator('[data-name] input').fill('Ari clerk.pdf')
  await flow.locator('[data-back]').click()
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-standard]')).toBeChecked()
  const [pdf] = await Promise.all([page.waitForEvent('download'), flow.locator('[data-pdf]').press('Enter')])
  expect(pdf.suggestedFilename()).toBe('Ari clerk.pdf')
  const doc = await getDocument({ data: new Uint8Array(await readFile(await pdf.path())) }).promise
  const text = (await (await doc.getPage(1)).getTextContent()).items
    .map((i) => ('str' in i ? i.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  expect(text).toContain('Counted shelf stock every Friday')
  expect(text).toContain('checking 24 orders')
  expect(text).not.toMatch(/WIDGET-42|Pengendalian|Packing clerk|Order processing required/)
  await expect(page.locator('#resume')).not.toHaveAttribute('data-standard', '')
  await expect(page.locator('#doc-title')).toHaveText('Ari clerk')
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('.doc-main').filter({ hasText: 'My Resume' }).click()
  await expect(page.locator('#resume')).not.toContainText(newLine)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toMatch(
    /WIDGET-42|Pengendalian|jobs.lever.co/,
  )
  expect(sent).toHaveLength(1)
})

test('Indonesian phone user imports SmartRecruiters, checks a bilingual match and exports only the approved edit', async ({
  page,
}) => {
  await prepare(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  const id = '744000123456789'
  await page.route('https://api.smartrecruiters.com/v1/companies/Demo/postings/' + id, async (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        id,
        name: 'Admin toko',
        active: true,
        visibility: 'PUBLIC',
        company: { identifier: 'Demo' },
        jobAd: {
          sections: {
            qualifications: { title: 'Persyaratan', text: '<li>Pemrosesan pesanan</li>' },
            additionalInformation: { title: 'Cara melamar', text: '<p>Gunakan subjek SURAT-70.</p>' },
          },
        },
      },
    }),
  )
  await page.goto('/dashboard/?tailor=1')
  const flow = box(page)
  const fits = async () =>
    expect(await flow.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await flow.locator('#tailor-post').fill('https://jobs.smartrecruiters.com/Demo/' + id + '-admin-toko')
  await fits()
  await flow.locator('[data-load]').click()
  await flow.locator('[data-use]').click()
  await flow.locator('[data-compare]').click()
  await expect(rows(page).first().locator('[data-reason]')).toContainText('Pemrosesan pesanan')
  await fits()
  const revised = 'Memeriksa 24 pesanan setiap pagi dan mencatat perubahan.'
  await manual(page, revised)
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-directions]')).toContainText('SURAT-70')
  await fits()
  const [pdf] = await Promise.all([page.waitForEvent('download'), flow.locator('[data-pdf]').click()])
  const doc = await getDocument({ data: new Uint8Array(await readFile(await pdf.path())) }).promise
  const text = (await (await doc.getPage(1)).getTextContent()).items
    .map((i) => ('str' in i ? i.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  expect(text).toContain('Memeriksa 24 pesanan')
  expect(text).not.toMatch(/checking 24|SURAT-70|Pemrosesan pesanan/)
  await expect(line(page)).toHaveText(revised)
})

test('long postings can be shortened locally without restoring redactions or using a credit', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await prepare(page)
  await page.goto('/dashboard/?tailor=1')
  const flow = box(page)
  const original =
    'Team introduction. '.repeat(150) + '\nDo not send this marker.\n' + quote + '\nContact jobs@example.org.'
  await flow.locator('#tailor-post').fill(original)
  await flow.locator('[data-analysis-help] summary').click()
  const ai = flow.locator('[data-job-ai]')
  await ai.locator('.ai-start').click()
  const input = ai.locator('textarea')
  const redacted = original.replace('Do not send this marker.', '')
  await input.fill(redacted)
  await ai.getByRole('button', { name: 'Pick key lines on this device' }).click()
  const compact = await input.inputValue()
  expect(compact).toContain(quote)
  expect(compact).not.toMatch(/marker|@/)
  await ai.getByRole('button', { name: 'Undo shortening' }).click()
  await expect(input).toHaveValue(redacted)
  await ai.getByRole('button', { name: 'Pick key lines on this device' }).click()
  await input.fill('SQL required.')
  await expect(ai.getByRole('button', { name: 'Undo shortening' })).toHaveCount(0)
  await signInAI(page)
  expect(calls).toHaveLength(0)
  await ai.locator('[data-generate]').click()
  await expect(rows(page).first().locator('h4')).toHaveText('SQL required.')
  // The mock model suggests 'order processing'. Only the quote can trigger a match.
  await expect(rows(page).first().locator('select')).toHaveValue('')
  await flow.locator('[data-back-job]').click()
  await expect(input).toHaveValue('SQL required.')
  await expect(flow.locator('#tailor-post')).toHaveValue(original)
  expect(calls).toEqual([{ language: 'en', excerpt: 'SQL required.' }])
})

test('a possible match from bilingual wording needs confirmation and stays local through editing', async ({
  page,
}) => {
  const wording: [string, string] = ['recorded wildlife observations', 'mencatat pengamatan satwa']
  const calls = await mockAI(page, { wording })
  await prepare(page)
  const original = 'Logged wildlife observations during island tours.'
  await line(page).fill(original)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=ai-tailor]').press('Enter')
  const flow = box(page)
  const excerpt = 'Wildlife census experience preferred.'
  await flow.locator('#tailor-post').fill(excerpt)
  await flow.locator('[data-analysis-help] summary').click()
  await flow.locator('[data-job-ai] .ai-start').click()
  await signInAI(page)
  await flow.locator('[data-generate]').click()
  const card = rows(page).first()
  await expect(card).toContainText(wording.join(' / '))
  await expect(card.locator('blockquote')).toHaveText(original)
  await expect(card.locator('[data-reason]')).toContainText('Possible match from AI wording')
  await expect(card.locator('[data-reason]')).toContainText('Does the example fit the original job wording?')
  const check = card.getByRole('checkbox')
  await expect(card.locator('[data-edit]')).toBeDisabled()
  await expect(card.locator('[data-rewrite]')).toBeDisabled()
  await check.press('Space')
  await expect(card.locator('[data-edit]')).toBeEnabled()
  const choice = card.locator('select')
  await choice.selectOption('')
  await choice.selectOption('0')
  await expect(check).not.toBeChecked()
  await expect(card.locator('[data-edit]')).toBeDisabled()
  await check.check()
  await manual(page, 'Logged wildlife sightings during island tours.')
  await flow.locator('[data-review]').click()
  await expect(flow.locator('[data-comparison]')).toContainText(original)
  expect(calls).toEqual([{ language: 'en', excerpt }])
})

test('skills stay editable as a list while only real bullets offer AI rewriting', async ({ page }) => {
  const calls = await mockAI(page)
  await prepare(page)
  const skills = page.locator('#resume [data-kind=skills] .body')
  await skills.fill('Excel, SQL')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await local(page)
  const row = rows(page).first()
  const choice = row.locator('select').first()
  const option = choice.locator('option').filter({ hasText: 'Excel, SQL' })
  await choice.selectOption((await option.getAttribute('value'))!)
  await expect(row.locator('[data-rewrite]')).toBeHidden()
  await row.locator('[data-edit]').click()
  const edit = page.locator('#ai-rewrite')
  await expect(edit.getByRole('heading', { name: 'Skills' })).toBeVisible()
  await expect(edit.locator('[data-ask-rewrite]')).toBeHidden()
  await edit.locator('[data-after]').fill('SQL, Excel')
  await edit.locator('[data-apply]').click()
  await expect(row.locator('blockquote')).toHaveText('SQL, Excel')
  await expect(skills).toHaveText('Excel, SQL')
  expect(calls).toEqual([])
})
