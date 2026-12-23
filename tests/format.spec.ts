import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { Draft } from '../src/backup'

const bullet = 'Helped 80 guests sign in'
const site = 'https://example.org/work'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('#example')).toBeHidden()
})

// Move by keyboard through the same line even after formatting breaks it into several text nodes.
async function select(page: Page, start: number, end: number) {
  await page.keyboard.press('Home')
  for (let i = 0; i < start; i++) await page.keyboard.press('ArrowRight')
  for (let i = start; i < end; i++) await page.keyboard.press('Shift+ArrowRight')
}

async function link(page: Page, value: string) {
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog', { name: 'Edit link' })
  const input = dialog.getByRole('textbox')
  await expect(input).toBeFocused()
  await input.fill(value)
  await input.press('Enter')
  await expect(dialog).toBeHidden()
}

async function download(page: Page, button: Locator) {
  const pending = page.waitForEvent('download', { timeout: 8000 })
  await button.click()
  return readFile(await (await pending).path())
}

test('keyboard formatting preserves overlapping styles through edits, bullet splits, undo and reload', async ({
  page,
}) => {
  const lines = page.locator('.bullet .body')
  const line = lines.first()
  await line.fill(bullet)
  await select(page, 0, 9)
  await page.keyboard.press('Control+b')
  const tools = page.getByRole('group', { name: 'Format selected text' })
  await expect(tools.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true')
  await expect(line).toBeFocused()
  await expect(line.locator('strong')).toHaveCSS('font-weight', '700')
  await select(page, 7, 16)
  await page.keyboard.press('Control+i')
  await expect(line.locator('em').first()).toHaveCSS('font-style', 'italic')
  await expect(line.locator('em strong')).toHaveText('80')
  await link(page, site)
  await expect(line).toBeFocused()
  await expect(line.locator('a strong')).toHaveText('80')
  await expect(tools.getByRole('button', { name: 'Edit link' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Control+k')
  await expect(page.locator('.link-dialog input')).toHaveValue(site)
  await page.keyboard.press('Escape')
  await expect(line).toBeFocused()
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe('80 guests')
  await page.keyboard.press('Control+z')
  await expect(line.locator('a')).toHaveCount(0)
  await expect(line.locator('em strong')).toHaveText('80')
  await page.keyboard.press('Control+Shift+z')
  await expect(line.locator('a strong')).toHaveText('80')
  await select(page, 8, 8)
  await page.keyboard.type('0')
  await expect(line.locator('a em strong')).toHaveText('800')
  await page.keyboard.press('Enter')
  await expect(lines).toHaveCount(2)
  await expect(line).toHaveText('Helped 80')
  await expect(lines.nth(1)).toBeFocused()
  await expect(lines.nth(1)).toHaveText('0 guests sign in')
  await expect(lines.nth(1).locator('a em strong')).toHaveText('0')
  await page.keyboard.press('Control+z')
  await expect(lines).toHaveCount(1)
  await expect(line).toHaveText('Helped 800 guests sign in')
  await page.keyboard.press('Control+Shift+z')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(lines).toHaveCount(2)
  await expect(line.locator('a em strong')).toHaveText('80')
  await expect(lines.nth(1).locator('a em strong')).toHaveText('0')
  await expect(lines.nth(1).locator('a').first()).toHaveAttribute('href', site)
})

test('link editing stays local, rejects unsafe destinations and writes a readable PDF annotation', async ({
  page,
}) => {
  // A literal unmatched parenthesis is valid in a URL and needs escaping in a PDF string.
  const address = 'https://example.org/project(s?item=1&ref=cv'
  let requested = false
  await page.route('https://example.org/**', async (route) => {
    requested = true
    await route.abort()
  })
  await page.locator('.fullName').fill('Sam Rivera')
  const field = page.locator('.role')
  await field.fill('Portfolio')
  await field.selectText()
  await page.getByRole('button', { name: 'Edit link', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit link' })
  const input = dialog.getByRole('textbox')
  for (const invalid of [
    'javascript:void(0)',
    'data:text/plain,example',
    'https://name@example.org/',
    'file:///resume.pdf',
  ]) {
    await input.fill(invalid)
    await input.press('Enter')
    await expect(dialog.getByRole('alert')).toContainText('http')
    await expect(input).toBeFocused()
    await expect(field.locator('a')).toHaveCount(0)
  }
  await input.fill(address)
  await input.press('Enter')
  const anchor = field.locator('a')
  await expect(anchor).toHaveAttribute('href', address)
  await expect(anchor).toHaveAttribute('rel', /noreferrer/)
  await expect(anchor).toHaveCSS('text-decoration-line', 'underline')
  await anchor.click()
  await expect(field).toBeFocused()
  await page.locator('#preview').click()
  for (let n = 0; n < 12 && !(await anchor.evaluate((el) => el === document.activeElement)); n++)
    await page.keyboard.press('Tab')
  await expect(anchor).toBeFocused()
  const bytes = await download(page, page.locator('#download'))
  const task = getDocument({ data: new Uint8Array(bytes) })
  try {
    const pdf = await task.promise
    expect(pdf.numPages).toBe(1)
    const sheet = await pdf.getPage(1)
    const links = (await sheet.getAnnotations()).filter((a) => a.subtype === 'Link')
    expect(links.map((a) => a.url)).toEqual([address])
    const { items } = await sheet.getTextContent()
    expect(items.map((item) => ('str' in item ? item.str : '')).join('')).toContain('Portfolio')
  } finally {
    await task.destroy()
  }
  expect(requested).toBe(false)
})

test('formatted backups round trip across profiles and malformed runs leave the restored draft intact', async ({
  page,
  browser,
}) => {
  const field = page.locator('.role')
  await field.fill('Portfolio')
  await field.selectText()
  await page.keyboard.press('Control+b')
  await link(page, site)
  await expect(field.locator('a strong')).toHaveText('Portfolio')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('#status').click()
  await page.locator('[data-action=backup]').click()
  const buffer = await download(page, page.locator('[data-action=save-json]'))
  const file: { documents: Draft[] } = JSON.parse(buffer.toString())
  const saved = file.documents[0].data
  expect(saved.format?.role).toEqual([{ start: 0, end: 9, bold: true, href: site }])
  const other = await browser.newPage()
  try {
    const choose = (buffer: Buffer) =>
      other
        .locator('#backup-file')
        .setInputFiles({ name: 'editable.json', mimeType: 'application/json', buffer })
    await other.goto('/editor/?restore')
    await expect(other.locator('[data-action=choose-backup]')).toBeVisible()
    await choose(buffer)
    await other.locator('[data-action=confirm-restore]').click()
    const restored = other.locator('.role a')
    await expect(restored.locator('strong')).toHaveText('Portfolio')
    await expect(restored).toHaveAttribute('href', site)
    for (const runs of [
      [{ start: 0, end: 9, href: 'javascript:void(0)' }],
      [{ start: 0, end: 10, bold: true }],
      [
        { start: 0, end: 7, italic: true },
        { start: 6, end: 9, bold: true },
      ],
    ] as const) {
      await other.locator('#status').click()
      await other.locator('dialog [data-action=restore]').click()
      await choose(
        Buffer.from(
          JSON.stringify({
            ...file,
            documents: [{ ...file.documents[0], data: { ...saved, format: { role: runs } } }],
          }),
        ),
      )
      await expect(other.getByRole('dialog', { name: 'Unable to restore' })).toBeVisible()
      await other.keyboard.press('Escape')
      await expect(restored).toHaveAttribute('href', site)
    }
    await other.locator('.library-link').click()
    await expect(other.locator('.doc-row')).toHaveCount(1)
  } finally {
    await other.close()
  }
})

test.describe('Touch formatting', () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true })
  test('phone formatting is provisional until Save & close and supports link removal, cancel, undo and redo', async ({
    page,
  }) => {
    const sheet = page.locator('#touch-editor')
    const text = sheet.getByRole('textbox')
    const action = (name: string) => sheet.getByRole('button', { name, exact: true })
    await text.fill('Sam Rivera')
    await action('Save & close').tap()
    const line = page.locator('.bullet .body').first()
    await line.tap()
    await text.fill(bullet)
    await text.selectText()
    // Keep the full action row reachable when the keyboard reduces available height.
    await page.setViewportSize({ width: 320, height: 240 })
    for (const name of ['Cancel', 'Add bullet', 'Save & close']) {
      await expect(action(name)).toBeInViewport({ ratio: 1 })
    }
    for (const name of ['Bold', 'Italic']) {
      await expect(action(name)).toBeInViewport({ ratio: 1 })
      await action(name).tap()
      await expect(action(name)).toHaveAttribute('aria-pressed', 'true')
    }
    await action('Edit link').tap()
    const dialog = page.getByRole('dialog', { name: 'Edit link' })
    await dialog.getByRole('textbox').fill('sam@example.com')
    await dialog.getByRole('button', { name: 'Apply link' }).tap()
    await expect(text).toBeFocused()
    await expect(action('Edit link')).toHaveAttribute('aria-pressed', 'true')
    await expect(line).toBeEmpty()
    await action('Save & close').tap()
    await page.setViewportSize({ width: 320, height: 568 })
    const anchor = line.locator('a')
    await expect(anchor).toHaveAttribute('href', 'mailto:sam@example.com')
    await expect(anchor.locator('em strong')).toHaveText(bullet)
    await page.getByRole('button', { name: 'Undo', exact: true }).tap()
    await expect(line).toBeEmpty()
    await page.getByRole('button', { name: 'Redo', exact: true }).tap()
    await expect(anchor).toHaveText(bullet)
    for (const finish of ['Cancel', 'Save & close']) {
      await line.tap()
      await text.selectText()
      await action('Edit link').tap()
      await dialog.getByRole('button', { name: 'Remove link' }).tap()
      await expect(action('Edit link')).toHaveAttribute('aria-pressed', 'false')
      await action(finish).tap()
      await expect(line).toBeFocused()
      await expect(line.locator('em strong')).toHaveText(bullet)
      await expect(anchor).toHaveCount(finish === 'Cancel' ? 1 : 0)
    }
    await expect(page.locator('#status')).toHaveText('Saved locally')
    await page.reload()
    await expect(line.locator('em strong')).toHaveText(bullet)
    await expect(anchor).toHaveCount(0)
  })
})
