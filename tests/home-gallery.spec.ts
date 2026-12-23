import { expect, test } from '@playwright/test'
import { templates, isColumns } from '../src/catalog'
import { collections, galleryDesigns } from '../src/template-collections'

test('curated collections and column choices keep their order, including a single result', async ({
  page,
}) => {
  await page.goto('/#templates')
  const layouts = page.locator('.gallery-layout')
  const cards = page.locator('#gallery li')
  await expect(cards.locator('h3')).toHaveText(galleryDesigns.map((t) => t.name))
  await expect(cards.locator('p')).toHaveText(galleryDesigns.map(() => /\S+/))
  for (const group of collections) {
    const collection = page.locator('[data-filter=' + group.id + ']')
    if (await collection.isHidden()) await page.locator('.more-fields').press('Enter')
    await collection.press('Enter')
    await expect(page.locator('.more-fields')).toHaveAttribute('aria-expanded', 'false')
    for (const layout of ['all', 'single', 'columns']) {
      await layouts.selectOption(layout)
      const ids = group.templates.filter((id) => layout === 'all' || isColumns(id) === (layout === 'columns'))
      expect(ids.length).toBeGreaterThan(0)
      await expect(cards.locator('h3')).toHaveText(ids.map((id) => templates.find((t) => t.id === id)!.name))
      if (ids.length !== 1) continue
      await expect(page.locator('.range')).toHaveText('1 template')
      await expect(page.locator('.browse [data-next]')).toBeHidden()
      await cards.locator('button').press('Enter')
      const dialog = page.locator('#preview')
      await expect(dialog.locator('[data-previous]')).toBeHidden()
      await dialog.locator('.compare-trigger').press('Enter')
      const pair = page.locator('#template-pair')
      await expect(pair.locator('select').first()).toHaveValue(ids[0])
      await expect(pair.locator('select').last()).not.toHaveValue(ids[0])
      await page.keyboard.press('Escape')
      await expect(dialog.locator('.compare-trigger')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(cards.locator('button')).toBeFocused()
    }
  }
  await page.locator('.browse-styles').press('Enter')
  await expect(layouts).toHaveValue('all')
  await expect(cards.locator('h3')).toHaveText(galleryDesigns.map((t) => t.name))
})

test('comparison loads two matching examples on demand and passes only the chosen design into setup', async ({
  page,
}) => {
  const images: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/previews/compare/')) images.push(r.url())
  })
  await page.goto('/#templates')
  await page.locator('[data-filter=creative]').click()
  const open = page.locator('.gallery-intro .compare-trigger')
  expect(images).toEqual([])
  await open.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Compare designs' })
  const first = dialog.getByRole('combobox', { name: 'First template' })
  const second = dialog.getByRole('combobox', { name: 'Second template' })
  await expect(first).toHaveValue('bloom')
  await expect(second).toHaveValue('frame')
  const papers = dialog.locator('img')
  await papers.evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())))
  expect(images).toHaveLength(2)
  await expect(first.locator('[value=frame]')).toBeDisabled()
  await second.selectOption('rail')
  await first.selectOption('canvas')
  await expect(papers.first()).toHaveAttribute('src', '/previews/compare/canvas.webp')
  await expect(papers.last()).toHaveAttribute('src', '/previews/compare/rail.webp')
  await expect(dialog.getByRole('link', { name: 'Use Rail' })).toHaveAttribute(
    'href',
    '/editor/?template=rail',
  )
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await expect(page.locator('[data-filter=creative]')).toHaveAttribute('aria-pressed', 'true')
  await open.press('Enter')
  await second.selectOption('director')
  await dialog.getByRole('link', { name: 'Use Director' }).click()
  await expect(page.locator('#start-design')).toHaveText('Director')
  await page.locator('[data-action=start-skip]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'director')
  await expect(page.locator('#resume .fullName')).toBeEmpty()
  await expect(page.locator('#resume')).not.toContainText('Sofia Park')
})

test.describe('comparison on a phone', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, reducedMotion: 'reduce' })
  test('switching sheets stays in view in Indonesian with touch', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/#templates')
    await page.locator('[data-filter=technical]').tap()
    await expect(page.locator('#gallery h3').first()).toHaveText('Circuit')
    await expect(page.locator('.range')).toHaveText('1 / 15')
    await page.locator('.gallery-intro .compare-trigger').tap()
    const dialog = page.getByRole('dialog', { name: 'Bandingkan desain' })
    await expect(dialog.locator('#pair-heading')).toBeFocused()
    await expect(dialog.locator('#pair-heading')).toHaveCSS('outline-style', 'none')
    await expect(dialog.locator('img:visible')).toHaveCount(1)
    await dialog.locator('.pair-switch button').last().tap()
    await dialog.getByRole('combobox', { name: 'Templat kedua' }).selectOption('signal')
    await expect(dialog.getByRole('link', { name: 'Pakai Signal' })).toBeInViewport({ ratio: 0.99 })
    await dialog.locator('.pair-switch button').first().tap()
    await expect(dialog.getByRole('link', { name: 'Pakai Circuit' })).toBeInViewport({ ratio: 0.99 })
    await expect(dialog.locator('img:visible')).toHaveAttribute('src', '/previews/compare/circuit.webp')
    await dialog.getByRole('button', { name: 'Tutup perbandingan' }).tap()
    for (const width of [320, 375, 420, 640, 890, 1024, 1161]) {
      await page.setViewportSize({ width, height: 700 })
      const fits = await page.locator('.browse').evaluate(async (el) => {
        await document.fonts.ready
        return [el, ...el.querySelectorAll('.filters, button, select')].every(
          (target) =>
            target.scrollWidth <= target.clientWidth + 1 && target.getBoundingClientRect().height >= 44,
        )
      })
      expect(fits, String(width)).toBe(true)
    }
  })
})
