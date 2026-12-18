import { expect, test, type Page } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'

const sizes = { a4: [595.5, 842.25], letter: [612, 792] }
type Paper = keyof typeof sizes

// PDF readers infer spaces differently around wrapped text and letter spacing.
const content = (text: string) => text.normalize('NFKC').replace(/\s/g, '')

async function extract(bytes: Uint8Array, paper: Paper, pages: number) {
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
    for (const item of items) {
      if (!('str' in item) || !item.str.trim()) continue
      text += item.str
      const [x, y] = item.transform.slice(4)
      if (x < 18 || y < 18 || x + item.width > width - 18 || y + item.height > height - 18)
        clipped.push(item.str)
    }
    expect(clipped).toEqual([])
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

async function comparePdf(page: Page, paper: Paper, lines: number) {
  await page.locator('#preview').click()
  const count = await page.locator('.sheet').count()
  if (lines === 96) expect(count).toBeGreaterThanOrEqual(3)
  else expect(count).toBe(lines ? 2 : 1)
  const visible = await page.locator('#resume .field:visible').allInnerTexts()
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 6000 }),
    downloadExample(page),
  ])
  const bytes = await readFile(await download.path())
  const saved = await extract(new Uint8Array(bytes), paper, count)
  expect(saved.join('')).toBe(content(visible.join('')))
  if (lines) expect(saved.join('').match(/endsHere\./g)).toHaveLength(lines)
  const printed = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(await extract(new Uint8Array(printed), paper, count)).toEqual(saved)
  await page.locator('#preview').click()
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
  await page.locator('dialog [data-action="close"]').click()
  await expect(page.locator('.fullName')).toHaveText('Lina François')
  await page.locator('.fullName').fill('Lina M. François')
  await page.unroute('**/*.woff')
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
