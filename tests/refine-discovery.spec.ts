import { expect, test } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('the keyboard can bypass every design in either gallery view', async ({ page, browserName }) => {
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.goto('/#templates')
  const skip = page.getByRole('link', { name: 'Skip template gallery' })
  const profession = page.getByRole('link', { name: 'Find a template by profession' })
  for (const grid of [false, true]) {
    if (grid) await page.locator('.grid-toggle').press('Enter')
    await page.locator('.gallery-layout').focus()
    await page.keyboard.press(tab)
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await expect(profession).toBeFocused()
    await expect(profession).toBeInViewport()
    await expect(page.locator('#gallery li')).toHaveCount(82)
  }
})

test('on a narrow phone the first design is visible and a specialized collection remains available', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/')
  await expect(page.locator('#create')).toBeInViewport({ ratio: 0.98 })
  await expect(page.locator('.privacy')).toBeInViewport({ ratio: 0.98 })
  await page.locator('.browse-styles').press('Enter')
  await expect(page.locator('#gallery img').first()).toBeInViewport()
  const more = page.getByRole('button', { name: 'Bidang', exact: true })
  await more.press('Enter')
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await page.locator('[data-filter=academic]').press('Enter')
  await expect(more).toBeFocused()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#gallery li')).toHaveCount(7)
  await expect(page.locator('#templates h2')).toContainText('Akademik')
  await page.locator('[data-filter=all]').press('Enter')
  await expect(page.locator('#gallery li')).toHaveCount(82)
})

test('Back in a corrected experience asks before losing edits and leaves the guide guarded', async ({
  page,
}) => {
  await page.goto('/dashboard/?guide=1')
  const panel = page.locator('.interview')
  const next = () => panel.locator('button[type=submit]').press('Enter')
  const back = panel.getByRole('button', { name: 'Back', exact: true })
  const tasks = panel.locator('[name=tasks]')
  const progress = panel.locator('#interview-progress')
  await next()
  await panel.locator('[data-path=project]').press('Enter')
  await expect(progress).toContainText('Experience · Task')
  await tasks.fill('I organized a book drive.')
  await next()
  await expect(progress).toContainText('Experience · Context')
  await next()
  await next()
  await next()
  await panel.locator('[name=title]').fill('School library')
  await next()
  const story = panel.locator('.interview-row .interview-line')
  await story.press('Enter')
  await tasks.fill('I organized two book drives.')
  await back.press('Enter')
  const confirm = page.getByRole('alertdialog')
  await expect(confirm.getByRole('button', { name: 'Keep writing' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(back).toBeFocused()
  await expect(tasks).toHaveValue('I organized two book drives.')
  await back.press('Enter')
  await confirm.getByRole('button', { name: 'Discard changes' }).press('Enter')
  await expect(story).toContainText('I organized a book drive.')
  await story.press('Enter')
  await back.press('Enter')
  await expect(story).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(confirm.getByRole('button', { name: 'Discard answers' })).toBeVisible()
})

test('a short guide keeps the active answer visible and protects unfinished work', async ({ page }) => {
  await page.goto('/dashboard/?guide=1')
  const panel = page.locator('.interview')
  await panel.locator('[name=role]').press('Enter')
  await panel.locator('[data-path=family]').press('Enter')
  const tasks = panel.locator('[name=tasks]')
  await tasks.fill('I packed orders for pickup.')
  for (const [width, height] of [
    [640, 360],
    [320, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(tasks).toBeFocused()
    await expect(tasks).toBeInViewport({ ratio: 0.98 })
  }
  await panel.getByRole('button', { name: 'Back', exact: true }).press('Enter')
  await panel.locator('[data-path=study]').press('Enter')
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toHaveAccessibleName('Discard this unfinished experience?')
  await confirm.getByRole('button', { name: 'Keep writing' }).press('Enter')
  await panel.locator('[data-path=family]').press('Enter')
  await expect(tasks).toHaveValue('I packed orders for pickup.')
})
