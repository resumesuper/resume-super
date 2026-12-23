import { expect, test } from '@playwright/test'
import { mockAI, signInAI } from './ai-mock'
import type { Draft } from '../src/backup'

const query = 'Omnichannel order desk coordinator'

test('related professions use catalog choices without changing the job title or selected design', async ({
  page,
}) => {
  const calls = await mockAI(page)
  await page.goto('/dashboard/?studio=1&role=graphic-designer')
  const studio = page.locator('.studio')
  const search = studio.getByRole('searchbox')
  const suggest = studio.getByRole('button', { name: 'Suggest resume sections with AI' })
  await expect(suggest).toHaveCount(0)
  await studio.locator('[data-mode=looks]').click()
  await studio.locator('[data-style-id=atlas]').press('Enter')
  await studio.locator('[data-face]').selectOption('lora')
  await studio.locator('[data-swatch="#006f65"]').click()
  await studio.locator('[data-mode=jobs]').click()
  await search.fill('software developer')
  await expect(studio.locator('[data-job=software-engineer]')).toBeVisible()
  await expect(suggest).toHaveCount(0)
  await search.fill(query)
  await expect(studio.locator('[data-job=""]')).toBeVisible()
  await suggest.press('Enter')
  await studio.locator('[data-choice=setting]').selectOption('family')
  await signInAI(page)
  expect(calls).toEqual([])
  await expect(studio.locator('.ai-purpose')).toContainText('Your job title and design stay the same.')
  await studio.getByRole('button', { name: 'Suggest section order · 1 credit' }).press('Enter')
  const options = studio.locator('[data-structure]')
  await expect(options).toHaveCount(2)
  await expect(options.first()).toContainText('taking drink orders')
  await expect(studio.locator('.studio-caption')).toContainText('Graphic designer · Atlas')
  await studio.locator('[data-structure=barista]').press('Enter')
  await expect(studio.locator('.studio-caption')).toContainText('Barista sections · Atlas')
  await expect(studio.locator('.studio-paper .paper-role')).toHaveText('Graphic designer')
  await studio.locator('[data-guided]').press('Enter')
  await expect(page.locator('.interview [name=role]')).toHaveValue('Graphic designer')
  await page.locator('.interview').getByRole('button', { name: 'Back', exact: true }).click()
  await expect(studio.locator('[data-guided]')).toBeFocused()
  await expect(search).toHaveValue(query)
  await expect(studio.locator('.studio-caption')).toContainText('Barista sections · Atlas')
  await expect(suggest).toBeVisible()
  await expect(options).toHaveCount(0)
  await studio.locator('[data-finish]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'atlas')
  await expect(page.locator('#resume .role')).toHaveText('Graphic designer')
  const state = await page.context().storageState({ indexedDB: true })
  const drafts = state.origins
    .flatMap((o) => o.indexedDB ?? [])
    .flatMap((db) => db.stores)
    .find((s) => s.name === 'drafts')!.records
  expect(drafts).toHaveLength(1)
  const draft = drafts[0].value as Draft
  expect(draft.data.design).toMatchObject({ font: 'lora', color: '#006f65', template: 'atlas' })
  expect(draft.data.sections.map((s) => s.kind)).toEqual([
    'work',
    'language',
    'skills',
    'certificate',
    'school',
  ])
  expect(JSON.stringify(draft)).not.toMatch(/Omnichannel|taking drink orders|Barista/)
  expect(calls).toEqual([{ topic: 'orders', setting: 'family', language: 'en' }])
  await page.locator('.tabs [data-action=design]').click()
  await page.locator('[data-action=templates]:visible').first().click()
  await page.locator('[data-action=style-studio]').click()
  await expect(studio.locator('[data-style-id=atlas]')).toBeVisible()
  await expect(studio.locator('.ai-tool')).toHaveCount(0)
})

test('Indonesian role suggestions keep a fresh title blank on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  const calls = await mockAI(page)
  await page.goto('/dashboard/?studio=1')
  const studio = page.locator('.studio')
  const search = studio.getByRole('searchbox')
  await search.fill(query)
  await studio.getByRole('button', { name: 'Cari saran bagian CV dengan AI' }).click()
  await signInAI(page)
  await expect(studio.locator('.ai-purpose')).toContainText('Posisi dan desain CV Anda tetap sama.')
  await studio.getByRole('button', { name: 'Sarankan urutan bagian · 1 kredit', exact: true }).click()
  const choice = studio.locator('[data-structure=sales]')
  await choice.click()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(search).toHaveValue(query)
  const jobs = studio.locator('.studio-jobs')
  expect(await jobs.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await studio.locator('[data-finish]').click()
  await expect(page.locator('#resume .role')).toBeEmpty()
  expect(calls).toEqual([{ topic: 'orders', setting: 'work', language: 'id' }])
})

test('changing the search while waiting cancels any stale profession choices', async ({ page }) => {
  const calls = await mockAI(page, { delay: 600 })
  await page.goto('/dashboard/?studio=1')
  const studio = page.locator('.studio')
  const search = studio.getByRole('searchbox')
  await search.fill(query)
  await studio.getByRole('button', { name: 'Suggest resume sections with AI' }).click()
  await signInAI(page)
  await studio.getByRole('button', { name: 'Suggest section order · 1 credit' }).click()
  await expect.poll(() => calls.length).toBe(1)
  await search.fill('Teacher')
  await expect(studio.locator('[data-job=teacher]')).toBeVisible()
  await expect(studio.locator('.ai-tool')).toHaveCount(0)
  await expect(studio.locator('[data-structure]')).toHaveCount(0)
  await expect(studio.locator('.studio-caption')).toContainText('Classic')
})
