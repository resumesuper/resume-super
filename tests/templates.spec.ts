import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'
import { templates } from '../src/catalog'
import { createResume } from '../src/model'
import { encodeBackup, makeDraft } from '../src/backup'

const sizes = { a4: [595.5, 842.25], letter: [612, 792] }
type Paper = keyof typeof sizes
type Box = { left: number; right: number; bottom: number; top: number }

// PDF readers infer spaces differently around wrapped text and letter spacing.
const content = (text: string) => text.normalize('NFKC').replace(/\s/g, '')

async function extract(bytes: Uint8Array, paper: Paper, pages: number, portrait?: Box, href?: string) {
  const task = getDocument({ data: bytes })
  const doc = await task.promise
  const [width, height] = sizes[paper]
  expect(doc.numPages).toBe(pages)
  const sheets: string[] = []
  for (let n = 1; n <= pages; n++) {
    const sheet = await doc.getPage(n)
    const viewport = sheet.getViewport({ scale: 1 })
    // Chromium rounds paper dimensions to printer units.
    expect(Math.abs(viewport.width - width)).toBeLessThan(1)
    expect(Math.abs(viewport.height - height)).toBeLessThan(1)
    const { items } = await sheet.getTextContent()
    if (href) {
      const links = (await sheet.getAnnotations()).filter((a) => a.url === href)
      expect(links.length).toBeGreaterThan(0)
      for (const { rect } of links) {
        expect(rect[0]).toBeGreaterThan(18)
        expect(rect[1]).toBeGreaterThan(18)
        expect(rect[2]).toBeLessThan(width - 18)
        expect(rect[3]).toBeLessThan(height - 18)
      }
    }
    let text = ''
    const clipped: string[] = []
    const overlaps: string[] = []
    const boxes: Box[] = []
    if (portrait && n === 1) {
      // Render the actual photo position. A missing, displaced or blank
      // portrait can still pass a text-only comparison.
      const target = doc.canvasFactory.create(viewport.width, viewport.height)
      await sheet.render({ canvas: target.canvas, canvasContext: target.context, viewport }).promise
      const x = (portrait.left + portrait.right) / 2
      const y = height - (portrait.top + portrait.bottom) / 2
      const pixels = target.context.getImageData(x - 5, y - 5, 10, 10).data
      expect(pixels.some((channel: number) => channel < 180)).toBe(true)
      doc.canvasFactory.destroy(target)
      boxes.push(portrait)
    }
    for (const item of items) {
      if (!('str' in item) || !item.str.trim()) continue
      text += item.str
      const [x, y] = item.transform.slice(4)
      if (x < 18 || y < 18 || x + item.width > width - 18 || y + item.height > height - 18)
        clipped.push(item.str)
      // Check the core of each run, allowing room for font metrics and rounding.
      const right = x + item.width
      const top = y + item.height * 0.75
      if (
        boxes.some(
          (b) =>
            Math.min(right, b.right) - Math.max(x, b.left) > 3 &&
            Math.min(top, b.top) - Math.max(y, b.bottom) > 1,
        )
      )
        overlaps.push(item.str)
      boxes.push({ left: x, right, bottom: y, top })
    }
    expect(clipped).toEqual([])
    expect(overlaps).toEqual([])
    expect(text).not.toBe('')
    sheets.push(content(text))
  }
  await task.destroy()
  return sheets
}

async function downloadExample(page: Page) {
  await page.locator('#download').click()
  await page.locator('[data-action="confirm-download"]').click()
}

