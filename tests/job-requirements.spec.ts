import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { evidenceKeys, evidenceScore, negated } from '../src/job-evidence'
import {
  hasJobText,
  keyLines,
  localRequirements,
  reviewedRequirements,
  roles,
  type Requirement,
} from '../src/job-requirements'
import { terms } from '../src/job-terms'

type Scenario = Requirement & {
  id: string
  posting: string
  role?: string
  lines: string[]
  best: number | null
}

const cases: Scenario[] = ['evaluation', 'activities', 'applications', 'challenge'].flatMap((name) =>
  JSON.parse(readFileSync('tests/fixtures/job-tailoring-' + name + '.json', 'utf8')),
)
test('English and Indonesian job excerpts lead to the expected supporting bullet or no suggestion', () => {
  expect(cases).toHaveLength(112)
  for (const f of cases) {
    const text = f.role ? roles(f.posting).find((r) => r.name === f.role)!.text : f.posting
    const row = localRequirements(text).find((r) => r.quote === f.quote)
    expect(row?.level, f.id).toBe(f.level)
    const query = evidenceKeys(f.quote, true, terms)
    const matches =
      row!.level === 'instruction' || negated(f.quote)
        ? []
        : f.lines
            .map((line, i) => ({ i, score: evidenceScore(query, evidenceKeys(line, false, terms)) }))
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score)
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
