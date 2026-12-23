import { expect, test, type Page } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { mapResume } from '../src/map-resume'

test('imports recognize engineering, community and craft headings in both languages', () => {
  const headings = [
    ['project', 'Engineering projects', 'Proyek teknik'],
    ['skills', 'Technical skills', 'Keahlian teknis'],
    ['work', 'Community experience', 'Pengalaman sosial'],
    ['project', 'Programs', 'Program'],
    ['project', 'Selected work', 'Karya pilihan'],
    ['skills', 'Tools and techniques', 'Alat dan teknik'],
  ]
  for (const [kind, ...labels] of headings) {
    for (const label of labels) {
      const resume = mapResume(label + '\nEast Gate')
      expect(resume.sections).toMatchObject([{ kind, label }])
    }
  }
})

const { PDFDocument, beginMarkedContent, endMarkedContent } = createRequire(import.meta.url)(
  'pdf-lib',
) as typeof import('pdf-lib')

async function choose(page: Page, name: string, bytes: Uint8Array) {
  const picker = page.waitForEvent('filechooser')
  await page.locator('#import-choose').press('Enter')
  await (
    await picker
  ).setFiles({
    name,
    buffer: Buffer.from(bytes),
    mimeType: name.endsWith('.pdf')
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

function docx(lines: string[], extra = '') {
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    ${lines.map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join('')}
    ${extra}
  </w:body></w:document>`
  return zipSync({
    'word/document.xml': strToU8(xml),
    'word/_rels/document.xml.rels': strToU8(
      '<Relationship Target="https://private.example.org/missing" TargetMode="External"/>',
    ),
  })
}

test('DOCX review protects the original, preserves unfamiliar text and accepts corrections before saving', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin
  const unexpected: string[] = []
  page.on('request', (request) => {
    if (
      new URL(request.url()).origin !== origin ||
      request.method() !== 'GET' ||
      request.url().includes('rivera')
    )
      unexpected.push('request')
  })
  page.on('console', (line) => {
    if (line.text().includes('rivera')) unexpected.push('console')
  })
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-work]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await page.locator('.fullName').fill('Keep Original')
  const file = docx(
    [
      'Sam Rivera',
      'Assistant',
      'rivera@example.com · +62 12345678 · Jakarta · rivera.example.org',
      'Available on Fridays',
      'Experience',
      'Coordinator · 2022 – Present · Event Hall · Remote',
      '• Managed the desk.',
      'Assistant · 2020 – 2022 · Studio · Jakarta',
      '• Organized events.',
      'Skills',
      'Scheduling, spreadsheets',
      'Awards',
      '&lt;img src="https://private.example.org/photo"&gt;',
    ],
    '<w:p><w:del><w:r><w:t>Deleted sentence</w:t></w:r></w:del><w:r><w:rPr><w:vanish/></w:rPr><w:t>Hidden sentence</w:t></w:r></w:p>',
  )
  for (const cancel of [true, false]) {
    if (cancel) await page.locator('[data-action=library]').click()
    const library = page.locator('#dashboard')
    await expect(library.locator('.doc-row')).toHaveCount(1)
    const start = library.locator('[data-action=import-file]')
    await expect(start).toBeVisible()
    await start.press('Enter')
    await expect(page.locator('#import-choose')).toBeFocused()
    await choose(page, 'rivera.docx', file)
    const review = page.locator('#import-review')
    await expect(review).toHaveValue(/Managed the desk/)
    await expect(review).not.toHaveValue(/Deleted|Hidden/)
    await expect(page.locator('#import-checks')).toBeHidden()
    await expect(page.locator('#import-return')).toHaveCount(0)
    await expect(library.locator('.doc-main')).toContainText('Keep Original')
    if (cancel) {
      await page.keyboard.press('Escape')
      await expect(page.locator('#import-dialog')).toHaveCount(0)
      continue
    }
    await review.fill((await review.inputValue()).replace('the desk', 'the signup desk'))
    await page.locator('#import-dialog summary').click()
    await expect(page.locator('#import-fields')).toContainText('Managed the signup desk.')
    await page.locator('#import-confirm').press('Enter')
  }
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
  await expect(page.locator('.email')).toHaveText('rivera@example.com')
  await expect(page.locator('.phone')).toHaveText('+62 12345678')
  await expect(page.locator('.website')).toHaveText('rivera.example.org')
  await expect(page.locator('.address')).toHaveText('Jakarta')
  await expect(page.locator('[data-kind=work] .title')).toHaveText(['Coordinator', 'Assistant'])
  await expect(page.locator('[data-kind=work] .bullet .body').first()).toHaveText('Managed the signup desk.')
  await expect(page.locator('[data-kind=skills] .body')).toHaveText('Scheduling, spreadsheets')
  await expect(page.locator('[data-kind=custom] .body').first()).toHaveText('Available on Fridays')
  await expect(page.locator('[data-kind=custom] .body').last()).toContainText('<img src=')
  await expect(page.locator('#resume img')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
  await page.locator('[data-action=library]').click()
  await expect(page.locator('.doc-row')).toHaveCount(2)
  await page.locator('.doc-main').filter({ hasNotText: 'rivera' }).click()
  await expect(page.locator('.fullName')).toHaveText('Keep Original')
  expect(unexpected).toEqual([])
})

test('a two-column PDF keeps an unmarked project achievement separate from the organization', async ({
  page,
}) => {
  const task = 'Scheduled 18 volunteers across two days.'
  await page.goto('/editor/?start=blank&template=rail')
  await page.locator('[data-action=start-first]').click()
  await expect(page.locator('.fullName')).toBeFocused()
  await page.locator('.fullName').fill('Mira West')
  await page.locator('.role').fill('Events assistant')
  await page.locator('.email').fill('mira@example.org')
  const school = page.locator('[data-kind=school]')
  await school.locator('.title').fill('Business diploma')
  await school.locator('.subtitle').fill('North Coast College')
  await school.locator('.dates').fill('2026')
  const project = page.locator('[data-kind=project]')
  await project.locator('.title').fill('Student fair')
  await project.locator('.body').fill(task)
  await page.locator('[data-kind=skills] .body').fill('Event planning, spreadsheets')
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
  await page.locator('[data-action=library]').click()
  await page.locator('#dashboard [data-action=import-file]:visible').first().click()
  await choose(page, 'events.pdf', await readFile(await download.path()))
  const check = page.locator('#import-checks')
  await expect(check.locator('fieldset')).toHaveCount(1)
  await expect(check).toContainText(task)
  const bullet = check.getByRole('radio', { name: 'Use as bullet' })
  await expect(bullet).toBeChecked()
  await page.locator('#import-dialog summary').click()
  const preview = page.locator('#import-fields')
  await expect(preview).toContainText('• ' + task)
  await bullet.press('ArrowRight')
  const organization = check.getByRole('radio', { name: 'Use as organization' })
  await expect(organization).toBeFocused()
  await expect(preview).toContainText('Student fair · ' + task)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(organization).toBeFocused()
  await organization.press('ArrowLeft')
  await expect(bullet).toBeChecked()
  await page.locator('#import-confirm').press('Enter')
  await expect(project.locator('.bullet .body')).toHaveText(task)
  await expect(project.locator('.subtitle')).toBeEmpty()
  await expect(school.locator('.subtitle')).toHaveText('North Coast College')
  await expect(page.locator('[data-kind=skills] .body')).toHaveText('Event planning, spreadsheets')
})

test('a wrapped Rail achievement survives PDF export and import as one bullet beside a real second bullet', async ({
  page,
}) => {
  const first = 'Checked orders every morning and recorded changes in Microsoft Excel.'
  const second = 'Prepared packing lists for the afternoon shift.'
  await page.goto('/editor/?start=blank&template=rail')
  await page.locator('[data-action=start-work]').click()
  await page.locator('.fullName').fill('Marin Vega')
  await page.locator('.email').fill('marin@example.org')
  const work = page.locator('#resume [data-kind=work]')
  await work.locator('.title').fill('Operations Assistant')
  await work.locator('.dates').fill('2023 – Present')
  await work.locator('.subtitle').fill('Hilltop Supplies')
  await work.locator('.location').fill('Denver')
  const bullets = work.locator('.bullet .body')
  await bullets.first().fill(first)
  await work.locator('[data-action=line-menu]').first().press('Enter')
  await page.locator('dialog[open] [data-action=insert-line]').press('Enter')
  await bullets.nth(1).fill(second)
  const skills = 'Order processing, Inventory tracking, Microsoft Excel, Delivery records, Customer service'
  await page.locator('#resume [data-kind=skills] .body').fill(skills)
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
  await page.locator('[data-action=library]').click()
  await page.locator('#dashboard [data-action=import-file]:visible').first().click()
  await choose(page, 'orders.pdf', await readFile(await download.path()))
  const check = page.locator('#import-checks')
  const join = check.getByRole('radio', { name: 'Join with previous bullet' })
  await expect(join).toBeChecked()
  await expect(check.locator('mark')).toHaveText(/Excel\.$/)
  await page.locator('#import-dialog summary').click()
  const preview = page.locator('#import-fields')
  await expect(preview).toContainText('• ' + first + '\n• ' + second)
  await join.press('ArrowRight')
  const separate = check.getByRole('radio', { name: 'Keep separate' })
  await expect(separate).toBeFocused()
  await expect(preview).toContainText(/• (Microsoft )?Excel\./)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(separate).toBeFocused()
  await separate.press('ArrowLeft')
  await expect(join).toBeChecked()
  await page.locator('#import-confirm').press('Enter')
  await expect(bullets).toHaveText([first, second])
  await expect(work.locator('.subtitle')).toHaveText('Hilltop Supplies')
  await expect(work.locator('.location')).toHaveText('Denver')
  expect(await page.locator('#resume [data-kind=skills] .body').textContent()).toBe(skills)
})

test('unmarked PDF wraps are reviewable in Indonesian while DOCX paragraphs stay independent', async ({
  page,
}) => {
  const source = [
    'Rina Putri',
    'Pengalaman Kerja',
    'Asisten | 2024 | Kios',
    'Mencatat pesanan di',
    'buku penjualan.',
    '- Menata produk.',
  ]
  const pdf = await PDFDocument.create()
  pdf.addPage().drawText(source.join('\n'), { x: 40, y: 760, size: 11, lineHeight: 15 })
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/')
  const start = page.locator('#dashboard [data-action=import-file]:visible').first()
  const check = page.locator('#import-checks')
  const preview = page.locator('#import-fields')
  await start.click()
  await choose(page, 'pesanan.docx', docx(source))
  await expect(check).toBeHidden()
  await expect(preview).toContainText('• Mencatat pesanan di\n• buku penjualan.')
  await page.keyboard.press('Escape')
  await start.click()
  await choose(page, 'pesanan.pdf', await pdf.save())
  await expect(check.getByRole('radio', { name: 'Gabungkan dengan poin sebelumnya' })).toBeChecked()
  await expect(preview).toContainText('• Mencatat pesanan di buku penjualan.\n• Menata produk.')
  const separate = check.getByRole('radio', { name: 'Pisahkan' })
  await separate.check()
  const review = page.locator('#import-review')
  await review.fill((await review.inputValue()) + '\nKeahlian\nExcel')
  await expect(preview).toContainText('Excel')
  await expect(separate).toBeChecked()
  const dialog = page.locator('#import-dialog')
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await page.locator('#import-confirm').click()
  await expect(page.locator('#resume [data-kind=work] .bullet .body')).toHaveText([
    'Mencatat pesanan di',
    'buku penjualan.',
    'Menata produk.',
  ])
})

test('many wraps fold into a count and identical words in separate list items stay separate', async ({
  page,
}) => {
  const pdf = await PDFDocument.create()
  const sheet = pdf.addPage()
  sheet.drawText('Ari Sample\nWork Experience\nAssociate | 2025 | Company', {
    x: 40,
    y: 760,
    size: 11,
    lineHeight: 14,
  })
  const rows = [
    'Processed requests from\nwarehouse staff.',
    'Counted deliveries for\nthe packing team.',
    'Checked changes to\nshipping lists.',
    'Reviewed reports for\nall stores.',
    'Processed requests from',
    'warehouse staff.',
  ]
  let y = 710
  for (const row of rows) {
    sheet.pushOperators(beginMarkedContent('LBody'))
    sheet.drawText(row, { x: 40, y, size: 11, lineHeight: 14 })
    sheet.pushOperators(endMarkedContent())
    y -= row.split('\n').length * 14
  }
  await page.goto('/dashboard/')
  await page.locator('#dashboard [data-action=import-file]:visible').first().click()
  await choose(page, 'store.pdf', await pdf.save())
  const checks = page.locator('#import-checks')
  const summary = checks.locator('summary')
  await expect(summary).toContainText('Review suggested choices (4)')
  await expect(checks.locator('fieldset').first()).toBeHidden()
  await summary.press('Enter')
  await expect(checks.getByRole('radio', { name: 'Join with previous bullet' })).toHaveCount(4)
  await summary.press('Enter')
  await page.locator('#import-confirm').click()
  await expect(page.locator('#resume [data-kind=work] .bullet .body')).toHaveText(
    rows.map((row) => row.replace('\n', ' ')),
  )
})

test('an Indonesian import lets the author override a guess and return to the job after saving', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/?tailor=1')
  const posting = 'Mengelola gudang setiap Jumat.'
  const job = page.locator('#tailor-copy #tailor-post')
  await job.fill(posting)
  await page.locator('#tailor-copy [data-new=import-file]').click()
  const line = 'Melayani pengunjung toko.'
  const source = ['Rina Contoh', 'Pengalaman Kerja', 'Asisten toko', line, '- Mengecek pesanan.']
  await choose(page, 'senin.docx', docx(source))
  const check = page.locator('#import-checks')
  await expect(check.getByRole('radio', { name: 'Jadikan poin' })).toBeChecked()
  const company = check.getByRole('radio', { name: 'Jadikan nama perusahaan' })
  await company.check()
  await page.locator('#import-review').fill([...source, 'Keahlian', 'Akuntansi'].join('\n'))
  await expect(page.locator('#import-fields')).toContainText('Akuntansi')
  await expect(company).toBeChecked()
  const dialog = page.locator('#import-dialog')
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await expect(dialog.locator('#import-confirm')).toHaveAccessibleName('Buat dan edit CV')
  await dialog.getByRole('button', { name: 'Buat CV dan kembali ke lowongan' }).press('Enter')
  await expect(job).toHaveValue(posting)
  await expect(page.locator('#return-job')).toHaveCount(0)
  await expect(page.locator('#tailor-copy [data-example]')).toBeHidden()
  await expect(page.locator('[data-kind=work] .subtitle')).toHaveText(line)
  await expect(page.locator('[data-kind=work] .bullet .body')).toHaveText('Mengecek pesanan.')
  expect(JSON.stringify(await page.context().storageState({ indexedDB: true }))).not.toContain(posting)
})

test('unstructured imports explain how to make examples available and protect changes until discarded', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 590 })
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/dashboard/')
  await page.locator('#dashboard [data-action=import-file]:visible').first().click()
  await choose(page, 'senin.docx', docx(['Rina Contoh', 'Melayani pengunjung toko.']))
  const notice = page.locator('#import-guidance')
  const review = page.locator('#import-review')
  await expect(notice).toContainText('Pengalaman Kerja')
  await expect(page.locator('#import-confirm')).toBeEnabled()
  const fixed = 'Rina Contoh\nPengalaman Kerja\nAsisten toko\n- Melayani pengunjung toko.'
  await review.fill(fixed)
  await expect(notice).toBeHidden()
  await page.keyboard.press('Escape')
  const prompt = page.getByRole('alertdialog')
  await expect(prompt.getByRole('button', { name: 'Lanjutkan mengedit' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(review).toBeFocused()
  await expect(review).toHaveValue(fixed)
  await page.locator('#import-map').uncheck()
  await expect(notice).toContainText('satu blok')
  await page.locator('#import-dialog header button').click()
  await prompt.getByRole('button', { name: 'Lanjutkan mengedit' }).click()
  await expect(page.locator('#import-map')).not.toBeChecked()
  await page.locator('#import-cancel').click()
  await prompt.getByRole('button', { name: 'Buang perubahan' }).click()
  await expect(page.locator('#import-dialog')).toHaveCount(0)
  await expect(page.locator('.doc-main')).toHaveCount(0)
})

test('PDF imports selectable text across pages into editable education and language fields on a phone', async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 580 },
  })
  try {
    const pdf = await PDFDocument.create()
    for (const block of [
      'Sam Rivera\nsam@example.com\nPendidikan\nBusiness diploma | Central College | 2025',
      'Bahasa\nEnglish and Spanish',
    ]) {
      pdf.addPage().drawText(block, { x: 40, y: 770, size: 12 })
    }
    await page.goto('/editor/?start=blank')
    await page.locator('.start-more summary').tap()
    await page.locator('dialog[open] [data-action=import-file]').tap()
    await page.locator('#import-file').setInputFiles({
      name: 'application.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(await pdf.save()),
    })
    const review = page.locator('#import-review')
    await expect(review).toHaveValue(/Sam Rivera[\s\S]*English and Spanish/)
    const dialog = page.locator('#import-dialog')
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await page.locator('#import-confirm').tap()
    await expect(page.locator('.fullName')).toHaveText('Sam Rivera')
    const school = page.locator('[data-kind=school]')
    await expect(school.locator('.title')).toHaveText('Business diploma')
    await expect(school.locator('.subtitle')).toHaveText('Central College')
    await expect(school.locator('.dates')).toHaveText('2025')
    await expect(page.locator('[data-kind=language] .body')).toHaveText('English and Spanish')
    await school.locator('.title').tap()
    await expect(page.locator('#touch-editor').getByRole('textbox')).toHaveValue('Business diploma')
  } finally {
    await page.close()
  }
})

test('scans, oversized or malformed Word archives and protected files fail without creating drafts', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('.start-more summary').click()
  await page.locator('dialog[open] [data-action=import-file]').click()
  const blank = await PDFDocument.create()
  blank.addPage().drawRectangle({ width: 200, height: 100 })
  const hostile = docx(['<!DOCTYPE secret [<!ENTITY x "no">]>'])
  const expanded = docx(['x'.repeat(2 * 1024 * 1024)])
  const forged = Buffer.from(expanded)
  // Understate the expanded length in both ZIP headers. Streaming extraction
  // must still reject the oversized body.
  forged.writeUInt32LE(512, 22)
  forged.writeUInt32LE(512, forged.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) + 24)
  for (const [name, bytes, error] of [
    ['scan.pdf', await blank.save(), /No readable text/],
    ['protected.docx', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]), /password/],
    ['invalid.docx', hostile, /could not read/],
    ['oversized.docx', expanded, /shorter resume/],
    ['invalid.docx', forged, /could not read/],
  ] as const) {
    await choose(page, name, bytes)
    await expect(page.locator('#import-error')).toHaveText(error)
    await expect(page.locator('#import-confirm')).toHaveCount(0)
    await expect(page.locator('.fullName')).toHaveCount(0)
    await expect(page.locator('#dashboard .empty-list')).toBeVisible()
  }
  await choose(page, 'Retry.docx', docx(['Unstructured text', 'Skills', 'Teamwork']))
  await page.locator('#import-map').uncheck()
  await page.locator('#import-confirm').click()
  await expect(page.locator('[data-kind=custom] .body')).toHaveText('Unstructured text\nSkills\nTeamwork')
  await page.locator('[data-action=library]').click()
  await expect(page.locator('.doc-row')).toHaveCount(1)
})
