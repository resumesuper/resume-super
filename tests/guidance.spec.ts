import { expect, test } from '@playwright/test'

test('first-job guidance stays outside the resume and incomplete entries lead to the right field', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  const guide = page.locator('#guide-text')
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(guide).toContainText('name')
  await page.keyboard.type('Sam Rivera')
  await page.keyboard.press('Tab')
  await expect(guide).toContainText('Receptionist')
  await page.locator('.email').focus()
  await expect(guide).toContainText('email')
  await page.keyboard.type('sam@example.com')
  await page.locator('[data-kind=school] .dates').focus()
  await expect(guide).toContainText('graduation year')
  await page.keyboard.type('2025')
  const title = page.locator('[data-kind=project] .title')
  await title.focus()
  await expect(guide).toContainText('class project')
  await page.locator('[data-kind=project] .body').fill('Organized an event.')
  await page.locator('[data-kind=skills] .body').focus()
  await expect(guide).toContainText('languages')
  await page.locator('.review-btn').click()
  await expect(page.locator('.issue')).toHaveCount(3)
  await page.locator('.issue').filter({ hasText: 'Projects' }).click()
  await expect(title).toBeFocused()
  await page.keyboard.type('Campus event')
  await page.locator('.review-btn').click()
  await page.getByText('Name the school').click()
  await expect(page.locator('[data-kind=school] .subtitle')).toBeFocused()
  await page.keyboard.type('Central College')
  await page.locator('.review-btn').click()
  await page.locator('[data-action=plain-text]').click()
  const text = page.locator('.reading')
  await expect(text).toContainText('Campus event')
  await expect(text).not.toContainText('Receptionist')
  await expect(text).not.toContainText('Expected 2027')
})

test('repeated jobs have distinct labels and review targets, including after hiding one', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const work = page.locator('[data-kind=work]')
  await expect(page.locator('.fullName')).toBeFocused()
  await page.locator('.fullName').fill('Sam Rivera')
  await page.locator('.phone').fill('+1 555 0100')
  await work.locator('.title').fill('Assistant')
  await work.locator('.subtitle').fill('Exhibit Hall')
  await work.locator('.dates').fill('2023 –')
  await work.locator('.entry-head').hover()
  await page.getByRole('button', { name: 'Manage entry 1 in Work Experience' }).click()
  await page.getByText('Duplicate entry').click()
  const second = page.getByRole('textbox', { name: 'Dates, Work Experience, entry 2' })
  await second.fill('2025 – 2022')
  await expect(work.locator('.bullet .body').last()).toHaveAccessibleName(
    /bullet 1 in Work Experience, entry 2/,
  )
  await page.locator('.review-btn').click()
  await expect(page.locator('.issue')).toHaveCount(2)
  await page.locator('.issue').filter({ hasText: 'Entry 2' }).click()
  await expect(second).toBeFocused()
  await page.keyboard.type('2025 – Present')
  await work.locator('.entry-head').first().hover()
  await page.getByRole('button', { name: 'Manage entry 1 in Work Experience' }).click()
  await page.getByText('Hide entry').click()
  await page.locator('.review-btn').click()
  await expect(page.getByText(/No missing details/)).toBeVisible()
})

test('review flags malformed contact fields and accepts a bare portfolio domain', async ({ page }) => {
  await page.goto('/editor/?example=1')
  await page.locator('.website').fill('ftp://portfolio.example.com')
  await page.locator('.email').fill('sam@example..com')
  await page.locator('.phone').fill('ext.')
  await page.locator('.review-btn').click()
  await expect(page.locator('.issue')).toHaveCount(3)
  await page.getByText('Check the website').click()
  await expect(page.locator('.website')).toBeFocused()
  await page.locator('.website').fill('portfolio.example.com/work?year=2025')
  await page.locator('.email').fill('sam+events@example.com')
  await page.locator('.phone').fill('')
  await page.locator('.review-btn').click()
  await expect(page.getByText(/No missing details/)).toBeVisible()
})

test('Design names each slider and Preview exposes reading text instead of editing controls', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  const resume = page.getByRole('article', { name: 'Editable resume' })
  const title = resume.getByRole('textbox', { name: 'Position held, Work Experience, entry 1' })
  await expect(title).toBeEditable()
  await page.locator('[data-action=design]').click()
  for (const name of ['Font size', 'Section spacing', 'Page margins']) {
    await expect(page.getByRole('slider', { name, exact: true })).toBeVisible()
  }
  await page.locator('#preview').click()
  const preview = page.getByRole('article', { name: 'Resume preview' })
  await expect(preview.getByRole('textbox')).toHaveCount(0)
  await expect(preview).toMatchAriaSnapshot(`
    - article "Resume preview":
      - text: /Olivia Bennett/
  `)
  await page.keyboard.press('Escape')
  await expect(title).toBeEditable()
  await expect(resume.getByRole('textbox', { name: /bullet 1 in Work Experience, entry 1/ })).toHaveAttribute(
    'aria-multiline',
    'true',
  )
})
