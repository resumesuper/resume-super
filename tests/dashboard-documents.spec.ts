import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Draft } from '../src/backup'
import { isColumns, templates } from '../src/catalog'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]:visible`).first()
const view = (page: Page, name: string) => page.locator(`[data-action=document-view][data-view=${name}]`)
const body = (page: Page) => page.locator('[data-field="letter.body"]')
const titles = (page: Page) => page.locator('.desk-name b')

// A filtered dashboard can hide an unintended resume or a second copy of a pair.
function drafts(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Draft[]>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const records = db.transaction('drafts').objectStore('drafts').getAll()
          records.onsuccess = () => resolve(records.result)
          records.onerror = () => reject(records.error)
          db.close()
        }
      }),
  )
}

async function blankLetter(page: Page) {
  await action(page, 'new-letter').press('Enter')
  await action(page, 'blank-letter').press('Enter')
  await expect(body(page)).toBeEmpty()
}

async function metadata(page: Page, field: 'rename-doc' | 'edit-tags', value: string) {
  await page.locator('.doc-row [data-action=doc-actions]').press('Enter')
  await action(page, field).press('Enter')
  const input = page.locator('#rename-input')
  await expect(input).toBeFocused()
  await input.fill(value)
  await input.press('Enter')
  await expect(page.locator('.doc-main')).toBeFocused()
}

async function download(page: Page) {
  const file = page.waitForEvent('download')
  await action(page, 'save-json').click()
  return readFile(await (await file).path())
}

test('start with just a letter, undo, return through history and recover it from Trash', async ({ page }) => {
  await page.goto('/dashboard/')
  const create = action(page, 'new-letter')
  await create.press('Enter')
  await expect(action(page, 'blank-letter')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(create).toBeFocused()
  expect(await drafts(page)).toEqual([])

  await blankLetter(page)
  await expect(page.locator('.fullName')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Back to resume' })).toHaveCount(0)
  await page.keyboard.type('Kim Lane')
  const text = 'I help visitors plan accessible tours.'
  await body(page).fill(text)
  await body(page).press('ControlOrMeta+z')
  await expect(body(page)).toBeEmpty()
  await body(page).press('ControlOrMeta+Shift+z')
  await expect(body(page)).toHaveText(text)
  await page.goBack()
  await expect(page.locator('.doc-main .paper-preview')).toContainText(text)
  expect(await drafts(page)).toMatchObject([
    { kind: 'letter', data: { sections: [], profile: { fullName: 'Kim Lane' }, letter: { body: text } } },
  ])
  await page.goForward()
  await expect(body(page)).toHaveText(text)
  await page.reload()
  await expect(body(page)).toHaveText(text)
  await action(page, 'library').press('Enter')
  await action(page, 'doc-actions').press('Enter')
  await action(page, 'trash').press('Enter')
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await action(page, 'trashed').press('Enter')
  await action(page, 'recover').press('Enter')
  await expect(page.locator('.doc-main[data-action=open-letter]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(body(page)).toHaveText(text)
  await expect(page.locator('.fullName')).toHaveText('Kim Lane')
})

test('a renamed, tagged letter transfers to another browser without guide text or a resume', async ({
  page,
  browser,
}) => {
  await page.goto('/dashboard/')
  await blankLetter(page)
  const text = 'I mapped the gallery for school groups.'
  await body(page).fill(text)
  await action(page, 'library').click()
  await metadata(page, 'rename-doc', 'Museum & gallery')
  await metadata(page, 'edit-tags', 'Arts, Part time, Arts')
  await action(page, 'doc-actions').click()
  await action(page, 'doc-backup').click()
  const buffer = await download(page)
  const { documents } = JSON.parse(buffer.toString())
  expect(documents).toMatchObject([
    { kind: 'letter', tags: ['Arts', 'Part time'], data: { name: 'Museum & gallery', sections: [] } },
  ])
  expect(Object.values(documents[0].data.letter).filter(Boolean)).toEqual([text])
  expect(Object.values(documents[0].data.profile).filter(Boolean)).toEqual([])

  const target = await browser.newPage()
  try {
    await target.goto(page.url())
    await action(target, 'restore').click()
    await target
      .locator('#backup-file')
      .setInputFiles({ name: 'letter.json', mimeType: 'application/json', buffer })
    await expect(target.locator('.backup-list')).toContainText('Cover letter')
    await action(target, 'confirm-restore').click()
    await expect(body(target)).toHaveText(text)
    const imported = await drafts(target)
    expect(imported).toMatchObject([{ kind: 'letter', tags: documents[0].tags, data: documents[0].data }])
    expect(imported[0].id).not.toBe(documents[0].id)
  } finally {
    await target.close()
  }
})

test('failed autosave keeps a standalone letter open for an emergency backup', async ({ page }) => {
  await page.goto('/dashboard/')
  await blankLetter(page)
  await page.evaluate(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined })
  })
  const text = 'I led gallery tours for school groups.'
  await body(page).fill(text)
  await action(page, 'library').click()
  await expect(page.getByRole('dialog')).toContainText('Keep your work safe')
  await action(page, 'backup').click()
  const { documents } = JSON.parse((await download(page)).toString())
  expect(documents).toMatchObject([{ kind: 'letter', data: { sections: [], letter: { body: text } } }])
  await expect(page).toHaveURL(/\/editor\/$/)
  await expect(body(page)).toHaveText(text)
  await expect(page.locator('#status')).toHaveText('Not saved')
})

test('a matching letter stays paired when a separate copy changes contact details and wording', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work').click()
  await page.locator('.fullName').fill('Ara Quinn')
  await page.locator('[data-kind=work] .title').fill('Gallery attendant')
  await action(page, 'library').click()
  await view(page, 'letters').click()
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await action(page, 'new-letter').click()
  await page.locator('dialog[open] [data-action=open-letter]').click()
  await expect(page.locator('.fullName')).toHaveText('Ara Quinn')
  const original = 'I organize artist talks.'
  await body(page).fill(original)
  await action(page, 'library').click()
  await expect(page.locator('.doc-main .paper-preview')).toContainText(original)
  await expect(page.locator('.doc-main')).not.toContainText('Gallery attendant')
  await metadata(page, 'edit-tags', 'Museum')
  expect(await drafts(page)).toHaveLength(1)
  await action(page, 'doc-actions').click()
  const options = page.getByRole('dialog')
  await expect(options).toContainText('shares')
  await expect(options.locator('[data-action=trash], [data-action=rename-doc]')).toHaveCount(0)
  await action(page, 'separate-letter').click()
  await expect(body(page)).toHaveText(original)
  await expect(page.locator('.fullName')).toHaveText('Ara Quinn')
  await page.locator('.fullName').fill('A. Quinn')
  await body(page).fill('I run walking tours.')
  await action(page, 'library').click()
  await expect(page.locator('.doc-main')).toHaveCount(2)
  const records = await drafts(page)
  expect(records).toHaveLength(2)
  expect(records.find((doc) => doc.kind === 'letter')).toMatchObject({
    tags: ['Museum'],
    data: { sections: [], profile: { fullName: 'A. Quinn' }, letter: { body: 'I run walking tours.' } },
  })
  await view(page, 'resumes').click()
  await expect(view(page, 'resumes')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.doc-main .paper-preview')).toContainText('Gallery attendant')
  await expect(page.locator('.doc-main')).not.toContainText(original)
  await action(page, 'open-letter').click()
  await expect(page.locator('.fullName')).toHaveText('Ara Quinn')
  await expect(body(page)).toHaveText(original)
})

test('find documents by type, tag and subject, then sort the combined results', async ({ page }) => {
  const events: string[] = []
  page.on('request', (request) => events.push(request.url(), request.postData() ?? ''))
  page.on('console', (message) => events.push(message.text()))
  await page.goto('/editor/?start=blank')
  await action(page, 'start-first').click()
  await page.locator('.role').fill('Aquarist')
  await action(page, 'library').click()
  await metadata(page, 'rename-doc', 'Aquarium')
  const tag = 'SummerCanary & events'
  await metadata(page, 'edit-tags', tag)
  await blankLetter(page)
  await page.locator('[data-field="letter.subject"]').fill('Zookeeper internship')
  await action(page, 'library').click()
  await expect(view(page, 'letters')).toHaveAttribute('aria-pressed', 'true')
  await metadata(page, 'rename-doc', 'Zoo')
  await view(page, 'all').press('Enter')
  const sort = page.locator('#desk-sort')
  await sort.selectOption('name')
  await expect(titles(page)).toHaveText(['Aquarium', 'Zoo'])
  await sort.selectOption('reverse')
  await expect(titles(page)).toHaveText(['Zoo', 'Aquarium'])

  const search = page.locator('#desk-search')
  await search.fill('SUMMERCANARY')
  await expect(titles(page)).toHaveText(['Aquarium'])
  await search.fill('')
  await page.locator('#desk-tag').selectOption({ label: tag })
  await expect(titles(page)).toHaveText(['Aquarium'])
  await search.fill('internship')
  await expect(titles(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear search' }).press('Enter')
  await expect(search).toBeFocused()
  await expect(titles(page)).toHaveText(['Zoo', 'Aquarium'])
  await search.fill('internship')
  await expect(titles(page)).toHaveText(['Zoo'])
  await view(page, 'resumes').press('Enter')
  await expect(titles(page)).toHaveText(['Aquarium'])
  await view(page, 'letters').press('Enter')
  await expect(titles(page)).toHaveText(['Zoo'])
  await expect(page).toHaveURL(/\/dashboard\/$/)
  expect(events.join(' ')).not.toMatch(/SummerCanary|Aquarist|Zookeeper/i)
})

test('a stale matching-letter menu cannot copy a newer revision without review', async ({
  page,
  context,
}) => {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work').click()
  await action(page, 'letter').click()
  await body(page).fill('I trained new staff.')
  await action(page, 'library').click()
  await view(page, 'letters').click()
  await expect(view(page, 'letters')).toHaveAttribute('aria-pressed', 'true')
  await action(page, 'doc-actions').click()
  await expect(action(page, 'separate-letter')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/dashboard/')
  await action(other, 'open-letter').click()
  await body(other).fill('I trained four new staff members.')
  await expect(other.locator('#status')).toHaveText('Saved locally')
  await action(page, 'separate-letter').click()
  await expect(page.getByRole('dialog')).toContainText('Another tab changed')
  expect(await drafts(page)).toMatchObject([
    { data: { letter: { body: 'I trained four new staff members.' } } },
  ])
})

test('inspect two-column guides by keyboard, then compare only visible work on every design', async ({
  page,
}) => {
  await page.goto('/dashboard/')
  await page.locator('[data-columns=two]').press('Enter')
  const layouts = page.locator('[data-action=inspect-layout]')
  const count = templates.filter(({ id }) => isColumns(id)).length
  await expect(layouts).toHaveCount(count)
  const rail = page.locator('[data-action=inspect-layout][data-layout=rail]')
  await rail.press('Enter')
  const inspector = page.locator('.layout-inspector')
  await expect(inspector.locator('img')).toHaveAttribute('src', '/layouts/rail.svg')
  await inspector.getByRole('button', { name: 'Next template' }).press('Enter')
  await expect(inspector.locator('img')).not.toHaveAttribute('src', '/layouts/rail.svg')
  await inspector.getByRole('button', { name: 'Previous template' }).press('Enter')
  await inspector.locator('[data-action=select-template]').press('Enter')
  await expect(page.locator('#start-design')).toHaveText('Rail')
  expect(await drafts(page)).toEqual([])
  await action(page, 'start-work').press('Enter')
  await page.locator('.fullName').fill('Cleo Park')
  await page.locator('[data-kind=work] .title').fill('Volunteer ranger')
  await page.locator('[data-kind=skills] .body').fill('Unfinished notes')
  await page.getByRole('button', { name: 'Hide Skills' }).click()
  await action(page, 'design').click()
  await action(page, 'templates').click()
  const cards = page.locator('.template-card .paper-preview')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeLessThan(templates.length)
  // Keyboard traversal should populate each card, including those far offscreen.
  await page
    .locator('.template-card')
    .evaluateAll((nodes) => nodes.forEach((node) => (node as HTMLElement).focus()))
  await expect(cards).toHaveCount(templates.length)
  await expect(cards.locator('.paper-name')).toHaveText(templates.map(() => 'Cleo Park'))
  await expect(cards.locator('.paper-title')).toHaveText(templates.map(() => 'Volunteer ranger'))
  await expect(page.locator('.template-browser')).not.toContainText('Unfinished notes')
  await page.locator('.template-card[data-template=duo]').focus()
  await expect(page.locator('.template-sample .paper-preview')).toHaveAttribute('data-layout', 'duo')
  await page.keyboard.press('Escape')
  await action(page, 'library').click()
  const saved = page.locator('.doc-main .paper-preview')
  await expect(saved).toHaveAttribute('data-layout', 'rail')
  await expect(saved).toContainText('Volunteer ranger')
  await expect(saved).not.toContainText('Unfinished notes')
  await expect(saved.locator('[contenteditable], a, button')).toHaveCount(0)
})

test.describe('Narrow Indonesian dashboard', () => {
  test.use({ viewport: { width: 320, height: 620 }, hasTouch: true, reducedMotion: 'reduce' })

  test('localized guides lead to a standalone letter with its own phone editor', async ({ page }) => {
    await page.goto('/dashboard/')
    await action(page, 'language').tap()
    await page.locator('[data-language=id]').tap()
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(page.locator('[data-template=classic] img')).toHaveAttribute(
      'src',
      '/layouts/id/classic.svg',
    )
    await page.locator('[data-action=inspect-layout][data-layout=classic]').tap()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('img')).toHaveAttribute('src', '/layouts/id/classic.svg')
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await dialog.locator('[data-action=close]').tap()
    await action(page, 'new-letter').tap()
    await expect(dialog.locator('img')).toHaveAttribute('src', '/layouts/id/letter.svg')
    await action(page, 'blank-letter').tap()
    const editor = page.locator('#touch-editor')
    const done = editor.getByRole('button', { name: 'Simpan & tutup', exact: true })
    await editor.getByRole('textbox', { name: 'Nama Anda' }).fill('Citra Bayu')
    await done.tap()
    await body(page).tap()
    const text = 'Saya membantu pengunjung setiap akhir pekan.'
    await editor.getByRole('textbox', { name: 'Isi surat' }).fill(text)
    await done.tap()
    await action(page, 'return-resume').tap()
    await expect(page.locator('.doc-main .paper-preview')).toContainText(text)
    expect(
      await page.locator('#dashboard').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1)
    await page.locator('.doc-main').tap()
    await expect(body(page)).toHaveText(text)
    await expect(page.locator('.fullName')).toHaveText('Citra Bayu')
    await expect(editor).toBeHidden()
  })

  test('a small screen keeps the letter guide away from the instructions and offers a fresh freelance resume', async ({
    page,
  }) => {
    await page.goto('/dashboard/?letters')
    await expect(view(page, 'letters')).toHaveAttribute('aria-pressed', 'true')
    for (const width of [320, 360, 420, 540, 670]) {
      await page.setViewportSize({ width, height: 760 })
      const intro = page.locator('.desk-welcome')
      const image = await intro.locator('img').boundingBox()
      const text = await intro.locator('p').boundingBox()
      expect(image!.y + image!.height).toBeLessThanOrEqual(text!.y)
    }
    await action(page, 'new').click()
    await action(page, 'start-freelance').click()
    await expect(page.locator('#resume [data-kind]').first()).toHaveAttribute('data-kind', 'project')
    await expect(page.locator('#touch-editor input')).toHaveValue('')
    await page.locator('#touch-editor button[type=submit]').click()
    await action(page, 'library').click()
    await expect(view(page, 'all')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.doc-row')).toHaveCount(1)
    expect((await drafts(page))[0].data.sections.map((s) => s.kind)).toEqual([
      'project',
      'skills',
      'work',
      'summary',
    ])
  })
})
