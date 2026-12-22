import { templates } from '../src/catalog'
import { expect, test } from '@playwright/test'

// macOS WebKit includes links and buttons when tabbing with Option.
const tabKey = (browserName: string) =>
  browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

test('the skip link and gallery preview work from the keyboard and restore focus', async ({
  page,
  browserName,
}) => {
  await page.goto('/')
  const tab = tabKey(browserName)
  await page.keyboard.press(tab)
  const skip = page.getByRole('link', { name: 'Skip to resume builder' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('#create')).toBeFocused()
  await page.keyboard.press(tab)
  await expect(page.getByRole('link', { name: 'Import PDF or Word', exact: true })).toBeFocused()

  const gallery = page.locator('#gallery')
  const preview = gallery.getByRole('button', { name: /Classic/ })
  await preview.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('Classic')
  await expect(dialog).toHaveAccessibleDescription(/\S+/)
  const heading = dialog.getByRole('heading')
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'none')
  for (const name of ['Previous design', 'Next design', 'Enlarge page', 'Close preview']) {
    await page.keyboard.press(tab)
    const action = dialog.getByRole('button', { name })
    await expect(action).toBeFocused()
    await expect(action).toHaveCSS('outline-style', 'solid')
  }
  await dialog.getByRole('button', { name: 'Next design' }).press('Space')
  await expect(dialog).not.toHaveAccessibleName('Classic')
  await dialog.getByRole('button', { name: 'Previous design' }).press('Enter')
  await expect(dialog).toHaveAccessibleName('Classic')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(preview).toBeFocused()
})

test.describe('Small homepage', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, reducedMotion: 'reduce' })

  test('tabbing through all templates reveals every preview and start link', async ({
    page,
    browserName,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/#templates')
    await page.evaluate(() => document.fonts.ready)
    const controls = page.locator('#gallery :is(button, a)')
    await expect(controls).toHaveCount(templates.length * 2)
    await page.getByRole('button', { name: 'Next templates' }).focus()
    for (const control of await controls.all()) {
      await page.keyboard.press(tabKey(browserName))
      // Firefox includes the scrollable list itself in its tab order.
      if (await page.locator('#gallery:focus').count()) await page.keyboard.press(tabKey(browserName))
      await expect(control).toBeFocused()
      await expect(control).toBeInViewport({ ratio: 0.98 })
    }
    expect(errors).toEqual([])
  })

  test('the menu closes with Escape and carries the selected language into a first application', async ({
    page,
  }) => {
    await page.goto('/')
    const menu = page.getByRole('button', { name: 'Menu' })
    const nav = page.getByRole('navigation')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await menu.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await nav.getByRole('link', { name: 'Templates' }).press('Escape')
    await expect(nav).toBeHidden()
    await expect(menu).toBeFocused()
    await menu.tap()
    await nav.getByRole('combobox', { name: 'Language' }).selectOption('id')
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await page.reload()
    const start = page.locator('#create')
    await expect(start).toHaveAccessibleName('Buat CV saya')
    await expect(start).toBeInViewport({ ratio: 0.99 })
    await start.tap()
    await expect(page.getByRole('dialog')).toHaveAccessibleName('Buat CV baru')
    await expect(page.locator('#dialog-title')).toBeFocused()
    await expect(page.locator('dialog [data-action=close]')).toHaveCSS('outline-style', 'none')
    await page.getByRole('button', { name: 'Pekerjaan pertama' }).tap()
    await expect(
      page.locator('#touch-editor').getByRole('textbox', { name: 'Nama Anda', exact: true }),
    ).toBeFocused()
  })

  test('both languages reflow at zoomed widths and respect reduced motion', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    for (const language of ['en', 'id']) {
      if (language === 'id') {
        await page.getByRole('button', { name: 'Menu' }).tap()
        await page.locator('#language').selectOption(language)
        await page.reload()
        await expect(page.locator('html')).toHaveAttribute('lang', language)
        await page.evaluate(() => document.fonts.ready)
      }
      // CSS viewports equivalent to 200% and 400% zoom on a 1280px window.
      for (const [width, height] of [
        [640, 360],
        [320, 180],
      ]) {
        await page.setViewportSize({ width, height })
        const { clipped, smooth, moving } = await page.evaluate(() => {
          const clipped = [...document.querySelectorAll('html, h1, .actions, #how-it-works, #faq, footer')]
            .filter((node) => node.scrollWidth > node.clientWidth + 1)
            .map((node) => node.id || node.tagName)
          for (const control of document.querySelectorAll('header :is(a,button)')) {
            const { left, right } = control.getBoundingClientRect()
            if (left < 0 || right > innerWidth) clipped.push('header control')
          }
          const smooth = [...document.querySelectorAll('html, #gallery')].some(
            (node) => getComputedStyle(node).scrollBehavior === 'smooth',
          )
          const moving = document
            .getAnimations()
            .some((animation) => Number(animation.effect?.getTiming().duration) > 1)
          return { clipped, smooth, moving }
        })
        expect(clipped).toEqual([])
        expect(smooth).toBe(false)
        expect(moving).toBe(false)
      }
    }
  })
})
