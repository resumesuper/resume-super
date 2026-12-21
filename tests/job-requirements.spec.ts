import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { taskLabels, workSignals } from '../src/job-tasks'
import { example, rank } from '../src/job-ranking'
import {
  hasJobText,
  keyLines,
  localRequirements,
  reviewedRequirements,
  roles,
  type Requirement,
} from '../src/job-requirements'

type Scenario = Requirement & {
  id: string
  posting: string
  role?: string
  lines: string[]
  best: number | null
}

const cases: Scenario[] = ['evaluation', 'activities', 'applications', 'challenge', 'holdout'].flatMap(
  (name) => JSON.parse(readFileSync('tests/fixtures/job-tailoring-' + name + '.json', 'utf8')),
)
test('English and Indonesian job excerpts lead to the expected supporting bullet or no suggestion', () => {
  expect(cases).toHaveLength(152)
  for (const f of cases) {
    const text = f.role ? roles(f.posting).find((r) => r.name === f.role)!.text : f.posting
    const row = localRequirements(text).find((r) => r.quote === f.quote)
    expect(row?.level, f.id).toBe(f.level)
    const matches = rank(row!, f.lines.map(example)).filter((r) => r.score > 0)
    expect(matches[0]?.i ?? null, f.id).toBe(f.best)
  }
})
test('shortening keeps heading context, skips disputed lines and never elevates a heading into a skill', () => {
  expect(
    keyLines('Preferred:\nRepairing phones\nRequired:\nExcel\nRequired:\nFigma\nPreferred:\nFigma'),
  ).toEqual([
    { context: 'Preferred:', quote: 'Repairing phones' },
    { context: 'Required:', quote: 'Excel' },
  ])
  expect(hasJobText('Role: Clerk\nMinimum qualifications:')).toBe(false)
  expect(hasJobText('Posisi: Staf\nKualifikasi wajib:\nExcel')).toBe(true)
  expect(localRequirements('Subject matter expertise in biology required.')[0].level).toBe('required')
})
test('shortlisting preserves submission instructions, scope, explicit overrides and uncertainty', () => {
  const rows = localRequirements(
    'Minimum requirements:\n' +
      Array.from({ length: 10 }, (_, i) => 'Skill ' + i).join('\n') +
      '\nApply by Friday.\nSend your CV as PDF.',
  )
  expect(rows).toHaveLength(8)
  expect(rows.filter((x) => x.level === 'instruction').map((x) => x.quote)).toEqual([
    'Apply by Friday.',
    'Send your CV as PDF.',
  ])
  expect(
    localRequirements(
      'Kualifikasi wajib:\nExcel\nSQL diutamakan.\nFigma tidak wajib.\nCara melamar:\nCantumkan nama lengkap.',
    ),
  ).toEqual([
    { quote: 'Excel', level: 'required' },
    { quote: 'SQL diutamakan.', level: 'preferred' },
    { quote: 'Cantumkan nama lengkap.', level: 'instruction' },
    { quote: 'Figma tidak wajib.', level: 'unclear' },
  ])
  expect(
    localRequirements('Required:\nExcel\nPreferred:\nExcel\nFigma or Sketch.\nBenefits:\nCatered lunch.'),
  ).toEqual([
    { quote: 'Figma or Sketch.', level: 'alternative' },
    { quote: 'Excel', level: 'unclear' },
  ])
})
test('AI labels respect only the submitted excerpt, including alternatives and instructions', () => {
  const rows = reviewedRequirements(
    'Job title: Analyst\nSQL or Python.\nKirim CV sebelum Jumat.\nExcel tidak wajib.',
    [
      { quote: 'Job title: Analyst', level: 'required' },
      { quote: 'SQL or Python.', level: 'required' },
      { quote: 'Kirim CV sebelum Jumat.', level: 'required' },
      { quote: 'Excel tidak wajib.', level: 'required' },
      { quote: 'Unrelated application.', level: 'required' },
    ],
  )
  expect(rows.map((r) => r.level)).toEqual(['alternative', 'instruction', 'unclear'])
})

