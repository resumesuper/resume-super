import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const contribution = 'Scheduled 18 volunteers across two days.'
const bullet = (page: Page) => page.locator('#resume [data-kind=project] .bullet .body').first()
const sheet = (page: Page) => page.locator('#touch-editor')

async function writePrivately(page: Page, phone = false) {
  const line = bullet(page)
  if (phone) await line.tap()
  else await line.focus()
  const action = page.locator((phone ? '#touch-editor' : '#sidebar') + ' [data-bullet-help]')
  await expect(action).toHaveAccessibleName('Help me start')
  await expect(action).toBeInViewport()
  if (phone) await action.tap()
  else await line.press('Alt+Enter')
  const dialog = page.locator('#ai-rewrite')
  await expect(dialog).toContainText('What did you organize')
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await dialog.locator('[data-after]').fill(contribution)
  const use = dialog.locator('[data-apply]')
  await expect(use).toHaveAccessibleName(phone ? 'Use in editor' : 'Update this resume')
  await use.click()
  await expect(action).toHaveAccessibleName('Improve this bullet')
  if (phone) {
    await expect(sheet(page).getByRole('textbox')).toHaveValue(contribution)
    await expect(line).toBeEmpty()
  } else await expect(line).toHaveText(contribution)
}

async function previewAndDownload(page: Page) {
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('#preview').click()
  await expect(page.locator('#resume.preview')).toContainText(contribution)
  await expect(page.locator('[data-bullet-help]:visible')).toHaveCount(0)
  const expected = 'Mira West – Resume'
  await page.locator('#file-formats').click()
  await expect(page.locator('#export-name')).toHaveValue(expected)
  await page.keyboard.press('Escape')
  let resume!: () => void
  const delay = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route('**/assets/pdf-*.js', async (route) => {
    await delay
    await route.continue()
  })
  const download = page.waitForEvent('download')
  const button = page.locator('#download')
  await button.click()
  try {
    await expect(button).toHaveAccessibleName('Preparing PDF…')
    await expect(button.locator('svg')).toBeVisible()
    await expect(page.locator('#toast')).toHaveText('Preparing PDF…')
    await expect(page.locator('#toast')).toBeInViewport()
  } finally {
    resume()
  }
  const file = await download
  expect(file.suggestedFilename()).toBe(expected + '.pdf')
  const reader = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  try {
    const pdf = await reader.promise
    expect(pdf.numPages).toBe(1)
    const content = await (await pdf.getPage(1)).getTextContent()
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
    expect(text).toContain('Mira West')
    expect(text).toContain('mira@example.org')
    expect(text).toContain('Student fair')
    expect(text).toContain(contribution)
    expect(text).toContain('Event planning')
    expect(text).not.toMatch(
      /Volunteer Experience|class exhibition|Help me start|Improve this bullet|Example •|ResumeSuper/i,
    )
  } finally {
    await reader.destroy()
  }
  await expect(button).toHaveAccessibleName('Download PDF')
  await expect(page.locator('#doc-title')).toHaveText('My Resume')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.locator('#create').click()
  await expect(page.locator('#start-design')).toHaveText('Rail')
  await expect(page.locator('.start-alternatives')).toBeHidden()
  await page.locator('[data-action=start-first]').click()
})
test('guest desktop from home to PDF with a reversible tip and a private bullet', async ({ page }) => {
  await page.locator('.fullName').fill('Mira West')
  await page.locator('.email').fill('mira@example.org')
  await page.locator('#preview').click()
  await expect(page.locator('#toast')).toContainText('education, a project or skills')
  await expect(page.locator('#download')).toBeEnabled()
  await page.locator('#preview').click()
  await page.locator('[data-action=dismiss]').click()
  await expect(page.locator('#hint')).toHaveCount(0)
  await page.locator('[data-action=help]').press('Enter')
  await page.locator('[data-action=show-tips]').press('Enter')
  await expect(page.locator('#hint')).toBeVisible()
  await page.locator('[data-kind=project] .title').fill('Student fair')
  await writePrivately(page)
  await page.locator('[data-action=undo]').click()
  await expect(bullet(page)).toBeEmpty()
  await page.locator('[data-action=redo]').click()
  await expect(bullet(page)).toHaveText(contribution)
  await page.locator('[data-kind=skills] .body').fill('Event planning')
  await previewAndDownload(page)
})

test.describe('phone from home to PDF', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('cancel, skip a blank section and download without sharing a bullet', async ({ page }) => {
    const editor = sheet(page)
    const input = editor.getByRole('textbox')
    const done = editor.locator('button[type=submit]')
    await input.fill('Mira West')
    await expect(editor.getByLabel('Bold', { exact: true })).toBeHidden()
    await done.tap()
    await page.locator('#resume .email').tap()
    await input.fill('mira@example.org')
    await done.tap()
    await page.locator('#resume [data-kind=project] .title').tap()
    const skip = editor.getByRole('button', { name: 'Skip section' })
    await expect(skip).toBeVisible()
    await input.fill('Student fair')
    await expect(skip).toBeHidden()
    await done.tap()
    await writePrivately(page, true)
    await editor.getByRole('button', { name: 'Cancel' }).tap()
    await expect(bullet(page)).toBeEmpty()
    await writePrivately(page, true)
    await editor.locator('.next-field').tap()
    await expect(editor.locator('#touch-context')).toContainText('Volunteer')
    await skip.tap()
    await expect(input).toHaveAccessibleName(/skills/i)
    await input.fill('Event planning')
    await done.tap()
    await previewAndDownload(page)
    await page.reload()
    await expect(bullet(page)).toHaveText(contribution)
    await expect(page.locator('#resume [data-kind=volunteer] .title')).toBeVisible()
  })
})
