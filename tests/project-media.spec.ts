import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { decodeBackup, encodeBackup, makeDraft, validateDraft } from '../src/backup'
import { applicationCopy, profileSelection } from '../src/career-copy'
import { createResume, entry, kinds, section, type Entry } from '../src/model'
import { legacyCases } from './fixtures/m1'

const png = legacyCases.edited.photo

function project(title: string, image = png): Entry {
  return { ...entry('project', title, '', '', '', ['Drew the illustrations.']), image }
}

function portfolio(...projects: Entry[]) {
  const source = createResume(false)
  source.design.template = 'canvas-pro'
  source.sections = [section('project', ...projects)]
  return source
}

test('editable backups keep embedded project images with their own entries, even after a layout change', () => {
  const jpeg = 'data:image/jpeg;base64,' + readFileSync('public/sample.jpg').toString('base64')
  const webp = 'data:image/webp;base64,' + readFileSync('public/previews/classic.webp').toString('base64')
  const data = portfolio(
    project('Poster'),
    project('Lookbook', jpeg),
    { ...project('Hidden client', webp), hidden: true },
    entry('project', 'Text only'),
  )
  const original = makeDraft(data)
  data.design.template = 'classic'
  const restored = decodeBackup(encodeBackup([original, makeDraft(data)]))
  expect(restored.map((d) => d.data)).toEqual([original.data, data])
  expect(restored[0].id).not.toBe(original.id)
  expect(restored[1].data.sections[0].entries[3]).not.toHaveProperty('image')
})

test('one invalid project image rejects the entire backup on import and export', () => {
  const first = makeDraft(createResume(false))
  const second = makeDraft(portfolio(project('Drawing')))
  for (const image of [
    null,
    false,
    {},
    '',
    '/sample.jpg',
    'https://example.org/image.jpg',
    'file:///image.png',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'data:image/png;base64,AAAA',
    png.replace('image/png', 'image/jpeg'),
    png.slice(0, -1),
    png.replace(/=+$/, '') + 'A'.repeat(256 * 1024 + 1),
  ]) {
    const invalid = structuredClone(second)
    Object.assign(invalid.data.sections[0].entries[0], { image })
    const documents = [first, invalid]
    expect(() => encodeBackup(documents)).toThrow()
    expect(() => decodeBackup(JSON.stringify({ format: 'resumesuper', version: 2, documents }))).toThrow()
  }
})

test('the image field is restricted to version two project entries', () => {
  for (const kind of Object.keys(kinds)) {
    if (kind === 'project') continue
    const draft = makeDraft(portfolio(project('Draft')))
    Object.assign(draft.data.sections[0], { kind })
    expect(() => validateDraft(draft)).toThrow(/unsupported fields/)
  }
  const legacy = structuredClone(legacyCases.blank)
  Object.assign(legacy.sections[0], { kind: 'project' })
  Object.assign(legacy.sections[0].entries[0], { image: png })
  expect(() => decodeBackup(JSON.stringify(legacy))).toThrow(/unsupported fields/)
})

test('My profile copies only approved images from visible Canvas Pro project headings with explicit consent', () => {
  const selected = project('Prints')
  selected.format = { title: [{ start: 0, end: 6, href: 'https://example.org/prints' }] }
  const source = portfolio(
    selected,
    project('Private work'),
    { ...project('Hidden work'), hidden: true },
    project(''),
  )
  source.sections.push({ ...section('project', project('Hidden section')), hidden: true })
  const before = structuredClone(source)
  const groups = profileSelection(source)
  expect(groups).toHaveLength(1)
  expect(groups[0].records).toHaveLength(3)
  groups[0].records[1].heading!.included = false
  const destination = { role: 'Artist', company: 'Paper', photo: true, letter: false, fallbackName: 'Copy' }
  const plain = applicationCopy(source, groups, destination)
  expect(encodeBackup([makeDraft(plain)])).not.toContain('data:image/')
  const approved = { ...destination, photo: false, projectImages: true }
  const copy = validateDraft(makeDraft(applicationCopy(source, groups, approved))).data
  const records = copy.sections[0].entries
  expect(records).toHaveLength(2)
  expect(records[0]).toEqual(selected)
  expect(records[1].lines).toEqual(source.sections[0].entries[3].lines)
  expect(records[1]).not.toHaveProperty('image')
  expect(source).toEqual(before)
  source.design.template = 'classic'
  expect(JSON.stringify(applicationCopy(source, groups, approved))).not.toContain('data:image/')
})
