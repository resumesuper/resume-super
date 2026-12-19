import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { Draft } from '../src/backup'
import { legacyCases } from './fixtures/m1'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

function click(page: Page, action: string) {
  return page
    .locator('[data-action="' + action + '"]:visible')
    .first()
    .click({ timeout: 4000 })
}
async function blank(page: Page, name = 'Jordan Lee') {
  await page.goto('/editor/?start=blank')
  await click(page, 'start-skip')
  await expect(page.locator('.fullName')).toBeEmpty()
  await page.locator('.fullName').fill(name)
  await expect(page.locator('#status')).toHaveText('Saved locally')
}
async function saveFile(page: Page, action: string) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }), click(page, action)])
  return readFile(await file.path())
}
async function backup(page: Page) {
  await page.locator('#status').click()
  await click(page, 'backup')
  const buffer = await saveFile(page, 'save-json')
  const file: { documents: Draft[] } = JSON.parse(buffer.toString())
  return { buffer, doc: file.documents[0] }
}
async function chooseFile(page: Page, buffer: Buffer) {
  const chooser = page.waitForEvent('filechooser')
  await click(page, 'choose-backup')
  await (await chooser).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
}

test('a tailored copy, fresh draft, trash, restore and deletion leave the original intact', async ({
  page,
}) => {
  await blank(page)
  await click(page, 'rename')
  await page.locator('#rename-input').fill('Summer internship')
  await page.getByText('Save name').click()
  await click(page, 'library')
  const rows = page.locator('.doc-row:visible')
  await expect(rows).toHaveCount(1)
  await click(page, 'doc-actions')
  await click(page, 'copy')
  await expect(page.locator('#doc-title')).toHaveText('Summer internship – Copy')
  await page.locator('.role').fill('Operations intern')
  await click(page, 'library')
  await expect(rows).toHaveCount(2)
  await click(page, 'new')
  await click(page, 'start-first')
  await expect(page.locator('.section-name').first()).toHaveText('Education')
  await expect(page.locator('.fullName')).toBeEmpty()
  await click(page, 'library')
  await expect(rows).toHaveCount(3)
  await rows.filter({ hasText: 'Copy' }).locator('[data-action=doc-actions]').click()
  await click(page, 'trash')
  await expect(rows).toHaveCount(2)
  await click(page, 'all-backups')
  const saved = JSON.parse((await saveFile(page, 'save-json')).toString()).documents as Draft[]
  expect(saved).toHaveLength(3)
  expect(saved.find((d) => d.trashed)?.data.profile.role).toBe('Operations intern')
  await click(page, 'library')
  await click(page, 'trashed')
  await expect(rows).toHaveCount(1)
  await click(page, 'recover')
  await expect(rows).toHaveCount(3)
  await rows.filter({ hasText: 'Copy' }).locator('[data-action=doc-actions]').click()
  await click(page, 'trash')
  await expect(rows).toHaveCount(2)
  await click(page, 'trashed')
  await click(page, 'permanent')
  await click(page, 'purge')
  await expect(page.getByText('Trash is empty.')).toBeVisible()
  await page.getByRole('button', { name: 'Back to documents' }).click()
  await rows.filter({ hasText: 'Summer internship' }).locator('.doc-main').click()
  await expect(page.locator('.fullName')).toHaveText('Jordan Lee')
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Jordan Lee')
  await expect(page.locator('.role')).toBeEmpty()
  await click(page, 'library')
  await click(page, 'clear-local')
  await click(page, 'forget')
  await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  await expect(page.locator('.fullName')).toHaveCount(0)
  await page.reload()
  await click(page, 'library')
  await expect(page.getByText('Create your first resume')).toBeVisible()
})