// In two columns, read each sheet's header, main column and side column
// before continuing onto the next sheet. Measure actual rendered text nodes.
async function bySheet(page: Page) {
  const rendered = await page.locator('#resume .field:visible').evaluateAll((fields) => {
    const sheets = [...document.querySelectorAll('.sheet')].map((el) => el.getBoundingClientRect())
    const rows = sheets.map(() => ['', ''])
    const range = new Range()
    for (const field of fields) {
      const side = field.closest('.side-column') ? 1 : 0
      const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if (!node.data.trim()) continue
        range.selectNodeContents(node)
        const { top, bottom } = range.getBoundingClientRect()
        const index = sheets.findIndex((s) => top >= s.top && bottom <= s.bottom)
        if (index < 0) throw new Error('A text run crosses the gap between sheets')
        rows[index][side] +=
          getComputedStyle(field).textTransform === 'uppercase' ? node.data.toUpperCase() : node.data
      }
    }
    return rows
  })
  const headings = await page.locator('.section-name:visible').allInnerTexts()
  for (const col of rendered.flat())
    expect(headings.some((heading) => content(col).endsWith(content(heading)))).toBe(false)
  return rendered.map((row) => content(row.join('')))
}

async function comparePdf(page: Page, paper: Paper, lines?: number, href?: string) {
  await page.locator('#preview').click()
  const count = await page.locator('.sheet').count()
  if (lines === 96) expect(count).toBeGreaterThanOrEqual(3)
  else if (lines !== undefined) expect(count).toBe(lines ? 2 : 1)
  const expected = await bySheet(page)
  if (!(await page.locator('.columns').count())) {
    const visible = await page.locator('#resume .field:visible').allInnerTexts()
    expect(expected.join('')).toBe(content(visible.join('')))
  }
  const portrait = await page.locator('.portrait img').evaluateAll(([image], [width, height]) => {
    if (!image) return
    const root = document.querySelector('#resume')!.getBoundingClientRect()
    const rect = image.getBoundingClientRect()
    const ratio = width / root.width
    return {
      left: (rect.left - root.left) * ratio,
      right: (rect.right - root.left) * ratio,
      bottom: height - (rect.bottom - root.top) * ratio,
      top: height - (rect.top - root.top) * ratio,
    }
  }, sizes[paper])
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 6000 }),
    downloadExample(page),
  ])
  const bytes = await readFile(await download.path())
  const saved = await extract(new Uint8Array(bytes), paper, count, portrait, href)
  expect(saved).toEqual(expected)
  if (lines) expect(saved.join('').match(/endsHere\./g)).toHaveLength(lines)
  const printed = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(await extract(new Uint8Array(printed), paper, count, portrait, href)).toEqual(saved)
  await page.locator('#preview').click()
  return saved
}

for (const { id: template } of templates) {
  test(`${template} preserves reading order and page breaks in downloads and print`, async ({ page }) => {
    await page.goto('/editor/?example=1')
    await page.locator('.fullName').fill('María López')
    await page.getByRole('button', { name: 'Design', exact: true }).click()
    await page.locator('[data-action="templates"]').click()
    await page.locator(`button[data-template="${template}"]`).click()
    await page.locator('[data-action="apply-design"]').click()
    await expect(page.locator('#resume')).toHaveAttribute('data-template', template)
    for (const lines of [0, 28, 96]) {
      if (lines === 28) {
        await page.locator('.portrait').click()
        await page.getByText('Remove photo').click()
        await page.locator('.website').fill('example.com/' + 'project-'.repeat(26))
      }
      if (lines)
        await page
          .locator('.body')
          .first()
          .fill(Array.from({ length: lines }, (_, i) => `Sentence ${i} endsHere.`).join('\n'))
      for (const paper of ['a4', 'letter'] as const) {
        await page.locator(`button[data-paper="${paper}"]`).click()
        await test.step(`${paper} with ${lines || 'sample'} lines`, () => comparePdf(page, paper, lines))
      }
    }
  })
}

