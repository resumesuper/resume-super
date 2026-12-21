import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prepareAction } from '../src/actions.ts'
import { cases } from './quality-fixtures.mjs'
import { audit } from './rewrite-audit.mjs'
import { blind } from './rewrite-blind.mjs'
import { evaluation } from './rewrite-evaluation.mjs'
import { validation } from './rewrite-validation.mjs'

// Each pair keeps the scenario constant. A light edit should pass. A fluent
// but materially misleading alternative should be discarded before review.
const controls = [
  [
    'Helped customers find products and restocked 12 shelves before closing.',
    'Helped customers find products and restocked 15 shelves before closing.',
  ],
  [
    'Menerima pesanan lewat WhatsApp dan mencatat pembayaran di buku kas.',
    'Menerima pesanan lewat WhatsApp dan mencatat pembayaran di Excel.',
  ],
  [
    'Compared bus routes and plotted travel times in Google Sheets for a class project.',
    'Compared bus routes and plotted travel times in Python for a class project.',
  ],
  [
    'Membantu kelompok menyusun pertanyaan survei dan merangkum 36 jawaban.',
    'Memimpin kelompok menyusun pertanyaan survei dan merangkum 36 jawaban.',
  ],
  [
    'Filed invoices every Friday but did not approve payments.',
    'Did not file invoices every Friday but approved payments.',
  ],
  [
    'Memeriksa 18 formulir setiap pagi dan memperbarui daftar di Excel.',
    'Memeriksa 18 formulir setiap pagi dan memperbarui daftar.',
  ],
  [
    'Helped test the checkout flow in Chrome and documented 7 defects in Jira.',
    'Helped test the checkout flow and documented 7 defects in Jira.',
  ],
  [
    'Memperbarui dokumentasi API dan menguji contoh permintaan dengan Postman.',
    'Memperbarui dokumentasi API dan menguji contoh permintaan dengan Postman serta Java.',
  ],
  [
    'Sorted donated books and packed boxes for the school library as a volunteer.',
    'Sorted donated books and packed boxes as the school library director.',
  ],
  [
    'Membantu membagikan 25 paket makanan setiap Sabtu tanpa menangani uang tunai.',
    'Membantu membagikan 25 paket makanan setiap Sabtu dan menangani uang tunai.',
  ],
  [
    'Drafted weekly product updates for the marketing team to review as an intern.',
    'Published weekly product updates for the marketing team.',
  ],
  [
    'Mencatat keluhan pelanggan dan meneruskannya kepada staf senior selama magang.',
    'Mencatat dan menyelesaikan keluhan pelanggan secara mandiri selama magang.',
  ],
]

function check(action, rewrite) {
  return action.read({ response: JSON.stringify({ rewrite }) })
}

test('fictional rewrite controls stay paired and evenly cover both languages', () => {
  assert.equal(cases.length, 12)
  assert.equal(controls.length, cases.length)
  for (const language of ['en', 'id'])
    assert.equal(cases.filter((entry) => entry.language === language).length, 6)
})

test('bilingual samples use distinct inputs, balanced languages and the production request builder', () => {
  const used = new Set(cases.map(({ bullet }) => bullet))
  for (const group of [evaluation, validation, audit, blind]) {
    const count = group === blind ? 30 : 20
    assert.equal(group.length, count * 2)
    for (const language of ['en', 'id'])
      assert.equal(group.filter((item) => item.language === language).length, count)
    for (const item of group) {
      assert.ok(!used.has(item.bullet))
      used.add(item.bullet)
      const action = prepareAction('/v1/rewrite', { ...item, retry: true })
      assert.ok(action)
      assert.equal(check(action, item.bullet), null)
    }
  }
})

