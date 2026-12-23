import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function openComparison(page: Page) {
  await page.locator('.review-btn').press('Enter')
  await page.locator('.job-checks summary').press('Enter')
  const entry = page.locator('dialog[open] [data-action=job-match]')
  await expect(entry).toBeVisible()
  await entry.press('Enter')
  const input = page.locator('#job-description')
  await expect(input).toBeFocused()
  return input
}

test('compare visible content by whole terms, return to Review, then leave with Escape', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.role').fill('Customer Service Assistant')
  await page.locator('[data-kind=skills] .body').fill('Cash handling, JavaScript, NoSQL, C++, Node.js, CI/CD')
  await page.locator('[data-kind=summary] .body').fill('Inventory management')
  await page.getByRole('button', { name: 'Hide Summary', exact: true }).click()
  await page.locator('.entry-head').first().hover()
  await page.getByRole('button', { name: 'Manage entry 1 in Work Experience' }).click()
  await page.getByText('Hide entry').click()
  await page.locator('[data-action=letter]:visible').first().click()
  await page.locator('.letter-body .field').fill('Bookkeeping')
  await page.locator('[data-action=letter]:visible').first().click()

  const input = await openComparison(page)
  await input.fill(
    'We need customer service, cash-handling, C++, C#, .NET, Node.js, CI/CD, Java, SQL, inventory management, Linear, bookkeeping, Olivia and cash-handling.',
  )
  await input.press('Control+Enter')
  await expect(page.locator('#job-summary')).toBeFocused()
  await expect(page.locator('#job-summary')).toHaveText(
    'Keyword matches on this device · 5 found · 8 not found',
  )
  await expect(page.locator('#job-found b')).toHaveText([
    'cash-handling',
    'customer service',
    'C++',
    'Node.js',
    'CI/CD',
  ])
  expect(await page.locator('#job-missing b').allTextContents()).toEqual(
    expect.arrayContaining([
      'C#',
      '.NET',
      'Java',
      'SQL',
      'inventory management',
      'Linear',
      'bookkeeping',
      'Olivia',
    ]),
  )
  await expect(page.locator('#job-found li').filter({ hasText: 'customer service' })).toContainText(
    'Job title',
  )
  await page.locator('#job-back').press('Enter')
  const entry = page.locator('dialog[open] [data-action=job-match]')
  await expect(entry).toBeFocused()
  await entry.press('Enter')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('')
  await expect(page.locator('#job-results')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#job-match')).toHaveCount(0)
  await expect(page.locator('.review-btn')).toBeFocused()
})

test('pasted text stays local and out of the draft, backups, logs and requests', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Sam Rivera')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const input = await openComparison(page)
  const requests: string[] = []
  const leaks: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  page.on('console', (message) => {
    if (message.text().includes('Zephyr')) leaks.push(message.type())
  })
  for (const [text, message] of [
    ['the and for', 'Paste a few duties'],
    ['a'.repeat(30_001), '30,000'],
  ]) {
    await input.fill(text)
    await page.locator('#job-compare').click()
    await expect(page.locator('#job-error')).toContainText(message)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  }
  await input.fill('Zephyr <img src="https://example.org/Zephyr"> event planning and first aid')
  await page.locator('#job-compare').click()
  await expect(page.locator('#job-missing b')).toHaveText(['event planning', 'first aid', 'Zephyr'])
  await expect(page.locator('#job-match img')).toHaveCount(0)
  await input.fill('Venue booking')
  await expect(page.locator('#job-results')).toBeHidden()
  await expect(page.locator('#job-missing li')).toHaveCount(0)
  await page.locator('#job-compare').click()
  await page.locator('#job-done').click()
  await expect(page.locator('.review-btn')).toBeFocused()
  expect(requests).toEqual([])
  expect(leaks).toEqual([])
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toMatch(
    /Zephyr|Venue booking/,
  )
  await page.locator('#status').click()
  await page.locator('dialog[open] [data-action=backup]').click()
  const download = page.waitForEvent('download')
  await page.locator('dialog[open] [data-action=save-json]').click()
  const json = await readFile(await (await download).path(), 'utf8')
  expect(json).toContain('Sam Rivera')
  expect(json).not.toMatch(/Zephyr|Venue booking/)
})

test.describe('Indonesian phone comparison', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } })
  test('matches skill phrases without translating the pasted words or overflowing', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/editor/?example=1')
    await page.locator('[data-kind=skills] .body').fill('Layanan pelanggan, Excel')
    await page.locator('.review-btn').tap()
    await page.locator('.job-checks summary').tap()
    await page.locator('dialog[open] [data-action=job-match]').tap()
    await page
      .getByLabel('Deskripsi pekerjaan', { exact: true })
      .fill('Dibutuhkan pengalaman layanan pelanggan, Excel, pengolahan data dan bahasa Inggris.')
    await page.locator('#job-compare').tap()
    await expect(page.locator('#job-summary')).toHaveText(
      'Kata kunci di perangkat ini · 2 ditemukan · 2 belum ditemukan',
    )
    await expect(page.locator('#job-found b')).toHaveText(['layanan pelanggan', 'Excel'])
    await expect(page.locator('#job-missing b')).toHaveText(['pengolahan data', 'bahasa Inggris'])
    expect(
      await page.locator('#job-match').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1)
    await page.locator('#job-done').tap()
    await expect(page.locator('#job-match')).toHaveCount(0)
  })
})
