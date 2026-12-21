import { negated } from './job-evidence'

type Level = 'required' | 'preferred' | 'instruction' | 'unclear' | 'alternative'
export type Requirement = { quote: string; level: Level; phrase?: string }
const role =
  /^(?:[-*•]\s*|\d+[.)]\s*)?(?:role|position|job title|job role|posisi(?: pekerjaan)?|jabatan|lowongan(?: kerja)?)\s*[:–—-]\s*(.+)$/i
const instruction =
  /\b(?:pdf|docx?|deadline|subject line|email subject|subject(?=:)|file ?name|how to apply|(?:submit|attach|upload|include|send|provide|enclose|e-?mail)\b.{0,60}\b(?:your application|application|cv|resum[eé]|letter|portfolio|work samples?|documents?|via email)|(?:apply|applications? (?:due|close)) (?:by|via|before|on|through|at)|do not use ai|no (?:generative )?ai|ai tools (?:are )?(?:not|prohibited)|batas (?:waktu|akhir|pendaftaran)|tenggat|paling lambat|lamaran (?:ditutup|dikirim)|subjek|subyek|nama (?:berkas|file)|cara (?:melamar|pendaftaran)|(?:kirim(?:kan)?|unggah|lampirkan|sertakan|cantumkan)\b.{0,60}\b(?:lamaran|cv|resume|portofolio|contoh karya|berkas|dokumen|surat|email)|(?:dilarang|jangan|tidak boleh) (?:menggunakan |gunakan )?(?:alat )?ai)\b/i
const required =
  /\b(?:required|must(?:-have)?|essential|mandatory|minimum|compulsory|at least|requirements?|needs? to|wajib|harus|minimal|sekurang-kurangnya|setidaknya|syarat|persyaratan|diperlukan|dipersyaratkan)\b/i
const preferred =
  /\b(?:prefer(?:red|s)?|desirable|optional|nice[- ]to[- ]have|a plus|an advantage|a bonus|ideally|diutamakan|nilai (?:tambah|plus)|lebih (?:disukai|diutamakan)|opsional|menjadi kelebihan|merupakan keunggulan)\b/i
const alternative = /\b(?:or|atau|maupun sebagai alternatif|alternatively|sebagai alternatif)\b/i

export function roles(text: string) {
  const list: { name: string; start: number }[] = []
  for (const line of text.matchAll(/[^\r\n]+/g)) {
    const name = role.exec(line[0].trim())?.[1]
    if (name && name.length <= 120) list.push({ name, start: line.index })
  }
  return list.length < 2 || list.length > 100
    ? []
    : list.map(({ name, start }, i) => ({
        name,
        text: text.slice(start, list[i + 1]?.start).trim(),
      }))
}

// Use a heading only until the next section. An explicit qualification on
// a line overrides it. Merely describing a responsibility is not a must.
function heading(quote: string): Level | 'duties' | 'other' | undefined {
  const name = quote.replace(/[:：]\s*$/, '').trim()
  if (
    /^(?:(?:preferred|desired|optional|desirable|additional) (?:qualifications|skills|requirements)|preferred|optional|nice[- ]to[- ]haves?|bonus points|diutamakan|nilai (?:tambah|plus)|kualifikasi (?:tambahan|yang diutamakan)|lebih disukai)$/i.test(
      name,
    )
  )
    return 'preferred'
  if (
    /^(?:(?:(?:minimum|basic|key|job|required|essential|mandatory) )?(?:requirements?|qualifications|skills)|required|must[- ]haves?|wajib|(?:syarat|persyaratan|kualifikasi)(?: (?:utama|minimum|minimal|wajib|pekerjaan|umum|khusus))?)$/i.test(
      name,
    )
  )
    return /^(?:qualifications|skills|kualifikasi)$/i.test(name) ? 'duties' : 'required'
  if (
    /^(?:how to apply|application (?:process|instructions)|cara (?:melamar|pendaftaran)|petunjuk (?:lamaran|pendaftaran))$/i.test(
      name,
    )
  )
    return 'instruction'
  if (
    /^(?:(?:key |job |main |your )?(?:responsibilities|duties|job description)|what (?:we.re looking for|you.ll (?:do|bring)|you will do)|about you|tugas(?: utama)?|tanggung jawab(?: utama)?|tugas dan tanggung jawab|deskripsi (?:pekerjaan|tugas)|kriteria)$/i.test(
      name,
    )
  )
    return 'duties'
  if (
    /^(?:benefits|perks|what we offer|about (?:us|the company|the role)|company description|additional information|our values|tentang (?:kami|perusahaan)|fasilitas|tunjangan|keuntungan|informasi tambahan)$/i.test(
      name,
    )
  )
    return 'other'
  if (/[:：]$/.test(quote)) return 'unclear'
}

