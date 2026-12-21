import { expect, test, type Page } from '@playwright/test'

async function open(page: Page) {
  // Review is static HTML. Wait for the current document and its language
  // to load before sending a keyboard event to the toolbar.
  await expect(page.locator('#resume .fullName')).toBeVisible()
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=opportunities]').press('Enter')
  const dialog = page.locator('#opportunities')
  await expect(dialog.locator('textarea').first()).toBeFocused()
  return dialog
}

test('postings count once, quote both languages and surface one visible line without contacting a service', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = page.locator('#resume [data-kind=work] .bullet .body').first()
  const text = 'Menerima pesanan melalui WhatsApp.'
  await line.fill(text)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const dialog = await open(page)
  // WebKit can focus the dialog before fetching its self-hosted font.
  // Observe every request from the first posting edit through comparison.
  await page.evaluate(() => document.fonts.ready)
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await dialog
    .getByLabel('Posting A')
    .fill('Order processing required. Order processing required. SQL preferred.')
  const b = dialog.getByLabel('Posting B')
  await b.fill('Menerima pesanan diutamakan. SQL wajib.')
  await b.press('Control+Enter')
  const output = dialog.locator('#opportunity-results')
  await expect(output.locator('h3')).toBeFocused()
  await expect(output.locator('blockquote')).toHaveText(text)
  const orders = output.locator('details').filter({ hasText: 'Order processing' })
  await expect(orders.locator('small')).toHaveText('2 of 2')
  await expect(orders.locator('[data-level]')).toHaveText(['A Required', 'B Preferred'])
  await orders.locator('summary').press('Enter')
  await expect(orders.locator('.opportunity-source')).toHaveCount(2)
  await expect(orders.locator('.opportunity-source').last()).toContainText('Menerima pesanan diutamakan.')
  await dialog.getByRole('button', { name: 'Add posting C' }).press('Enter')
  await expect(output).toBeEmpty()
  const c = dialog.getByLabel('Posting C')
  await expect(c).toBeFocused()
  await c.fill('SQL not required. Zephyr <img src="https://example.org/tracker">')
  await c.press('Control+Enter')
  await expect(orders.locator('small')).toHaveText('2 of 3')
  await expect(orders.locator('[data-level=absent]')).toHaveText('C Not found')
  await expect(output.locator('details').filter({ hasText: 'SQL' }).locator('[data-level]')).toHaveText([
    'A Preferred',
    'B Required',
    'C Negated',
  ])
  await expect(dialog.locator('img')).toHaveCount(0)
  expect(requests).toEqual([])
  await dialog.getByRole('button', { name: 'Back to review' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.job-checks')).toHaveJSProperty('open', true)
  await expect(page.locator('dialog[open] [data-action=opportunities]')).toBeFocused()
  await page.locator('dialog[open] [data-action=opportunities]').click()
  await expect(dialog.getByLabel('Posting A')).toHaveValue('')
  await expect(output).toBeEmpty()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(line).toHaveText(text)
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain('Zephyr')
})

test('identical postings are rejected and titles, hidden lines and denied experience stay out of examples', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('#resume .role').fill('SQL Developer')
  await page.locator('#resume [data-kind=work] .bullet .body').first().fill('I have never used SQL.')
  await page.locator('#resume [data-kind=skills] .body').fill('SQL queries')
  await page.getByRole('button', { name: 'Hide Skills', exact: true }).click()
  const dialog = await open(page)
  await dialog.getByLabel('Posting A').fill('SQL required.')
  const b = dialog.getByLabel('Posting B')
  await b.fill('sql   REQUIRED.')
  await dialog.locator('[data-compare]').click()
  await expect(dialog.getByRole('alert')).toContainText('repeated')
  await expect(b).toBeFocused()
  await b.fill('SQL preferred. SQL required.')
  await b.press('Control+Enter')
  await expect(dialog.locator('[data-level=mixed]')).toHaveText('B Mixed')
  await b.fill('SQL preferred.')
  await b.press('Control+Enter')
  await expect(dialog.locator('#opportunity-results')).toContainText('No clear example')
  await expect(dialog.locator('blockquote')).toHaveCount(0)
  const cached = await dialog.evaluate((root) => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    return [
      Array.from(root.querySelectorAll('textarea'), (field) => field.value),
      root.querySelector('#opportunity-results')?.textContent,
    ]
  })
  expect(cached).toEqual([['', '', ''], ''])
  await expect(dialog).toHaveCount(0)
})

test('Indonesian comparison can remove the third posting on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?example=1')
  const dialog = await open(page)
  await dialog.getByLabel('Lowongan A').fill('Layanan pelanggan wajib.')
  await dialog.getByLabel('Lowongan B').fill('Customer service preferred.')
  await dialog.locator('[data-third]').click()
  const third = dialog.getByLabel('Lowongan C')
  await third.fill('Layanan pelanggan.')
  await dialog.locator('[data-compare]').click()
  await expect(dialog.locator('[data-level]')).toHaveText(['A Wajib', 'B Diutamakan', 'C Belum jelas'])
  await dialog.locator('summary').click()
  expect(await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1)
  await dialog.locator('[data-third]').click()
  await expect(third).toBeHidden()
  await expect(third).toHaveValue('')
  await expect(dialog.locator('#opportunity-results')).toBeEmpty()
})
