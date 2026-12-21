import { expect, test } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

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
  await expect(invitation.getByRole('link', { name: 'Tailor to a job' })).toHaveAttribute(
    'href',
    '/dashboard/?tailor=1',
  )
  await invitation.getByRole('link', { name: 'Try the AI demo' }).press('Enter')
  const demo = page.locator('#ai')
  await expect(demo.getByRole('heading')).toBeInViewport()
  await expect(demo.locator('.ai-guide li')).toHaveCount(6)
  await expect(demo.locator('.ai-guide')).toContainText('Resume matching')
  await expect(demo).toContainText('3 credits per Google account per UTC day')
  await expect(demo).toContainText('Only results that pass our checks use a credit')
  await expect(demo).toContainText('a shared daily AI budget')
  await expect(demo).toContainText('without signing in')
  await expect(demo.getByRole('link', { name: 'Sign in for AI' })).toHaveAttribute(
    'href',
    '/dashboard/?account=1',
  )
  const tailor = demo.getByRole('link', { name: 'Tailor a copy to a job' })
  const initial = await page.context().storageState({ indexedDB: true })
  const after = demo.getByLabel('After · edit the example')
  await expect(after).toHaveValue(/^Answered customer/)
  const marker = 'Practice-only <img src="/example-marker"> stock count.'
  await after.fill(marker)
  const preview = demo.getByRole('button', { name: 'Preview change' })
  await preview.press('Enter')
  await expect(demo.locator('#ai-preview li')).toHaveText(marker)
  await expect(demo.locator('img, iframe')).toHaveCount(0)
  await demo.getByRole('button', { name: 'Undo preview' }).press('Space')
  await expect(after).toHaveValue(marker)
  await demo.getByRole('button', { name: 'Inventory clerk' }).press('Space')
  await expect(demo.locator('q')).toHaveText('Check stock at the end of the day.')
  await expect(after).toHaveValue(/^Checked stock/)
  await demo.getByRole('button', { name: 'Customer support' }).press('Enter')
  await expect(after).toHaveValue(marker)
  await demo.getByRole('button', { name: 'Reset example' }).click()
  await expect(after).toHaveValue(/^Answered customer/)
  await demo.locator('summary').press('Enter')
  await expect(demo.locator('details')).toContainText('explicit consent each time')
  await expect(demo.locator('details')).toContainText('only checked job lines and resume examples')
  await expect(demo.locator('details')).toContainText('may retry once with the same text')
  await expect(demo.locator('details')).toContainText('one credit even if you keep the original')
  await expect(tailor).toHaveAttribute('href', '/dashboard/?tailor=1')
  expect(await page.context().storageState({ indexedDB: true })).toEqual(initial)
  expect(external).toEqual([])
})

test.describe('Indonesian mobile demo', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 590 } })
  test('supports touch, clears practice text on departure and exposes both routes', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/')
    await expect(page.locator('#create')).toBeInViewport({ ratio: 0.99 })
    await page.getByRole('button', { name: 'Menu' }).tap()
    await page.getByRole('button', { name: 'Fitur', exact: true }).tap()
    await page.locator('#feature-links a[href="#ai"]').tap()
    const demo = page.locator('#ai')
    await expect(demo.getByRole('heading', { name: 'Satu poin CV, dua lowongan' })).toBeInViewport()
    await demo.getByRole('button', { name: 'Petugas stok' }).tap()
    await expect(demo.locator('q')).toContainText('Periksa stok')
    const field = demo.getByRole('textbox')
    await field.fill(' ')
    const preview = demo.getByRole('button', { name: 'Lihat perubahan' })
    await expect(preview).toBeDisabled()
    await field.fill('Contoh fiktif ' + 'x'.repeat(100))
    await preview.tap()
    await expect(demo.locator('#ai-preview li')).toContainText('Contoh fiktif')
    await demo.locator('summary').tap()
    await expect(demo).toContainText('3 kredit per akun Google')
    await expect(demo).toContainText('kuota AI harian bersama')
    await expect(demo).toContainText('mencoba lagi satu kali dengan teks yang sama')
    await expect(demo.getByRole('link', { name: 'Masuk untuk AI' })).toHaveAttribute(
      'href',
      '/dashboard/?account=1',
    )
    await expect(demo.getByRole('link', { name: 'Sesuaikan salinan CV dengan lowongan' })).toHaveAttribute(
      'href',
      '/dashboard/?tailor=1',
    )
    expect(await demo.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await expect(field).toHaveValue(/^Memeriksa stok/)
    await expect(demo).not.toContainText('Contoh fiktif')
  })
})
