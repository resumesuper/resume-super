import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { strFromU8, unzipSync } from 'fflate'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const { PDFDocument, PDFName, PDFDict } = createRequire(import.meta.url)(
  'pdf-lib',
) as typeof import('pdf-lib')
const compact = (text: string) => text.normalize('NFKC').replace(/\s/g, '')

async function exampleFile(page: Page, format: 'download' | 'word') {
  const file = page.waitForEvent('download', { timeout: 8000 })
  await page.locator('[data-action=' + format + ']').click()
  await page.locator('[data-action=confirm-' + format + ']').click()
  return readFile(await (await file).path())
}

for (const option of [
  { template: 'rail', font: 'lora', name: 'Lora', heading: 'band', shape: 'rounded', word: 'Georgia' },
  { template: 'duo', font: 'dm', name: 'DMSans', heading: 'underline', shape: 'square', word: 'Arial' },
]) {
  test(
    option.name + ' embeds formatted text, portrait and decorative section icons in PDF and print',
    async ({ page }) => {
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      await page.goto('/editor/?example=1')
      await page.locator('.fullName').fill('Maya López')
      await page.evaluate(() => document.fonts.ready)
      expect(requests.filter((url) => /(?:dm-sans|lora)-latin/.test(url))).toEqual([])
      const line = page.locator('.bullet .body').first()
      await line.fill('Welcomed 80 guests.')
      await line.selectText()
      await page.keyboard.press('Control+b')
      await page.keyboard.press('Control+i')
      await expect(line.locator('em strong')).toHaveText('Welcomed 80 guests.')
      await page.locator('[data-action=design]').click()
      await page.locator('[data-action=templates]').click()
      await page.locator('.template-card[data-template=' + option.template + ']').click()
      await page.locator('[data-action=apply-design]').click()
      await page.locator('#font-family').selectOption(option.font)
      await page.locator('#portrait-shape').selectOption(option.shape)
      await page.locator('#section-icons').check()
      await page.locator('#heading-style').selectOption(option.heading)
      await page.locator('#preview').click()
      await page.evaluate(() => document.fonts.ready)
      const expected = compact((await page.locator('#resume .field:visible').allInnerTexts()).join(''))
      const boxes = await page.locator('#resume').evaluate((root) => {
        const origin = root.getBoundingClientRect()
        function box(selector: string) {
          const rect = root.querySelector(selector)!.getBoundingClientRect()
          return {
            x: (rect.left - origin.left) / origin.width,
            y: (rect.top - origin.top) / origin.width,
            size: rect.width / origin.width,
          }
        }
        return { portrait: box('.portrait img'), icon: box('.heading-icon svg') }
      })
      const download = await exampleFile(page, 'download')
      const doc = await PDFDocument.load(download)
      const fonts = doc.context
        .enumerateIndirectObjects()
        .flatMap(([, o]) =>
          o instanceof PDFDict && o.has(PDFName.of('BaseFont'))
            ? [String(o.get(PDFName.of('BaseFont')))]
            : [],
        )
      expect(fonts.some((name) => name.startsWith('/' + option.name + '-BoldItalic-'))).toBe(true)
      const print = await page.pdf({ preferCSSPageSize: true, printBackground: true })
      for (const file of [download, print]) {
        const reader = getDocument({ data: new Uint8Array(file) })
        const parsed = await reader.promise
        expect(parsed.numPages).toEqual(1)
        const sheet = await parsed.getPage(1)
        const { items } = await sheet.getTextContent()
        expect(compact(items.map((item) => ('str' in item ? item.str : '')).join(''))).toEqual(expected)
        const viewport = sheet.getViewport({ scale: 2 })
        const { width } = viewport
        const target = parsed.canvasFactory.create(width, viewport.height)
        const ctx = target.context
        await sheet.render({ canvas: target.canvas, canvasContext: ctx, viewport }).promise
        // The icon region should contain ink without introducing any extra text.
        const { icon, portrait } = boxes
        const pixels = ctx.getImageData(
          icon.x * width,
          icon.y * width,
          icon.size * width,
          icon.size * width,
        ).data
        expect(pixels.some((channel: number) => channel < 140)).toBe(true)
        // A rounded square leaves the corner white but contains photo pixels
        // at 10% of each edge, where a circular crop would still be white.
        const corner = (offset: number) =>
          ctx.getImageData(portrait.x * width + offset, portrait.y * width + offset, 1, 1).data[0]
        expect(corner(2) > 245).toBe(option.shape === 'rounded')
        expect(corner(portrait.size * width * 0.1)).toBeLessThan(245)
        parsed.canvasFactory.destroy(target)
        await reader.destroy()
      }
      await page.locator('#preview').click()
      await page.locator('[data-action=options]').click()
      const word = unzipSync(new Uint8Array(await exampleFile(page, 'word')))
      const xml = strFromU8(word['word/document.xml'])
      expect(xml).toContain('w:ascii="' + option.word + '"')
      expect(xml).toContain('Welcomed 80 guests.')
      expect(xml.match(/<w:drawing>/g)).toHaveLength(1)
    },
  )
}

test('heading and photo choices persist, reset in one step and return with undo', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').waitFor()
  await page.locator('[data-action=design]').click()
  await page.getByRole('button', { name: 'Forest', exact: true }).click()
  await page.locator('#font-family').selectOption('dm')
  await page.locator('#heading-style').selectOption('plain')
  await page.locator('#section-icons').check()
  await page.locator('#portrait-shape').selectOption('rounded')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.portrait img')).toHaveCSS('border-top-left-radius', '16%')
  await expect(page.locator('.heading-icon').first()).toBeVisible()
  await expect(page.locator('.heading .rule').first()).toBeHidden()
  await page.locator('[data-action=design]').click()
  await expect(page.locator('#font-family')).toHaveValue('dm')
  await expect(page.getByRole('button', { name: 'Forest', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.locator('[data-action=reset-style]').click()
  await expect(page.locator('#font-family')).toHaveValue('')
  await expect(page.locator('.heading-icon').first()).toBeHidden()
  await expect(page.locator('.heading .rule').first()).toBeVisible()
  await page.locator('[data-action=undo]').click()
  await expect(page.locator('#section-icons')).toBeChecked()
  await expect(page.locator('#portrait-shape')).toHaveValue('rounded')
  await expect(page.locator('#heading-style')).toHaveValue('plain')
  await expect(page.locator('#font-family')).toHaveValue('dm')
})
