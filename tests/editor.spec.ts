import { test, expect, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (log) => {
    if (log.type() === 'warning') console.warn(log.text())
  })
  await page.goto('/')
  await page.locator('.fullName').waitFor()
  await page.evaluate(() => document.fonts.ready)
})

async function download(page: Page, review = false) {
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 5500 }),
    page
      .locator('#download')
      .click()
      .then(async () => {
        if (review) await page.locator('[data-action=confirm-download]').click()
      }),
  ])
  const path = test.info().outputPath('resume.pdf')
  await file.saveAs(path)
  const pdf = await getDocument({ data: new Uint8Array(await readFile(path)) }).promise
  const texts: string[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const sheet = await pdf.getPage(i)
    const vp = sheet.getViewport({ scale: 1 })
    expect(vp.width).toBeCloseTo(595.5, 1)
    expect(vp.height).toBeCloseTo(842.25, 1)
    const lines = await sheet.getTextContent()
    let text = ''
    for (const item of lines.items) {
      if ('str' in item && item.str.trim()) {
        expect(item.transform[4]).toBeGreaterThan(10)
        expect(item.transform[5]).toBeGreaterThan(10)
        expect(item.transform[5]).toBeLessThan(vp.height - 10)
        text += item.str + ' '
      }
    }
    texts.push(text)
  }
  return { texts, name: file.suggestedFilename() }
}

test('static editor starts without loading the PDF bundle and exports selectable A4 text', async ({
  page,
}) => {
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))
  const scripts = resources.filter((url) => url.endsWith('.js'))
  expect(scripts).toHaveLength(1)
  const script = await page.request.get(scripts[0])
  expect(gzipSync(await script.body()).byteLength).toBeLessThanOrEqual(50_000)
  expect(resources.every((url) => url.startsWith(new URL(page.url()).origin + '/'))).toBe(true)
  const { texts } = await download(page)
  expect(texts).toHaveLength(1)
  expect(texts[0]).toContain('Olivia Bennett')
  expect(texts[0]).toContain('Senior Product Designer')
  expect(texts[0]).toContain('LANGUAGES')
  expect(texts[0]).not.toContain('ResumeSuper')
})

test('edits, undo, redo, automatic save, custom name and reload', async ({ page }) => {
  const name = page.locator('.fullName')
  await name.fill('María López')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(name).toHaveText('Olivia Bennett')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(name).toHaveText('María López')
  await page.locator('#rename').click()
  await page.locator('#rename-input').fill('CV 2026')
  await page.getByText('Save name').click()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(name).toHaveText('María López')
  const saved = await download(page, true)
  expect(saved.name).toBe('CV 2026.pdf')
  expect(saved.texts[0]).toContain('María López')
})

test('add, reorder with pointer, hide, show and remove sections', async ({ page }) => {
  await page.getByText('Add section').click()
  await page.getByRole('button', { name: 'Projects', exact: true }).click()
  await page.locator('.title').last().fill('Project Nova')
  const handle = page.getByRole('button', { name: 'Move or manage Projects' })
  await handle.dragTo(page.getByRole('button', { name: 'Move or manage Summary' }))
  await expect(page.locator('.section-name').first()).toHaveText('Projects')
  await page.getByLabel('Hide Projects').click()
  await expect(page.locator('.section-name').first()).toHaveText('Summary')
  await page.getByLabel('Show Projects').click()
  await handle.click()
  await page.getByText('Remove section').click()
  await expect(handle).toHaveCount(0)
})

test('entry, keyboard bullets, blank fields, design and preview', async ({ page }) => {
  await page.locator('.heading').nth(1).hover()
  await page.getByLabel('Add entry to Work Experience').click()
  await page.locator('.title').nth(2).fill('Web Designer')
  const row = page.locator('.bullet .body').last()
  await row.fill('New work')
  await row.press('End')
  await row.press('Enter')
  await expect(row).toHaveText('')
  await row.press('Backspace')
  await expect(row).toHaveText('New work')
  await page.locator('.website').fill('')
  await page.getByRole('button', { name: 'Design', exact: true }).click()
  await page.getByLabel('Teal').click()
  await expect(page.locator('.role')).toHaveCSS('color', 'rgb(8, 119, 103)')
  await page.locator('#preview').click()
  await expect(page.locator('#sidebar')).not.toBeVisible()
  await expect(page.locator('.website')).not.toBeVisible()
  const { texts } = await download(page, true)
  expect(texts.join(' ')).toContain('New work')
  expect(texts.join(' ')).not.toContain('Website')
  await page.locator('#preview').click()
  await expect(page.locator('.website')).toBeVisible()
})

