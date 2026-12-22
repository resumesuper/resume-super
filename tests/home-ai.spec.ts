import { expect, test, type Page } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

async function checkAILinks(page: Page, language: 'en' | 'id') {
  const see = language === 'id' ? 'Lihat cara kerjanya' : 'See how it works'
  const tailor = language === 'id' ? 'Sesuaikan CV saya' : 'Tailor my resume'
  const brand = 'ResumeSuper AI'
  await expect(page.locator('header .ai-nav')).toHaveText(brand)
  await expect(page.locator('header .ai-nav')).toHaveAttribute('href', '#ai')
  await expect(page.locator('header [aria-controls=resource-links]')).toHaveText(
    language === 'id' ? 'Sumber daya' : 'Resources',
  )
  await expect(page.locator('#feature-links, .tour-index a[href="#ai"], .ai-invitation')).toHaveCount(0)
  await expect(page.locator('#how-it-works + #ai')).toBeVisible()
  await expect(page.locator('#ai .ai-kicker')).toHaveText(brand)
  const example = page.locator('.tailor-links [data-how]')
  await expect(example).toHaveText(see)
  await expect(example).toHaveAccessibleName(see + ' · ' + brand)
  await expect(example).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#ai .ui-primary')).toHaveCount(1)
  await expect(page.locator('#ai .tailor-links .ui-primary')).toHaveAttribute('href', '/dashboard/?tailor=1')
  await expect(page.locator('a[href="/dashboard/?tailor=1"]')).toHaveText([tailor, tailor])
}

test('the AI name, comparison and My documents fit across navigation breakpoints', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const lang of ['en', 'id']) {
    await page.locator('#language').selectOption(lang)
    for (const width of [320, 390, 651, 900, 911, 985, 986, 1031, 1101, 1241, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const clipped = await page
        .locator('header.shell, #ai, .ai-sample, .ai-role button, .tailor-links > *')
        .evaluateAll((nodes) =>
          nodes.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.tagName),
        )
      expect(clipped, lang + ' width ' + width).toEqual([])
      await expect(page.locator('header .right a')).toBeInViewport({ ratio: 0.99 })
      await expect(page.locator('#ai mark')).toBeVisible()
      await expect(page.locator('#ai-example')).toBeHidden()
      await expect(page.locator('#ai-preview')).toBeHidden()
    }
  }
})

