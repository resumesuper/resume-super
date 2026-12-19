import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { legacyCases } from './fixtures/m1'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})
const action = (page: Page, id: string) => page.locator(`[data-action="${id}"]:visible`).first()
const draft = (page: Page, name: string) =>
  page.locator('.doc-row').filter({ has: page.getByText(name, { exact: true }) })
async function start(page: Page, name: string) {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work').click()
  await page.locator('.fullName').fill(name)
  await action(page, 'library').click()
  await expect(page.locator('.doc-main').first()).toBeVisible()
}
async function more(page: Page, id: string) {
  await action(page, 'doc-actions').click()
  await page.locator('dialog [data-action=' + id + ']').click()
}
async function rename(page: Page, name: string) {
  await more(page, 'rename-doc')
  await page.locator('#rename-input').fill(name)
  await page.locator('#rename-input').press('Enter')
}

test('a fresh editor opens My documents without demo content, file tools or additional origins', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('/editor/')
  await expect(page).toHaveURL(/\/dashboard\/$/)
  await expect(page.getByRole('heading', { name: 'Create your first resume' })).toBeVisible()
  await expect(page.locator('#resume')).toBeEmpty()
  await expect(page.locator('#dashboard')).not.toContainText('Olivia')
  const origin = new URL(page.url()).origin
  expect(requests.every((url) => url.startsWith(origin + '/'))).toBe(true)
  expect(requests.join(' ')).not.toMatch(
    /sample\.jpg|\/previews\/|assets\/(?:pdf|word|importer|studio|professions|launch|interview|career-profile|profile-store)-/,
  )
  const scripts = [...new Set(requests.filter((s) => s.endsWith('.js')))]
  expect(scripts.length).toBeGreaterThan(0)
  let size = 0
  for (const script of scripts) size += gzipSync(await (await page.request.get(script)).body()).byteLength
  expect(size).toBeLessThanOrEqual(50000)
  await page.locator('[data-scroll=later]').click()
  await expect(page.locator('#dashboard [data-template=classic]')).not.toBeInViewport()
  await page.locator('[data-scroll=earlier]').click()
  await expect(page.locator('#dashboard [data-template=classic]')).toBeInViewport()
  await page.goto('/editor/?template=studio')
  await expect(page.locator('#start-design')).toHaveText('Studio')
  await page.reload()
  await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('manage a specific application, its letter and a separate copy without leaking personal data', async ({
  page,
}) => {
  const events: string[] = []
  page.on('request', (r) => events.push(r.url(), r.postData() ?? ''))
  page.on('console', (msg) => events.push(msg.text()))
  await start(page, 'PrivateNameCanary')
  await expect(page.locator('#desk-search')).toHaveCount(0)
  const title = 'Zoo <summer> & events'
  await rename(page, title)
  await expect(draft(page, title)).toHaveCount(1)
  await action(page, 'open-letter').press('Enter')
  const letter = page.locator('.letter-body .field')
  await expect(letter).toBeEmpty()
  await letter.fill('PrivateLetterCanary')
  await action(page, 'library').click()
  await expect(action(page, 'open-letter')).toHaveText('Cover letter')
  await more(page, 'copy')
  await expect(page.locator('#doc-title')).toHaveText(title + ' – Copy')
  await page.locator('.role').fill('WeekendCanary')
  await action(page, 'library').click()
  await rename(page, 'Art museum')
  await expect(draft(page, 'Art museum')).toHaveCount(1)
  const search = page.locator('#desk-search')
  await search.fill('missing')
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear search' }).press('Enter')
  await expect(search).toBeFocused()
  await search.fill('weekendcanary')
  await expect(page.locator('.desk-name b')).toHaveText(['Art museum'])
  await search.fill('privateNameCanary')
  await expect(page.locator('.doc-row')).toHaveCount(2)
  await search.fill('')
  await page.locator('#desk-sort').selectOption('old')
  await expect(page.locator('.desk-name b')).toHaveText([title, 'Art museum'])
  await page.locator('#desk-sort').selectOption('name')
  await expect(page.locator('.desk-name b')).toHaveText(['Art museum', title])
  await draft(page, title).locator('[data-action=open-letter]').click()
  await expect(letter).toHaveText('PrivateLetterCanary')
  await expect(page.locator('.role')).toBeEmpty()
  await action(page, 'library').click()
  await draft(page, title).locator('[data-action=doc-actions]').press('Enter')
  await action(page, 'doc-backup').click()
  const file = page.waitForEvent('download')
  await action(page, 'save-json').click()
  const { documents } = JSON.parse(await readFile(await (await file).path(), 'utf8'))
  expect(documents).toHaveLength(1)
  expect(documents[0].data.name).toBe(title)
  expect(events.join(' ')).not.toMatch(/Canary|museum|Zoo/)
  expect(page.url()).toMatch(/\/dashboard\/$/)
})

test('Back and Forward resolve the exact live resume and cannot reopen a removed draft', async ({
  page,
  context,
}) => {
  await start(page, 'First application')
  await page.locator('.doc-main').click()
  await page.locator('.role').fill('First role')
  await page.goBack()
  await expect(page.locator('.doc-main')).toContainText('First role')
  const other = await context.newPage()
  await start(other, 'Second application')
  await page.goForward()
  await expect(page.locator('.fullName')).toHaveText('First application')
  await page.reload()
  await expect(page.locator('.role')).toHaveText('First role')
  await action(page, 'library').click()
  await draft(page, 'My Resume').locator('[data-action=doc-actions]').click()
  await action(page, 'trash').click()
  await action(page, 'trashed').click()
  await action(page, 'permanent').click()
  await action(page, 'purge').click()
  await expect(page.getByText('Trash is empty.')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.doc-main')).toContainText('Second application')
  await expect(page.locator('#resume')).toBeEmpty()
  await expect(page.locator('body')).not.toContainText('First role')
  await expect(page).toHaveURL(/\/dashboard\/$/)
})

test('stale rename and permanent deletion cannot overwrite a newer revision', async ({ page, context }) => {
  await start(page, 'Rae Cole')
  const other = await context.newPage()
  await other.goto('/dashboard/')
  await more(other, 'rename-doc')
  await rename(page, 'Bakery')
  await expect(draft(page, 'Bakery')).toHaveCount(1)
  await other.locator('#rename-input').fill('Discard this name')
  await other.locator('#rename-input').press('Enter')
  await expect(other.getByRole('dialog')).toContainText('Another tab changed')
  await other.getByRole('button', { name: 'Refresh documents' }).click()
  await expect(draft(other, 'Bakery')).toHaveCount(1)
  await more(page, 'trash')
  await action(page, 'trashed').click()
  await action(page, 'permanent').click()
  await action(other, 'trashed').click()
  await action(other, 'recover').click()
  await expect(draft(other, 'Bakery')).toBeVisible()
  await action(page, 'purge').click()
  await expect(page.getByRole('dialog')).toContainText('Another tab changed')
  await page.reload()
  await expect(draft(page, 'Bakery')).toBeVisible()
})

test('unavailable storage preserves a legacy file and in-memory draft for recovery', async ({ page }) => {
  await page.addInitScript((raw) => {
    localStorage.setItem('resumesuper:draft:v1', raw)
    Object.defineProperty(window, 'indexedDB', { value: undefined })
  }, JSON.stringify(legacyCases.edited))
  await page.goto('/dashboard/')
  await expect(page.locator('.desk-alert')).toContainText('Local saving is unavailable')
  await expect(action(page, 'legacy')).toBeVisible()
  await expect(page.locator('[data-action=clear-local]')).toHaveCount(0)
  await page.locator('.doc-main').click()
  await expect(page.locator('.fullName')).toHaveText(legacyCases.edited.profile.fullName)
  await expect(page.locator('#status')).toHaveText('Not saved')
  await action(page, 'library').click()
  await expect(page.getByRole('dialog')).toContainText('Keep your work safe')
  await action(page, 'backup').click()
  const file = page.waitForEvent('download')
  await action(page, 'save-json').click()
  const { documents } = JSON.parse(await readFile(await (await file).path(), 'utf8'))
  expect(documents[0].data.profile).toEqual(legacyCases.edited.profile)
})
