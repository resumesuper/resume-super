import { expect, test, type Page } from '@playwright/test'
import { mockAI, signInAI } from './ai-mock'

const account = (page: Page) => page.locator('#ai-account')
const trigger = (page: Page) => page.locator('[data-account]:visible').first()
const worker = 'http://127.0.0.1:18787/v1/'

async function edit(page: Page) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const field = page.locator('#resume [data-kind=work] .bullet .body').first()
  await field.fill('I took orders every morning.')
  return field
}

test('opening an account URL is local, sign-in only checks quota and sign-out leaves a guest path', async ({
  page,
}) => {
  const calls = await mockAI(page)
  const contacts: string[] = []
  page.on('request', (r) => {
    if (r.url().startsWith(worker) && r.method() !== 'OPTIONS') contacts.push(r.url().slice(worker.length))
  })
  await page.goto('/dashboard/?account=1')
  const box = account(page)
  await expect(box).toHaveAccessibleName('ResumeSuper AI')
  await expect(box.locator('#ai-account-title')).toBeFocused()
  await expect(box).toContainText('Drafts stay in this browser')
  await expect(box.locator('iframe')).toHaveCount(0)
  expect(contacts).toEqual([])
  await box.locator('[data-login]').press('Enter')
  await signInAI(page)
  await expect(box.locator('[data-remaining]')).toHaveText('3 of 3 AI credits left')
  await expect(box.locator('[data-description]')).toContainText('Failed checks use none')
  await expect(trigger(page)).toContainText('3/3')
  await expect(box.locator('time')).toHaveAttribute('datetime', /T.*Z$/)
  expect(contacts).toEqual(['sign-in', 'quota'])
  expect(calls).toEqual([])
  await box.locator('[data-done]').press('Enter')
  await expect(trigger(page)).toBeFocused()
  await trigger(page).press('Enter')
  await expect(box.locator('time')).toBeVisible()
  expect(contacts).toEqual(['sign-in', 'quota', 'quota'])
  await box.locator('[data-logout]').press('Enter')
  await expect(box.getByRole('status')).toContainText('Signed out')
  await expect(trigger(page)).not.toContainText('3/3')
  await expect(box.locator('[data-login]')).toBeFocused()
  await expect(box.locator('time')).toBeHidden()
  await expect(box.locator('iframe')).toHaveCount(0)
  await box.locator('[data-done]').click()
  await expect(box).toHaveCount(0)
  await expect(trigger(page)).toBeFocused()
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain('fixture.')
  expect(calls).toEqual([])
})

test('editor sign-in shares allowance across nested analysis and rewrite without resending or losing edits', async ({
  page,
}) => {
  const calls = await mockAI(page, { remaining: 2 })
  const field = await edit(page)
  await trigger(page).press('Enter')
  const box = account(page)
  await signInAI(page)
  await expect(box.locator('[data-remaining]')).toHaveText('2 of 3 AI credits left')
  await page.keyboard.press('Escape')
  await expect(trigger(page)).toBeFocused()
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  const posting = page.locator('#job-description')
  await posting.fill('Contact Mira. Order processing required.')
  await page.getByRole('button', { name: 'Analyze requirements with AI' }).click()
  const panel = page.locator('[data-job-ai]')
  const excerpt = panel.locator('textarea')
  const quote = 'Order processing required.'
  await excerpt.fill(quote)
  await panel.locator('[data-generate]').click()
  await expect(panel.locator('.ai-status')).toContainText('1 of 3')
  await expect(trigger(page)).toContainText('1/3')
  await panel.getByRole('button', { name: 'Yes, it matches' }).click()
  await panel.getByRole('button', { name: 'Rewrite with AI' }).click()
  const rewrite = page.locator('#ai-rewrite')
  await rewrite.locator('[data-bullet]').fill('I took orders.')
  await rewrite.locator('[data-consent]').check()
  await rewrite.locator('[data-generate]').click()
  await rewrite.locator('[data-keep]').click()
  await expect(panel.locator('.ai-status')).toContainText('Daily limit reached')
  await expect(trigger(page)).toContainText('0/3')
  await expect(panel.locator('.tailor-card')).toContainText(quote)
  await expect(excerpt).toHaveValue(quote)
  await expect(field).toHaveText('I took orders every morning.')
  await page.keyboard.press('Escape')
  await trigger(page).click()
  await expect(box.locator('[data-remaining]')).toHaveText('0 of 3 AI credits left')
  await expect(box.locator('time')).toBeVisible()
  await expect(box.locator('iframe')).toHaveCount(0)
  expect(calls).toEqual([
    { language: 'en', excerpt: quote },
    { language: 'en', bullet: 'I took orders.', requirement: quote, consent: true, retry: true },
  ])
  await page.reload()
  await trigger(page).press('Enter')
  await expect(box.locator('iframe')).toHaveCount(1)
  await expect(box.locator('time')).toBeHidden()
})

