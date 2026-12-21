import { expect, test } from '@playwright/test'

test('a missing image can be retried as a standard PDF with the chosen filename', async ({ page }) => {
  await page.route('**/sample.jpg', (route) => route.abort())
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('Morgan Example')
  await page.locator('#file-formats').click()
  await page.locator('#export-name').fill('My application')
  await page.locator('[data-format=download]').click()
  await page.locator('dialog [data-action=confirm-download]').click()
  await expect(page.locator('dialog')).toContainText('The profile photo could not load.')
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('dialog [data-action=confirm-standard]').press('Enter'),
  ])
  expect(pdf.suggestedFilename()).toBe('My application.pdf')
  await expect(page.locator('#resume')).not.toHaveAttribute('data-standard')
  await expect(page.locator('.portrait img')).toHaveCount(1)
})

test('Review shows printable length and Preview immediately, with remaining corrections reachable by keyboard', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('[data-kind=work] .bullet .body').first().fill('Checked stock on Mondays.')
  await page.setViewportSize({ width: 320, height: 640 })
  const review = page.getByRole('dialog', { name: 'Review your resume' })
  await page.locator('.review-btn').press('Enter')
  await expect(review.locator('.review-summary')).toContainText('5 suggestions')
  await expect(review.locator('.review-summary')).toContainText('1 page')
  await expect(review.locator('[data-action=review-preview]')).toBeInViewport({ ratio: 1 })
  expect(await review.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await expect(review.locator('.issue:visible')).toHaveCount(3)
  await review.getByText('2 more suggestions').press('Enter')
  await expect(review.locator('.issue:visible')).toHaveCount(5)
  await review.getByRole('button', { name: /Include dates/ }).press('Enter')
  await expect(page.locator('#touch-editor').getByRole('textbox', { name: 'Dates' })).toBeFocused()
})

test('Indonesian letter review gives the page count and direct access to Preview without changing the text', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/?letters')
  await page.locator('[data-action=new-letter]:visible').first().click()
  await page.locator('[data-action=blank-letter]').click()
  const text = Array.from({ length: 86 }, (_, i) => 'Kegiatan ' + (i + 1) + '.').join('\n')
  const body = page.locator('.letter-body .field')
  await body.fill(text)
  await page.locator('.review-btn').press('Enter')
  const review = page.locator('dialog[open]')
  await expect(review.locator('.review-summary')).toContainText('2 saran')
  await expect(review.locator('.review-overview')).toContainText(/[2-9] halaman/)
  await review.getByText('Lihat batas halaman').press('Enter')
  await expect(review.locator('.page-breaks')).toContainText('Halaman 2 dimulai dengan')
  await review.getByRole('button', { name: 'Pratinjau surat lamaran' }).press('Enter')
  await expect(page.locator('#preview')).toBeFocused()
  await expect(page.locator('#resume')).toHaveClass(/preview/)
  await page.keyboard.press('Escape')
  await expect(body).toHaveText(text)
})
