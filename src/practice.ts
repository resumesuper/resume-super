import { isText, type Kind, type Resume } from './model'
import { $, icon } from './ui'
import './practice.css'

type Copy = (en: string, id: string) => string
type Example = { text: string; kind: Kind; title: string }

// Only the actual bullet lines from the visible resume are eligible.
function examples(data: Resume): Example[] {
  return data.sections
    .filter((s) => !s.hidden && !isText(s.kind))
    .flatMap((s) =>
      s.entries
        .filter((item) => !item.hidden)
        .flatMap((item) =>
          item.lines
            .filter((text) => text.trim())
            .map((text) => ({ text, kind: s.kind, title: item.title || s.label })),
        ),
    )
}

function prompts({ text, kind }: Example, t: Copy) {
  const action = /\b(orders?|stock|inventory|pesanan|stok|persediaan)\b/i.test(text)
    ? t(
        'What did you check? Did anything surprise you?',
        'Apa yang Anda periksa? Apakah ada hal yang tidak terduga?',
      )
    : /\b(customers?|clients?|guests?|pelanggan|klien|tamu)\b/i.test(text)
      ? t(
          'What did the person need and how did you respond?',
          'Apa kebutuhan orang itu dan bagaimana Anda menanggapinya?',
        )
      : t(
          'Which step did you handle yourself? Walk through it.',
          'Tahap mana yang Anda kerjakan sendiri? Jelaskan caranya.',
        )
  return [
    kind === 'project' || kind === 'school'
      ? t('What problem did the assignment address?', 'Masalah apa yang ingin diatasi lewat tugas ini?')
      : t(
          'What was happening when you took this on?',
          'Bagaimana situasinya saat Anda mulai menangani tugas ini?',
        ),
    action,
    /\d/.test(text)
      ? t(
          'Where did the number come from? What does it tell you?',
          'Dari mana angka itu berasal? Apa artinya bagi Anda?',
        )
      : t(
          'What changed and how do you know? Say if the result is unknown.',
          'Apa yang berubah dan bagaimana Anda tahu? Katakan jika hasilnya belum diketahui.',
        ),
  ]
}

const writing = (id: string) =>
  `<textarea class="ui-input" id="${id}" rows="2" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>`

