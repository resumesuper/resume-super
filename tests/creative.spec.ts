import { expect, test, type Page, type Download } from '@playwright/test'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readFile } from 'node:fs/promises'
import { templates, isColumns } from '../src/catalog'
import { collections } from '../src/template-collections'

const action = (page: Page, name: string) => page.locator('[data-action="' + name + '"]:visible').first()
const openOptions = (page: Page) => page.locator('#file-formats').press('Enter')
async function readDownload(file: Download) {
  const task = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  const pdf = await task.promise
  let text = '',
    pictures = 0
  const links: string[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const sheet = await pdf.getPage(n)
    const content = await sheet.getTextContent()
    text += content.items.map((item) => ('str' in item ? item.str : '')).join('')
    pictures += (await sheet.getOperatorList()).fnArray.filter(
      (code) => code === OPS.paintImageXObject,
    ).length
    for (const annotation of await sheet.getAnnotations()) if (annotation.url) links.push(annotation.url)
  }
  const result = { text: text.replace(/\s/g, '').toLowerCase(), pictures, links, pages: pdf.numPages }
  await task.destroy()
  return result
}
async function save(page: Page, format: 'download' | 'standard') {
  const pending = page.waitForEvent('download', { timeout: 10000 })
  await page.locator('[data-format=' + format + ']').press('Enter')
  const file = await pending
  await expect(page.locator('#file-formats')).toBeEnabled()
  return file
}

test('Creative deep link, full grid, and layout filters present the same collection in reading order', async ({
  page,
}) => {
  await page.goto('/#creative')
  const creative = collections.find((c) => c.id === 'creative')!
  expect(creative.templates).toHaveLength(18)
  expect(new Set(creative.templates)).toHaveProperty('size', 18)
  const grid = page.locator('#gallery')
  const toggle = page.locator('.grid-toggle')
  await expect(page.locator('[data-filter=creative]')).toHaveAttribute('aria-pressed', 'true')
  await toggle.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(grid.locator('li h3')).toHaveText(
    creative.templates.map((id) => templates.find((t) => t.id === id)!.name),
  )
  await expect(page.locator('.browse [data-next]')).toBeHidden()
  await grid.getByRole('button', { name: 'Preview Canvas Pro' }).press('Enter')
  await expect(page.locator('#preview img')).toHaveAttribute('src', '/previews/canvas-pro.webp')
  await page.keyboard.press('Escape')
  await page.locator('.gallery-layout').selectOption('columns')
  await expect(grid.locator('h3')).toHaveText(
    creative.templates.filter(isColumns).map((id) => templates.find((t) => t.id === id)!.name),
  )
  await expect(grid.getByText('Bloom', { exact: true })).toHaveCount(0)
  await expect(grid.getByText('Canvas Pro', { exact: true })).toHaveCount(1)
  await page.locator('[data-filter=all]').press('Enter')
  await page.locator('.gallery-layout').selectOption('all')
  await expect(grid.locator('li')).toHaveCount(templates.length)
  await toggle.press('Enter')
  await expect(page.locator('.browse [data-next]')).toBeVisible()
})

