import { test, expect } from '@playwright/test'

test('import uses only the approved public endpoint and renders inert text after explicit acceptance', async ({
  page,
}) => {
  const sent: string[] = []
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:4180)/, async (route) => {
    sent.push(route.request().url())
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        title: 'Clerk',
        id: 76543,
        content:
          '&lt;p&gt;Handle orders.&lt;/p&gt;&lt;img src=&quot;https://example.org/pixel&quot;&gt;&lt;script&gt;invalid()&lt;/script&gt;',
      },
    })
  })
  await page.goto('/editor/?example=1')
  await page.locator('.review-btn').click()
  await page.locator('dialog[open] [data-action=job-match]').click()
  const old = page.locator('#job-description')
  await old.fill('Original text')
  await page.getByRole('button', { name: 'Import Greenhouse link' }).click()
  const url = page.getByLabel('Public job link')
  const load = page.getByRole('button', { name: 'Load job' })
  for (const value of [
    'https://example.org/jobs/76543',
    'https://boards.greenhouse.io.example.com/board/jobs/76543',
    'https://boards.greenhouse.io/board%2fdata/jobs/76543',
    'https://boards.greenhouse.io/board/jobs/76543/extra',
  ]) {
    await url.fill(value)
    await load.click()
    await expect(page.locator('.job-import .ai-status')).toContainText('public Greenhouse')
  }
  expect(sent).toEqual([])
  await url.fill('https://boards.greenhouse.io/demo/jobs/76543?utm_medium=remove#tracking')
  await load.click()
  await expect(page.locator('.job-import textarea')).toHaveValue('Clerk\nHandle orders.')
  await expect(old).toHaveValue('Original text')
  await page.locator('.job-import textarea').fill('Reviewed posting.')
  await url.press('Enter')
  await page.getByRole('button', { name: 'Use this posting' }).click()
  await expect(old).toHaveValue('Reviewed posting.')
  expect(sent).toEqual(['https://boards-api.greenhouse.io/v1/boards/demo/jobs/76543'])
})
