import { expect, test } from '@playwright/test'

for (const language of ['en', 'id']) {
  test(`practice controls stay in place across designs, examples and preview in ${language}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((lang) => localStorage.setItem('resumesuper:language', lang), language)
    await page.goto('/#how-it-works')
    const demo = page.locator('#how-it-works')
    const line = demo.getByRole('textbox')
    await expect(line).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const layout = () =>
      page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            '#how-it-works, .demo-controls, [data-demo-start], [data-demo-paper], .demo-job, .demo-modes, [data-demo-toggle], #ai',
          ),
          (el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return [x, y + scrollY, width, height].map(Math.round)
          },
        ),
      )
    for (const width of [1440, 801, 390, 320]) {
      await page.setViewportSize({ width, height: 840 })
      await demo.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      const initial = await layout()
      const top = await page.evaluate(() => scrollY)
      for (const action of [
        'design=graduate',
        'design=studio',
        'improve',
        'toggle',
        'design=classic',
        'toggle',
        'improve',
      ]) {
        await demo.locator(`[data-demo-${action}]`).click()
        expect(await layout(), `${width}px, ${action}`).toEqual(initial)
        expect(await page.evaluate(() => scrollY)).toBe(top)
        if (action === 'improve') {
          await expect(line).not.toBeFocused()
          expect(await line.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
        }
      }
    }
  })
}

test('the practice editor sends only a template choice to the real editor', async ({ page }) => {
  const marker = 'FictionalPracticeBullet'
  const events: string[] = []
  page.on('request', (request) => events.push(request.url(), request.postData() ?? ''))
  page.on('console', (event) => events.push(event.text()))

  await page.goto('/#how-it-works')
  const demo = page.getByRole('region', { name: 'Try editing a resume' })
  const line = demo.getByRole('textbox', { name: 'Edit this sample bullet' })
  const start = demo.getByRole('link', { name: 'Create my resume' })
  await expect(demo.getByRole('listitem')).toHaveCount(0)
  await expect(line).toHaveAccessibleDescription('Edit the highlighted line. This sample isn’t saved.')
  await expect(start).toHaveAccessibleDescription('Classic')
  await expect(start).toHaveClass(/ui-primary/)
  await expect(demo.getByRole('button', { name: 'Preview resume' })).not.toHaveClass(/ui-primary/)
  await expect(demo.locator('[data-demo-role]')).toHaveText('Business Student')
  await expect(demo.locator('[data-demo-title]')).toHaveText('Event Volunteer')
  await expect(line).toHaveValue('Helped at a career fair.')
  await line.fill(marker)
  await demo.getByRole('button', { name: 'Try an example' }).press('Enter')
  await expect(line).toBeFocused()
  await expect(line).toHaveValue('Organized check-in for 120 students at the campus career fair.')
  await demo.getByRole('button', { name: 'Undo example' }).press('Space')
  await expect(line).toHaveValue(marker)

  for (const design of ['Studio', 'Classic', 'Graduate']) {
    const button = demo.getByRole('button', { name: design })
    await button.press('Enter')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(demo.locator('[aria-pressed=true]')).toHaveCount(1)
    await expect(demo.getByRole('article')).toHaveAttribute('data-template', design.toLowerCase())
    await expect(start).toHaveAccessibleDescription(design)
    await expect(start).toHaveAttribute('href', '/editor/?template=' + design.toLowerCase())
    await expect(line).toHaveValue(marker)
  }

  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(marker)
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(marker)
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
  const custom = 'Welcomed guests.'
  await language.selectOption('id')
  await expect(demo).toHaveAccessibleName('Coba edit CV')
  await expect(line).toHaveAccessibleDescription('Ubah kalimat yang disorot. Contoh ini tidak disimpan.')
  await expect(demo.locator('[data-demo-role]')).toHaveText('Mahasiswa Bisnis')
  await expect(demo.locator('[data-demo-title]')).toHaveText('Relawan Acara')
  await expect(line).toHaveValue('Membantu di bursa kerja.')
  await line.fill(custom)
  await studio.click()
  await language.selectOption('en')
  await expect(line).toHaveValue(custom)
  await demo.getByRole('button', { name: 'Try an example' }).click()
  await language.selectOption('id')
  await expect(line).toHaveValue('Mengatur pendaftaran 120 mahasiswa di bursa kerja kampus.')
  await expect(studio).toHaveAttribute('aria-pressed', 'true')
  const start = demo.getByRole('link', { name: 'Buat CV saya' })
  await expect(start).toHaveAccessibleDescription('Studio')
  await expect(start).toHaveAttribute('href', '/editor/?template=studio')
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(demo.getByRole('button', { name: 'Pratinjau CV' })).toBeVisible()
  expect(await demo.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await demo.getByRole('button', { name: 'Urungkan contoh' }).click()
  await expect(line).toHaveValue(custom)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(line).toHaveValue('Membantu di bursa kerja.')
  await expect(demo.getByRole('button', { name: 'Classic' })).toHaveAttribute('aria-pressed', 'true')
  await expect(start).toHaveAttribute('href', '/editor/?template=classic')
})

test('the editable example and its start action fit together on desktop and phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#how-it-works')
  const demo = page.locator('#how-it-works')
  await expect(demo.getByRole('textbox')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const language of ['en', 'id']) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('#language').selectOption(language)
    for (const [width, height] of [
      [1440, 500],
      [390, 640],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height })
      const dimensions = await demo.evaluate((section) => ({
        height: section.offsetHeight,
        overflow: section.scrollWidth - section.clientWidth,
        targets: Array.from(
          section.querySelectorAll('a,button,textarea'),
          (el) => el.getBoundingClientRect().height,
        ),
      }))
      expect(dimensions.height).toBeLessThanOrEqual(height)
      expect(dimensions.overflow).toBeLessThanOrEqual(1)
      expect(Math.min(...dimensions.targets)).toBeGreaterThanOrEqual(44)
    }
  }
})
