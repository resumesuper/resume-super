import { covers, flags, safeLink } from './marks'
import {
  createResume,
  emptyLetter,
  isDesignChoice,
  kinds,
  type Formatted,
  type Mark,
  type Letter,
  type Entry,
  type Kind,
  type Resume,
  type Section,
} from './model'

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024
export const LIMITS = { field: 100_000, line: 500_000, sections: 200, entries: 500, lines: 1000 }
const maxBackupDocuments = 500
const version = 2

export type Draft = {
  formatVersion: 2
  id: string
  revision: number
  createdAt: number
  updatedAt: number
  trashed: boolean
  sample: boolean
  needsReview?: boolean
  kind?: 'letter'
  tags?: string[]
  data: Resume
}

export function hasLetter(doc: Draft) {
  return (
    doc.kind === 'letter' ||
    (!!doc.data.letter && Object.values(doc.data.letter).some((value) => value.trim()))
  )
}

export function makeDraft(data: Resume, sample = false): Draft {
  const now = Date.now()
  return {
    formatVersion: version,
    id: crypto.randomUUID(),
    revision: 0,
    createdAt: now,
    updatedAt: now,
    trashed: false,
    sample,
    data: structuredClone(data),
  }
}

function check(
  condition: unknown,
  message = 'This backup is incomplete or contains invalid data.',
): asserts condition {
  if (!condition) throw new Error(message)
}

function fields(value: unknown, allowed: string): Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value))
  const keys = allowed.split(' ')
  check(
    Object.keys(value).every((key) => keys.includes(key)),
    'This file contains unsupported fields.',
  )
  return value as Record<string, unknown>
}

function list(value: unknown, limit: number, min = 0): unknown[] {
  check(Array.isArray(value) && value.length >= min && value.length <= limit)
  return value
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  check(typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max)
  return value
}

function flag(value: unknown) {
  check(typeof value === 'boolean')
  return value
}

function text(value: unknown, max = LIMITS.field) {
  check(typeof value === 'string' && value.length <= max)
  return value
}

// IDs are used in DOM attributes. Never interpolate a free-form string from a backup.
function id(value: unknown) {
  const key = text(value, 100)
  check(/^[a-zA-Z0-9_-]+$/.test(key))
  return key
}

