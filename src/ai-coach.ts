import './ai-coach.css'
import { coachFields } from './ai-catalog'
import { mountAI } from './ai-panel'
import { $, icon } from './ui'

// Handwritten questions are available without a network or an account.
const prompts: Record<string, [string, string]> = {
  orders: [
    'What did you check before passing an order on?',
    'Apa yang Anda periksa sebelum meneruskan pesanan?',
  ],
  customers: [
    'What question did a customer ask, and how did you help?',
    'Apa pertanyaan pelanggan dan bagaimana Anda membantu?',
  ],
  inventory: [
    'How did you spot items that needed restocking?',
    'Bagaimana Anda mengenali barang yang perlu diisi ulang?',
  ],
  records: ['What did you record and who used it?', 'Apa yang Anda catat dan siapa yang memakainya?'],
  teamwork: [
    'Which part of the group task did you handle yourself?',
    'Bagian mana dari tugas kelompok yang Anda kerjakan sendiri?',
  ],
  research: ['Which sources did you compare?', 'Sumber apa saja yang Anda bandingkan?'],
  events: ['What did you prepare before people arrived?', 'Apa yang Anda siapkan sebelum peserta datang?'],
  teaching: ['How did you show someone a difficult step?', 'Bagaimana Anda memperagakan langkah yang sulit?'],
}

type LineEdit = {
  original: string
  limit: number
  phone: boolean
  draft: string
  current: () => boolean
  append: (suffix: string) => void
}
const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)

// Keep the writer's words outside the remote result. Changing questions or
// signing out must never replace an unsaved answer with generated text.
function addDetail(host: HTMLElement, edit: LineEdit) {
  host.innerHTML = `<label for="follow-detail">${say('Your detail', 'Detail Anda')}</label>
    <textarea class="ui-input" id="follow-detail" rows="2" maxlength="3000" autocomplete="off" spellcheck="false"></textarea>
    <div class="follow-preview" hidden>
      <b>${say('Updated line', 'Kalimat setelah ditambah')}</b>
      <div></div>
      ${edit.phone ? `<small>${say('Choose “Add detail”, then “Save &amp; close” in the editor.', 'Pilih “Tambahkan detail”, lalu “Simpan &amp; tutup” di editor.')}</small>` : ''}
      <button type="button" class="ui-button ui-primary">${say('Add detail', 'Tambahkan detail')}</button>
    </div>
    <div role="alert"></div>`
  const input = $<HTMLTextAreaElement>('textarea', host)
  const preview = $('.follow-preview', host)
  const status = $('[role=alert]', host)
  const button = $<HTMLButtonElement>('button', host)
  const addition = () => (edit.original && !/\s$/.test(edit.original) ? ' ' : '') + input.value.trim()
  input.value = edit.draft
  const update = () => {
    edit.draft = input.value
    const text = edit.original + addition()
    preview.hidden = !edit.draft.trim()
    $('div', preview).textContent = preview.hidden ? '' : text
    button.disabled = text.length > edit.limit
    status.textContent =
      !preview.hidden && button.disabled
        ? say('Shorten this detail to fit the line.', 'Persingkat detail agar muat di kalimat ini.')
        : ''
  }
  input.oninput = update
  update()
  button.onclick = () => {
    if (!edit.current()) {
      status.textContent = say(
        'This line changed. Open Writing help again.',
        'Kalimat sudah berubah. Buka kembali Panduan menulis.',
      )
      return
    }
    if (input.value.trim() && edit.original.length + addition().length <= edit.limit) edit.append(addition())
  }
  return input
}

