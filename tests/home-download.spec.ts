import { test, expect, type Download, type Page, type Route } from '@playwright/test'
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

async function readPage(file: Download) {
  const reader = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  try {
    const pdf = await reader.promise
    expect(pdf.numPages).toBe(1)
    const content = await (await pdf.getPage(1)).getTextContent()
    return content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
  } finally {
    await reader.destroy()
  }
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
  const text = await readPage(file)
  expect(text).toContain('Mira West')
  expect(text).toContain('mira@example.org')
  expect(text).toContain('Student fair')
  expect(text).toContain(contribution)
  expect(text).toContain('Event planning')
  expect(text).not.toMatch(
    /Volunteer Experience|class exhibition|Help me start|Improve this bullet|Example •|ResumeSuper/i,
  )
  await expect(button).toHaveAccessibleName('Download PDF')
  await expect(page.locator('#doc-title')).toHaveText('My Resume')
}

async function startFromHome(page: Page) {
  await page.goto('/')
  await page.locator('#create').click()
  await expect(page.locator('#start-design')).toHaveText('Rail')
  await expect(page.locator('.start-alternatives')).toBeHidden()
  await page.locator('[data-action=start-first]').click()
}

async function enterDetails(page: Page, phone: boolean, fields: string[][]) {
  for (const [selector, value] of fields) {
    const field = page.locator('#resume ' + selector).first()
    if (phone) {
      if (selector !== '.fullName') await field.tap()
      await sheet(page).getByRole('textbox').fill(value)
      await sheet(page).locator('button[type=submit]').tap()
    } else await field.fill(value)
  }
}

test('guest desktop from home to PDF with a reversible tip and a private bullet', async ({ page }) => {
  await startFromHome(page)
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
    await startFromHome(page)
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

for (const phone of [false, true]) {
  test.describe('Indonesian homepage on ' + (phone ? 'phone' : 'desktop'), () => {
    if (phone) test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
    test('start from the walkthrough and download a clean CV with just the new details', async ({ page }) => {
      await page.goto('/')
      if (phone) await page.getByRole('button', { name: 'Menu' }).tap()
      await page.locator('#language').selectOption('id')
      const nav = page.getByRole('navigation')
      await nav.getByRole('button', { name: 'Sumber daya' }).click()
      await nav.getByRole('link', { name: 'Cara kerja' }).click()
      const sample = page.locator('#how-it-works')
      await expect(sample).toHaveAccessibleName('Cara kerja')
      await expect(sample.getByRole('textbox')).toHaveCount(0)
      await sample.getByRole('link', { name: 'Buat CV saya' }).click()
      await expect(page.locator('#start-design')).toHaveText('Rail')
      await page.getByRole('button', { name: 'Pekerjaan pertama' }).click()
      const fields = [
        ['.fullName', 'Mira Putri'],
        ['.email', 'mira@example.org'],
        ['[data-kind=project] .title', 'Pameran kampus'],
        ['[data-kind=project] .bullet .body', 'Mendata 18 relawan.'],
      ]
      await enterDetails(page, phone, fields)
      await expect(page.locator('#status')).toHaveText('Disimpan lokal')
      await page.locator('#preview').click()
      await expect(page.locator('#resume.preview')).toContainText('Mendata 18 relawan.')
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Unduh PDF', exact: true }).click()
      const file = await download
      expect(file.suggestedFilename()).toBe('Mira Putri – CV.pdf')
      const text = await readPage(file)
      for (const [, value] of fields) expect(text).toContain(value)
      expect(text).not.toMatch(/Jamie Lee|120 mahasiswa|Bursa Kerja|ResumeSuper/i)
    })
  })
}

// Serve the standalone build instead of the separate AI fixture build.
test('static build stays standalone even on the pilot and preview origins', async ({ page }) => {
  for (const origin of ['http://127.0.0.1:5173', 'http://127.0.0.1:4180']) {
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      expect(url.origin).toBe(origin)
      const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
      await route.fulfill({ path: 'dist' + path })
    })
    await page.goto(origin + '/dashboard/?account=1')
    await expect(page.locator('.desk-new')).toBeVisible()
    await expect(page.locator('#ai-access')).toBeHidden()
    await expect(page.locator('#ai-account, iframe')).toHaveCount(0)
    await page.unrouteAll({ behavior: 'wait' })
  }
})

const site = 'https://resumesuper.test'
async function staticSite(route: Route) {
  const request = route.request()
  const url = new URL(request.url())
  expect(url.origin).toBe(site)
  expect(request.method()).toBe('GET')
  expect(decodeURIComponent(url.search)).not.toMatch(/rivera|sam@|college|attendees|registration|friday/i)
  const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname
  await route.fulfill({ path: 'dist' + path })
}

