import { expect, test, type Page } from '@playwright/test'
import type { Draft } from '../src/backup'
import { isColumns, templates } from '../src/catalog'

async function drafts(page: Page) {
  const state = await page.context().storageState({ indexedDB: true })
  return state.origins
    .flatMap((origin) => origin.indexedDB ?? [])
    .flatMap((db) => db.stores)
    .filter((store) => store.name === 'drafts')
    .flatMap((store) => store.records.map((record) => record.value as Draft))
}

async function blankStart(page: Page, template: string) {
  const paper = page.locator('#resume')
  await expect(paper).toHaveAttribute('data-template', template)
  await expect(paper.locator('.part')).not.toHaveCount(0)
  await expect.poll(async () => (await drafts(page)).length).toBe(1)
  const [draft] = await drafts(page)
  expect(draft.sample).toBeFalsy()
  expect(draft.data.design.template).toBe(template)
  expect(draft.data.photo).toBe('')
  expect(Object.values(draft.data.profile).every((value) => value === '')).toBe(true)
  for (const section of draft.data.sections) {
    expect(section.entries).toHaveLength(1)
    const [entry] = section.entries
    expect(entry.image).toBeUndefined()
    expect([entry.title, entry.subtitle, entry.location, entry.dates, ...entry.lines].join('')).toBe('')
  }
  return draft.data.sections.map((section) => section.label)
}

