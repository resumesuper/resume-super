import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Draft } from '../src/backup'
import { legacyCases } from './fixtures/m1'

const returning = (page: Page) => page.locator('[data-continue]:visible').first()
const legacyKey = 'resumesuper:draft:v1'

async function savedDraft(page: Page, name: string) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-skip]').click()
  await page.locator('.fullName').fill(name)
  await expect(page.locator('#status')).toHaveText('Saved locally')
}

test('home can reopen a draft without displaying, sending or changing it', async ({ page }) => {
  const name = 'PrivateRaeCanary'
  await savedDraft(page, name)
  const storage = () => page.context().storageState({ indexedDB: true })
  const before = await storage()
  expect(JSON.stringify(before)).toContain(name)
  const events: string[] = []
  page.on('console', (event) => events.push(event.text()))
  page.on('request', (request) => events.push(request.url(), request.postData() ?? ''))
  await page.goto('/')
  await expect(returning(page)).toHaveAttribute('href', '/editor/')
  await page.reload()
  await expect(returning(page)).toBeVisible()
  expect(await page.content()).not.toContain(name)
  expect(events.join(' ')).not.toContain(name)
  expect(await storage()).toEqual(before)
  await returning(page).click()
  await expect(page.locator('.fullName')).toHaveText(name)
})

test('the primary start follows saved work, with aligned secondary links in both languages', async ({
  page,
}) => {
  await page.goto('/')
  const guide = page.locator('.home-guide')
  await expect(guide).toHaveAccessibleName('Unsure what to write? Guide me')
  await expect(guide).toHaveAttribute('href', '/dashboard/?guide=1&template=rail')
  await expect(returning(page)).toBeHidden()
  const primary = page.locator('.pitch .ui-primary:visible')
  const skip = page.locator('.skip').first()
  await expect(primary).toHaveAttribute('id', 'create')
  await expect(page.locator('.pitch .actions a:visible')).toHaveCount(2)
  await expect(skip).toHaveAttribute('href', '#create')
  await savedDraft(page, 'Dara Lake')
  await page.goto('/')
  await expect(returning(page)).toBeVisible()
  await expect(primary).toHaveAttribute('id', 'continue-editing')
  await expect(page.locator('.pitch .actions a:visible').first()).toHaveAttribute('href', '/editor/')
  await expect(page.locator('.pitch-links a').first()).toHaveAttribute('href', '/editor/?import=1')
  await skip.press('Enter')
  await expect(primary).toBeFocused()
  for (const language of ['en', 'id']) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('#language').selectOption(language)
    await expect(guide).toHaveAccessibleName(language === 'en' ? 'Guide me' : 'Pandu saya')
    await expect(returning(page)).toHaveAccessibleName(language === 'en' ? 'Continue editing' : 'Lanjutkan')
    await expect(page.locator('#create')).toHaveAccessibleName(language === 'en' ? 'New resume' : 'CV baru')
    for (const width of [1440, 820, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const [resume, start] = await page.locator('.pitch .actions a:visible').evaluateAll(async (links) => {
        await document.fonts.ready
        return links.map((link) => link.getBoundingClientRect().toJSON())
      })
      expect(resume.height).toBeGreaterThanOrEqual(44)
      expect(start.height).toBe(resume.height)
      if (width < 530) expect(start.top - resume.bottom).toBeGreaterThanOrEqual(8)
      else expect(start.left - resume.right).toBeGreaterThanOrEqual(8)
      const [file, help] = await page.locator('.pitch-links a').evaluateAll(async (links) => {
        await document.fonts.ready
        return links.map((link) => {
          const { top, left, right, height } = link.getBoundingClientRect()
          return { top, left, right, height }
        })
      })
      expect(help.height).toBeGreaterThanOrEqual(44)
      expect(file.height).toBe(help.height)
      expect(file.top).toBe(help.top)
      expect(help.left - file.right).toBeGreaterThanOrEqual(24)
      expect(file.left).toBeGreaterThanOrEqual(0)
      expect(help.right).toBeLessThanOrEqual(width)
    }
  }
})