test('Canvas Pro carries a linked project into both files and embeds the artwork only in the creative one', async ({
  page,
}) => {
  await page.goto('/editor/?template=canvas-pro')
  await action(page, 'start-skip').click()
  const paper = page.locator('#resume')
  const project = paper.locator('[data-kind=project]')
  await paper.locator('.fullName').fill('Rina Park')
  await project.locator('.title').fill('Wetlands')
  await project.locator('.body').first().fill('Drew seven maps for a local museum.')
  await paper.locator('[data-kind=skills] .body').first().fill('Illustration')
  await paper.locator('[data-kind=work] .title').first().fill('Confidential')
  await page.getByLabel('Hide Work Experience', { exact: true }).click()
  await project.locator('[data-action=entry-menu]').press('Enter')
  await action(page, 'project-link').press('Enter')
  const address = page.locator('.link-dialog input')
  await address.fill('https://example.org/wetlands')
  await address.press('Enter')
  await expect(project.locator('.title a')).toHaveAttribute('href', 'https://example.org/wetlands')
  await project.locator('.project-media').press('Enter')
  await action(page, 'upload-project').click()
  await page.locator('#photo-file').setInputFiles('public/previews/neo.webp')
  await expect(project.locator('.project-image')).toBeVisible()
  await action(page, 'undo').click()
  await expect(project.locator('.project-image')).toHaveCount(0)
  await action(page, 'redo').click()
  await expect(project.locator('.project-image')).toBeVisible()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(project.locator('.project-image')).toBeVisible()
  const snapshot = () =>
    page
      .context()
      .storageState({ indexedDB: true })
      .then((s) => s.origins[0].indexedDB)
  const before = await snapshot()
  await openOptions(page)
  const previews = page.locator('.pdf-options .paper-preview')
  await expect(previews).toHaveCount(2)
  for (const preview of await previews.all()) {
    expect(await preview.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(120)
  }
  await expect(page.locator('[data-format=standard] img')).toHaveCount(0)
  const chosen = await readDownload(await save(page, 'download'))
  await openOptions(page)
  const singleFile = await save(page, 'standard')
  expect(singleFile.suggestedFilename()).toMatch(/Standard\.pdf$/)
  const single = await readDownload(singleFile)
  expect(chosen.pictures).toBeGreaterThanOrEqual(2)
  expect(single.pictures).toBe(0)
  for (const doc of [chosen, single]) {
    expect(doc.text).toContain('rinapark')
    expect(doc.text).toContain('wetlands')
    expect(doc.text).toContain('drewsevenmapsforalocalmuseum.')
    expect(doc.text).toContain('illustration')
    expect(doc.text).not.toContain('confidential')
    expect(doc.links).toContain('https://example.org/wetlands')
  }
  await expect(paper).toHaveAttribute('data-template', 'canvas-pro')
  await expect(project.locator('.project-image')).toBeVisible()
  expect(await snapshot()).toEqual(before)
  await project.locator('.project-media').press('Enter')
  await action(page, 'delete-project-image').click()
  await expect(project.locator('.project-image')).toHaveCount(0)
})

test('standard export keeps the requested format through sample review, retry and browser print fallback', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').fill('Lily Toma')
  await action(page, 'design').click()
  await action(page, 'templates').click()
  await page.locator('button[data-template=frame]').click()
  await action(page, 'apply-design').click()
  await page.evaluate(() => {
    const original = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
      HTMLAnchorElement.prototype.click = original
      throw new Error('Test save failure')
    }
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'))
      document.body.dataset.testPrint = String(
        !!document.querySelector('#resume[data-template=classic][data-standard]:not(:has(.columns))'),
      )
      window.dispatchEvent(new Event('afterprint'))
    }
  })
  await openOptions(page)
  await page.locator('#export-name').fill('My application')
  await page.locator('[data-format=standard]').click()
  await action(page, 'confirm-standard').click()
  await expect(action(page, 'retry-download')).toBeVisible()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'frame')
  const pending = page.waitForEvent('download')
  await action(page, 'retry-download').click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('My application.pdf')
  expect((await readDownload(file)).pictures).toBe(0)
  await page.locator('.fullName').fill('Lily Toma 漢字')
  await openOptions(page)
  await page.locator('[data-format=standard]').click()
  await action(page, 'confirm-standard').click()
  await action(page, 'confirm-print').click()
  await expect(page.locator('body')).toHaveAttribute('data-test-print', 'true')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'frame')
  await expect(page.locator('.fullName')).toHaveText('Lily Toma 漢字')
})

test.describe('phone', () => {
  test.use({ hasTouch: true })
  test('Indonesian phone can export a long standard resume and return to the same creative preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 620 })
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/editor/?template=bloom')
    await action(page, 'start-work').click()
    await page.locator('#touch-editor input').first().fill('Indah Nirmala')
    await page.locator('#touch-editor [type=submit]').tap()
    await page.locator('.bullet .body').first().tap()
    await page
      .locator('#touch-editor textarea')
      .first()
      .fill(Array.from({ length: 85 }, (_, i) => 'Ilustrasi ' + (i + 1) + '.').join('\n'))
    await page.locator('#touch-editor [type=submit]').tap()
    await page.locator('#preview').click()
    await openOptions(page)
    await expect(page.locator('[data-format=download]')).toContainText('PDF desain saya')
    await expect(page.locator('[data-format=standard]')).toContainText('PDF standar')
    expect(await page.locator('.pdf-options').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy()
    const standard = await readDownload(await save(page, 'standard'))
    expect(standard.pages).toBeGreaterThan(1)
    expect(standard.text).toContain('ilustrasi85.')
    expect(standard.pictures).toBe(0)
    await expect(page.locator('#resume')).toHaveClass(/preview/)
    await expect(page.locator('#resume .creative-art')).toBeVisible()
    await page.locator('#preview').click()
    await expect(page.locator('#resume')).not.toHaveClass(/preview/)
  })
})

