import { expect, test, type Page } from '@playwright/test'
import { mockAI, signInAI } from './ai-mock'

const original = 'I was responsible for checking orders each morning and recording changes in a spreadsheet.'
const suggested = 'Checked orders each morning and recorded changes in a spreadsheet.'
const panel = (page: Page) => page.locator('#ai-rewrite')
const firstLine = (page: Page) => page.locator('#resume [data-kind=work] .bullet .body').first()
async function start(page: Page, text = original) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = firstLine(page)
  await line.fill(text)
  return line
}
async function open(page: Page) {
  await page.locator('#resume [data-kind=work] [data-action=line-menu]').first().press('Enter')
  await page.locator('dialog[open] [data-action=rewrite]').press('Enter')
  const box = panel(page)
  await expect(box).toBeVisible()
  return box
}
async function send(page: Page) {
  await panel(page).locator('[data-consent]').check()
  await panel(page).locator('[data-generate]').click()
}
test('only reviewed text is shared, consent resets on edits and an approved rewrite undoes in one step', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const full = 'At Harbor Supplies, ' + original
  const line = await start(page, full)
  await page.locator('#resume .fullName').fill('Private applicant')
  await page.locator('#resume .email').fill('private@example.org')
  const box = await open(page)
  const bullet = box.locator('[data-bullet]')
  const job = box.locator('[data-requirement]')
  const agree = box.locator('[data-consent]')
  const generate = box.locator('[data-generate]')
  await expect(bullet).toHaveValue(full)
  await expect(job).toBeEmpty()
  await expect(generate).toBeHidden()
  await signInAI(page)
  await expect(generate).toBeDisabled()
  await agree.check()
  await bullet.fill(original)
  await expect(agree).not.toBeChecked()
  await expect(generate).toBeDisabled()
  await agree.check()
  await job.fill('Order processing required.')
  await expect(agree).not.toBeChecked()
  await agree.check()
  await box.locator('select').selectOption('id')
  await expect(agree).not.toBeChecked()
  await box.locator('select').selectOption('en')
  expect(calls).toEqual([])
  await send(page)
  await expect(box.locator('[data-before]')).toHaveText(full)
  await expect(box.locator('[data-after]')).toHaveValue(suggested)
  await expect(line).toHaveText(full)
  expect(calls).toEqual([
    { language: 'en', bullet: original, requirement: 'Order processing required.', consent: true },
  ])
  const revised = 'Checked orders each morning and logged changes in a spreadsheet.'
  await box.locator('[data-after]').fill(revised)
  await box.getByRole('button', { name: 'Use rewrite' }).press('Enter')
  await expect(box).toHaveCount(0)
  await expect(line).toHaveText(revised)
  await expect(line).toBeFocused()
  await page.keyboard.press('Control+z')
  await expect(line).toHaveText(full)
  await page.keyboard.press('Control+Shift+z')
  await expect(line).toHaveText(revised)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const storage = JSON.stringify(await page.context().storageState({ indexedDB: true }))
  expect(storage).not.toContain('Order processing required.')
  expect(storage).not.toContain(suggested)
  await page.reload()
  await expect(firstLine(page)).toHaveText(revised)
})
test('job comparison passes only the selected quote and dismissing a rewrite keeps the posting and line', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const line = await start(page, 'I took orders every morning.')
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  const input = page.locator('#job-description')
  const quote = 'Order processing required.'
  await input.fill(quote + '\nExcel preferred.\nSubmit a PDF.')
  await input.press('Control+Enter')
  const rewrite = page.locator('[data-job-local]').getByRole('button', { name: 'Rewrite with AI' })
  await rewrite.click()
  const box = panel(page)
  await expect(box.locator('[data-requirement]')).toHaveValue(quote)
  await signInAI(page)
  await send(page)
  await box.getByRole('button', { name: 'Keep original' }).click()
  await expect(line).toHaveText('I took orders every morning.')
  await expect(input).toHaveValue(quote + '\nExcel preferred.\nSubmit a PDF.')
  await rewrite.click()
  await expect(box.locator('[data-consent]')).not.toBeChecked()
  await expect(box.locator('[data-generate]')).toBeDisabled()
  await send(page)
  await box.locator('[data-apply]').click()
  await expect(line).toHaveText(suggested)
  await expect(input).toHaveCount(0)
  expect(calls).toEqual(
    Array(2).fill({
      bullet: 'I took orders every morning.',
      requirement: quote,
      language: 'en',
      consent: true,
    }),
  )
})
test('links never enter the payload, and losing a marked phrase needs explicit approval', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const line = await start(page)
  await line.selectText()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('Control+k')
  const url = page.getByRole('dialog', { name: 'Edit link' }).getByRole('textbox')
  await url.fill('https://example.org/private-link')
  await url.press('Enter')
  await expect(line.locator('a strong')).toHaveText(original)
  await line.press('F1')
  await page.locator('#writing-help').getByRole('button', { name: 'Rewrite with AI' }).click()
  await signInAI(page)
  await send(page)
  const box = panel(page)
  await expect(box.locator('[data-after]')).toHaveValue(suggested)
  await expect(box.locator('[data-apply]')).toBeDisabled()
  await box.locator('[data-formatting]').check()
  await box.locator('[data-apply]').click()
  await expect(line).toHaveText(suggested)
  await expect(line.locator('a')).toHaveCount(0)
  await page.keyboard.press('Control+z')
  await expect(line.locator('a strong')).toHaveText(original)
  await expect(line.locator('a')).toHaveAttribute('href', 'https://example.org/private-link')
  expect(calls).toEqual([{ bullet: original, requirement: '', language: 'en', consent: true }])
})
test('a linked word moves only when still intact and keeps its nested formatting', async ({ page }) => {
  await mockAI(page, { rewrite: 'Packed parts for exhibitions.' })
  const line = await start(page, 'Packed art for exhibitions.')
  await line.evaluate((el) => {
    el.focus()
    getSelection()?.setBaseAndExtent(el.firstChild!, 7, el.firstChild!, 10)
  })
  await page.keyboard.press('Control+k')
  const url = page.getByRole('dialog', { name: 'Edit link' }).getByRole('textbox')
  await url.fill('https://example.org/gallery')
  await url.press('Enter')
  await expect(line.locator('a')).toHaveText('art')
  await line.locator('a').selectText()
  await page.keyboard.press('Control+b')
  await expect(line.locator('a strong')).toHaveText('art')
  const box = await open(page)
  await signInAI(page)
  await send(page)
  await expect(box.locator('[data-formatting]')).toBeVisible()
  await expect(box.locator('[data-apply]')).toBeDisabled()
  await box.locator('[data-after]').fill('Prepared art for exhibitions.')
  await expect(box.locator('[data-formatting]')).toBeHidden()
  await box.locator('[data-apply]').click()
  await expect(line.locator('a strong')).toHaveText('art')
  await expect(line.locator('a')).toHaveAttribute('href', 'https://example.org/gallery')
})
test('the narrow Tools shortcut can rewrite a matching bullet and return to the editor', async ({ page }) => {
  await mockAI(page)
  const line = await start(page, 'I took orders every morning.')
  await page.setViewportSize({ width: 375, height: 720 })
  await page.locator('[data-action=open-panel]').click()
  await page.locator('[data-action=utilities]').click()
  await page.locator('[data-shortcut=job-match]').click()
  const job = page.locator('#job-description')
  await job.fill('Order processing required.')
  await job.press('Control+Enter')
  await page.locator('[data-job-local]').getByRole('button', { name: 'Rewrite with AI' }).click()
  await expect(panel(page)).toBeVisible()
  await signInAI(page)
  await send(page)
  await panel(page).locator('[data-apply]').click()
  await expect(line).toHaveText(suggested)
  await expect(page.locator('#workspace')).not.toHaveAttribute('inert', '')
  await expect(page.locator('#job-match')).toHaveCount(0)
})
test('no model call for contacts, links, excess text, a canceled dialog or sign-in alone', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const line = await start(page)
  const box = await open(page)
  await signInAI(page)
  for (const text of [
    'private@example.com',
    'Call +62 812 345 6789',
    'https://example.org',
    'a'.repeat(601),
    'one\ntwo',
  ]) {
    await box.locator('[data-bullet]').fill(text)
    await expect(box.locator('[data-consent]')).toBeDisabled()
    await expect(box.locator('[data-generate]')).toBeDisabled()
  }
  await page.keyboard.press('Escape')
  await expect(line).toHaveText(original)
  expect(calls).toEqual([])
})
test('editing a pending request or signing out discards unapproved text', async ({ page }) => {
  const calls = await mockAI(page, { delay: 480 })
  const line = await start(page)
  const box = await open(page)
  await signInAI(page)
  await send(page)
  await expect.poll(() => calls.length).toBe(1)
  await box.locator('[data-bullet]').fill('Updated local copy.')
  await expect(box.locator('[data-consent]')).not.toBeChecked()
  await box.locator('[data-balance]').click()
  await expect(box.locator('[data-generate]')).toBeDisabled()
  await send(page)
  await expect(box.locator('[data-after]')).toHaveValue(suggested)
  await box.getByRole('button', { name: 'Sign out' }).click()
  await expect(box).toHaveCount(0)
  await expect(line).toHaveText(original)
  expect(calls).toHaveLength(2)
})
test('Indonesian phone approval keeps the edit pending and allows Cancel', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  const next = 'Mengecek stok dan mencatat pesanan.'
  const calls = await mockAI(page, { rewrite: next })
  await page.goto('/editor/?example=1')
  const line = firstLine(page)
  const initial = await line.innerText()
  await line.click()
  const sheet = page.locator('#touch-editor')
  const edit = sheet.getByRole('textbox')
  const local = 'Saya bertugas mengecek stok dan mencatat pesanan.'
  await edit.fill(local)
  await sheet.locator('[data-writing-help]').click()
  await page.locator('#writing-help').getByRole('button', { name: 'Tulis ulang dengan AI' }).click()
  await signInAI(page)
  const box = panel(page)
  await send(page)
  await expect(box.locator('[data-before]')).toHaveText(local)
  await expect(box.locator('[data-after]')).toHaveValue(next)
  expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await box.locator('[data-apply]').click()
  await expect(edit).toHaveValue(next)
  await expect(line).toHaveText(initial)
  await page.keyboard.press('Escape')
  await expect(line).toHaveText(initial)
  expect(calls).toEqual([{ language: 'id', consent: true, bullet: local, requirement: '' }])
})
