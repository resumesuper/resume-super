import { expect, test, type Page } from '@playwright/test'

async function firstJob(page: Page) {
  await page.goto('/editor/?template=rail')
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('#resume .fullName')).toBeFocused()
}

test('document views separate hover from selection and the sort control works with a keyboard', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await firstJob(page)
  await page.locator('.fullName').fill('Taylor Example')
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('[data-action=doc-actions]').click()
  await page.locator('dialog [data-action=copy]').click()
  await page.locator('.role').fill('Gallery assistant')
  await page.locator('[data-action=library]:visible').first().click()
  const tabs = page.locator('.desk-views button')
  await tabs.nth(1).hover()
  await expect(tabs.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'false')
  const [selected, hovered, rest] = await tabs.evaluateAll((items) =>
    items.map((el) => {
      const style = getComputedStyle(el)
      return {
        fill: style.backgroundColor,
        padding: parseFloat(style.paddingInlineStart),
        height: el.getBoundingClientRect().height,
      }
    }),
  )
  expect(new Set([selected.fill, hovered.fill, rest.fill]).size).toBe(3)
  expect(hovered.padding).toBeGreaterThanOrEqual(12)
  expect(hovered.height).toBeGreaterThanOrEqual(44)
  const order = page.getByRole('combobox', { name: 'Sort documents' })
  await order.focus()
  const enhanced = await order.evaluate((el) => getComputedStyle(el).appearance === 'base-select')
  if (enhanced) {
    await page.keyboard.press('Space')
    await expect(page.locator('#desk-sort:open')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(order).toBeFocused()
    await expect(order).toHaveValue('recent')
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
  } else {
    // Test typeahead without relying on the native popup in headless browsers.
    await page.keyboard.press('t')
  }
  await expect(order).toHaveValue('name')
  await expect(order).toBeFocused()
})

test('grouped rows move the intended section across columns and preserve keyboard ordering, undo and reload', async ({
  page,
}) => {
  await firstJob(page)
  const main = page.getByRole('group', { name: 'Main column', exact: true }).locator('.nav-row')
  const side = page.getByRole('group', { name: 'Side column', exact: true }).locator('.nav-row')
  const initial = ['Education', 'Projects', 'Volunteer Experience']
  await expect(main).toHaveText(initial)
  await expect(side).toHaveText(['Skills'])
  await side.locator('[data-handle]').dragTo(main.first())
  await expect(main).toHaveText(['Skills', ...initial])
  await expect(page.locator('.main-column [data-kind=skills]')).toBeVisible()
  await page.locator('[data-action=undo]').click()
  await expect(side).toHaveText(['Skills'])
  await expect(main).toHaveText(initial)
  // Volunteer follows Skills in storage but precedes it in grouped navigation.
  await main.last().locator('[data-handle]').dragTo(side.first())
  await expect(side).toHaveText(['Skills', 'Volunteer Experience'])
  await expect(main).toHaveText(['Education', 'Projects'])
  await page.locator('[data-action=undo]').click()
  await expect(main).toHaveText(initial)
  await main.last().locator('[data-handle]').press('Enter')
  await page.locator('dialog [data-action=up]').press('Enter')
  await expect(main).toHaveText(['Education', 'Volunteer Experience', 'Projects'])
  await main.last().locator('[data-handle]').press('Enter')
  await page.locator('dialog [data-action=switch-column]').press('Enter')
  await expect(side).toHaveText(['Projects', 'Skills'])
  await page.locator('[data-action=library]:visible').first().click()
  await page.locator('.doc-main').click()
  await expect(side).toHaveText(['Projects', 'Skills'])
  await expect(main).toHaveText(['Education', 'Volunteer Experience'])
})

test('localized section navigation contains long labels and keeps action buttons inside the panel', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await firstJob(page)
  await expect(page.locator('.column-group h3')).toHaveText(['Kolom utama', 'Kolom samping'])
  const label = 'Penelitian dan pengalaman organisasi kemahasiswaan'
  await page.locator('.side-column .section-name').fill(label)
  await page.locator('.fullName').focus()
  await expect(page.locator('.nav-row .jump').last()).toHaveText(label)
  for (const width of [1440, 1240, 1024]) {
    await page.setViewportSize({ width, height: 820 })
    const bad = await page.locator('#controls').evaluate(async (panel) => {
      await document.fonts.ready
      const bounds = panel.getBoundingClientRect()
      return [...panel.querySelectorAll<HTMLElement>('.nav-row button')]
        .filter((button) => {
          const box = button.getBoundingClientRect()
          return (
            box.left < bounds.left + 4 ||
            box.right > bounds.right - 4 ||
            button.scrollWidth > button.clientWidth + 1 ||
            box.height < 28
          )
        })
        .map((button) => button.getAttribute('aria-label') || button.textContent)
    })
    expect(bad).toEqual([])
  }
})

test('Escape and undo during a drag both release the handle and allow leaving the editor', async ({
  page,
}) => {
  await firstJob(page)
  await page.locator('.fullName').fill('Casey')
  const initial = ['Education', 'Projects', 'Volunteer Experience', 'Skills']
  const rows = page.locator('.column-group .nav-row')
  for (const key of ['Escape', 'Control+z']) {
    await rows.first().locator('[data-handle]').hover()
    await page.mouse.down()
    const target = (await rows.last().boundingBox())!
    await page.mouse.move(target.x + 10, target.y + 12, { steps: 5 })
    await expect(page.locator('.nav-row.drag')).toHaveCount(1)
    await page.keyboard.press(key)
    await page.mouse.up()
    await expect(page.locator('.nav-row.drag, .nav-row.before, .nav-row.after, dialog[open]')).toHaveCount(0)
    await expect(rows).toHaveText(initial)
  }
  await expect(page.locator('.fullName')).toBeEmpty()
  await page.locator('[data-action=library]:visible').first().click()
  await expect(page.locator('#dashboard')).toBeVisible()
})

test('closing a font picker keeps its design panel and keyboard focus', async ({ page }) => {
  await firstJob(page)
  await page.setViewportSize({ width: 820, height: 820 })
  const toggle = page.locator('[data-action=open-panel]')
  await toggle.click()
  await page.locator('.tabs [data-action=design]').click()
  const font = page.locator('#font-family')
  await font.focus()
  if (await font.evaluate((el) => getComputedStyle(el).appearance === 'base-select')) {
    await page.keyboard.press('Space')
    await expect(page.locator('#font-family:open')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(font).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  }
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
})

test('closing the homepage language picker leaves its parent menu available', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 820 })
  await page.goto('/')
  const menu = page.locator('button.menu')
  await menu.press('Enter')
  const language = page.locator('#language')
  await language.focus()
  if (await language.evaluate((el) => getComputedStyle(el).appearance === 'base-select')) {
    await page.keyboard.press('Space')
    await expect(page.locator('#language:open')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(language).toBeFocused()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
  }
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
})
