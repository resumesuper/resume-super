import { expect, test } from '@playwright/test'

test('Writing help offers both complete resumes and returns to a clean start', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await page.locator('.start-more summary').press('Enter')
  const start = page.locator('.start-summary [data-writing-help]')
  await start.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Writing help' })
  const example = dialog.getByRole('article', { name: 'Example resume' })
  await expect(dialog).toHaveAccessibleDescription(/fictional examples/)
  await expect(dialog.getByRole('button', { name: 'First job' })).toHaveAttribute('aria-pressed', 'true')
  for (const text of [
    'Lena Soto',
    'lena.soto@example.com',
    'Expected 2027',
    'Campus book exchange',
    'Reading club volunteer',
    'Catalog searches',
    'Spanish',
  ]) {
    await expect(example).toContainText(text)
  }
  await expect(example).not.toContainText('Work Experience')
  await expect(dialog.locator('#writing-title')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close writing help' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const experienced = dialog.getByRole('button', { name: 'Experienced' })
  await expect(experienced).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(experienced).toHaveAttribute('aria-pressed', 'true')
  for (const text of [
    'Dev Patel',
    'dev.patel@example.com',
    'Summary',
    'Park Row Books',
    'Linden Kitchen Supply',
    'Northfield College',
    'Staff training',
  ]) {
    await expect(example).toContainText(text)
  }
  await expect(dialog.getByRole('textbox')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(start).toBeFocused()
  await page.locator('[data-action="start-first"]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.locator('#resume')).not.toContainText(/Lena|Patel|Olivia/)
  await expect(page.getByLabel('Undo', { exact: true })).toBeDisabled()
})

test('field tips and worked bullets preserve the caret and stay out of the resume', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action="start-work"]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await page.keyboard.type('Ari Lee')
  const dialog = page.getByRole('dialog', { name: 'Writing help' })
  const quote = dialog.locator('blockquote')
  const dates = page.locator('.part[data-kind=school] .dates')
  await dates.press('F1')
  await expect(dialog).toContainText('graduation year')
  await expect(quote).toHaveText('2019')
  await page.keyboard.press('Escape')
  await expect(dates).toBeFocused()
  const line = page.locator('.part[data-kind=work] .bullet .body').first()
  await line.focus()
  await page.keyboard.type('Trained staff.')
  await page.keyboard.press('ArrowLeft')
  await page.locator('.writing-trigger').click()
  await expect(quote).toContainText('six hours to two')
  await expect(dialog.locator('mark')).toHaveText(await quote.innerText())
  await page.keyboard.press('Escape')
  await expect(line).toBeFocused()
  await page.keyboard.type(' twice')
  await expect(line).toHaveText('Trained staff twice.')
  await page.locator('.review-btn').click()
  await page.locator('[data-action="plain-text"]').click()
  await expect(page.locator('.reading')).toContainText('Trained staff twice.')
  await expect(page.locator('.reading')).not.toContainText(/Lena|Patel|six hours|2019/)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(line).toHaveText('Trained staff twice.')
  await expect(page.locator('#resume')).not.toContainText(/Lena|Patel|six hours|2019/)
})

test('cover letter examples follow the selected field and language without changing the letter', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await page.locator('[data-action=letter]').click()
  const body = page.locator('[data-field="letter.body"]')
  await body.fill('I organized the school fair.')
  await body.press('F1')
  const help = page.getByRole('dialog', { name: 'Writing help' })
  const letter = help.getByRole('article', { name: 'Example cover letter' })
  const quote = help.locator('blockquote')
  await expect(help.getByRole('heading', { name: 'Cover letter' })).toBeVisible()
  await expect(quote).toContainText('12 children')
  await expect(letter.locator('mark')).toHaveText(await quote.innerText())
  for (const text of ['Lena Soto', 'Oak Bend Library', 'Dear Ms. Chen', 'Sincerely']) {
    await expect(letter).toContainText(text)
  }
  await help.getByRole('button', { name: 'Experienced' }).press('Enter')
  await expect(quote).toContainText('six hours to two')
  await expect(letter.locator('mark')).toHaveText(await quote.innerText())
  for (const text of ['Dev Patel', 'Lakeview Outfitters', 'Dear Hiring Team', 'Best regards']) {
    await expect(letter).toContainText(text)
  }
  await page.keyboard.press('Escape')
  await expect(body).toBeFocused()
  await page.locator('[data-action=language]').click()
  await page.locator('[data-language=id]').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  const ending = page.locator('[data-field="letter.closing"]')
  await ending.press('F1')
  const localized = page.getByRole('dialog', { name: 'Panduan menulis' })
  await expect(localized.locator('blockquote')).toContainText('Hormat saya, Lena Soto')
  await expect(localized.getByRole('article', { name: 'Contoh surat lamaran' })).toContainText(
    'Lamaran Asisten Perpustakaan',
  )
  await page.keyboard.press('Escape')
  await expect(ending).toBeFocused()
  await expect(ending).toBeEmpty()
  await expect(body).toHaveText('I organized the school fair.')
  await expect(page.locator('#resume')).not.toContainText(/Lena|Patel|Oak Bend|Lakeview/)
})

test.describe('Phone writing help', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, isMobile: true })
  test('examples leave unconfirmed field edits intact and Cancel discards them', async ({ page }) => {
    await page.goto('/editor/?example=1')
    const help = page.getByRole('dialog', { name: 'Writing help' })
    await page.locator('.writing-trigger').tap()
    await expect(help).toContainText('Lena Soto')
    await help.getByRole('button', { name: 'Close writing help' }).tap()
    await page.locator('#example').tap()
    await page.locator('[data-action=start-first]').tap()
    const sheet = page.locator('#touch-editor')
    await sheet.getByText('Save & close').tap()
    const project = page.locator('.part[data-kind=project] .body')
    await project.tap()
    const input = sheet.getByRole('textbox')
    await input.fill('Temporary project text')
    const trigger = sheet.locator('[data-writing-help]')
    await expect(trigger).toBeInViewport({ ratio: 1 })
    await trigger.tap()
    await expect(help.locator('blockquote')).toContainText('160 donated books')
    await expect(help.getByRole('button', { name: 'Close writing help' })).toBeInViewport({ ratio: 1 })
    expect(
      await help.locator('.writing-content').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(input).toBeFocused()
    await expect(input).toHaveValue('Temporary project text')
    await sheet.getByText('Cancel').tap()
    await expect(project).toBeEmpty()
    await expect(page.getByLabel('Undo', { exact: true })).toBeDisabled()
  })
})
