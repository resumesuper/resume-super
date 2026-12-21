import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { decodeBackup, encodeBackup, makeDraft, type Draft } from '../src/backup'
import { createResume } from '../src/model'

const action = (page: Page, id: string) =>
  page
    .locator('[data-action="' + id + '"]:visible')
    .first()
    .click()
const saved = (page: Page) => expect(page.locator('#status')).toHaveText('Saved locally')

async function current(page: Page): Promise<Draft> {
  await page.locator('#status').click()
  await action(page, 'backup')
  const pending = page.waitForEvent('download')
  await action(page, 'save-json')
  return JSON.parse(await readFile(await (await pending).path(), 'utf8')).documents[0]
}

test('v2 preserves defaults and rejects malformed personalization in any draft of a collection', () => {
  const original = makeDraft(createResume(false))
  const previous = encodeBackup([original])
  expect(decodeBackup(previous)[0].data).toEqual(original.data)
  const second = makeDraft(createResume(false))
  const collection = JSON.parse(encodeBackup([original, second]))
  for (const [key, value] of [
    ['font', 'constructor'],
    ['font', ['dm']],
    ['portrait', '__proto__'],
    ['portrait', 'rectangle'],
    ['heading', 'toString'],
    ['heading', 1],
    ['icons', 'false'],
    ['icons', null],
    ['color', 'red'],
  ]) {
    collection.documents[1].data.design = { ...second.data.design, [key]: value }
    expect(() => decodeBackup(JSON.stringify(collection))).toThrow(/invalid data/)
  }
})

test('style history rejects a stale restore and the recovered settings travel to a fresh profile', async ({
  page,
  context,
  browser,
}) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  await page.locator('.fullName').fill('Ari Lee')
  await action(page, 'design')
  await page.getByRole('button', { name: 'Ocean', exact: true }).click()
  await page.locator('#font-family').selectOption('lora')
  await page.locator('#heading-style').selectOption('band')
  await page.locator('#portrait-shape').selectOption('square')
  await page.locator('#section-icons').check()
  await saved(page)
  const original = await current(page)
  await action(page, 'reset-style')
  await saved(page)
  const second = await context.newPage()
  await second.goto('/editor/')
  await expect(second.locator('.fullName')).toHaveText('Ari Lee')
  await action(page, 'options')
  await action(page, 'versions')
  const version = page.locator('[data-version="' + original.revision + '"]')
  await expect(version.locator('.version-style')).toContainText(
    'Ocean · Lora · Tinted band · Section icons · Square photo',
  )
  await version.click()
  await action(second, 'design')
  await second.locator('#font-family').selectOption('dm')
  await saved(second)
  await action(page, 'restore-version')
  await expect(page.locator('dialog[open]')).toContainText('Another tab changed')
  await page.reload()
  await saved(page)
  const latest = await current(page)
  expect(latest.data.design.font).toBe('dm')
  expect(latest.data.design.icons).toBeUndefined()
  await action(page, 'options')
  await action(page, 'versions')
  await version.click()
  await action(page, 'restore-version')
  await expect(page.locator('#toast')).toContainText('Version restored')
  const recovered = await current(page)
  expect(recovered.data).toEqual(original.data)
  expect(recovered.revision).toBe(latest.revision + 1)
  const other = await browser.newPage()
  try {
    await other.goto('/editor/?restore')
    await expect(other.locator('[data-action=choose-backup]')).toBeVisible()
    await other.locator('#backup-file').setInputFiles({
      name: 'settings.json',
      mimeType: 'application/json',
      buffer: Buffer.from(encodeBackup([recovered])),
    })
    await action(other, 'confirm-restore')
    await expect(other.locator('.fullName')).toHaveText('Ari Lee')
    await other.reload()
    await saved(other)
    const transferred = await current(other)
    expect(transferred.id).not.toBe(original.id)
    expect(transferred.revision).toBe(1)
    expect(transferred.data).toEqual(original.data)
    await action(other, 'design')
    await expect(other.locator('#heading-style')).toHaveValue('band')
    await expect(other.locator('#portrait-shape')).toHaveValue('square')
    await expect(other.locator('#section-icons')).toBeChecked()
    await expect(other.locator('#font-family')).toHaveValue('lora')
  } finally {
    await other.close()
  }
})

// Check both the live document store and every metadata key/value, including
// local-only versions. A clean JSON download alone cannot verify this.
function database(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const stores = Array.from(db.objectStoreNames)
          const tx = db.transaction(stores)
          const reads = stores.map((name) => {
            const store = tx.objectStore(name)
            return [store.getAllKeys(), store.getAll()]
          })
          tx.onabort = () => reject(tx.error)
          tx.oncomplete = () =>
            resolve(JSON.stringify(reads.map((row) => row.map((request) => request.result))))
          db.close()
        }
      }),
  )
}

test('job comparison leaves IndexedDB unchanged while open and after closing', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  await page.locator('.fullName').fill('Ari Lee')
  await saved(page)
  const before = await database(page)
  expect(before).toContain('Ari Lee')
  expect(before).toContain('"version"')
  await action(page, 'review')
  await page.locator('.job-checks summary').press('Enter')
  await action(page, 'job-match')
  await page.locator('#job-description').fill('Thistledown customer service agent')
  await page.locator('#job-compare').click()
  await expect(page.locator('#job-missing')).toContainText('Thistledown')
  expect(await database(page)).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(page.locator('#job-match')).toHaveCount(0)
  expect(await database(page)).toEqual(before)
  await page.locator('.role').fill('Customer service agent')
  await saved(page)
  expect(await database(page)).not.toContain('Thistledown')
})
