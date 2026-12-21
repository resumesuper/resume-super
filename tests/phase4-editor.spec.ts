import { test, expect } from '@playwright/test'

test('a retail applicant can type through contact and work details and revisit them safely', async ({
  page,
  browserName,
}) => {
  await page.goto('/editor/?example=1')
  await expect(page.locator('#example')).toBeVisible()
  await page.locator('#example').press('Enter')
  await page.locator('[data-action=start-work]').press('Enter')
  const key = (k: string) => page.keyboard.press(k)
  const type = (s: string) => page.keyboard.type(s)
  const active = page.locator('.jump[aria-current=location]')
  await expect(active).toHaveText('Personal Details')
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await key('Shift+' + tab)
  await expect(page.locator('.portrait')).toBeFocused()
  await key(tab)
  await type('Sam Rivers')
  await key('Tab')
  await type('Retail assistant')
  await key('Tab')
  await expect(page.locator('.email')).toBeFocused()
  await type('sam@example.com')
  for (const selector of ['.phone', '.address', '.website', '[data-kind=work] .title']) {
    await key('Enter')
    await expect(page.locator(selector)).toBeFocused()
  }
  await expect(active).toHaveText('Work Experience')
  for (const value of ['Cashier', '2024', 'Corner Market', 'Jakarta']) {
    await type(value)
    await key('Enter')
  }
  const work = page.locator('[data-kind=work]')
  await expect(work.locator('.body')).toBeFocused()
  await expect(page.locator('#next-hint')).toBeHidden()
  await type('Opened the shop')
  await key('Enter')
  await type('Trained two colleagues')
  await expect(work.locator('.body')).toHaveCount(2)
  await active.click()
  await type(' and trainer')
  await expect(work.locator('.title')).toHaveText('Cashier and trainer')
  await page.locator('[data-action=undo]').click()
  await expect(work.locator('.title')).toHaveText('Cashier')
  await page.locator('[data-action=design]').click()
  await page.locator('[data-action=content]').click()
  await expect(active).toHaveText('Work Experience')
  await page.locator('.review-btn').click()
  await page.locator('[data-action=plain-text]').click()
  for (const text of ['sam@example.com', 'Cashier', 'Corner Market', 'Trained two colleagues'])
    await expect(page.locator('.reading')).toContainText(text)
})

test('adding a standard section opens its content and a custom section opens its heading', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  for (const kind of ['language', 'project', 'custom']) {
    await page.locator('[data-action=add-section]').click()
    await page.locator('[data-action=insert][data-kind=' + kind + ']').click()
    const section = page.locator('.part').last()
    const field = kind === 'language' ? '.body' : kind === 'project' ? '.title' : '.section-name'
    await expect(section.locator(field)).toBeFocused()
    if (kind === 'language') {
      await page.keyboard.type('Spanish, English')
      await expect(section.locator('.section-name')).toHaveText('Languages')
    }
    if (kind === 'custom') {
      await page.keyboard.type('Interests')
      await page.keyboard.press('Enter')
      await expect(section.locator('.body')).toBeFocused()
      await expect(page.locator('.jump[aria-current]')).toHaveText('Interests')
    }
  }
})
