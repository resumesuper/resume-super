import { expect, test } from '@playwright/test'

test('the chosen typeface works when keyboard focus reaches the sample before it scrolls into view', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('.tour-index [href="#customize"]').press('Enter')
  await expect(page.locator('#customize-title')).toBeFocused()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  const font = page.locator('[name=sample-font][value=Lora]')
  await expect(font).not.toBeInViewport()
  await font.evaluate((input: HTMLInputElement) => input.focus({ preventScroll: true }))
  await page.keyboard.press('Space')
  await expect(font).toBeChecked()
  await expect(page.locator('.custom-paper')).toHaveCSS('font-family', /Lora/)
})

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
  await page.locator('.tour-index [href="#writing"]').press('Enter')
  await writing.getByRole('button', { name: 'Software' }).press('Enter')
  await expect(writing.locator('.rewrite-pair')).toContainText(/weekly reports.*Python/s)
  await page.locator('#language').selectOption('id')
  await expect(writing.getByRole('button', { name: 'Teknologi', pressed: true })).toBeVisible()
  await expect(writing.locator('.rewrite-pair')).toContainText(/laporan mingguan.*Python/s)
  await page.locator('.tour-index [href="#customize"]').press('Enter')
  await expect(preview).toHaveAccessibleName(/Lora, Merah mawar, Satu kolom/)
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
    await page.locator('.tour-index [href="#copies"]').tap()
    const original = copies.locator('.copy-doc').first().getByRole('listitem')
    const copy = copies.locator('#job-copy').getByRole('listitem')
    await expect(original).toHaveText(['Tutor', 'Kasir', 'Barista'])
    await expect(copy).toHaveText(['Barista', 'Tutor', 'Kasir'])
    await copies.getByRole('button', { name: 'Di toko' }).tap()
    await expect(copy).toHaveText(['Kasir', 'Tutor', 'Barista'])
    await expect(original).toHaveText(['Tutor', 'Kasir', 'Barista'])
    await copies.getByRole('button', { name: 'Di kafe' }).tap()
    await expect(copy.first()).toHaveText('Barista')
    const privacy = page.locator('#privacy')
    await privacy.locator('summary').tap()
    await expect(privacy.getByRole('link')).toHaveAttribute('href', '/editor/?restore=1')
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    expect(await storage()).toEqual(before)
  })
})

for (const phone of [false, true]) {
  test.describe(phone ? 'topic taps on an Indonesian phone' : 'topic clicks on desktop', () => {
    test.use({
      viewport: phone ? { width: 320, height: 590 } : { width: 1440, height: 900 },
      hasTouch: phone,
      reducedMotion: phone ? 'reduce' : 'no-preference',
    })

    test('opening and switching examples keeps all eight topics in place through Back and Forward', async ({
      page,
    }) => {
      if (phone) await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
      await page.goto(phone ? '/#tools' : '/')
      await page.evaluate(() => document.fonts.ready)
      const tools = page.locator('#tools')
      if (!phone) await tools.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
      const topics = tools.getByRole('link')
      await expect(topics).toHaveCount(8)
      const positions = () =>
        topics.evaluateAll((links) =>
          links.map((link) => {
            const { x, y } = link.getBoundingClientRect()
            return [x, y]
          }),
        )
      const original = await positions()
      const check = async (id: string) => {
        await expect(tools.locator('[aria-current]')).toHaveAttribute('href', '#' + id)
        await expect(page.locator('.examples section:visible')).toHaveAttribute('id', id)
        expect(new URL(page.url()).hash).toBe('#' + id)
        expect(await positions()).toEqual(original)
      }
      for (const id of [
        'fit',
        'industries',
        'writing',
        'customize',
        'benefits',
        'copies',
        'comparison',
        'review',
        'review',
      ]) {
        const link = tools.locator('[href="#' + id + '"]')
        if (phone) await link.tap()
        else await link.click()
        await check(id)
      }
      await page.goBack()
      await check('comparison')
      await page.goForward()
      await check('review')
      await page.reload()
      await expect(page.locator('#review h2')).toBeFocused()
      await expect(page.locator('#review h2')).toBeInViewport()
    })
  })
}