function rehearse(host: HTMLElement, lines: Example[], t: Copy) {
  if (!lines.length) {
    host.innerHTML = `<p>${t('Add a visible resume bullet to practice your story, or try the order exercise now.', 'Tambahkan poin yang terlihat di CV untuk melatih cerita Anda, atau coba latihan pesanan sekarang.')}</p>`
    return
  }
  const parts = [t('Situation', 'Situasi'), t('Action', 'Tindakan'), t('Result', 'Hasil')]
  host.innerHTML = `
    <label for="practice-line">${t('Choose a resume bullet', 'Pilih satu poin di CV')}</label>
    <select class="ui-input" id="practice-line"></select>
    <blockquote aria-live="polite" dir="auto"></blockquote>
    <div data-edit>
      <p>${t('Use your own words. A few notes are enough.', 'Gunakan kata-kata sendiri. Catatan singkat saja sudah cukup.')}</p>
      ${parts.map((part, i) => `<label for="practice-note-${i}"><b>${part}</b> <span></span></label>${writing('practice-note-' + i)}`).join('')}
      <div class="practice-actions">
        <button type="button" class="ui-button ui-primary" data-read>${icon('eye')}${t('Review notes', 'Tinjau catatan')}</button>
        <button type="button" class="ui-button ui-quiet" data-clear>${icon('reset')}${t('Clear these notes', 'Hapus catatan ini')}</button>
      </div>
    </div>
    <div data-summary hidden>
      <h3 tabindex="-1">${t('Tell your story out loud', 'Coba ceritakan dengan lantang')}</h3>
      <p>${t('Can you explain your part and what you observed? Keep only details you can support.', 'Bisakah Anda menjelaskan peran Anda dan hasil yang Anda amati? Gunakan hanya detail yang bisa Anda jelaskan.')}</p>
      ${parts.map((part) => `<div class="practice-answer"><b>${part}</b><p dir="auto"></p></div>`).join('')}
      <button type="button" class="ui-button" data-revise>${icon('pencil')}${t('Edit notes', 'Ubah catatan')}</button>
    </div>`
  const select = $<HTMLSelectElement>('#practice-line', host)
  lines.forEach(({ title, text }, i) => {
    const excerpt = text.trim().replace(/\s+/g, ' ')
    select.add(
      new Option(
        `${i + 1} · ${title.slice(0, 40)} — ${excerpt.slice(0, 80)}${excerpt.length > 80 ? '…' : ''}`,
        String(i),
      ),
    )
  })
  const notes = new Map<number, string[]>()
  const edit = $('[data-edit]', host)
  const read = $<HTMLButtonElement>('[data-read]', host)
  const clear = $<HTMLButtonElement>('[data-clear]', host)
  const summary = $('[data-summary]', host)
  const questions = edit.querySelectorAll('label span')
  const answers = summary.querySelectorAll('.practice-answer p')
  const inputs = [...edit.querySelectorAll('textarea')]
  function review(on: boolean) {
    edit.hidden = on
    summary.hidden = !on
    answers.forEach((el, i) => {
      el.textContent = on ? inputs[i].value.trim() || t('No notes yet', 'Belum ada catatan') : ''
    })
  }
  function enable() {
    read.disabled = !inputs.some((el) => el.value.trim())
    clear.disabled = !inputs.some((el) => el.value)
  }
  function choose() {
    const line = lines[select.selectedIndex]
    $('blockquote', host).textContent = line.text
    const saved = notes.get(select.selectedIndex)
    prompts(line, t).forEach((question, i) => {
      questions[i].textContent = question
      inputs[i].value = saved?.[i] ?? ''
    })
    review(false)
    enable()
  }
  select.onchange = choose
  edit.oninput = () => {
    notes.set(
      select.selectedIndex,
      inputs.map((el) => el.value),
    )
    enable()
  }
  clear.onclick = () => {
    notes.delete(select.selectedIndex)
    choose()
    inputs[0].focus()
  }
  read.onclick = () => {
    review(true)
    $('h3', summary).focus()
  }
  $('[data-revise]', host).onclick = () => {
    review(false)
    inputs[0].focus()
  }
  choose()
  return () => notes.clear()
}

// Six fictional dispatch rows. Only the first appearance of an order counts.
const orders = [
  { number: 621, ordered: 3, packed: 3 },
  { number: 622, ordered: 5, packed: 5 },
  { number: 623, ordered: 6, packed: 4 },
  { number: 624, ordered: 2, packed: 2 },
  { number: 622, ordered: 5, packed: 5 },
  { number: 625, ordered: 8, packed: 8 },
]

