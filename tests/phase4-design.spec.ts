import { expect, test } from '@playwright/test'
import { templates } from '../src/catalog'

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
    await page.getByRole('button', { name: 'Templat berikutnya' }).tap()
    await expect(page.locator('.sheet').first()).toHaveCSS(
      'background-image',
      /\/layouts\/id\/editorial\.svg/,
    )
    const controls = page.locator('#trial button')
    await expect(controls).toHaveCount(4)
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
