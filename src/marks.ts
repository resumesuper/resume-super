import type { Formatted, Mark, Entry } from './model'

// Plain text stays authoritative. Store sorted, disjoint runs of UTF-16 offsets,
// measured in the same units as DOM ranges and textarea selections.
export type Binding = { owner: Formatted; key: string; value: string }
export const flags = ['bold', 'italic', 'underline', 'subscript', 'superscript', 'justify'] as const
export type Effect = (typeof flags)[number] | 'href'
export function safeLink(value: string) {
  if (!/^(https?:\/\/|mailto:)/i.test(value) || /[\s\\\p{Cc}]/u.test(value) || value.length > 2048)
    return false
  try {
    const url = new URL(value)
    return url.protocol === 'mailto:'
      ? /^[^?@]+@[^?@]+$/.test(url.pathname) && !url.search
      : !!url.hostname && !url.username && !url.password
  } catch {
    return false
  }
}

export function marks({ owner, key }: Binding): Mark[] {
  return owner.format?.[key] ?? []
}
export function put({ owner, key }: Binding, runs: Mark[]) {
  if (runs.length) (owner.format ??= {})[key] = runs
  else if (owner.format) {
    delete owner.format[key]
    if (!Object.keys(owner.format).length) delete owner.format
  }
}
function add(runs: Mark[], run: Mark) {
  if (run.end <= run.start || !(run.href || flags.some((key) => run[key]))) return
  const prev = runs.at(-1)
  if (
    prev &&
    prev.end === run.start &&
    prev.href === run.href &&
    flags.every((key) => prev[key] === run[key])
  )
    prev.end = run.end
  else runs.push(run)
}
export function covers(runs: Mark[], start: number, end: number, key: Effect) {
  let next = start
  for (const run of runs) {
    if (run.start > next) break
    if (run.end > next && run[key]) next = run.end
    if (next >= end) return true
  }
  return false
}
export function toggle(runs: Mark[], start: number, end: number, key: Effect, href?: string) {
  const off = key === 'href' ? !href : covers(runs, start, end, key)
  const result: Mark[] = []
  const points = [...new Set([start, end, ...runs.flatMap((r) => [r.start, r.end])])].sort((a, b) => a - b)
  let i = 0
  for (let n = 1; n < points.length; n++) {
    const a = points[n - 1],
      b = points[n]
    while (i < runs.length && runs[i].end <= a) i++
    const run: Mark = { ...(runs[i]?.start <= a ? runs[i] : {}), start: a, end: b }
    if (a >= start && b <= end) {
      if (off) delete run[key]
      else if (key === 'href') run.href = href
      else {
        if (key === 'subscript') delete run.superscript
        if (key === 'superscript') delete run.subscript
        run[key] = true
      }
    }
    add(result, run)
  }
  return result
}

// Alignment belongs to the whole field. Fill gaps left by replacements,
// reordered phrases and typing at the edges, without extending any links.
export function justify(runs: Mark[], length: number) {
  return covers(runs, 0, length, 'justify') ? runs : toggle(runs, 0, length, 'justify')
}

export function edited(
  runs: Mark[],
  old: string,
  value: string,
  selection?: { anchor: number; focus: number },
) {
  if (!runs.length || value === old) return runs
  // Use the actual selection to disambiguate edits in repeated text.
  const left = selection ? Math.min(selection.anchor, selection.focus) : old.length
  const right = selection ? Math.max(selection.anchor, selection.focus) : 0
  let a = 0,
    b = old.length
  while (a < left && old[a] === value[a]) a++
  const delta = value.length - old.length
  while (b > Math.max(a, right) && b + delta > a && old[b - 1] === value[b + delta - 1]) b--
  const result: Mark[] = []
  for (const r of runs) {
    if (r.end <= a) add(result, { ...r })
    else if (r.start >= b) add(result, { ...r, start: r.start + delta, end: r.end + delta })
    else if (r.start < a && r.end > b) add(result, { ...r, end: r.end + delta })
    else if (r.start < a) add(result, { ...r, end: a })
    else if (r.end > b) add(result, { ...r, start: b + delta, end: r.end + delta })
  }
  return runs[0].justify ? justify(result, value.length) : result
}

export function spliceLines(entry: Entry, index: number, count: number, ...lines: string[]) {
  const saved = entry.format
  if (saved) {
    const delta = lines.length - count
    delete entry.format
    for (const [key, runs] of Object.entries(saved)) {
      const old = Number(key)
      if (old >= index && old < index + count) continue
      const next = old >= index + count ? String(old + delta) : key
      ;(entry.format ??= {})[next] = runs
    }
  }
  entry.lines.splice(index, count, ...lines)
}

// Numeric keys move with their bullets. Title and other named runs stay in place.
export function placeLine(entry: Entry, from: number, to: number, copy: boolean) {
  const text = entry.lines[from]
  const runs = entry.format?.[from]
  if (!copy) spliceLines(entry, from, 1)
  spliceLines(entry, to, 0, text)
  if (runs) (entry.format ??= {})[to] = copy ? structuredClone(runs) : runs
}

export function splitLine(entry: Entry, index: number, start: number, end: number) {
  const line = entry.lines[index]
  const runs = entry.format?.[index] ?? []
  spliceLines(entry, index, 1, line.slice(0, start), line.slice(end))
  for (const r of runs) {
    if (r.start < start) ((entry.format ??= {})[index] ??= []).push({ ...r, end: Math.min(r.end, start) })
    if (r.end > end)
      ((entry.format ??= {})[index + 1] ??= []).push({
        ...r,
        start: Math.max(r.start - end, 0),
        end: r.end - end,
      })
  }
}

// No HTML from a clipboard, backup or imported document is trusted.
export function renderMarks(value: string, runs: Mark[], escape: (s: string) => string) {
  let cursor = 0,
    result = ''
  for (const run of runs) {
    result += escape(value.slice(cursor, run.start))
    let text = escape(value.slice(run.start, run.end))
    if (run.bold) text = '<strong>' + text + '</strong>'
    if (run.italic) text = '<em>' + text + '</em>'
    if (run.underline) text = '<u>' + text + '</u>'
    if (run.subscript) text = '<sub>' + text + '</sub>'
    if (run.superscript) text = '<sup>' + text + '</sup>'
    if (run.href && safeLink(run.href))
      text =
        '<a href="' +
        escape(run.href) +
        '" rel="noopener noreferrer" target="_blank" tabindex="-1">' +
        text +
        '</a>'
    result += text
    cursor = run.end
  }
  result += escape(value.slice(cursor))
  return runs[0]?.justify ? '<span class="justified">' + result + '</span>' : result
}