export function followUp(host: HTMLElement, setting: string, target?: HTMLInputElement | LineEdit) {
  const id = document.documentElement.lang === 'id'
  const fields = coachFields(id)
  const [topic, settingField] = fields
  settingField.initial = setting
  topic.initial =
    ({ family: 'orders', work: 'customers', volunteer: 'events' } as Record<string, string>)[setting] ??
    'teamwork'
  host.className = 'follow-up'
  host.translate = false
  host.innerHTML = `<div class="follow-tools">
    <button type="button" class="ui-button ui-quiet follow-pick" aria-expanded="false">${icon('tip')}${say('Pick a question', 'Pilih pertanyaan')}</button>
    <div class="follow-remote"></div>
  </div>
  <div class="follow-local" hidden></div>
  <div class="follow-answer" hidden></div>`
  const pick = $<HTMLButtonElement>('.follow-pick', host)
  const local = $('.follow-local', host)
  const remote = $('.follow-remote', host)
  const answer = $('.follow-answer', host)
  const guide = target instanceof HTMLInputElement
  const input = guide ? target : target && addDetail(answer, target)
  answer.hidden = !input?.value || guide
  const current = () =>
    host.isConnected && !!host.closest('dialog[open]') && (guide || !target || target.current())
  function hideLocal() {
    local.replaceChildren()
    local.hidden = true
    pick.setAttribute('aria-expanded', 'false')
  }
  function question(slot: HTMLElement, questions: string[]) {
    slot.insertAdjacentHTML(
      'beforeend',
      `<div class="follow-question" id="follow-question" role="status"></div>
      <div class="follow-actions">
        ${input ? `<button class="ui-button" aria-describedby="follow-question" type="button">${say('Answer this', 'Jawab')}</button>` : ''}
        ${questions.length > 1 ? `<button class="ui-button ui-quiet follow-next" type="button">${say('Another question', 'Pertanyaan lain')}</button>` : ''}
        <button type="button" class="ui-button ui-quiet follow-skip">${say('That didn’t happen', 'Itu tidak terjadi')}</button>
      </div>`,
    )
    const prompt = $('.follow-question', slot)
    let index = 0
    prompt.textContent = questions[index]
    if (input)
      $('.follow-actions button', slot).onclick = () => {
        if (!guide) answer.hidden = false
        input.focus()
        input.scrollIntoView({ block: 'nearest' })
      }
    const next = slot.querySelector<HTMLButtonElement>('.follow-next')
    if (next)
      next.onclick = () => {
        index = (index + 1) % questions.length
        prompt.textContent = questions[index]
      }
    $('.follow-skip', slot).onclick = () => {
      if (slot === local) hideLocal()
      else resetAI()
      pick.focus()
    }
  }
  let dispose: (() => void) | undefined
  let opened = false
  function resetAI() {
    dispose?.()
    opened = false
    dispose = mountAI(remote, {
      kind: 'coach',
      id,
      label: say('Ask AI for a question', 'Minta pertanyaan dari AI'),
      fields,
      isCurrent: current,
      onResult: ({ questions }, slot) => {
        if (
          !Array.isArray(questions) ||
          questions.length !== 2 ||
          questions.some((q) => typeof q !== 'string' || q.length > 140 || !q.endsWith('?'))
        )
          throw new Error('Unexpected coaching questions')
        question(slot, questions)
      },
    })
  }
  resetAI()
  remote.addEventListener(
    'click',
    () => {
      opened = true
      hideLocal()
    },
    true,
  )
  pick.onclick = () => {
    if (!local.hidden) return hideLocal()
    if (opened) resetAI()
    pick.setAttribute('aria-expanded', 'true')
    local.hidden = false
    local.innerHTML = `<label for="follow-topic">${say('Choose a topic', 'Pilih topik')}</label><select id="follow-topic" class="ui-input"></select>`
    const select = $<HTMLSelectElement>('select', local)
    for (const [value, label] of topic.options) select.add(new Option(label, value))
    select.value = topic.initial!
    const ask = () => {
      topic.initial = select.value
      return prompts[select.value][id ? 1 : 0]
    }
    question(local, [ask()])
    select.onchange = () => {
      $('.follow-question', local).textContent = ask()
    }
    select.focus()
    local.scrollIntoView({ block: 'nearest' })
  }
  // Drop pending output after the applicant starts a different answer.
  const edited = () => {
    if (opened && !remote.querySelector('.follow-question')) resetAI()
  }
  input?.addEventListener('input', edited)
  return () => {
    input?.removeEventListener('input', edited)
    dispose?.()
  }
}
