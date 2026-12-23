import { LIMITS } from './backup'
import { createResume, entry, section, isText, type Entry, type Kind, type Resume } from './model'
import { ImportError, type PdfWraps } from './read-file'

// Match complete headings only. Keep the author's wording and language.
const headings = {
  summary:
    /^(summary|professional summary|personal statement|profile|about me|objective|ringkasan|profil|tentang saya)$/i,
  work: /^(work( history| experience)?|professional experience|community experience|pengalaman sosial|employment( history)?|experience|pengalaman( kerja)?|riwayat pekerjaan)$/i,
  school: /^(education|qualifications|academic background|pendidikan|riwayat pendidikan)$/i,
  skills:
    /^(skills|technical skills|keahlian teknis|tools and techniques|alat dan teknik|core skills|key skills|competencies|keahlian|keterampilan)$/i,
  project:
    /^(projects?|selected projects|personal projects|engineering projects|selected work|programs?|proyek teknik|karya pilihan|proyek)$/i,
  volunteer: /^(volunteer( work| experience|ing)?|relawan|pengalaman relawan)$/i,
  certificate: /^(certifications?|certificates?|licenses|sertifikasi|sertifikat)$/i,
  language: /^(languages?|bahasa)$/i,
  custom:
    /^(awards|honou?rs|interests|publications|references|activities|training|penghargaan|minat|publikasi|referensi|pelatihan)$/i,
}
const divider = /[|·•\t]| {3,}/
const bullet = /^(?:[•●▪◦‣]|[-*–]\s)\s*/
const year = String.raw`(?:(?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|oct|okt|nov|dec|des|expected)[a-z]{0,6}\.?\s+)?(?:19|20)\d{2}`
const date = new RegExp(
  String.raw`(?:^|\s)(${year}(?:\s*(?:[-–—]|to)\s*(?:${year}|present|current|now|sekarang|saat ini))?)$`,
  'i',
)

