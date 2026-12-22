import { expect, test } from '@playwright/test'

test('How it works shows a silent, read-only walkthrough and opens the chosen blank template', async ({
  page,
}) => {
  const requests: string[] = []
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  page.on('request', (req) => requests.push(req.url(), req.postData() ?? ''))
  await page.goto('/')
  const demo = page.locator('#how-it-works')
  await expect(demo).toHaveAccessibleName('How it works')
  await expect(page.locator('textarea, [contenteditable], audio, video, iframe')).toHaveCount(0)
  await expect(demo.getByRole('button')).toHaveCount(1)
  await expect(demo.locator('.demo-stage')).toHaveAttribute('aria-hidden', 'true')
  const start = demo.getByRole('link')
  await expect(start).toHaveAccessibleName('Create my resume')
  await expect(start).toHaveAttribute('href', '/editor/?start=blank&template=rail')
  await page.locator('.showcase [data-layout=signal]').press('Enter')
  await page.locator('#language').selectOption('id')
  await expect(demo).toHaveAccessibleName('Cara kerja')
  await expect(start).toHaveAccessibleName('Buat CV saya')
  await expect(start).toHaveAttribute('href', '/editor/?start=blank&template=signal')
  await expect(demo.locator('[data-bar]')).toContainText('Unduh PDF')
  await start.press('Enter')
  await expect(page.locator('#start-design')).toHaveText('Signal')
  await page.locator('[data-action=start-first]').press('Enter')
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(page.locator('#resume')).not.toContainText('Jamie Lee')
  expect(requests.join(' ')).not.toMatch(/jamie|120 mahasiswa/i)
  expect(downloads).toEqual([])
})

for (const language of ['en', 'id']) {
  test(`walkthrough and creation link stay together without clipping or shifting in ${language}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((lang) => localStorage.setItem('resumesuper:language', lang), language)
    await page.goto('/#how-it-works')
    const demo = page.locator('#how-it-works')
    await expect(demo.getByRole('button')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [1440, 1024, 801, 800, 461, 401, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const result = await demo.evaluate((section) => {
        const stage = section.querySelector('.demo-stage')!.getBoundingClientRect()
        const button = section.querySelector('button')!.getBoundingClientRect()
        const link = section.querySelector('a')!.getBoundingClientRect()
        return {
          height: section.offsetHeight,
          target: Math.min(button.width, button.height, link.height),
          overflow: [
            section,
            ...section.querySelectorAll<HTMLElement>('.demo-player,.demo-stage,.demo-transport'),
          ].some((el) => el.scrollWidth > el.clientWidth + 1),
          ratio: stage.width / stage.height,
        }
      })
      expect(result.overflow, width + 'px').toBe(false)
      expect(result.height).toBeLessThanOrEqual(650)
      expect(result.target).toBeGreaterThanOrEqual(44)
      expect(result.ratio).toBeCloseTo(600 / 356, 1)
    }
  })
}