test('a missing PDF font leaves the draft editable and export can be retried', async ({ page }) => {
  await page.route('**/*.woff', (route) => route.abort())
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('Lina François')
  await downloadExample(page)
  await expect(page.locator('dialog')).toContainText('A font could not load.')
  await expect(page.locator('dialog [data-action="confirm-print"]')).toBeVisible()
  await page.unroute('**/*.woff')
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 6000 }),
    page.locator('dialog [data-action="retry-download"]').click(),
  ])
  const saved = await extract(new Uint8Array(await readFile(await file.path())), 'a4', 1)
  expect(saved[0]).toContain('LinaFrançois')
  await expect(page.locator('.fullName')).toHaveText('Lina François')
  await page.locator('.fullName').fill('Lina M. François')
  await comparePdf(page, 'a4', 0)
})

test('cancel and undo restore the design, hidden content and focused bullet', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.getByLabel('Hide Languages').click()
  const field = page.locator('.bullet .body').first()
  const edit = 'Helped 80 attendees check in.'
  await field.fill(edit)
  await page.getByRole('button', { name: 'Design', exact: true }).click()
  const compact = async () => {
    await page.locator('[data-action="templates"]').click()
    await page.getByRole('button', { name: 'Preview Compact' }).click()
    await expect(page.locator('#resume')).toHaveAttribute('data-template', 'compact')
    await expect(field).toHaveText(edit)
  }
  await compact()
  await page.locator('[data-action="cancel-design"]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  await expect(field).toBeFocused()
  const undo = page.getByRole('button', { name: 'Undo', exact: true })
  const redo = page.getByRole('button', { name: 'Redo', exact: true })
  await undo.click()
  await expect(field).not.toHaveText(edit)
  await redo.click()
  await compact()
  await page.locator('[data-action="apply-design"]').click()
  await undo.click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  await expect(field).toBeFocused()
  await expect(field).toHaveText(edit)
  await redo.click()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'compact')
  await expect(field).toHaveText(edit)
  await page.getByLabel('Show Languages').click()
  await expect(page.locator('#resume')).toContainText('English (Native)')
})

test('a failed profile photo never silently disappears from a download', async ({ page }) => {
  await page.route('**/sample.jpg', (route) => route.abort())
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('María López')
  await downloadExample(page)
  await expect(page.locator('dialog')).toContainText('The profile photo could not load.')
  await page.locator('dialog [data-action="close"]').click()
  await page.locator('.portrait').click()
  await page.getByText('Remove photo').click()
  const saved = await comparePdf(page, 'a4', 0)
  expect(saved[0]).toContain('MaríaLópez')
})

test('whitespace and hidden content leave no empty headings, bullets or icons', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('María López')
  await page.getByLabel('Hide Languages').click()
  await page.locator('.website').fill('   ')
  await page.locator('.body').first().fill('  ')
  await page.locator('.bullet .body').first().fill('   ')
  await page.locator('[data-action=review]').click()
  await page.getByText('Check text order').click()
  await expect(page.locator('.reading')).not.toContainText(/summary|english/i)
  await page.locator('dialog [data-action="close"]').click()
  await page.locator('#preview').click()
  await expect(page.locator('.website').locator('..')).toBeHidden()
  await expect(page.locator('.bullet').first()).toBeHidden()
  await page.locator('#preview').click()
  const saved = await comparePdf(page, 'a4', 0)
  expect(saved[0]).not.toMatch(/summary|english/i)
})

test('jobs without highlights paginate independently', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('María López')
  await page.getByLabel('Hide Languages').click()
  await page.locator('.body').first().fill('Short summary.')
  for (let i = 0; i < 18; ++i) {
    await page.locator('.heading').nth(1).hover()
    await page.getByLabel('Add entry to Work Experience').click()
    await page
      .locator('.title')
      .nth(i + 2)
      .fill('Role ' + i)
    await page
      .locator('.subtitle')
      .nth(i + 2)
      .fill('Company ' + i)
  }
  const saved = await comparePdf(page, 'a4')
  expect(saved).toHaveLength(2)
  expect(saved.join('').match(/Company/g)).toHaveLength(18)
})