function exercise(host: HTMLElement, t: Copy) {
  const choices = {
    release: t('Release', 'Kirim'),
    duplicate: t('Duplicate', 'Duplikat'),
    recount: t('Recount', 'Hitung ulang'),
    unsure: t('Unsure', 'Belum yakin'),
  }
  host.innerHTML = `
    <h3>${t('Check six dispatch rows', 'Periksa enam baris pengiriman')}</h3>
    <p>${t('Fictional orders for a stationery shop. Count each order number once. Flag later copies as duplicates. Release matching quantities and hold differences for a recount.', 'Pesanan fiktif dari toko alat tulis. Hitung tiap nomor pesanan sekali. Tandai salinan berikutnya sebagai duplikat. Kirim jika jumlah sesuai. Jika berbeda, hitung ulang dahulu.')}</p>
    <ol>${orders
      .map(
        ({ number, ordered, packed }, i) => `<li>
      <label for="dispatch-${i}"><b>${t('Row', 'Baris')} ${i + 1} · #${number}</b>
        <span>${ordered} ${t('ordered', 'dipesan')} · ${packed} ${t('packed', 'dikemas')}</span>
      </label>
      <select class="ui-input" id="dispatch-${i}" aria-describedby="check-${i}">
        <option value="">${t('Decide', 'Pilih tindakan')}</option>
        ${Object.entries(choices)
          .map(([v, label]) => `<option value="${v}">${label}</option>`)
          .join('')}
      </select>
      <small id="check-${i}"></small>
    </li>`,
      )
      .join('')}</ol>
    <div class="practice-actions">
      <button type="button" class="ui-button ui-primary" data-check>${icon('check')}${t('Check work', 'Periksa hasil')}</button>
      <button type="button" class="ui-button ui-quiet" data-reset>${icon('reset')}${t('Reset exercise', 'Ulangi latihan')}</button>
    </div>
    <p role="alert"></p>
    <div data-write hidden>
      <h3 tabindex="-1">${t('Hand over to the next shift', 'Beri catatan untuk sif berikutnya')}</h3>
      <p>${t('Compare your decisions with the checks above. Explain which orders can leave, which row to skip and what still needs checking.', 'Bandingkan keputusan Anda dengan hasil pemeriksaan di atas. Jelaskan pesanan yang bisa dikirim, baris yang dilewati, dan hal yang masih perlu diperiksa.')}</p>
      <label for="handover">${t('Your handover note', 'Catatan serah terima Anda')}</label>
      ${writing('handover')}
      <button type="button" class="ui-button ui-primary" data-finish disabled>${t('Review handover', 'Tinjau serah terima')}</button>
    </div>
    <div data-project hidden>
      <h3 tabindex="-1">${t('Personal project · Order checks', 'Proyek pribadi · Pemeriksaan pesanan')}</h3>
      <blockquote dir="auto"></blockquote>
      <p>${t('Can the next shift tell which order is short and by how many units? Explain how you caught the duplicate. If you describe this exercise, label it as a personal project using fictional data.', 'Bisakah sif berikutnya mengetahui pesanan mana yang kurang dan berapa jumlahnya? Jelaskan cara Anda menemukan duplikat. Jika mencantumkan latihan ini, sebutkan bahwa ini proyek pribadi dengan data fiktif.')}</p>
      <button type="button" class="ui-button" data-edit-note>${icon('pencil')}${t('Edit handover', 'Ubah serah terima')}</button>
    </div>`
  const selects = [...host.querySelectorAll('select')]
  const feedback = host.querySelectorAll('small')
  const warning = $('[role=alert]', host)
  const write = $('[data-write]', host)
  const note = $<HTMLTextAreaElement>('#handover', host)
  const finish = $<HTMLButtonElement>('[data-finish]', host)
  const project = $('[data-project]', host)
  const quote = $('blockquote', project)
  function hideChecks() {
    write.hidden = project.hidden = true
    quote.textContent = warning.textContent = ''
    feedback.forEach((el, i) => {
      el.textContent = ''
      selects[i].removeAttribute('aria-invalid')
    })
  }
  for (const select of selects) select.onchange = hideChecks
  $('[data-reset]', host).onclick = () => {
    hideChecks()
    for (const el of selects) el.value = ''
    note.value = ''
    finish.disabled = true
    selects[0].focus()
  }
  $('[data-check]', host).onclick = () => {
    const missing = selects.find((el) => !el.value)
    if (missing) {
      warning.textContent = t(
        'Choose an action for each row. Use Unsure if needed.',
        'Pilih tindakan untuk tiap baris. Pilih Belum yakin jika ragu.',
      )
      missing.setAttribute('aria-invalid', 'true')
      missing.focus()
      return
    }
    orders.forEach(({ number, ordered, packed }, i) => {
      const first = orders.findIndex((o) => o.number === number)
      const expected = first < i ? 'duplicate' : ordered !== packed ? 'recount' : 'release'
      const explanation =
        first < i
          ? t(
              `Already in row ${first + 1}. Skip this copy.`,
              `Sudah ada di baris ${first + 1}. Lewati salinan ini.`,
            )
          : ordered !== packed
            ? t(
                `Short by ${ordered - packed}. Hold this order.`,
                `Kurang ${ordered - packed} unit. Tahan pesanan ini.`,
              )
            : t('The quantities match.', 'Jumlahnya sesuai.')
      const ok = selects[i].value === expected
      feedback[i].className = ok ? 'practice-match' : 'practice-recheck'
      feedback[i].textContent =
        (ok ? '✓ ' : t('Recheck · ', 'Periksa lagi · ')) + choices[expected] + ' · ' + explanation
    })
    write.hidden = false
    project.hidden = true
    $('h3', write).focus()
  }
  note.oninput = () => {
    finish.disabled = !note.value.trim()
  }
  finish.onclick = () => {
    quote.textContent = note.value.trim()
    write.hidden = true
    project.hidden = false
    $('h3', project).focus()
  }
  $('[data-edit-note]', host).onclick = () => {
    project.hidden = true
    write.hidden = false
    note.focus()
  }
}

