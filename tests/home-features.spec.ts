import { expect, test } from '@playwright/test'

test('keyboard choices update the preview and writing example across languages', async ({ page }) => {
  await page.goto('/#customize')
  const design = page.locator('#customize')
  const preview = design.getByRole('img')
  const words = await preview.textContent()
  await expect(design.getByRole('radiogroup')).toHaveCount(3)
  await expect(design.getByRole('radiogroup', { name: 'Color' }).getByRole('radio')).toHaveCount(12)
  for (const name of ['Lora', 'Rose', 'One column']) {
    const choice = design.getByRole('radio', { name })
    await choice.press('Space')
    await expect(choice).toBeChecked()
  }
  await expect(preview).toHaveAccessibleName(/Lora, Rose, One column/)
  await expect(preview).toHaveCSS('font-family', /Lora/)
  await expect(preview.locator('.custom-person b')).toHaveCSS('color', 'rgb(178, 62, 94)')
  await expect(preview).toHaveAttribute('data-columns', '1')
  expect(await preview.textContent()).toBe(words)

  const writing = page.locator('#writing')
  await writing.getByRole('button', { name: 'Software' }).press('Enter')
  await expect(writing.locator('.rewrite-pair')).toContainText(/weekly reports.*Python/s)
  await page.locator('#language').selectOption('id')
  await expect(preview).toHaveAccessibleName(/Lora, Merah mawar, Satu kolom/)
  await expect(writing.getByRole('button', { name: 'Teknologi', pressed: true })).toBeVisible()
  await expect(writing.locator('.rewrite-pair')).toContainText(/laporan mingguan.*Python/s)
})

test('a visitor can correct, recheck and replay the duplicate example using the keyboard', async ({
  page,
}) => {
  await page.goto('/#review')
  const review = page.locator('#review')
  const lines = review.getByRole('listitem')
  const status = review.locator('.messages > [aria-hidden=false]')
  await expect(lines).toHaveCount(3)
  await review.getByRole('button', { name: 'Remove duplicate' }).press('Enter')
  await expect(lines).toHaveCount(2)
  await expect(status).toContainText('One line removed')
  await expect(review.getByRole('button', { name: 'Check again' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(status).toContainText('No repeated lines found')
  await page.locator('#language').selectOption('id')
  await expect(status).toContainText('Tidak ada baris berulang')
  await review.getByRole('button', { name: 'Ulangi contoh' }).press('Enter')
  await expect(lines).toHaveCount(3)
  await expect(status).toContainText('Periksa baris yang berulang')
})

test.describe('mobile feature tour', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, reducedMotion: 'reduce' })

  test('fit moves the skills between sheets without losing text or requiring motion', async ({ page }) => {
    await page.goto('/#fit')
    const fit = page.locator('#fit')
    const sheets = fit.locator('.fit-pages')
    const original = await sheets.innerText()
    const skillsOn = (sheet: string) =>
      sheets.evaluate((root, selector) => {
        const paper = root.querySelector(selector)!.getBoundingClientRect()
        const skills = root.querySelector('.fit-skills')!.getBoundingClientRect()
        return (
          skills.left >= paper.left &&
          skills.right <= paper.right &&
          skills.top >= paper.top &&
          skills.bottom <= paper.bottom
        )
      }, sheet)
    expect(await skillsOn('.fit-second')).toBe(true)
    await fit.getByRole('button', { name: 'Fit to one page' }).tap()
    await expect(fit.getByRole('status')).toHaveText('1 page')
    expect(await skillsOn('.fit-first')).toBe(true)
    await expect(fit.locator('.fit-second')).toHaveCSS('opacity', '0')
    expect(await sheets.innerText()).toBe(original)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    await page.getByRole('button', { name: 'Menu' }).tap()
    await page.locator('#language').selectOption('id')
    await page.keyboard.press('Escape')
    await expect(fit.getByRole('status')).toHaveText('1 halaman')
    await fit.getByRole('button', { name: 'Kembalikan tata letak' }).tap()
    await expect(fit.getByRole('status')).toHaveText('2 halaman')
    expect(await skillsOn('.fit-second')).toBe(true)
  })

  test('the Indonesian job, saved copies and privacy examples work without saving any practice data', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/#comparison')
    const storage = () => page.context().storageState({ indexedDB: true })
    const before = await storage()
    const jobs = page.locator('#comparison')
    await jobs.getByRole('button', { name: 'City Print Studio' }).tap()
    await expect(jobs.locator('.posting')).toContainText('Asisten Studio')
    await expect(jobs.locator('.matches')).toContainText('InDesign')
    await expect(jobs.locator('.missing')).toHaveText('Sablon')
    await jobs.getByRole('button', { name: 'North Bay Transit' }).tap()
    await expect(jobs.locator('.missing')).toHaveText('Pemetaan GIS')

    const copies = page.locator('#copies')
    const active = copies.locator('[data-library-panel][aria-hidden=false]')
    await expect(active).toContainText('City Print Studio')
    await copies.getByRole('button', { name: 'Pencapaian' }).tap()
    await copies.getByRole('button', { name: 'Tambahkan ke contoh' }).tap()
    await expect(active.locator('p').last()).toHaveText(await active.locator('p').first().innerText())
    await copies.getByRole('button', { name: 'Urungkan' }).tap()
    await expect(active.locator('p').last()).toContainText('Tambahkan')
    await copies.getByRole('button', { name: 'Riwayat versi' }).tap()
    await expect(active).toContainText(/Kemarin.*Hari ini/s)
    const privacy = page.locator('#privacy')
    await privacy.locator('summary').tap()
    await expect(privacy.getByRole('link')).toHaveAttribute('href', '/editor/?restore=1')
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    expect(await storage()).toEqual(before)
  })
})

