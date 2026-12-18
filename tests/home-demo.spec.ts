import { expect, test } from '@playwright/test'

test('the practice editor sends only a template choice to the real editor', async ({ page }) => {
  const marker = 'FictionalPracticeBullet'
  const events: string[] = []
  page.on('request', (request) => events.push(request.url(), request.postData() ?? ''))
  page.on('console', (event) => events.push(event.text()))

  await page.goto('/#how-it-works')
  const demo = page.getByRole('region', { name: 'How it works' })
  const line = demo.getByRole('textbox', { name: 'Edit this sample bullet' })
  await expect(demo.getByRole('listitem')).toHaveCount(3)
  await expect(demo.locator('[data-demo-role]')).toHaveText('Communication Design Graduate')
  await expect(demo.locator('[data-demo-title]')).toHaveText('Transit maps for commuters')
  await expect(line).toHaveValue('Helped with a transit map.')
  await line.fill(marker)
  await demo.getByRole('button', { name: 'Try an example' }).press('Enter')
  await expect(line).toBeFocused()
  await expect(line).toHaveValue('Tested high-contrast transit maps with 16 commuters.')
  await demo.getByRole('button', { name: 'Undo example' }).press('Space')
  await expect(line).toHaveValue(marker)

  for (const design of ['Studio', 'Classic', 'Graduate']) {
    const button = demo.getByRole('button', { name: design })
    await button.press('Enter')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(demo.locator('[aria-pressed=true]')).toHaveCount(1)
    await expect(demo.getByRole('article')).toHaveAttribute('data-template', design.toLowerCase())
    await expect(line).toHaveValue(marker)
  }

  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(marker)
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(marker)
  const start = demo.getByRole('link', { name: 'Start with Graduate' })
  await expect(start).toHaveAttribute('href', '/editor/?template=graduate')
  await start.press('Enter')
  await expect(page.locator('#start-design')).toHaveText('Graduate')
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(page.locator('#resume')).not.toContainText(marker)
  expect(events.join(' ')).not.toContain(marker)
})

test('switching languages keeps practice edits and translates the sample until the visitor leaves', async ({
  page,
}) => {
  await page.goto('/#how-it-works')
  const demo = page.locator('#how-it-works')
  const line = demo.getByRole('textbox')
  const language = page.locator('#language')
  const studio = demo.getByRole('button', { name: 'Studio' })
  const custom = 'Mapped a fictional bus route.'
  await language.selectOption('id')
  await expect(demo.locator('[data-demo-role]')).toHaveText('Lulusan Desain Komunikasi Visual')
  await expect(demo.locator('[data-demo-title]')).toHaveText('Peta transportasi umum untuk komuter')
  await expect(line).toHaveValue('Membantu membuat peta transportasi umum.')
  await line.fill(custom)
  await studio.click()
  await language.selectOption('en')
  await expect(line).toHaveValue(custom)
  await demo.getByRole('button', { name: 'Try an example' }).click()
  await language.selectOption('id')
  await expect(line).toHaveValue('Menguji peta transportasi umum berkontras tinggi bersama 16 komuter.')
  await expect(studio).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(demo.getByRole('button', { name: 'Unduh PDF contoh' })).toBeVisible()
  expect(await demo.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await demo.getByRole('button', { name: 'Urungkan contoh' }).click()
  await expect(line).toHaveValue(custom)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(line).toHaveValue('Membantu membuat peta transportasi umum.')
  await expect(demo.getByRole('button', { name: 'Classic' })).toHaveAttribute('aria-pressed', 'true')
})