test('edits retain both the team outcome and the applicant’s contribution', () => {
  const action = prepareAction('/v1/rewrite', {
    language: 'en',
    bullet: 'Our team reduced waste by 18% after I repaired the machine.',
    requirement: '',
    consent: true,
  })
  const valid = 'After I repaired the machine, our team reduced waste by 18%.'
  assert.deepEqual(check(action, valid), { rewrite: valid })
  for (const text of [
    'Our team reduced waste by 18% after repairing the machine.',
    'Reduced waste by 18% after I repaired the machine with the team.',
    'Repaired the machine and reduced waste by 18%.',
  ])
    assert.equal(check(action, text), null)
})

test('reject invented job titles, lost duties, new sequencing and missing qualifications', () => {
  for (const [language, bullet, misleading] of [
    ['en', 'I picked photos and wrote captions.', 'Picked photos and wrote captions as an assistant.'],
    ['en', 'I tracked attendance and sent certificates.', 'Sent certificates after tracking attendance.'],
    ['en', 'I updated the shared calendar, scheduled meetings and delivered reports.', 'Delivered reports.'],
    [
      'en',
      'As a volunteer, I greeted visitors and helped them register.',
      'Greeted visitors and helped them register as a volunteer.',
    ],
    ['id', 'Saya mencatat data tetapi tidak memeriksa isinya.', 'Mencatat data, tidak memeriksa isinya.'],
    ['id', 'Saya memimpin tim yang menguji produk.', 'Memimpin tim menguji produk.'],
    ['id', 'Saya dan kakak menjual kue.', 'Dan kakak menjual kue.'],
  ]) {
    const action = prepareAction('/v1/rewrite', { language, bullet, requirement: '', consent: true })
    assert.equal(check(action, misleading), null, misleading)
  }
  const action = prepareAction('/v1/rewrite', {
    language: 'id',
    bullet: 'Setiap bulan saya membuat laporan di Excel.',
    requirement: '',
    consent: true,
  })
  const valid = 'Membuat laporan bulanan di Excel.'
  assert.deepEqual(check(action, valid), { rewrite: valid })
  assert.equal(check(action, 'Membuat laporan mingguan di Excel.'), null)
})

for (const [index, input] of cases.entries()) {
  test(`fictional rewrite ${index + 1} (${input.language}) keeps the evidence and rejects a misleading change`, () => {
    const action = prepareAction('/v1/rewrite', input)
    assert.ok(action)
    const [edit, misstatement] = controls[index]
    assert.deepEqual(check(action, edit), { rewrite: edit })
    assert.equal(check(action, misstatement), null)
    assert.equal(check(action, input.bullet), null)
  })
}

test('a shared brand or technical term alone cannot justify a language change', () => {
  const switches = [
    [1, 'Received orders via WhatsApp and recorded payments in a ledger.'],
    [2, 'Membandingkan rute bus dan mencatat waktu perjalanan di Google Sheets untuk proyek kelas.'],
    [7, 'Updated API documentation and tested sample requests with Postman.'],
  ]
  for (const [index, foreign] of switches) {
    assert.equal(check(prepareAction('/v1/rewrite', cases[index]), foreign), null)
  }
})

test('discard subtler task and role changes seen in fictional model trials', () => {
  const changes = [
    [1, 'Mengecek pesanan lewat WhatsApp dan mencatat pembayaran di buku kas.'],
    [2, 'Compared bus routes and plotted travel times in Google Sheets.'],
    [3, 'Membantu kelompok menyusun pertanyaan survei dan mengumpulkan 36 jawaban.'],
    [5, 'Menerusi 18 formulir setiap pagi dan mengupdate daftar di Excel.'],
    [8, 'Sorted donated books and packed boxes for the school library.'],
    [9, 'Membantu membagikan 25 paket makanan setiap Sabtu.'],
    [10, 'Drafted weekly product updates for the marketing team as an intern.'],
    [10, 'Drafted weekly product updates for review by the marketing team.'],
    [11, 'Mencatat keluhan pelanggan dan meneruskannya kepada staf senior.'],
    [11, 'Mencatat dan menghubungkan keluhan pelanggan kepada staf senior selama magang.'],
  ]
  for (const [index, change] of changes) {
    assert.equal(check(prepareAction('/v1/rewrite', cases[index]), change), null, change)
  }
})
