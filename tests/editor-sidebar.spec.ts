import { expect, test } from '@playwright/test'

test('repeated headings get distinct localized sidebar controls while the page keeps the original names', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  const nav = page.locator('#controls')
  const button = (name: string) => nav.getByRole('button', { name, exact: true })
  await nav.locator('.add-section').click()
  await page.locator('[data-action=insert][data-kind=skills]').click()
  const skills = page.locator('#resume [data-kind=skills]')
  const headings = skills.locator('.section-name')
  await expect(headings).toHaveText(['Keahlian', 'Keahlian'])
  await expect(button('Keahlian 2')).toHaveAttribute('aria-current', 'location')
  await expect(button('Pindahkan atau kelola Keahlian 1')).toHaveCount(1)
  await expect(button('Sembunyikan Keahlian 2')).toHaveCount(1)
  await button('Keahlian 1').press('Enter')
  await expect(skills.first().locator('.body')).toBeFocused()
  await button('Keahlian 2').press('Enter')
  await expect(skills.last().locator('.body')).toBeFocused()
  await headings.last().fill('Bahasa pemrograman')
  await expect(button('Keahlian')).toHaveCount(1)
  await expect(nav.locator('.jump small')).toHaveCount(0)
  await expect(headings).toHaveText(['Keahlian', 'Bahasa pemrograman'])
})

test('tips follow navigation in both documents and hovering or focusing a row reveals its handle', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1152, height: 650 })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  const hint = page.locator('#controls > #hint:last-child')
  await expect(hint).toBeInViewport({ ratio: 0.99 })
  const row = page.locator('.nav-row').nth(1)
  const grip = row.locator('[data-handle] svg')
  await page.locator('.fullName').hover()
  await expect(grip).toHaveCSS('opacity', '0')
  await row.locator('.jump').hover()
  await expect(grip).toHaveCSS('opacity', '1')
  await page.locator('.fullName').hover()
  await row.locator('[data-handle]').focus()
  await expect(grip).toHaveCSS('opacity', '1')
  await page.locator('.add-letter').press('Enter')
  await expect(page.locator('.letter-body')).toBeVisible()
  await expect(hint).toBeInViewport({ ratio: 0.99 })
  await hint.locator('[data-action=dismiss]').press('Enter')
  await expect(hint).toHaveCount(0)
})

test.describe('Touch drawer', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 650 } })
  test('a section can be managed directly without hovering', async ({ page }) => {
    await page.goto('/editor/?example=1')
    await page.locator('[data-action=open-panel]').tap()
    const handle = page.locator('.nav-row [data-handle]').first()
    await expect(handle.locator('svg')).toHaveCSS('opacity', '1')
    await handle.tap()
    await expect(page.locator('dialog[open] [data-action=visibility]')).toBeVisible()
  })
})