export function showPractice(data: Resume, back: () => void) {
  if (document.getElementById('practice')) return
  const id = document.documentElement.lang === 'id'
  const t: Copy = (en, indo) => (id ? indo : en)
  const lines = examples(data)
  const trigger = document.activeElement?.matches('[data-action=review-end]')
    ? (document.activeElement as HTMLElement)
    : $('.review-btn')
  const dialog = document.createElement('dialog')
  dialog.id = 'practice'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'practice-title')
  dialog.setAttribute('aria-describedby', 'practice-privacy')
  dialog.innerHTML = `
    <header>
      <button type="button" class="ui-icon" data-back aria-label="${t('Back to review', 'Kembali ke pemeriksaan')}">${icon('back')}</button>
      <h2 id="practice-title">${t('Interview practice', 'Latihan wawancara')}</h2>
      <button type="button" class="ui-icon" data-close aria-label="${t('Close', 'Tutup')}">${icon('x')}</button>
    </header>
    <p id="practice-privacy">${icon('lock')}${t('Only on this device. Closing clears your notes and exercise. Your resume stays unchanged.', 'Hanya di perangkat ini. Catatan dan latihan dihapus saat ditutup. CV Anda tetap sama.')}</p>
    <div class="ui-tabs" role="group" aria-label="${t('Practice options', 'Pilihan latihan')}">
      <button type="button" aria-controls="practice-story">${t('Your story', 'Cerita Anda')}</button>
      <button type="button" aria-controls="practice-orders">${t('Order exercise', 'Latihan pesanan')}</button>
    </div>
    <section id="practice-story"></section>
    <section id="practice-orders"></section>`
  const story = $('#practice-story', dialog)
  const orders = $('#practice-orders', dialog)
  const release = rehearse(story, lines, t)
  exercise(orders, t)
  const tabs = [...dialog.querySelectorAll<HTMLButtonElement>('.ui-tabs button')]
  function choose(tab: HTMLButtonElement) {
    tabs.forEach((item) => item.setAttribute('aria-pressed', String(item === tab)))
    story.hidden = tab !== tabs[0]
    orders.hidden = !story.hidden
  }
  tabs.forEach((tab) => (tab.onclick = () => choose(tab)))
  const first = lines.length ? tabs[0] : tabs[1]
  choose(first)

  function dismiss(review = false) {
    window.removeEventListener('pagehide', leave)
    release?.()
    for (const input of dialog.querySelectorAll('textarea')) input.value = ''
    dialog.onclose = null
    dialog.close()
    dialog.replaceChildren()
    dialog.remove()
    if (review) back()
    else trigger?.focus({ preventScroll: true })
  }
  const leave = () => dismiss()
  window.addEventListener('pagehide', leave)
  $('[data-back]', dialog).onclick = () => dismiss(true)
  $('[data-close]', dialog).onclick = leave
  dialog.oncancel = (event) => {
    event.preventDefault()
    dismiss()
  }
  dialog.onclose = leave
  document.body.append(dialog)
  dialog.showModal()
  first.focus()
}
