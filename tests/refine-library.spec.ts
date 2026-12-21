import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (page: Page, action: string) => page.locator(`[data-action="${action}"]:visible`).first()
const press = (page: Page, action: string) => button(page, action).press('Enter')

async function createPair(page: Page) {
  await page.goto('/dashboard/')
  await press(page, 'new')
  await press(page, 'start-work')
  await page.locator('.fullName').fill('Marina Maya')
  await page.locator('#resume .role').fill('Tutor')
  await press(page, 'library')
  await press(page, 'doc-actions')
  await press(page, 'copy')
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await page.locator('#resume .role').fill('Literacy tutor')
  await press(page, 'library')
  await expect(page.locator('.doc-row')).toHaveCount(2)
}

test('a returning applicant sees their work immediately and recovery replaces the Trash message', async ({
  page,
}) => {
  await createPair(page)
  await page.setViewportSize({ width: 375, height: 667 })
  await press(page, 'language')
  await page.locator('[data-language=id]').press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  await page.reload()
  const open = page.locator('.desk-open').first()
  await expect(open).toHaveText('Buka CV')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.desk-local')).toBeInViewport()
  await expect(open).toBeInViewport({ ratio: 1 })
  await expect(page.locator('#desk-search')).toBeInViewport()
  await press(page, 'doc-actions')
  await press(page, 'trash')
  await expect(page.locator('.doc-row')).toHaveCount(1)
  await press(page, 'trashed')
  await press(page, 'recover')
  await expect(page.locator('#toast')).toHaveText('Dipulihkan ke Dokumen saya.')
  await expect(page.locator('.doc-main').filter({ hasText: 'Literacy tutor' })).toBeFocused()
})

test('renaming a filtered draft clears only the filter that hides the saved result', async ({ page }) => {
  await createPair(page)
  const search = page.locator('#desk-search')
  await search.fill('Copy')
  await press(page, 'doc-actions')
  await press(page, 'edit-tags')
  const input = page.locator('#rename-input')
  await input.fill('School')
  await input.press('Enter')
  await expect(search).toHaveValue('Copy')
  await page.locator('#desk-tag').selectOption({ label: 'School' })
  await press(page, 'doc-actions')
  await press(page, 'rename-doc')
  await input.fill('Library')
  await input.press('Enter')
  await expect(page.locator('.doc-main').filter({ hasText: 'Literacy tutor' })).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(page.locator('#desk-tag')).toHaveValue('School')
  await expect(page.locator('.desk-name b')).toHaveText(['Library'])
})

test('restoring a collection shows the whole list and focuses a restored copy', async ({ page, browser }) => {
  await createPair(page)
  await press(page, 'all-backups')
  const file = page.waitForEvent('download')
  await press(page, 'save-json')
  const buffer = await readFile(await (await file).path())
  const target = await browser.newPage()
  try {
    await target.goto('/dashboard/')
    await press(target, 'restore')
    await target
      .locator('#backup-file')
      .setInputFiles({ name: 'library.json', mimeType: 'application/json', buffer })
    await expect(target.locator('.backup-list li')).toHaveCount(2)
    await press(target, 'confirm-restore')
    await expect(target.locator('.doc-main')).toHaveCount(2)
    await expect(target.locator('.doc-main:focus')).toHaveCount(1)
    await expect(target.locator('.desk-name').getByText('My Resume', { exact: true })).toHaveCount(1)
    await expect(target.locator('.desk-name').getByText('My Resume – Copy', { exact: true })).toHaveCount(1)
    await expect(target.locator('#toast')).toHaveText('Backup restored as separate copies.')
  } finally {
    await target.close()
  }
})

test('profile edits survive cancellation and a round trip through the source picker', async ({ page }) => {
  await createPair(page)
  await press(page, 'profile')
  const dialog = page.locator('dialog[open]')
  await dialog.locator('[data-candidate]').first().press('Enter')
  const company = dialog.locator('[data-company]')
  await company.fill('Elm School')
  await company.press('Escape')
  const prompt = page.getByRole('alertdialog')
  await expect(prompt.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(company).toBeFocused()
  await dialog.locator('[data-switch]').press('Enter')
  await dialog.locator('[data-return]').press('Enter')
  await expect(company).toHaveValue('Elm School')
  await dialog.locator('[data-edit]').press('Enter')
  await prompt.getByRole('button', { name: 'Keep editing' }).press('Enter')
  await expect(company).toHaveValue('Elm School')
  await dialog.locator('.career-close').press('Enter')
  await prompt.getByRole('button', { name: 'Discard changes' }).press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.doc-main')).toHaveCount(2)
  await press(page, 'profile')
  await expect(company).toHaveValue('')
})

test('a slow refresh from another tab cannot replace a newly opened editor', async ({ page, context }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  const module = '**/assets/dashboard-documents-*.js'
  await page.route(module, async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/dashboard/')
  await expect(page.locator('.empty-list')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/editor/?start=blank')
  await press(other, 'start-work')
  await other.locator('.fullName').fill('First applicant')
  await expect(other.locator('#status')).toHaveText('Saved locally')
  const request = page.waitForRequest(module)
  await page.bringToFront()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await request
  await press(page, 'new')
  await press(page, 'start-first')
  const name = page.locator('#resume .fullName')
  await name.fill('Second applicant')
  const response = page.waitForResponse(module)
  release()
  await (await response).finished()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await expect(name).toHaveText('Second applicant')
  await page.reload()
  await expect(name).toHaveText('Second applicant')
})

test('a missing list after a committed restore reports success and keeps both copies', async ({
  page,
  browser,
}) => {
  await createPair(page)
  await press(page, 'all-backups')
  const file = page.waitForEvent('download')
  await press(page, 'save-json')
  const buffer = await readFile(await (await file).path())
  const target = await browser.newPage()
  try {
    await target.route('**/assets/dashboard-documents-*.js', (route) => route.abort(), { times: 1 })
    await target.goto('/dashboard/?restore=1')
    await expect(button(target, 'choose-backup')).toBeVisible()
    await target
      .locator('#backup-file')
      .setInputFiles({ name: 'restore.json', mimeType: 'application/json', buffer })
    await press(target, 'confirm-restore')
    await expect(target.getByRole('dialog', { name: 'Backup restored' })).toContainText(
      'Your data was saved.',
    )
    await target.reload()
    await expect(target.locator('.doc-main')).toHaveCount(2)
  } finally {
    await target.close()
  }
})