test('a matching letter has both PDF choices and never inherits the resume body', async ({ page }) => {
  await page.goto('/editor/?template=bloom')
  await action(page, 'start-work').click()
  await page.locator('.fullName').fill('Simone Lim')
  await page.locator('.bullet .body').first().fill('Only on my resume')
  await page.locator('.add-letter').click()
  await page.locator('.letter-body .field').fill('I illustrated twelve field guides.')
  await action(page, 'design').click()
  await page.locator('[data-shortcut=formats]').press('Enter')
  await expect(page.locator('.pdf-options .paper-letter')).toHaveCount(2)
  await expect(page.locator('.pdf-options')).not.toContainText('Only on my resume')
  const creative = await readDownload(await save(page, 'download'))
  await openOptions(page)
  const standard = await readDownload(await save(page, 'standard'))
  for (const file of [creative, standard]) {
    expect(file.text).toContain('iillustratedtwelvefieldguides.')
    expect(file.text).not.toContain('onlyonmyresume')
  }
  expect(creative.pictures).toBeGreaterThan(0)
  expect(standard.pictures).toBe(0)
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'bloom')
})

test('portfolio designs carry a project image across layout changes and omit it from standard copies', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.goto('/editor/?template=curator')
  await action(page, 'start-skip').click()
  const paper = page.locator('#resume')
  const project = paper.locator('[data-kind=project]')
  await paper.locator('.fullName').fill('Aruna Hart')
  await project.locator('.title').fill('Tidal gardens')
  await project.locator('.body').first().fill('Painted a mural with volunteers.')
  await project.locator('.project-media').press('Enter')
  await action(page, 'upload-project').click()
  await page.locator('#photo-file').setInputFiles('public/previews/neo.webp')
  const image = project.locator('.project-image')
  await expect(image).toBeVisible()
  const change = async (id: string) => {
    await action(page, 'design').click()
    await action(page, 'templates').click()
    await page.locator('button[data-template=' + id + ']').press('Enter')
    await action(page, 'apply-design').click()
    await expect(paper).toHaveAttribute('data-template', id)
  }
  for (const { id } of templates.filter((t) => t.family === 'portfolio')) {
    if (id !== 'curator') await change(id)
    await expect(image).toBeVisible()
    expect(
      await image.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const title = el.closest('.entry-head')!.querySelector('.title')!.getBoundingClientRect()
        return (
          rect.right <= title.left + 1 ||
          rect.left >= title.right - 1 ||
          rect.bottom <= title.top + 1 ||
          rect.top >= title.bottom - 1
        )
      }),
      id,
    ).toBe(true)
    await openOptions(page)
    const withArt = await readDownload(await save(page, 'download'))
    expect(withArt.pictures, id).toBeGreaterThan(0)
    expect(withArt.text).toContain('tidalgardens')
  }
  await openOptions(page)
  const plain = await readDownload(await save(page, 'standard'))
  expect(plain.pictures).toBe(0)
  expect(plain.text).toContain('tidalgardens')
  await change('classic')
  await expect(image).toBeHidden()
  await change('curator')
  await expect(image).toBeVisible()
  await project.locator('.title').fill('Tidal gardens ' + 'across the city '.repeat(170))
  await expect(project.locator('.entry-head')).toHaveAttribute('data-stack', '')
  await expect(image).toBeVisible()
  await openOptions(page)
  const split = await readDownload(await save(page, 'download'))
  expect(split.pages).toBeGreaterThan(1)
  expect(split.pictures).toBeGreaterThan(0)
  expect(split.text).toContain('paintedamuralwithvolunteers.')
})