function profile(lines: string[], p: Resume['profile']) {
  const other: string[] = []
  for (const row of lines) {
    const parts = row
      .split(divider)
      .map((v) => v.trim())
      .filter(Boolean)
    for (let part of parts) {
      if (!p.email && part.includes('@')) {
        const email = part.match(/[^\s@,;:]{1,100}@[^\s@,;]{1,255}\.[^\s@,;]{1,64}/)
        if (email) {
          p.email = email[0]
          part = part
            .replace(email[0], '')
            .replace(/^email\s*:\s*/i, '')
            .trim()
        }
      }
      if (!part) continue
      const phone = part.replace(/^(?:phone|tel|mobile|telepon)\s*:\s*/i, '')
      if (!p.phone && /^\+?[\d() .-]{6,}$/.test(phone)) p.phone = phone
      else if (!p.website && /^(?:https?:\/\/)?[^\s@.]+\.\S+$/i.test(part)) p.website = part
      else if (!p.fullName && part.length <= 100 && /^[\p{L}\p{M} .,'’-]+$/u.test(part)) p.fullName = part
      else if (!p.address && part.length <= 120 && (part.includes(',') || parts.length > 2)) p.address = part
      else if (!p.role && part.length <= 100 && !bullet.test(part)) p.role = part
      else other.push(part)
    }
  }
  return other
}

// Some PDFs draw the bullet separately from the text. A sentence just below
// a title can then be mistaken for an employer. Only suggest a change for
// a standalone line, never a dated or delimited header.
type Check = (kind: Kind, title: string, line: string, previous?: string) => boolean
function looksLikeTask(line: string) {
  if (divider.test(line) || /\b(?:inc|ltd|co|corp|pt|tbk)\.$/i.test(line)) return false
  const words = line.split(/\s+/)
  if (words.length < 3) return false
  const action = /^(?:[a-z]{3,}ed|led|built|ran|wrote|taught|sold|grew|made|me(?:n|m|l|r)[a-z]{3,})$/i
  return (
    (action.test(words[0]) && /^[\p{Ll}\d]/u.test(words[1])) ||
    (words.length >= 5 && /[.!?]$/.test(line) && words.some((word) => /^\p{Ll}/u.test(word)))
  )
}

// A header can be a single row ("Title · Dates · Employer · City"), or
// span several lines. Keep ambiguous material as editable highlights.
function records(kind: Kind, rows: string[], check: Check, joins: Set<number>) {
  const entries: Entry[] = []
  let current: Entry | undefined
  let reviewed: Entry | undefined
  for (const [index, line] of rows.entries()) {
    if (!line) {
      // A field correction must not merge the following entry into this one.
      if (current?.lines.length || current?.dates || current === reviewed) current = undefined
      continue
    }
    const isBullet = bullet.test(line)
    // Require a PDF hint for these two physical rows within the same entry.
    // A blank line, explicit new bullet or edited row breaks the association.
    const previous = rows[index - 1]
    if (
      current?.lines.length &&
      !isBullet &&
      previous &&
      joins.has(index) &&
      check(kind, current.title, line, previous)
    ) {
      current.lines[current.lines.length - 1] += ' ' + line
      continue
    }
    const parts = line
      .split(divider)
      .map((v) => v.trim())
      .filter(Boolean)
    const hasDate = !isBullet && parts.some((part) => date.test(part))
    if (!current || (current.dates && hasDate && !/[.!?]$/.test(line))) {
      current = entry(kind, '', '', '', '', [])
      entries.push(current)
    }
    if (isBullet || current.lines.length || (current.title && current.subtitle && !hasDate)) {
      current.lines.push(line.replace(bullet, '') || line)
      continue
    }
    if (
      current.title &&
      !current.subtitle &&
      !hasDate &&
      (kind === 'project' || kind === 'work' || kind === 'volunteer') &&
      looksLikeTask(line)
    ) {
      reviewed = current
      if (check(kind, current.title, line)) current.lines.push(line)
      else current.subtitle = line
      continue
    }
    for (let part of parts) {
      const dates = part.match(date)
      if (!current.dates && dates && (part.length < 125 || dates[0] === part)) {
        current.dates = dates[1]
        part = part.slice(0, dates.index).trim()
      }
      if (!part) continue
      if (!current.title) current.title = part
      else if (!current.subtitle) current.subtitle = part
      else if (!current.location) current.location = part
      else current.lines.push(part)
    }
  }
  return entries
}

function paragraph(rows: string[], joins: Set<number>) {
  return rows
    .map((row, i) => (joins.has(i) ? ' ' : '\n') + row)
    .join('')
    .trim()
}

export function mapResume(
  text: string,
  organize = true,
  check: Check = () => true,
  wraps: PdfWraps = new Map(),
) {
  const data = createResume(false)
  if (!organize) {
    const block = section('custom', entry('custom', '', '', '', '', [text]))
    block.label = ''
    data.sections = [block]
    return data
  }
  data.sections = []
  let active: { kind: Kind; label: string } | undefined
  let rows: string[] = []
  const joins = new Set<number>()
  const seen = new Map<string, number>()
  function flush() {
    if (!rows.some(Boolean) && !active) return
    if (!active) rows = profile(rows, data.profile)
    if (active && !rows.some(Boolean)) {
      // Even a heading with no body is source text, not an empty prompt.
      rows = [active.label]
      active = undefined
    }
    if (rows.some(Boolean)) {
      const kind = active?.kind ?? 'custom'
      const entries = isText(kind)
        ? [entry(kind, '', '', '', '', [paragraph(rows, joins)])]
        : records(kind, rows, check, joins)
      if (entries.length > LIMITS.entries || entries.some((e) => e.lines.length > LIMITS.lines))
        throw new ImportError('Split long sections into smaller sections before importing.')
      const block = section(kind, ...entries)
      block.label = active?.label ?? ''
      data.sections.push(block)
    }
    rows = []
    joins.clear()
  }
  const kinds = Object.keys(headings) as Kind[]
  for (const row of text.split(/\r?\n/)) {
    const line = row.trim()
    const occurrences = wraps.get(line)
    if (occurrences) {
      const index = seen.get(line) ?? 0
      seen.set(line, index + 1)
      const wrap = occurrences[index]
      if (
        wrap &&
        wrap.previous === rows.at(-1) &&
        (wrap.marked || (!divider.test(line) && !date.test(line)))
      ) {
        // Only explicit PDF grouping can override a line break in free text.
        if (active && (wrap.marked || !isText(active.kind))) joins.add(rows.length)
        // Even a complete heading word can be the last word of a marked bullet.
        if (wrap.marked) {
          rows.push(line)
          continue
        }
      }
    }
    const colon = line.indexOf(':')
    const label = colon < 0 ? line : line.slice(0, colon).trim()
    const kind = kinds.find((k) => headings[k].test(label))
    if (kind) {
      flush()
      active = { kind, label }
      if (colon >= 0) rows.push(line.slice(colon + 1).trim())
    } else rows.push(line)
  }
  flush()
  if (data.sections.length > LIMITS.sections)
    throw new ImportError('This resume has too many sections. Try importing a shorter copy.')
  if (!data.sections.length) data.sections = [section('summary')]
  return data
}
