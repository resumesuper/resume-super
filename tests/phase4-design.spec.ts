import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { templates } from '../src/catalog'

test('blank resume and letter guides use editor page units in both languages', async () => {
  for (const dir of ['public/layouts', 'public/layouts/id']) {
    for (const { id } of templates) {
      for (const file of [id, id === 'classic' ? 'letter' : 'letter-' + id]) {
        const svg = await readFile(`${dir}/${file}.svg`, 'utf8')
        expect(svg.split('\n')[0], file).toContain('viewBox="0 0 794 1123"')
      }
    }
  }
})

test('Compact uses the real type scale and fits the available height independently of editor zoom', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.more-tools').click()
  await page.locator('.zoom [data-action=in]').click()
  await page.locator('.tabs [data-action=design]').click()
  const sheet = page.locator('.sheet').first()
  const original = await sheet.boundingBox()
  expect(original!.width).toBeGreaterThan(794)
  await page.locator('[data-action=templates]').click()
  const compact = page.locator('button[data-template=compact]')
  await compact.focus()
  const image = page.locator('.template-sample img')
  await expect(image).toHaveAttribute('src', '/layouts/compact.svg')
  await expect(image).toBeInViewport({ ratio: 0.999 })
  const sizes = await image.evaluate(async (img: HTMLImageElement) => {
    const markup = await (await fetch(img.src)).text()
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml')
    // The first line is the name, the first paragraph follows the Summary rule.
    return ['text', 'rect:not(:first-child) + text'].map((selector) =>
      Number(doc.querySelector(selector)?.getAttribute('font-size')),
    )
  })
  await compact.press('Enter')
  await expect(page.locator('#trial')).toContainText('Layout preview')
  await expect(sheet).toBeInViewport({ ratio: 0.999 })
  const fit = await sheet.boundingBox()
  await page.setViewportSize({ width: 1024, height: 680 })
  await expect(sheet).toBeInViewport({ ratio: 0.999 })
  expect((await sheet.boundingBox())!.height).toBeLessThan(fit!.height)
  await page.getByRole('button', { name: 'Actual size' }).press('Enter')
  expect(await sheet.boundingBox()).toMatchObject({ width: 794, height: 1123 })
  for (const [selector, size] of [
    ['.fullName', sizes[0]],
    ['.body', sizes[1]],
  ] as const) {
    const actual = await page
      .locator('#resume ' + selector)
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(size).toBeCloseTo(actual, 1)
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  expect((await sheet.boundingBox())!.width).toBeCloseTo(original!.width)

  await page.locator('.fullName').fill('Maya Putri')
  await page.locator('button[data-paper=letter]').click()
  await page.locator('[data-action=templates]').click()
  await compact.click()
  await expect(page.locator('#trial')).toContainText('Compact')
  await expect(sheet).toBeInViewport({ ratio: 0.999 })
  await expect(sheet).toHaveCSS('background-image', 'none')
  await page.getByRole('button', { name: 'Actual size' }).click()
  expect(await sheet.boundingBox()).toMatchObject({ width: 816, height: 1056 })
  await page.locator('[data-action=apply-design]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'compact')
  await expect(page.locator('.fullName')).toHaveText('Maya Putri')
  await expect(page.locator('.zoom .scale')).toHaveText('110%')
})

test('compare templates by keyboard without committing intermediate designs or moving the caret', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const name = page.locator('.fullName')
  await expect(name).toBeFocused()
  await page.keyboard.type('Andrea Parker')
  // Home can scroll the document in WebKit. Navigate within the name.
  for (const _ of 'Andrea Parker') await page.keyboard.press('ArrowLeft')
  expect(await name.evaluate(() => getSelection()?.focusOffset)).toBe(0)
  await page.locator('.tabs [data-action=design]').click()
  const design = page.locator('#resume')
  const gallery = page.locator('[data-action=templates]')
  const next = page.getByRole('button', { name: 'Next template' })
  const previous = page.getByRole('button', { name: 'Previous template' })
  const tryRail = async () => {
    await gallery.press('Enter')
    const rail = page.getByRole('button', { name: 'Preview Rail' })
    await rail.focus()
    await expect(page.locator('.template-sample .paper-preview[data-layout=rail] .paper-name')).toHaveText(
      (await name.innerText()).trim(),
    )
    await expect(design).toHaveAttribute('data-template', 'classic')
    await page.keyboard.press('Enter')
    await expect(design).toHaveAttribute('data-template', 'rail')
    await expect(next).toBeVisible()
  }
  // The old final template now precedes the extended collection. Exercise
  // wrapping at the actual boundary as well as crossing into the new set.
  await gallery.press('Enter')
  await page.getByRole('button', { name: 'Preview Host' }).press('Enter')
  await next.press('Enter')
  await expect(design).toHaveAttribute('data-template', 'muse')
  for (let i = templates.findIndex((t) => t.id === 'muse'); i < templates.length; i++)
    await next.press('Enter')
  await expect(design).toHaveAttribute('data-template', 'classic')
  await previous.press('Enter')
  await expect(design).toHaveAttribute('data-template', templates.at(-1)!.id)
  await page.keyboard.press('Escape')
  await tryRail()
  await next.press('Enter')
  await expect(next).toBeFocused()
  await expect(design).toHaveAttribute('data-template', 'counsel')
  await previous.press('Enter')
  await expect(previous).toBeFocused()
  await previous.press('Enter')
  await expect(design).toHaveAttribute('data-template', 'duo')
  await page.keyboard.press('Escape')
  await expect(design).toHaveAttribute('data-template', 'classic')
  await expect(name).toBeFocused()
  await page.keyboard.type('A. ')
  await expect(name).toHaveText('A. Andrea Parker')
  await tryRail()
  await previous.press('Enter')
  await page.locator('[data-action=apply-design]').press('Enter')
  await expect(design).toHaveAttribute('data-template', 'duo')
  await page.locator('[data-action=undo]').click()
  await expect(design).toHaveAttribute('data-template', 'classic')
  await expect(name).toHaveText('A. Andrea Parker')
  await page.locator('[data-action=redo]').click()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(design).toHaveAttribute('data-template', 'duo')
  await expect(name).toHaveText('A. Andrea Parker')
})

