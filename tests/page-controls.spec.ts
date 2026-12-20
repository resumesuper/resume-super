import { expect, test, type Page } from '@playwright/test'
import { templates } from '../src/catalog'

async function firstResume(page: Page, template: string) {
  await page.goto('/editor/?template=' + template)
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', template)
  await expect(page.locator('#resume [data-action=line-menu]').first()).toBeAttached()
}

async function checkControls(page: Page) {
  const issues = await page.locator('#resume').evaluate(async (root) => {
    await document.fonts.ready
    const paper = root.getBoundingClientRect()
    const scale = paper.width / root.clientWidth
    const issues: string[] = []
    for (const section of root.querySelectorAll('.part')) {
      const heading = section.querySelector('.heading')!
      const title = heading.querySelector('.section-name')!
      const controls = heading.querySelector('.inline-tools')!.getBoundingClientRect()
      const lane = heading.getBoundingClientRect()
      const dates = section.querySelector('.dates')?.getBoundingClientRect()
      if (
        controls.right > lane.right + 0.5 ||
        controls.left - title.getBoundingClientRect().right < 6 * scale
      )
        issues.push(title.textContent + ' controls cross the title or column edge')
      if (dates && dates.top - controls.bottom < 3 * scale)
        issues.push(title.textContent + ' controls crowd the dates')
      for (const button of section.querySelectorAll('.record .inline-tools button')) {
        const rect = button.getBoundingClientRect()
        const gap = section.closest('.main-column') ? lane.left - rect.right : rect.left - lane.right
        if (
          gap < 6 * scale ||
          rect.left < paper.left ||
          rect.right > paper.right ||
          rect.width < 23.9 * scale
        )
          issues.push(button.getAttribute('aria-label') + ' needs room in the outer margin')
      }
    }
    return issues
  })
  expect(issues).toEqual([])
}

test('all designs keep controls inside the paper and out of adjacent columns', async ({ page }) => {
  test.setTimeout(templates.length * 1200)
  for (const { id } of templates) {
    await test.step(id, async () => {
      await firstResume(page, id)
      await checkControls(page)
    })
  }
})

test('Rail keeps space around wrapped heading bands and focused fields at reduced zoom', async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await firstResume(page, 'rail')
  await page.locator('.side-column .section-name').fill('Keahlian profesional dan pengalaman organisasi')
  await page.locator('.tabs [data-action=design]').click()
  await page.locator('#section-icons').check()
  await page.locator('#heading-style').selectOption('band')
  await page.locator('[data-setting=margin]').press('Home')
  await page.locator('[data-setting=size]').press('End')
  await page.locator('[data-action=out]').click()
  await checkControls(page)

  const bullet = page.locator('.main-column [data-kind=project] .bullet').first()
  const actions = bullet.locator('.inline-tools')
  await bullet.locator('.body').hover()
  await expect(actions).toHaveCSS('opacity', '1')
  await actions.locator('button').click()
  await expect(page.locator('dialog[open] [data-action=insert-line]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.mouse.move(0, 0)
  await bullet.locator('.body').fill('Membantu 80 pengunjung.')
  await expect(actions).toHaveCSS('opacity', '1')
  // Option+Tab includes buttons on macOS WebKit.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(actions.locator('button')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog[open] [data-action=insert-line]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#preview').click()
  await expect(page.locator('#resume .bullet .body:visible')).toHaveText('Membantu 80 pengunjung.')
  await expect(page.locator('#resume .inline-tools:visible')).toHaveCount(0)
})

test.describe('paper on a phone', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 720 } })
  test('the full-size action in the touch editor opens the correct bullet menu', async ({ page }) => {
    await firstResume(page, 'rail')
    await page.locator('#touch-editor .primary').tap()
    await page.locator('[data-kind=project] .bullet .body').tap()
    const menu = page.locator('#touch-actions')
    await expect(menu).toHaveAccessibleName('Save and manage bullet')
    const rect = await menu.boundingBox()
    expect(Math.min(rect!.width, rect!.height)).toBeGreaterThanOrEqual(44)
    await menu.tap()
    await expect(page.locator('dialog[open] [data-action=insert-line]')).toBeVisible()
  })
})
