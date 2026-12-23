import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createResume, emptyLetter } from '../src/model'
import { decodeBackup, encodeBackup, makeDraft, type Draft } from '../src/backup'
import { legacyCases } from './fixtures/m1'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

async function action(page: Page, name: string) {
  await page
    .locator('[data-action="' + name + '"]:visible')
    .first()
    .click()
}
async function saved(page: Page) {
  await expect(page.locator('#status')).toHaveText('Saved locally')
}
async function start(page: Page) {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  await page.locator('.fullName').fill('Sam Rivera')
  await saved(page)
}
async function savedDraft(page: Page): Promise<Draft> {
  await page.locator('#status').click()
  await action(page, 'backup')
  const download = page.waitForEvent('download')
  await action(page, 'save-json')
  const file = await download
  return JSON.parse(await readFile(await file.path(), 'utf8')).documents[0]
}

// Inspect metadata keys only. A disappearance from the UI on its own does
// not prove the prior drafts and achievements were removed from the device.
function metadata(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const request = indexedDB.open('resumesuper')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const keys = db.transaction('meta').objectStore('meta').getAllKeys()
          keys.onsuccess = () => resolve(keys.result.filter(Array.isArray).map((k) => String(k[0])))
          keys.onerror = () => reject(keys.error)
          db.close()
        }
      }),
  )
}

test('a previous version previews and restores the complete resume and letter as a new revision', async ({
  page,
}) => {
  const data = createResume(false)
  data.name = 'Student application'
  data.photo = legacyCases.edited.photo
  data.profile.fullName = 'Sam Rivera'
  data.design.template = 'graduate'
  data.design.paper = 'letter'
  data.sections[0].hidden = true
  data.sections[0].entries[0].lines = ['Private work in progress']
  data.letter = { ...emptyLetter(), body: 'Coordinated an event for 80 attendees.' }
  data.format = { 'letter.body': [{ start: 0, end: 11, bold: true }] }
  await page.goto('/editor/?restore')
  await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
  await page.locator('#backup-file').setInputFiles({
    name: 'student.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup([makeDraft(data)])),
  })
  await action(page, 'confirm-restore')
  await expect(page.locator('.fullName')).toHaveText(data.profile.fullName)
  await action(page, 'letter')
  await page.locator('[data-field="letter.body"]').fill('Helped at the signup desk.')
  await saved(page)
  const before = await savedDraft(page)
  await page.reload()
  await page.locator('#status').press('Enter')
  await page.locator('[data-action=versions]').press('Enter')
  const previous = page.locator('.version-row').first()
  await expect(previous).toContainText('Coordinated an event')
  await previous.press('Enter')
  const preview = page.getByRole('region', { name: 'Version preview' })
  await expect(preview).toBeFocused()
  await expect(preview).toContainText(data.letter.body)
  await expect(preview.locator('img')).toHaveAttribute('src', data.photo)
  await expect(preview.getByText('Private work in progress')).toBeHidden()
  await preview.getByText('Hidden section').press('Enter')
  await expect(preview.getByText('Private work in progress')).toBeVisible()
  await page.locator('[data-back-versions]').press('Enter')
  await expect(previous).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('[data-action=restore-version]').press('Enter')
  await expect(page.locator('#toast')).toContainText('Version restored')
  await page.reload()
  await saved(page)
  const restored = await savedDraft(page)
  expect(restored.id).toBe(before.id)
  expect(restored.revision).toBe(before.revision + 1)
  expect(restored.data).toEqual(data)
  await action(page, 'options')
  await action(page, 'versions')
  await previous.click()
  await expect(preview).toContainText('Helped at the signup desk.')
})

test('bounded version history rejects concurrent restore, follows Trash and disappears on permanent deletion', async ({
  page,
  context,
}) => {
  await start(page)
  for (let i = 1; i <= 12; i++) {
    await page.locator('.role').fill('Role ' + i)
    await saved(page)
  }
  const second = await context.newPage()
  await second.goto('/editor/')
  await expect(second.locator('.role')).toHaveText('Role 12')
  await action(page, 'options')
  await action(page, 'versions')
  await expect(page.locator('.version-row')).toHaveCount(10)
  await page.locator('.version-row').first().click()
  await second.locator('.role').fill('Newer work')
  await saved(second)
  await action(page, 'restore-version')
  await expect(page.locator('dialog[open]')).toContainText('Another tab changed')
  await page.reload()
  await expect(page.locator('.role')).toHaveText('Newer work')
  await action(page, 'library')
  await action(page, 'doc-actions')
  await action(page, 'trash')
  await action(page, 'trashed')
  expect(await metadata(page)).toEqual(Array(10).fill('version'))
  await action(page, 'permanent')
  await action(page, 'purge')
  await expect(page.getByText('Trash is empty.')).toBeVisible()
  expect(await metadata(page)).toEqual([])
})

