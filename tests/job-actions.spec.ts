import { test, expect } from '@playwright/test'
import { example, rank } from '../src/job-ranking'
import { localRequirements } from '../src/job-requirements'
import { objectLabels, workSignals } from '../src/job-tasks'

test('the same document, tool or customer can be involved in different work', () => {
  for (const [quote, other, real] of [
    [
      'Menagih faktur lewat telepon.',
      'Sent payment reminders by email.',
      'Called clients about overdue invoices.',
    ],
    [
      'Translate Indonesian contracts into English.',
      'Translated service contracts from English into Indonesian.',
      'Menerjemahkan kontrak dari bahasa Indonesia ke bahasa Inggris.',
    ],
    [
      'Prepare staff schedules.',
      'Printed staff schedules prepared by our manager.',
      'Created next week’s duty roster for the kitchen staff.',
    ],
    [
      'Process refunds for customers.',
      'Referred refund requests to the manager for approval.',
      'Issued refunds for returned goods at the service desk.',
    ],
  ]) {
    const row = localRequirements(quote)[0]
    const [winner, rejected] = rank(row, [other, real].map(example))
    expect(winner.i, quote).toBe(1)
    expect(winner.score, quote).toBeGreaterThan(0)
    expect(rejected.score, quote).toBe(0)
  }
})
test('a second alternative can have a different tool and action', () => {
  const row = localRequirements(
    'Applicants must either analyze data with SQL or prepare short training videos.',
  )[0]
  expect(row.level).toBe('alternative')
  const candidates = rank(row, [
    example('Created training videos for volunteer drivers.'),
    example('Booked a room for training.'),
  ])
  expect(candidates[0].score).toBeGreaterThan(0)
  expect(candidates[0]).toMatchObject({ i: 0, uncertain: true })
  expect(
    rank(localRequirements('Analyze data with SQL.')[0], [example('Created training videos for drivers.')])[0]
      .score,
  ).toBe(0)
})
test('generated wording cannot replace a required channel or transfer responsibility', () => {
  for (const [quote, phrase, translation, line] of [
    [
      'Contact customers by phone.',
      'wrote customer emails',
      'menulis surel pelanggan',
      'Wrote customer emails every morning.',
    ],
    [
      'Issue refunds.',
      'forwarded refund requests',
      'meneruskan permintaan pengembalian dana',
      'Forwarded refund requests to the finance team.',
    ],
  ]) {
    const row = localRequirements(quote)[0]
    expect(rank({ ...row, phrase, translation }, [example(line)])[0].score).toEqual(0)
  }
})
test('bilingual object labels resolve to the same work object', () => {
  for (const [key, labels] of objectLabels.entries()) {
    for (const phrase of labels) expect(workSignals(phrase).terms.has(key), phrase).toBeTruthy()
  }
})
