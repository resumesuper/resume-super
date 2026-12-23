import { expect, test } from '@playwright/test'
import { suggestBullet } from '../src/interview-writing'

test('the guide keeps a follow-up action in the same voice without removing qualifications', () => {
  expect(
    suggestBullet({
      notes: 'I took orders by phone.',
      context: 'I checked items and quantities.',
      result: 'I did not handle payments.',
    }),
  ).toBe('Took orders by phone. Checked items and quantities. I did not handle payments.')
})

test('a fast toolbar shortcut during initial loading cannot split or redirect a bullet', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/assets/format-*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/editor/?example=1')
  const lines = page.locator('#resume .bullet .body')
  await expect(lines.first()).toBeVisible()
  const before = await lines.allTextContents()
  try {
    await lines.first().click()
    for (const key of ['Alt+F10', 'End', 'Enter']) await page.keyboard.press(key)
  } finally {
    release()
  }
  await expect(page.locator('#document-menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(lines.first()).toBeFocused()
  expect(await lines.allTextContents()).toEqual(before)
})

test('leaving the field before a toolbar shortcut loads cancels pending navigation', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/assets/format-*.js', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/editor/?example=1')
  const line = page.locator('#resume .bullet .body').first()
  try {
    await line.click()
    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('End')
    await page.locator('.fullName').click()
    await line.click()
  } finally {
    release()
  }
  await expect(page.locator('#format-dock.editing')).toBeVisible()
  await expect(line).toBeFocused()
})

test('review shows skipped answers and the optional contact reminder leads to an editable field', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/dashboard/?guide=1&template=rail')
  const form = page.locator('.interview form')
  const advance = () => form.locator('[type=submit]').press('Enter')
  await form.locator('[name=role]').fill('Library assistant')
  await advance()
  await expect(form.locator('.interview-path[data-path=study]')).toBeInViewport()
  await advance()
  await form.locator('[name=title]').fill('BA Literature')
  await advance()
  await advance()
  await form.locator('[name=fullName]').fill('Finn Parker')
  await advance()
  const reminder = form.locator('.needs-contact')
  await expect(reminder).toContainText('email or phone')
  await expect(form.locator('.interview-progress .done')).toHaveCount(2)
  await reminder.click()
  const email = form.locator('[name=email]')
  await expect(email).toBeFocused()
  await expect(email).toHaveAttribute(
    'aria-describedby',
    'interview-progress interview-question interview-hint',
  )
  await form.locator('[name=phone]').fill('555 010 1000')
  await advance()
  await expect(reminder).toHaveCount(0)
  await advance()
  await expect(page.locator('#resume .phone')).toHaveText('555 010 1000')
  await expect(page.locator('[data-action=add-contact]')).toBeHidden()
})

test('a missing contact is visible near export without gating downloads, including in preview', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank&template=rail')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Marin Vega')
  await page.locator('#resume [data-kind=work] .title').first().fill('Assistant')
  await page.keyboard.press('Escape')
  const reminder = page.locator('[data-action=add-contact]')
  const workspace = page.locator('#workspace')
  await workspace.evaluate((el) => (el.scrollTop = el.scrollHeight))
  expect(await workspace.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(reminder).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Fit page' }).click()
  await expect(page.locator('#page-count')).toBeInViewport({ ratio: 1 })
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
  expect(await download.failure()).toBeNull()
  await page.locator('#preview').click()
  await reminder.press('Enter')
  const email = page.locator('#resume .email')
  await expect(email).toBeFocused()
  await email.fill('marin@example.org')
  await expect(reminder).toBeHidden()
  await email.fill(' ')
  await expect(reminder).toBeVisible()
  await page.locator('#resume .phone').fill('555 010 1001')
  await expect(reminder).toBeHidden()
  await page.locator('[data-action=undo]').first().click()
  await expect(reminder).toBeVisible()
})

test('an empty side column offers a reversible preview without changing the chosen design', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank&template=rail')
  await page.locator('[data-action=start-work]').click()
  const offer = page.locator('[data-action=one-column]')
  await page.locator('#resume [data-kind=work] .title').first().fill('Order assistant')
  await expect(offer).toBeHidden()
  await page.locator('#preview').click()
  await expect(offer).toBeInViewport()
  await offer.click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  await page.locator('[data-action=cancel-design]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'rail')
  await page.locator('#preview').click()
  await offer.click()
  await page.locator('[data-action=apply-design]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'classic')
  await page.locator('[data-action=undo]').first().click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'rail')
  await page.locator('#resume [data-kind=skills] .body').fill('Inventory')
  await page.locator('#preview').click()
  await expect(offer).toBeHidden()
})
