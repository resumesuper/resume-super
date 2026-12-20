import { isText, kinds, type Resume } from './model'
import { $, icon } from './ui'
import { negated, tailor } from './ai-tailor'
import { aiAvailable } from './ai-available'
import { showRewrite } from './ai-rewrite'
import { watchEvidence } from './smart-fit'
export { checkEvidence } from './smart-fit'
import './job-match.css'

// Keep ordinary recruiting language out of the short list. Both languages
// apply regardless of the interface language or the language of the resume.
const common = new Set(
  `
a an and are as at be been being can do for from has have how in into is it its of on or our that the their
them they this those to was what when where who will with you your us we about all also any by each if more
other some such than these through under using use well within would must should may able ability across
apply applicant applicants application candidate candidates company day days description duties employer
excellent experience experienced hiring ideal include includes including join job jobs looking minimum months
need needs offer opportunity opportunities person position preferred qualifications required requirements
responsibilities responsible role seeking skills strong team teams work working years year knowledge good
full part time plus successful new based environment provide support professional benefits competitive
salary learn demonstrate demonstrated proven one two three least best help want following desired
please today friendly microsoft fast paced motivated someone bring great exciting welcome
dan atau dari hingga dalam dengan yang untuk pada di ke dapat bisa kami anda akan ini serta secara
terhadap sebagai oleh antara adalah juga lebih memiliki mempunyai minimal mampu wajib paling
sangat bekerja kerja terkait baik sesuai dibutuhkan mencari kualifikasi persyaratan deskripsi
tugas tanggung jawab pengalaman pekerjaan posisi lowongan perusahaan pelamar dibidang
kandidat tim menjadi membuka tahun bulan bergabung berpengalaman kemampuan
diperlukan diutamakan menguasai keterampilan bidang harian silakan melamar membutuhkan
`
    .trim()
    .split(/\s+/),
)

const phrases = new Set(
  `
customer service|customer support|customer care|customer relations|customer success|phone support|email support|technical support|
cash handling|cash register|point of sale|inventory control|inventory management|stock control|food safety|
order processing|event planning|event coordination|event management|venue booking|shift planning|first aid|patient care|
data entry|data analysis|problem solving|attention to detail|time management|project management|public speaking|
social media|digital marketing|graphic design|user research|product design|quality assurance|machine learning|
power bi|google sheets|google docs|microsoft office|layanan pelanggan|pelayanan pelanggan|dukungan pelanggan|layanan konsumen|
pengelolaan stok|manajemen stok|pengelolaan inventaris|penanganan keluhan|pengolahan data|analisis data|
entri data|input data|manajemen waktu|manajemen proyek|pemecahan masalah|kerja sama|media sosial|
pemasaran digital|desain grafis|bahasa inggris|bahasa indonesia|koordinasi acara|perencanaan acara
`
    .trim()
    .replaceAll('\n', '')
    .split('|'),
)