test('the feature index reaches each example and every chapter has a heading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#why')
  const titles = page.locator('main h1,main h2')
  await expect(titles).toHaveCount(14) // The FAQ and its final call to action have separate titles.
  const index = page.locator('.tour-index a')
  await expect(index).toHaveCount(8)
  for (const link of await index.all()) {
    const destination = await link.getAttribute('href')
    await link.press('Enter')
    const heading = page.locator(destination + ' h2')
    await expect(heading).toBeInViewport()
    const bounds = await heading.boundingBox()
    expect(bounds!.y).toBeGreaterThanOrEqual((await page.locator('header').boundingBox())!.height)
  }
})

test('waves respond to scrolling and stop when reduced motion is enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const wave = page.locator('.tide path').first()
  const drift = () => wave.evaluate((node) => getComputedStyle(node).transform)
  await expect.poll(drift).not.toBe('none')
  const first = await drift()
  await page.evaluate(() => window.scrollBy({ top: 300, behavior: 'instant' }))
  await expect.poll(drift).not.toBe(first)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(drift).toBe('none')
  await expect
    .poll(() =>
      page.locator('.tide').evaluate((svg) => (svg as SVGSVGElement).style.getPropertyValue('--drift')),
    )
    .toBe('')
  await page.locator('#fit').evaluate((section) => section.scrollIntoView())
  await expect(page.locator('.finish-draft use').first()).toHaveCSS('transform', 'none')
})

test('hero rotation can be paused, resumed or replaced by a stable manual choice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await page.goto('/')
  const sheet = page.locator('.featured')
  const toggle = page.locator('.rotation')
  await expect(toggle).toHaveAccessibleName('Pause examples')
  await expect(sheet).toBeInViewport()
  await page.clock.fastForward(6200)
  await expect(sheet).toHaveAttribute('data-paper', 'signal')
  await toggle.press('Enter')
  await expect(toggle).toHaveAccessibleName('Play examples')
  await page.clock.fastForward(13000)
  await expect(sheet).toHaveAttribute('data-paper', 'signal')
  await toggle.press('Space')
  await page.clock.fastForward(6200)
  await expect(sheet).toHaveAttribute('data-paper', 'classic')
  await page.locator('[data-layout=rail]').press('Enter')
  await page.clock.fastForward(13000)
  await expect(sheet).toHaveAttribute('data-paper', 'rail')
  await expect(toggle).toHaveAccessibleName('Play examples')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(toggle).toBeHidden()
  await expect(page.locator('#create')).toHaveAttribute('href', '/editor/?start=blank&template=rail')
})