test('both start paths keep a deliberately chosen style across a language switch', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const guide = page.locator('.home-guide')
  await expect(guide).toHaveAttribute('href', '/dashboard/?guide=1&template=rail')
  await page.locator('[data-layout=signal]').press('Enter')
  await page.locator('#language').selectOption('id')
  await expect(page.locator('[data-layout=signal]')).toHaveAccessibleName('Signal')
  for (const link of ['#create', '.finish .primary'])
    await expect(page.locator(link)).toHaveAttribute('href', '/editor/?start=blank&template=signal')
  await expect(guide).toHaveAttribute('href', '/dashboard/?guide=1&template=signal')
  await guide.press('Enter')
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Pandu saya')
  await expect(page.locator('#interview-preview > span > b')).toHaveText('Signal')
  await expect(page.locator('.doc-main')).toHaveCount(0)
})

test('starting again from home retains both applications in the editable backup', async ({ page }) => {
  await savedDraft(page, 'Taylor Rivers')
  await page.goto('/')
  await expect(returning(page)).toBeVisible()
  await page.locator('a[href^="/editor/?start"]:visible').first().click()
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('.fullName')).toBeEmpty()
  await page.locator('.fullName').fill('Sam Flores')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.goto('/')
  await returning(page).click()
  await expect(page.locator('.fullName')).toHaveText('Sam Flores')
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('[data-action=all-backups]').click()
  const file = page.waitForEvent('download')
  await page.locator('[data-action=save-json]').click()
  const backup = await readFile(await (await file).path(), 'utf8')
  const drafts: Draft[] = JSON.parse(backup).documents
  expect(drafts.map((d) => d.data.profile.fullName).sort()).toEqual(['Sam Flores', 'Taylor Rivers'])
})

test('only the editor migrates a legacy resume', async ({ page }) => {
  const raw = JSON.stringify(legacyCases.edited)
  await page.addInitScript(
    ({ key, raw }) => {
      if (location.pathname === '/') localStorage.setItem(key, raw)
    },
    { key: legacyKey, raw },
  )
  await page.goto('/')
  await expect(returning(page)).toBeVisible()
  expect(await page.content()).not.toContain(legacyCases.edited.profile.fullName)
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyKey)).toBe(raw)
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  await returning(page).click()
  await expect(page.locator('.fullName')).toHaveText(legacyCases.edited.profile.fullName)
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyKey)).toBeNull()
})

test('home updates after the last saved draft moves into or out of Trash', async ({ page, context }) => {
  const editor = await context.newPage()
  await savedDraft(editor, 'Taylor Rivers')
  await page.goto('/')
  await expect(returning(page)).toBeVisible()
  await editor.locator('[data-action=library]:visible').first().click()
  await editor.locator('.doc-row [data-action=doc-actions]').click()
  await editor.locator('dialog [data-action=trash]').click()
  await expect(editor.locator('.empty-list')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect(returning(page)).toBeHidden()
  await expect(page.locator('.pitch .ui-primary:visible')).toHaveAttribute('id', 'create')
  await expect(page.locator('.pitch .actions #home-import')).toBeVisible()
  await expect(page.locator('.skip').first()).toHaveAttribute('href', '#create')
  await editor.locator('[data-action=trashed]').click()
  await editor.locator('.doc-row [data-action=recover]').first().click()
  await expect(editor.locator('.doc-row [data-action=doc-actions]')).toBeVisible()
  await page.bringToFront()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(returning(page)).toBeVisible()
})

test('a broken legacy value and unavailable storage leave the homepage usable', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript((key) => {
    localStorage.setItem(key, '{"name":"unfinished"')
    Object.defineProperty(window, 'indexedDB', { value: undefined })
  }, legacyKey)
  await page.goto('/')
  await expect(returning(page)).toBeHidden()
  await expect(page.locator('a[href^="/editor/"]:visible').first()).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyKey)).toBe('{"name":"unfinished"')
  expect(errors).toEqual([])
})
