import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

async function exportExample(page: Page) {
  const pending = page.waitForEvent('download')
  await page.locator('[data-demo-pdf]').press('Enter')
  const file = await pending
  expect(file.suggestedFilename()).toBe('ResumeSuper-example.pdf')
  const reader = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  try {
    const pdf = await reader.promise
    expect(pdf.numPages).toBe(1)
    const sheet = await pdf.getPage(1)
    const { width } = sheet.getViewport({ scale: 1 })
    const { items } = await sheet.getTextContent()
    const rows = items.flatMap((item) => ('str' in item && item.str.trim() ? [item] : []))
    for (const row of rows) {
      expect(row.transform[4]).toBeGreaterThan(30)
      expect(row.transform[4] + row.width).toBeLessThan(width - 30)
    }
    expect(rows[0].str).toBe('Olivia Bennett')
    return { text: rows.map((row) => row.str).join(' '), nameX: rows[0].transform[4] }
  } finally {
    await reader.destroy()
  }
}

test('sample PDFs keep the chosen design and edited text after a font warning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 790 })
  await page.goto('/#how-it-works')
  const line = page.locator('[data-demo-line]')
  await line.fill('A practice line with an unsupported symbol 🌱')
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  await page.locator('[data-demo-pdf]').click()
  await expect(page.locator('[data-demo-status]')).toContainText(/characters|letters|symbols|font/i)
  expect(downloads).toHaveLength(0)
  await line.fill('Mapped métro stops in Montréal.')
  const classic = await exportExample(page)
  expect(classic.text).toContain('Olivia Bennett Communication Design Graduate')
  expect(classic.text).toContain(
    'PROJECTS Transit maps for commuters 2026 Graduation project Mapped métro stops in Montréal. SKILLS',
  )
  expect(classic.text).not.toMatch(/Helped with|Try an example|action verb/)
  await page.locator('[data-demo-design=graduate]').click()
  const unbroken = 'W'.repeat(160)
  await line.fill(unbroken)
  const graduate = await exportExample(page)
  expect(graduate.text.replace(/\s/g, '')).toContain(unbroken)
  expect(graduate.nameX).toBeGreaterThan(classic.nameX + 90)
})

test('the Studio example PDF follows the Indonesian demo and writing suggestion', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/#how-it-works')
  await page.locator('[data-demo-design=studio]').click()
  await page.locator('[data-demo-improve]').click()
  const studio = await exportExample(page)
  expect(studio.nameX).toBeGreaterThan(100)
  expect(studio.text).toContain('Olivia Bennett Lulusan Desain Komunikasi Visual')
  expect(studio.text).toContain('Proyek Peta transportasi umum untuk komuter 2026 Proyek akhir')
  expect(studio.text).toContain(
    'Menguji peta transportasi umum berkontras tinggi bersama 16 komuter. Keahlian',
  )
})

test('the two free sample files contain the same fictional application in reading order', async ({
  page,
}) => {
  const { strFromU8, unzipSync } = await import('fflate')
  await page.goto('/#free')
  const sample = async (extension: string) => {
    const pending = page.waitForEvent('download')
    await page.locator('#free a[href$=".' + extension + '"]').press('Enter')
    const file = await pending
    expect(file.suggestedFilename()).toBe('Olivia-Bennett.' + extension)
    return new Uint8Array(await readFile(await file.path()))
  }
  const reader = getDocument({ data: await sample('pdf') })
  try {
    const pdf = await reader.promise
    expect(pdf.numPages).toBe(1)
    const { items } = await (await pdf.getPage(1)).getTextContent()
    const text = items.map((item) => ('str' in item ? item.str : '')).join(' ')
    const xml = strFromU8(unzipSync(await sample('docx'))['word/document.xml'])
    expect(xml).toContain('<w:t')
    const normalize = (text: string) => text.toLowerCase().replace(/[\s·]+/g, '')
    expect(normalize(text)).toEqual(normalize(xml.replace(/<[^>]+>/g, '')))
    expect(text).toMatch(
      /Olivia Bennett.*EDUCATION.*PROJECTS.*16 commuters.*VOLUNTEER EXPERIENCE.*SKILLS.*LANGUAGES.*CERTIFICATIONS/,
    )
  } finally {
    await reader.destroy()
  }
})
