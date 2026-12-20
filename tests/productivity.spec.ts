import { templates } from '../src/catalog'
import type { Draft } from '../src/backup'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

async function action(page: Page, id: string) {
  await page.locator(`[data-action="${id}"]:visible`).first().click()
}
async function download(page: Page, button: string) {
  const pending = page.waitForEvent('download', { timeout: 10000 })
  await action(page, button)
  const file = await pending
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) }
}
async function word(page: Page) {
  await action(page, 'options')
  const { name, bytes } = await download(page, 'word')
  expect(name).toMatch(/\.docx$/)
  const archive = unzipSync(new Uint8Array(bytes))
  const xml = strFromU8(archive['word/document.xml'])
  const rels = strFromU8(archive['word/_rels/document.xml.rels'])
  expect(xml).toContain('<w:document ')
  return { name, xml, rels, bytes }
}
async function blank(page: Page) {
  await page.goto('/editor/?start=blank')
  await action(page, 'start-work')
  await expect(page.locator('.fullName')).toBeFocused()
  await page.locator('.fullName').fill('Dina Pratiwi')
  await page.locator('.email').fill('dina@example.org')
}
async function importFile(page: Page, name: string, buffer: Buffer) {
  await action(page, 'library')
  await action(page, 'import-file')
  await page.locator('#import-file').setInputFiles({
    name,
    buffer,
    mimeType: name.endsWith('.docx')
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf',
  })
  const review = page.locator('#import-review')
  await expect(review).toHaveValue(/Dina Pratiwi/)
  await expect(review).toHaveValue(/Welcomed 80 guests/)
  await expect(review).not.toHaveValue(/Never show|My letter/)
  await page.locator('#import-confirm').click()
  await expect(page.locator('.fullName')).toHaveText('Dina Pratiwi')
  await expect(page.locator('[data-kind=work] .title').first()).toHaveText('Event coordinator')
}

test('editable Word and text PDF round trips preserve visible work without exposing a hidden section or letter', async ({
  page,
}) => {
  await blank(page)
  const work = page.locator('[data-kind=work]')
  await work.locator('.title').fill('Event coordinator')
  await work.locator('.subtitle').fill('Campus Club')
  await work.locator('.dates').fill('2024 – 2025')
  await page.locator('[data-kind=skills] .body').fill('Never show')
  await page.getByRole('button', { name: 'Hide Skills' }).click()
  const line = work.locator('.body')
  await line.fill('Welcomed 80 guests')
  await line.selectText()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('Control+i')
  await page.keyboard.press('Control+k')
  await page.locator('.link-dialog input').fill('https://example.org/results?a=2&b=1')
  await page.locator('.link-dialog .primary').click()
  await expect(line.locator('a em strong')).toHaveText('Welcomed 80 guests')
  await action(page, 'letter')
  await page.locator('.letter-body .field').fill('My letter')
  await action(page, 'letter')
  const doc = await word(page)
  expect(doc.xml).toContain('Welcomed 80 guests')
  expect(doc.xml).toMatch(/<w:numPr>/)
  expect(doc.xml).toMatch(/<w:hyperlink[^>]+>.*?<w:b\b.*?<w:i\b.*?Welcomed 80 guests/)
  expect(doc.rels).toContain('https://example.org/results?a=2&amp;b=1')
  expect(doc.xml).not.toMatch(/Never show|My letter|Write your|Add a highlight/)
  const pdf = await download(page, 'download')
  await importFile(page, doc.name, doc.bytes)
  await importFile(page, pdf.name, pdf.bytes)
  await action(page, 'library')
  await expect(page.locator('.doc-row')).toHaveCount(3)
})

