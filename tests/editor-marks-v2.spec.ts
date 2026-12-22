import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { decodeBackup, encodeBackup, makeDraft, validateDraft } from '../src/backup'
import { applicationCopy, profileSelection } from '../src/career-copy'
import { covers, edited, justify, placeLine, splitLine, toggle } from '../src/marks'
import { createResume, entry, section, type Mark } from '../src/model'

const formula = 'CO2 and m3'

function formulaRuns(length: number) {
  let runs = toggle([], 0, 3, 'underline')
  runs = toggle(runs, 2, 3, 'subscript')
  runs = toggle(runs, 9, 10, 'superscript')
  return justify(runs, length)
}

test('script positions are exclusive and paragraph alignment survives edits, splits and copies', () => {
  const runs = formulaRuns(formula.length)
  const replaced = toggle(runs, 2, 3, 'superscript')
  expect(replaced[1]).toEqual({ start: 2, end: 3, underline: true, superscript: true, justify: true })
  const linked = toggle(runs, 0, 3, 'href', 'https://example.org/chemistry')
  const changed = edited(linked, formula, 'Read ' + formula, { anchor: 0, focus: 0 })
  expect(changed[0]).toEqual({ start: 0, end: 5, justify: true })
  expect(covers(changed, 5, 8, 'href')).toBe(true)
  expect(edited(runs, formula, 'New')).toEqual([{ start: 0, end: 3, justify: true }])
  expect(edited(runs, formula, '')).toEqual([])
  const line = entry('work', '', '', '', '', [formula])
  line.format = { 0: runs }
  splitLine(line, 0, 3, 8)
  placeLine(line, 1, 0, true)
  expect(line.lines).toEqual(['m3', 'CO2', 'm3'])
  expect(line.format[0]).toEqual(line.format[2])
  expect(line.format[0]).not.toBe(line.format[2])
  const data = createResume(false)
  data.sections = [section('work', line)]
  expect(decodeBackup(encodeBackup([makeDraft(data)]))[0].data).toEqual(data)
})

test('portable backup validation rejects malformed formatting and partial justification', () => {
  const draft = makeDraft(createResume(false))
  const line = draft.data.sections[1].entries[0]
  line.lines = [formula]
  for (const invalid of [
    { underline: 'yes' },
    { subscript: 1 },
    { superscript: false },
    { subscript: true, superscript: true },
    { justify: true },
    { justify: 'true' },
    { underline: true, style: 'color:red' },
  ]) {
    line.format = { 0: [{ start: 0, end: 5, ...invalid } as Mark] }
    expect(() => validateDraft(draft)).toThrow()
  }
})

test('choosing a subset of skills keeps the copied paragraph justified across new separators', () => {
  const data = createResume(false)
  const skills = entry('skills', '', '', '', '', ['Writing, Editing, Planning'])
  skills.format = { 0: justify(toggle([], 18, 26, 'underline'), skills.lines[0].length) }
  data.sections = [section('skills', skills)]
  const groups = profileSelection(data)
  groups[0].records[0].lines[0].parts[1].included = false
  const copy = applicationCopy(data, groups, {
    role: 'Writer',
    company: 'Example',
    letter: false,
    photo: false,
    fallbackName: 'Copy',
  })
  const selected = validateDraft(makeDraft(copy)).data.sections[0].entries[0]
  expect(selected.lines).toEqual(['Writing, Planning'])
  expect(selected.format?.[0]).toEqual([
    { start: 0, end: 9, justify: true },
    { start: 9, end: 17, justify: true, underline: true },
  ])
})

test('toolbar script, underline and alignment changes survive undo and reload', async ({ page }) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  const line = page.locator('.bullet .body').first()
  const tools = page.getByRole('group', { name: 'Format selected text' })
  const press = (name: string) => tools.getByRole('button', { name, exact: true }).click()
  await line.fill(formula)
  await line.selectText()
  await press('Underline')
  await expect(line.locator('u')).toHaveText(formula)
  await line.selectText()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowRight')
  await press('Subscript')
  await expect(line.locator('sub')).toHaveText('2')
  await press('Superscript')
  await expect(line.locator('sub')).toHaveCount(0)
  await expect(line.locator('sup')).toHaveText('2')
  await page.keyboard.press('Control+z')
  await expect(line.locator('sub')).toHaveText('2')
  await press('Justify')
  await expect(line).toHaveCSS('text-align', 'justify')
  await press('Align left')
  await expect(line).not.toHaveCSS('text-align', 'justify')
  await page.keyboard.press('Control+z')
  await expect(line).toHaveCSS('text-align', 'justify')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(line).toHaveCSS('text-align', 'justify')
  await expect(line.locator('sub u')).toHaveText('2')
})

async function download(page: Page, name: string) {
  const pending = page.waitForEvent('download', { timeout: 10000 })
  await page
    .locator('[data-action="' + name + '"]:visible')
    .first()
    .click()
  return new Uint8Array(await readFile(await (await pending).path()))
}

test('formatted paragraphs remain ordered in PDF, print and editable Word exports', async ({
  page,
  browserName,
}) => {
  const data = createResume(false)
  data.profile.fullName = 'Ari Chen'
  data.design.paper = 'letter'
  const lines = Array.from({ length: 62 }, (_, i) => 'Test ' + (i + 1) + ' passed.')
  const body = [
    formula +
      ' measurements for the college workshop demonstrated consistent performance across all project groups.',
    ...lines,
  ].join('\n')
  const record = entry('work', 'Research assistant', '', '', '', [body])
  record.format = { 0: formulaRuns(body.length) }
  data.sections = [section('work', record, { ...entry('work', 'Hidden note'), hidden: true })]
  await page.goto('/editor/?restore')
  await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
  await page.setInputFiles('#backup-file', {
    name: 'fictional.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup([makeDraft(data)])),
  })
  await page.locator('[data-action=confirm-restore]').click()
  await page.locator('#preview').click()
  await page.evaluate(() => document.fonts.ready)
  const count = await page.locator('.sheet').count()
  expect(count).toBeGreaterThan(1)
  const line = page.locator('.bullet .body').first()
  await expect(line).toHaveCSS('text-align', 'justify')
  await expect(line.locator('u').first()).toHaveCSS('text-decoration-line', 'underline')
  const files = [await download(page, 'download')]
  if (browserName === 'chromium') files.push(await page.pdf({ preferCSSPageSize: true }))
  for (const bytes of files) {
    const reader = getDocument({ data: new Uint8Array(bytes) })
    try {
      const pdf = await reader.promise
      expect(pdf.numPages).toBe(count)
      let text = ''
      for (let i = 1; i <= count; i++) {
        const sheet = await pdf.getPage(i)
        const { items } = await sheet.getTextContent()
        for (const item of items) if ('str' in item) text += item.str
      }
      expect(text).not.toContain('Hidden')
      expect(text.replace(/\s/g, '')).toContain(body.replace(/\s/g, ''))
    } finally {
      await reader.destroy()
    }
  }
  await page.locator('#preview').click()
  await page.locator('[data-action=options]:visible').first().click()
  const xml = strFromU8(unzipSync(await download(page, 'word'))['word/document.xml'])
  expect(xml).not.toContain('Hidden')
  expect(xml).toContain('<w:vertAlign w:val="subscript"')
  expect(xml).toContain('<w:vertAlign w:val="superscript"')
  expect(xml).toContain('<w:jc w:val="both"')
  expect(xml).toContain('<w:u ')
})
