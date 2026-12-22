import { expect, test } from '@playwright/test'
import { templates, isColumns } from '../src/catalog'
import { createResume } from '../src/model'
import { encodeBackup, decodeBackup, makeDraft } from '../src/backup'

test('each advertised layout survives an editable backup with the original section order', () => {
  const list = templates.map(({ id }) => {
    const data = createResume(false)
    data.design.template = id
    data.profile.fullName = 'Olivia Stone'
    data.sections[1].column = 'side'
    return makeDraft(data)
  })
  const result = decodeBackup(encodeBackup(list))
  expect(result.map((d) => d.data)).toEqual(list.map((d) => d.data))
})

test('gallery filters, comparison, zoom and returning to all templates work together', async ({ page }) => {
  await page.goto('/#templates')
  const cards = page.locator('#gallery li:visible')
  await expect(cards).toHaveCount(templates.length)
  for (const [filter, count] of [
    ['single', templates.filter((t) => !isColumns(t.id)).length],
    ['first', 7],
    ['columns', templates.filter((t) => isColumns(t.id)).length],
  ] as const) {
    const trigger = page.locator(filter === 'first' ? '[data-filter=first]' : '[data-filter=all]')
    await trigger.press('Enter')
    await expect(trigger).toHaveAttribute('aria-pressed', 'true')
    await page.locator('.gallery-layout').selectOption(filter === 'first' ? 'all' : filter)
    await expect(cards).toHaveCount(count)
    const names = await cards.locator('h3').allTextContents()
    await cards.first().getByRole('button').press('Enter')
    const dialog = page.getByRole('dialog')
    for (const name of names) {
      await expect(dialog).toHaveAccessibleName(name)
      await page.keyboard.press('ArrowRight')
    }
    await expect(dialog).toHaveAccessibleName(names[0])
    await page.keyboard.press('Escape')
  }
  await page.locator('.showcase .browse-styles').press('Enter')
  await expect(cards).toHaveCount(templates.length)
})

test('the job comparison, review, resume copies and paired documents are visible in both languages', async ({
  page,
}) => {
  await page.goto('/#why')
  const tour = page.locator('#why')
  const dialog = page.getByRole('dialog')
  const start = dialog.getByRole('link')
  const pair = page.locator('.read-pair')
  for (const lang of ['en', 'id']) {
    await page.locator('#language').selectOption(lang)
    const letters = lang === 'id' ? 'Buka surat lamaran' : 'Open cover letters'
    const template = lang === 'id' ? 'Gunakan templat ini' : 'Use this template'
    for (const key of ['copies', 'comparison', 'review']) {
      await page.locator('.tour-index [href="#' + key + '"]').press('Enter')
      await expect(page.locator('#' + key + ' .exhibit')).toBeVisible()
      await expect(tour.locator('.exhibit:visible')).toHaveCount(1)
    }
    await expect(tour.locator('#job-copy h3')).toContainText(lang === 'id' ? 'CV untuk kafe' : 'For the café')
    await expect(tour.locator('.missing')).toHaveText(lang === 'id' ? 'Pemetaan GIS' : 'GIS mapping')
    await expect(tour.locator('.correction')).toContainText(
      lang === 'id' ? 'baris yang berulang' : 'repeated line',
    )
    await pair.press('Enter')
    await expect(dialog).toHaveAccessibleName(lang === 'id' ? 'Surat lamaran' : 'Cover letter')
    await expect(start).toHaveAccessibleName(letters)
    await expect(start).toHaveAttribute('href', '/dashboard/?letters')
    await expect(dialog.locator('img')).toHaveAttribute('src', '/previews/letter.webp')
    await dialog.locator('img').evaluate((i) => (i as HTMLImageElement).decode())
    await dialog.locator('.zoom').press('Enter')
    await expect(dialog.locator('.zoom')).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toHaveAccessibleName(lang === 'id' ? 'CV' : 'Resume')
    await expect(dialog.locator('img')).toHaveAttribute('src', '/previews/rail.webp')
    await expect(dialog.locator('.zoom')).toHaveAttribute('aria-pressed', 'false')
    await expect(start).toHaveAccessibleName(template)
    await expect(start).toHaveAttribute('href', '/editor/?template=rail')
    await page.keyboard.press('ArrowRight')
    await expect(start).toHaveAccessibleName(letters)
    await expect(start).toHaveAttribute('href', '/dashboard/?letters')
    await page.keyboard.press('Escape')
    await expect(pair).toBeFocused()
    await page.locator('[data-layout=rail]').press('Enter')
    await page.locator('.featured').press('Enter')
    await expect(dialog).toHaveAccessibleName('Rail')
    await expect(start).toHaveAccessibleName(template)
    await expect(start).toHaveAttribute('href', '/editor/?template=rail')
    await page.keyboard.press('Escape')
  }
})
test('a full row advances and the closing preview follows the chosen style with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('[data-layout=signal]').click()
  await expect(page.locator('.featured img')).toHaveAttribute('src', '/previews/signal.webp')
  await expect(page.locator('.finish .primary')).toHaveAttribute(
    'href',
    '/editor/?start=blank&template=signal',
  )
  await expect(page.locator('.finish .actions a').last()).toHaveAttribute('href', '/editor/?import=1')
  await expect(page.locator('.fan img').last()).toHaveAttribute('src', '/previews/signal.webp')
  const range = page.locator('.range')
  const next = page.getByRole('button', { name: 'Next templates' })
  for (let i = 0; i < templates.length; i += 4) {
    if (i) await next.click()
    const end = Math.min(i + 4, templates.length)
    await expect(range).toHaveText(`${end - 3}–${end} / ${templates.length}`)
  }
  await expect(next).toBeDisabled()
})
test.describe('reading the examples on a phone', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 320, height: 590 }, hasTouch: true })
  test('each scene stays in bounds and remains still with reduced motion', async ({ page }) => {
    await page.goto('/#why')
    await page.evaluate(() => document.fonts.ready)
    for (const id of ['comparison', 'review', 'copies', 'letters']) {
      if (id !== 'letters') await page.locator('.tour-index [href="#' + id + '"]').tap()
      const scene = page.locator('#' + id + ' :is(.exhibit,.papers)')
      await expect(scene).toBeVisible()
      await scene.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await expect(scene).toBeInViewport({ ratio: 0.98 })
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320)
      if (id !== 'letters')
        expect(
          await scene.evaluate((el) => {
            const bounds = el.getBoundingClientRect()
            // Firefox can round adjacent edges to slightly different fractions of a CSS pixel.
            const tolerance = 0.01
            return [...el.children].every((child) => {
              const rect = child.getBoundingClientRect()
              return (
                rect.left >= bounds.left - tolerance &&
                rect.top >= bounds.top - tolerance &&
                rect.right <= bounds.right + tolerance &&
                rect.bottom <= bounds.bottom + tolerance
              )
            })
          }),
        ).toBe(true)
    }
    await page.locator('.read-pair').tap()
    await expect(page.getByRole('dialog')).toHaveAccessibleName('Cover letter')
    await page.locator('dialog .close').tap()
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})
