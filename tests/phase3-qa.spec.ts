import { expect, test, type Page } from '@playwright/test'

async function inspect(page: Page) {
  await page.locator('.review-btn').press('Enter')
  await page.locator('dialog[open] [data-action=inspect]').press('Enter')
  await page.locator('.inspection [data-action=verify-pdf]').press('Enter')
}

test.beforeEach(async ({ page }) => {
  page.on('download', () => {
    throw new Error('Testing PDF text order should never initiate a download')
  })
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.locator('#example')).toBeHidden()
})

test('Escape during PDF creation unlocks the editor and a second check reads the latest pages', async ({
  page,
}) => {
  const line = page.locator('.bullet .body').first()
  const text = Array.from({ length: 96 }, (_, index) => `Filed invoice number ${index + 1}.`).join('\n')
  await line.fill(text)
  await expect(page.locator('#page-count')).toHaveText(/of [2-9]/)
  const resume = page.locator('#resume')
  const review = page.locator('.review-btn')
  const dialog = page.getByRole('dialog')

  // Hold the first PDF-only font request to reach the active preview deterministically.
  let release!: () => void
  const hold = new Promise<void>((resolve) => (release = resolve))
  const pending = page.waitForRequest('**/*.woff')
  await page.route('**/*.woff', async (route) => {
    await hold
    await route.continue()
  })
  try {
    await inspect(page)
    await pending
    await expect(dialog.getByRole('status')).toContainText('Reading your PDF')
    await expect(resume).toHaveClass(/preview/)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(review).toBeFocused()
    await expect(resume).not.toHaveClass(/preview/)
    await expect(line).toHaveText(text)
    await page.locator('.fullName').fill('Rae Morgan')
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
  }

  await inspect(page)
  const output = dialog.locator('.pdf-verdict .reading')
  await expect(output).toContainText('Rae Morgan', { timeout: 10000 })
  await expect(output).toContainText('Filed invoice number 96.')
  await expect(dialog).toContainText('The text came through in order')
  await expect(dialog.locator('#dialog-title')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.locator('[data-action=close]')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(output).toBeFocused()
  await page.keyboard.press('End')
  await expect.poll(() => output.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(review).toBeFocused()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Rae Morgan')
  await expect(line).toHaveText(text)
})

test('empty and unsupported text never get a success verdict and manual reading order stays available', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog')
  const name = page.locator('.fullName')
  await inspect(page)
  await expect(dialog).toContainText('Add your details before testing')
  await expect(dialog.locator('.pdf-verdict')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await name.fill('桜 田中')
  await inspect(page)
  await expect(dialog).toContainText('Some characters need fonts from your device')
  await expect(dialog.locator('.pdf-verdict')).toHaveCount(0)
  await dialog.locator('[data-action=plain-text]').press('Enter')
  await expect(dialog.locator('.reading')).toContainText('桜 田中')
  await page.keyboard.press('Escape')
  await expect(page.locator('.review-btn')).toBeFocused()
  await expect(name).toHaveText('桜 田中')
  await expect(name).toBeEditable()
})

test('a failed PDF font leaves the document intact and Back to checks allows a retry', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  const name = page.locator('.fullName')
  await name.fill('Sam Alvarez')
  await page.route('**/*.woff', (route) => route.abort())
  await inspect(page)
  await expect(dialog).toContainText('A font could not load')
  await expect(dialog.locator('.pdf-verdict')).toHaveCount(0)
  await expect(page.locator('#resume')).not.toHaveClass(/preview/)
  await page.unroute('**/*.woff')
  await dialog.locator('[data-action=inspect]').press('Enter')
  await dialog.locator('[data-action=verify-pdf]').press('Enter')
  await expect(dialog.locator('.pdf-verdict .reading')).toHaveText('Sam Alvarez', { timeout: 10000 })
  await page.keyboard.press('Escape')
  await expect(page.locator('.review-btn')).toBeFocused()
  await expect(name).toBeEditable()
})

test('leaving a page clears the comparison before a browser can cache it for Back navigation', async ({
  page,
}) => {
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  const input = page.locator('#job-description')
  const match = page.locator('#job-match')
  await input.fill('PrismAlloy and customer service')
  await input.press('Control+Enter')
  await expect(match.locator('#job-missing')).toContainText('PrismAlloy')

  // A browser can freeze the page before the dialog's queued close event runs.
  // Inspect both the input and results in the same task, including on a detached dialog.
  const cached = await match.evaluate((dialog) => {
    const field = dialog.querySelector('textarea')!
    const results = dialog.querySelector('#job-results')!
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    return { value: field.value, keptTerms: results.textContent?.includes('PrismAlloy') }
  })
  expect(cached).toEqual({ value: '', keptTerms: false })
  await expect(match).toHaveCount(0)
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  await expect(input).toHaveValue('')
  await expect(match.locator('#job-results')).toBeHidden()
})
