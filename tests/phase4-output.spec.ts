import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createResume } from '../src/model'
import { encodeBackup, makeDraft } from '../src/backup'

for (const template of ['duo', 'rail', 'atlas', 'journal']) {
  test(`${template} keeps a long role beside its dates and drops empty column decoration on later pages`, async ({
    page,
  }) => {
    const data = createResume(true)
    data.design.template = template
    data.profile.fullName = 'Andrea Parker'
    data.profile.role = 'Community Events Coordinator'
    const job = data.sections[1].entries[0]
    job.title = 'Assistant Store Manager, Training and Community Partnerships'
    job.lines = [Array.from({ length: 55 }, (_, i) => 'Workshop ' + (i + 1)).join('\n')]
    const school = data.sections[2]
    school.column = 'side'
    school.entries[0].subtitle = 'College of the Pacific Northwest'
    school.entries[0].location = 'Portland, OR'
    await page.goto('/editor/?restore')
    await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
    await page.setInputFiles('#backup-file', {
      name: 'events.json',
      mimeType: 'application/json',
      buffer: Buffer.from(encodeBackup([makeDraft(data, true)])),
    })
    await page.locator('[data-action=confirm-restore]').click()
    await page.locator('#preview').click()
    await page.evaluate(() => document.fonts.ready)
    const role = page.locator('.main-column .job').first()
    const title = (await role.locator('.title').boundingBox())!
    const dates = (await role.locator('.dates').boundingBox())!
    expect(dates.y - title.y).toBeLessThan(dates.height)
    expect(dates.x).toBeGreaterThan(title.x + title.width)
    await expect(page.locator('.side-column .company .dot')).toBeHidden()
    await expect(page.locator('.side-column .location')).toHaveText('Portland, OR')
    await expect(page.locator('.column-accent')).toHaveCount(1)
    const sheets = await page.locator('.sheet').count()
    expect(sheets).toBeGreaterThan(1)
    const pending = page.waitForEvent('download')
    await page.locator('#download').click()
    await page.locator('[data-action=confirm-download]').click()
    const download = await readFile(await (await pending).path())
    const print = await page.pdf({ preferCSSPageSize: true, printBackground: true })
    for (const file of [download, print]) {
      const reader = getDocument({ data: new Uint8Array(file) })
      const pdf = await reader.promise
      expect(pdf.numPages).toBe(sheets)
      let text = ''
      for (let i = 1; i <= sheets; i++) {
        const sheet = await pdf.getPage(i)
        const { items } = await sheet.getTextContent()
        const pageText = items
          .map((item) => ('str' in item ? item.str : ''))
          .join('')
          .replace(/\s/g, '')
        expect(pageText.includes('Portland,OR')).toBe(i === 1)
        text += pageText
        if (template === 'rail') {
          // Sample clear paper at the outer edge, well away from text and the photo.
          const viewport = sheet.getViewport({ scale: 1 })
          const target = pdf.canvasFactory.create(viewport.width, viewport.height)
          await sheet.render({ canvas: target.canvas, canvasContext: target.context, viewport }).promise
          const red = target.context.getImageData(viewport.width - 12, viewport.height / 2, 1, 1).data[0]
          expect(red < 250).toBe(i === 1)
          pdf.canvasFactory.destroy(target)
        }
      }
      expect(text).toContain(job.title.replace(/\s/g, ''))
      expect(text.match(/Workshop\d+/g)).toHaveLength(55)
      await reader.destroy()
    }
  })
}