test('the feature index reaches each example and every chapter has a heading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#why')
  const titles = page.locator('main h1,main h2')
  await expect(titles).toHaveCount(18)
  for (const section of await page.locator('main section').all())
    await expect(section.locator('h1, h2')).toHaveCount(1)
  await expect(page.locator('.examples')).toBeHidden()
  const index = page.locator('.tour-index a')
  await expect(index).toHaveCount(8)
  for (const link of await index.all()) {
    const destination = await link.getAttribute('href')
    await link.press('Enter')
    await expect(link).toHaveAttribute('aria-current', 'location')
    await expect(page.locator('.examples section:visible')).toHaveCount(1)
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
  await page.locator('.tour-index [href="#fit"]').press('Enter')
  await expect(page.locator('#fit')).toBeVisible()
  await expect(page.locator('.finish-draft use').first()).toHaveCSS('transform', 'none')
})

test('a topic bookmark leaves focus on a control reached during page load', async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener('load', () => document.querySelector<HTMLButtonElement>('#fit button')!.focus())
  })
  await page.goto('/#fit')
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  await expect(page.locator('#fit button')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#fit [role=status]')).toHaveText('1 page')
})

test('switching tools keeps edits, follows browser history and stops motion on request', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#fit')
  const fit = page.locator('#fit')
  await fit.getByRole('button', { name: 'Fit to one page' }).press('Enter')
  await expect(fit.getByRole('status')).toHaveText('1 page')
  await expect(fit.locator('.fit-skills')).not.toHaveCSS('transition-duration', '0s')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(fit.locator('.fit-skills')).toHaveCSS('transition-duration', '0s')
  await page.locator('.tour-index [href="#review"]').press('Enter')
  await expect(fit).toBeHidden()
  await expect(page.locator('#review')).toBeInViewport()
  await page.goBack()
  await expect(fit.getByRole('status')).toHaveText('1 page')
  await expect(fit).toBeInViewport()
  await page.goForward()
  await expect(page.locator('#review h2')).toBeInViewport()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.reload()
  await expect(page.locator('#review h2')).toBeFocused()
  // On macOS, WebKit uses Option-Tab to include buttons in sequential navigation.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(page.locator('#review button').first()).toBeFocused()
})

test('the hero always shows the design used by the quick and guided starts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await page.goto('/')
  const sheet = page.locator('.featured')

  const selected = async (id: string) => {
    await expect(page.locator('[data-layout][aria-pressed=true]')).toHaveAttribute('data-layout', id)
    for (const link of ['#create', '.finish .primary'])
      await expect(page.locator(link)).toHaveAttribute('href', '/editor/?start=blank&template=' + id)
    await expect(page.locator('.home-guide')).toHaveAttribute('href', '/dashboard/?guide=1&template=' + id)
    await expect(page.locator('.fan img').last()).toHaveAttribute('src', '/previews/' + id + '.webp')
  }
  await expect(sheet).toBeInViewport()
  for (const id of ['rail', 'signal', 'classic']) {
    if (id !== 'rail') await page.locator('[data-layout=' + id + ']').press('Enter')
    await page.clock.fastForward(13000)
    await expect(sheet).toHaveAttribute('data-paper', id)
    await selected(id)
  }
  await sheet.press('Enter')
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Classic')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#language').selectOption('id')
  await expect(sheet).toHaveAccessibleName('Perbesar contoh Classic')
  await selected('classic')
})

