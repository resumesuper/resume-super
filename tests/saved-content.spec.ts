import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

const action = (page: Page, id: string) => page.locator(`[data-action="${id}"]:visible`).first()
const content = (page: Page) => page.locator('dialog[open] .saved-content')

async function add(page: Page, category: string, name: string, text: string) {
  const panel = content(page)
  await panel.getByRole('button', { name: 'Add text' }).press('Enter')
  await panel.getByRole('combobox').selectOption(category)
  await panel.getByLabel('Name', { exact: true }).fill(name)
  await panel.getByLabel('Text', { exact: true }).fill(text)
  await panel.getByRole('button', { name: 'Save text', exact: true }).press('Enter')
  await expect(panel.getByRole('article', { name })).toContainText(text)
}

test('organize wording before creating a draft, then insert one letter paragraph and undo', async ({
  page,
}) => {
  // Isolate clipboard writes from the host and check the precise plain text.
  await page.addInitScript(() => {
    let copied = ''
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          copied = value
        },
        readText: async () => copied,
      },
    })
  })
  const events: string[] = []
  page.on('request', (request) => events.push(request.url(), request.postData() ?? ''))
  page.on('console', (message) => events.push(message.text()))
  await page.goto('/dashboard/')
  await action(page, 'saved-content').press('Enter')
  const panel = content(page)
  await expect(panel).toContainText('separate from document backups')
  await panel.locator('[data-new-achievement]').press('Enter')
  await expect(panel.locator('option')).toHaveText([
    'Summary',
    'Work Experience',
    'Projects',
    'Skills',
    'Education',
    'Achievements',
    'Cover letter',
  ])
  await panel.getByRole('button', { name: 'Cancel' }).click()
  await expect(panel.locator('[data-new-achievement]')).toBeFocused()
  const letter = 'I helped <40> visitors & guests.\nLetterCanary'
  await add(page, 'letter', 'Visitor desk', letter)
  await add(page, 'skills', 'Festival', 'Check-in & SkillsCanary')
  await expect(panel.locator('[data-insert-achievement]')).toHaveCount(0)
  const search = panel.getByRole('searchbox')
  const category = panel.getByRole('combobox')
  await search.fill('lettercanary')
  await expect(panel.getByRole('article')).toHaveCount(1)
  await category.selectOption('skills')
  await expect(panel).toContainText('No matching text')
  await panel.getByRole('button', { name: 'Clear filters' }).press('Enter')
  await expect(search).toBeFocused()
  await expect(panel.getByRole('article')).toHaveCount(2)
  await search.fill('VISITOR DESK')
  await panel.getByRole('button', { name: 'Copy text' }).press('Enter')
  await expect(panel).toContainText('Text copied.')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(letter)
  await page.keyboard.press('Escape')
  await expect(page.locator('body')).not.toContainText('Canary')
  await expect(page.locator('.doc-row')).toHaveCount(0)
  await expect(page).toHaveURL(/\/dashboard\/$/)

  await page.goto('/editor/?start=blank')
  await action(page, 'start-work').click()
  await action(page, 'letter').click()
  const body = page.locator('[data-field="letter.body"]')
  await body.fill('Previous ending')
  await body.press('ControlOrMeta+a')
  await action(page, 'options').press('Enter')
  await page.locator('dialog[open] [data-action=achievements]').press('Enter')
  await category.selectOption('letter')
  await panel.getByRole('button', { name: 'Insert' }).press('Enter')
  await expect(body).toHaveText(letter)
  await expect(body).toBeFocused()
  await body.press('ControlOrMeta+z')
  await expect(body).toHaveText('Previous ending')
  await body.press('ControlOrMeta+Shift+z')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.locator('#status').click()
  await action(page, 'backup').click()
  const download = page.waitForEvent('download')
  await action(page, 'save-json').click()
  const json = await readFile(await (await download).path(), 'utf8')
  expect(JSON.parse(json).documents[0].data.letter.body).toBe(letter)
  expect(json).not.toMatch(/SkillsCanary|Visitor desk/)
  expect(events.join(' ')).not.toContain('Canary')
})

