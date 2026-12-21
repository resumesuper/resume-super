import { expect, test, type Page } from '@playwright/test'

const action = (page: Page, id: string) =>
  page
    .locator('[data-action="' + id + '"]:visible')
    .first()
    .click()
async function inspect(page: Page) {
  await action(page, 'review')
  await action(page, 'inspect')
  await expect(page.locator('.inspection')).toBeVisible()
  return page.locator('.inspection')
}

test('Review distinguishes writing, structure and design advice and leads to the precise correction', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  const work = page.locator('[data-kind=work]')
  const lines = work.locator('.bullet .body')
  await lines.nth(0).fill('Responsible for support.')
  await lines.nth(1).fill('Resolved twelve delivery issues')
  await lines.nth(2).fill('Resolved twelve delivery issues')
  await work.locator('.dates').nth(1).fill('2019 – 2022')
  await page.locator('[data-kind=summary] .section-name').fill('Other')
  await action(page, 'design')
  await page.locator('[data-setting=size]').fill('13')
  const review = await inspect(page)
  for (const text of [
    'Match bullet endings',
    'Make this heading specific',
    'Strengthen this bullet',
    'Check a repeated line',
    'Use consistent dates',
    'Try larger text',
  ])
    await expect(review).toContainText(text)
  await review.getByText('Try larger text').click()
  await expect(page.locator('[data-setting=size]')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await inspect(page)
  await expect(review).not.toContainText('Try larger text')
  await review.getByRole('button', { name: /Check a repeated line/ }).press('Enter')
  await expect(lines.nth(2)).toBeFocused()
  await lines.nth(2).fill('Taught new advisers to check delivery status.')
  await inspect(page)
  await expect(review).not.toContainText('Check a repeated line')
  await review.getByText('Use consistent dates').click()
  await expect(work.locator('.dates').nth(1)).toBeFocused()
  await action(page, 'content')
  await page
    .locator('[data-id].nav-row')
    .filter({ hasText: 'Work Experience' })
    .locator('[data-action=visibility]')
    .click()
  await inspect(page)
  await expect(review).not.toContainText(/Work Experience|Strengthen this bullet|Use consistent dates/)
})

test('the writing guide responds to a weak line and occupation without rewriting applicant text', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  const role = page.locator('[data-kind=work] .title').first()
  await role.fill('Retail assistant')
  const review = await inspect(page)
  await review.getByText('Describe your contribution').click()
  const line = page.locator('.bullet .body').first()
  await expect(line).toBeFocused()
  const value = 'Responsible for <stock> & orders.'
  await line.fill(value)
  await line.press('End')
  await line.press('F1')
  const help = page.locator('#writing-help')
  await expect(help.locator('.writing-tip')).toContainText('Start with what you did')
  await help.getByRole('button', { name: 'Action verbs' }).press('Enter')
  await expect(help.locator('.coach-current')).toContainText(value)
  await expect(help.locator('#verb-list')).toContainText('Restocked')
  await expect(help.locator('#coach-example')).toContainText('Counted stock')
  await help.locator('select').selectOption({ label: 'Teaching and training' })
  await expect(help.locator('#verb-list')).toContainText('Coached')
  await expect(help.locator('#coach-example')).toContainText('Adapted reading games')
  await page.keyboard.press('Escape')
  await expect(line).toBeFocused()
  await expect(line).toHaveText(value)
  await page.keyboard.type(' Added.')
  await expect(line).toHaveText(value + ' Added.')
  await expect(page.locator('#resume')).not.toContainText('Adapted reading games')
})

test('a personalized two-column PDF can be read back locally without downloading or leaking hidden content', async ({
  page,
}) => {
  let downloads = 0
  page.on('download', () => downloads++)
  await page.goto('/editor/?example=1')
  await page.locator('[data-kind=summary] .body').fill('Private project')
  await page.getByRole('button', { name: 'Hide Summary' }).click()
  await action(page, 'design')
  await action(page, 'templates')
  await page.locator('[data-template=rail].template-card').click()
  await action(page, 'apply-design')
  await page.selectOption('#font-family', 'dm')
  await page.selectOption('#heading-style', 'band')
  await page.check('#section-icons')
  const review = await inspect(page)
  await expect(review).toContainText('Check the column order')
  await action(page, 'verify-pdf')
  const result = page.locator('.pdf-verdict')
  await expect(result).toContainText('The text came through in order', { timeout: 12000 })
  await expect(result).toContainText('Olivia Bennett')
  await expect(result).not.toContainText('Private project')
  const reading = result.locator('.reading')
  await expect(reading).toHaveCSS('overflow-y', 'auto')
  await reading.press('End')
  await action(page, 'inspect')
  await expect(review).toBeVisible()
  await action(page, 'review-back')
  await expect(page.locator('[data-action=review-preview]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.fullName')).toBeEditable()
  expect(downloads).toBe(0)
})

test('job comparison keeps visible phrases separate from partial matches and clears on exit', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-first')
  await page.locator('[data-kind=skills] .body').fill('First aid, Excel, JavaScript')
  await action(page, 'review')
  await page.locator('.job-checks summary').press('Enter')
  await action(page, 'job-match')
  const posting = page.locator('#job-description')
  await posting.fill('First aid, Excel, event planning, Java')
  await posting.press('Control+Enter')
  await expect(page.locator('#job-found')).toContainText('First aid')
  await expect(page.locator('#job-found')).toContainText('Excel')
  await expect(page.locator('#job-missing')).toContainText('event planning')
  await expect(page.locator('#job-missing')).toContainText('Java')
  await page.locator('#job-back').press('Enter')
  await expect(page.locator('[data-action=job-match]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(posting).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(page.locator('.review-btn')).toBeFocused()
})

test('Indonesian help reads unsaved phone edits, respects cancel and offers localized corrections', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?example=1')
  const line = page.locator('.bullet .body').first()
  const original = await line.innerText()
  await line.click()
  const sheet = page.locator('#touch-editor')
  const value = 'Bertanggung jawab atas pesanan.'
  await sheet.getByRole('textbox').fill(value)
  await sheet.locator('[data-writing-help]').click()
  const help = page.locator('#writing-help')
  await help.getByRole('button', { name: 'Kata kerja' }).click()
  await expect(help.locator('.coach-current')).toContainText(value)
  await expect(help.locator('.coach-current')).toContainText('Mulai dengan tindakan')
  await expect(help.locator('.coach')).toContainText('Dari tugas ke hasil')
  expect(await help.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await expect(sheet.getByRole('textbox')).toHaveValue(value)
  await page.keyboard.press('Escape')
  await expect(line).toHaveText(original)
  await line.click()
  await sheet.getByRole('textbox').fill(value)
  await sheet.locator('button[type=submit]').click()
  const review = await inspect(page)
  await review.getByText('Perjelas poin ini').click()
  await expect(sheet.getByRole('textbox')).toHaveValue(value)
})
