import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { decodeBackup, encodeBackup, makeDraft } from '../src/backup'
import { createResume, emptyLetter, type Resume } from '../src/model'
import { legacyCases } from './fixtures/m1'

async function action(page: Page, name: string) {
  await page.locator(`[data-action="${name}"]:visible`).first().click()
}

async function restore(page: Page, data: Resume) {
  await page.goto('/editor/?restore')
  await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
  await page.setInputFiles('#backup-file', {
    name: 'fictional.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup([makeDraft(data)])),
  })
  await action(page, 'confirm-restore')
  await expect(page.locator('.fullName')).toHaveText(data.profile.fullName)
}

async function download(page: Page, name: string) {
  const pending = page.waitForEvent('download', { timeout: 10000 })
  await action(page, name)
  return new Uint8Array(await readFile(await (await pending).path()))
}

test('old designs keep their defaults and only boolean page and photo settings survive validation', () => {
  const data = createResume(false)
  data.photo = legacyCases.edited.photo
  const roundTrip = () => decodeBackup(encodeBackup([makeDraft(data)]))[0].data
  expect(roundTrip().design).toEqual(data.design)
  data.design.pageNumbers = true
  data.design.hidePhoto = true
  expect(roundTrip()).toEqual(data)
  for (const key of ['pageNumbers', 'hidePhoto']) {
    const invalid = JSON.parse(encodeBackup([makeDraft(data)]))
    invalid.documents[0].data.design[key] = 'false'
    expect(() => decodeBackup(JSON.stringify(invalid))).toThrow(/invalid data/)
  }
})

test('page and photo choices are reversible, persist and leave a blank resume empty', async ({ page }) => {
  const data = createResume(false)
  data.photo = legacyCases.edited.photo
  await restore(page, data)
  await action(page, 'design')
  await expect(page.locator('.active-design .paper-photo')).toHaveCount(1)
  const photo = page.locator('.portrait img')
  await page.locator('input[data-setting=hidePhoto]').press('Space')
  await expect(photo).toHaveCount(0)
  await expect(page.locator('.active-design .paper-photo')).toHaveCount(0)
  await action(page, 'undo')
  await expect(photo).toHaveAttribute('src', data.photo)
  await action(page, 'redo')
  await expect(photo).toHaveCount(0)
  const numbering = page.locator('input[data-setting=pageNumbers]')
  await numbering.press('Space')
  await expect(numbering).toBeChecked()
  await action(page, 'preview')
  await expect(page.locator('#empty-preview')).toBeVisible()
  await expect(page.locator('.page-number')).toHaveCount(0)
  await action(page, 'preview')
  await page.locator('.fullName').fill('Robin Lee')
  await expect(page.locator('.page-number')).toHaveText('1 / 1')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.reload()
  await expect(page.locator('.page-number')).toHaveText('1 / 1')
  await expect(photo).toHaveCount(0)
  await action(page, 'design')
  await numbering.press('Space')
  await expect(page.locator('.page-number')).toHaveCount(0)
  await page.locator('#photo-file').setInputFiles({
    name: 'replacement.png',
    mimeType: 'image/png',
    buffer: Buffer.from(data.photo.split(',')[1], 'base64'),
  })
  await expect(page.locator('#toast')).toContainText('Photo replaced')
  await expect(photo).toHaveCount(0)
  const hidden = page.locator('input[data-setting=hidePhoto]')
  await expect(hidden).toBeChecked()
  await hidden.press('Space')
  await expect(photo).toHaveAttribute('src', /^data:image\/jpeg;/)
})

test('numbered resume and matching letter retain page order and omit hidden photos in all exports', async ({
  page,
}) => {
  const data = createResume(false)
  data.photo = legacyCases.edited.photo
  data.profile.fullName = 'Robin Lee'
  Object.assign(data.design, { template: 'rail', margin: 32, hidePhoto: true, pageNumbers: true })
  const lines = (prefix: string) => Array.from({ length: 85 }, (_, i) => prefix + (i + 1) + '.').join('\n')
  data.sections[1].entries[0].lines = [lines('Workshop')]
  data.sections[3].entries[0].lines = ['Scheduling']
  data.letter = { ...emptyLetter(), body: lines('Event') }
  await restore(page, data)
  await page.locator('.review-btn').press('Enter')
  await action(page, 'inspect')
  await action(page, 'verify-pdf')
  await expect(page.locator('.pdf-verdict')).toContainText('The text came through in order', {
    timeout: 10000,
  })
  await page.keyboard.press('Escape')

  for (const letter of [false, true]) {
    if (letter) {
      await action(page, 'letter')
      await action(page, 'design')
      await page.locator('[data-paper=letter][data-action=paper]').click()
    }
    await action(page, 'preview')
    await page.evaluate(() => document.fonts.ready)
    const count = await page.locator('.sheet').count()
    expect(count).toBeGreaterThan(1)
    await expect(page.locator('.page-number')).toHaveText(
      Array.from({ length: count }, (_, i) => `${i + 1} / ${count}`),
    )
    const pdf = await download(page, 'download')
    const print = await page.pdf({ preferCSSPageSize: true, printBackground: true })
    for (const bytes of [pdf, print]) {
      const task = getDocument({ data: new Uint8Array(bytes) })
      const doc = await task.promise
      try {
        expect(doc.numPages).toBe(count)
        let text = ''
        for (let i = 1; i <= count; i++) {
          const sheet = await doc.getPage(i)
          const { items } = await sheet.getTextContent()
          let footer = ''
          for (const item of items) {
            if (!('str' in item) || !item.str.trim()) continue
            const y = item.transform[5]
            expect(y).toBeGreaterThanOrEqual(18)
            if (y < 28) footer += item.str
            else text += item.str
          }
          expect(footer.replace(/\s/g, '')).toBe(i + '/' + count)
          // This fixture has no icons or contacts, so a raster image would be the hidden photo.
          if (bytes === pdf)
            expect((await sheet.getOperatorList()).fnArray).not.toContain(OPS.paintImageXObject)
        }
        expect(text.match(letter ? /Event\d+\./g : /Workshop\d+\./g)).toHaveLength(85)
        expect(text).not.toContain(letter ? 'Workshop' : 'Event')
      } finally {
        await task.destroy()
      }
    }
    await action(page, 'preview')
    await action(page, 'options')
    const word = unzipSync(await download(page, 'word'))
    expect(Object.keys(word).filter((path) => /^word\/media\/.+/.test(path))).toEqual([])
    const footer = strFromU8(word['word/footer1.xml'])
    expect(footer).toContain('>PAGE<')
    expect(footer).toContain('>NUMPAGES<')
    expect(footer).not.toContain(data.profile.fullName)
    expect(strFromU8(word['word/document.xml'])).toContain('<w:footerReference')
  }
})
