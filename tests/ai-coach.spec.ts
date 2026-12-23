import { expect, test, type Locator, type Page } from '@playwright/test'
import { mockAI, signInAI } from './ai-mock'

const click = (host: Locator, name: string) => host.getByRole('button', { name, exact: true }).click()
const next = (host: Locator) => host.locator('button[type=submit]').click()
const ai = 'Ask AI for a question'

async function guided(page: Page) {
  await page.goto('/dashboard/?guide=1')
  const panel = page.locator('.interview')
  await next(panel)
  await panel.locator('[data-path=family]').click()
  await panel.locator('[name=tasks]').fill('I helped at the Harbor stall.')
  await panel.locator('summary[data-details]').click()
  return panel
}

test('Guide me offers local prompts, sends only the chosen categories and reuses two questions', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const panel = await guided(page)
  const answer = panel.locator('[name=context]')
  const text = 'I took WhatsApp orders.'
  await answer.fill(text)
  await click(panel, 'Pick a question')
  await expect(panel.locator('.follow-question')).toContainText('order')
  await panel.locator('#follow-topic').selectOption('inventory')
  await expect(panel.locator('.follow-question')).toContainText('restocking')
  await click(panel, 'That didn’t happen')
  await expect(answer).toHaveValue(text)
  await click(panel, ai)
  await signInAI(page)
  await expect(panel.getByLabel('Task', { exact: true })).toHaveValue('inventory')
  await panel.getByLabel('Task', { exact: true }).selectOption('orders')
  expect(calls).toEqual([])
  await expect(panel.locator('[data-generate]')).toBeInViewport({ ratio: 0.95 })
  await click(panel, 'Get questions · 1 credit')
  const question = panel.locator('.follow-question')
  await expect(question).toHaveText('What did you do after receiving an order?')
  await click(panel, 'Another question')
  await expect(question).toHaveText('How did you check the order?')
  await click(panel, 'Answer this')
  await expect(answer).toBeFocused()
  await expect(answer).toHaveValue(text)
  await next(panel)
  await expect(panel.locator('[name=bullet]')).toHaveValue('I helped at the Harbor stall. ' + text)
  await expect(panel.locator('.interview-suggestion')).toContainText(
    'Took orders via WhatsApp at the Harbor stall.',
  )
  await expect(panel.locator('.interview-paper')).not.toContainText('How did you')
  expect(calls).toEqual([{ language: 'en', setting: 'family', topic: 'orders' }])
  await click(panel, 'Cancel')
  await click(page.getByRole('alertdialog'), 'Discard answers')
  await expect(panel).toHaveCount(0)
})

test('an unavailable sign-in frame leaves the guest answer and local questions usable', async ({ page }) => {
  const contacts: string[] = []
  await page.route('http://127.0.0.1:18787/**', async (route) => {
    contacts.push(route.request().url())
    await route.fulfill({
      contentType: 'text/html',
      body: `<script>parent.postMessage({type:'google-error'},'http://127.0.0.1:4180')</script>`,
    })
  })
  const panel = await guided(page)
  const answer = panel.locator('[name=context]')
  await answer.fill('I checked the weekend orders.')
  await click(panel, ai)
  await expect(panel.locator('.ai-status')).toContainText('AI is unavailable')
  await expect(panel.locator('[data-generate]')).toBeHidden()
  await expect(panel.locator('[data-cancel].ui-primary')).toBeVisible()
  await click(panel, 'Continue without AI')
  await click(panel, 'Pick a question')
  await expect(panel.locator('.follow-question')).toContainText('order')
  await expect(answer).toHaveValue('I checked the weekend orders.')
  expect(contacts).toEqual(['http://127.0.0.1:18787/v1/sign-in'])
})

test('a local answer changes a linked bullet only on approval and undoes in one step', async ({ page }) => {
  const calls = await mockAI(page)
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = page.locator('#resume [data-kind=work] .bullet .body').first()
  const original = 'Reviewed supplier orders.'
  const detail = 'Checked every item against the invoice.'
  const combined = original + ' ' + detail
  const site = 'https://example.org/orders'
  await line.fill(original)
  await line.selectText()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('Control+k')
  const url = page.getByRole('dialog', { name: 'Edit link' }).getByRole('textbox')
  await url.fill(site)
  await url.press('Enter')
  await expect(line.locator('a strong')).toHaveText(original)
  await line.press('F1')
  const help = page.locator('#writing-help')
  await click(help, 'Action verbs')
  await click(help, 'Pick a question')
  await help.locator('#follow-topic').selectOption('orders')
  await click(help, 'Answer this')
  await help.getByLabel('Your detail').fill(detail)
  await expect(help.locator('.follow-preview')).toContainText(combined)
  await expect(line).toHaveText(original)
  await click(help, ai)
  await expect(help.getByLabel('Your detail')).toHaveValue(detail)
  await click(help, 'First job')
  await click(help, 'Action verbs')
  await expect(help.getByLabel('Your detail')).toHaveValue(detail)
  await click(help, 'Add detail')
  await expect(line).toHaveText(combined)
  await expect(line.locator('a strong')).toHaveText(original)
  await expect(line.locator('a')).toHaveAttribute('href', site)
  await expect(line).toBeFocused()
  await page.keyboard.press('Control+z')
  await expect(line).toHaveText(original)
  await expect(line.locator('a strong')).toHaveText(original)
  expect(calls).toEqual([])
})

test('Indonesian coaching leaves phone edits pending until Save & close and accepts Cancel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?example=1')
  const line = page.locator('.bullet .body').first()
  const before = await line.innerText()
  await line.click()
  const sheet = page.locator('#touch-editor')
  const editing = sheet.getByRole('textbox')
  const pending = 'Mencatat pesanan.'
  const detail = 'Memeriksa daftar harga.'
  await editing.fill(pending)
  await sheet.locator('[data-writing-help]').click()
  const help = page.locator('#writing-help')
  await click(help, 'Kata kerja')
  await click(help, 'Pilih pertanyaan')
  await help.locator('#follow-topic').selectOption('orders')
  await expect(help.locator('.follow-question')).toContainText('pesanan')
  await click(help, 'Jawab')
  await help.getByLabel('Detail Anda').fill(detail)
  const content = help.locator('.writing-content')
  expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await expect(help.locator('.follow-preview small')).toContainText('Simpan & tutup')
  await click(help, 'Tambahkan detail')
  await expect(editing).toHaveValue(pending + ' ' + detail)
  await expect(line).toHaveText(before)
  await page.keyboard.press('Escape')
  await expect(line).toHaveText(before)
})
