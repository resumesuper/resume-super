import { localRequirements, negated, relatedTopics } from './ai-tailor'
import { terms } from './job-match'
import type { Resume } from './model'
import { $, escape, icon } from './ui'
import './opportunities.css'

type Level = 'required' | 'preferred' | 'alternative' | 'unclear' | 'negative'
type Sources = Map<Level, string>
type Skill = { label: string; postings: Map<number, Sources>; line?: string }

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const posting = (index: number) => say('Posting ', 'Lowongan ') + 'ABC'[index]

// Same six bilingual groups as the single-posting matcher. Keep the quote
// in its original language so an applicant can check every proposed link.
const topics = [
  ['Order processing', 'Pemrosesan pesanan'],
  ['Cash handling', 'Penanganan uang tunai'],
  ['Inventory control', 'Pengelolaan stok'],
  ['Customer service', 'Layanan pelanggan'],
  ['Data entry', 'Entri data'],
  ['Event planning', 'Perencanaan acara'],
] as const
const ignore =
  /^(?:essential|mandatory|desirable|optional|nice|needed|advantage|bonus|additional|only|required|never|not|without|used|took|via|dan|nilai|tambah|tanpa|tidak|perlu|juga|melalui|telah|belum|pernah|menggunakan|disukai|opsional)$/i

function keywords(text: string) {
  const keys = new Map<string, string>()
  for (const index of relatedTopics(text.replace(/[\s‐‑–-]+/g, ' '))) {
    const [en, id] = topics[index]
    keys.set(en.toLowerCase(), say(en, id))
  }
  for (const { key, label } of terms(text, true)) {
    if (!ignore.test(key) && !relatedTopics(key).length) keys.set(key, label)
  }
  return keys
}

function level(sources?: Sources): Level | 'absent' | 'mixed' {
  if (!sources) return 'absent'
  if (sources.size === 1) return sources.keys().next().value!
  // A second unlabelled mention should not erase an explicit preference.
  const labels = [...sources.keys()].filter((key) => key !== 'unclear')
  return labels.length === 1 && !sources.has('negative') ? labels[0] : 'mixed'
}

function compare(data: Resume, posts: string[]) {
  const skills = new Map<string, Skill>()
  for (const [index, post] of posts.entries()) {
    for (const row of localRequirements(post, Infinity)) {
      if (row.level === 'instruction') continue
      const priority = negated(row.quote) ? 'negative' : row.level
      for (const [key, label] of keywords(row.quote)) {
        const skill = skills.get(key) ?? { label, postings: new Map<number, Sources>() }
        const sources = skill.postings.get(index) ?? new Map<Level, string>()
        if (!sources.has(priority)) sources.set(priority, row.quote)
        skill.postings.set(index, sources)
        skills.set(key, skill)
      }
    }
  }
  // Capture only lines on the visible resume. Ignore titles, hidden
  // experience, the letter and claims that explicitly deny experience.
  // Prefer examples of work over a mention in a summary or skill list.
  const concrete = (kind: string) => Number(['work', 'project', 'volunteer', 'school'].includes(kind))
  const sections = [...data.sections].sort((a, b) => concrete(b.kind) - concrete(a.kind))
  for (const section of sections) {
    if (section.hidden) continue
    for (const item of section.entries) {
      if (item.hidden) continue
      for (const line of item.lines) {
        if (!line.trim() || negated(line)) continue
        for (const key of keywords(line).keys()) {
          const skill = skills.get(key)
          if (skill && !skill.line) skill.line = line
        }
      }
    }
  }
  const matches = [...skills.values()]
    .filter((skill) => skill.postings.size >= 2)
    .map((skill) => {
      const labels = [...skill.postings.values()].map(level)
      const usable = labels.filter((l) => l !== 'negative' && l !== 'mixed').length
      const required = labels.filter((l) => l === 'required').length
      return { ...skill, usable, required, line: usable >= 2 ? skill.line : undefined }
    })
  return matches
    .sort(
      (a, b) =>
        Number(!!b.line) - Number(!!a.line) ||
        b.usable - a.usable ||
        b.required - a.required ||
        b.postings.size - a.postings.size,
    )
    .slice(0, 8)
}