test('legacy migration, separate restore, clean PDF and invalid file recovery work through the UI', async ({
  page,
  browser,
}) => {
  await page.addInitScript(
    ({ raw }) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('resumesuper:draft:v1', raw)
        sessionStorage.setItem('seeded', 'yes')
      }
    },
    { raw: JSON.stringify(legacyCases.edited) },
  )
  await page.goto('/editor/')
  for (let i = 0; i < 2; i++) {
    await expect(page.locator('.fullName')).toHaveText('María Fernández')
    await page.reload()
  }
  await expect(page.locator('.fullName')).toHaveText('María Fernández')
  await click(page, 'library')
  await expect(page.locator('.doc-row')).toHaveCount(1)
  await page.locator('.doc-main').click()
  const { doc, buffer } = await backup(page)
  expect(doc.needsReview).toBe(true)
  expect(doc.data.sections.at(-1)?.hidden).toBe(true)
  const other = await browser.newPage()
  try {
    await blank(other, 'Original Name')
    await click(other, 'library')
    await click(other, 'restore')
    await chooseFile(other, buffer)
    await expect(other.getByText('Review backup')).toBeVisible()
    await click(other, 'confirm-restore')
    await expect(other.locator('.fullName')).toHaveText('María Fernández')
    const restored = await backup(other)
    expect(restored.doc.id).not.toBe(doc.id)
    expect(restored.doc.data).toEqual(doc.data)
    await click(other, 'download')
    await expect(other.getByText('Check for sample details')).toBeVisible()
    const pdf = await getDocument({ data: new Uint8Array(await saveFile(other, 'confirm-download')) }).promise
    let text = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent()
      text += content.items.map((item) => ('str' in item ? item.str : '')).join('')
    }
    expect(text).toContain('María Fernández')
    expect(text).toContain('Neighborhood Events')
    expect(text).not.toContain('Keep for the next application.')
    await click(other, 'library')
    await click(other, 'restore')
    await chooseFile(other, Buffer.from('{"format":"resumesuper","version":99,"documents":[]}'))
    await expect(other.getByText(/version is unsupported/)).toBeVisible()
    await click(other, 'close')
    await click(other, 'library')
    await expect(other.locator('.doc-row')).toHaveCount(2)
    await other.locator('.doc-row').filter({ hasText: 'My Resume' }).locator('.doc-main').click()
    await expect(other.locator('.fullName')).toHaveText('Original Name')
  } finally {
    await other.close()
  }
})

test('another tab cannot silently overwrite an edit and both versions are recoverable', async ({
  page,
  context,
}) => {
  await blank(page)
  const second = await context.newPage()
  await second.goto('/editor/')
  await expect(second.locator('.fullName')).toHaveText('Jordan Lee')
  await page.locator('.role').fill('Version A')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await second.locator('.role').fill('Version B')
  await expect(second.locator('#notice')).toContainText('Another tab')
  await second.locator('#notice button').click()
  await click(second, 'rescue')
  await expect(second.locator('#doc-title')).toContainText('Copy')
  await expect(second.locator('.role')).toHaveText('Version B')
  await click(second, 'library')
  await expect(second.locator('.doc-row:visible')).toHaveCount(2)
  await second.locator('.doc-row').filter({ hasNotText: 'Copy' }).locator('.doc-main').click()
  await expect(second.locator('.role')).toHaveText('Version A')
})

test('when storage is disabled the user can edit, keep a backup and explicitly discard', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }))
  await page.goto('/editor/')
  await expect(page.locator('.desk-alert').getByText(/Local saving is unavailable/)).toBeVisible()
  await expect(page.locator('#dashboard .desk-alert')).toBeVisible()
  await click(page, 'new')
  await click(page, 'start-work')
  await expect(page.getByText('Keep your work safe')).toBeVisible()
  await click(page, 'close')
  await page.locator('.fullName').fill('On device only')
  await expect(page.locator('#status')).toHaveText('Not saved')
  const { doc } = await backup(page)
  expect(doc.data.profile.fullName).toBe('On device only')
  await click(page, 'library')
  await click(page, 'latest')
  await click(page, 'close')
  await expect(page.locator('.fullName')).toHaveText('On device only')
  await page.locator('#notice button').click()
  await click(page, 'latest')
  await click(page, 'discard-edits')
  await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  await expect(page.locator('.fullName')).toHaveCount(0)
})

test('hidden sections and jobs stay out of preview, reading order and PDF across reload', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  const hide = page.getByRole('button', { name: 'Hide Skills', exact: true })
  await hide.focus()
  await hide.press('Enter')
  const show = page.getByRole('button', { name: 'Show Skills', exact: true })
  await expect(show).toBeFocused()
  await page.getByRole('button', { name: 'Skills', exact: true }).click()
  await expect(show).toBeFocused()
  await expect(page.locator('.part[data-kind=skills]')).toHaveCount(0)
  await page.locator('.entry-head').first().hover()
  await click(page, 'entry-menu')
  await click(page, 'hide-entry')
  await page.getByRole('button', { name: 'Work Experience', exact: true }).click()
  await expect(page.locator('.title').first()).toBeFocused()
  await expect(page.locator('.title').first()).toHaveText('Product Designer')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.record-hidden')).toHaveCount(1)
  await click(page, 'review')
  await click(page, 'plain-text')
  await expect(page.locator('.reading')).not.toContainText('Linear')
  await expect(page.locator('.reading')).not.toContainText('Figma')
  await click(page, 'close')
  await click(page, 'preview')
  await expect(page.locator('.record-hidden')).toBeHidden()
  const pdf = await getDocument({ data: new Uint8Array(await saveFile(page, 'download')) }).promise
  const content = await (await pdf.getPage(1)).getTextContent()
  const text = content.items.map((item) => ('str' in item ? item.str : '')).join('')
  expect(text).toContain('Notion')
  expect(text).not.toContain('Linear')
  expect(text).not.toContain('Figma')
})