const token = /(?:ci\/cd|ui\/ux|ux\/ui)\b|\.?[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/giu

type Term = { key: string; label: string }
export function* terms(text: string, description: boolean): Generator<Term> {
  // Keep punctuation in C++, C#, Node.js and .NET. Only whitespace or a
  // hyphen can connect phrase members, never separate resume fields.
  const clean = text
    .normalize('NFKC')
    .replace(/<[^<>\n]*>/g, ' ')
    .replace(/\S+/g, (word) => (word.includes('@') || /^(?:https?:\/\/|www\.)/i.test(word) ? ' ' : word))
  const words = [...clean.matchAll(token)]
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const label = word[0]
    const key = label.toLowerCase()
    let grouped = false
    for (const n of [3, 2]) {
      const end = words[i + n - 1]
      if (!end) continue
      const span = clean.slice(word.index, end.index + end[0].length)
      const phrase = span.toLowerCase().replace(/[\s‐‑–-]+/g, ' ')
      if (!phrases.has(phrase)) continue
      yield { key: phrase, label: span.replace(/\s+/g, ' ') }
      if (description) {
        i += n - 1
        grouped = true
      }
      break
    }
    if (grouped || key.length > 48 || !/\p{L}/u.test(key)) continue
    if (key.length < 3 && !/^(?:C|R|C#|F#|Go|HR|PR|AI|ML|BI|UI|UX|QA|IT|RN)$/i.test(label)) continue
    if (common.has(key) && label !== 'IT') continue
    yield { key, label }
  }
}

function compare(resume: Resume, text: string, role: string) {
  const candidates = new Map<string, Term & { count: number; source?: string }>()
  for (const term of terms(text, true)) {
    const existing = candidates.get(term.key)
    if (existing) existing.count++
    else candidates.set(term.key, { ...term, count: 1 })
  }
  // Prioritize recurring terms and recognizable skills. Break ties in the
  // original reading order and choose terms before consulting the resume.
  const highlighted = (term: Term) => phrases.has(term.key) || /[+.#/]|^[A-Z]{2,6}$/.test(term.label)
  const selected = [...candidates.values()]
    .sort((a, b) => b.count - a.count || Number(highlighted(b)) - Number(highlighted(a)))
    .slice(0, 24)
  function scan(value: string, where: string) {
    if (negated(value)) return
    for (const { key } of terms(value, false)) {
      const match = candidates.get(key)
      if (match) match.source ??= where
    }
  }
  if (selected.length) {
    scan(resume.profile.role, role)
    for (const section of resume.sections) {
      if (section.hidden) continue
      const source = section.label.trim().slice(0, 60) || kinds[section.kind]
      for (const item of section.entries) {
        if (item.hidden) continue
        if (!isText(section.kind)) {
          scan(item.title, source)
          scan(item.subtitle, source)
        }
        for (const line of item.lines) scan(line, source)
      }
    }
  }
  return selected
}

export function showJobMatch(
  resume: Resume,
  back: () => void,
  origin: HTMLElement | undefined,
  update: (fn: () => void) => void,
  prepareEdit: () => void,
): void {
  if (document.getElementById('job-match')) return
  const id = document.documentElement.lang === 'id'
  const copy = (en: string, indonesian: string) => (id ? indonesian : en)
  const dialog = document.createElement('dialog')
  dialog.id = 'job-match'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'job-title')
  dialog.innerHTML = `
    <header>
      <h2 id="job-title">${copy('Compare a job description', 'Bandingkan deskripsi pekerjaan')}</h2>
      <button type="button" class="icon-btn" aria-label="${copy('Close', 'Tutup')}">${icon('x')}</button>
    </header>
    <label for="job-description">${copy('Job description', 'Deskripsi pekerjaan')}</label>
    <textarea id="job-description" rows="5" spellcheck="false" autocomplete="off" autocorrect="off"
      aria-describedby="job-privacy job-error" placeholder="${copy('Paste the duties and requirements here', 'Tempel tugas dan persyaratan di sini')}"></textarea>
    <p id="job-privacy">${icon('lock')}${copy('Closing clears the posting. Smart Fit keeps only the quotes and bullets you choose until you leave this resume.', 'Menutup perbandingan menghapus lowongan. Smart Fit menyimpan kutipan dan poin pilihan hanya sampai Anda menutup CV ini.')}</p>
    <div data-job-import></div>
    <div data-job-scope></div>
    <div class="job-actions">
      <button type="button" class="btn primary" id="job-compare">${copy('Compare', 'Bandingkan')}</button>
      <button type="button" class="btn text-btn" id="job-back">${icon('back')}${copy('Back to review', 'Kembali ke pemeriksaan')}</button>
    </div>
    <p role="alert" id="job-error"></p>
    <div data-job-ai></div>
    <section id="job-results" aria-labelledby="job-summary" hidden>
      <h3 id="job-summary" tabindex="-1"></h3>
      <p>${copy('The count covers up to 24 terms in your job title and visible entries. A shared word alone cannot confirm experience.', 'Jumlah ini mencakup hingga 24 istilah dalam posisi dan entri yang terlihat. Kata yang sama belum tentu menunjukkan pengalaman.')}</p>
      <div data-job-local></div>
      <h4>${copy('Not found in your resume', 'Belum ditemukan di CV')}</h4>
      <p>${copy('Only add a skill if you can describe how you used it.', 'Tambahkan keterampilan hanya jika Anda dapat menjelaskan cara menggunakannya.')}</p>
      <ul id="job-missing"></ul>
      <h4>${copy('Found in your resume', 'Ditemukan di CV')}</h4>
      <ul id="job-found"></ul>
      <button type="button" class="btn wide" id="job-done">${icon('pencil')}${copy('Return to editor', 'Kembali ke editor')}</button>
    </section>`
  const input = $<HTMLTextAreaElement>('#job-description', dialog)
  const results = $('#job-results', dialog)
  const summary = $('#job-summary', dialog)
  const found = $('#job-found', dialog)
  const missing = $('#job-missing', dialog)
  const warning = $('[role=alert]', dialog)
  const tools = tailor(dialog, input, {
    terms,
    reset,
    lines: () =>
      resume.sections.flatMap((section) =>
        section.hidden
          ? []
          : section.entries.flatMap((entry, i) =>
              entry.hidden
                ? []
                : entry.lines.map((text, j) => ({
                    text,
                    actions: isText(section.kind)
                      ? undefined
                      : (slot: HTMLElement, quote: string, confirm: () => void) => {
                          const watch = document.createElement('button')
                          watch.className = 'ui-button'
                          watch.type = 'button'
                          watch.textContent = copy('Watch with Smart Fit', 'Pantau dengan Smart Fit')
                          watch.onclick = () => {
                            watchEvidence(resume, update, quote, entry, j)
                            confirm()
                            watch.textContent = copy('Watching this bullet', 'Poin ini dipantau')
                            watch.disabled = true
                          }
                          slot.append(watch)
                          if (!aiAvailable) return
                          const rewrite = document.createElement('button')
                          rewrite.type = 'button'
                          rewrite.className = 'ui-button'
                          rewrite.textContent = copy('Rewrite with AI', 'Tulis ulang dengan AI')
                          rewrite.onclick = () => {
                            prepareEdit()
                            const key = CSS.escape(section.id + '-' + i + '-' + j)
                            const field = $('#resume [data-field="' + key + '"]')
                            if (field?.textContent === text) showRewrite(field, quote, undefined, leave)
                          }
                          slot.append(rewrite)
                        },
                  })),
            ),
      ),
  })
  function reset() {
    results.hidden = true
    summary.textContent = warning.textContent = ''
    input.removeAttribute('aria-invalid')
    found.replaceChildren()
    missing.replaceChildren()
  }
  function run() {
    reset()
    const text = tools.inScope()
    if (!text && tools.chooseRole()) {
      warning.textContent = copy('Choose one role to compare.', 'Pilih satu posisi untuk dibandingkan.')
      tools.chooseRole()?.focus()
      return
    }
    const selected =
      text.length <= 30_000 ? compare(resume, text, copy('Job title', 'Posisi yang dilamar')) : []
    if (!selected.length) {
      warning.textContent =
        text.length > 30_000
          ? copy(
              'Use a shorter excerpt of up to 30,000 characters.',
              'Gunakan kutipan yang lebih singkat, maksimal 30.000 karakter.',
            )
          : copy(
              'Paste a few duties or skills to compare.',
              'Tempel beberapa tugas atau keterampilan untuk dibandingkan.',
            )
      input.setAttribute('aria-invalid', 'true')
      input.focus()
      return
    }
    tools.compare()
    for (const term of selected) {
      const item = document.createElement('li')
      const label = document.createElement('b')
      label.textContent = term.label
      item.append(label)
      if (term.source) {
        const where = document.createElement('span')
        where.textContent = term.source
        item.append(where)
        found.append(item)
      } else missing.append(item)
    }
    const count = found.childElementCount
    summary.textContent = id
      ? `${count} istilah ditemukan · ${selected.length - count} belum ditemukan`
      : `${count} found · ${selected.length - count} not found`
    for (const list of [found, missing]) {
      if (list.childElementCount) continue
      const empty = document.createElement('li')
      empty.textContent =
        list === found
          ? copy('No matching terms yet.', 'Belum ada istilah yang cocok.')
          : copy('All selected terms appear in your resume.', 'Semua istilah yang dipilih ada di CV Anda.')
      list.append(empty)
    }
    results.hidden = false
    summary.focus()
    results.scrollIntoView({ block: 'nearest' })
  }
  input.onkeydown = (event) => {
    if (!event.isComposing && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      run()
    }
  }
  $('#job-compare', dialog).onclick = run
  const trigger = document.activeElement?.matches('[data-action=review-end]')
    ? (document.activeElement as HTMLElement)
    : $('.review-btn')
  // A page kept in the back/forward cache can retain its entire DOM.
  // Clear both the posting and result fragments before the page freezes.
  function dismiss(review = false) {
    window.removeEventListener('pagehide', leave)
    tools.clear()
    dialog.close()
    dialog.remove()
    if (review) back()
    else if (origin?.getClientRects().length) origin.focus()
    else trigger?.focus()
  }
  const leave = () => dismiss()
  window.addEventListener('pagehide', leave)
  $('#job-back', dialog).onclick = () => dismiss(true)
  $('#job-done', dialog).onclick = leave
  $('header button', dialog).onclick = leave
  dialog.oncancel = (event) => {
    event.preventDefault()
    dismiss()
  }
  document.body.append(dialog)
  dialog.showModal()
  tools.attach()
  input.focus()
}
