import { expect, test, type Page } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { mockAI, signInAI } from './ai-mock'

const job =
  'Order processing required.\nTrack inventory in a spreadsheet.\nCustomer service preferred.\nCreate shipping labels.\nSend your PDF by Friday.'
const example = 'I was responsible for checking 24 orders each day.'
const edited = 'Checked 24 orders each day.'
const flow = (page: Page) => page.locator('#tailor-copy')
async function begin(page: Page) {
  await page.goto('/')
  await page.locator('.tailor-links a[href*="tailor=1"]').click()
  await flow(page).locator('#tailor-post').fill(job)
}

test('a first-time applicant can cancel import, bring a job through DOCX review and download a tailored PDF on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const settings = { matches: [1, 0, 0, 0], rewrite: edited }
  const calls = await mockAI(page, settings)
  await begin(page)
  const modal = flow(page)
  const again = page.locator('#return-job [data-action=ai-tailor]')
  await modal.locator('[data-new=import-file]').click()
  await page.locator('#import-choose').press('Escape')
  await again.press('Enter')
  await expect(modal.locator('#tailor-post')).toHaveValue(job)
  await modal.locator('[data-new=import-file]').click()
  const lines = [
    'Ari Example',
    'Order clerk',
    'ari@example.org',
    'Experience',
    'Clerk · 2022 – Present · Example Shop · Remote',
    '• ' + example,
    '• Replenished stock.',
  ]
  const xml =
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    lines.map((l) => '<w:p><w:r><w:t>' + l + '</w:t></w:r></w:p>').join('') +
    '</w:body></w:document>'
  await page.locator('#import-file').setInputFiles({
    name: 'Ari.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: Buffer.from(zipSync({ 'word/document.xml': strToU8(xml) })),
  })
  await page.locator('#import-confirm').click()
  await expect(page.locator('#import-dialog')).toHaveCount(0)
  await expect(again).toBeInViewport()
  await again.click()
  await expect(modal.locator('#tailor-post')).toHaveValue(job)
  await expect(modal.locator('[data-example]')).toBeHidden()
  await expect(page.locator('#return-job')).toHaveCount(0)
  expect(calls).toEqual([])
  await modal.locator('[data-context-start]').click()
  await expect(modal.locator('[data-original]')).toHaveText('From Ari')
  const picker = modal.locator('[data-context-ai]')
  await signInAI(page)
  await expect(picker.locator('[data-context-requirement]')).toHaveCount(4)
  await picker.locator('[data-context-consent]').check()
  await picker.locator('[data-generate]').click()
  const rows = modal.locator('[data-results] article')
  const card = rows.first()
  await expect(card.locator('[data-context-verdict=match]')).toBeVisible()
  await expect(modal.locator('details.copy-requirement[open]')).toHaveCount(1)
  const next = rows.nth(1)
  await next.locator('summary').first().press('Enter')
  await expect(next.locator('select')).toBeVisible()
  await card.locator('[data-check-match] input').check()
  await card.locator('[data-rewrite]').click()
  const rewrite = page.locator('#ai-rewrite')
  await expect(rewrite.locator('[data-consent]')).not.toBeChecked()
  await rewrite.locator('[data-consent]').check()
  await rewrite.locator('[data-generate]').click()
  await expect(rewrite.locator('[data-after]')).toHaveValue(edited)
  await rewrite.locator('[data-apply]').click()
  await modal.locator('[data-review]').click()
  await expect(modal.locator('[data-comparison] p')).toHaveText(example)
  await expect(modal.locator('[data-directions]')).toContainText('Friday')
  await modal.locator('[data-name] input').fill('Order desk')
  const [file] = await Promise.all([page.waitForEvent('download'), modal.locator('[data-pdf]').click()])
  const doc = await getDocument({ data: new Uint8Array(await readFile(await file.path())) }).promise
  const text = (await (await doc.getPage(1)).getTextContent()).items
    .map((i) => ('str' in i ? i.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  expect(text).toContain(edited)
  expect(text).not.toMatch(/Friday|shipping labels/)
  expect(calls).toHaveLength(2)
  expect(JSON.stringify(calls)).not.toMatch(/ari@example|Ari Example|Friday/)
  await page.goto('/dashboard/')
  await expect(page.locator('.doc-main')).toHaveCount(2)
  await page.locator('.doc-main').filter({ hasNotText: 'Order desk' }).click()
  await expect(page.locator('#resume')).toContainText(example)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(
    'shipping labels',
  )
})

test('a job survives new resume setup only in this tab, with explicit clear and navigation cleanup', async ({
  page,
}) => {
  await begin(page)
  const modal = flow(page)
  await modal.locator('[data-new=new]').press('Enter')
  await page.locator('[data-action=start-work]').press('Enter')
  await expect(page.locator('#resume .fullName')).toBeFocused()
  await page.locator('#return-job [data-action=ai-tailor]').press('Enter')
  await expect(modal.locator('#tailor-post')).toHaveValue(job)
  await modal.locator('[data-fill]').press('Enter')
  await page.locator('[data-kind=work] .bullet .body').first().fill(example)
  await page.locator('#return-job [data-action=ai-tailor]').press('Enter')
  await expect(modal.locator('#tailor-post')).toHaveValue(job)
  await expect(modal.locator('[data-context-start]')).toBeVisible()
  await modal.locator('[data-exit]').press('Enter')
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('#dashboard [data-action=ai-tailor]').click()
  await expect(modal.locator('#tailor-post')).toHaveValue('')
  await modal.locator('[data-source]').selectOption({ index: 1 })
  await modal.locator('#tailor-post').fill(job)
  await modal.locator('[data-new=new]').click()
  await page.getByText('Choose your starting sections').press('Escape')
  await page.locator('.doc-main').click()
  await expect(page.locator('#return-job')).toHaveCount(0)
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('#dashboard [data-action=ai-tailor]').click()
  await modal.locator('[data-source]').selectOption({ index: 1 })
  await modal.locator('#tailor-post').fill(job)
  await modal.locator('[data-new=new]').click()
  await page.getByText('Choose your starting sections').press('Escape')
  await page.locator('#return-job [aria-label]').click()
  await expect(page.locator('#return-job')).toHaveCount(0)
  await page.locator('#dashboard [data-action=ai-tailor]').click()
  await expect(modal.locator('#tailor-post')).toHaveValue('')
})

test('a blank saved resume can take a job into the editor without adding job text to the file', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await page.goto('/dashboard/?tailor=1')
  await flow(page).locator('#tailor-post').fill(job)
  await flow(page).locator('[data-fill]').click()
  await expect(page.locator('#resume')).toBeVisible()
  await expect(page.locator('#resume')).not.toContainText('Friday')
  await page.getByRole('button', { name: 'Return to job' }).click()
  await expect(flow(page).locator('#tailor-post')).toHaveValue(job)
  await flow(page).locator('[data-fill]').click()
  await page.reload()
  await expect(page.locator('#return-job')).toHaveCount(0)
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(
    'shipping labels',
  )
})

test('fictional practice never asks for sign-in or spends a credit, even with an active session', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await page.goto('/dashboard/?account=1')
  await page.locator('[data-login]').press('Enter')
  await signInAI(page)
  await page.keyboard.press('Escape')
  await page.locator('#dashboard [data-action=ai-tailor]').click()
  const modal = flow(page)
  await modal.locator('[data-sample]').click()
  await expect(modal.locator('[data-job-ai] button')).toHaveCount(0)
  await expect(modal.locator('[data-context-start]')).toBeHidden()
  await modal.locator('[data-compare]').click()
  await expect(modal.locator('[data-context-ai]')).toBeHidden()
  await expect(modal.locator('[data-rewrite]:visible')).toHaveCount(0)
  await modal.locator('[data-review]').click()
  await modal.locator('[data-finish]').click()
  expect(calls).toEqual([])
  await expect(page.locator('.doc-main')).toHaveCount(0)
  await expect(page.locator('[data-account]').first()).toContainText('3/3')
})