test('a nested sign-in uses one frame and resumes the outer comparison with its redactions', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await edit(page)
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').press('Enter')
  const posting = page.locator('#job-description')
  await posting.fill('Contact Mira. Order processing required.')
  await posting.press('Control+Enter')
  const tools = page.locator('[data-job-ai]')
  await tools.getByRole('button', { name: 'Analyze requirements with AI' }).click()
  await tools.locator('textarea').fill('Order processing required.')
  await expect(tools.locator('iframe')).toBeVisible()
  await page.locator('[data-job-local]').getByRole('button', { name: 'Yes, it matches' }).click()
  await page.locator('[data-job-local]').getByRole('button', { name: 'Rewrite with AI' }).click()
  await expect(page.locator('#ai-rewrite iframe')).toBeVisible()
  await expect(page.locator('.ai-auth iframe')).toHaveCount(1)
  await signInAI(page)
  await page.keyboard.press('Escape')
  await expect(tools.locator('[data-generate]')).toBeEnabled()
  await expect(tools.locator('textarea')).toHaveValue('Order processing required.')
  expect(calls).toEqual([])
})

test('expired rewrite keeps redactions, clears consent and requires another explicit request', async ({
  page,
}) => {
  const calls = await mockAI(page, { status: 401 })
  const field = await edit(page)
  await page.locator('#resume [data-kind=work] [data-action=line-menu]').first().press('Enter')
  await page.locator('dialog[open] [data-action=rewrite]').press('Enter')
  const box = page.locator('#ai-rewrite')
  await signInAI(page)
  await box.locator('[data-bullet]').fill('I took orders.')
  await box.locator('[data-add-job]').click()
  await box.locator('[data-requirement]').fill('Customer service.')
  await box.locator('[data-consent]').check()
  await box.locator('[data-generate]').click()
  await expect(box.locator('.ai-status')).toContainText('Sign in again')
  await expect(box.locator('[data-consent]')).not.toBeChecked()
  await expect(box.locator('iframe')).toHaveCount(0)
  await box.locator('[data-login]').click()
  await signInAI(page)
  await expect(box.locator('[data-bullet]')).toHaveValue('I took orders.')
  await expect(box.locator('[data-requirement]')).toHaveValue('Customer service.')
  await expect(box.locator('[data-generate]')).toBeDisabled()
  expect(calls).toHaveLength(1)
  await page.keyboard.press('Escape')
  await expect(field).toHaveText('I took orders every morning.')
})

