import { expect, test } from '@playwright/test'

test('the demo offers file import next to a clean start and returns to the example on cancel', async ({
  page,
  browserName,
}) => {
  await page.goto('/editor/?example=1')
  const start = page.locator('#example')
  const bringFile = page.locator('[data-action=import-start]')
  await expect(start).toBeVisible()
  // On macOS WebKit, Option+Tab includes buttons in the tab order.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await start.press(tab)
  await expect(bringFile).toBeFocused()
  await expect(bringFile).toHaveAccessibleName('Import PDF or Word')
  await page.keyboard.press('Enter')
  await expect(page.locator('#import-choose')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(bringFile).toBeFocused()
  await expect(page.locator('.fullName')).toHaveText('Olivia Bennett')
  await page.keyboard.press('Shift+' + tab)
  await page.keyboard.press('Enter')
  await page.locator('[data-action=start-first]').press('Enter')
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(bringFile).toBeHidden()
})

test('switching design controls keeps the example in place and field advice fits a short laptop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1152, height: 650 })
  await page.goto('/editor/?example=1')
  await expect(page.locator('.welcome-note')).toHaveText('Free PDF. No account needed.')
  await page.evaluate(() => document.fonts.ready)
  const canvas = page.locator('#workspace')
  const top = await canvas.evaluate((node) => node.getBoundingClientRect().top)
  for (const action of ['design', 'content']) {
    await page.locator(`.tabs [data-action=${action}]`).click()
    await expect(page.locator('[data-action=import-start]')).toBeVisible()
    expect(await canvas.evaluate((node) => node.getBoundingClientRect().top)).toBe(top)
  }
  await page.locator('#example').click()
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.locator('#guide-text')).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press('Enter')
  await expect(page.locator('.role')).toBeFocused()
  await expect(page.locator('#guide-text')).toContainText('Receptionist')
  await expect(page.locator('#hint')).toBeInViewport({ ratio: 0.99 })
})

test.describe('Compact example', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true })

  test('the Indonesian import shortcut stays available on Design and storage remains reachable after dismissing the tip', async ({
    page,
  }) => {
    await page.goto('/editor/?example=1')
    const tools = page.locator('.mobile-tools')
    const close = page.locator('button[data-action=close-panel]')
    await tools.tap()
    await page.locator('[data-action=language]').tap()
    await page.locator('[data-language=id]').tap()
    await page.locator('.tabs [data-action=design]').tap()
    await close.tap()
    const bringFile = page.locator('[data-action=import-start]')
    await expect(bringFile).toHaveAccessibleName('Impor PDF atau Word')
    for (const button of [bringFile, page.locator('#example'), tools, page.locator('.review-btn')]) {
      await expect(button).toBeInViewport({ ratio: 0.99 })
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await bringFile.tap()
    await expect(page.locator('#import-dialog')).toHaveAccessibleName('Impor PDF atau Word')
    await page.locator('#import-dialog header button').tap()
    await tools.tap()
    await page.locator('.tabs [data-action=content]').tap()
    await page.locator('[data-action=dismiss]').tap()
    await close.tap()
    await expect(bringFile).toBeHidden()
    await expect(page.locator('#example')).toBeInViewport({ ratio: 0.99 })
    await expect(page.locator('#status')).toBeInViewport({ ratio: 0.99 })
    await page.locator('#status').tap()
    await expect(page.locator('[data-action=backup]')).toBeVisible()
  })
})