test('a long cover letter shares the profile and paper and stays separate in output, copies and backups', async ({
  page,
}) => {
  await blank(page)
  await page.locator('[data-kind=work] .title').fill('Resume only')
  await action(page, 'design')
  await page.locator('[data-paper=letter][data-action=paper]').click()
  await action(page, 'templates')
  await page.locator('[data-template=rail].template-card').click()
  await action(page, 'apply-design')
  await action(page, 'content')
  await action(page, 'letter')
  await expect(page.locator('.columns')).toHaveCount(0)
  await action(page, 'download')
  await expect(page.locator('#toast')).toHaveText(/letter body/)
  await page.locator('.letter-greeting .field').fill('Dear team,')
  const body = page.locator('.letter-body .field')
  await body.focus()
  await page.keyboard.type('First')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Second')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Third')
  expect(await body.textContent()).toBe('First\nSecond\n\nThird')
  const lines = Array.from({ length: 86 }, (_, i) => 'Activity ' + (i + 1) + ' complete.')
  await page.locator('.letter-body .field').fill(lines.join('\n'))
  await page.locator('.letter-closing .field').fill('Best wishes,\nDina')
  await action(page, 'review')
  await expect(page.locator('.page-breaks')).toContainText('Page 2 starts with Activity')
  await page.keyboard.press('Escape')
  const doc = await word(page)
  expect(doc.name).toContain('Cover letter')
  expect(doc.xml).toContain('Activity 86 complete.')
  expect(doc.xml).toContain('w:w="12240"')
  expect(doc.xml).not.toContain('Resume only')
  const file = await download(page, 'download')
  expect(file.name).toContain('Cover letter')
  const task = getDocument({ data: new Uint8Array(file.bytes) })
  const pdf = await task.promise
  expect(pdf.numPages).toBeGreaterThan(1)
  let text = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const sheet = await pdf.getPage(i)
    expect(sheet.view[2]).toBeCloseTo(612)
    text += (await sheet.getTextContent()).items.map((run) => ('str' in run ? run.str : '')).join(' ')
  }
  expect(text).toContain('Dina Pratiwi')
  expect(text).toContain('Best wishes')
  expect(text).not.toContain('Resume only')
  expect(text.match(/Activity \d+ complete\./g)).toEqual(lines)
  await task.destroy()
  await action(page, 'options')
  await action(page, 'tailor')
  await expect(page.locator('#doc-title')).toContainText('Copy')
  await expect(body).toHaveText(lines.join('\n'))
  await body.fill('Different job')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await action(page, 'library')
  await action(page, 'all-backups')
  const backup = JSON.parse((await download(page, 'save-json')).bytes.toString())
  expect(backup.documents.map((item: Draft) => item.data.letter?.body).sort()).toEqual([
    lines.join('\n'),
    'Different job',
  ])
})

test('column assignment and typography persist and a canceled trial restores section order', async ({
  page,
}) => {
  await blank(page)
  await page.locator('[data-kind=work] .title').fill('Coordinator')
  await page.locator('[data-kind=school] .title').fill('Diploma')
  await page.locator('[data-kind=skills] .body').fill('Scheduling')
  await action(page, 'design')
  await page.selectOption('#font-family', 'serif')
  await page.locator('[data-setting=leading]').fill('1.65')
  await page.locator('[data-setting=tracking]').fill('0.015')
  await action(page, 'templates')
  await page.locator('.template-card[data-template=duo]').click()
  await expect(page.locator('.side-column [data-kind=skills]')).toBeVisible()
  await action(page, 'cancel-design')
  await expect(page.locator('.columns')).toHaveCount(0)
  await expect(page.locator('.section-name')).toHaveText([
    'Work Experience',
    'Skills',
    'Education',
    'Summary',
  ])
  await action(page, 'templates')
  await page.locator('.template-card[data-template=rail]').click()
  await action(page, 'apply-design')
  await action(page, 'content')
  await page.getByRole('button', { name: 'Move or manage Education' }).click()
  await action(page, 'switch-column')
  await expect(page.locator('.side-column .section-name')).toHaveText(['Skills', 'Education'])
  await action(page, 'undo')
  await expect(page.locator('.main-column [data-kind=school]')).toBeVisible()
  await action(page, 'redo')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.side-column [data-kind=school] .title')).toHaveText('Diploma')
  const skills = page.locator('.side-column .body').first()
  await expect(skills).toHaveCSS('font-family', /Source Serif 4/)
  const metrics = await skills.evaluate((el) => {
    const style = getComputedStyle(el)
    return [parseFloat(style.letterSpacing), parseFloat(style.lineHeight)]
  })
  expect(metrics[0]).toBeCloseTo(0.216, 2)
  expect(metrics[1]).toBeCloseTo(23.76, 1)
})

