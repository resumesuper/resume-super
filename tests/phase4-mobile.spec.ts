import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

test.use({ hasTouch: true, viewport: { width: 320, height: 590 } })

test('an Indonesian applicant can follow Simpan & lanjut through a first application and reopen the result', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').tap()
  const editor = page.locator('#touch-editor')
  const input = editor.getByRole('textbox')
  const next = editor.getByLabel('Simpan & lanjut')
  await expect(next.getByText('Simpan & lanjut')).toBeVisible()
  await expect(input).toHaveAccessibleDescription(/1\/6 · Data diri/)
  for (const [label, value] of [
    ['Nama Anda', 'Nita Rahma'],
    ['Posisi yang dilamar', 'Asisten penjualan'],
    ['Email', 'nita@example.com'],
    ['Telepon', ''],
    ['Kota, provinsi', 'Malang'],
    ['Situs web', ''],
    ['Gelar', 'Diploma Bisnis'],
    ['Periode', '2025'],
    ['Sekolah', 'Universitas Contoh'],
    ['Lokasi', 'Malang'],
    ['Judul', 'Pameran kampus'],
    ['Periode', '2025'],
    ['Organisasi', 'BEM'],
    ['Lokasi', 'Malang'],
    ['Poin 1', 'Mengatur meja pendaftaran untuk 80 peserta.'],
  ]) {
    await expect(input).toBeFocused()
    await expect(input).toHaveAccessibleName(label)
    if (value) await input.fill(value)
    await next.tap()
  }
  await expect(input).toHaveAccessibleName('Tulis keahlian')
  await input.fill('Bahasa Indonesia, bahasa Inggris')
  await editor.getByLabel('Simpan dan edit kolom sebelumnya').tap()
  await expect(input).toHaveAccessibleDescription(/5\/5 · Proyek · BEM/)
  await input.fill('Batalkan perubahan ini')
  await editor.getByText('Batal', { exact: true }).tap()
  const project = page.locator('[data-kind=project] .body')
  await expect(project).toBeFocused()
  await expect(page.locator('#status')).toHaveText('Disimpan lokal')
  await page.reload()
  await expect(project).toContainText('80 peserta')
  await expect(page.locator('[data-kind=project] .section-name')).toHaveText('Proyek')
  await page.locator('.review-btn').tap()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await expect(page.locator('.issue')).toHaveCount(0)
  await page.keyboard.press('Escape')
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').tap()])
  const data = new Uint8Array(await readFile(await download.path()))
  const task = getDocument({ data })
  const pdf = await task.promise
  expect(pdf.numPages).toBe(1)
  const { items } = await (await pdf.getPage(1)).getTextContent()
  const text = items.map((item) => ('str' in item ? item.str : '')).join(' ')
  await task.destroy()
  for (const value of [
    'Nita Rahma',
    'Diploma Bisnis',
    'Universitas Contoh',
    'Pameran kampus',
    '80 peserta',
    'bahasa Inggris',
  ])
    expect(text).toContain(value)
  expect(text).not.toMatch(/Batalkan|Olivia|Relawan|Situs web/i)
})

test('phone editors can rename headings deliberately and retain unsaved text across rotation', async ({
  page,
}) => {
  await page.goto('/editor/?example=1')
  const work = page.locator('[data-kind=work].part')
  const heading = work.locator('.section-name')
  const editor = page.locator('#touch-editor')
  const input = editor.getByRole('textbox')
  await heading.tap()
  await input.fill('Recent experience')
  await editor.getByLabel('Save & next').tap()
  await expect(input).toHaveAccessibleName('Position held')
  await page.keyboard.press('Escape')
  await expect(heading).toHaveText('Recent experience')
  const bullet = work.locator('.body').first()
  const original = await bullet.innerText()
  await bullet.tap()
  await input.fill('Unsaved line')
  for (const [width, height] of [
    [540, 180],
    [700, 185],
    [320, 240],
    [320, 590],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(editor).toHaveCSS('--visible-height', height + 'px')
    await expect(input).toHaveValue('Unsaved line')
    await expect(input).toBeInViewport({ ratio: 1 })
    for (const name of ['Cancel', 'Add bullet', 'Save & close', 'Writing help', 'Save and manage bullet']) {
      await expect(editor.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
    }
  }
  await page.keyboard.press('Escape')
  await expect(bullet).toHaveText(original)
})
