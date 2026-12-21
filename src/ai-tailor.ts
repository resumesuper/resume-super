import { mountAI } from './ai-panel'
import { mountJobImport } from './ai-import'
import { $, escape } from './ui'
import './ai-tailor.css'

type Level = 'required' | 'preferred' | 'instruction' | 'unclear' | 'alternative'
export type Requirement = { quote: string; level: Level; phrase?: string }
type Evidence = { text: string; actions?: (slot: HTMLElement, quote: string, confirm: () => void) => void }
type Options = {
  lines: () => Evidence[]
  terms: (value: string, description: boolean) => Iterable<{ key: string }>
  reset: () => void
  review?: (rows: Requirement[], fromAI: boolean) => void
  keep?: (line: Evidence) => void
}
const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const role = /^(?:[-*•]\s*|\d+[.)]\s*)?(?:role|position|job title|posisi|jabatan|lowongan)\s*[:–-]\s*(.+)$/i
const instruction =
  /\b(?:pdf|docx?|deadline|subject line|email subject|subject(?=:)|file ?name|portfolio|work sample|apply (?:by|via|before)|submit|do not use ai|no ai|ai tools|batas waktu|paling lambat|subjek|subyek|nama (?:berkas|file)|portofolio|contoh karya|kirim(?:kan)?|dilarang menggunakan ai)\b/i
const required =
  /\b(?:required|must|essential|mandatory|minimum|at least|requirements?|wajib|harus|minimal|persyaratan|diperlukan)\b/i
const preferred =
  /\b(?:preferred|desirable|optional|nice[- ]to[- ]have|a plus|diutamakan|nilai (?:tambah|plus)|lebih disukai|opsional)\b/i
const alternative = /\b(?:or|atau|alternatively|sebagai alternatif)\b/i

