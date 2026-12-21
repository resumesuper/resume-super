import { expect, test } from '@playwright/test'
import { evidenceKeys, evidenceScore, matchedTopics, relatedTopics, topics } from '../src/job-evidence'
import { terms } from '../src/job-terms'

const request = (text: string) => evidenceKeys(text, true, terms)
const example = (text: string) => evidenceKeys(text, false, terms)
const score = (quote: string, line: string) => evidenceScore(request(quote), example(line))

test('both labels for each topic lead back to the same task and explanation', () => {
  for (const [index, [en, id]] of topics.entries()) {
    expect(relatedTopics(en), en).toContain(index)
    expect(relatedTopics(id), id).toContain(index)
    expect(matchedTopics(request(en), example(id)), en).toEqual([index])
    expect(matchedTopics(request(id), example(en)), id).toEqual([index])
    expect(score(id, en), id).toBeGreaterThan(0)
  }
  expect(relatedTopics('Took orders.')).toEqual([0])
})

test('different wording can connect a requirement to an action in the other language', () => {
  for (const [quote, line] of [
    ['Order processing required', 'Mencatat 1.200 pesanan dari pelanggan toko.'],
    ['Pemrosesan pesanan', 'Handled 25+ online customer orders daily.'],
    ['Pengecekan stok', 'Counted stock every Friday.'],
    ['Inventory control', 'Memantau ketersediaan stok di gudang.'],
    ['Customer service', 'Membantu 50 pelanggan mencari barang.'],
    ['Melayani pelanggan', 'Answered customer inquiries over the phone.'],
    ['Wajib menangani keluhan pelanggan', 'Resolved customer complaints in person.'],
    ['Cash handling', 'Menghitung uang tunai di akhir hari.'],
    ['Entri data', 'Entered 300 student records into the register.'],
    ['Event coordination', 'Menyelenggarakan seminar kampus.'],
    ['Analisis data', 'Analysed survey data for a class project.'],
    ['Sales reporting', 'Menyusun laporan penjualan mingguan.'],
    ['Invoicing', 'Menerbitkan faktur setiap bulan.'],
    ['Meeting scheduling', 'Mengatur jadwal rapat dengan pemasok.'],
    ['Social-media management', 'Mengelola media sosial toko keluarga.'],
    ['Pengujian aplikasi', 'Tested software releases for a client.'],
    ['Patient care', 'Merawat pasien rawat jalan.'],
    ['Penyuntingan video', 'Edited videos for the student newspaper.'],
    ['Pembuatan konten', 'Created video content for a school club.'],
    ['English required', 'Memandu tur dalam bahasa Inggris.'],
  ])
    expect(score(quote, line), quote).toBeGreaterThan(0)
})

test('shared nouns, qualifications and similar tool names cannot substitute for the requested skill', () => {
  for (const [quote, line] of [
    ['Data entry required', 'Responsible for data analysis.'],
    ['Layanan pelanggan', 'Mencatat data pelanggan di formulir.'],
    ['Cash handling', 'Accepted card payments.'],
    ['Penanganan keluhan', 'Melayani pelanggan di meja depan.'],
    ['Event planning', 'Updated the event website.'],
    ['First aid certificate required', 'Checked first aid supplies only.'],
    ['Sertifikasi P3K', 'Menyiapkan kotak P3K.'],
    ['Minimum two years of customer service', 'Two years managing orders.'],
    ['Mahir menggunakan Excel', 'Mahir menggunakan Google Sheets.'],
    ['Google Docs', 'Shared Google Sheets with clients.'],
    ['Power BI dashboards', 'Created dashboards in Tableau.'],
    ['Java developer', 'JavaScript developer.'],
    ['SQL queries', 'Wrote NoSQL queries.'],
    ['C++ applications', 'Maintained applications in C#.'],
    ['Go required', 'Packed orders to go.'],
    ['SQL', 'See https://example.org/sql or sql@example.org.'],
    ['Social media', 'Wrote <a href="https://example.org/social-media">links</a>.'],
  ])
    expect(score(quote, line), quote).toBe(0)
})

test('negative claims and aspirations in either language are not experience', () => {
  for (const line of [
    'I didn’t use SQL.',
    'I have never used SQL.',
    'I am unfamiliar with SQL.',
    'I hope to learn SQL.',
    'Belum pernah memakai SQL.',
    'Saya tidak menguasai SQL.',
    'Mengolah data tanpa SQL.',
    'Saya ingin mempelajari SQL.',
  ])
    expect(score('SQL', line), line).toBe(0)
  expect(score('SQL not required.', 'Used SQL.')).toBe(0)
  expect(score('SQL tidak wajib.', 'Menggunakan SQL.')).toBe(0)
  for (const line of [
    'Mencatat pesanan agar tim tidak perlu memakai SQL.',
    'Recorded orders so staff would not have to use SQL.',
  ]) {
    expect(score('SQL required.', line)).toBe(0)
    expect(score('Order processing', line)).toBeGreaterThan(0)
  }
})

test('an example covering the requested task and tool outranks a tool name alone', () => {
  const quote = 'Analisis data menggunakan Excel'
  expect(score(quote, 'Analyzed sales data in Excel.')).toBeGreaterThan(score(quote, 'Excel.'))
  expect(score(quote, 'Menganalisis data penjualan dengan Python.')).toBe(0)
  expect(score('SQL or Excel', 'Menggunakan Excel.')).toBeGreaterThan(0)
  expect(score('SQL or Excel', 'Used Excel and SQL.')).toBeGreaterThan(score('SQL or Excel', 'Excel.'))
  expect(score('Node.js', 'Developed a NodeJS service.')).toBeGreaterThan(0)
  expect(score('Power BI', 'Membuat dasbor PowerBI.')).toBeGreaterThan(0)
  expect(score('Google Sheets', 'Menggunakan Google Spreadsheet.')).toBeGreaterThan(0)
})
