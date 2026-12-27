// Exercise the built artifact at its intended HTTPS origin. Browser requests
// are fulfilled from local files only, including on a simulated foreign host.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium, expect } from '@playwright/test'

const local = process.argv.includes('--local')
const dir = resolve(local ? 'tmp/pages-local' : 'tmp/pages')
const site = 'https://resumesuper.github.io'
const api = 'https://resumesuper-api.resumesuper.workers.dev'
const repo = 'https://github.com/resumesuper/resume-super'
for (const item of readdirSync(dir, { recursive: true, withFileTypes: true })) {
  assert.ok(!item.name.startsWith('.') && !item.isSymbolicLink(), 'Unexpected hidden file or link')
  if (!item.isDirectory())
    assert.match(item.name, /\.(?:html|css|js|mjs|woff2?|svg|webp|png|jpg|txt|json|wasm)$/)
}
assert.deepEqual(readFileSync(dir + '/LICENSE.txt'), readFileSync('LICENSE'))
assert.deepEqual(
  readFileSync(dir + '/third-party-notices.txt'),
  readFileSync('public/third-party-notices.txt'),
)
const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
})
async function check(origin, phone) {
  const active = origin === site && !local
  const page = await browser.newPage({
    offline: true,
    serviceWorkers: 'block',
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 960 },
    hasTouch: phone,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(7500)
  const errors = [],
    scripts = new Set()
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('console', (m) => {
    if (/content security policy/i.test(m.text())) errors.push(m.text().slice(0, 100))
  })
  await page.route('**/*', (route) => {
    const req = route.request(),
      u = new URL(req.url())
    const file = resolve(
      dir,
      '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : ''),
    )
    if (
      u.origin !== origin ||
      req.method() !== 'GET' ||
      !file.startsWith(dir + sep) ||
      /fictional|writer@|olivia/i.test(req.url())
    ) {
      errors.push('unexpected ' + req.method() + ' to ' + u.origin)
      return route.abort()
    }
    if (req.resourceType() === 'script') scripts.add(file)
    return route.fulfill({ path: file })
  })
  async function open(path, selector) {
    scripts.clear()
    await page.goto(origin + path)
    await page.locator(selector).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    assert.equal(policy.includes(api), !local)
    assert.ok(policy.includes("object-src 'none'") && !policy.includes('unsafe-eval'))
    const inline = await page.locator('script:not([src])').allTextContents()
    const size =
      [...scripts].reduce((sum, file) => sum + gzipSync(readFileSync(file)).byteLength, 0) +
      inline.reduce((sum, code) => sum + gzipSync(code).byteLength, 0)
    console.log(path, size, 'gzip bytes')
    assert.ok(size > 0 && size <= 50000)
  }
  await open('/', '#ai [data-terms]')
  if (phone) {
    await page.getByRole('button', { name: 'Menu' }).tap()
    await page.locator('#language').selectOption('id')
    await page.keyboard.press('Escape')
  }
  const project = page.locator('footer #project')
  await expect(
    project.getByRole('link', { name: phone ? 'Lihat di GitHub' : 'View on GitHub' }),
  ).toHaveAttribute('href', repo)
  assert.deepEqual(
    await project.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
    [repo, repo + '/issues', repo + '/blob/main/CONTRIBUTING.md', '/LICENSE.txt', '/privacy/'],
  )
  await expect(page.locator('#ai-guide [href*="account=1"]')).toHaveCount(active ? 1 : 0)
  await expect(page.locator('[data-terms]')).toContainText(
    active ? '3 ' : phone ? 'AI tidak tersedia' : 'AI unavailable',
  )
  const privacy = page.locator('#project a[href="/privacy/"]')
  await expect(privacy).toHaveText(phone ? 'Privasi' : 'Privacy')
  await page.goto(new URL(await privacy.getAttribute('href'), page.url()).href)
  await expect(page).toHaveURL(origin + '/privacy/')
  await expect(page.locator('script, iframe, form')).toHaveCount(0)
  await expect(page.locator('article[lang="en"]')).toContainText('Google')
  await expect(page.locator('article[lang="id"]')).toContainText('Cloudflare')
  await expect(page.locator('header a[href="/"]')).toBeVisible()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await open('/dashboard/', '.desk-new')
  await expect(page.locator('#ai-access')).toBeVisible({ visible: active })
  await open('/editor/?example=1', '.fullName')
  await expect(page.locator('html')).toHaveAttribute('lang', phone ? 'id' : 'en')
  await expect(page.locator('iframe')).toHaveCount(0)
  if (origin === site) {
    const file = page.waitForEvent('download')
    await page.locator('#download').click()
    const pdf = await file
    assert.equal(await pdf.failure(), null)
    assert.equal(
      readFileSync(await pdf.path())
        .subarray(0, 5)
        .toString(),
      '%PDF-',
    )
    if (!phone) {
      const parent = 'https://embed.example.org/'
      await page.route(parent, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<iframe src="${site}/editor/?example=1"></iframe>`,
        }),
      )
      await page.goto(parent)
      const embedded = page.frameLocator('iframe').locator('html')
      await expect(embedded).toHaveCount(1)
      await expect(embedded).toHaveCSS('display', 'none')
    }
  }
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await check(site, false)
  await check(site, true)
  await check('https://resumesuper.github.io.example.org', false)
  console.log(local ? 'Emergency build passed' : 'Pages build passed')
} finally {
  await browser.close()
}