function explicit(quote: string): Level | undefined {
  if (instruction.test(quote)) return 'instruction'
  if (negated(quote)) return 'unclear'
  if (alternative.test(quote)) return 'alternative'
  const must = required.test(quote),
    nice = preferred.test(quote)
  if (must && nice) return 'unclear'
  if (nice) return 'preferred'
  if (must) return 'required'
}

function extract(text: string) {
  let section: ReturnType<typeof heading>
  let context = ''
  const rows = new Map<string, Requirement & { priority: number; context: string; conflict?: boolean }>()
  for (const line of text.split(
    /[\r\n\u2028\u2029•]+|(?<=[.!?;])\s+|(?<=\b(?:required|preferred|wajib|diutamakan)),\s+/i,
  )) {
    const quote = line.replace(/^[\s*-]+/, '').trim()
    if (!quote || role.test(quote) || quote.length > 360) continue
    const header = heading(quote)
    if (header) {
      section = header
      context = quote
      continue
    }
    const level =
      section === 'instruction'
        ? 'instruction'
        : (explicit(quote) ??
          (section === 'duties' || section === 'other' ? 'unclear' : section) ??
          'unclear')
    if (section === 'other' && level === 'unclear') continue
    const priority = level === 'unclear' && section === 'duties' ? 1 : 0
    const previous = rows.get(quote)
    if (!previous) rows.set(quote, { quote, level, priority, context })
    else if (previous.level !== level) {
      previous.level = [level, previous.level].includes('instruction') ? 'instruction' : 'unclear'
      previous.conflict = true
    }
  }
  return [...rows.values()]
}

function shortlist(source: ReturnType<typeof extract>, limit: number) {
  const rows = source.slice()
  const order: Level[] = ['required', 'preferred', 'alternative', 'instruction', 'unclear']
  rows.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || b.priority - a.priority)
  // Reserve space for submission instructions even after a long skills list.
  const directions = rows.filter((r) => r.level === 'instruction').slice(0, Math.min(2, limit))
  const rest = rows.filter((r) => !directions.includes(r)).slice(0, limit - directions.length)
  return [...rest, ...directions].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
}

export function localRequirements(text: string, limit = 8): Requirement[] {
  return shortlist(extract(text), limit).map(({ quote, level }) => ({ quote, level }))
}

// Keep short excerpts in source order with their governing headings. Treat
// a heading and its line as one unit when removing contact details or links.
export function keyLines(text: string) {
  const source = extract(text)
  const selected = new Set(shortlist(source, 8))
  return source
    .filter((row) => selected.has(row) && !row.conflict)
    .map(({ context, quote }) => ({ context, quote }))
}

export function hasJobText(text: string) {
  return text.split(/[\n\r]+/).some((line) => {
    const quote = line.replace(/^[\s•*-]+/, '').trim()
    return !!quote && !role.test(quote) && !heading(quote)
  })
}

// Only the approved, possibly redacted excerpt can supply AI result context.
// Never use generated synonyms to manufacture evidence or a stronger condition.
export function reviewedRequirements(excerpt: string, rows: Requirement[]): Requirement[] {
  const sources = extract(excerpt)
  const lookup = new Map(sources.map((row) => [row.quote, row]))
  return rows.flatMap(({ quote, level, phrase }) => {
    if (!excerpt.includes(quote) || role.test(quote) || heading(quote)) return []
    const clean = quote.replace(/^[\s•*-]+/, '')
    const fromPost = lookup.get(clean)
    const resolved = fromPost?.conflict
      ? fromPost.level
      : (explicit(clean) ?? (fromPost && fromPost.level !== 'unclear' ? fromPost.level : level))
    return [{ quote, level: resolved, phrase }]
  })
}