test('selected text can be named and reused across drafts as a single reversible edit', async ({ page }) => {
  await start(page)
  const line = page.locator('.bullet .body').first()
  const text = 'Led registration for <80> guests & volunteers.'
  await line.fill(text)
  await line.press('ControlOrMeta+a')
  await page.locator('#selection-tools [data-action=achievements]').click()
  await page.getByRole('button', { name: 'Save selected text' }).click()
  await expect(page.getByLabel('Achievement text')).toHaveValue(text)
  await page.getByLabel('Achievement name').fill('Campus event')
  await page.keyboard.press('Enter')
  await expect(page.locator('.achievement-row')).toContainText(text)
  await page.keyboard.press('Escape')
  await action(page, 'options')
  await action(page, 'tailor')
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await page.reload()
  await line.fill('Replace me')
  await line.press('ControlOrMeta+a')
  await page.locator('[data-action=options]').press('Enter')
  await page.locator('dialog [data-action=achievements]').press('Enter')
  await expect(page.locator('.achievement-target')).toContainText('Replace selected text')
  await page.locator('[data-insert-achievement]').press('Enter')
  await expect(line).toHaveText(text)
  await expect(line).toBeFocused()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(line).toHaveText('Replace me')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(line).toHaveText(text)
  await action(page, 'options')
  await page.locator('dialog [data-action=achievements]').click()
  await page.locator('[data-delete-achievement]').click()
  await page.locator('[data-cancel-achievement]').click()
  await expect(page.locator('.achievement-row')).toHaveCount(1)
  await page.locator('[data-delete-achievement]').click()
  await page.locator('[data-confirm-delete]').click()
  await expect(page.locator('.achievement-status')).toHaveText('Achievement deleted.')
  await page.keyboard.press('Escape')
  await expect(line).toHaveText(text)
  await saved(page)
  await page.reload()
  await expect(line).toHaveText(text)
  expect(await metadata(page)).not.toContain('achievement')
})

test.describe('phone achievements', () => {
  test.use({ viewport: { width: 320, height: 620 }, hasTouch: true, isMobile: true })
  test('a manually entered achievement respects Cancel and Save & close, then Clear device removes all local data', async ({
    page,
  }) => {
    await page.goto('/editor/?start=blank')
    await action(page, 'start-work')
    const sheet = page.locator('#touch-editor')
    await sheet.locator('input').fill('Sam Rivera')
    await sheet.getByRole('button', { name: 'Save & close' }).tap()
    const line = page.locator('.bullet .body').first()
    await line.tap()
    const achievements = sheet.locator('[data-action=achievements]')
    await achievements.tap()
    await page.locator('[data-new-achievement]').tap()
    await page.getByLabel('Achievement name').fill('Attendance')
    await page.getByLabel('Achievement text').fill('Managed 80 signups.')
    await page.getByRole('button', { name: 'Save achievement', exact: true }).tap()
    await page.locator('[data-insert-achievement]').tap()
    await expect(sheet.locator('textarea')).toHaveValue('Managed 80 signups.')
    await sheet.getByRole('button', { name: 'Cancel' }).tap()
    await expect(line).toBeEmpty()
    await line.tap()
    await achievements.tap()
    await page.locator('[data-insert-achievement]').tap()
    await sheet.getByRole('button', { name: 'Save & close' }).tap()
    await expect(line).toHaveText('Managed 80 signups.')
    await saved(page)
    expect(await metadata(page)).toContain('achievement')
    await action(page, 'library')
    await action(page, 'clear-local')
    await action(page, 'forget')
    await expect(page).toHaveURL(/\/dashboard\/$/)
    await expect(page.locator('.empty-list')).toBeVisible()
    await expect(page.locator('.doc-row')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(/Olivia Bennett|Sam Rivera/)
    expect(await metadata(page)).toEqual([])
  })
})

test('v2 accepts old resumes and standalone letters while rejecting malformed document metadata', () => {
  const original = makeDraft(createResume(false))
  expect(decodeBackup(encodeBackup([original]))[0].data).toEqual(original.data)
  const standalone: Draft = {
    ...original,
    kind: 'letter',
    tags: ['Retail', 'June'],
    data: { ...original.data, sections: [], letter: emptyLetter() },
  }
  const [restored] = decodeBackup(encodeBackup([standalone]))
  expect(restored).toMatchObject({
    kind: 'letter',
    tags: ['Retail', 'June'],
    data: { sections: [], letter: emptyLetter() },
  })
  expect(restored.id).not.toBe(original.id)
  for (const invalid of [
    { kind: 'unknown' },
    { kind: 'letter' },
    { kind: 'letter', data: { ...original.data, letter: emptyLetter() } },
    { tags: 1 },
    { tags: [''] },
    { tags: ['Arts', 'arts'] },
    { tags: ['Sales, leads'] },
    { tags: ['a'.repeat(31)] },
    { tags: Array.from({ length: 9 }, (_, i) => String(i)) },
  ]) {
    const json = JSON.stringify({
      format: 'resumesuper',
      version: 2,
      documents: [standalone, { ...original, ...invalid }],
    })
    expect(() => decodeBackup(json)).toThrow()
  }
})
