import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'

const sizes = { a4: [595.5, 842.25], letter: [612, 792] }
type Paper = keyof typeof sizes
type Box = { left: number; right: number; bottom: number; top: number }

// PDF readers infer spaces differently around wrapped text and letter spacing.
const content = (text: string) => text.normalize('NFKC').replace(/\s/g, '')

async function extract(bytes: Uint8Array, paper: Paper, pages: number, portrait?: Box) {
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

async function comparePdf(page: Page, paper: Paper, lines?: number) {
  await page.locator('#preview').click()
  const count = await page.locator('.sheet').count()
  if (lines === 96) expect(count).toBeGreaterThanOrEqual(3)
  else if (lines !== undefined) expect(count).toBe(lines ? 2 : 1)
  const visible = await page.locator('#resume .field:visible').allInnerTexts()
  const headings = await page.locator('.section-name:visible').allInnerTexts()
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
  const saved = await extract(new Uint8Array(bytes), paper, count, portrait)
  expect(saved.join('')).toBe(content(visible.join('')))
  for (const sheet of saved) expect(headings.some((heading) => sheet.endsWith(content(heading)))).toBe(false)
  if (lines) expect(saved.join('').match(/endsHere\./g)).toHaveLength(lines)
  const printed = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(await extract(new Uint8Array(printed), paper, count, portrait)).toEqual(saved)
  await page.locator('#preview').click()
  return saved
}

for (const template of ['classic', 'compact', 'graduate', 'editorial', 'studio']) {
  test(`${template} preserves reading order and page breaks in downloads and print`, async ({ page }) => {
    await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
  await page.locator('.fullName').fill('María López')
  const link = 'https://example.com/' + 'PortfolioShowcase'.repeat(340)
  await page.locator('.website').fill(link)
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
  await page.goto('/')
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
