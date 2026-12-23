import { expect, test, type Page } from '@playwright/test'
import { makeDraft, validateDraft, type Draft } from '../src/backup'
import { createResume, emptyLetter, entry, section } from '../src/model'
import { applicationCopy, profileSelection } from '../src/career-copy'

function fixture() {
  const data = createResume(false)
  data.name = 'Experience bank'
  data.profile.fullName = 'Adrian Fox'
  data.profile.role = 'Coordinator'
  data.letter = { ...emptyLetter(), body: 'Old letter' }
  data.format = {
    fullName: [{ start: 0, end: 6, bold: true }],
    role: [{ start: 0, end: 4, italic: true }],
    'letter.body': [{ start: 0, end: 3, href: 'https://example.com/old' }],
  }
  const job = entry('work', 'Assistant', 'Local Shop', '', '2023', ['Old bullet', 'Ran inventory control'])
  job.format = {
    '0': [{ start: 0, end: 3, href: 'https://example.com/drop' }],
    '1': [{ start: 4, end: 13, italic: true }],
    title: [{ start: 0, end: 9, bold: true }],
  }
  const skills = entry('skills', 'Unused heading', '', '', '', ['Java, SQL, C++'])
  skills.format = {
    '0': [
      { start: 6, end: 9, bold: true },
      { start: 11, end: 14, href: 'https://example.com/cpp' },
    ],
  }
  data.sections = [
    section('work', job, { ...entry('work', 'Hidden role'), hidden: true }),
    section('skills', skills),
    section('school', entry('school', 'Diploma', 'City College')),
    { ...section('custom', entry('custom', '', '', '', '', ['Secret section'])), hidden: true },
  ]
  return data
}

test('only visible, approved fields and their formatting survive an application backup', () => {
  const data = fixture()
  data.design.hidePhoto = true
  data.photo = 'data:image/png;base64,hidden'
  const original = structuredClone(data)
  const groups = profileSelection(data)
  expect(groups).toHaveLength(3)
  expect(groups[0].records).toHaveLength(1)
  groups[0].records[0].lines[0].parts[0].included = false
  groups[1].records[0].lines[0].parts[0].included = false
  groups[2].records[0].heading!.included = false
  const copy = applicationCopy(data, groups, {
    role: 'Manager',
    company: 'River',
    letter: true,
    photo: true,
    fallbackName: 'Copy',
  })
  const saved = validateDraft(makeDraft(copy)).data
  expect(saved.sections).toHaveLength(2)
  expect(saved.sections[0].entries[0]).toMatchObject({
    lines: ['Ran inventory control'],
    format: { '0': [{ start: 4, end: 13, italic: true }], title: [{ start: 0, end: 9, bold: true }] },
  })
  expect(saved.sections[1].entries[0]).toMatchObject({
    title: '',
    lines: ['SQL, C++'],
    format: {
      '0': [
        { start: 0, end: 3, bold: true },
        { start: 5, end: 8, href: 'https://example.com/cpp' },
      ],
    },
  })
  expect(saved.photo).toBe('')
  expect(saved.format).toEqual({ fullName: data.format?.fullName })
  expect(saved.letter).toEqual({ ...emptyLetter(), subject: 'Manager', recipient: 'River' })
  expect(JSON.stringify(saved)).not.toMatch(
    /Hidden role|Old bullet|example\.com\/drop|Old letter|Secret section|Unused heading/,
  )
  expect(data).toEqual(original)
})

async function documents(page: Page, seed: Draft[] = []) {
  return page.evaluate(
    (drafts) =>
      new Promise<Draft[]>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('drafts', drafts.length ? 'readwrite' : 'readonly')
          const store = tx.objectStore('drafts')
          for (const draft of drafts) store.add(draft)
          const rows = store.getAll()
          tx.oncomplete = () => resolve(rows.result)
          tx.onabort = () => reject(tx.error)
          db.close()
        }
      }),
    seed,
  )
}

async function openProfile(page: Page) {
  await page.locator('[data-action=profile]:visible').first().press('Enter')
  await expect(page.locator('dialog .career')).toBeVisible()
}

async function pinProfile(page: Page, master: Draft, other: Draft[] = []) {
  const drafts = [master, ...other]
  for (const draft of drafts) draft.revision = 1
  await page.goto('/dashboard/')
  await expect(page.locator('#dashboard')).toBeVisible()
  await documents(page, drafts)
  await page.reload()
  await openProfile(page)
  await page.locator('[data-candidate]').filter({ hasText: master.data.name }).press('Enter')
  await expect(page.locator('dialog [data-role]')).toHaveValue(master.data.profile.role)
}