test('Indonesian changes controls and new headings while preserving words that match UI labels', async ({
  page,
}) => {
  await blank(page)
  await page.locator('.fullName').fill('Preview')
  await page.locator('[data-kind=skills] .body').fill('Check your email')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await action(page, 'language')
  await page.locator('[data-language=id]').press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'id')
  await expect(page.locator('#download')).toHaveAccessibleName('Unduh PDF')
  await expect(page.locator('#status')).toHaveText('Disimpan lokal')
  await expect(page.locator('#page-count')).toHaveText('Halaman 1 dari 1')
  await expect(page.locator('.fullName')).toHaveText('Preview')
  await expect(page.locator('.fullName')).toHaveAccessibleName('Nama Anda')
  await expect(page.locator('[data-kind=skills] .body')).toHaveText('Check your email')
  await expect(page.locator('[data-kind=skills] .body')).toHaveAccessibleName('Tulis keahlian')
  await action(page, 'review')
  await action(page, 'plain-text')
  await expect(page.locator('.reading')).toContainText('Check your email')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('#doc-title')).toHaveText('My Resume')
  await expect(page.locator('.section-name').first()).toHaveText('Work Experience')
  await action(page, 'library')
  await action(page, 'new')
  await action(page, 'start-first')
  await expect(page.locator('.section-name')).toHaveText([
    'Pendidikan',
    'Proyek',
    'Keahlian',
    'Pengalaman Relawan',
  ])
  await expect(page.locator('#doc-title')).toHaveText('CV Saya')
  await action(page, 'language')
  await page.locator('[data-language=en]').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('#download')).toHaveAccessibleName('Download PDF')
  await expect(page.locator('.section-name').first()).toHaveText('Pendidikan')
})

test('a standalone letter can try any design and export only its own text to Word and PDF', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('#letters [href="/dashboard/?letters"]').click()
  await expect(page.locator('[data-view=letters]')).toHaveAttribute('aria-pressed', 'true')
  await action(page, 'new-letter')
  await action(page, 'blank-letter')
  await action(page, 'design')
  await action(page, 'templates')
  await expect(page.locator('.template-card img')).toHaveCount(templates.length)
  const guides = await page.locator('.template-card img').evaluateAll(async (images) => {
    // Ask for the offscreen guides too. The picker only requests visible ones.
    await Promise.all(
      images.map((node) => {
        const image = node as HTMLImageElement
        image.loading = 'eager'
        return image.decode()
      }),
    )
    return images.map((image) => image.getAttribute('src'))
  })
  expect(new Set(guides).size).toBe(templates.length)
  await page.locator('.template-card[data-template=signal]').click()
  await expect(page.locator('.sheet').first()).toHaveCSS('background-image', /\/layouts\/letter-signal\.svg/)
  await action(page, 'apply-design')
  await page.locator('#font-family').selectOption('lora')
  await expect(page.locator('.font-proof')).toHaveCSS('font-family', /Lora/)
  await action(page, 'content')
  await page.locator('.fullName').fill('Dina Pratiwi')
  await page.locator('.letter-body .field').fill('I led a team of five guides.')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'signal')
  const doc = await word(page)
  expect(doc.xml).toContain('I led a team of five guides.')
  expect(doc.xml).not.toMatch(/Your Name|Work Experience|Letter body/)
  const file = await download(page, 'download')
  const task = getDocument({ data: new Uint8Array(file.bytes) })
  const pdf = await task.promise
  try {
    expect(pdf.numPages).toBe(1)
    const text = (await (await pdf.getPage(1)).getTextContent()).items
      .map((run) => ('str' in run ? run.str : ''))
      .join(' ')
    expect(text).toContain('Dina Pratiwi')
    expect(text).toContain('I led a team of five guides.')
    expect(text).not.toMatch(/Your Name|Work Experience|Letter body/)
  } finally {
    await task.destroy()
  }
})
