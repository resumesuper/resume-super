import { expect, test, type Page } from '@playwright/test'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

async function experienced(page: Page, template = 'classic') {
  await page.goto('/editor/?template=' + template)
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('#resume .fullName')).toBeFocused()
}

test('keyboard bullet commands keep the link and emphasis on the right lines through undo and reload', async ({
  page,
}) => {
  await experienced(page)
  const work = page.locator('#resume [data-kind=work]')
  const lines = work.locator('.bullet .body')
  const command = async (index: number, action: string) => {
    await work.locator('[data-action=line-menu]').nth(index).press('Enter')
    await page.locator(`dialog[open] [data-action="${action}"]`).press('Enter')
  }
  const report = 'Published our annual report'
  const training = 'Trained six volunteers'
  const site = 'https://example.org/report'
  const linked = async (index: number) => {
    const anchor = lines.nth(index).locator('a')
    await expect(anchor).toHaveAttribute('href', site)
    await expect(anchor.locator('strong')).toHaveText(report)
  }
  await lines.first().fill(report)
  await lines.first().selectText()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('Control+k')
  const url = page.getByRole('dialog', { name: 'Edit link' }).getByRole('textbox')
  await url.fill(site)
  await url.press('Enter')
  await linked(0)
  await command(0, 'insert-line')
  await lines.nth(1).fill(training)
  await lines.nth(1).selectText()
  await page.keyboard.press('Control+i')
  await command(0, 'line-down')
  await expect(lines).toHaveText([training, report])
  await expect(lines.first().locator('em')).toHaveText(training)
  await linked(1)
  await command(1, 'line-up')
  await expect(lines).toHaveText([report, training])
  await linked(0)
  await command(0, 'duplicate-line')
  await expect(lines).toHaveText([report, report, training])
  await linked(0)
  await linked(1)
  await expect(lines.nth(2).locator('em')).toHaveText(training)
  await page.keyboard.press('Control+z')
  await expect(lines).toHaveText([report, training])
  await linked(0)
  await page.keyboard.press('Control+Shift+z')
  await expect(lines).toHaveCount(3)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(lines).toHaveText([report, report, training])
  await linked(0)
  await linked(1)
  await expect(lines.nth(2).locator('em')).toHaveText(training)
})

test('section moves skip Skills in the side column when reordering the main column', async ({ page }) => {
  await experienced(page, 'duo')
  const main = page.locator('.main-column .section-name')
  const side = page.locator('.side-column .section-name')
  const original = ['Work Experience', 'Education', 'Summary']
  const reordered = ['Education', 'Work Experience', 'Summary']
  await expect(main).toHaveText(original)
  await expect(side).toHaveText(['Skills'])
  for (const [section, direction] of [
    ['Education', 'up'],
    ['Work Experience', 'down'],
  ]) {
    await page.getByRole('button', { name: 'Move or manage ' + section }).press('Enter')
    await page.locator(`dialog[open] [data-action="${direction}"]`).press('Enter')
    await expect(main).toHaveText(reordered)
    await expect(side).toHaveText(['Skills'])
    await page.keyboard.press('Control+z')
    await expect(main).toHaveText(original)
  }
})

test('the open Design panel tracks the name and drops a cleared personal preview', async ({ page }) => {
  await experienced(page)
  const field = page.locator('#resume .fullName')
  const proof = page.locator('.font-proof')
  const name = page.locator('.active-design .paper-name')
  await page.locator('.tabs [data-action=design]').press('Enter')
  for (const value of ['Ari Soto', 'Ari Ortiz']) {
    await field.fill(value)
    await expect(proof).toHaveText(value)
    await expect(name).toHaveText(value)
    await expect(field).toBeFocused()
  }
  await field.fill('')
  await expect(proof).toHaveText('Your name')
  await expect(name).toHaveCount(0)
  await expect(page.locator('.active-design img')).toBeVisible()
})

test('desktop letter guidance follows the field without writing prompts into the letter', async ({
  page,
}) => {
  await experienced(page)
  await page.locator('#controls [data-action=letter]').press('Enter')
  const guide = page.locator('#guide-text')
  for (const [key, advice] of [
    ['recipient', 'name, team and company'],
    ['subject', 'job reference'],
    ['body', 'relevant result'],
    ['closing', 'sign with your name'],
  ]) {
    const field = page.locator(`#resume [data-field="letter.${key}"]`)
    await page.locator(`#controls [data-action=letter-field][data-target="letter.${key}"]`).press('Enter')
    await expect(field).toBeFocused()
    await expect(field).toBeEmpty()
    await expect(guide).toContainText(advice)
  }
})

test('removing the selected job cannot redirect saved text into the next job', async ({ page }) => {
  await experienced(page)
  const work = page.locator('#resume [data-kind=work]')
  const titles = work.locator('.title')
  const openSaved = async () => {
    await page.locator('.foot [data-action=options]').press('Enter')
    await page.locator('dialog[open] [data-action=achievements]').press('Enter')
  }
  await titles.first().fill('Clerk')
  await work.locator('[data-action=add-entry]').press('Enter')
  await titles.nth(1).fill('Buyer')
  await titles.first().press('ControlOrMeta+a')
  await openSaved()
  const panel = page.locator('dialog[open] .saved-content')
  await panel.locator('[data-save-selection]').press('Enter')
  await panel.getByRole('combobox').selectOption('work')
  await expect(panel.getByLabel('Text', { exact: true })).toHaveValue('Clerk')
  await panel.getByLabel('Name', { exact: true }).fill('Previous role')
  await panel.getByRole('button', { name: 'Save text' }).press('Enter')
  await expect(panel.locator('[data-insert-achievement]')).toBeVisible()
  await page.keyboard.press('Escape')
  await titles.first().press('ControlOrMeta+a')
  await work.locator('[data-action=entry-menu]').first().press('Enter')
  await page.locator('dialog[open] [data-action=delete-entry]').press('Enter')
  await expect(titles).toHaveText(['Buyer'])
  await openSaved()
  await expect(panel.getByRole('article', { name: 'Previous role' })).toBeVisible()
  await expect(panel.locator('[data-insert-achievement]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await titles.first().press('ControlOrMeta+a')
  await openSaved()
  await panel.locator('[data-insert-achievement]').press('Enter')
  await expect(titles).toHaveText(['Clerk'])
  await page.keyboard.press('Control+z')
  await expect(titles).toHaveText(['Buyer'])
})