for (const change of ['edit', 'switch'] as const) {
  test(`a profile ${change} in another tab prevents a stale application copy`, async ({ page, context }) => {
    const master = makeDraft(fixture())
    const alternative = makeDraft(fixture())
    alternative.data.name = 'Second resume'
    alternative.data.profile.role = 'Supervisor'
    await pinProfile(page, master, [alternative])
    await page.locator('dialog [data-role]').fill('Stale application')
    const other = await context.newPage()
    await other.goto('/dashboard/')
    await openProfile(other)
    if (change === 'edit') {
      await other.locator('dialog [data-edit]').click()
      await other.locator('#resume .role').fill('Updated profile')
      await other.locator('[data-action=library]:visible').first().click()
      await expect(other.locator('.doc-main').filter({ hasText: master.data.name })).toContainText(
        'Updated profile',
      )
    } else {
      await other.locator('dialog [data-switch]').click()
      await other.locator('[data-candidate]').filter({ hasText: alternative.data.name }).click()
      await expect(other.locator('dialog [data-role]')).toHaveValue('Supervisor')
    }
    const latest = await documents(other)
    expect(latest).toHaveLength(2)
    await page.bringToFront()
    await page.locator('dialog [data-copy]').click()
    await expect(page.getByRole('dialog')).toContainText('Another tab changed this document')
    expect(await documents(page)).toEqual(latest)
    await page.reload()
    await openProfile(page)
    await expect(page.locator('dialog [data-role]')).toHaveValue(
      change === 'edit' ? 'Updated profile' : 'Supervisor',
    )
  })
}

test('a real profile can share the example city and stays unlinked after Trash recovery', async ({
  page,
}) => {
  const master = makeDraft(fixture())
  master.data.profile.address = 'San Francisco, CA'
  await pinProfile(page, master)
  await page.locator('dialog [data-role]').fill('Store manager')
  await page.locator('dialog [data-copy]').click()
  await expect(page.locator('#resume .role')).toHaveText('Store manager')
  const copy = (await documents(page)).find((d) => d.id !== master.id)!
  expect(copy.data.profile.address).toBe('San Francisco, CA')
  expect(copy.needsReview).toBeFalsy()
  await page.locator('[data-action=library]:visible').first().click()
  await page
    .locator('.doc-row')
    .filter({ hasText: master.data.name })
    .locator('[data-action=doc-actions]')
    .click()
  await page.locator('dialog [data-action=trash]').click()
  await page.locator('[data-action=trashed]:visible').first().click()
  await page.locator('[data-action=recover]').click()
  await expect(page.locator('.doc-main')).toHaveCount(2)
  await page.reload()
  await openProfile(page)
  await expect(page.locator('dialog [data-candidate]')).toHaveCount(2)
  await expect(page.locator('dialog [data-forget]')).toHaveCount(0)
})

test('pin a profile, match locally, edit the selection and create an independent pair', async ({ page }) => {
  const master = makeDraft(fixture())
  await pinProfile(page, master)
  const dialog = page.getByRole('dialog')
  await page.keyboard.press('Escape')
  await page.reload()
  await openProfile(page)
  await expect(dialog).not.toContainText(/Hidden role|Secret section|Old letter|Unused heading/)
  await dialog.locator('[data-role]').fill('Clerk')
  await dialog.locator('[data-company]').fill('Cedar')
  await dialog.locator('[data-letter]').check()
  await dialog.locator('[data-letter-tab]').click()
  await expect(dialog.locator('.career-paper')).toContainText('Cedar')
  await dialog.locator('[data-resume-tab]').click()
  await dialog.locator('summary').press('Enter')
  await dialog.locator('textarea').fill('Inventory control, SQL, secret posting')
  await dialog.locator('[data-find]').press('Enter')
  await dialog.locator('[data-only]').press('Enter')
  const paper = dialog.locator('.career-paper')
  await expect(paper).toContainText('Ran inventory control')
  await expect(paper).not.toContainText(/Diploma|Old bullet|Java/)
  await dialog.getByRole('checkbox', { name: /Diploma/ }).check()
  await expect(paper).toContainText('Diploma')
  await dialog.locator('[data-design]').press('Enter')
  await dialog.locator('.studio [data-return]').press('Enter')
  await expect(dialog.locator('[data-company]')).toHaveValue('Cedar')
  await expect(dialog.locator('textarea')).toHaveValue('Inventory control, SQL, secret posting')
  await expect(paper).not.toContainText(/Old bullet|Java/)
  await expect(paper).toContainText('Diploma')
  await dialog.locator('[data-copy]').press('Enter')
  await expect(page.locator('#resume .role')).toHaveText('Clerk')
  const docs = await documents(page)
  expect(docs).toHaveLength(2)
  expect(docs.find((d) => d.id === master.id)).toEqual(master)
  const copy = docs.find((d) => d.id !== master.id)!
  expect(copy.data.letter).toEqual({ ...emptyLetter(), subject: 'Clerk', recipient: 'Cedar' })
  expect(copy.data.sections[1].entries[0].lines).toEqual(['SQL'])
  expect(JSON.stringify(copy)).not.toMatch(/secret posting|Hidden role|Old bullet|Secret section|Old letter/)
})

test('narrow Indonesian profile can start blank, preview, go back and cancel without a duplicate', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/')
  await openProfile(page)
  await page.locator('[data-blank]').click()
  const touch = page.locator('#touch-editor')
  await touch.getByRole('textbox', { name: 'Nama Anda' }).fill('Budi')
  await touch.getByRole('button', { name: 'Simpan & tutup', exact: true }).click()
  await page.locator('[data-action=library]:visible').first().click()
  await openProfile(page)
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('#dialog-title')).toHaveText('Sesuaikan CV saya')
  await dialog.locator('[data-preview]').click()
  await expect(dialog.locator('.career-paper')).toContainText('Budi')
  await dialog.locator('[data-preview]').click()
  await expect(dialog.locator('[data-role]')).toBeVisible()
  expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(await documents(page)).toHaveLength(1)
})
