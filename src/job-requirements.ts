import { negated, optionalWording } from './job-evidence'

type Level = 'required' | 'preferred' | 'instruction' | 'unclear' | 'alternative'
export type Requirement = {
  quote: string
  level: Level
  phrase?: string
  translation?: string
  local?: boolean
}
const role =
  /^(?:[-*•]\s*|\d+[.)]\s*)?(?:role|position|job title|job role|posisi(?: pekerjaan)?|jabatan|lowongan(?: kerja)?)\s*[:–—-]\s*(.+)$/i

// A file format, a deadline or writing an email can itself be part of the job.
// Look for an application context or a request to submit candidate materials.
const applicationContext = [
  /\b(?:when applying|to apply (?:for this|using|send|fill|complete|email)|apply (?:by|via|before|online|on|through|at)|applications? (?:due|close|accepted)|(?:submit|complete|send|fill out) (?:your |the |an )?(?:online )?application|application (?:deadline|instructions|portal|link)|(?:in|on|with|alongside) (?:the|your) application|your (?:cover letter|r[eé]sum[eé]|cv)|(?:job|vacancy) (?:code|reference|number) in)\b/i,
  /\b(?:saat melamar|lamar(?:lah)? (?:sebelum|melalui|via)|cara (?:melamar|pendaftaran)|lamaran (?:hanya|melalui|lewat|dapat|harus|via|ditutup|dikirim)|(?:dalam|bersama) lamaran|(?:surel|surat|email|berkas|dokumen|formulir) lamaran|(?:batas (?:waktu|akhir)|tenggat) (?:lamaran|pendaftaran)|pendaftaran ditutup|portofolio (?:dikirim|dilampirkan))\b/i,
  /^(?:how to apply|to apply|untuk melamar|application (?:process|form)|(?:email )?subject(?: line)?|file ?name|deadline|closing date|batas (?:pendaftaran|waktu|akhir)|tenggat|subjek|subyek|nama (?:berkas|file))\s*[:：–-]/i,
  /\b(?:do not use ai|no (?:generative )?ai|ai tools (?:are )?(?:not|prohibited)|(?:dilarang|jangan|tidak boleh) (?:menggunakan |gunakan )?(?:alat )?ai)\b/i,
]
const sendEmail = /^(?:(?:please|kindly) )?(?:e-?mail|mail)\b/i
const submission =
  /\b(?:submit|attach|upload|include|send|provide|enclose|share|bring|quote|specify|use|list|state|complete|fill in|fill out|kirim(?:kan)?|unggah|lampirkan|sertakan|cantumkan|bawa|tuliskan|sebutkan|gunakan|gabungkan|isi|masukkan|beri nama)\b/i
const materials =
  /\b(?:application form|cv|r[eé]sum[eé]|(?:cover|motivation) letter|portfolio|transcripts?|references|(?:writing|work|code|design) samples?|a link to (?:your|a) (?:repository|sample|demo|project)|salary expectations|start date|lamaran|portofolio|formulir pendaftaran|contoh|transkrip|ijazah|referensi|ekspektasi gaji|tanggal mulai)\b/i
const deliveryDetails =
  /\b(?:(?:as|in|with) (?:the |your )?(?:e-?mail )?subject(?! matter)|(?:the |your )(?:email )?subject line|file ?name|subjek|subyek|nama (?:berkas|file))\b/i
const submissionFormat = /\b(?:pdf|docx?)\b/i

function instruction(quote: string) {
  if (applicationContext.some((pattern) => pattern.test(quote))) return true
  if (submissionFormat.test(quote)) {
    // Short directions like "Portfolio in PDF" or "Send a PDF by Tuesday".
    if (/^(?:portfolio|portofolio|cv|r[eé]sum[eé]|cover letter)\b/i.test(quote)) return true
    if (/^(?:pdf|docx?)(?: (?:or|atau) (?:pdf|docx?))?(?: only| saja)[.!]?$/i.test(quote)) return true
    if (
      /^(?:please |silakan |harap |mohon )?(?:send|submit|attach|upload|email|kirim(?:kan)?|unggah|lampirkan) (?:(?:a|your|one|single|satu|berkas|file) ){0,3}(?:pdf|docx?)(?: files?| Anda)?(?:\s+(?:by|via|to|before|only|melalui|ke|sebelum|paling lambat)\b|[.!?]?$)/i.test(
        quote,
      )
    )
      return true
  }
  const request = sendEmail.exec(quote) ?? submission.exec(quote)
  if (!request) return false
  // The full reviewed line is already bounded. Do not cut off a late reference
  // to the resume, e.g. after a longer description of a requested work sample.
  const object = quote.slice(request.index + request[0].length)
  return materials.test(object) || deliveryDetails.test(object)
}