test('oversized links and titles can span sheets and return to the original layout', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('María López')
  const link = 'https://example.com/' + 'PortfolioShowcase'.repeat(340)
  await page.locator('.website').fill(link)
  await page.locator('.more-tools').click()
  await page.getByLabel('Fit page').click()
  const saved = await comparePdf(page, 'a4')
  expect(saved.length).toBeGreaterThan(1)
  expect(saved.join('')).toContain(link)
  await page.locator('.website').fill('example.com')
  await comparePdf(page, 'a4', 0)
  await page.locator('.title').first().fill('Testing '.repeat(310))
  const pages = await comparePdf(page, 'a4')
  expect(pages.some((sheet) => sheet.includes('WORKEXPERIENCETesting'))).toBe(true)
})

test('reflow preserves backward selections across multiple sheets', async ({ page }) => {
  await page.goto('/editor/?example=1')
  const paragraph = page.locator('.body').first()
  await paragraph.fill('Repeated text across pages. '.repeat(370))
  await expect(paragraph.locator('[data-split]').first()).toBeAttached()
  const selection = await paragraph.evaluate(async (field) => {
    const sel = getSelection()!
    sel.setBaseAndExtent(field.lastChild!, 5, field.firstChild!, 10)
    const before = sel.toString()
    document.fonts.dispatchEvent(new Event('loadingdone'))
    await new Promise(requestAnimationFrame)
    return {
      length: before.length,
      preserved: before === sel.toString(),
      backward: sel.anchorNode === field.lastChild && sel.focusNode === field.firstChild,
    }
  })
  expect(selection.length).toBeGreaterThan(3000)
  expect(selection.preserved).toBe(true)
  expect(selection.backward).toBe(true)
})

test('rich text, links and explicitly assigned columns flow independently on Letter', async ({ page }) => {
  const data = createResume(true)
  data.profile.fullName = 'María López'
  Object.assign(data.design, {
    template: 'rail',
    paper: 'letter',
    font: 'serif',
    leading: 1.6,
    tracking: 0.02,
  })
  data.sections[2].column = 'side'
  const href = 'https://example.com/work?item=1&ref=cv'
  for (const [index, name] of [
    [0, 'Intro'],
    [3, 'Tools'],
  ] as const) {
    const entry = data.sections[index].entries[0]
    const value = Array.from({ length: 94 }, (_, i) => name + ' ' + i + ' endsHere.').join('\n')
    entry.lines = [value]
    entry.format = {
      0: [
        { start: 13, end: 30, bold: true },
        { start: 34, end: 75, italic: true },
        { start: 79, end: value.length - 100, bold: true, italic: true, href },
      ],
    }
  }
  await page.goto('/editor/?restore')
  await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
  await page.setInputFiles('#backup-file', {
    name: 'columns.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup([makeDraft(data, true)])),
  })
  await page.locator('[data-action=confirm-restore]').click()
  await expect(page.locator('.side-column .section-name').first()).toHaveText('Education')
  await expect(page.locator('.main-column .body strong').first()).toHaveCSS('font-weight', '700')
  await expect(page.locator('.side-column .body em').first()).toHaveCSS('font-style', 'italic')
  await expect(page.locator('.side-column .body').first()).toHaveCSS('font-family', /Source Serif 4/)
  await page.evaluate(() => document.fonts.ready)
  const saved = await comparePdf(page, 'letter', undefined, href)
  expect(saved).toHaveLength(3)
  for (const text of saved) {
    expect(text).toContain('Intro')
    expect(text).toContain('Tools')
  }
  expect(saved.join('').match(/endsHere\./g)).toHaveLength(188)
  await page.locator('[data-action=review]').click()
  await page.locator('[data-action=plain-text]').click()
  const reading = content((await page.locator('.reading').textContent())!).toLowerCase()
  for (const text of saved) expect(reading).toContain(text.toLowerCase())
})
