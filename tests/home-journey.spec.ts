import { expect, test } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { templates } from '../src/catalog'

test('home starts locally with the editor, conversions and PDF tools deferred', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (req) => requests.push(req.url()))
  await page.goto('/')
  await expect(page.locator('.featured img')).toBeVisible()
  await expect(page.locator('[data-demo-toggle]')).toBeEnabled()
  const origin = new URL(page.url()).origin
  expect(requests.every((url) => url.startsWith(origin + '/'))).toBe(true)
  const scripts = [...new Set(requests.filter((url) => url.endsWith('.js')))]
  expect(scripts.length).toBeGreaterThan(0)
  expect(scripts.join(' ')).not.toMatch(/assets\/(?:editor|pdf|importer|word|sample-pdf|inter-latin)/)
  const inline = await page.locator('script:not([src])').allTextContents()
  let bytes = inline.reduce((total, code) => total + gzipSync(code).byteLength, 0)
  for (const url of scripts) bytes += gzipSync(await (await page.request.get(url)).body()).byteLength
  expect(bytes).toBeLessThanOrEqual(50000)
  const sampleFonts = () => requests.filter((url) => /\/(lora|source-serif-4)-latin-/.test(url))
  expect(sampleFonts()).toEqual([])
  await expect(page.locator('#customize')).toBeHidden()
  await page.locator('.tour-index [href="#customize"]').press('Enter')
  await expect(page.locator('#customize')).toBeVisible()
  await expect.poll(sampleFonts).toEqual(expect.arrayContaining([expect.stringContaining('/lora-latin-')]))
  await expect(page.locator('.custom-paper')).toHaveCSS('font-family', /Source Serif 4/)
})

test('a first application from the live design chooser produces the applicant’s own PDF', async ({
  page,
}) => {
  const events: string[] = []
  page.on('request', (r) => events.push(r.url(), r.postData() ?? ''))
  page.on('console', (msg) => events.push(msg.text()))
  await page.goto('/')
  const showcase = page.locator('.showcase')
  for (const [id, style] of [
    ['classic', 'Classic'],
    ['rail', 'Rail'],
    ['signal', 'Signal'],
  ]) {
    const choice = showcase.locator('[data-layout=' + id + ']')
    await expect(choice).toHaveAccessibleName(style)
    await choice.press('Enter')
    await expect(showcase.locator('[data-layout][aria-pressed=true]')).toHaveCount(1)
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(showcase.locator('.featured img')).toHaveAttribute('src', '/previews/' + id + '.webp')
    for (const start of ['#create', '[data-demo-start]', '.finish .primary'])
      await expect(page.locator(start)).toHaveAttribute('href', '/editor/?start=blank&template=' + id)
  }
  await showcase.locator('.featured').press('Enter')
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Signal')
  const zoom = page.getByRole('button', { name: 'Enlarge page' })
  await zoom.press('Space')
  await expect(zoom).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.paper-frame img')).toHaveCSS('width', '794px')
  await zoom.press('ArrowRight')
  await expect(zoom).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await page.locator('#create').press('Enter')
  await expect(page.locator('#start-design')).toHaveText('Signal')
  await page.locator('[data-action=start-first]').press('Enter')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'signal')
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.locator('.fullName')).toBeEmpty()
  for (const [field, value] of [
    ['.fullName', 'Sky Adler'],
    ['.role', 'Events assistant'],
    ['.email', 'sky@example.com'],
    ['[data-kind=school] .title', 'Diploma in Business'],
    ['[data-kind=school] .subtitle', 'North Coast College'],
    ['[data-kind=school] .dates', '2026'],
    ['[data-kind=project] .title', 'Student fair'],
    ['[data-kind=project] .body', 'Scheduled 18 volunteers across two days.'],
    ['[data-kind=skills] .body', 'Event planning, spreadsheets'],
  ])
    await page.locator('#resume ' + field).fill(value)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#download').press('Enter')])
  const reader = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  try {
    const pdf = await reader.promise
    expect(pdf.numPages).toBe(1)
    const { items } = await (await pdf.getPage(1)).getTextContent()
    const text = items.map((item) => ('str' in item ? item.str : '')).join(' ')
    expect(text).toMatch(
      /Sky Adler.*Diploma in Business.*North Coast College.*Student fair.*18 volunteers.*spreadsheets/,
    )
    expect(text).not.toMatch(/Olivia|Ari Santoso|Nico Vega|Example|ResumeSuper/)
  } finally {
    await reader.destroy()
  }
  expect(events.join(' ')).not.toMatch(/Adler|sky@example|volunteers/)
  await page.locator('a.brand').click()
  await expect(page.locator('[data-continue]')).toBeVisible()
})

test('all enlarged examples open a clean start with the previewed layout', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // Linux WebKit can take over 1.2s per full navigation and local save.
  // Keep the per-assertion deadlines unchanged across all 103 designs.
  test.setTimeout(templates.length * (process.platform === 'linux' ? 2500 : 1200))
  for (const template of templates) {
    await page.goto('/#templates')
    const card = page
      .locator('#gallery li')
      .filter({ has: page.getByRole('heading', { name: template.name, exact: true }) })
    await expect(card.getByRole('link')).toHaveAttribute('href', '/editor/?template=' + template.id)
    await card.getByRole('button').press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAccessibleName(template.name)
    const img = dialog.locator('img')
    await expect(img).toHaveAttribute('src', '/previews/' + template.id + '.webp')
    await img.evaluate((i) => (i as HTMLImageElement).decode())
    await dialog.getByRole('link').click()
    await expect(page.locator('#start-design')).toHaveText(template.name)
    await page.locator('[data-action=start-skip]').click()
    await expect(page.locator('#resume')).toHaveAttribute('data-template', template.id)
    await expect(page.locator('#resume')).toHaveCSS('--accent', template.accent ?? '#2c58c7')
    await expect(page.locator('.fullName')).toBeEmpty()
    await expect(page.locator('#status')).toHaveText('Saved locally')
  }
  await page.locator('[data-action=library]:visible').first().click()
  await expect(page.locator('.doc-row')).toHaveCount(templates.length)
})
