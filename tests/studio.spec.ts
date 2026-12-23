import { test, expect, type Page } from '@playwright/test'
import { templates } from '../src/catalog'
import { collections } from '../src/template-collections'
import { professions, forRole } from '../src/professions'
import type { Draft } from '../src/backup'

async function documents(page: Page) {
  const state = await page.context().storageState({ indexedDB: true })
  const store = state.origins
    .flatMap((o) => o.indexedDB ?? [])
    .flatMap((db) => db.stores)
    .find((s) => s.name === 'drafts')
  return store?.records.map((row) => row.value as Draft) ?? []
}
const action = (page: Page, key: string) => page.locator(`[data-action="${key}"]:visible`).first()

async function expectCardsVisible(page: Page) {
  const samples = page.locator('.studio-grid button')
  await expect
    .poll(() =>
      samples.evaluateAll(
        (cards) =>
          cards.length > 0 &&
          cards.every((card) => {
            const frame = card.getBoundingClientRect()
            const sample = card.querySelector('.studio-sample')!.getBoundingClientRect()
            const caption = card.querySelector('.studio-card-name')!.getBoundingClientRect()
            return (
              sample.width >= 116 &&
              sample.height >= 76 &&
              caption.height >= 40 &&
              caption.bottom <= frame.bottom + 1 &&
              sample.bottom <= caption.top + 1
            )
          }),
      ),
    )
    .toBe(true)
}

test('profession starts have unique localized titles, useful prompts and real layouts', () => {
  expect(templates).toHaveLength(103)
  expect(new Set(templates.map((t) => t.id)).size).toBe(103)
  expect(professions.length).toBeGreaterThanOrEqual(63)
  expect(new Set(professions.map((j) => j.field)).size).toBe(12)
  expect(new Set(professions.map((j) => j.slug)).size).toBe(professions.length)
  for (const job of professions) {
    expect(forRole(job.en)).toBe(job)
    expect(forRole(job.id)).toBe(job)
    expect(templates.some((t) => t.id === job.template)).toBe(true)
    expect(job.ask).toMatch(/\?/)
    expect(job.tanya).toMatch(/\?/)
    expect(job.field.order).toContain('work')
  }
})

