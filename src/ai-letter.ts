import { type Resume } from './model'
import { LIMITS } from './backup'
import { $ } from './ui'
import { coachFields, type AIField } from './ai-catalog'
import { mountAI } from './ai-panel'
import { reviewExit } from './review-exit'
import './ai-letter.css'

const fields: [string, string, string][] = [
  ['service', 'Hospitality & service', 'Perhotelan & layanan'],
  ['tech', 'Technology', 'Teknologi'],
  ['art', 'Design & media', 'Desain & media'],
  ['law', 'Law', 'Hukum'],
  ['finance', 'Finance', 'Keuangan'],
  ['health', 'Healthcare', 'Kesehatan'],
  ['teaching', 'Education & research', 'Pendidikan & riset'],
  ['business', 'Business', 'Bisnis'],
  ['sales', 'Sales & marketing', 'Penjualan & pemasaran'],
  ['trades', 'Engineering & trades', 'Teknik & pertukangan'],
  ['operations', 'Operations', 'Operasional'],
  ['start', 'Early career & community', 'Karier awal & komunitas'],
]
export function planLetter(
  host: HTMLElement,
  data: Resume,
  standalone: boolean,
  current: () => boolean,
  apply: (next: string) => void,
) {
  const id = document.documentElement.lang === 'id'
  const t = (en: string, indo: string) => (id ? indo : en)
  const original = data.letter?.body ?? ''
  const steps = [
    [t('Opening', 'Pembuka'), t('What interests you about this role?', 'Apa yang menarik dari posisi ini?')],
    [
      t('Example', 'Contoh'),
      t('What did you do, and who did it help?', 'Apa yang Anda lakukan dan siapa yang terbantu?'),
    ],
    [
      t('Closing', 'Penutup'),
      t('What would you like to discuss in an interview?', 'Apa yang ingin Anda bahas saat wawancara?'),
    ],
  ]
  const bullets = standalone
    ? []
    : data.sections
        .filter((s) => !s.hidden && ['work', 'project', 'volunteer'].includes(s.kind))
        .flatMap((s) => s.entries.filter((e) => !e.hidden).flatMap((e) => e.lines))
        .map((x) => x.trim())
        .filter(Boolean)
  host.innerHTML = `
    <p>${t('Write in your own words. These paragraphs stay here until you add them to your letter.', 'Tulis dengan kata-kata sendiri. Paragraf ini tetap di sini sampai Anda menambahkannya ke surat.')}</p>
    <div data-plan></div>
    ${bullets.length ? `<label>${t('Example from your resume · stays here', 'Contoh dari CV · tetap di sini')}<select class="ui-input" data-example><option value="">${t('Choose a reminder (optional)', 'Pilih pengingat (opsional)')}</option></select></label><blockquote hidden></blockquote>` : ''}
    ${steps.map(([title, prompt], i) => `<label><b>${i + 1}. ${title}</b><span id="letter-step-${i}">${prompt}</span><textarea rows="2" maxlength="4000" autocomplete="off" aria-label="${title}" aria-describedby="letter-step-${i}" class="ui-input"></textarea></label>`).join('')}
    <div class="letter-approval" hidden><b id="letter-preview">${t('Letter body after adding', 'Isi surat setelah ditambahkan')}</b><p class="letter-after" role="region" tabindex="0" aria-labelledby="letter-preview"></p></div>
    <p role="alert" hidden></p>
    <button type="button" class="ui-button ui-primary" data-append disabled>${t(original ? 'Append to letter' : 'Add to letter', original ? 'Tambahkan di akhir surat' : 'Tambahkan ke surat')}</button>`
  const example = host.querySelector<HTMLSelectElement>('[data-example]')
  if (example) {
    for (const [i, text] of bullets.entries()) example.add(new Option(text.slice(0, 120), String(i)))
    example.onchange = () => {
      const note = $('blockquote', host)
      note.hidden = !example.value
      note.textContent = note.hidden ? '' : bullets[Number(example.value)]
    }
  }
  const category: AIField = {
    key: 'category',
    label: t('Field of work', 'Bidang pekerjaan'),
    options: fields.map(([key, en, indo]) => [key, id ? indo : en]),
  }
  const inputs = Array.from(host.querySelectorAll('textarea'))
  const add = $<HTMLButtonElement>('[data-append]', host)
  const preview = $('.letter-approval', host)
  const error = $('[role=alert]', host)
  let dispose = () => {}
  function connect() {
    dispose = mountAI($('[data-plan]', host), {
      kind: 'letter',
      id,
      label: t('Plan with AI', 'Rancang dengan AI'),
      fields: [category, coachFields(id)[0]],
      isCurrent: current,
      onResult: ({ questions }, slot) => {
        const list = document.createElement('ol')
        for (const [i, q] of questions.entries()) {
          const item = document.createElement('li')
          const jump = document.createElement('button')
          jump.type = 'button'
          jump.textContent = steps[i][0]
          jump.onclick = () => inputs[i].focus()
          item.append(jump, document.createTextNode(q))
          list.append(item)
        }
        slot.append(list)
      },
    })
  }
  connect()
  function review() {
    const addition = inputs
      .map((el) => el.value.trim())
      .filter(Boolean)
      .join('\n\n')
    const next = [original, addition].filter(Boolean).join('\n\n')
    preview.hidden = !addition
    $('.letter-after', host).textContent = next
    error.hidden = current() && next.length <= LIMITS.line
    error.textContent = current()
      ? t('Shorten the letter before adding.', 'Persingkat surat terlebih dahulu.')
      : t('The letter changed. Reopen the planner.', 'Surat berubah. Buka ulang perencana.')
    add.disabled = !addition || !error.hidden
    return next
  }
  for (const input of inputs)
    input.oninput = () => {
      if (host.querySelector('[data-generate]:disabled')) {
        dispose()
        connect()
      }
      review()
    }
  add.onclick = () => {
    const next = review()
    if (!add.disabled) apply(next)
  }
  const dialog = host.closest('dialog')!
  const guard = reviewExit(dialog, host, () => inputs.some((input) => input.value.trim()), {
    question: t(
      'Discard the paragraphs you haven’t added to your letter?',
      'Buang paragraf yang belum ditambahkan ke surat?',
    ),
    keep: t('Keep writing', 'Lanjutkan menulis'),
    discard: t('Discard paragraphs', 'Buang paragraf'),
  })
  const dismiss = $('[data-action="close"]', dialog)
  dismiss.onclick = (event) => {
    event.stopPropagation()
    guard.exit()
  }
  const close = () => {
    if (dialog.open && host.isConnected) return
    dialog.removeEventListener('close', close)
    dismiss.onclick = null
    guard.dispose()
    dispose()
    host.remove()
  }
  dialog.addEventListener('close', close)
}