test('field links open seven matching designs and preserve the chosen design into a neutral start', async ({
  page,
}) => {
  const gallery = page.locator('#gallery')
  for (const field of [
    'editorial',
    'portfolio',
    'executive',
    'international',
    'entertainment',
    'engineering',
    'community',
    'craft',
    'academic',
  ]) {
    await page.goto('/#' + field)
    const group = templates.filter((item) => item.family === field)
    expect(group).toHaveLength(7)
    await expect(page.locator(`[data-filter="${field}"]`)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#templates h2 .field-intro')).toContainText(new RegExp(field, 'i'))
    await expect(gallery.locator('li h3')).toHaveText(group.map((item) => item.name))
    await page.locator('.gallery-layout').selectOption('columns')
    await expect(gallery.locator('li h3')).toHaveText(
      group.filter((item) => isColumns(item.id)).map((item) => item.name),
    )
  }
  await page.locator('.gallery-layout').selectOption('single')
  await gallery.getByRole('button', { name: 'Preview Codex' }).press('Enter')
  await expect(page.locator('#preview img')).toHaveAttribute('src', '/previews/codex.webp')
  await page.keyboard.press('Escape')
  await gallery.locator('a[href="/editor/?template=codex"]').press('Enter')
  await expect(page.locator('.start-summary img')).toHaveAttribute('src', '/layouts/codex.svg')
  expect(await drafts(page)).toHaveLength(0)
  await page.locator('[data-action=start-skip]').press('Enter')
  expect(await blankStart(page, 'codex')).toEqual([
    'Education',
    'Publications',
    'Research and teaching',
    'Grants and honors',
    'Methods',
  ])
  const publication = page.locator('#resume [data-kind=project]')
  await expect(publication.locator('.title')).toHaveAttribute('data-hint', 'Publication title')
  await expect(publication.locator('.location')).toHaveAttribute('data-hint', 'Authors')
  await expect(publication.locator('.location')).toHaveAccessibleName('Authors, Publications, entry 1')
  await publication.locator('.section-name').fill('Personal projects')
  await publication.locator('.title').focus()
  await expect(publication.locator('.title')).toHaveAttribute('data-hint', 'Title')
  await expect(publication.locator('.location')).toHaveAccessibleName('Location, Personal projects, entry 1')
  await expect(publication.locator('[data-action=entry-menu]')).toHaveAccessibleName(
    'Manage entry 1 in Personal projects',
  )
})

test('dashboard filters combine and previewing another field keeps personal sections and content intact', async ({
  page,
}) => {
  await page.goto('/dashboard/')
  const dashboard = page.locator('#dashboard')
  await dashboard.getByRole('combobox', { name: 'Template field' }).selectOption('editorial')
  const choices = dashboard.locator('.desk-rail [data-template]')
  await expect(choices).toHaveCount(7)
  await dashboard.locator('[data-columns=two]').press('Enter')
  await expect(choices.locator('b')).toHaveText(['Gazette', 'Almanac', 'Letterpress'])
  await choices.filter({ hasText: 'Gazette' }).press('Enter')
  await page.locator('[data-action=start-skip]').press('Enter')
  const paper = page.locator('#resume')
  const name = 'Vela Quillstone'
  const story = 'The last night train'
  await paper.locator('.fullName').fill(name)
  await paper.locator('[data-kind=project] .title').fill(story)
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const [before] = await drafts(page)
  await page.locator('.tabs [data-action=design]').click()
  await page.locator('[data-action=templates]').press('Enter')
  const picker = page.locator('dialog[open]')
  const items = picker.locator('.template-card:visible')
  await picker.getByRole('combobox', { name: 'Template field' }).selectOption('academic')
  await expect(items).toHaveCount(7)
  const search = picker.getByRole('searchbox')
  await search.fill('MERIDIAN')
  await expect(items).toHaveCount(1)
  await items.focus()
  await expect(picker.locator('.template-sample [data-layout=meridian] .paper-name')).toHaveText(name)
  // An applicant's text in a rendered preview must never become a search index.
  await search.fill(name)
  await expect(items).toHaveCount(0)
  await expect(picker.locator('[role=status]')).toHaveText('No matches')
  await expect(picker.locator('.template-sample .paper-thumb')).toHaveCount(0)
  await search.fill('meridian')
  await expect(picker.locator('.template-sample [data-layout=meridian] .paper-name')).toHaveText(name)
  await items.press('Enter')
  await expect(paper).toHaveAttribute('data-template', 'meridian')
  await expect(paper.locator('[data-kind=project] .section-name')).toHaveText('Selected stories')
  await expect(paper.locator('[data-kind=project] .title')).toHaveText(story)
  await page.keyboard.press('Escape')
  await expect(paper).toHaveAttribute('data-template', 'gazette')
  expect(await drafts(page)).toEqual([before])
})

test('Guide me keeps a school project out of Board service when starting with an executive design', async ({
  page,
}) => {
  await page.goto('/dashboard/')
  await page.locator('#dashboard [data-action=studio]').press('Enter')
  const studio = page.locator('.studio')
  await studio.locator('[data-mode=looks]').press('Enter')
  await studio.locator('[data-collection]').selectOption('executive')
  await studio.locator('[data-style-id=summit]').press('Enter')
  await expect(studio.locator('.paper-preview')).toContainText('Board service')
  await studio.locator('[data-guided]').press('Enter')
  const guide = page.locator('.interview')
  const next = () => guide.locator('button[type=submit]').click()
  await next()
  await guide.locator('[data-path=project]').click()
  await guide.locator('[name=tasks]').fill('I designed a robot for a school competition.')
  await next()
  await next() // Keep original words.
  await guide.locator('[name=title]').fill('Robotics club')
  await next()
  await expect(guide.locator('.paper-section[data-kind=project] .paper-label')).toHaveText('Projects')
  await next()
  await next() // Skip education.
  await next() // Skip skills.
  await guide.locator('[name=fullName]').fill('Ola Beck')
  await next()
  await guide.getByRole('button', { name: 'Create resume' }).click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'summit')
  const [stored] = await drafts(page)
  const project = stored.data.sections.find((section) => section.kind === 'project')!
  expect(project.label).toBe('Projects')
  expect(project.entries[0].title).toBe('Robotics club')
  expect(stored.data.sections.map((section) => section.label)).toContain('Work Experience')
})