const required =
  /\b(?:required|must(?:-have)?|prerequisite|(?:need|needs|require|requires) (?:[a-z-]+ ){0,3}experience|we require|we expect (?:all |our )?(?:candidates|applicants|you)|you(?:['’]ll| will) need|essential|mandatory|minimum|compulsory|at least|(?:a |an )(?:core |key |essential )?requirement|(?:is|are) necessary|needs? to|wajib|harus|minimal|diwajibkan|diharuskan|sekurang-kurangnya|setidaknya|syarat|persyaratan|diperlukan|dipersyaratkan|merupakan keharusan|dituntut)\b/i
const preferred =
  /\b(?:prefer(?:red|s)?|desirable|optional|nice[- ]to[- ]have|a plus|an advantage|a bonus|an asset|beneficial|helpful|(?:is|be|are) (?:also )?welcome|would be (?:useful|ideal|great|valuable|advantageous)|advantageous|a nice extra|an added bonus|a strong plus|we(?:['’]d| would)? (?:really |particularly |especially )?(?:love (?:to see|some|someone|candidates?|applicants?|experience)|value|favou?r|be (?:especially |particularly )?interested in)|it (?:helps|would help) if|preference|bonus points|highly regarded|ideally|diutamakan|mengutamakan|memprioritaskan|utamakan|menjadi prioritas|lebih (?:kami )?(?:menyukai|diminati|diutamakan|disukai|dipertimbangkan)|nilai lebih|sebagai kelebihan|menjadi (?:poin plus|pertimbangan|keunggulan|kelebihan)|diprioritaskan|nilai (?:tambah|plus)|opsional|merupakan keunggulan)\b/i
const alternative =
  /\b(?:or|atau(?:pun)?|maupun|either|one of the following|choose between|choice between|salah satu dari|(?:memilih|pilih|pilihan) antara|alternatively|sebagai alternatif)\b/i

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
    /^(?:(?:(?:minimum|basic|key|job|required|essential|mandatory) )?(?:criteria|requirements?|qualifications|skills)|required|must[- ]haves?|wajib|(?:syarat|persyaratan|kualifikasi)(?: (?:utama|minimum|minimal|wajib|pekerjaan|umum|khusus))?)$/i.test(
      name,
    )
  )
    return /^(?:qualifications|skills|kualifikasi)$/i.test(name) ? 'duties' : 'required'
  if (
    /^(?:how to apply|to apply|next steps|application (?:process|instructions|materials|documents)|submission instructions|berkas lamaran|dokumen lamaran|proses seleksi|untuk melamar|cara (?:melamar|pendaftaran)|petunjuk (?:lamaran|pendaftaran))$/i.test(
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
  if (instruction(quote)) return 'instruction'
  const optional = optionalWording(quote)
  if (negated(optional)) return 'unclear'
  if (optional !== quote) return 'preferred'
  if (alternative.test(quote))
    return /\b(?:a plus|nilai tambah|diutamakan)\b/i.test(quote) && !required.test(quote)
      ? 'preferred'
      : 'alternative'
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
  const found = new Map<string, Requirement>()
  for (const { quote, level, phrase, translation } of rows) {
    if (!quote.trim() || !excerpt.includes(quote) || role.test(quote) || heading(quote)) continue
    const clean = quote.replace(/^[\s•*-]+/, '')
    const fromPost = lookup.get(clean)
    // A Worker source can be only part of a longer application direction.
    // Keep the whole direction in the local supplement, so a fragment with
    // a work sample in it never turns into a separate skill suggestion.
    if (!fromPost && sources.some((r) => r.level === 'instruction' && r.quote.includes(clean))) continue
    // Use the priority from the excerpt, including its section headings.
    // The model often treats ordinary imperative duties as how-to-apply text.
    const resolved = fromPost?.level ?? explicit(clean) ?? (level === 'instruction' ? 'unclear' : level)
    found.set(clean, { quote, level: resolved, phrase, translation })
  }
  // Only supplement from the *sent* text. Flag omissions visibly, including
  // cases where the model picked a title or skipped an entire responsibility.
  for (const row of localRequirements(excerpt, 6)) {
    if (
      !found.has(row.quote) &&
      ![...found.values()].some((other) => row.quote.includes(other.quote) || other.quote.includes(row.quote))
    )
      found.set(row.quote, { ...row, local: true })
  }
  const result = [...found.values()]
  if (result.length <= 6) return result
  const priority = ['instruction', 'required', 'preferred', 'alternative', 'unclear']
  return result.sort((a, b) => priority.indexOf(a.level) - priority.indexOf(b.level)).slice(0, 6)
}
