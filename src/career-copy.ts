import { portfolio } from './catalog'
import { emptyLetter, isText, type Entry, type Mark, type Resume, type Section } from './model'
import { justify } from './marks'

type Choice = { included: boolean; text: string }
type Part = Choice & { offset: number; separator: string }
type Line = { index: number; parts: Part[] }
export type RecordChoice = { source: Entry; heading?: Choice; lines: Line[] }
export type Selection = { source: Section; records: RecordChoice[] }
export type Destination = {
  role: string
  company: string
  letter: boolean
  photo: boolean
  projectImages?: boolean
  fallbackName: string
}

// Skills often live in a single comma-separated line. Retain original UTF-16
// offsets so selecting a subset keeps links and emphasis on the right words.
function splitLine(value: string, skills: boolean): Part[] {
  if (!value.trim()) return []
  const whole = [{ text: value, offset: 0, separator: '', included: true }]
  if (!skills) return whole
  const parts: Part[] = []
  let last = 0
  for (const match of value.matchAll(/[^,;•\n]+/gu)) {
    const text = match[0].trim()
    if (!text) continue
    if (parts.length >= 500) return whole
    const offset = match.index! + match[0].indexOf(text)
    parts.push({ text, offset, separator: value.slice(last, offset), included: true })
    last = offset + text.length
  }
  return parts.length > 1 ? parts : whole
}

// Mirror the fields visible on the page. A text-only section may still have
// old title or date fields in an imported file. Never match or copy those.
export function profileSelection(data: Resume): Selection[] {
  return data.sections.flatMap((source) => {
    if (source.hidden) return []
    const records = source.entries.flatMap((entry) => {
      if (entry.hidden) return []
      const text = isText(source.kind)
        ? ''
        : [entry.title, entry.subtitle, entry.location, entry.dates].filter((item) => item.trim()).join(' · ')
      const heading = text ? { text, included: true } : undefined
      const lines = entry.lines
        .map((value, index) => ({ index, parts: splitLine(value, source.kind === 'skills') }))
        .filter(({ parts }) => parts.length)
      return heading || lines.length ? [{ source: entry, heading, lines }] : []
    })
    return records.length ? [{ source, records }] : []
  })
}

function selectedLine(source: Entry, { index, parts }: Line) {
  const runs = source.format?.[index] ?? []
  if (parts.every((part) => part.included)) return { value: source.lines[index], runs }
  let value = ''
  const kept: Mark[] = []
  let startRun = 0
  for (const part of parts) {
    if (!part.included) continue
    if (value) value += part.separator
    const shift = value.length - part.offset
    while (startRun < runs.length && runs[startRun].end <= part.offset) startRun++
    for (let i = startRun; i < runs.length && runs[i].start < part.offset + part.text.length; i++) {
      const run = runs[i]
      const start = Math.max(run.start, part.offset)
      const end = Math.min(run.end, part.offset + part.text.length)
      if (end > start) kept.push({ ...run, start: start + shift, end: end + shift })
    }
    value += part.text
  }
  return { value, runs: runs[0]?.justify ? justify(kept, value.length) : kept }
}

function selectedRecord({ source, heading, lines }: RecordChoice, projectImages: boolean): Entry[] {
  if (heading && !heading.included) return []
  const format: Record<string, Mark[]> = {}
  const entry: Entry = { id: source.id, title: '', subtitle: '', dates: '', location: '', lines: [] }
  if (heading) {
    if (projectImages && source.image) entry.image = source.image
    for (const field of ['title', 'subtitle', 'dates', 'location'] as const) {
      entry[field] = source[field]
      if (source.format?.[field]) format[field] = source.format[field]
    }
  }
  for (const line of lines) {
    const { value, runs } = selectedLine(source, line)
    if (!value) continue
    if (runs.length) format[entry.lines.length] = runs
    entry.lines.push(value)
  }
  if (Object.keys(format).length) entry.format = format
  return heading || entry.lines.length ? [entry] : []
}

export function applicationCopy(
  data: Resume,
  selections: Selection[],
  { role, company, photo, projectImages, letter, fallbackName }: Destination,
): Resume {
  const format = Object.fromEntries(
    Object.entries(data.format ?? {}).filter(
      ([key]) => Object.hasOwn(data.profile, key) && (key !== 'role' || data.profile.role === role),
    ),
  )
  const name = [role, company].filter(Boolean).join(' – ') || fallbackName
  return {
    name: name.slice(0, 240).replace(/[\uD800-\uDBFF]$/, ''),
    profile: { ...data.profile, role },
    ...(Object.keys(format).length ? { format } : {}),
    photo: photo && !data.design.hidePhoto && data.photo.startsWith('data:') ? data.photo : '',
    design: { ...data.design },
    sections: selections.flatMap(({ source, records }) => {
      const entries = records.flatMap((record) =>
        selectedRecord(record, !!projectImages && portfolio(data.design.template)),
      )
      return entries.length ? [{ ...source, entries }] : []
    }),
    ...(letter ? { letter: { ...emptyLetter(), subject: role, recipient: company } } : {}),
  }
}