test('reflows over multiple pages and keeps every long paragraph line', async ({ page }) => {
  await page
    .locator('.body')
    .first()
    .fill(Array.from({ length: 96 }, (_, i) => 'Sentence ' + i + ' ends here.').join('\n'))
  await page.locator('#preview').click()
  const count = await page.locator('.sheet').count()
  expect(count).toBeGreaterThan(2)
  const { texts } = await download(page, true)
  expect(texts.length).toBe(count)
  const all = texts.join(' ')
  expect(all.match(/ends here\./g)).toHaveLength(96)
  expect(all).toContain('English (Native)')
  await page.locator('#preview').click()
  await page.locator('.body').first().fill('Short intro.')
  await expect(page.locator('.sheet')).toHaveCount(1)
})

test('phone viewport, tools sheet, scaled PDF and extra characters fallback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByText('Tools', { exact: true }).click()
  await page.getByLabel('Hide Languages').click()
  await page.locator('#shade').click({ position: { x: 370, y: 620 } })
  const { texts } = await download(page)
  expect(texts).toHaveLength(1)
  expect(texts[0]).toContain('Olivia Bennett')
  expect(texts[0]).not.toContain('English (Native)')
  await page.locator('.fullName').fill('田中 愛')
  await page.locator('#download').click()
  await page.locator('[data-action=confirm-download]').click()
  await expect(page.getByText('Use browser PDF export')).toBeVisible()
  await page.locator('dialog [data-action="close"]').click()
  const out = await page.pdf({ preferCSSPageSize: true })
  const doc = await getDocument({ data: new Uint8Array(out) }).promise
  expect(doc.numPages).toBe(1)
  const pdfText = (await (await doc.getPage(1)).getTextContent()).items
    .map((x) => ('str' in x ? x.str : ''))
    .join('')
  expect(pdfText.normalize('NFKC').replaceAll(' ', '')).toContain('田中愛')
})

test('local performance sample on a long draft', async ({ page }) => {
  await page
    .locator('.body')
    .first()
    .fill(Array.from({ length: 96 }, (_, i) => 'Recent project ' + i).join('\n'))
  await expect(page.locator('.sheet')).toHaveCount(3)
  const result = await page.evaluate(async () => {
    const frames: number[] = []
    const stable = () => new Promise(requestAnimationFrame)
    const field = document.querySelector<HTMLElement>('.body')!
    field.focus()
    for (let i = 0; i < 100; i++) {
      await stable()
      const before = performance.now()
      document.execCommand('insertText', false, 'a')
      await stable()
      frames.push(performance.now() - before)
    }
    const assets = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    return {
      paint: performance.getEntriesByType('paint').map((p) => [p.name, Math.round(p.startTime)]),
      loaded: assets.map((r) => [r.name.split('/').pop(), r.encodedBodySize]),
      medianKeystrokeToNextFrame: frames.sort((a, b) => a - b)[49],
      p95KeystrokeToNextFrame: frames[94],
    }
  })
  console.log(result)
})

test('a new draft has no sample data or empty headings in its PDF', async ({ page }) => {
  await page.getByText('Start with a blank resume').click()
  await page.getByRole('button', { name: 'Start with default sections' }).click()
  await expect(page.locator('#example')).toBeHidden()
  await expect(page.locator('.fullName')).toBeEmpty()
  await page.locator('.fullName').fill('Rani Widjaja')
  await page.locator('.body').first().fill('Junior architect based in Jakarta.')
  const { texts } = await download(page)
  expect(texts.join(' ').replace(/\s+/g, ' ').trim()).toBe(
    'Rani Widjaja SUMMARY Junior architect based in Jakarta.',
  )
  await page.locator('#preview').click()
  await page.locator('#preview').click()
  await page.locator('.email').fill('rani@example.com')
  await expect(page.locator('.email')).toHaveText('rani@example.com')
})