// Only positive statements from visible lines can be offered as experience.
// Err on the side of omission.
export function negated(text: string) {
  return /\b(?:no|never|not|without|lack(?:s|ed|ing)?|[a-z]+n['’]t|belum|bukan|tak|tanpa|tidak)\b/i.test(text)
}

function roles(text: string) {
  const list: { name: string; start: number }[] = []
  for (const line of text.matchAll(/[^\n]+/g)) {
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

export function localRequirements(text: string, limit = 8): Requirement[] {
  const rows: Requirement[] = []
  let heading: Level = 'unclear'
  for (const line of text.split(/\n+|(?<=[.!?;])\s+|(?<=\b(?:required|preferred|wajib|diutamakan)),\s+/i)) {
    const quote = line.replace(/^[\s•*-]+/, '').trim()
    if (!quote || role.test(quote)) continue
    const must = required.test(quote)
    const nice = preferred.test(quote)
    const condition = must === nice || negated(quote) ? 'unclear' : must ? 'required' : 'preferred'
    if (
      /^(?:requirements?|required|preferred|qualifications|nice[- ]to[- ]have|persyaratan|wajib|diutamakan|kualifikasi|nilai tambah):?$/i.test(
        quote,
      )
    ) {
      heading = condition
      continue
    }
    if (quote.endsWith(':')) {
      heading = 'unclear'
      continue
    }
    const level = instruction.test(quote)
      ? 'instruction'
      : alternative.test(quote)
        ? 'alternative'
        : must || nice || negated(quote)
          ? condition
          : heading
    rows.push({ quote, level })
  }
  // Keep ambiguous lines available without burying explicit instructions in
  // introductions. Bound both the number and length of rendered excerpts.
  const order: Level[] = ['required', 'preferred', 'alternative', 'instruction', 'unclear']
  return rows
    .filter(({ quote }) => quote.length <= 360)
    .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))
    .slice(0, limit)
}

// Related wording prompts a question only. It never changes a selection
// unless the writer explicitly keeps the underlying line.
const related = [
  /\b(?:order processing|(?:take|took|taking|receive[ds]?|receiving|process(?:ed|ing)?|check(?:ed|ing)?|record(?:ed|ing)?) (?:\d+ )?(?:customer )?orders?|(?:menerima|mencatat|memproses|memasukkan|pemrosesan|pengolahan|memeriksa|mengecek) (?:\d+ )?pesanan)\b/i,
  /\b(?:cash handling|(?:handled|handling|accepted|took) (?:cash|payments?)|(?:menerima|menangani|memproses) (?:pembayaran|uang tunai)|kasir)\b/i,
  /\b(?:inventory (?:control|management)|stock control|(?:checked|counted) stock|(?:memeriksa|menghitung|mengelola|pengelolaan|manajemen) stok)\b/i,
  /\b(?:customer (?:service|support|care)|(?:helped|served|assisted) customers|(?:melayani|membantu|pelayanan|layanan|dukungan) pelanggan)\b/i,
  /\b(?:data entry|entered data|(?:input|entri|memasukkan) data)\b/i,
  /\b(?:event (?:planning|coordination)|(?:planned|organized) events?|(?:mengatur|merencanakan|perencanaan|koordinasi) acara)\b/i,
]
export function relatedTopics(text: string) {
  return related.flatMap((pattern, index) => (pattern.test(text) ? [index] : []))
}
const skip = new Set(
  'must mandatory essential have preferred optional desirable plus ability required before after always need needed additional only one wajib harus diutamakan mampu nilai tambah atau dan juga akan telah'.split(
    ' ',
  ),
)

// The guided copy and the editor comparison use the same vocabulary.
// Scores sort possible lines only. They never change a document.
export function evidenceKeys(text: string, description: boolean, terms: Options['terms']) {
  const words = Array.from(terms(text, description), (t) => t.key).filter((key) => !skip.has(key))
  return new Set([...words, ...relatedTopics(text).map((i) => '#' + i)])
}

function renderRequirements(slot: HTMLElement, rows: Requirement[], options: Options, ai: boolean) {
  const names: Record<Level, string> = {
    required: say('Required', 'Wajib'),
    preferred: say('Preferred', 'Diutamakan'),
    alternative: say('Alternative', 'Alternatif'),
    unclear: say('Check wording', 'Periksa makna'),
    instruction: say('How to apply', 'Cara melamar'),
  }
  const lines = options
    .lines()
    .filter((line) => line.text.trim() && !negated(line.text))
    .sort((a, b) => Number(!!b.actions) - Number(!!a.actions))
    .map((line) => ({
      line,
      words: evidenceKeys(line.text, false, options.terms),
    }))
  const block = document.createElement('div')
  block.className = 'tailor-results'
  block.innerHTML =
    '<strong>' +
    (ai ? say('AI suggestions', 'Saran AI') : say('From the posting', 'Dari lowongan')) +
    '</strong><small>' +
    (ai
      ? say(
          'Check each quote and decide which examples fit.',
          'Periksa setiap kutipan dan tentukan contoh yang sesuai.',
        )
      : say(
          'Up to eight excerpts. Check the wording before choosing examples.',
          'Hingga delapan kutipan. Periksa teks asli sebelum memilih contoh.',
        )) +
    '</small>'
  for (const row of rows) {
    const card = document.createElement('section')
    card.className = 'tailor-card'
    card.dataset.level = row.level
    const phrase = row.phrase && !row.quote.toLowerCase().includes(row.phrase.toLowerCase()) ? row.phrase : ''
    card.innerHTML = '<span>' + names[row.level] + '</span><div>' + escape(row.quote) + '</div>'
    block.append(card)
    if (row.level === 'instruction' || negated(row.quote)) continue
    if (phrase)
      card.insertAdjacentHTML(
        'beforeend',
        '<small>' + say('Related wording · ', 'Istilah terkait · ') + escape(phrase) + '</small>',
      )
    const keys = evidenceKeys(row.quote + '\n' + phrase, true, options.terms)
    const candidates = lines.filter(({ words }) => [...keys].some((key) => words.has(key)))
    if (!candidates.length) {
      card.insertAdjacentHTML(
        'beforeend',
        '<small>' + say('No supporting line found.', 'Belum ada baris pendukung.') + '</small>',
      )
      continue
    }
    const hint = keys.has('#0')
      ? say('What did you do after receiving an order?', 'Apa yang Anda lakukan setelah menerima pesanan?')
      : say('Does your experience support this?', 'Apakah pengalaman Anda mendukung hal ini?')
    card.insertAdjacentHTML(
      'beforeend',
      '<small>' + say('Possible evidence', 'Contoh yang mungkin sesuai') + ' · ' + hint + '</small>',
    )
    for (const { line } of candidates.slice(0, 2)) {
      const example = document.createElement('div')
      example.className = 'tailor-line'
      example.setAttribute('role', 'group')
      example.setAttribute('aria-label', line.text)
      const accept = options.keep ? say('Keep line', 'Sertakan baris') : say('Confirm', 'Konfirmasi')
      example.innerHTML =
        '<div>' +
        escape(line.text) +
        '</div><button class="ui-button" type="button">' +
        accept +
        '</button><button class="ui-button ui-quiet" type="button">' +
        say('Dismiss', 'Abaikan') +
        '</button>'
      const [keep, dismiss] = example.querySelectorAll('button')
      const finish = (message: string, confirmed = false) => {
        const result = document.createElement('small')
        result.tabIndex = -1
        result.textContent = message
        if (confirmed && line.actions) {
          keep.remove()
          dismiss.remove()
          example.firstElementChild!.replaceWith(result)
        } else example.replaceChildren(result)
        result.focus()
      }
      const confirm = () => {
        if (!keep.parentNode) return
        options.keep?.(line)
        finish(say('Confirmed', 'Dikonfirmasi') + ' · ' + line.text, true)
      }
      keep.onclick = confirm
      dismiss.onclick = () => finish(say('Dismissed', 'Diabaikan'))
      line.actions?.(example, row.quote, confirm)
      card.append(example)
    }
  }
  slot.replaceChildren(block)
}

export function tailor(root: HTMLElement, input: HTMLTextAreaElement, options: Options) {
  const id = document.documentElement.lang === 'id'
  const scope = $('[data-job-scope]', root)
  const imported = $('[data-job-import]', root)
  const ai = $('[data-job-ai]', root)
  const local = $('[data-job-local]', root)
  const selection = document.createElement('button')
  selection.type = 'button'
  selection.className = 'ui-button'
  selection.textContent = say('Use selected text', 'Gunakan teks pilihan')
  selection.hidden = true
  const hint = document.createElement('small')
  hint.id = 'tailor-hint'
  hint.hidden = true
  input.setAttribute(
    'aria-describedby',
    [input.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '),
  )
  imported.before(hint, selection)
  let releaseAI: (() => void) | undefined
  let releaseImport: (() => void) | undefined
  let excerpt = ''
  let active = false
  function reset() {
    releaseAI?.()
    releaseAI = undefined
    ai.replaceChildren()
    local.replaceChildren()
    options.reset()
  }
  function connectAI() {
    if (active && excerpt) {
      const original = input.value
      const selected = excerpt
      releaseAI = mountAI(ai, {
        kind: 'analyze',
        id,
        label: say('Analyze requirements with AI', 'Analisis persyaratan dengan AI'),
        fields: [],
        excerpt: () => selected,
        isCurrent: () => active && input.value === original && excerpt === selected && input.isConnected,
        onResult: (response, slot) => {
          if (options.review) {
            // Back can reopen this exact analysis. The panel clears the
            // result (and this handler) on redaction, scope change or logout.
            const resume = document.createElement('button')
            resume.type = 'button'
            resume.className = 'ui-button'
            resume.textContent = say('Review these suggestions again', 'Tinjau saran ini lagi')
            const review = options.review
            resume.onclick = () => review(response.requirements, true)
            slot.replaceChildren(resume)
            review(response.requirements, true)
          } else renderRequirements(slot, response.requirements, options, true)
        },
      })
    }
  }
  function choose(text: string) {
    reset()
    excerpt = text.trim()
    connectAI()
  }
  function refresh() {
    const text = input.value.trim()
    selection.hidden = true
    hint.hidden = text.length <= 2200
    hint.textContent = say(
      'Highlight a passage to compare just that part. You can return to the full posting.',
      'Sorot bagian yang ingin dibandingkan. Anda dapat kembali ke teks lengkap.',
    )
    scope.replaceChildren()
    const choices = roles(text)
    if (!choices.length) {
      choose(text)
      return
    }
    const label = document.createElement('label')
    label.textContent = say('Choose one role', 'Pilih satu posisi')
    const select = document.createElement('select')
    select.className = 'ui-input'
    select.add(new Option(say('Select a role to compare', 'Pilih posisi untuk dibandingkan'), ''))
    for (const [i, choice] of choices.entries()) select.add(new Option(choice.name, String(i)))
    select.onchange = () => choose(select.value ? choices[Number(select.value)].text : '')
    label.append(select)
    scope.append(label)
    choose('')
  }
  function highlighted() {
    return input.value.slice(input.selectionStart, input.selectionEnd).trim()
  }
  function updateSelection() {
    const text = highlighted()
    selection.hidden = !text || text === excerpt || text === input.value.trim()
  }
  input.addEventListener('select', updateSelection)
  input.addEventListener('keyup', updateSelection)
  input.addEventListener('mouseup', updateSelection)
  selection.onclick = () => {
    const text = highlighted()
    if (!text) return
    choose(text)
    selection.hidden = true
    hint.hidden = true
    const clear = document.createElement('button')
    clear.type = 'button'
    clear.className = 'ui-button'
    clear.textContent = say('Clear selection', 'Hapus pilihan')
    clear.onclick = () => {
      refresh()
      input.focus()
    }
    const preview = document.createElement('span')
    preview.textContent = say('Selected passage', 'Kutipan terpilih') + ' · ' + text
    scope.replaceChildren(preview, clear)
    clear.focus()
  }
  function connectImport() {
    releaseImport?.()
    imported.replaceChildren()
    releaseImport = mountJobImport(imported, id, (text) => {
      if (!active || !input.isConnected) return
      input.value = text
      refresh()
      input.setSelectionRange(0, 0)
      input.scrollTop = 0
      input.focus({ preventScroll: true })
      input.scrollIntoView({ block: 'nearest' })
    })
  }
  function attach() {
    if (active) return
    active = true
    connectImport()
    connectAI()
  }
  function detach() {
    active = false
    releaseImport?.()
    releaseImport = undefined
    imported.replaceChildren()
    releaseAI?.()
    releaseAI = undefined
    ai.replaceChildren()
  }
  function clear() {
    detach()
    input.value = ''
    refresh()
  }
  input.addEventListener('input', () => {
    if (active) connectImport()
    refresh()
  })
  return {
    attach,
    detach,
    clear,
    inScope: () => excerpt,
    chooseRole: () => scope.querySelector('select'),
    compare: () => {
      // Leaving the job step for a local comparison cancels a pending
      // request or sign-in. Collapse keeps the writer's redacted text.
      if (options.review && !ai.querySelector('.ai-out > *'))
        ai.querySelector<HTMLButtonElement>('.ai-start[aria-expanded=true]')?.click()
      const rows = localRequirements(excerpt)
      if (options.review) options.review(rows, false)
      else if (rows.length) renderRequirements(local, rows, options, false)
      else local.replaceChildren()
    },
  }
}
