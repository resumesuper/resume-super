import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 320, height: 555 }, hasTouch: true })

test('canceling a slow import cannot steal focus from a new phone draft', async ({ page }) => {
  await page.goto('/editor/?example=1')
  const shortcut = page.locator('[data-action=import-start]')
  const editor = page.locator('#touch-editor')
  const name = editor.getByRole('textbox', { name: 'Your name' })
  const importer = /\/(?:assets\/importer-[^/]+\.js|src\/importer\.ts)(?:\?.*)?$/
  let release!: () => void
  const hold = new Promise<void>((resolve) => (release = resolve))
  await page.route(importer, async (route) => {
    await hold
    await route.continue()
  })
  // The shortcut is mounted before the editor toolbar is shown and focusable.
  await expect(shortcut).toBeVisible()
  const loading = page.waitForRequest(importer)
  try {
    await shortcut.press('Enter')
    await loading
    await expect(page.getByRole('dialog')).toHaveAccessibleName('Import PDF or Word')
    await page.keyboard.press('Escape')
    await expect(shortcut).toBeFocused()
    await page.locator('#example').tap()
    await page.locator('[data-action=start-first]').tap()
    await name.fill('Sam')
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
  }

  // Wait for the same lazy module, including its dependencies, to finish.
  await page.evaluate(
    async (url) => {
      await import(url)
    },
    (await loading).url(),
  )
  await expect(page.locator('#import-dialog')).toHaveCount(0)
  await expect(name).toBeFocused()
  await page.keyboard.type(' Rivera')
  await editor.getByRole('button', { name: 'Save & close', exact: true }).tap()
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
})

test('only pending phone edits request a warning before leaving, including formatting', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').tap()
  const sheet = page.locator('#touch-editor')
  const field = sheet.getByRole('textbox')
  const action = (name: string) => sheet.getByRole('button', { name, exact: true })
  // Check the app's request, independent of browser-specific prompt policies.
  const requestsWarning = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  await expect(field).toBeFocused()
  expect(await requestsWarning()).toBe(false)
  await field.fill('Sam Rivera')
  expect(await requestsWarning()).toBe(true)
  await action('Save & close').tap()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  expect(await requestsWarning()).toBe(false)

  const line = page.locator('.bullet .body').first()
  await line.tap()
  expect(await requestsWarning()).toBe(false)
  await field.fill('Coordinated registration for 80 guests.')
  expect(await requestsWarning()).toBe(true)
  await action('Cancel').tap()
  expect(await requestsWarning()).toBe(false)
  await expect(line).toBeEmpty()

  await page.locator('.fullName').tap()
  await field.selectText()
  expect(await requestsWarning()).toBe(false)
  await action('Bold').tap()
  expect(await requestsWarning()).toBe(true)
  await page.keyboard.press('Escape')
  expect(await requestsWarning()).toBe(false)
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
  await expect(page.locator('.fullName strong')).toHaveCount(0)
  await expect(line).toBeEmpty()
})
