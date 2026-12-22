import { expect, test, type Page } from '@playwright/test'

async function openWalkthrough(page: Page) {
  await page.clock.install()
  await page.goto('/')
  const demo = page.locator('#how-it-works')
  await expect(demo.locator('.demo-track div')).toBeAttached()
  await page.evaluate(() => document.fonts.ready)
  const show = () => demo.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  const progress = () => demo.locator('.demo-track div').evaluate((el) => (el as HTMLElement).style.transform)
  return {
    demo,
    show,
    progress,
    button: demo.getByRole('button'),
    caption: demo.locator('.demo-transport strong'),
  }
}

test('the four scenes autoplay once on arrival, pause, resume and replay without changing the page or downloading', async ({
  page,
}) => {
  const downloads: string[] = []
  page.on('download', (file) => downloads.push(file.suggestedFilename()))
  const { demo, show, progress, button, caption } = await openWalkthrough(page)
  const storage = await page.context().storageState({ indexedDB: true })
  await page.clock.fastForward(20000)
  expect(await progress()).toBe('scaleX(0)')
  await show()
  await expect.poll(progress).not.toBe('scaleX(0)')
  await expect(button).toHaveAccessibleName('Pause walkthrough')
  await expect(caption).toHaveText('Choose a template')
  const layout = () =>
    demo.evaluate((section) =>
      [
        section,
        section.querySelector('.demo-transport')!,
        section.querySelector('a')!,
        document.getElementById('ai')!,
      ].map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        return [x, y, width, height]
      }),
    )
  const initial = await layout()
  await page.clock.fastForward(5500)
  await expect(caption).toHaveText('Write directly on the page')
  await button.press('Space')
  await expect(button).toHaveAccessibleName('Play walkthrough')
  const paused = await progress()
  const text = await demo.locator('[data-bullet]').textContent()
  await page.clock.fastForward(18000)
  expect(await progress()).toBe(paused)
  expect(await demo.locator('[data-bullet]').textContent()).toBe(text)
  expect(await layout()).toEqual(initial)
  await button.press('Enter')
  await page.clock.fastForward(4900)
  await expect(caption).toHaveText('Check the layout in Preview')
  await expect(demo.locator('[data-bullet]')).toContainText('Checked in 120 students')
  await expect(demo.locator('[data-field]')).toHaveCSS('opacity', '0')
  await page.clock.fastForward(2600)
  await expect(caption).toHaveText('Select Download PDF')
  await page.clock.fastForward(3900)
  await expect(caption).toHaveText('Jamie’s PDF is ready')
  await expect(demo.locator('[data-saved]')).toHaveCSS('opacity', '1')
  await expect(button).toHaveAccessibleName('Replay walkthrough')
  await page.clock.fastForward(20000)
  expect(await progress()).toBe('scaleX(1)')
  expect(await layout()).toEqual(initial)
  expect(await page.context().storageState({ indexedDB: true })).toEqual(storage)
  expect(downloads).toEqual([])
  await button.press('Space')
  await expect(caption).toHaveText('Choose a template')
  await expect(button).toHaveAccessibleName('Pause walkthrough')
})

test('scrolling away suspends the walkthrough and a language change keeps its position and manual pause', async ({
  page,
}) => {
  const { show, button, progress, caption } = await openWalkthrough(page)
  await show()
  await expect.poll(progress).not.toBe('scaleX(0)')
  await page.clock.fastForward(4100)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(button).not.toBeInViewport()
  // Allow the browser to report the intersection before advancing the clock.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  const left = await progress()
  await page.clock.fastForward(20000)
  expect(await progress()).toBe(left)
  await show()
  await expect.poll(progress).not.toBe(left)
  await button.click()
  const paused = await progress()
  await page.locator('#language').selectOption('id')
  await show()
  await page.clock.fastForward(20000)
  expect(await progress()).toBe(paused)
  await expect(button).toHaveAccessibleName('Putar panduan')
  await expect(caption).toHaveText('Tulis langsung di halaman CV')
})

test.describe('reduced motion on an Indonesian phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, reducedMotion: 'reduce' })
  test('starts still, permits deliberate playback without cursor motion, and honors preference changes', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    const { demo, show, button, progress, caption } = await openWalkthrough(page)
    await show()
    await page.clock.fastForward(18000)
    await expect(button).toHaveAccessibleName('Putar panduan')
    expect(await progress()).toBe('scaleX(0)')
    await expect(caption).toHaveText('Pilih templat')
    await expect(demo.getByRole('link')).toBeInViewport({ ratio: 0.99 })
    const start = await demo.getByRole('link').boundingBox()
    await button.tap()
    await expect(button).toHaveAccessibleName('Jeda panduan')
    await page.clock.fastForward(4100)
    await expect(demo.locator('[data-pointer]')).toHaveCSS('opacity', '0')
    await expect(demo.locator('[data-bullet]')).toContainText('Mendata 120 mahasiswa')
    await expect(caption).toHaveText('Tulis langsung di halaman CV')
    expect(await demo.getByRole('link').boundingBox()).toEqual(start)
    await page.clock.fastForward(13000)
    await expect(button).toHaveAccessibleName('Putar ulang panduan')
    await expect(caption).toHaveText('PDF Jamie sudah siap')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await button.tap()
    await page.clock.fastForward(1450)
    await expect(demo.locator('[data-pointer]')).toHaveCSS('opacity', '1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(button).toHaveAccessibleName('Putar panduan')
    await expect(demo.locator('[data-pointer]')).toHaveCSS('opacity', '0')
    const stopped = await progress()
    await page.clock.fastForward(18000)
    expect(await progress()).toBe(stopped)
    await expect(caption).toHaveText('Pilih templat')
  })
})