test('blocked sign-in can be retried in Indonesian on a narrow screen', async ({ page }) => {
  const calls = await mockAI(page)
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.route(
    worker + 'sign-in',
    (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<script>parent.postMessage({type:'google-error'},'http://127.0.0.1:4180')</script>`,
      }),
    { times: 1 },
  )
  await page.goto('/dashboard/')
  const headerRow = () =>
    trigger(page).evaluate(async (button) => {
      await document.fonts.ready
      const brand = document.querySelector('.desk-nav a')!
      return Math.abs(button.getBoundingClientRect().top - brand.getBoundingClientRect().top)
    })
  expect(await headerRow()).toBeLessThanOrEqual(1)
  await trigger(page).click()
  const box = account(page)
  await expect(box).toHaveAccessibleName('ResumeSuper AI')
  await expect(box.getByRole('status')).toContainText('AI tidak tersedia')
  await expect(box.locator('[data-done].ui-primary')).toHaveText('Lanjut tanpa AI')
  await expect(box.locator('[data-login].ui-quiet')).toHaveText('Coba masuk lagi')
  await box.locator('[data-login]').click()
  await signInAI(page)
  await expect(box.locator('[data-remaining]')).toHaveText('Tersisa 3 dari 3 kredit AI')
  expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await box.getByRole('button', { name: 'Selesai' }).click()
  await expect(trigger(page)).toBeFocused()
  await expect(trigger(page)).toHaveAccessibleName(/Akun AI.*3\/3/)
  expect(await headerRow()).toBeLessThanOrEqual(1)
  expect(calls).toEqual([])
})

test('the editor keeps the document name and account control accessible at tablet widths', async ({
  page,
}) => {
  await mockAI(page)
  await page.goto('/editor/?example=1')
  await expect(page.locator('#doc-title')).toHaveText('Example')
  await page.evaluate(() => document.fonts.ready)
  for (const loggedIn of [false, true]) {
    if (loggedIn) {
      await trigger(page).click()
      await signInAI(page)
      await account(page).locator('[data-done]').click()
    }
    for (const width of [961, 1024, 1101, 1141, 1241, 1281]) {
      await page.setViewportSize({ width, height: 844 })
      await expect(trigger(page)).toHaveAccessibleName(loggedIn ? /AI account.*3\/3/ : 'Sign in for AI')
      await expect(trigger(page)).toBeInViewport({ ratio: 0.99 })
      await expect
        .poll(() => page.locator('#doc-title').evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeLessThanOrEqual(1)
    }
  }
})

test('the shared AI budget can recover without changing credits in Indonesian', async ({ page }) => {
  const calls = await mockAI(page, { remaining: 2, blocked: 'global_limit', releaseSharedHold: true })
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/')
  await trigger(page).click()
  await signInAI(page)
  const box = account(page)
  await expect(box.locator('[data-description]')).toContainText('Kuota AI harian bersama sedang terpakai')
  await expect(box.locator('[data-remaining]')).toContainText('2 dari 3 kredit AI')
  await expect(box.locator('time')).toBeVisible()
  await expect(trigger(page)).toContainText('2/3')
  await box.locator('[data-balance]').click()
  await expect(box.locator('[data-description]')).toContainText('Semua fitur AI berbagi kredit ini')
  await expect(box.locator('[data-balance]')).toBeHidden()
  await expect(trigger(page)).toContainText('2/3')
  await box.locator('[data-logout]').click()
  await expect(box.locator('[data-description]')).not.toContainText('kuota AI harian bersama')
  await expect(trigger(page)).not.toContainText('2/3')
  expect(calls).toEqual([])
})

test('a temporary hold on the last credit can be checked without starting a new generation', async ({
  page,
}) => {
  const calls = await mockAI(page, { remaining: 1, initialHold: true })
  await page.goto('/dashboard/')
  await trigger(page).click()
  await signInAI(page)
  const box = account(page)
  await expect(box.locator('[data-description]')).toContainText('1 credit is on hold')
  await expect(trigger(page)).toContainText('0/3')
  await box.locator('[data-balance]').click()
  await expect(box.locator('[data-description]')).not.toContainText('on hold')
  await expect(trigger(page)).toContainText('1/3')
  expect(calls).toEqual([])
})

test('local expiry hides the last balance and never reloads Google automatically', async ({ page }) => {
  await page.clock.install()
  const calls = await mockAI(page, { expires: 30 })
  await page.goto('/dashboard/')
  await trigger(page).click()
  await signInAI(page)
  const box = account(page)
  await expect(box.locator('time')).toBeVisible()
  await page.clock.fastForward(35_000)
  await expect(box.getByRole('status')).toContainText('Your session expired')
  await expect(box.locator('time')).toBeHidden()
  await expect(box.locator('[data-login]')).toBeVisible()
  await expect(box.locator('iframe')).toHaveCount(0)
  expect(calls).toEqual([])
})
