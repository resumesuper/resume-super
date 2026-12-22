import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})
async function start(page: Page) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('#resume .fullName')).toBeFocused()
}
async function exportFile(page: Page, format: string, name?: string) {
  await page.locator('#file-formats').press('Enter')
  const file = page.locator('#export-name')
  await expect(file).toBeVisible()
  if (name) await file.fill(name)
  const pending = page.waitForEvent('download', { timeout: 10000 })
  await page.locator('[data-format="' + format + '"]').press('Enter')
  return pending
}

test('presets use one undo step and manual controls stay in sync across layout changes', async ({ page }) => {
  await start(page)
  await page.locator('.fullName').fill('Lee Jensen')
  await page.getByRole('button', { name: 'More tools' }).press('Enter')
  await page.locator('.design-links [data-shortcut=fonts]').press('Enter')
  await expect(page.locator('#font-family')).toBeFocused()
  const look = page.locator('[data-style-preset=dm]')
  await look.press('Enter')
  await expect(look).toBeFocused()
  await expect(look).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#font-family')).toHaveValue('dm')
  await expect(page.locator('[data-color="#087767"]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Control+z')
  await expect(page.locator('#font-family')).toHaveValue('')
  await expect(page.locator('[data-color="#2c58c7"]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Control+y')
  await expect(look).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#font-family').focus()
  await page.locator('#font-family').selectOption('lora')
  await expect(look).toHaveAttribute('aria-pressed', 'false')
  await page.locator('.design-toggle').click()
  await page.locator('[data-shortcut=layout]').click()
  await expect(page.locator('button[data-paper=a4]')).toBeFocused()
  const space = page.locator('[data-spacing-preset=compact]')
  await space.press('Enter')
  await expect(space).toBeFocused()
  await expect(page.locator('[data-setting=gap]')).toHaveValue('18')
  await expect(page.locator('[data-setting=margin]')).toHaveValue('40')
  await page.locator('[data-setting=margin]').press('ArrowRight')
  await expect(space).toHaveAttribute('aria-pressed', 'false')
  await page.locator('[data-action=undo]').click()
  await expect(space).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await page.locator('[data-action=design]').click()
  await expect(space).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#font-family')).toHaveValue('lora')
})

test('plain text keeps visible words together and files use the chosen name without renaming the draft', async ({
  page,
}) => {
  await start(page)
  const name = page.locator('.fullName')
  await name.fill('Renée Gomez')
  const text = Array.from({ length: 76 }, (_, i) => 'Published release ' + i + ' for the city library.').join(
    '\n',
  )
  await page.locator('.bullet .body').first().fill(text)
  await expect(page.locator('#page-count')).toHaveText(/of [2-9]/)
  await page.locator('[data-kind=skills] .body').fill('Private notes')
  await page.getByLabel('Hide Skills', { exact: true }).click()
  await page.locator('.add-letter').click()
  await page.locator('.letter-body .field').fill('Letter only')
  const letter = await exportFile(page, 'txt', 'Community application.txt')
  expect(letter.suggestedFilename()).toBe('Community application.txt')
  const plain = await readFile(await letter.path(), 'utf8')
  expect(plain).toContain('Renée Gomez')
  expect(plain).toContain('Letter only')
  expect(plain).not.toContain('Published release')
  await page.locator('#controls [data-action=letter]').click()
  await page.locator('#preview').click()
  const file = await exportFile(page, 'txt', 'Application/Resume')
  expect(file.suggestedFilename()).toBe('Application-Resume.txt')
  const output = await readFile(await file.path(), 'utf8')
  expect(output).toContain(text)
  expect(output).not.toMatch(/Private notes|Letter only|Add a highlight|Write your|Job title/)
  await expect(name).toHaveJSProperty('isContentEditable', false)
  await page.locator('#preview').click()
  const word = await exportFile(page, 'word', 'Library application')
  expect(word.suggestedFilename()).toBe('Library application.docx')
  await expect(page.locator('#doc-title')).toHaveText('My Resume')
  await expect(page.locator('#file-formats')).toBeEnabled()
  const pdf = await exportFile(page, 'download', 'Library application')
  expect(pdf.suggestedFilename()).toBe('Library application.pdf')
  await expect(page.locator('#file-formats')).toBeFocused()
})

test('failed exports keep the chosen file name when retrying or switching formats', async ({ page }) => {
  await start(page)
  await page.locator('.fullName').fill('Dana Brooks')
  for (const [format, retry, extension] of [
    ['download', 'retry-download', 'pdf'],
    ['word', 'word', 'docx'],
    ['word', 'download', 'pdf'],
  ]) {
    // Fail a single save after the file has been built. The next click must
    // really download a file, without leaking the draft title into its name.
    await page.evaluate(() => {
      const click = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = function () {
        HTMLAnchorElement.prototype.click = click
        throw new Error('Simulated save failure')
      }
    })
    await page.locator('#file-formats').click()
    await page.locator('#export-name').fill('Teaching application')
    await page.locator('[data-format="' + format + '"]').click()
    const recovery = page.locator('dialog[open] [data-action="' + retry + '"]')
    await expect(recovery).toBeVisible()
    const pending = page.waitForEvent('download')
    await recovery.click()
    expect((await pending).suggestedFilename()).toBe('Teaching application.' + extension)
    await expect(page.locator('#file-formats')).toBeEnabled()
    await expect(page.locator('#doc-title')).toHaveText('My Resume')
  }
})

test('the export menu keeps blank and example protection and preserves the file name through confirmation', async ({
  page,
}) => {
  await start(page)
  const formats = page.locator('#file-formats')
  await formats.click()
  await page.locator('[data-format=txt]').click()
  await expect(page.locator('#toast')).toHaveText('Add your details before exporting.')
  await page.locator('.add-letter').click()
  await formats.click()
  await page.locator('[data-format=txt]').click()
  await expect(page.locator('#toast')).toHaveText('Write the letter body before exporting.')
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('Dana Rivers')
  await formats.click()
  await page.locator('#export-name').fill('Teaching resume')
  await page.locator('[data-format=txt]').click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Check for sample details')
  const pending = page.waitForEvent('download')
  await page.locator('[data-action=confirm-txt]').click()
  expect((await pending).suggestedFilename()).toBe('Teaching resume.txt')
})

test('writing shortcuts stay reachable when the editor moves from a wide display to a small laptop', async ({
  page,
}) => {
  await start(page)
  await page.locator('.role').fill('Library assistant')
  const companion = page.locator('#companion')
  await expect(companion).toBeHidden()
  const actions = page.locator('[data-action=utilities]')
  const pin = companion.locator('[data-action=pin-tools]')
  await actions.press('Enter')
  await expect(companion).toBeVisible()
  await pin.press('Enter')
  await expect(actions).toBeHidden()
  await expect(pin).toBeFocused()
  await expect(pin).toHaveAccessibleName('Unpin actions')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('main > #companion')).toBeVisible()
  await expect(page.locator('.role')).toHaveText('Library assistant')
  const job = companion.locator('[data-shortcut=job-match]')
  await job.press('Enter')
  await expect(page.locator('#job-description')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(job).toBeFocused()
  await page.setViewportSize({ width: 1024, height: 620 })
  await expect(actions).toBeVisible()
  await expect(actions).toBeFocused()
  await page.locator('[data-action=utilities]').press('Enter')
  await expect(job).toBeInViewport()
  await companion.locator('[data-shortcut=plain-text]').press('Enter')
  await expect(page.locator('.reading')).toContainText('Library assistant')
  await page.keyboard.press('Escape')
  await companion.locator('[data-shortcut=inspect]').press('Enter')
  await expect(page.locator('.inspection')).toBeVisible()
  await page.keyboard.press('Escape')
  await companion.locator('[data-shortcut=achievements]').press('Enter')
  await expect(page.locator('.saved-content')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1440, height: 840 })
  await expect(page.locator('.add-letter')).toBeVisible()
  await pin.press('Enter')
  await expect(actions).toHaveAttribute('aria-pressed', 'true')
  await pin.press('Enter')
  await page.locator('.add-letter').click()
  await expect(job).toBeHidden()
  await page.locator('.letter-body .field').fill('I helped run the local library.')
  await companion.locator('[data-shortcut=tailor]').press('Enter')
  await expect(page.locator('#toast')).toContainText('Copy created')
  await expect(page.locator('.letter-body .field')).toHaveText('I helped run the local library.')
})

test.describe('phone editor', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 620 } })
  test('a full-size action opens a field and Indonesian menus stay within the screen', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/editor/?start=blank')
    await page.locator('[data-action=start-work]').tap()
    const field = page.locator('#touch-editor input').first()
    await field.fill('Ari Putra')
    await page.locator('#touch-editor [type=submit]').tap()
    await expect(page.locator('#status')).toHaveText('Disimpan lokal')
    await page.reload()
    const edit = page.locator('[data-action=continue-writing]')
    await expect(edit).toHaveAccessibleName('Edit data')
    await expect(page.locator('#touch-editor')).toHaveCount(0)
    await edit.tap()
    await expect(field).toHaveAccessibleName('Posisi yang dilamar')
    await page.keyboard.press('Escape')
    await page.locator('[data-action=open-panel]').tap()
    await page.locator('[data-action=utilities]').tap()
    const job = page.locator('[data-shortcut=job-match]')
    await expect(job).toHaveAccessibleName('Bandingkan lowongan')
    await job.tap()
    await expect(page.locator('#job-description')).toBeFocused()
    await page.keyboard.press('Escape')
    await page.locator('button[data-action=close-panel]').tap()
    await page.locator('#file-formats').tap()
    await expect(page.locator('#export-name')).toHaveAccessibleName('Nama berkas')
    await expect(page.locator('[data-format=txt]')).toContainText('Teks biasa')
    for (const selector of ['.tools', '.bar', 'dialog[open]', '.phone-start']) {
      expect(
        await page.locator(selector).evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1)
    }
  })
})
