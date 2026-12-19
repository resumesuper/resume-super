// Local lab sample. Run after building, with the Playwright port free.
// Results measure a throttled desktop browser, not a physical phone.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const viewport = { width: 390, height: 844 }
const network = { offline: false, latency: 100, downloadThroughput: 500000, uploadThroughput: 125000 }
const rate = 4
const times = {
  homepage: [],
  dashboard: [],
  exampleEditor: [],
  firstField: [],
  firstPdf: [],
  repeatPdf: [],
  edit: [],
}

async function run(browser, edits, route = 'editor') {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true })
  try {
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', network)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    if (route === 'dashboard') {
      await page.goto('http://127.0.0.1:4180/dashboard/', { waitUntil: 'commit' })
      await page.locator('.desk-new').waitFor()
      times.dashboard.push(
        await page.evaluate(async () => {
          await Promise.all([document.fonts.ready, document.querySelector('.desk-art').decode()])
          await new Promise(requestAnimationFrame)
          return Math.round(performance.now())
        }),
      )
      await page.locator('.desk-new').tap()
      const start = await page.evaluate(() => performance.now())
      await page.locator('[data-action=start-work]').tap()
      await page.locator('#touch-editor input').waitFor()
      times.firstField.push(Math.round((await page.evaluate(() => performance.now())) - start))
      return
    }
    if (route === 'home') {
      await page.goto('http://127.0.0.1:4180/', { waitUntil: 'commit' })
      times.homepage.push(
        await page.evaluate(async () => {
          const frame = () => new Promise(requestAnimationFrame)
          while (!document.querySelector('[data-demo-toggle]')) {
            if (performance.now() > 15000) throw Error('Home was not ready within 15 seconds')
            await frame()
          }
          await Promise.all([document.fonts.ready, document.querySelector('.featured img').decode()])
          await frame()
          return Math.round(performance.now())
        }),
      )
      return
    }
    await page.goto('http://127.0.0.1:4180/editor/?example=1', { waitUntil: 'commit' })
    // Start time is navigationStart. Include opening storage and laying out the example.
    times.exampleEditor.push(
      await page.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame)
        while (!document.querySelector('#example:not([hidden])') || !document.querySelector('.fullName')) {
          if (performance.now() > 15000) throw Error('Editor was not ready within 15 seconds')
          await frame()
        }
        await document.fonts.ready
        await frame()
        return Math.round(performance.now())
      }),
    )
    await page.locator('#example').tap()
    await page.locator('[data-action=start-skip]').tap()
    await page.locator('#touch-editor input').fill('Sam Rivera')
    await page.locator('#touch-editor button[type=submit]').tap()
    // Exercise on-page input and repagination directly for comparison with
    // the desktop suite. This does not simulate a software keyboard.
    const text = Array.from({ length: 96 }, (_, i) => 'Recent project ' + i).join('\n')
    const summary = page.locator('.body').first()
    await summary.fill(text)
    await page.locator('.sheet').nth(2).waitFor()
    if (edits) {
      times.edit = await page.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame)
        const field = document.querySelector('.body')
        field.focus()
        const samples = []
        for (let i = 0; i < 100; i++) {
          await frame()
          const start = performance.now()
          if (!document.execCommand('insertText', false, 'a')) throw Error('Insertion failed')
          await frame()
          samples.push(performance.now() - start)
        }
        return samples
      })
      // Use the same input text for every PDF.
      await summary.fill(text)
    }
    await page.locator('#preview').tap()
    assert.equal(await page.locator('.sheet').count(), 3)
    assert.equal(
      await page.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('/assets/pdf-')),
      ),
      false,
    )
    for (const sample of [times.firstPdf, times.repeatPdf]) {
      const file = page.waitForEvent('download', { timeout: 30000 })
      const start = performance.now()
      await page.locator('#download').evaluate((button) => button.click())
      assert.ok(await (await file).path())
      sample.push(Math.round(performance.now() - start))
    }
  } finally {
    await context.close()
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 4180, strictPort: true } })
try {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (existsSync(chromium.executablePath()) ? undefined : 'chrome'),
  })
  try {
    console.log({ browser: browser.version(), viewport, network, cpuSlowdown: rate })
    // Measure each entry in a separate cold context.
    for (let i = 0; i < 5; i++) await run(browser, false, 'home')
    for (let i = 0; i < 5; i++) await run(browser, false, 'dashboard')
    for (let i = 0; i < 5; i++) await run(browser, i === 0)
    for (const [metric, values] of Object.entries(times)) {
      const sorted = [...values].sort((a, b) => a - b)
      const percentile = (p) => Number(sorted[Math.ceil(p * sorted.length) - 1].toFixed(1))
      console.log(metric, {
        count: values.length,
        medianMs: percentile(0.5),
        p95Ms: percentile(0.95),
        ...(values.length === 5 ? { samplesMs: values } : {}),
      })
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