function results(data: Resume, posts: string[]) {
  const skills = compare(data, posts)
  if (!skills.length)
    return `<h3 tabindex="-1">${say('No shared terms found', 'Tidak ada istilah yang sama')}</h3>
    <p>${say('Try short lines of duties or skills. Different wording can hide a connection.', 'Coba tempel tugas atau keterampilan dalam baris pendek. Perbedaan istilah bisa membuat kecocokan terlewat.')}</p>`
  const labels = {
    required: say('Required', 'Wajib'),
    preferred: say('Preferred', 'Diutamakan'),
    alternative: say('Alternative', 'Alternatif'),
    unclear: say('Unclear', 'Belum jelas'),
    negative: say('Negated', 'Negatif'),
    mixed: say('Mixed', 'Berbeda'),
    absent: say('Not found', 'Tidak ada'),
  }
  const example = skills.find((s) => s.line)
  return `<h3 tabindex="-1">${say('Shared wording', 'Istilah yang sama')}</h3>
    <p>${say('Up to eight terms from these postings. Each posting counts once. Open a term to check the original wording.', 'Hingga delapan istilah dari lowongan ini. Setiap lowongan dihitung sekali. Buka istilah untuk memeriksa teks asli.')}</p>
    ${
      example
        ? `<aside><strong>${say('One example to develop', 'Contoh yang bisa dikembangkan')} · ${escape(example.label)}</strong>
      <blockquote>${escape(example.line!)}</blockquote>
      <span>${say('Check that it fits these roles. What did you do yourself, and what happened next?', 'Periksa apakah contoh ini sesuai. Apa yang Anda kerjakan sendiri dan bagaimana hasilnya?')}</span></aside>`
        : `<p>${say('No clear example found on your resume. Think of a specific task you could explain for more than one role.', 'Belum ada contoh yang jelas di CV Anda. Pikirkan tugas nyata yang bisa Anda jelaskan untuk beberapa posisi.')}</p>`
    }
    ${skills
      .map(
        (skill) => `<details>
      <summary>
        <strong>${escape(skill.label)}<small>${skill.postings.size} ${say('of', 'dari')} ${posts.length}</small></strong>
        <span class="opportunity-labels">${posts
          .map((_, i) => {
            const tag = level(skill.postings.get(i))
            return `<span data-level="${tag}"><b>${'ABC'[i]}</b> ${labels[tag]}</span>`
          })
          .join('')}</span>${icon('down')}
      </summary>
      ${[...skill.postings].map(([i, sources]) => `<div class="opportunity-source"><b>${posting(i)}</b><div>${[...sources.values()].map((s) => `<div>${escape(s)}</div>`).join('')}</div></div>`).join('')}
    </details>`,
      )
      .join('')}`
}