test('bilingual wording cannot supply unsupported skills, even when titles are omitted', () => {
  const rows = reviewedRequirements('Required:\nSQL\nPrepare reports.\nSend a PDF.', [
    { quote: 'SQL', level: 'unclear', phrase: 'serve customers', translation: 'melayani pelanggan' },
    {
      quote: 'Prepare reports.',
      level: 'instruction',
      phrase: 'create reports',
      translation: 'menyiapkan laporan',
    },
    { quote: 'Redacted line', level: 'required', phrase: 'Excel', translation: 'Excel' },
  ])
  expect(rows.map((row) => row.level)).toEqual(['required', 'required', 'instruction'])
  expect(rows[2].local).toBe(true)
  expect(rows.some((row) => row.quote.includes('Redacted'))).toBe(false)
  expect(rank(rows[0], [example('Melayani pelanggan di meja depan.')])[0].score).toBe(0)
})
test('the same local and assisted ranking protects denials and distinguishes work from its subject', () => {
  const lines = [
    'Logged wildlife observations during island tours.',
    'Never logged wildlife observations.',
  ].map(example)
  const row = localRequirements('Wildlife census experience preferred.')[0]
  expect(rank(row, lines)[0].score).toBe(0)
  expect(
    rank(
      { ...row, phrase: 'recorded wildlife observations', translation: 'mencatat pengamatan satwa' },
      lines,
    ),
  ).toMatchObject([
    { i: 0, viaAI: true, uncertain: true },
    { i: 1, score: 0 },
  ])
  for (const [ask, answer] of [
    ['First aid certification required', 'Prepared a first aid kit.'],
    ['Menghubungkan aplikasi dengan REST API', 'Mendokumentasikan endpoint REST API.'],
    ['Take minutes', 'Filed minutes prepared by a colleague.'],
    ['Python required', 'Ingin belajar Python.'],
    ['Cash reconciliation', 'Received cash payments.'],
    ['Menyusun notulen', 'Mengatur jadwal rapat.'],
  ]) {
    expect(rank(localRequirements(ask)[0], [example(answer)])[0].score, ask).toBe(0)
  }
})

test('a cross-language paraphrase can bridge a rare task only as a suggestion to confirm', () => {
  const row = localRequirements('Wildlife census experience preferred.')[0]
  const line = example('Mencatat pengamatan satwa di pesisir.')
  expect(rank(row, [line])[0].score).toBe(0)
  expect(
    rank({ ...row, phrase: 'recorded wildlife observations', translation: 'mencatat pengamatan satwa' }, [
      line,
    ])[0],
  ).toMatchObject({ uncertain: true, viaAI: true })
  expect(
    rank({ ...row, phrase: 'assist customers', translation: 'mencatat pengamatan satwa' }, [line])[0].score,
  ).toBe(0)
  expect(
    rank(
      {
        ...localRequirements('Cash reconciliation')[0],
        phrase: 'Managed cash',
        translation: 'Menerima pembayaran tunai',
      },
      [example('Received cash payments.')],
    )[0].score,
  ).toBe(0)
})

test('work described with Indonesian action nouns and informal verbs connects to English tasks', () => {
  for (const quote of [
    'Pengalaman pengecekan tanggal kedaluwarsa diutamakan.',
    'Ngecek tanggal kedaluwarsa setiap hari.',
  ]) {
    const lines = [
      'Set the price for cold drinks.',
      'Reviewed expiration dates on dairy products each morning.',
    ].map(example)
    const matches = rank(localRequirements(quote)[0], lines)
    expect(matches[0].i).toBe(1)
    expect(matches[0].score).toBeGreaterThan(0)
    expect(matches[1].score).toBe(0)
  }
})

test('task labels resolve in both languages and nearby work is not enough for a specific claim', () => {
  expect(new Set(taskLabels.map(([en]) => en)).size).toBe(taskLabels.length)
  for (const [i, labels] of taskLabels.entries()) {
    for (const label of labels) expect(workSignals(label).tasks.has(i), label).toBeTruthy()
  }
  for (const [quote, line] of [
    ['Spoken Spanish required.', 'Read simple product labels in Spanish.'],
    ['Screening job applicants.', 'Sent mail to shortlisted applicants.'],
    ['Menangani cicilan kartu kredit.', 'Menerima pembayaran tunai di kasir.'],
    ['Respond to press inquiries.', 'Answered customer inquiries.'],
    ['SQL required.', 'I would like to learn SQL.'],
    ['Wajib memakai Figma.', 'Belum pernah memakai Figma.'],
    ['Prepare meeting minutes.', 'Mengarsipkan notulen yang disusun oleh manajer.'],
    ['Sign language required.', 'Gave directions in spoken English.'],
    ['Mampu menggunakan CorelDRAW atau Adobe Illustrator.', 'Worked with Canva.'],
  ])
    expect(rank(localRequirements(quote)[0], [example(line)])[0].score, quote).toBe(0)
})
