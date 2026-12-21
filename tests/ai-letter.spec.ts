import { expect, test, type Page } from '@playwright/test'
import { mockAI, signInAI } from './ai-mock'

const open = async (page: Page) => {
  await page.locator('[data-action=letter-plan]').click()
  return page.locator('.ai-letter')
}
async function paired(page: Page) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.bullet .body').first().fill('Checked private dispatch notes.')
  await page.locator('.add-letter').click()
  await page.locator('.letter-body .field').fill('Personal introduction.')
  return open(page)
}

test('a paired letter uses an optional local reminder, sends only catalog choices and appends approved paragraphs in one undo', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const plan = await paired(page)
  await plan.locator('[data-example]').selectOption('0')
  await expect(plan.locator('blockquote')).toHaveText('Checked private dispatch notes.')
  await plan.getByLabel('Example', { exact: true }).fill('I verified the packing list.')
  await plan.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(page)
  expect(calls).toHaveLength(0)
  await plan.locator('[data-generate]').click()
  await expect(plan.locator('.ai-out li')).toHaveCount(3)
  expect(calls).toEqual([{ language: 'en', category: 'service', topic: 'orders' }])
  await plan.getByRole('button', { name: 'Example', exact: true }).click()
  await expect(plan.getByLabel('Example', { exact: true })).toBeFocused()
  await expect(plan.locator('.letter-after')).toHaveText(
    'Personal introduction.\n\nI verified the packing list.',
  )
  await plan.getByRole('button', { name: 'Sign out' }).click()
  await expect(plan.locator('.ai-out')).toHaveCount(0)
  await expect(plan.getByLabel('Example', { exact: true })).toHaveValue('I verified the packing list.')
  await plan.locator('[data-append]').click()
  const body = page.locator('.letter-body .field')
  await expect(body).toHaveText('Personal introduction.\n\nI verified the packing list.')
  await page.keyboard.press('Control+z')
  await expect(body).toHaveText('Personal introduction.')
})

test('standalone letter plan is fully usable without contacting the Worker and cancel leaves it blank', async ({
  page,
}) => {
  let requests = 0
  await page.route('http://127.0.0.1:18787/**', (r) => {
    requests++
    return r.abort()
  })
  await page.goto('/dashboard/?letters')
  await page.locator('[data-action=new-letter]:visible').first().click()
  await page.locator('[data-action=blank-letter]').click()
  const plan = await open(page)
  await expect(plan.locator('[data-example]')).toHaveCount(0)
  const opening = plan.getByLabel('Opening', { exact: true })
  await expect(opening).toHaveAccessibleDescription('What interests you about this role?')
  await opening.fill('I am applying locally.')
  await page.keyboard.press('Escape')
  const prompt = page.getByRole('alertdialog')
  await expect(prompt.getByRole('button', { name: 'Keep writing' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(opening).toBeFocused()
  await expect(opening).toHaveValue('I am applying locally.')
  await page.goBack()
  await expect(prompt).toBeVisible()
  await expect(page).toHaveURL(/\/editor\/$/)
  await prompt.getByRole('button', { name: 'Discard paragraphs' }).press('Enter')
  await expect(plan).toHaveCount(0)
  await expect(page.locator('.letter-body .field')).toHaveText('')
  expect(requests).toBe(0)
})
test('Indonesian letter notes survive close and backdrop until added, clean plans close immediately', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  const plan = await paired(page)
  const closing = plan.getByLabel('Penutup', { exact: true })
  const line = 'Terima kasih atas perhatian Anda.'
  await closing.fill(line)
  const prompt = page.getByRole('alertdialog')
  await page.locator('dialog[open] [data-action=close]').press('Enter')
  await prompt.getByRole('button', { name: 'Lanjutkan menulis' }).click()
  await expect(closing).toHaveValue(line)
  await page.mouse.click(3, 3)
  await expect(prompt.getByText('Buang paragraf', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(closing).toHaveValue(line)
  await plan.locator('[data-append]').click()
  await expect(page.locator('.letter-body .field')).toHaveText('Personal introduction.\n\n' + line)
  await open(page)
  await expect(plan).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})
test('a delayed generation cannot replace a draft or show up after a newer edit', async ({ page }) => {
  const calls = await mockAI(page, { delay: 380 })
  const plan = await paired(page)
  await plan.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(page)
  await plan.locator('[data-generate]').click()
  await expect.poll(() => calls.length).toBe(1)
  await plan.getByLabel('Closing', { exact: true }).fill('Thank you for reading.')
  await expect(plan.locator('.ai-box')).toBeHidden()
  await expect(plan.locator('.letter-after')).toContainText('Thank you for reading.')
  await page.keyboard.press('Escape')
  await expect(page.locator('.letter-body .field')).toHaveText('Personal introduction.')
})
test('exhaustion still allows writing without another inference', async ({ page }) => {
  const calls = await mockAI(page, { remaining: 0 })
  const plan = await paired(page)
  await plan.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(page)
  await expect(plan.locator('.ai-status')).toContainText('Daily limit reached')
  await expect(plan.locator('[data-generate]')).toBeHidden()
  await plan.getByLabel('Closing', { exact: true }).fill('I look forward to speaking.')
  await plan.locator('[data-append]').click()
  await expect(page.locator('.letter-body .field')).toContainText('I look forward to speaking.')
  expect(calls).toHaveLength(0)
})
test('signing in in another tab clears unapproved results but preserves local notes', async ({
  page,
  context,
}) => {
  await mockAI(page)
  const plan = await paired(page)
  await plan.getByLabel('Opening', { exact: true }).fill('My own words.')
  await plan.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(page)
  await plan.locator('[data-generate]').click()
  await expect(plan.locator('.ai-out li')).toHaveCount(3)
  const other = await context.newPage()
  await mockAI(other)
  const second = await paired(other)
  await second.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(other)
  await expect(plan.locator('.ai-out li')).toHaveCount(0)
  await expect(plan.getByLabel('Opening', { exact: true })).toHaveValue('My own words.')
  await other.close()
})
test('a provider error is never retried and does not delete the writer’s draft', async ({ page }) => {
  const calls = await mockAI(page, { status: 503 })
  const plan = await paired(page)
  await plan.getByRole('button', { name: 'Plan with AI' }).click()
  await signInAI(page)
  await plan.locator('[data-generate]').click()
  await expect(plan.locator('.ai-status')).toContainText('AI is unavailable')
  await expect(plan.locator('[data-generate]')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('.letter-body .field')).toHaveText('Personal introduction.')
  expect(calls.length).toBe(1)
})