test.describe('Indonesian specialty picker on a small phone', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, reducedMotion: 'reduce' })

  test('an applicant can change field and start with localized empty credits', async ({ page }) => {
    const examples: string[] = []
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname
      if (path.startsWith('/previews/') || path === '/sample.jpg') examples.push(path)
    })
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/editor/?template=kyoto')
    await expect(page.locator('.start-summary img')).toHaveAttribute('src', '/layouts/id/kyoto.svg')
    await page.locator('[data-action=browse-start]').tap()
    const picker = page.locator('dialog[open]')
    await picker.getByRole('combobox', { name: 'Bidang templat' }).selectOption('entertainment')
    await expect(picker.locator('.template-card:visible')).toHaveCount(7)
    await picker.getByRole('searchbox', { name: 'Cari templat' }).fill('Marquee')
    const card = picker.locator('.template-card:visible')
    await expect(card).toHaveCount(1)
    await expect(card.locator('img')).toHaveAttribute('src', '/layouts/id/marquee.svg')
    expect(await picker.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth + 1)).toBe(true)
    await card.tap()
    await expect(picker.locator('#start-design')).toHaveText('Marquee')
    await picker.locator('[data-action=start-skip]').tap()
    const headings = await blankStart(page, 'marquee')
    expect(headings).toContain('Kredit produksi')
    expect(headings).toContain('Pelatihan')
    const credits = page.locator('#resume [data-kind=project]')
    await expect(credits.locator('.title')).toHaveAttribute('data-hint', 'Produksi')
    await expect(credits.locator('.subtitle')).toHaveAttribute('data-hint', 'Peran atau kredit')
    expect(examples).toEqual([])
  })
})

const starters = [
  {
    field: 'engineering',
    template: 'lattice',
    en: ['Engineering projects', 'Work Experience', 'Education', 'Technical skills', 'Certifications'],
    id: ['Proyek teknik', 'Pengalaman Kerja', 'Pendidikan', 'Keahlian teknis', 'Sertifikasi'],
    prompt: ['Project name', 'Nama proyek'],
  },
  {
    field: 'community',
    template: 'beacon',
    en: ['Summary', 'Community experience', 'Programs', 'Education', 'Skills', 'Languages'],
    id: ['Ringkasan', 'Pengalaman sosial', 'Program', 'Pendidikan', 'Keahlian', 'Bahasa'],
    prompt: ['Program name', 'Nama program'],
  },
  {
    field: 'craft',
    template: 'spade',
    en: ['Selected work', 'Work Experience', 'Training', 'Tools and techniques', 'Certifications'],
    id: ['Karya pilihan', 'Pengalaman Kerja', 'Pelatihan', 'Alat dan teknik', 'Sertifikasi'],
    prompt: ['Work title', 'Judul karya'],
  },
]

for (const lang of ['en', 'id'] as const) {
  for (const starter of starters) {
    test(`${starter.field} starts with a clean, localized outline and matching illustration in ${lang}`, async ({
      page,
    }) => {
      const { field, template, prompt } = starter
      await page.addInitScript((language) => localStorage.setItem('resumesuper:language', language), lang)
      await page.goto('/editor/?template=' + template)
      const image = page.locator('.start-summary img')
      await expect(image).toHaveAttribute(
        'src',
        '/layouts/' + (lang === 'id' ? 'id/' : '') + template + '.svg',
      )
      await image.evaluate((img: HTMLImageElement) => img.decode())
      await page.locator('[data-action=start-skip]').press('Enter')
      expect(await blankStart(page, template)).toEqual(starter[lang])
      await expect(page.locator('#resume')).toHaveAttribute('data-family', field)
      const art = page.locator('#resume .creative-art')
      await expect(art).toHaveAttribute('data-art', template)
      await expect(art).toBeVisible()
      const project = page.locator('#resume [data-kind=project] .title')
      await expect(project).toHaveAttribute('data-hint', prompt[lang === 'en' ? 0 : 1])
      await project.fill('East Gate')
      await expect(page.locator('#status')).toHaveText(lang === 'en' ? 'Saved locally' : 'Disimpan lokal')
      await page.reload()
      await expect(project).toHaveText('East Gate')
      await expect(art).toHaveAttribute('data-art', template)
    })
  }
}