test('compare prewritten results first, then optionally edit or inspect sharing without using a credit', async ({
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
  await expect(page.locator('.pitch .tailor-links')).toHaveCount(0)
  await checkAILinks(page, 'en')
  await page.locator('#language').selectOption('id')
  await checkAILinks(page, 'id')
  await page.locator('#language').selectOption('en')
  await checkAILinks(page, 'en')
  const example = page.locator('#ai')
  await page.locator('.ai-nav').press('Enter')
  await expect(page).toHaveURL(/#ai$/)
  await expect(example.getByRole('heading', { name: 'Make your experience stand out' })).toBeInViewport()
  await expect(example.getByText('Before', { exact: true })).toBeVisible()
  await expect(example.getByText('After', { exact: true })).toBeVisible()
  await expect(example.locator('mark')).toHaveText('Handled customer order inquiries via WhatsApp')
  await expect(example.locator('.ai-disclosure')).toHaveText(
    'Prewritten example. Nothing goes to AI and no credits are used.',
  )
  await expect(example).toContainText('Your original stays unchanged')
  await expect(example.locator('.ai-launch')).toContainText('for free without signing in')
  await expect(example.locator('[data-terms]')).toContainText(
    '3 free AI credits a day · Google sign-in and privacy',
  )
  await expect(example.locator('.ai-guide')).toBeHidden()
  await expect(example.locator('#ai-example')).toBeHidden()
  const tailor = example.getByRole('link', { name: 'Tailor my resume' })
  const initial = await page.context().storageState({ indexedDB: true })
  const support = example.getByRole('button', { name: 'Customer support' })
  const inventory = example.getByRole('button', { name: 'Inventory clerk' })
  await inventory.press('Space')
  await expect(inventory).toHaveAttribute('aria-pressed', 'true')
  await expect(example.locator('mark')).toHaveText('Counted inventory at closing')
  await expect(example.locator('q')).toHaveText('Count stock at the end of the day.')
  await expect(example.locator('#ai-example')).toBeHidden()
  await support.press('Enter')
  const practice = example.locator('[data-how]')
  await practice.press('Enter')
  const after = example.getByLabel('After · edit the example')
  await expect(after).toBeFocused()
  await expect(after).toHaveValue(/^Handled customer/)
  const marker = 'Practice-only <img src="/example-marker"> stock count.'
  await after.fill(marker)
  const preview = example.getByRole('button', { name: 'Preview change' })
  await preview.press('Enter')
  await expect(example.locator('#ai-preview li')).toHaveText(marker)
  await expect(example.locator('img, iframe')).toHaveCount(0)
  await example.getByRole('button', { name: 'Undo preview' }).press('Space')
  await expect(after).toHaveValue(marker)
  await inventory.press('Space')
  await expect(after).toHaveValue(/^Counted inventory/)
  await support.press('Enter')
  await expect(after).toHaveValue(marker)
  await after.press('Escape')
  await expect(practice).toBeFocused()
  await expect(after).toBeHidden()
  await expect(example.locator('mark')).toHaveText('Handled customer order inquiries via WhatsApp')
  await practice.press('Enter')
  await expect(after).toHaveValue(marker)
  await example.getByRole('button', { name: 'Reset example' }).click()
  await expect(after).toHaveValue(/^Handled customer/)
  await practice.click()
  await example.locator('[data-terms]').press('Enter')
  const guide = example.locator('.ai-guide')
  await expect(guide).toBeVisible()
  await expect(guide.locator('li')).toHaveCount(6)
  await expect(guide).toContainText('Resume matching')
  await expect(guide).toContainText('3 credits per Google account per UTC day')
  await expect(guide).toContainText('Only results that pass our checks use a credit')
  await expect(guide).toContainText('a shared daily AI budget')
  await expect(guide).toContainText('Cloudflare Workers AI')
  await expect(guide).toContainText('explicit consent each time')
  await expect(guide).toContainText('only checked job lines and resume examples')
  await expect(guide).toContainText('may retry once with the same text')
  await expect(guide).toContainText('one credit even if you keep the original')
  await expect(guide.getByRole('link', { name: 'Sign in for AI' })).toHaveAttribute(
    'href',
    '/dashboard/?account=1',
  )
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
    await checkAILinks(page, 'id')
    await page.locator('.ai-nav').tap()
    const example = page.locator('#ai')
    await expect(example.getByRole('heading', { name: 'Tonjolkan pengalaman Anda' })).toBeInViewport()
    await expect(example.getByRole('link', { name: 'Sesuaikan CV saya' })).toBeInViewport({ ratio: 0.99 })
    await expect(example).toContainText('Tanpa mengirim data ke AI atau memakai kredit')
    await expect(example).toContainText('CV asli Anda tetap utuh')
    await expect(example.locator('[data-terms]')).toContainText(
      '3 kredit AI gratis per hari · Akun Google dan privasi',
    )
    await expect(example.locator('.ai-guide')).toBeHidden()
    await example.getByRole('button', { name: 'Petugas stok' }).tap()
    await expect(example.locator('q')).toContainText('Hitung stok')
    await expect(example.locator('mark')).toContainText('Menghitung stok')
    await expect(example.locator('#ai-example')).toBeHidden()
    await example.getByRole('button', { name: 'Lihat cara kerjanya · ResumeSuper AI' }).tap()
    const field = example.getByRole('textbox')
    await field.fill(' ')
    const preview = example.getByRole('button', { name: 'Lihat perubahan' })
    await expect(preview).toBeDisabled()
    await field.fill('Contoh fiktif ' + 'x'.repeat(100))
    await preview.tap()
    await expect(example.locator('#ai-preview li')).toContainText('Contoh fiktif')
    await example.locator('[data-terms]').tap()
    await expect(example).toContainText('3 kredit per akun Google')
    await expect(example).toContainText('kuota AI harian bersama')
    await expect(example).toContainText('Hasil yang tidak lolos pemeriksaan tidak mengurangi kredit Anda.')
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
    await expect(field).toHaveValue(/^Menghitung stok/)
    await expect(example).not.toContainText('Contoh fiktif')
    await example.getByRole('link', { name: 'Sesuaikan CV saya' }).tap()
    await expect(page.getByRole('dialog', { name: 'Sesuaikan CV saya' })).toBeVisible()
  })
})
