import { mountAI } from './ai-panel'
import { mountJobImport } from './ai-import'
import { $, escape } from './ui'
import { negated } from './job-evidence'
import { example as describeBullet, rank } from './job-ranking'
import {
  roles,
  localRequirements,
  reviewedRequirements,
  keyLines,
  hasJobText,
  type Requirement,
} from './job-requirements'
import './ai-tailor.css'

type Evidence = { text: string; actions?: (slot: HTMLElement, quote: string, confirm: () => void) => void }
type Options = {
  lines: () => Evidence[]
  reset: () => void
  review?: (rows: Requirement[], fromAI: boolean) => void
  allowAI?: () => boolean
  keep?: (line: Evidence) => void
}
const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const linkOnly = /^(?:https?:\/\/|www\.)\S+$/i

// The writer can check the original quote and the visible example together.
export function reviewPrompt(row: Requirement, match: ReturnType<typeof rank>[number]) {
  if (row.level === 'alternative')
    return say('Which option does this example support?', 'Pilihan mana yang didukung oleh contoh ini?')
  if (match.viaAI)
    return say(
      'Does the example fit the original job wording?',
      'Apakah contoh ini sesuai dengan teks asli lowongan?',
    )
  if (match.conflict)
    return say(
      'The topic is similar. Did you do the same task?',
      'Topiknya serupa. Apakah Anda melakukan tugas yang sama?',
    )
  if (match.close)
    return say(
      'Several examples are close. Which one best shows your work?',
      'Beberapa contoh serupa. Mana yang paling jelas menunjukkan pekerjaan Anda?',
    )
  return say(
    'Does this example show what you did yourself?',
    'Apakah contoh ini menjelaskan pekerjaan yang Anda lakukan sendiri?',
  )
}

function renderRequirements(slot: HTMLElement, rows: Requirement[], options: Options, ai: boolean) {
  const names: Record<Requirement['level'], string> = {
    required: say('Required', 'Wajib'),
    preferred: say('Preferred', 'Diutamakan'),
    alternative: say('Alternative', 'Alternatif'),
    unclear: say('Check wording', 'Periksa makna'),
    instruction: say('How to apply', 'Cara melamar'),
  }
  const lines = options
    .lines()
    .filter((line) => line.text.trim())
    .sort((a, b) => Number(!!b.actions) - Number(!!a.actions))
    .map((line) => ({
      line,
      words: describeBullet(line.text),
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
    card.innerHTML = '<span>' + names[row.level] + '</span><div>' + escape(row.quote) + '</div>'
    block.append(card)
    if (row.level === 'instruction' || negated(row.quote)) continue
    if (row.local || (row.phrase && row.translation)) {
      const hint = document.createElement('small')
      hint.textContent = row.local
        ? say('Found on this device', 'Ditemukan di perangkat ini')
        : say('AI wording', 'Istilah AI') + ' · ' + [row.phrase, row.translation].join(' / ')
      card.append(hint)
    }
    const candidates = rank(
      row,
      lines.map((item) => item.words),
    ).filter(({ score }) => score > 0)
    if (!candidates.length) {
      card.insertAdjacentHTML(
        'beforeend',
        '<small>' + say('No supporting line found.', 'Belum ada baris pendukung.') + '</small>',
      )
      continue
    }
    const hint = candidates[0].uncertain
      ? reviewPrompt(row, candidates[0])
      : candidates[0].reasons.some(([name]) => name === 'Order processing')
        ? say('What did you do after receiving an order?', 'Apa yang Anda lakukan setelah menerima pesanan?')
        : say('Does your experience support this?', 'Apakah pengalaman Anda mendukung hal ini?')
    card.insertAdjacentHTML(
      'beforeend',
      '<small>' + say('Possible evidence', 'Contoh yang mungkin sesuai') + ' · ' + hint + '</small>',
    )
    for (const { i, uncertain } of candidates.slice(0, 2)) {
      const { line } = lines[i]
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
      let revealed = false
      const reveal = () => {
        if (!revealed) {
          revealed = true
          line.actions?.(example, row.quote, confirm)
        }
      }
      const confirm = () => {
        if (!keep.parentNode) return
        reveal()
        options.keep?.(line)
        finish(say('Confirmed', 'Dikonfirmasi') + ' · ' + line.text, true)
      }
      keep.onclick = confirm
      dismiss.onclick = () => finish(say('Dismissed', 'Diabaikan'))
      if (!uncertain) reveal()
      else
        keep.textContent = options.keep
          ? say('Confirm and keep', 'Konfirmasi dan simpan')
          : say('Confirm match', 'Konfirmasi kecocokan')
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
  let releaseImport: ReturnType<typeof mountJobImport> | undefined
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
    if (active && excerpt && options.allowAI?.() !== false) {
      const original = input.value
      const selected = excerpt
      releaseAI = mountAI(ai, {
        kind: 'analyze',
        id,
        label: options.review
          ? say('Analyze the job only with AI', 'Analisis lowongan saja dengan AI')
          : say('Analyze requirements with AI', 'Analisis persyaratan dengan AI'),
        fields: [],
        excerpt: () => selected,
        isCurrent: () => active && input.value === original && excerpt === selected && input.isConnected,
        shorten: keyLines,
        hasContent: hasJobText,
        onResult: (response, slot, sent) => {
          const rows = reviewedRequirements(sent ?? '', response.requirements)
          if (!rows.length) {
            slot.textContent = say(
              'AI returned headings only and used one credit. Compare the job on this device for free.',
              'AI hanya menemukan judul dan memakai satu kredit. Bandingkan lowongan di perangkat ini secara gratis.',
            )
            return
          }
          if (options.review) {
            // Back can reopen this exact analysis. The panel clears the
            // result (and this handler) on redaction, scope change or logout.
            const resume = document.createElement('button')
            resume.type = 'button'
            resume.className = 'ui-button'
            resume.textContent = say('Review these suggestions again', 'Tinjau saran ini lagi')
            const review = options.review
            resume.onclick = () => {
              connectImport()
              review(rows, true)
            }
            slot.replaceChildren(resume)
            connectImport()
            review(rows, true)
          } else renderRequirements(slot, rows, options, true)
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
    // A pasted URL can only prepare the import form. Never analyze a URL
    // as job text, fetch it automatically or forward it to the AI panel.
    if (linkOnly.test(text)) {
      choose('')
      releaseImport?.prefill(text)
      return
    }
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
    if (linkOnly.test(input.value.trim())) return ''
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
    refreshAI: () => {
      reset()
      connectAI()
    },
    inScope: () => excerpt,
    focusImport: () => {
      if (!linkOnly.test(input.value.trim())) return false
      if (!imported.querySelector('input')) releaseImport?.prefill(input.value.trim())
      imported.querySelector<HTMLButtonElement>('[data-load]:not([hidden]),[data-use]:not([hidden])')?.focus()
      return true
    },
    chooseRole: () => scope.querySelector('select'),
    compare: () => {
      if (options.review) connectImport()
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
