import { expect, test, type Page } from '@playwright/test'
import { Document, Packer, Paragraph } from 'docx'
import { createRequire } from 'node:module'

const { PDFDocument } = createRequire(import.meta.url)('pdf-lib') as typeof import('pdf-lib')

async function original(page: Page) {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Morgan Fields')
  await page.locator('.role').fill('Event coordinator')
  await expect(page.locator('#status')).toHaveText('Saved locally')
}

async function application(format: 'pdf' | 'docx') {
  const lines = ['Blair Stone', 'blair@example.org', 'Skills', 'Planning and scheduling']
  if (format === 'pdf') {
    const pdf = await PDFDocument.create()
    pdf.addPage().drawText(lines.join('\n'), { x: 40, y: 770, size: 12 })
    return { name: 'Events.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) }
  }
  const doc = new Document({ sections: [{ children: lines.map((line) => new Paragraph(line)) }] })
  return {
    name: 'Events.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: await Packer.toBuffer(doc),
  }
}

for (const format of ['pdf', 'docx'] as const) {
  test(`homepage ${format} import can be canceled and then saved separately`, async ({ page }) => {
    await original(page)
    const file = await application(format)
    for (const cancel of [true, false]) {
      await page.goto('/')
      await page.getByRole('link', { name: 'Import PDF or Word', exact: true }).click()
      await expect(page.locator('#import-choose')).toBeFocused()
      const chooser = page.waitForEvent('filechooser')
      await page.locator('#import-choose').click()
      await (await chooser).setFiles(file)
      const review = page.locator('#import-review')
      await expect(review).toHaveValue(/Blair Stone[\s\S]*Planning and scheduling/)
      await expect(page.locator('.doc-row')).toHaveCount(1)
      await expect(page.locator('.fullName')).toHaveCount(0)
      if (cancel) {
        await page.locator('#import-cancel').click()
        await expect(page.locator('#import-dialog')).toBeHidden()
        await expect(page.locator('#dashboard')).toBeVisible()
        await expect(page.locator('.doc-row')).toHaveCount(1)
      } else {
        await review.fill((await review.inputValue()).replace('Planning', 'Budgeting'))
        await page.locator('#import-confirm').click()
      }
    }
    await expect(page.locator('.fullName')).toHaveText('Blair Stone')
    await page.reload()
    await expect(page.locator('[data-kind=skills] .body')).toHaveText('Budgeting and scheduling')
    await page.locator('[data-action=library]:visible').first().click()
    await expect(page.locator('.doc-row')).toHaveCount(2)
    await page.locator('.doc-main').filter({ hasNotText: 'Events' }).click()
    await expect(page.locator('.fullName')).toHaveText('Morgan Fields')
    await expect(page.locator('.role')).toHaveText('Event coordinator')
  })
}

test('old root bookmarks reach the requested editor action without forwarding unknown fields', async ({
  page,
}) => {
  await original(page)
  async function bookmark(query: string, expected = query) {
    // Capture the initial navigation before the editor removes its query.
    const request = page.waitForRequest(
      (r) => r.isNavigationRequest() && new URL(r.url()).pathname === '/editor/',
    )
    await page.goto('/?' + query + '&extra=ignored', { waitUntil: 'commit' })
    expect(new URL((await request).url()).search).toBe('?' + expected)
    await expect(page).toHaveURL(query === 'example=1' ? /\/editor\/$/ : /\/dashboard\/$/)
  }
  await bookmark('example=1')
  await expect(page.locator('.fullName')).toHaveText('Olivia Bennett')
  await bookmark('template=graduate')
  await expect(page.locator('#start-design')).toHaveText('Graduate')
  await bookmark('start=blank', 'start=1')
  await expect(page.locator('[data-action=start-skip]')).toBeVisible()
  await bookmark('restore=1')
  await expect(page.locator('[data-action=choose-backup]')).toBeVisible()
  await bookmark('library=1')
  await expect(page.locator('.doc-row')).toHaveCount(1)
  await bookmark('template=unknown', 'template=classic')
  await expect(page.locator('#start-design')).toHaveText('Classic')
  await page.goto('/?extra=ignored')
  await expect(page.locator('#create')).toBeVisible()
})