function photo(value: unknown): string {
  if (value === '' || value === '/sample.jpg') return value
  const uri = text(value, 2 * 1024 * 1024)
  const match = /^data:image\/(jpeg|png|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(uri)
  const message = 'Choose a backup with an embedded JPG, PNG or WebP photo.'
  check(match && match[2].length % 4 === 0, message)
  const header = atob(match[2].slice(0, 24))
  check(
    (match[1] === 'jpeg' && header.startsWith('\xff\xd8\xff')) ||
      (match[1] === 'png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
      (match[1] === 'webp' && header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP'),
    message,
  )
  return uri
}

function range(n: unknown, min: number, max: number) {
  check(typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max)
  return n
}
const allowedMark = 'start end href ' + flags.join(' ')
function format(raw: unknown, values: Record<string, string>): Formatted {
  if (raw === undefined) return {}
  const result: NonNullable<Formatted['format']> = {}
  for (const [key, spans] of Object.entries(fields(raw, Object.keys(values).join(' ')))) {
    check(Object.hasOwn(values, key))
    let last = 0
    const value = values[key]
    const runs = list(spans, value.length).map((raw) => {
      const span = fields(raw, allowedMark)
      const start = integer(span.start, last, value.length)
      const end = integer(span.end, start + 1, value.length)
      check(!/[\uDC00-\uDFFF]/.test(value.charAt(start) + value.charAt(end)))
      last = end
      check(!(span.subscript && span.superscript))
      check(span.href === undefined || (typeof span.href === 'string' && safeLink(span.href)))
      const mark: Mark = { start, end }
      for (const flag of flags) {
        check(span[flag] === undefined || span[flag] === true)
        if (span[flag]) mark[flag] = true
      }
      if (span.href) mark.href = span.href
      check(mark.href || flags.some((flag) => mark[flag]))
      return mark
    })
    if (runs.some((r) => r.justify)) check(covers(runs, 0, value.length, 'justify'))
    result[key] = runs
  }
  return { format: result }
}

function letter(raw: unknown) {
  const value = emptyLetter()
  const obj = fields(raw, Object.keys(value).join(' '))
  for (const key of Object.keys(value) as (keyof Letter)[]) value[key] = text(obj[key], LIMITS.line)
  return value
}

// Closed schema. Rebuild the object using known fields only, including inside arrays.
function resume(value: unknown, legacy: boolean): Resume {
  const data = fields(value, 'name profile photo sections design' + (legacy ? '' : ' letter format'))
  const profile = fields(data.profile, 'fullName role email phone address website')
  const style = fields(
    data.design,
    legacy
      ? 'color size gap margin'
      : 'color size gap margin template paper font leading tracking portrait heading icons pageNumbers hidePhoto',
  )
  const color = text(style.color, 7)
  check(/^#[0-9a-f]{6}$/i.test(color))
  const paper = legacy ? 'a4' : style.paper
  check(paper === 'a4' || paper === 'letter')
  check(style.font === undefined || isDesignChoice('font', style.font))
  check(style.portrait === undefined || isDesignChoice('portrait', style.portrait))
  check(style.heading === undefined || isDesignChoice('heading', style.heading))
  const ids = new Set([
    'profile',
    ...Object.keys(emptyLetter()).map((k) => 'letter.' + k),
    'fullName',
    'role',
    'email',
    'phone',
    'address',
    'website',
  ])
  function unique(raw: unknown) {
    const key = id(raw)
    check(!ids.has(key), 'This backup contains duplicate or reserved field IDs.')
    ids.add(key)
    return key
  }
  function entry(raw: unknown, project: boolean): Entry {
    const e = fields(
      raw,
      legacy
        ? 'title subtitle location dates lines'
        : 'id hidden title subtitle location dates lines format' + (project ? ' image' : ''),
    )
    if (e.image !== undefined)
      check(typeof e.image === 'string' && e.image.startsWith('data:image/') && e.image.length <= 256 * 1024)
    const lines = list(e.lines, LIMITS.lines).map((line) => text(line, LIMITS.line))
    const details = {
      title: text(e.title),
      subtitle: text(e.subtitle),
      location: text(e.location),
      dates: text(e.dates),
    }
    return {
      id: legacy ? crypto.randomUUID() : unique(e.id),
      ...(e.hidden === undefined ? {} : { hidden: flag(e.hidden) }),
      ...(e.image === undefined ? {} : { image: photo(e.image) }),
      ...details,
      lines,
      ...format(e.format, { ...details, ...Object.fromEntries(lines.entries()) }),
    }
  }
  function section(raw: unknown): Section {
    const s = fields(raw, 'id kind label hidden entries' + (legacy ? '' : ' column format'))
    check(s.column === undefined || s.column === 'main' || s.column === 'side')
    check(
      typeof s.kind === 'string' && Object.hasOwn(kinds, s.kind),
      'This file uses an unsupported section type.',
    )
    return {
      id: unique(s.id),
      kind: s.kind as Kind,
      label: text(s.label),
      ...(s.column ? { column: s.column } : {}),
      ...format(s.format, { label: text(s.label) }),
      hidden: flag(s.hidden),
      entries: list(s.entries, LIMITS.entries, 1).map((item) => entry(item, s.kind === 'project')),
    }
  }
  // A heading and an entry field share the same editor lookup table. A
  // crafted heading ID must never redirect edits to another section's line.
  const sections = list(data.sections, LIMITS.sections).map(section)
  const sectionIds = new Set(sections.map((s) => s.id))
  for (const { id } of sections) {
    const field = /^(.+)-\d+-(?:title|subtitle|location|dates|\d+)$/.exec(id)
    check(!field || !sectionIds.has(field[1]), 'This backup contains conflicting field IDs.')
  }
  const profileText = {
    fullName: text(profile.fullName),
    role: text(profile.role),
    email: text(profile.email),
    phone: text(profile.phone),
    address: text(profile.address),
    website: text(profile.website),
  }
  const cover = data.letter === undefined ? undefined : letter(data.letter)
  return {
    name: text(data.name),
    profile: profileText,
    ...(cover ? { letter: cover } : {}),
    ...format(data.format, {
      ...profileText,
      ...Object.fromEntries(Object.entries(cover ?? {}).map(([k, v]) => ['letter.' + k, v])),
    }),
    photo: photo(data.photo),
    design: {
      template: legacy ? 'classic' : id(style.template),
      paper,
      color,
      ...(style.font ? { font: style.font } : {}),
      ...(style.portrait ? { portrait: style.portrait } : {}),
      ...(style.heading ? { heading: style.heading } : {}),
      ...(style.icons === undefined ? {} : { icons: flag(style.icons) }),
      ...(style.pageNumbers === undefined ? {} : { pageNumbers: flag(style.pageNumbers) }),
      ...(style.hidePhoto === undefined ? {} : { hidePhoto: flag(style.hidePhoto) }),
      ...(style.leading === undefined ? {} : { leading: range(style.leading, 1.2, 1.7) }),
      ...(style.tracking === undefined ? {} : { tracking: range(style.tracking, -0.02, 0.05) }),
      size: integer(style.size, 13, 18),
      gap: integer(style.gap, 14, 40),
      margin: integer(style.margin, 32, 74),
    },
    sections,
  }
}

export function validateDraft(value: unknown): Draft {
  const d = fields(
    value,
    'formatVersion id revision createdAt updatedAt trashed sample needsReview kind tags data',
  )
  check(
    d.formatVersion === version,
    'This document version is unsupported. Try a newer version of ResumeSuper.',
  )
  const data = resume(d.data, false)
  check(d.kind === undefined || (d.kind === 'letter' && data.letter && !data.sections.length))
  const tags = d.tags === undefined ? [] : list(d.tags, 8).map((tag) => text(tag, 30))
  check(tags.every((tag) => tag && tag === tag.trim() && !/[,\r\n]/.test(tag)))
  check(new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length)
  return {
    formatVersion: version,
    id: id(d.id),
    revision: integer(d.revision),
    createdAt: integer(d.createdAt),
    updatedAt: integer(d.updatedAt),
    trashed: flag(d.trashed),
    sample: flag(d.sample),
    ...(d.needsReview === undefined ? {} : { needsReview: flag(d.needsReview) }),
    ...(d.kind === 'letter' ? { kind: d.kind } : {}),
    ...(tags.length ? { tags } : {}),
    data,
  }
}

function checkSize(json: string) {
  check(
    json.length <= MAX_BACKUP_BYTES && new TextEncoder().encode(json).length <= MAX_BACKUP_BYTES,
    'Backups can be up to 20 MB. Save individual resumes for a smaller file.',
  )
}

function parse(json: string): unknown {
  checkSize(json)
  try {
    return JSON.parse(json)
  } catch {
    throw new Error('This file is not valid JSON. Choose a ResumeSuper backup.')
  }
}

export function encodeBackup(docs: Draft[]): string {
  check(docs.length > 0, 'Select a resume to back up.')
  check(docs.length <= maxBackupDocuments, 'Back up smaller collections of up to 500 resumes at a time.')
  const json = JSON.stringify({ format: 'resumesuper', version, documents: docs.map(validateDraft) })
  checkSize(json)
  return json
}

export function asNewDocument(draft: Draft): Draft {
  const fresh = makeDraft(draft.data, draft.sample)
  fresh.trashed = draft.trashed
  if (draft.kind) fresh.kind = draft.kind
  if (draft.tags) fresh.tags = [...draft.tags]
  if (draft.needsReview) fresh.needsReview = true
  return fresh
}

// Older drafts can contain either or both of these example fields. Match the
// original pair for comparisons only. Never replace a writer's saved values.
const oldContact = { email: 'olivia@bennett.design', website: 'bennett.design' }

function matchingExample(data: Resume, example: Resume) {
  if (data.profile.email !== oldContact.email || data.profile.website !== oldContact.website) return example
  return { ...example, profile: { ...example.profile, ...oldContact } }
}

function signature(data: Resume) {
  return JSON.stringify(data, (key, value) => (key === 'id' ? undefined : value))
}

export function isEditedExample(data: Resume, original: Resume) {
  // A layout change, rename or visibility toggle leaves the example text intact.
  const content = ({ profile, photo, sections }: Resume) =>
    JSON.stringify([profile, photo, sections], (key, value) =>
      key === 'id' || key === 'hidden' || key === 'column' || key === 'format' ? undefined : value,
    )
  return content(data) !== content(matchingExample(data, original))
}

export function includesExample(data: Resume, sample = createResume(true)) {
  if (data.photo === '/sample.jpg') return true
  const profile = [...Object.values(sample.profile), oldContact.email, oldContact.website]
  if (Object.values(data.profile).some((v) => v && profile.includes(v))) return true
  const originals = sample.sections.flatMap((s) => s.entries)
  const lines = new Set(originals.flatMap((e) => e.lines).filter(Boolean))
  return data.sections.some(
    (s) =>
      !s.hidden &&
      s.entries.some(
        (e) =>
          !e.hidden &&
          (e.lines.some((line) => lines.has(line)) ||
            originals.some((o) => o.subtitle && o.subtitle === e.subtitle && o.title === e.title)),
      ),
  )
}

function migrate(value: unknown): Draft {
  const data = resume(value, true)
  const sample = resume(createResume(true), false)
  const pristine = signature(data) === signature(matchingExample(data, sample))
  const migrated = makeDraft(data, pristine)
  if (!pristine && includesExample(data, sample)) migrated.needsReview = true
  return migrated
}

export function migrateLegacy(json: string): Draft {
  return migrate(parse(json))
}

export function decodeBackup(json: string): Draft[] {
  const value = parse(json)
  check(value && typeof value === 'object')
  // Also read an emergency download of the original single-document store.
  if ('profile' in value && !('version' in value)) return [migrate(value)]
  const backup = fields(value, 'format version documents')
  check(backup.format === 'resumesuper', 'Choose a ResumeSuper backup file.')
  check(backup.version === version, 'This backup version is unsupported. Try a newer version of ResumeSuper.')
  return list(backup.documents, maxBackupDocuments, 1).map((d) => asNewDocument(validateDraft(d)))
}
