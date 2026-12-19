import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import type { Draft } from '../src/backup'

const action = (page: Page, key: string) =>
  page
    .locator('[data-action="' + key + '"]:visible')
    .first()
    .click()
const saved = (page: Page) => expect(page.locator('#status')).toHaveText('Saved locally')
async function download(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), action(page, 'save-json')])
  return JSON.parse(await readFile(await file.path(), 'utf8')).documents as Draft[]
}

test.beforeEach(async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  await page.locator('.fullName').fill('Rae Woods')
  await page.locator('.role').fill('Retail assistant')
  await saved(page)
})

async function conflict(page: Page) {
  const tab = await page.context().newPage()
  await tab.goto('/editor/')
  await expect(tab.locator('.role')).toHaveText('Retail assistant')
  await page.locator('.role').fill('Store manager')
  await saved(page)
  await tab.locator('.role').fill('Events coordinator')
  await tab.locator('#notice button').click()
  await action(tab, 'latest')
  const review = tab.locator('.conflict-review')
  await expect(review.getByRole('region', { name: 'Saved in this browser' })).toContainText('Store manager')
  await review.locator('summary').filter({ hasText: 'Unsaved edits in this tab' }).click()
  await expect(review.getByRole('region', { name: 'Unsaved edits in this tab' })).toContainText(
    'Events coordinator',
  )
  return tab
}

test('reviewing a conflict never discards edits for an unseen revision', async ({ page }) => {
  const tab = await conflict(page)
  await page.locator('.role').fill('Assistant manager')
  await saved(page)
  await action(tab, 'confirm-latest')
  await expect(tab.getByRole('dialog')).toContainText('changed again')
  await expect(tab.locator('.version-page').first()).toContainText('Assistant manager')
  await expect(tab.locator('.role')).toHaveText('Events coordinator')
  await action(tab, 'backup')
  const [rescue] = await download(tab)
  expect(rescue.data.profile.role).toBe('Events coordinator')
  await tab.locator('#notice button').click()
  await action(tab, 'latest')
  await action(tab, 'confirm-latest')
  await expect(tab.locator('.role')).toHaveText('Assistant manager')
  await saved(tab)
})

test('moving a draft to Trash during conflict review keeps the local edits recoverable', async ({ page }) => {
  const tab = await conflict(page)
  await action(page, 'library')
  await action(page, 'doc-actions')
  await action(page, 'trash')
  await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  await expect(page.locator('.fullName')).toHaveCount(0)
  await action(tab, 'confirm-latest')
  await expect(tab.getByRole('dialog')).toContainText('removed in another tab')
  await expect(tab.locator('.role')).toHaveText('Events coordinator')
  await action(tab, 'rescue')
  await saved(tab)
  await action(tab, 'library')
  await action(tab, 'all-backups')
  const docs = await download(tab)
  expect(docs).toHaveLength(2)
  expect(docs.find((d) => d.trashed)?.data.profile.role).toBe('Store manager')
  expect(docs.find((d) => !d.trashed)?.data.profile.role).toBe('Events coordinator')
})

test('a canceled backup read cannot replace a newer download or its contents', async ({ page }) => {
  await page.locator('#status').click()
  await action(page, 'backup')
  const [original] = await download(page)
  await page.evaluate(() => {
    const text = File.prototype.text
    File.prototype.text = async function () {
      File.prototype.text = text
      const content = text.call(this)
      await new Promise<void>((resolve) =>
        window.addEventListener('release-read', () => resolve(), { once: true }),
      )
      return content
    }
  })
  await page.locator('#status').click()
  await action(page, 'restore')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), action(page, 'choose-backup')])
  const stale = structuredClone(original)
  stale.data.name = 'Canceled restore'
  await chooser.setFiles({
    name: 'previous.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ format: 'resumesuper', version: 2, documents: [stale] })),
  })
  await expect(page.locator('#reading-backup')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#status').click()
  await action(page, 'backup')
  await expect(page.locator('[data-action=save-json]')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('release-read')))
  expect(await download(page)).toEqual([original])
})

test('opening the library waits for edits typed during a slow save before making a copy', async ({
  page,
}) => {
  await page.evaluate(() => {
    // Hold the first completion notification after the actual database commit.
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key)
      if (this.name === 'drafts') {
        IDBObjectStore.prototype.put = put
        const tx = this.transaction
        const done = tx.oncomplete!
        tx.oncomplete = (event) => {
          document.body.dataset.held = 'yes'
          window.addEventListener('release-save', () => done.call(tx, event), { once: true })
        }
      }
      return request
    }
  })
  await page.locator('.role').fill('Sales')
  await expect(page.locator('body')).toHaveAttribute('data-held', 'yes')
  await page.locator('.role').fill('Sales manager')
  await action(page, 'library')
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await page.evaluate(() => window.dispatchEvent(new Event('release-save')))
  await action(page, 'doc-actions')
  await action(page, 'copy')
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await expect(page.locator('.role')).toHaveText('Sales manager')
  await page.locator('.email').fill('mistake@example.com')
  await action(page, 'undo')
  await saved(page)
  await page.reload()
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await expect(page.locator('.email')).toBeEmpty()
  await expect(page.locator('.role')).toHaveText('Sales manager')
})
