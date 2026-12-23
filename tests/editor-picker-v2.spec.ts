import { test, expect, type Page } from '@playwright/test'
import { templates, portfolio } from '../src/catalog'

const openPicker = async (page: Page) => {
  await page.locator('.tabs [data-action=design]').click()
  await page.locator('[data-action=templates]').click()
  return page.getByRole('dialog', { name: 'Choose a template' })
}

test('browse by keyboard, combine purpose, column and photo filters, and cancel an actual preview', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Tina Palmer')
  const chooser = await openPicker(page)
  const grid = chooser.locator('.template-grid')
  const cards = grid.locator('.template-card:visible')
  const sample = chooser.locator('.template-sample')
  await expect(cards).toHaveCount(templates.length)
  const first = cards.first()
  await expect(first).toHaveAccessibleName('Preview Classic')
  const thumb = first.locator('.paper-thumb')
  await expect(thumb).toBeInViewport()
  expect((await thumb.boundingBox())!.width).toBeGreaterThan(100)
  await first.press('ArrowRight')
  await expect(cards.nth(1)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(cards.nth(3)).toBeFocused()
  await expect(sample.locator('.paper-preview')).toHaveAttribute('data-layout', templates[3].id)
  await page.keyboard.press('End')
  await expect(cards.last()).toBeFocused()
  await expect(sample.locator('.paper-name')).toHaveText('Tina Palmer')
  await expect(chooser.getByRole('searchbox')).toBeInViewport()
  const field = chooser.getByRole('combobox', { name: 'Template field' })
  const columns = chooser.getByRole('combobox', { name: 'Columns' })
  const photo = chooser.getByRole('combobox', { name: 'Photo options' })
  await field.selectOption('first')
  await expect(cards).toHaveCount(7)
  await columns.selectOption('two')
  await expect(cards.locator('b')).toHaveText(['Rail'])
  await photo.selectOption('above')
  await expect(chooser.getByRole('status')).toHaveText('No matches')
  await expect(sample.locator('.paper-thumb')).toHaveCount(0)
  await chooser.getByRole('button', { name: 'Show all templates' }).press('Enter')
  await expect(chooser.getByRole('searchbox')).toBeFocused()
  await photo.selectOption('project')
  await expect(cards).toHaveCount(templates.filter((t) => portfolio(t.id)).length)
  await photo.selectOption('above')
  await expect(cards.locator('b')).toHaveText(['Graduate', 'Folio', 'Datum'])
  await cards.last().focus()
  await chooser.getByRole('button', { name: 'Open preview' }).press('Enter')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'datum')
  await page.locator('[data-action=cancel-design]').press('Enter')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  await expect(page.locator('.fullName')).toHaveText('Tina Palmer')
})

test('favorites and recently opened templates survive reload independently of a document', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Tina Palmer')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const chooser = await openPicker(page)
  const list = (name: string) => chooser.getByRole('button', { name, exact: true })
  await list('Favorite Rail').press('Enter')
  await expect(list('Favorite Rail')).toHaveAttribute('aria-pressed', 'true')
  await list('Favorites').press('Enter')
  await expect(chooser.locator('.template-card:visible b')).toHaveText(['Rail'])
  await list('Preview Rail').press('Enter')
  await expect(page.locator('[data-action=apply-design]')).toBeVisible()
  await page.keyboard.press('Escape')
  await openPicker(page)
  await chooser.getByRole('searchbox').fill('Tina Palmer')
  await expect(chooser.getByRole('status')).toHaveText('No matches')
  await chooser.getByRole('searchbox').fill('Compact')
  await list('Preview Compact').press('Enter')
  await expect(page.locator('[data-action=apply-design]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Tina Palmer')
  await openPicker(page)
  await list('Recent').press('Enter')
  await expect(chooser.locator('.template-card:visible b')).toHaveText(['Compact', 'Rail'])
  await expect(chooser.locator('.picker-caption b')).toHaveText('Compact')
  await list('Favorites').press('Enter')
  await list('Favorite Rail').press('Enter')
  await expect(list('Favorites')).toBeFocused()
  await expect(chooser.getByText('No favorites yet')).toBeVisible()
  expect(
    await page.evaluate(() =>
      Object.fromEntries(
        Object.keys(localStorage)
          .filter((k) => k.startsWith('resumesuper:templates:'))
          .map((k) => [k, JSON.parse(localStorage.getItem(k)!)]),
      ),
    ),
  ).toEqual({
    'resumesuper:templates:recent': ['compact', 'rail'],
    'resumesuper:templates:favorites': [],
  })
  await page.keyboard.press('Escape')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  for (const action of ['library', 'clear-local', 'forget'])
    await page
      .locator('[data-action=' + action + ']:visible')
      .first()
      .click()
  await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('resumesuper:templates:')),
    ),
  ).toEqual([])
})

test.describe('small touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 590 } })
  test('a favorite can be chosen in Indonesian with preferences blocked', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('resumesuper:language', 'id')
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('resumesuper:templates:')) throw new DOMException('Full', 'QuotaExceededError')
        write.call(this, key, value)
      }
    })
    await page.goto('/editor/?template=classic')
    const launch = page.locator('[data-action=browse-start]')
    await launch.tap()
    const dialog = page.locator('dialog[open]')
    await dialog.getByRole('combobox', { name: 'Kolom' }).selectOption('one')
    await dialog.getByRole('combobox', { name: 'Pilihan foto' }).selectOption('above')
    const chooser = dialog.getByRole('button', { name: 'Favorit Graduate' })
    await expect(chooser).toBeVisible()
    expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
    await chooser.tap()
    await expect(chooser).toHaveAttribute('aria-pressed', 'true')
    await dialog.locator('.template-card[data-template=folio]').tap()
    await expect(page.locator('#start-design')).toHaveText('Folio')
    await launch.tap()
    await dialog.getByRole('button', { name: 'Favorit', exact: true }).tap()
    await expect(dialog.locator('.template-card:visible')).toHaveCount(1)
    await expect(chooser).toHaveAttribute('aria-pressed', 'true')
    await page.setViewportSize({ width: 590, height: 320 })
    await dialog.locator('.template-card:visible').tap()
    await expect(page.locator('#start-design')).toHaveText('Graduate')
  })
})