test('choosing a different job only changes the example copy, including after switching languages', async ({
  page,
}) => {
  await page.goto('/#copies')
  const original = page.locator('.copy-doc').first().getByRole('listitem')
  const copy = page.locator('#job-copy')
  const items = copy.getByRole('listitem')
  await expect(original).toHaveText(['Tutor', 'Cashier', 'Barista'])
  await expect(items).toHaveText(['Barista', 'Tutor', 'Cashier'])
  const retail = page.getByRole('button', { name: 'Retail job' })
  await retail.press('Enter')
  await expect(retail).toHaveAttribute('aria-pressed', 'true')
  await expect(copy.getByRole('heading')).toHaveText('For the store')
  await expect(items).toHaveText(['Cashier', 'Tutor', 'Barista'])
  await expect(original).toHaveText(['Tutor', 'Cashier', 'Barista'])
  await page.locator('#language').selectOption('id')
  await expect(copy.getByRole('heading')).toHaveText('CV untuk toko')
  await expect(items.first()).toHaveText('Kasir')
  await expect(original.first()).toHaveText('Tutor')
})

test('homepage questions use a single centered chevron without underlining the icon on hover', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#free')
  await page.evaluate(() => document.fonts.ready)
  const summaries = page.locator('.essentials summary, #faq summary')
  await expect(summaries).toHaveCount(12)
  for (const summary of await summaries.all()) {
    const marker = () =>
      summary.evaluate((el) => {
        const icon = getComputedStyle(el, '::after')
        return { content: icon.content, direction: icon.transform, height: el.clientHeight }
      })
    await summary.hover()
    await expect(summary).toHaveCSS('text-decoration-line', 'none')
    await expect(summary).toHaveCSS('align-items', 'center')
    const closed = await marker()
    await summary.click()
    const open = await marker()
    expect(closed.content).toBe('""')
    expect(open.content).toBe('""')
    expect(open.direction).not.toBe(closed.direction)
    expect(open.height).toBe(closed.height)
  }
})

test('file guidance and ResumeSuper help point to app actions without offering fictional downloads', async ({
  page,
}) => {
  await page.goto('/#free')
  const formats = page.locator('#free')
  await formats.locator('summary').press('Enter')
  await expect(formats.locator('.format-preview')).toBeVisible()
  await expect(formats).toContainText('PDF for job applications')
  await expect(formats).toContainText('single-column Word document')
  await expect(page.locator('a[download], a[href$=".docx"], a[href$=".pdf"]')).toHaveCount(0)
  await expect(page.getByText(/download (a |.*’s )?sample/i)).toHaveCount(0)
  const faq = page.locator('#faq')
  for (const [language, answers] of [
    [
      'en',
      [
        'without an account',
        'Import a PDF',
        'My documents',
        'Change template',
        'Choose Word for an editable .docx',
        'Saved content',
        'Restore this version',
        'Make a copy',
        'restore the backup',
        'Test PDF text order',
      ],
    ],
    [
      'id',
      [
        'tanpa akun',
        'Impor PDF',
        'Dokumen saya',
        'Ganti templat',
        'Pilih Word untuk berkas .docx',
        'Konten tersimpan',
        'Pulihkan versi ini',
        'Buat salinan',
        'pulihkan cadangan',
        'Uji urutan teks PDF',
      ],
    ],
  ] as const) {
    await page.locator('#language').selectOption(language)
    const topics = faq.locator('details')
    await expect(topics).toHaveCount(answers.length)
    for (const [i, answer] of answers.entries()) {
      const topic = topics.nth(i)
      await topic.locator('summary').press('Enter')
      await expect(topic.locator('p')).toBeVisible()
      await expect(topic).toContainText(answer)
      await topic.locator('summary').press('Space')
      await expect(topic.locator('p')).toBeHidden()
    }
    await expect(faq.locator('a[href="/dashboard/"]')).toHaveCount(1)
    for (const action of ['import', 'restore']) {
      await expect(faq.locator('a[href="/editor/?' + action + '=1"]')).toHaveCount(1)
    }
  }
})
