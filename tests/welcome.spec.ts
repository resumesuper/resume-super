import { expect, test } from '@playwright/test'

test('starting a resume with the keyboard keeps the selected template and leaves the example behind', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  const welcome = page.locator('.welcome-copy')
  const start = page.locator('#example')
  await expect(welcome).toContainText('Select any text to edit it')
  await expect(start).toHaveAccessibleDescription(/no example text or photo/)
  await start.press('Enter')
  const chooser = page.getByRole('dialog', { name: 'Start a new resume' })
  await expect(chooser).toContainText('Your other resumes stay here.')
  await page.keyboard.press('Escape')
  await expect(start).toBeFocused()
  await page.keyboard.press('Enter')
  const change = chooser.getByRole('button', { name: 'Change template' })
  await expect(change).toHaveAccessibleDescription('Classic')
  await change.press('Enter')
  await page.getByRole('button', { name: 'Choose Graduate' }).press('Enter')
  await expect(change).toHaveAccessibleDescription('Graduate')
  const more = chooser.locator('.start-more summary')
  await expect(more).toHaveText('Other ways to start')
  await expect(chooser.locator('.start-alternatives')).toBeHidden()
  await expect(chooser.locator('[data-action=restore]')).toHaveCount(0)
  await more.press('Enter')
  for (const name of ['Guide me', 'Template studio', 'See examples', 'Import PDF or Word'])
    await expect(chooser.getByRole('button', { name, exact: true })).toBeVisible()
  for (const action of ['guide', 'studio'])
    await expect(chooser.locator('[data-action=' + action + ']')).toHaveAttribute('data-template', 'graduate')
  await more.press('Space')
  await expect(chooser.locator('.start-alternatives')).toBeHidden()
  const options = chooser.getByRole('group', { name: 'Choose your starting sections' })
  await expect(options).toHaveAccessibleDescription('You can rearrange the sections later.')
  await options.getByRole('button', { name: /First job/ }).press('Enter')
  await expect(welcome).toBeHidden()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'graduate')
  await expect(page.locator('#resume .portrait img')).toHaveCount(0)
  const name = page.locator('.fullName')
  await expect(name).toBeFocused()
  await expect(name).toBeEmpty()
  await page.keyboard.type('Rae Diaz')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(name).toHaveText('Rae Diaz')
  await expect(welcome).toBeHidden()
  await expect(start).toBeHidden()
})

test.describe('Compact example', () => {
  test.use({ viewport: { width: 320, height: 590 }, isMobile: true, hasTouch: true })

  test('the introduction and all start options are reachable in both languages', async ({ page }) => {
    await page.goto('/editor/?example=1')
    await page.locator('.fullName').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const start = page.locator('#example')
    const chooser = page.locator('dialog:has(.start-summary)')
    for (const lang of ['en', 'id']) {
      if (lang === 'id') {
        await page.locator('.mobile-tools').tap()
        await page.locator('[data-action=language]').tap()
        await page.locator('[data-language=id]').tap()
        await page.locator('button[data-action=close-panel]').tap()
      }
      await expect(page.locator('.welcome-copy')).toContainText(
        lang === 'en' ? 'Try this example' : 'Coba contoh ini',
      )
      await expect(start).toBeInViewport({ ratio: 1 })
      expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      for (const selector of ['.fullName', '.writing-trigger', '.review-btn']) {
        // A scaled page can report 0.99999958 even when all four edges are on screen.
        const item = page.locator(selector)
        await expect(item).toBeInViewport({ ratio: 0.99999 })
        const box = (await item.boundingBox())!
        expect(
          Math.min(box.x, box.y, 320 - box.x - box.width, 590 - box.y - box.height),
        ).toBeGreaterThanOrEqual(0)
      }
      await start.tap()
      await expect(chooser).toHaveAccessibleName(lang === 'en' ? 'Start a new resume' : 'Buat CV baru')
      await expect(chooser.locator('.start-note')).toContainText(
        lang === 'en' ? 'no example text or photo' : 'tidak berisi teks atau foto contoh',
      )
      await expect(chooser.locator('.start-options button')).toHaveCount(4)
      await expect(chooser.locator('[data-action=start-freelance]')).toHaveAccessibleName(
        lang === 'en' ? /^Freelancer\b/ : /^Pekerja lepas\b/,
      )
      const more = chooser.locator('.start-more summary')
      await expect(more).toHaveText(lang === 'en' ? 'Other ways to start' : 'Cara lain untuk memulai')
      await expect(more).toBeInViewport({ ratio: 1 })
      await expect(chooser.locator('.start-alternatives')).toBeHidden()
      for (const button of await chooser.getByRole('button').all()) {
        await expect(button).toBeInViewport({ ratio: 1 })
      }
      await more.tap()
      const choices = chooser.locator('.start-alternatives button')
      await expect(choices).toHaveCount(4)
      for (const choice of await choices.all()) {
        await expect(choice).toBeVisible()
        expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
      expect(await chooser.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      await more.tap()
      await chooser.locator('[data-action=close]').tap()
    }
  })

  test('a long title leaves preview and download in the top row', async ({ page }) => {
    await page.goto('/editor/?example=1')
    await page.locator('.fullName').waitFor()
    const title = 'Application for the summer library volunteer program at Oak Bend'
    await page.locator('#rename').tap()
    await page.locator('#rename-input').fill(title)
    await page.locator('#rename-input').press('Enter')
    await expect(page.locator('#doc-title')).toHaveText(title)
    for (const width of [320, 541, 1024]) {
      await page.setViewportSize({ width, height: 800 })
      const row = (await page.locator('.draft-state').boundingBox())!
      const rename = (await page.locator('#rename').boundingBox())!
      expect(rename.x + rename.width).toBeLessThanOrEqual(row.x + row.width)
      for (const selector of ['#preview', '#download']) {
        const action = (await page.locator(selector).boundingBox())!
        expect(action.y + action.height).toBeLessThanOrEqual(row.y + row.height)
        await expect(page.locator(selector)).toBeInViewport({ ratio: 1 })
      }
    }
  })
})