test.describe('empty resume on a phone', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 590 } })
  test('a blank resume previews neutral layouts without fetching or saving sample content', async ({
    page,
  }) => {
    const samples: string[] = []
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname
      if (path.startsWith('/previews/') || path === '/sample.jpg') samples.push(path)
    })
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/editor/?start=blank')
    await expect(page.locator('.start-summary img')).toHaveAttribute('src', '/layouts/id/classic.svg')
    await page.locator('[data-action=start-first]').tap()
    await page.locator('#touch-editor .primary').tap()
    await page.locator('.mobile-tools').tap()
    await page.locator('.tabs [data-action=design]').tap()
    await expect(page.locator('.active-design img')).toHaveAttribute('src', '/layouts/id/classic.svg')
    await page.locator('[data-action=templates]').tap()
    const previews = page.locator('.template-card img')
    await expect(previews).toHaveCount(templates.length)
    const sources = await previews.evaluateAll(async (images) => {
      // Ask for the offscreen guides too. The picker only requests visible ones.
      await Promise.all(
        images.map((node) => {
          const image = node as HTMLImageElement
          image.loading = 'eager'
          return image.decode()
        }),
      )
      return images.map((image) => image.getAttribute('src'))
    })
    expect(sources).toEqual(templates.map(({ id }) => `/layouts/id/${id}.svg`))
    await page.locator('button[data-template=graduate]').tap()
    await expect(page.locator('#trial')).toContainText('Pratinjau tata letak')
    const sheet = page.locator('.sheet').first()
    await expect(sheet).toBeInViewport({ ratio: 0.999 })
    await page.getByRole('button', { name: 'Ukuran asli' }).tap()
    expect(await sheet.boundingBox()).toMatchObject({ width: 794, height: 1123 })
    await page.locator('#workspace').evaluate((el) => el.scrollTo(400, 200))
    const fit = page.locator('#trial').getByRole('button', { name: 'Paskan halaman' })
    await expect(fit).toBeInViewport({ ratio: 0.999 })
    await fit.tap()
    await expect(sheet).toBeInViewport({ ratio: 0.999 })
    await page.setViewportSize({ width: 590, height: 320 })
    await expect(sheet).toBeInViewport({ ratio: 0.999 })
    await page.setViewportSize({ width: 320, height: 590 })
    await page.getByRole('button', { name: 'Templat berikutnya' }).tap()
    await expect(page.locator('.sheet').first()).toHaveCSS(
      'background-image',
      /\/layouts\/id\/editorial\.svg/,
    )
    const controls = page.locator('#trial button')
    await expect(controls).toHaveCount(5)
    for (const control of await controls.all()) await expect(control).toBeInViewport({ ratio: 0.9999 })
    await page.locator('[data-action=apply-design]').tap()
    await expect(page.locator('.sheet').first()).toHaveCSS('background-image', 'none')
    await expect(page.locator('#resume')).toHaveAttribute('data-template', 'editorial')
    await expect(page.locator('#status')).toHaveText('Disimpan lokal')
    await page.reload()
    await expect(page.locator('.fullName')).toBeEmpty()
    await expect(page.locator('.portrait img')).toHaveCount(0)
    await page.locator('#preview').tap()
    await expect(page.locator('#resume .field:visible')).toHaveCount(0)
    await expect(page.locator('#resume')).not.toContainText('Olivia')
    expect(samples).toEqual([])
    await page.getByRole('button', { name: 'Masukkan nama Anda' }).tap()
    await expect(page.locator('#touch-editor input')).toBeFocused()
  })
})
