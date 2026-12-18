import { expect, test } from '@playwright/test'

test('practice previews the chosen design and typed text in place without downloads', async ({ page }) => {
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#how-it-works')
  const demo = page.locator('#how-it-works')
  const line = demo.getByRole('textbox')
  const preview = demo.locator('[data-demo-preview]')
  const toggle = demo.locator('[data-demo-toggle]')
  const custom = 'Welcomed <strong>guests</strong> 🌱'
  await line.fill(custom)
  await page.evaluate(() => document.fonts.ready)
  const position = () => toggle.evaluate((button) => button.offsetTop)
  const top = await position()
  await toggle.press('Enter')
  expect(await position()).toBe(top)
  await expect(toggle).toHaveAccessibleName('Back to editing')
  await expect(demo.getByRole('status')).toContainText('Resume preview shown')
  await expect(line).toBeHidden()
  await expect(demo.locator('[data-demo-improve]')).toBeHidden()
  await expect(preview).toHaveText(custom)
  await expect(preview.locator('strong')).toHaveCount(0)
  await demo.getByRole('button', { name: 'Graduate' }).press('Space')
  await expect(demo.getByRole('article')).toHaveAttribute('data-template', 'graduate')
  await expect(preview).toHaveText(custom)
  await toggle.press('Escape')
  await expect(line).toBeFocused()
  await expect(line).toHaveValue(custom)

  const unbroken = 'W'.repeat(160)
  await line.fill(unbroken)
  await toggle.click()
  await expect(preview).toHaveText(unbroken)
  expect(
    await demo.evaluate(
      (el) => el.scrollWidth <= el.clientWidth && !el.getAnimations({ subtree: true }).length,
    ),
  ).toBe(true)
  await toggle.press('Space')
  await expect(line).toHaveValue(unbroken)
  await line.fill('')
  await toggle.press('Enter')
  await expect(preview).toBeHidden()
  await expect(toggle).toHaveAccessibleName('Back to editing')
  expect(downloads).toHaveLength(0)
})

test('the practice preview follows the language and resets on leaving', async ({ page }) => {
  await page.goto('/#how-it-works')
  const demo = page.locator('#how-it-works')
  await demo.locator('[data-demo-design=studio]').click()
  await demo.locator('[data-demo-improve]').click()
  const toggle = demo.getByRole('button', { name: 'Preview resume' })
  const top = await toggle.evaluate((button) => button.offsetTop)
  await toggle.click()
  expect(await demo.locator('[data-demo-toggle]').evaluate((button) => button.offsetTop)).toBe(top)
  await page.locator('#language').selectOption('id')
  await expect(demo.getByRole('article')).toHaveAttribute('data-template', 'studio')
  await expect(demo.locator('[data-demo-preview]')).toHaveText(
    'Mengatur pendaftaran 120 mahasiswa di bursa kerja kampus.',
  )
  await demo.getByRole('button', { name: 'Kembali mengedit' }).press('Enter')
  await expect(demo.getByRole('textbox')).toBeFocused()
  await demo.getByRole('textbox').fill('Fictional practice only')
  await demo.getByRole('button', { name: 'Pratinjau CV' }).click()
  await expect(demo.locator('[data-demo-preview]')).toHaveText('Fictional practice only')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(demo.locator('[data-demo-preview]')).toBeEmpty()
  await expect(demo.getByRole('textbox')).toHaveValue('Membantu di bursa kerja.')
})
