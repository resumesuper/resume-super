import { expect, test } from '@playwright/test'
import { LIMITS } from '../src/backup'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/editor/?example=1')
  await page.locator('.fullName').waitFor()
  await page.evaluate(() => document.fonts.ready)
})

test.describe('Phone editing', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('switching between letter and resume keeps the keyboard closed and the return path visible', async ({
    page,
  }) => {
    const tools = page.locator('[data-action=open-panel]')
    await tools.tap()
    await page.locator('#controls [data-action=letter]').tap()
    const back = page.locator('[data-action=return-resume]')
    await expect(back).toBeInViewport()
    await expect(page.locator('#touch-editor')).toBeHidden()
    await page.locator('.letter-body .field').tap()
    await page.locator('#touch-editor').getByRole('textbox').fill('I can help your team.')
    await page.locator('#touch-editor').getByText('Save & close').tap()
    await back.tap()
    await expect(tools).toBeFocused()
    await expect(page.locator('#touch-editor')).toBeHidden()
    await expect(page.locator('.fullName')).toHaveText('Olivia Bennett')
    await expect(back).toBeHidden()
  })

  test('tap, cancel, save and undo keep the page and the local draft in sync', async ({ page }) => {
    const name = page.locator('.fullName')
    const sheet = page.getByRole('dialog', { name: 'Your name' })
    const value = sheet.getByRole('textbox', { name: 'Your name' })
    await name.tap()
    await expect(value).toBeFocused()
    await expect(value).toHaveCSS('font-size', '16px')
    await expect(value).toHaveAttribute('maxlength', String(LIMITS.field))
    await value.fill('Discard this')
    await sheet.getByRole('button', { name: 'Cancel' }).tap()
    await expect(name).toBeFocused()
    await expect(name).toHaveText('Olivia Bennett')
    await expect(page.getByLabel('Undo', { exact: true })).toBeDisabled()
    await name.press('Enter')
    await value.fill('Sam Rivera')
    await value.press('Enter')
    await expect(sheet).toBeHidden()
    await expect(name).toHaveText('Sam Rivera')
    await page.getByLabel('Undo', { exact: true }).tap()
    await expect(name).toHaveText('Olivia Bennett')
    await expect(sheet).toBeHidden()
    await page.getByLabel('Redo', { exact: true }).tap()
    await expect(page.locator('#status')).toHaveText('Saved locally')
    await page.reload()
    await expect(name).toHaveText('Sam Rivera')
    await page.locator('#preview').tap()
    await name.tap()
    await expect(sheet).toBeHidden()
  })

  test('next and previous reach small fields, save to the right field and preserve empty hints', async ({
    page,
  }) => {
    const sheet = page.locator('#touch-editor')
    const email = page.locator('.email')
    await email.tap()
    await expect(sheet.getByRole('textbox')).toHaveAttribute('inputmode', 'email')
    await sheet.getByRole('textbox').fill('')
    await sheet.getByLabel('Save & next').tap()
    await expect(sheet.getByRole('textbox', { name: 'Phone' })).toHaveAttribute('inputmode', 'tel')
    await expect(email).toBeEmpty()
    await sheet.getByLabel('Save and edit previous field').tap()
    await expect(sheet.getByRole('textbox')).toHaveAttribute('placeholder', 'Email')
    await sheet.getByRole('textbox').fill('discard@example.com')
    await page.keyboard.press('Escape')
    await expect(email).toBeEmpty()
    await expect(email).toBeFocused()
    await page.locator('.review-btn').tap()
    await page.locator('[data-action="plain-text"]').tap()
    await expect(page.locator('.reading')).not.toContainText('discard@example.com')
  })

  test('a bullet is inserted only after confirmation and can be undone independently', async ({ page }) => {
    const bullets = page.locator('.bullet .body')
    const before = await bullets.count()
    const sheet = page.locator('#touch-editor')
    const input = sheet.getByRole('textbox')
    await bullets.first().tap()
    await expect(input).toHaveAttribute('maxlength', String(LIMITS.line))
    await expect(input).toHaveAccessibleDescription(/Work Experience · Linear/)
    await sheet.getByText('Add bullet').tap()
    await expect(sheet.getByText('Save & close')).toBeDisabled()
    await input.fill('Never inserted')
    await sheet.getByText('Cancel').tap()
    await expect(bullets).toHaveCount(before)
    await expect(page.getByLabel('Undo', { exact: true })).toBeDisabled()
    await bullets.first().tap()
    await input.fill('Organized a campus event')
    await sheet.getByText('Add bullet').tap()
    await input.fill('Helped 80 attendees check in')
    await sheet.getByText('Save & close').tap()
    await expect(bullets).toHaveCount(before + 1)
    await expect(bullets.nth(1)).toHaveText('Helped 80 attendees check in')
    await expect(bullets.nth(1)).toBeFocused()
    await page.getByLabel('Undo', { exact: true }).tap()
    await expect(bullets).toHaveCount(before)
    await expect(bullets.first()).toHaveText('Organized a campus event')
  })

  test('guided start, review fixes and tools jumps use the same field editor', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.locator('#example').tap()
    await page.locator('[data-action="start-first"]').tap()
    const sheet = page.locator('#touch-editor')
    await sheet.getByRole('textbox', { name: 'Your name' }).fill('Sam Rivera')
    await sheet.getByText('Save & close').tap()
    await page.locator('.review-btn').tap()
    await page.locator('[data-action="fix"][data-target="email"]').tap()
    await sheet.getByRole('textbox', { name: 'Email' }).fill('sam@example.com')
    await sheet.getByText('Save & close').tap()
    await page.locator('.mobile-tools').tap()
    await page.getByRole('button', { name: 'Education', exact: true }).tap()
    await sheet.getByRole('textbox', { name: 'Degree' }).fill('Business diploma')
    await sheet.getByText('Save & close').tap()
    await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
    await expect(page.locator('.email')).toHaveText('sam@example.com')
    await expect(page.locator('.title').first()).toHaveText('Business diploma')
    await expect(page.locator('#status')).toBeVisible()
    await expect(page.locator('#status')).toHaveText('Saved locally')
  })

  test('phone users can manage jobs without tapping a scaled menu', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 580 })
    await page.locator('.title').first().tap()
    const sheet = page.locator('#touch-editor')
    await sheet.getByRole('textbox').fill('Event organizer')
    await sheet.getByRole('button', { name: 'Save and manage entry' }).tap()
    await expect(page.getByRole('dialog', { name: 'Event organizer' })).toBeVisible()
    await page.getByText('Duplicate entry').tap()
    await expect(sheet.getByRole('textbox')).toHaveValue('Event organizer')
    await sheet.getByText('Save & close').tap()
    await expect(page.locator('.title').nth(1)).toHaveText('Event organizer')
    await page.locator('.section-name').nth(1).tap()
    await sheet.getByRole('button', { name: 'Save and manage section' }).tap()
    await page.getByText('Add entry', { exact: true }).tap()
    await expect(sheet.getByRole('textbox')).toHaveValue('')
  })

  test('full-size menus remove one bullet and recover a hidden job from its section', async ({ page }) => {
    const work = page.locator('[data-kind="work"].part')
    const bullets = work.locator('.bullet .body')
    const before = await bullets.count()
    const first = await bullets.first().textContent()
    await bullets.first().tap()
    await page.getByRole('button', { name: 'Save and manage bullet' }).tap()
    await page.getByRole('button', { name: 'Remove bullet' }).tap()
    await expect(bullets).toHaveCount(before - 1)
    await page.getByLabel('Undo', { exact: true }).tap()
    await expect(bullets.first()).toHaveText(first!)
    await work.locator('.title').first().tap()
    await page.getByRole('button', { name: 'Save and manage entry' }).tap()
    await page.getByRole('button', { name: 'Hide entry' }).tap()
    await expect(work.locator('.record-hidden')).toHaveCount(1)
    await work.locator('.section-name').tap()
    await page.getByRole('button', { name: 'Save and manage section' }).tap()
    await page.getByRole('dialog').getByRole('button', { name: 'Show Senior Product Designer' }).tap()
    await expect(work.locator('.record-hidden')).toHaveCount(0)
    await expect(bullets.first()).toHaveText(first!)
  })

  test('Save & next preserves existing line breaks and oversized pastes leave the current edit intact', async ({
    page,
  }) => {
    const role = page.locator('.role')
    const sheet = page.locator('#touch-editor')
    const input = sheet.getByRole('textbox')
    const value = 'Events assistant\nCampus events'
    await role.evaluate((field, value) => {
      field.textContent = value
      field.dispatchEvent(new InputEvent('input', { bubbles: true }))
    }, value)
    await role.tap()
    await expect(input).toHaveValue(value)
    await sheet.getByLabel('Save & next').tap()
    expect(await role.textContent()).toBe(value)
    await input.fill('sam@example.com')
    const cancelled = await input.evaluate((field: HTMLInputElement) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/plain', 'x'.repeat(field.maxLength + 1))
      return !field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true }))
    })
    expect(cancelled).toBe(true)
    await expect(sheet.getByRole('alert')).toContainText('Too much text')
    await expect(input).toHaveValue('sam@example.com')
  })

  test('rename and tool actions stay reachable across phone and tablet widths', async ({ page }) => {
    for (const width of [320, 375, 541, 760, 768, 1051, 1101, 1221, 1024]) {
      await page.setViewportSize({ width, height: 844 })
      await expect(page.locator('#rename')).toBeVisible()
      await expect(page.locator('#download')).toHaveAccessibleName('Download PDF')
      await expect(page.locator('#example')).toContainText('Start yours')
      for (const selector of ['.bar', '.tools', '#doc-title']) {
        await expect
          .poll(() => page.locator(selector).evaluate((el) => el.scrollWidth - el.clientWidth))
          .toBeLessThanOrEqual(1)
      }
    }
    const add = page.getByLabel('Add entry to Work Experience')
    await expect(add.locator('..')).toHaveCSS('opacity', '1')
    await add.tap()
    await expect(page.getByRole('dialog', { name: 'Position' }).getByRole('textbox')).toBeFocused()
  })

  test('short viewports leave room to confirm a multiline edit and restore the scroll position', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 315 })
    // ResizeObserver fits the page on the next frame. Center the field at its new scale.
    await expect
      .poll(() => page.locator('#bounds').evaluate((el) => el.clientWidth))
      .toBeLessThanOrEqual(await page.locator('#workspace').evaluate((el) => el.clientWidth))
    const body = page.locator('.body').last()
    await body.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const scroll = () => page.locator('#workspace').evaluate((el) => el.scrollTop)
    const original = await scroll()
    expect(original).toBeGreaterThan(0)
    await body.tap()
    const sheet = page.locator('#touch-editor')
    await expect(sheet.getByText('Save & close')).toBeInViewport({ ratio: 1 })
    await expect(sheet.getByRole('textbox')).toBeInViewport({ ratio: 1 })
    await sheet.getByRole('textbox').fill('English\nSpanish')
    await page.keyboard.press('Control+Enter')
    await expect(body).toHaveText('English\nSpanish', { useInnerText: false })
    await expect(body).toBeFocused()
    expect(Math.abs((await scroll()) - original)).toBeLessThan(5)
  })
})

test('desktop clicks retain direct editing', async ({ page }) => {
  const name = page.locator('.fullName')
  await name.click()
  await expect(name).toBeFocused()
  await expect(page.locator('#touch-editor')).toHaveCount(0)
})

test('Start yours precedes export in the keyboard order and zoom keeps review in reach', async ({ page }) => {
  const start = page.locator('#example')
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    if (await start.evaluate((button) => button === document.activeElement)) break
    await expect(page.locator('#download')).not.toBeFocused()
  }
  await expect(start).toBeFocused()
  await page.locator('.body').last().scrollIntoViewIfNeeded()
  await expect(page.locator('.review-btn')).toBeInViewport({ ratio: 1 })
  for (let i = 0; i < 7; i++) await page.getByLabel('Zoom out').click()
  expect(
    await page.locator('.tools').evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(1)
})
