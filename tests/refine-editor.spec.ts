import { expect, test } from '@playwright/test'
import { gzipSync } from 'node:zlib'

test('setup leads with section order, and Review keeps file formats together and the backup separate', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.goto('/editor/?start=blank&template=rail')
  const dialog = page.locator('dialog[open]')
  const title = dialog.locator('#dialog-title')
  const close = dialog.locator('[data-action=close]')
  await expect(title).toBeFocused()
  await expect(title).toHaveCSS('outline-style', 'none')
  await expect(close).toHaveCSS('outline-style', 'none')
  await page.keyboard.press(tab)
  await expect(close).toBeFocused()
  await expect(close).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press(tab)
  await expect(dialog.locator('[data-action=start-first]')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('.fullName').fill('Sam Rivera')
  await page.locator('.email').fill('sam@example.com')
  await page.locator('[data-action=utilities]').press('Enter')
  const tailor = page.locator('#companion [data-shortcut=ai-tailor]')
  await expect(tailor).toHaveAccessibleName('Tailor my resume')
  await expect(tailor).toHaveAccessibleDescription('Match and edit a copy')
  await expect(page.locator('#companion [data-shortcut=tailor]')).toHaveAccessibleName('Make a copy')
  await page.locator('[data-action=content]').press('Enter')
  await page.locator('.review-btn').press('Enter')
  await expect(dialog.locator('[data-action=ai-tailor]')).toContainText('Tailor my resume')
  await expect(dialog.locator('.issue')).toContainText('education, a project or skills')
  await dialog.locator('.issue').press('Enter')
  await expect(page.locator('[data-kind=school] .title').first()).toBeFocused()
  await page.locator('.review-btn').press('Enter')
  const files = dialog.locator('[data-action=formats]')
  await expect(files).toHaveAccessibleName(/Download options/)
  await dialog.locator('[data-action=plain-text]').press(tab)
  await expect(files).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog.locator('[data-format=download]')).toContainText('My design PDF')
  await expect(dialog.locator('[data-format=standard]')).toContainText('Standard PDF')
  await expect(dialog.locator('[data-format]')).toHaveCount(4)
  await expect(dialog.getByRole('heading', { name: 'Private backup' })).toBeVisible()
  await expect(dialog.locator('[data-shortcut=backup]')).toContainText('hidden details')
  await page.keyboard.press('Escape')
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
})

test('history moves with the phone controls, leaving local status readable and the last field reachable', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').press('Enter')
  await page.locator('.fullName').fill('Sari Handoko')
  const line = page.locator('[data-kind=project] .body').first()
  await line.fill(Array.from({ length: 70 }, (_, i) => 'Kegiatan ' + i).join('\n'))
  await expect(page.locator('#status')).toHaveText('Disimpan lokal')
  const status = page.locator('#status span')
  for (const [width, height] of [
    [320, 500],
    [320, 640],
    [390, 640],
    [820, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await expect(status).toBeVisible()
    await expect.poll(() => status.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    for (const item of ['.bar', '.tools', '.phone-start'])
      expect(await page.locator(item).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(
        1,
      )
    const undo = page.locator('[data-action=undo]')
    await page.locator('#workspace').evaluate((el) => (el.scrollTop = el.scrollHeight))
    await expect(undo).toBeInViewport({ ratio: 0.99 })
    if (width < 761) {
      await expect(page.locator('.phone-start [data-action=continue-writing]')).toBeInViewport({
        ratio: 0.99,
      })
      const bounds = await page.locator('#workspace').boundingBox()
      expect((await undo.boundingBox())!.y).toBeGreaterThanOrEqual(bounds!.height + bounds!.y)
    }
  }
  await page.locator('[data-action=undo]').press('Enter')
  await expect(line).toBeEmpty()
  await page.locator('[data-action=redo]').press('Enter')
  await expect(line).toContainText('Kegiatan 69')
})

test('failure to load the editor preserves the dashboard and never creates a phantom draft', async ({
  page,
}) => {
  await page.route('**/assets/editor-input-*.js', (r) => r.abort())
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('dialog[open]')).toContainText('The editor could not load.')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('.empty-list')).toBeVisible()
  await expect(page.locator('.doc-main')).toHaveCount(0)
})

test('returning in Indonesian loads only local UI copy and stays under the initial script budget', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').press('Enter')
  await page.locator('.fullName').fill('Sari Handoko')
  await expect(page.locator('#status')).toHaveText('Disimpan lokal')
  await page.locator('[data-action=utilities]').press('Enter')
  const tailor = page.locator('#companion [data-shortcut=ai-tailor]')
  await expect(tailor).toHaveAccessibleName('Sesuaikan CV saya')
  await expect(tailor).toHaveAccessibleDescription('Cocokkan dan edit salinan')
  await page.locator('[data-action=content]').press('Enter')
  await page.locator('.review-btn').press('Enter')
  await expect(page.locator('dialog[open] [data-action=ai-tailor]')).toContainText('Sesuaikan CV saya')
  await page.keyboard.press('Escape')
  const scripts = new Set<string>()
  const requests: string[] = []
  await page.route('**/*', (route) => route.continue())
  page.on('request', (req) => {
    requests.push(req.url())
    if (req.resourceType() === 'script') scripts.add(req.url())
  })
  await page.goto('/dashboard/')
  await expect(page.locator('.desk-open')).toHaveText('Buka CV')
  await expect(page.locator('.doc-main .paper-preview')).toBeVisible()
  const origin = new URL(page.url()).origin
  expect(requests.every((url) => url.startsWith(origin + '/'))).toBe(true)
  expect(requests.some((url) => /\/assets\/id-[\da-f]+\.json$/.test(url))).toBe(true)
  expect(requests.join(' ')).not.toMatch(/Handoko|editor-input-|\/assets\/(pdf|word)-/)
  expect(scripts.size).toBeGreaterThan(0)
  let bytes = 0
  for (const url of scripts) bytes += gzipSync(await (await page.request.get(url)).body()).byteLength
  expect(bytes).toBeLessThanOrEqual(50000)
})

test('canceling a slow language switch keeps a subsequent phone edit attached to the page', async ({
  page,
}) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  const copy = '**/assets/id-*.json'
  await page.route(copy, async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('#sidebar [data-action=language]').click()
  const request = page.waitForRequest(copy)
  await page.locator('[data-language=id]').click()
  await request
  await expect(page.locator('dialog[open] [role=status]')).toHaveText('Opening…')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 375, height: 667 })
  await page.locator('#resume .fullName').click()
  const sheet = page.locator('#touch-editor')
  await sheet.locator('input:visible').fill('Sari Handoko')
  const response = page.waitForResponse(copy)
  release()
  await (await response).finished()
  await sheet.locator('[type=submit]').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('#resume .fullName')).toHaveText('Sari Handoko')
})