for (const phone of [false, true]) {
  test.describe('static build on ' + (phone ? 'Indonesian phone' : 'English desktop'), () => {
    if (phone) test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
    test('export, privately tailor and move an editable copy without a backend', async ({
      page,
      browser,
    }) => {
      await page.route('**/*', staticSite)
      await page.goto(site)
      if (phone) {
        await page.getByRole('button', { name: 'Menu' }).tap()
        await page.locator('#language').selectOption('id')
      }
      await expect(page.locator('[data-terms]')).toContainText(phone ? 'AI tidak tersedia' : 'AI unavailable')
      await expect(page.locator('a[href*="account=1"]')).toHaveCount(0)
      await page.locator('#create').click()
      await page.locator('[data-action=start-first]').click()
      await expect(page.locator('html')).toHaveAttribute('lang', phone ? 'id' : 'en')
      await expect(page.locator('#ai-access')).toBeHidden()
      const original = 'Organized a campus event for 80 attendees and managed the signup desk.'
      const revised = 'Managed registration for 80 attendees at a campus event.'
      const fields = [
        ['.fullName', 'Sam Rivera'],
        ['.email', 'sam@example.com'],
        ['[data-kind=school] .title', 'Business diploma'],
        ['[data-kind=school] .subtitle', 'Central College'],
        ['[data-kind=school] .dates', '2025'],
        ['[data-kind=project] .title', 'Campus event'],
        ['[data-kind=skills] .body', 'English and Spanish'],
      ]
      await enterDetails(page, phone, [...fields, ['[data-kind=project] .bullet .body', original]])
      const first = page.waitForEvent('download')
      await page.locator('#download').click()
      const initial = await readPage(await first)
      expect(initial).toContain(original)

      await page.goto(site)
      await page.locator('.tailor-links a[href*="tailor=1"]').click()
      const flow = page.locator('#tailor-copy')
      await flow.locator('#tailor-post').fill('Manage event registration.\nSend your PDF by Friday.')
      await expect(flow.locator('[data-context-start]')).toBeHidden()
      await expect(flow.locator('[data-analysis-help]')).toBeHidden()
      await flow.locator('[data-compare]').click()
      const match = flow.locator('[data-results] article').filter({ hasText: 'Manage event registration' })
      await expect(match.locator('blockquote')).toHaveText(original)
      await match.locator('[data-check-match] input').check()
      await expect(match.locator('[data-rewrite]')).toBeHidden()
      await match.locator('[data-edit]').click()
      await page.locator('#ai-rewrite [data-after]').fill(revised)
      await page.locator('#ai-rewrite [data-apply]').click()
      await flow.locator('[data-review]').click()
      await flow.locator('[data-name] input').fill('Events assistant')
      await flow.locator('[data-standard]').check()
      const second = page.waitForEvent('download')
      await flow.locator('[data-pdf]').click()
      const tailored = await readPage(await second)
      expect(tailored).toContain(revised)
      expect(tailored).not.toContain(original)
      for (const text of [initial, tailored]) {
        for (const [, value] of fields) expect(text.toLowerCase()).toContain(value.toLowerCase())
        expect(text).not.toMatch(/Jamie Lee|Send your PDF|ResumeSuper|Olivia|Volunteer Experience/i)
      }
      await expect(page.locator('#doc-title')).toHaveText('Events assistant')
      await page.locator('#status').click()
      await page.locator('[data-action=backup]').click()
      const backup = page.waitForEvent('download')
      await page.locator('[data-action=save-json]').click()
      const buffer = await readFile(await (await backup).path())
      expect(buffer.toString()).not.toContain('Send your PDF')
      await page.locator('[data-action=library]:visible').first().click()
      await expect(page.locator('.doc-main')).toHaveCount(2)
      await page.locator('.doc-main').filter({ hasNotText: 'Events assistant' }).click()
      await expect(bullet(page)).toHaveText(original)

      const other = await browser.newPage()
      try {
        await other.route('**/*', staticSite)
        await other.goto(site)
        await other.locator('#privacy summary').click()
        await other.locator('#privacy a').click()
        const chooser = other.waitForEvent('filechooser')
        await other.locator('[data-action=choose-backup]').click()
        await (await chooser).setFiles({ name: 'copy.json', mimeType: 'application/json', buffer })
        await other.locator('[data-action=confirm-restore]').click()
        await expect(bullet(other)).toHaveText(revised)
        await bullet(other).fill('Coordinated event registration for 80 attendees.')
        await expect(other.locator('#status')).toHaveText('Saved locally')
        await other.reload()
        await expect(bullet(other)).toHaveText('Coordinated event registration for 80 attendees.')
      } finally {
        await other.close()
      }
    })
  })
}
