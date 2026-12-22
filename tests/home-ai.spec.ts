import { expect, test, type Page } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

async function checkAILinks(page: Page, language: 'en' | 'id') {
  const see = language === 'id' ? 'Lihat cara kerjanya' : 'See how it works'
  const tailor = language === 'id' ? 'Sesuaikan CV saya' : 'Tailor my resume'
  const brand = 'ResumeSuper AI'
  await expect(page.locator('.ai-nav, #feature-links a[href="#ai"], .tour-index a[href="#ai"]')).toHaveText([
    brand,
    brand,
    brand,
  ])
  const example = page.locator('.tailor-links a[href="#ai"]')
  await expect(example).toHaveText(see)
  await expect(example).toHaveAccessibleName(see + ' · ' + brand)
  await expect(page.locator('a[href="/dashboard/?tailor=1"]')).toHaveText([tailor, tailor, tailor])
  await expect(page.locator('#ai .ai-kicker')).toHaveText(brand)
}

test('the AI name and My documents fit at narrow and wide navigation breakpoints', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 651, 1031, 1051, 1101, 1151, 1241, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const clipped = await page
      .locator('header.shell, .tour-index a[href="#ai"], .tailor-links a')
      .evaluateAll((nodes) =>
        nodes.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.tagName),
      )
    expect(clipped, 'Width ' + width).toEqual([])
    await expect(page.locator('header .right a')).toBeInViewport({ ratio: 0.99 })
  }
})

test('discover all six tools and tailor a fictional bullet without using a request or a saved draft', async ({
  page,
}) => {
  const external: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (
      url.protocol.startsWith('http') &&
      (url.origin !== 'http://127.0.0.1:4180' || request.method() === 'POST')
    )
      external.push(url.pathname)
  })
  await page.goto('/')
  const invitation = page.locator('.tailor-links')
  await expect(page.locator('.pitch .tailor-links')).toHaveCount(0)
  await expect(page.locator('.ai-nav')).toHaveAttribute('href', '#ai')
  await expect(page.locator('.ai-invitation')).toContainText('ResumeSuper AI')
  await checkAILinks(page, 'en')
  await page.locator('#language').selectOption('id')
  await checkAILinks(page, 'id')
  await page.locator('#language').selectOption('en')
  await checkAILinks(page, 'en')
  await invitation.getByRole('link', { name: 'See how it works · ResumeSuper AI' }).press('Enter')
  const example = page.locator('#ai')
  await expect(example.getByRole('heading')).toBeInViewport()
  await expect(example).toContainText('prewritten')
  await expect(example).toContainText('sends nothing to AI and uses no credits')
  await expect(example).toContainText('Your original stays unchanged')
  await expect(example.locator('.ai-guide li')).toHaveCount(6)
  await expect(example.locator('.ai-guide')).toContainText('Resume matching')
  await expect(example).toContainText('3 credits per Google account per UTC day')
  await expect(example).toContainText('Only results that pass our checks use a credit')
  await expect(example).toContainText('a shared daily AI budget')
  await expect(example).toContainText('without signing in')
  await expect(example.getByRole('link', { name: 'Sign in for AI' })).toHaveAttribute(
    'href',
    '/dashboard/?account=1',
  )
  const tailor = example.getByRole('link', { name: 'Tailor my resume' })
  const initial = await page.context().storageState({ indexedDB: true })
  const after = example.getByLabel('After · edit the example')
  await expect(after).toHaveValue(/^Answered customer/)
  const marker = 'Practice-only <img src="/example-marker"> stock count.'
  await after.fill(marker)
  const preview = example.getByRole('button', { name: 'Preview change' })
  await preview.press('Enter')
  await expect(example.locator('#ai-preview li')).toHaveText(marker)
  await expect(example.locator('img, iframe')).toHaveCount(0)
  await example.getByRole('button', { name: 'Undo preview' }).press('Space')
  await expect(after).toHaveValue(marker)
  await example.getByRole('button', { name: 'Inventory clerk' }).press('Space')
  await expect(example.locator('q')).toHaveText('Check stock at the end of the day.')
  await expect(after).toHaveValue(/^Checked stock/)
  await example.getByRole('button', { name: 'Customer support' }).press('Enter')
  await expect(after).toHaveValue(marker)
  await example.getByRole('button', { name: 'Reset example' }).click()
  await expect(after).toHaveValue(/^Answered customer/)
  await example.locator('summary').press('Enter')
  await expect(example.locator('details')).toContainText('explicit consent each time')
  await expect(example.locator('details')).toContainText('only checked job lines and resume examples')
  await expect(example.locator('details')).toContainText('may retry once with the same text')
  await expect(example.locator('details')).toContainText('one credit even if you keep the original')
  await expect(tailor).toHaveAttribute('href', '/dashboard/?tailor=1')
  expect(await page.context().storageState({ indexedDB: true })).toEqual(initial)
  expect(external).toEqual([])
})

test.describe('Indonesian mobile example', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 590 } })
  test('supports touch, clears practice text on departure and exposes both routes', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/')
    await expect(page.locator('#create')).toBeInViewport({ ratio: 0.99 })
    await page.getByRole('button', { name: 'Menu' }).tap()
    await page.getByRole('button', { name: 'Fitur', exact: true }).tap()
    await checkAILinks(page, 'id')
    await page.locator('#feature-links a[href="#ai"]').tap()
    const example = page.locator('#ai')
    await expect(example.getByRole('heading', { name: 'Satu poin CV, dua lowongan' })).toBeInViewport()
    await expect(example).toContainText('Contoh ini sudah disiapkan')
    await expect(example).toContainText('tanpa mengirim data ke AI atau memakai kredit')
    await expect(example).toContainText('CV asli Anda tetap utuh')
    await example.getByRole('button', { name: 'Petugas stok' }).tap()
    await expect(example.locator('q')).toContainText('Periksa stok')
    const field = example.getByRole('textbox')
    await field.fill(' ')
    const preview = example.getByRole('button', { name: 'Lihat perubahan' })
    await expect(preview).toBeDisabled()
    await field.fill('Contoh fiktif ' + 'x'.repeat(100))
    await preview.tap()
    await expect(example.locator('#ai-preview li')).toContainText('Contoh fiktif')
    await example.locator('summary').tap()
    await expect(example).toContainText('3 kredit per akun Google')
    await expect(example).toContainText('kuota AI harian bersama')
    await expect(example).toContainText('mencoba lagi satu kali dengan teks yang sama')
    await expect(example.getByRole('link', { name: 'Masuk untuk AI' })).toHaveAttribute(
      'href',
      '/dashboard/?account=1',
    )
    await expect(example.getByRole('link', { name: 'Sesuaikan CV saya' })).toHaveAttribute(
      'href',
      '/dashboard/?tailor=1',
    )
    expect(await example.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await expect(field).toHaveValue(/^Memeriksa stok/)
    await expect(example).not.toContainText('Contoh fiktif')
    await example.getByRole('link', { name: 'Sesuaikan CV saya' }).tap()
    await expect(page.getByRole('dialog', { name: 'Sesuaikan CV saya' })).toBeVisible()
  })
})
