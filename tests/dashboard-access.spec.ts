import { expect, test, type Page } from '@playwright/test'
import { templates } from '../src/catalog'

const action = (page: Page, id: string) => page.locator(`#dashboard [data-action="${id}"]:visible`).first()

// A hidden card would not prove that canceling left storage untouched.
async function draftCount(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const count = db.transaction('drafts').objectStore('drafts').count()
          count.onsuccess = () => resolve(count.result)
          count.onerror = () => reject(count.error)
          db.close()
        }
      }),
  )
}

function watchSamples(page: Page) {
  const samples: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/previews/') || path === '/sample.jpg') samples.push(path)
  })
  return samples
}

test('from home, keyboard users can cancel setup, import and restore without creating a draft', async ({
  page,
  browserName,
}) => {
  await page.goto('/')
  const link = page.locator('[data-editor]:visible')
  await expect(link).toHaveAccessibleName('My documents')
  await expect(link).toHaveAttribute('href', '/dashboard/')
  await link.press('Enter')
  await expect(page).toHaveURL(/\/dashboard\/$/)
  const create = action(page, 'new')
  await expect(create).toBeVisible()
  await expect(page.locator('#dashboard')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (let i = 0; i < 12 && !(await create.evaluate((el) => el === document.activeElement)); i++)
    await page.keyboard.press(tab)
  await expect(create).toBeFocused()
  await expect(create).toBeInViewport()
  for (const [id, title, control] of [
    ['new', 'Start a new resume', '[data-action=start-first]'],
    ['import-file', 'Import PDF or Word', '#import-choose'],
    ['restore', 'Restore from backup', '[data-action=choose-backup]'],
  ]) {
    const button = action(page, id)
    await button.press('Enter')
    await expect(page.getByRole('dialog', { name: title }).locator(control)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button).toBeFocused()
    await expect(page.locator('.doc-row')).toHaveCount(0)
    expect(await draftCount(page)).toBe(0)
  }
})

test('the empty dashboard distinguishes the source from a job copy and lets keyboard users skip the template rail', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 680 })
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (const lang of ['en', 'id']) {
    await page.goto('/dashboard/')
    if (lang === 'id') {
      await action(page, 'language').press('Enter')
      await page.locator('[data-language=id]').press('Enter')
    }
    const id = lang === 'id'
    await expect(action(page, 'profile')).toHaveAccessibleDescription(
      id ? 'Simpan semua pengalaman dalam satu CV' : 'Keep all your experience in one resume',
    )
    await expect(action(page, 'ai-tailor')).toHaveAccessibleName(
      id ? 'Sesuaikan CV saya' : 'Tailor my resume',
    )
    await expect(action(page, 'ai-tailor')).toHaveAccessibleDescription(
      id ? 'Sesuaikan salinan CV dengan lowongan' : 'Match a copy to a job posting',
    )
    const output = page.locator('.desk-scroll output')
    await expect(output).toHaveAccessibleName(id ? 'Templat yang sesuai' : 'Matching templates')
    await expect(output).toHaveText(String(templates.length))
    const fields = page.locator('.desk-templates .family-select')
    await fields.selectOption('academic')
    await expect(output).toHaveText(String(templates.filter((t) => t.family === 'academic').length))
    await fields.press(tab)
    const skip = page.getByRole('button', { name: id ? 'Lewati templat' : 'Skip templates' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await skip.press('Enter')
    await expect(page.locator('.desk-footer')).toBeFocused()
    await expect(page.locator('.desk-footer')).toBeInViewport()
    await expect(page).toHaveURL(/\/dashboard\/$/)
    expect(await draftCount(page)).toBe(0)
  }
})

test('a keyboard template choice brings only its layout into the first saved resume', async ({ page }) => {
  const samples = watchSamples(page)
  await page.goto('/dashboard/')
  const choices = page.locator('#dashboard [data-action=select-template]')
  await expect(choices).toHaveCount(templates.length)
  for (const { id, name } of templates) {
    const choice = page.locator(`#dashboard [data-action=select-template][data-template="${id}"]`)
    await expect(choice).toHaveAccessibleName(new RegExp(name))
    await expect(choice.locator('img')).toHaveAttribute('src', `/layouts/${id}.svg`)
  }
  const rail = page.locator('#dashboard [data-action=select-template][data-template=rail]')
  await rail.press('Space')
  await expect(page.locator('#start-design')).toHaveText('Rail')
  await expect(page.locator('.start-summary img')).toHaveAttribute('src', '/layouts/rail.svg')
  await expect(page.locator('body')).not.toContainText('Olivia Bennett')
  expect(await draftCount(page)).toBe(0)
  await page.locator('[data-action=start-work]').press('Enter')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'rail')
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(page.locator('#resume .portrait img')).toHaveCount(0)
  await page.keyboard.type('Chris Ward')
  await page.locator('[data-action=library]:visible').first().press('Enter')
  await expect(page.locator('.doc-row')).toHaveCount(1)
  expect(await draftCount(page)).toBe(1)
  await page.locator('.doc-main').press('Enter')
  await expect(page.locator('.fullName')).toHaveText('Chris Ward')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'rail')
  expect(samples).toEqual([])
})

test.describe('Phone dashboard', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 590 }, reducedMotion: 'reduce' })
  test('the language carries into setup and changes back without translating the applicant’s own text', async ({
    page,
  }) => {
    const samples = watchSamples(page)
    await page.goto('/dashboard/')
    const language = action(page, 'language')
    const create = action(page, 'new')
    await expect(create).toBeInViewport()
    await language.tap()
    await page.locator('[data-language=id]').tap()
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(create).toHaveAccessibleName(/CV/)
    await expect(action(page, 'import-file')).toHaveAccessibleName(/Impor/)
    await expect(action(page, 'restore')).toHaveAccessibleName(/Pulihkan/)
    for (const [width, height] of [
      [640, 360],
      [320, 590],
    ]) {
      await page.setViewportSize({ width, height })
      const dashboard = page.locator('#dashboard')
      await expect(dashboard).toBeVisible()
      expect(await dashboard.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
    }
    await create.tap()
    await expect(page.getByRole('dialog')).toHaveAccessibleName('Buat CV baru')
    await page.getByRole('button', { name: 'Pekerjaan pertama' }).tap()
    const editor = page.locator('#touch-editor')
    const name = editor.getByRole('textbox', { name: 'Nama Anda' })
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('')
    await name.fill('Preview')
    await editor.getByRole('button', { name: 'Simpan & tutup', exact: true }).tap()
    await expect(page.locator('#status')).toHaveText('Disimpan lokal')
    await page.locator('[data-action=library]:visible').first().tap()
    await expect(page.locator('.doc-main')).toContainText('CV Saya')
    await expect(page.locator('.doc-main')).toContainText('Preview')
    await language.tap()
    await page.locator('[data-language=en]').tap()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('.doc-main')).toContainText('CV Saya')
    await page.locator('.doc-main').tap()
    await expect(page.locator('.fullName')).toHaveText('Preview')
    await expect(page.locator('#doc-title')).toHaveText('CV Saya')
    await expect(page.locator('[data-kind=school] .section-name')).toHaveText('Pendidikan')
    expect(samples).toEqual([])
  })
})