test('keyboard focus lands on a choice and browsing collections leaves the chosen design intact', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  await page.goto('/dashboard/')
  const launch = action(page, 'studio')
  await launch.press('Enter')
  const studio = page.getByRole('dialog', { name: 'Template studio' })
  const mode = studio.locator('[data-mode=jobs]')
  await expect(mode).toBeFocused()
  await expect(studio.getByRole('heading')).not.toHaveAttribute('tabindex', /.+/)
  await page.keyboard.press(tab)
  await expect(studio.locator('[data-mode=looks]')).toBeFocused()
  await page.keyboard.press('Enter')
  const collection = studio.getByRole('combobox', { name: 'Collection' })
  await expect(studio.locator('[data-count]')).toHaveText('(103)')
  await expectCardsVisible(page)
  const cards = studio.locator('[data-style-id]')
  for (const group of collections) {
    await collection.selectOption(group.id)
    await expect(studio.locator('[data-count]')).toHaveText(`(${group.templates.length})`)
    await expect(cards).toHaveCount(group.templates.length)
    expect(await cards.evaluateAll((items) => items.map((item) => item.dataset.styleId))).toEqual(
      group.templates,
    )
  }
  await collection.selectOption('two')
  await expect(cards).toHaveCount(42)
  await expect(cards.first()).toContainText('Two columns')
  await expect(studio.locator('.studio-caption')).toContainText('Classic')
  await expect(studio.locator('.studio-grid [tabindex="0"]')).toHaveCount(1)
  const palette = studio.getByRole('group', { name: 'Accent color' })
  await expect(palette.locator('button[tabindex="0"]')).toHaveCount(1)
  await palette.locator('[aria-pressed=true]').press('ArrowRight')
  await expect(palette.getByRole('button', { name: 'Teal' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(palette.getByRole('button', { name: 'Teal' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press(tab)
  // Firefox can give a scrollable grid its own stop.
  if (await studio.locator('.studio-grid:focus').count()) await page.keyboard.press(tab)
  await expect(cards.first()).toBeFocused()
  const choice = studio.locator('[data-style-id=atlas]')
  await choice.press('Enter')
  await expect(choice.locator('svg')).toBeVisible()
  await collection.selectOption('one')
  await expect(cards).toHaveCount(61)
  await expect(studio.locator('.studio-caption')).toContainText('Atlas')
  await collection.selectOption('')
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(choice).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(launch).toBeFocused()
  expect(await documents(page)).toHaveLength(0)
})

test('a law student can compare designs, return from guidance and start with only their own details', async ({
  page,
}) => {
  const urls: string[] = []
  page.on('request', (r) => urls.push(r.url()))
  await page.goto('/dashboard/')
  const studio = page.locator('.studio')
  await action(page, 'studio').press('Enter')
  await expect(studio.locator('[data-job]')).toHaveCount(professions.length + 1)
  const search = studio.getByRole('searchbox')
  await search.fill('law student')
  const student = studio.locator('[data-job=law-student]')
  await student.press('Enter')
  await expect(studio.locator('.studio-caption')).toContainText('Law student · Counsel')
  await expect(studio.locator('.studio-caption')).toContainText('Legal experience')
  await studio.locator('[data-mode=looks]').press('Enter')
  await expect(studio.locator('[data-style-id]')).toHaveCount(templates.length)
  await studio.locator('[data-collection]').selectOption('creative')
  await studio.locator('[data-style-id=poster]').press('Enter')
  await studio.locator('[data-face]').selectOption('lora')
  await studio.locator('[data-swatch="#006f65"]').click()
  await expect(studio.locator('.paper-preview')).toHaveAttribute('data-layout', 'poster')
  await studio.locator('[data-guided]').press('Enter')
  const role = page.locator('.interview [name=role]')
  await expect(role).toHaveValue('Law student')
  await page.locator('.interview').getByRole('button', { name: 'Back', exact: true }).press('Enter')
  await expect(studio.locator('[data-guided]')).toBeFocused()
  await expect(studio.locator('[data-collection]')).toHaveValue('creative')
  await expect(studio.locator('[data-face]')).toHaveValue('lora')
  await expect(studio.locator('.studio-caption')).toContainText('Law student · Poster')
  expect(await documents(page)).toHaveLength(0)
  await studio.locator('[data-finish]').press('Enter')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'poster')
  await expect(page.locator('#resume .fullName')).toBeEmpty()
  const [draft] = await documents(page)
  expect(draft.data.design).toMatchObject({ font: 'lora', color: '#006f65', template: 'poster' })
  expect(draft.data.profile.role).toBe('Law student')
  expect(draft.data.sections.map((s) => s.label)).toEqual([
    'Education',
    'Legal experience',
    'Certifications',
    'Languages',
    'Skills',
  ])
  expect(draft.data.sections.every((s) => s.entries.every((e) => !e.title && !e.lines.join('')))).toBe(true)
  const line = page.locator('#resume [data-kind=work] .bullet .body').first()
  await line.fill('Sorted files.')
  await line.press('F1')
  await page.locator('#writing-help').getByRole('button', { name: 'Action verbs' }).click()
  await expect(page.locator('#coach-example')).toContainText('What legal question did you research')
  expect(urls.every((url) => url.startsWith(new URL(page.url()).origin + '/'))).toBe(true)
  expect(urls.join(' ')).not.toMatch(/law.student|sorted.files|Olivia|sample\.jpg|\/previews\//i)
})

test('style changes on a personal resume preview cleanly, cancel and undo together', async ({ page }) => {
  await page.goto('/dashboard/?studio=1&role=graphic-designer')
  await expect(page.locator('[data-job=graphic-designer]')).toBeFocused()
  await expect(page.locator('.studio-caption')).toContainText('Graphic designer · Poster')
  await page.locator('.studio [data-finish]').click()
  const name = page.locator('#resume .fullName')
  await name.fill('Ari Sage')
  await page.locator('.tabs [data-action=design]').click()
  for (const apply of [false, true]) {
    await action(page, 'templates').click()
    await action(page, 'style-studio').click()
    await expect(page.locator('[data-style-id=poster]')).toBeFocused()
    await expect(page.locator('.studio .paper-name')).toHaveText('Ari Sage')
    await page.locator('[data-style-id=canvas]').click()
    await page.locator('[data-face]').selectOption('dm')
    if (!apply) await page.keyboard.press('Escape')
    else await page.locator('.studio [data-finish]').click()
    await expect(page.locator('.studio')).toHaveCount(0)
    await expect(page.locator('#resume')).toHaveAttribute('data-template', apply ? 'canvas' : 'poster')
  }
  await action(page, 'undo').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'poster')
  await expect(name).toHaveText('Ari Sage')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'poster')
  await expect(page.locator('.section-name').first()).toHaveText('Selected work')
})

test('letter designs use letter guides, skip column filters and return to their launcher', async ({
  page,
}) => {
  await page.goto('/dashboard/')
  await action(page, 'new-letter').click()
  await action(page, 'blank-letter').click()
  await page.locator('.tabs [data-action=design]').click()
  await action(page, 'templates').click()
  const launcher = action(page, 'style-studio')
  await launcher.press('Enter')
  await expect(page.locator('.studio [data-style-id=classic]')).toBeFocused()
  await expect(page.locator('.studio [data-collection] option[value=two]')).toHaveCount(0)
  await page.locator('.studio [data-collection]').selectOption('formal')
  const design = page.locator('[data-style-id=counsel]')
  await expect(design.locator('img')).toHaveAttribute('src', '/layouts/letter-counsel.svg')
  await expect(design).not.toContainText('column')
  await page.locator('.studio [data-return]').press('Enter')
  await expect(launcher).toBeFocused()
})

test('profile styling creates an independent application without changing its source', async ({ page }) => {
  await page.goto('/dashboard/?profile=1')
  await page.locator('.career [data-blank]').click()
  await page.locator('#resume .fullName').fill('Mika Ahn')
  await action(page, 'library').click()
  await expect(page.locator('.desk-source')).toHaveText('Source resume')
  const [before] = await documents(page)
  await action(page, 'profile').click()
  await page.locator('.career [data-role]').fill('Events assistant')
  await page.locator('.career [data-design]').click()
  await expect(page.locator('[data-style-id=classic]')).toBeFocused()
  await page.locator('.studio [data-return]').press('Enter')
  await expect(page.locator('.career [data-design]')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('[data-style-id=host]').click()
  await page.locator('.studio [data-finish]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'host')
  await expect(page.locator('#resume .role')).toHaveText('Events assistant')
  const after = await documents(page)
  expect(after).toHaveLength(2)
  expect(after.find((d) => d.id === before.id)).toEqual(before)
  await action(page, 'library').click()
  await action(page, 'profile').click()
  await expect(page.locator('.career [data-role]')).toHaveValue('')
})

test('small screens can filter, use arrow keys, cancel and open a localized role safely', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/?studio=1')
  const studio = page.locator('.studio')
  await expect(studio.getByRole('heading')).toHaveText('Studio templat')
  await studio.locator('.studio-filter select').selectOption({ label: 'Teknologi' })
  const first = studio.locator('[data-job=software-engineer]')
  await first.press('ArrowDown')
  await expect(studio.locator('[data-job=data-engineer]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(studio.locator('.studio-caption')).toContainText('Insinyur data · Atlas')
  const preview = studio.locator('.studio-sheet')
  const before = (await preview.boundingBox())!
  await preview.click()
  await expect(studio.locator('.studio-tools')).toBeHidden()
  expect((await preview.boundingBox())!.width).toBeGreaterThan(before.width)
  await page.keyboard.press('Escape')
  await expect(studio.locator('.studio-tools')).toBeVisible()
  await studio.locator('[data-mode=looks]').click()
  const collection = studio.getByRole('combobox', { name: 'Koleksi' })
  await collection.selectOption({ label: 'Kreatif' })
  await expectCardsVisible(page)
  const cards = studio.locator('[data-style-id]')
  await cards.first().press('ArrowDown')
  await expect(cards.nth(2)).toBeFocused()
  await expect(cards.nth(2)).toContainText('Satu kolom')
  await page.setViewportSize({ width: 640, height: 620 })
  await expect(cards.nth(2)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(cards.nth(5)).toBeFocused()
  await collection.selectOption('')
  for (const width of [320, 390, 699, 701, 820]) {
    await page.setViewportSize({ width, height: 620 })
    await expectCardsVisible(page)
    expect(
      await studio.evaluate((el) =>
        [
          el,
          ...el.querySelectorAll('.studio-actions,.studio-main,.studio-tools,.studio-looks,.studio-grid'),
        ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    ).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(studio).toHaveCount(0)
  await expect(action(page, 'studio')).toBeFocused()
  expect(await documents(page)).toHaveLength(0)
  await page.goto('/dashboard/?studio=1&role=software-engineer')
  await studio.locator('[data-finish]').click()
  await expect(page.locator('#resume .role')).toHaveText('Insinyur perangkat lunak')
  await expect(page.locator('.section-name').first()).toHaveText('Keahlian teknis')
})