test('changing an example identity prompts for review before app print and direct export', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  await page.locator('.email').fill('applicant@example.org')
  await click(page, 'options')
  await click(page, 'print')
  await expect(page.locator('[data-action="confirm-print"]')).toBeVisible()
  await click(page, 'close')
  await click(page, 'download')
  await expect(page.locator('[data-action="confirm-download"]')).toBeVisible()
  await click(page, 'close')
  await expect(page.locator('.email')).toHaveText('applicant@example.org')
})

test('role and bullet edits alone flag remaining example details, including after reopening', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  await page.locator('.role').fill('Customer service assistant')
  await click(page, 'download')
  await expect(page.getByText('Check for sample details')).toBeVisible()
  await click(page, 'close')
  await click(page, 'undo')
  await expect(page.locator('.role')).toHaveText('Senior Product Designer')
  const line = page.locator('.bullet .body').first()
  await line.fill('Managed the signup desk.')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(line).toHaveText('Managed the signup desk.')
  await click(page, 'options')
  await click(page, 'print')
  await expect(page.locator('[data-action=confirm-print]')).toBeVisible()
  await click(page, 'close')
  await click(page, 'download')
  await page.getByRole('button', { name: 'Start a clean resume' }).click()
  await click(page, 'start-work')
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(page.locator('.portrait img')).toHaveCount(0)
  await expect(page.locator('.section-name').first()).toHaveText('Work Experience')
  await click(page, 'library')
  await page.locator('.doc-main').filter({ hasText: 'Example' }).click()
  await expect(line).toHaveText('Managed the signup desk.')
  await click(page, 'download')
  const pdf = await getDocument({ data: new Uint8Array(await saveFile(page, 'confirm-download')) }).promise
  const content = await (await pdf.getPage(1)).getTextContent()
  expect(content.items.map((item) => ('str' in item ? item.str : '')).join('')).toContain(
    'Managed the signup desk.',
  )
})

test('start with a template and review only the text that will appear in the PDF', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await click(page, 'browse-start')
  await page.getByRole('button', { name: 'Choose Graduate' }).click()
  await expect(page.locator('.start-summary')).toContainText('Graduate')
  await click(page, 'start-first')
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'graduate')
  await page.locator('.fullName').fill('Sam Rivera')
  await click(page, 'review')
  await page.locator('[data-target=email]').click()
  await expect(page.locator('.email')).toBeFocused()
  await page.locator('.email').fill('sam@example.com')
  await page.locator('.title').first().fill('Business diploma')
  await page.locator('.subtitle').first().fill('Central College')
  await click(page, 'review')
  await page.getByText('Include dates').click()
  await expect(page.locator('.dates').first()).toBeFocused()
  await page.locator('.dates').first().fill('2025')
  await click(page, 'review')
  await click(page, 'plain-text')
  await expect(page.locator('.reading')).toContainText('Sam Rivera')
  await expect(page.locator('.reading')).toContainText('Education')
  await expect(page.locator('.reading')).not.toContainText('Projects')
  await expect(page.locator('.reading')).not.toContainText('Volunteer Experience')
  await click(page, 'close')
  const pdf = await getDocument({ data: new Uint8Array(await saveFile(page, 'download')) }).promise
  const content = await (await pdf.getPage(1)).getTextContent()
  const text = content.items.map((item) => ('str' in item ? item.str : '')).join('')
  expect(text).toContain('Sam Rivera')
  expect(text).toContain('Central College')
  expect(text).not.toContain('Olivia')
  expect(text).not.toContain('PROJECTS')
})