export function showOpportunities(data: Resume, back: () => void) {
  if (document.getElementById('opportunities')) return
  const trigger = document.activeElement?.matches('[data-action=review-end]')
    ? (document.activeElement as HTMLElement)
    : $('.review-btn')
  const dialog = document.createElement('dialog')
  dialog.id = 'opportunities'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'opportunity-title')
  dialog.innerHTML = `<header>
      <h2 id="opportunity-title">${say('Compare job postings', 'Bandingkan lowongan')}</h2>
      <button type="button" class="ui-icon" aria-label="${say('Close', 'Tutup')}">${icon('x')}</button>
    </header>
    <p>${say('Paste the requirements for one role in each box. Sentences longer than 360 characters are skipped.', 'Tempel persyaratan satu posisi di setiap kotak. Kalimat di atas 360 karakter akan dilewati.')}</p>
    <div class="opportunity-inputs">
      ${[0, 1, 2]
        .map(
          (i) => `<label ${i === 2 ? 'hidden' : ''}>${posting(i)}
        <textarea class="ui-input" rows="4" spellcheck="false" autocomplete="off" autocorrect="off" aria-describedby="opportunity-privacy opportunity-error"></textarea>
      </label>`,
        )
        .join('')}
    </div>
    <p id="opportunity-privacy">${icon('lock')} ${say('Compared on this device. Closing clears the postings.', 'Dibandingkan di perangkat ini. Teks lowongan dihapus saat ditutup.')}</p>
    <p role="alert" id="opportunity-error"></p>
    <div class="opportunity-actions"><button type="button" class="ui-button ui-primary" data-compare>${say('Compare', 'Bandingkan')}</button>
      <button type="button" class="ui-button ui-quiet" data-third aria-expanded="false"></button></div>
    <section id="opportunity-results"></section>
    <button type="button" class="ui-button ui-quiet" data-return>${icon('back')}${say('Back to review', 'Kembali ke pemeriksaan')}</button>`
  const inputs = Array.from(dialog.querySelectorAll('textarea'))
  const third = inputs[2].parentElement!
  const toggle = $('[data-third]', dialog)
  const output = $('#opportunity-results', dialog)
  const error = $('#opportunity-error', dialog)
  function reset() {
    output.replaceChildren()
    error.textContent = ''
    for (const field of inputs) field.removeAttribute('aria-invalid')
  }
  function showThird(show: boolean) {
    reset()
    third.hidden = !show
    inputs[2].value = ''
    toggle.setAttribute('aria-expanded', String(show))
    toggle.innerHTML = show
      ? icon('minus') + say('Remove posting C', 'Hapus lowongan C')
      : icon('plus') + say('Add posting C', 'Tambah lowongan C')
    if (show) inputs[2].focus()
  }
  function run() {
    reset()
    const posts: string[] = []
    for (const field of inputs.slice(0, third.hidden ? 2 : 3)) {
      const text = field.value.trim()
      const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ')
      const message = !text
        ? say('Paste a posting in this box.', 'Tempel lowongan di kotak ini.')
        : text.length > 30_000
          ? say('Choose an excerpt of up to 30,000 characters.', 'Pilih kutipan hingga 30.000 karakter.')
          : posts.some((p) => normalize(p) === normalize(text))
            ? say(
                'This posting is repeated. Choose a different role.',
                'Lowongan ini berulang. Pilih posisi lain.',
              )
            : ''
      if (message) {
        error.textContent = posting(posts.length) + ' · ' + message
        field.setAttribute('aria-invalid', 'true')
        field.focus()
        return
      }
      posts.push(text)
    }
    output.innerHTML = results(data, posts)
    $('h3', output).focus()
    output.scrollIntoView({ block: 'start' })
  }
  function dismiss(review = false) {
    window.removeEventListener('pagehide', leave)
    for (const input of inputs) input.value = ''
    reset()
    dialog.close()
    dialog.remove()
    if (review) back()
    else trigger?.focus()
  }
  const leave = () => dismiss()
  dialog.onclose = () => {
    if (dialog.isConnected) leave()
  }
  showThird(false)
  toggle.onclick = () => showThird(third.hidden)
  $('header button', dialog).onclick = leave
  $('[data-compare]', dialog).onclick = run
  $('[data-return]', dialog).onclick = () => dismiss(true)
  dialog.oncancel = (event) => {
    event.preventDefault()
    leave()
  }
  for (const field of inputs) {
    field.oninput = reset
    field.onkeydown = (event) => {
      if (!event.isComposing && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        run()
      }
    }
  }
  window.addEventListener('pagehide', leave)
  document.body.append(dialog)
  dialog.showModal()
  inputs[0].focus()
}