test('a stale content delete or device clear cannot erase newer saved text', async ({ page, context }) => {
  await page.goto('/dashboard/')
  await action(page, 'saved-content').click()
  await add(page, 'work', 'Hub', 'Sorted packages.')
  await page.keyboard.press('Escape')
  await action(page, 'clear-local').click()
  const second = await context.newPage()
  await second.goto('/dashboard/')
  await action(second, 'saved-content').click()
  await add(second, 'project', 'Fair', 'Built a bicycle stand.')
  await action(page, 'forget').click()
  await expect(page.getByRole('dialog')).toContainText('Your library changed in another tab')
  await page.reload()
  await action(page, 'saved-content').click()
  const hub = (p: Page) => content(p).getByRole('article', { name: 'Hub' })
  await hub(page).getByRole('button', { name: 'Delete' }).click()
  await hub(second).getByRole('button', { name: 'Delete' }).click()
  await content(second).locator('[data-confirm-delete]').click()
  await expect(hub(second)).toHaveCount(0)
  await add(second, 'education', 'Hub', 'Studied supply chains.')
  await content(page).locator('[data-confirm-delete]').click()
  await expect(content(page).getByRole('alert')).toContainText('Saved content changed in another tab')
  await page.reload()
  await action(page, 'saved-content').click()
  await expect(hub(page)).toContainText('Studied supply chains.')
  await expect(content(page).getByRole('article')).toHaveCount(2)
})

test('an interrupted save keeps the text available for recovery', async ({ page }) => {
  await page.goto('/dashboard/')
  await action(page, 'saved-content').click()
  const panel = content(page)
  await panel.getByRole('button', { name: 'Add text' }).click()
  await panel.getByLabel('Name', { exact: true }).fill('Education')
  const text = panel.getByLabel('Text', { exact: true })
  await text.fill('Studied marine ecology.')
  await page.evaluate(() => {
    Object.defineProperty(window, 'indexedDB', { value: undefined })
  })
  await panel.getByRole('button', { name: 'Save text' }).click()
  await expect(panel.getByRole('alert')).toContainText('Unable to save')
  await expect(text).toHaveValue('Studied marine ecology.')
  await expect(panel.getByRole('button', { name: 'Save text' })).toBeEnabled()
})

test.describe('Indonesian saved content on a narrow screen', () => {
  test.use({ viewport: { width: 320, height: 620 }, hasTouch: true })
  test('old achievements keep their wording and a blocked clipboard offers manual copy', async ({ page }) => {
    await page.goto('/dashboard/')
    await expect(action(page, 'saved-content')).toBeVisible()
    await page.evaluate(async () => {
      localStorage.setItem('resumesuper:language', 'id')
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('resumesuper')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction('meta', 'readwrite')
          const item = { id: crypto.randomUUID(), name: 'Summary', text: 'Skills', createdAt: 1 }
          tx.objectStore('meta').add(item, ['achievement', item.id])
          tx.objectStore('meta').put(crypto.randomUUID(), 'achievement-revision')
          tx.oncomplete = () => resolve()
          tx.onabort = () => reject(tx.error)
          db.close()
        }
      })
    })
    await page.reload()
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined })
    })
    await action(page, 'saved-content').tap()
    const panel = content(page)
    await expect(page.getByRole('dialog')).toHaveAccessibleName('Konten tersimpan')
    await panel.getByRole('combobox', { name: 'Saring menurut kategori' }).selectOption('achievement')
    const row = panel.getByRole('article', { name: 'Summary' })
    await expect(row).toContainText('Pencapaian')
    await expect(row).toContainText('Skills')
    await row.getByRole('button', { name: 'Salin teks' }).tap()
    await expect(row).toContainText('Penyalinan diblokir')
    const selection = row.getByRole('textbox', { name: 'Summary' })
    await expect(selection).toBeFocused()
    expect(
      await selection.evaluate((el: HTMLTextAreaElement) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
    ).toBe('Skills')
    expect(await page.getByRole('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await row.getByRole('button', { name: 'Hapus' }).tap()
    await panel.getByRole('button', { name: 'Batal' }).tap()
    await expect(row.getByRole('button', { name: 'Hapus' })).toBeFocused()
    await row.getByRole('button', { name: 'Hapus' }).tap()
    await panel.getByRole('button', { name: 'Hapus pencapaian' }).tap()
    await expect(panel).toContainText('Pencapaian dihapus.')
    await panel.getByRole('button', { name: 'Tambah teks' }).tap()
    await panel.getByRole('combobox').selectOption('summary')
    await panel.getByLabel('Nama', { exact: true }).fill('Skills')
    await panel.getByLabel('Teks', { exact: true }).fill('Work Experience')
    await panel.getByRole('button', { name: 'Simpan teks' }).tap()
    await expect(panel.getByRole('article', { name: 'Skills' })).toContainText('Work Experience')
    await expect(panel).toContainText('Ringkasan')
  })
})