test('pasted paragraphs wrap across sheets, remain editable and survive reload', async ({ page }) => {
  const field = page.locator('.body').first()
  const text =
    'Designing with teams, testing prototypes, and reviewing studies. '.repeat(115) + 'Last project.'
  await field.focus()
  await field.evaluate((el, content) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', content)
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData }))
  }, text)
  await expect(page.locator('[data-split]').first()).toBeAttached()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(field).toHaveText(text)
  const pdf = await download(page, true)
  expect(pdf.texts.length).toBeGreaterThan(1)
  expect(pdf.texts.join(' ').match(/prototypes/g)).toHaveLength(115)
  expect(pdf.texts.join(' ')).toContain('Last project.')
})

test('photo removal and upload, spacing and non-default zoom export', async ({ page }) => {
  await page.locator('.portrait').click()
  await page.getByText('Remove photo').click()
  await expect(page.locator('.portrait img')).toHaveCount(0)
  await page.locator('.portrait').click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByText('Add photo').click()
  await (await chooser).setFiles('public/sample.jpg')
  await expect(page.locator('.portrait img')).toHaveAttribute('src', /^data:image\/jpeg/)
  await page.getByRole('button', { name: 'Design', exact: true }).click()
  await page.locator('[data-setting="size"]').fill('18')
  await page.locator('[data-setting="gap"]').fill('40')
  await page.locator('[data-setting="margin"]').fill('72')
  await page.getByLabel('Zoom in').click()
  await expect(page.locator('.sheet')).toHaveCount(2)
  const full = await download(page, true)
  expect(full.texts).toHaveLength(2)
  await page.getByLabel('Fit page').click()
  const fit = await download(page, true)
  expect(fit.texts).toEqual(full.texts)
})

test('first application can be completed with the keyboard alone', async ({ page }) => {
  // Use only the keyboard for interaction. The selectors check where Tab landed.
  async function tabTo(selector: string) {
    for (let index = 0; index < 90; index++) {
      if (await page.evaluate((selector) => document.activeElement?.matches(selector), selector)) return
      await page.keyboard.press('Tab')
    }
    throw new Error('Keyboard could not reach ' + selector)
  }
  async function write(selector: string, value: string) {
    await tabTo(selector)
    await page.keyboard.type(value)
  }
  await tabTo('#example')
  await page.keyboard.press('Enter')
  await tabTo('[data-action=start-first]')
  await page.keyboard.press('Enter')
  await expect(page.locator('.fullName')).toBeFocused()
  await write('.fullName', 'Sam Rivera')
  await write('.role', 'Customer Service Assistant')
  await write('.email', 'sam@example.com')
  await write('[data-kind=school] .title', 'Business diploma')
  await write('[data-kind=school] .dates', '2025')
  await write('[data-kind=school] .subtitle', 'Central College')
  await write('[data-kind=project] .title', 'Campus event')
  await write(
    '[data-kind=project] .body',
    'Organized a campus event for 80 attendees and managed the signup desk.',
  )
  await write('[data-kind=skills] .body', 'English and Spanish')
  await tabTo('#preview')
  await page.keyboard.press('Enter')
  await expect(page.locator('#resume')).toHaveClass(/preview/)
  await tabTo('#download')
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 6000 }),
    page.keyboard.press('Enter'),
  ])
  const pdf = await getDocument({ data: new Uint8Array(await readFile(await file.path())) }).promise
  expect(pdf.numPages).toBe(1)
  const content = await (await pdf.getPage(1)).getTextContent()
  const text = content.items
    .map((item) => ('str' in item ? item.str : ''))
    .join(' ')
    .replace(/\s+/g, ' ')
  for (const fact of [
    'Sam Rivera',
    'sam@example.com',
    'Central College',
    '2025',
    '80 attendees',
    'English and Spanish',
  ])
    expect(text).toContain(fact)
  expect(text).not.toMatch(/Olivia|VOLUNTEER EXPERIENCE|WORK EXPERIENCE|Write your/i)
})