test('two tailored applications and their master survive Trash and a full move to a fresh browser', async ({
  page,
  browser,
}) => {
  const master = 'Customer service'
  const roles = ['Events assistant', 'Guest services']
  const activity = 'Organized a campus event for 80 attendees and managed the signup desk.'
  const row = (tab: Page, name: string) =>
    tab.locator('.doc-row').filter({ has: tab.getByText(name, { exact: true }) })
  async function rename(name: string) {
    await click(page, 'rename')
    await page.locator('#rename-input').fill(name)
    await page.getByText('Save name').click()
  }
  async function collection(tab: Page) {
    await click(tab, 'library')
    await click(tab, 'all-backups')
    const buffer = await saveFile(tab, 'save-json')
    const docs: Draft[] = JSON.parse(buffer.toString()).documents
    expect(docs).toHaveLength(3)
    return { buffer, docs, byName: Object.fromEntries(docs.map((d) => [d.data.name, d.data])) }
  }
  await page.goto('/dashboard/')
  await click(page, 'new')
  await click(page, 'start-first')
  await page.locator('.fullName').fill('Sam Rivera')
  await page.locator('.role').fill(master)
  await page.locator('.email').fill('sam@example.com')
  await page.locator('[data-kind=school] .title').fill('Business diploma')
  await page.locator('[data-kind=school] .subtitle').fill('Central College')
  await page.locator('[data-kind=school] .dates').fill('2025')
  await page.locator('[data-kind=project] .title').fill('Campus event')
  await page.locator('[data-kind=project] .body').fill(activity)
  await page.locator('[data-kind=skills] .body').fill('English and Spanish')
  await page.locator('[data-kind=volunteer] .title').fill('Private planning note')
  await page.getByRole('button', { name: 'Hide Volunteer Experience' }).click()
  await rename(master)
  await page.locator('.portrait').click()
  const file = page.waitForEvent('filechooser')
  await click(page, 'upload')
  await (await file).setFiles('public/sample.jpg')
  await expect(page.locator('.portrait img')).toHaveAttribute('src', /^data:image\/jpeg/)
  const original = (await backup(page)).doc
  for (const [i, role] of roles.entries()) {
    await click(page, 'library')
    await row(page, master).locator('[data-action=doc-actions]').click()
    await click(page, 'copy')
    await expect(page.locator('#doc-title')).toHaveText(master + ' – Copy')
    await expect(page.locator('[data-action=undo]')).toBeDisabled()
    await rename(role)
    await page.locator('.role').fill(role)
    await page
      .locator('[data-kind=project] .body')
      .fill(
        i
          ? 'Managed guest signups for 80 attendees.'
          : 'Coordinated a campus event for 80 attendees, including registration.',
      )
    await click(page, 'design')
    await click(page, 'templates')
    await page.locator('button[data-template=' + (i ? 'studio' : 'graduate') + ']').click()
    await click(page, 'apply-design')
    await page.locator('button[data-paper=letter]').click()
    await page
      .locator('[data-action=color]')
      .nth(i + 1)
      .click()
  }
  const before = await collection(page)
  expect(before.byName[master]).toEqual(original.data)
  expect(before.byName[roles[0]].design).toMatchObject({ template: 'graduate', paper: 'letter' })
  expect(before.byName[roles[1]].design).toMatchObject({ template: 'studio', paper: 'letter' })
  for (const doc of before.docs) {
    expect(doc.data.photo === original.data.photo).toBe(true)
    expect(doc.data.sections.at(-1)).toMatchObject({
      hidden: true,
      entries: [{ title: 'Private planning note' }],
    })
  }
  await click(page, 'library')
  await row(page, roles[0]).locator('[data-action=doc-actions]').click()
  await click(page, 'trash')
  await expect(page.locator('.doc-row')).toHaveCount(2)
  await click(page, 'trashed')
  await row(page, roles[0]).locator('.doc-main').click()
  await expect(page.locator('.doc-row')).toHaveCount(3)
  await row(page, master).locator('.doc-main').click()
  await expect(page.locator('.role')).toHaveText(master)
  await expect(page.locator('[data-kind=project] .body')).toHaveText(activity)
  const recovered = await collection(page)
  expect(recovered.byName).toEqual(before.byName)
  await page.close()
  const other = await browser.newPage()
  try {
    await other.goto('/editor/?restore')
    await chooseFile(other, recovered.buffer)
    await expect(other.locator('.backup-list li')).toHaveCount(3)
    await click(other, 'confirm-restore')
    const restored = await collection(other)
    expect(restored.byName).toEqual(before.byName)
    expect(new Set([...before.docs, ...restored.docs].map((d) => d.id)).size).toBe(6)
    await click(other, 'library')
    await row(other, roles[0]).locator('.doc-main').click()
    const line = other.locator('[data-kind=project] .body')
    await line.fill('Organized registration for 80 attendees.')
    await expect(other.locator('#status')).toHaveText('Saved locally')
    await other.reload()
    await expect(line).toHaveText('Organized registration for 80 attendees.')
    const updated = await collection(other)
    expect(updated.byName[master]).toEqual(original.data)
    expect(updated.byName[roles[1]]).toEqual(before.byName[roles[1]])
  } finally {
    await other.close()
  }
})
