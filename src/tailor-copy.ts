import { aiAvailable, onStatus } from './ai-session'
import { evidenceKeys, negated, tailor, type Requirement } from './ai-tailor'
import { reviewBullet } from './ai-rewrite'
import { terms } from './job-match'
import { createResume, isText, type Entry, type Mark } from './model'
import { put } from './marks'
import { copyDraft, ConflictError, makeDraft, type Draft } from './storage'
import { $, all, icon } from './ui'
import './tailor-copy.css'

const t = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
type Change = { text: string; runs: Mark[] }
type Line = {
  entry: Entry
  at: number
  label: string
  keys: Set<string>
  change?: Change
}
function bullets(draft: Draft) {
  const lines: Line[] = []
  for (const section of draft.data.sections) {
    if (section.hidden || isText(section.kind)) continue
    for (const entry of section.entries) {
      if (entry.hidden) continue
      entry.lines.forEach((text, at) => {
        if (!text.trim()) return
        lines.push({
          entry,
          at,
          label: entry.title || section.label,
          keys: negated(text) ? new Set() : evidenceKeys(text, false, terms),
        })
      })
    }
  }
  return lines
}
function practice() {
  const data = createResume(false)
  data.name = t('Practice with a fictional resume', 'Latihan dengan CV fiktif')
  const work = data.sections.find((s) => s.kind === 'work')!.entries[0]
  work.title = t('Shop assistant', 'Staf toko')
  work.lines = [
    t(
      'I was responsible for checking 24 orders every morning and recording changes in a spreadsheet.',
      'Saya bertugas memeriksa 24 pesanan setiap pagi dan mencatat perubahan di lembar kerja.',
    ),
    t(
      'I helped customers find products and also restocked 12 shelves before closing.',
      'Saya membantu pelanggan mencari produk dan mengisi 12 rak sebelum toko tutup.',
    ),
  ]
  return makeDraft(data, true)
}

// A comparison is ephemeral. Even approved edits are held separately from the
// source until the final, revision-checked creation of an independent copy.
export function startTailor(drafts: Draft[], open: (doc: Draft) => void, origin: HTMLElement) {
  if (document.getElementById('tailor-copy')) return
  const choices = drafts.filter((d) => !d.trashed && !d.kind && !d.sample && !d.needsReview)
  const example = practice()
  choices.push(example)
  const dialog = document.createElement('dialog')
  dialog.id = 'tailor-copy'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'tailor-title')
  dialog.innerHTML = `<header><h2 id="tailor-title">${icon('spark')}${t('Tailor for a job', 'Sesuaikan CV')}</h2>
    <button type="button" class="ui-icon" aria-label="${t('Close', 'Tutup')}" data-exit>${icon('x')}</button></header>
    <ol class="copy-steps">${[t('Job', 'Lowongan'), t('Match', 'Cocokkan'), t('Review', 'Tinjau')].map((s, i) => `<li><span>${i + 1}</span>${s}</li>`).join('')}</ol>
    <section data-stage>
      <label class="copy-label">${t('Start from', 'CV asal')}<select data-source class="ui-input"></select></label>
      <div data-example hidden>
        <p>${t('Try the steps with sample bullets. Nothing will be saved. To make your own copy, start with a personal resume.', 'Coba langkahnya dengan contoh poin. Tidak ada yang disimpan. Gunakan CV pribadi untuk membuat salinan.')}</p>
        <div class="copy-actions">
          <button type="button" class="ui-button" data-sample>${t('Fill sample job', 'Isi contoh lowongan')}</button>
          <button type="button" class="ui-button" data-new="import-file">${t('Import PDF or Word', 'Impor PDF atau Word')}</button>
          <button type="button" class="ui-button" data-new="new">${t('New resume', 'CV baru')}</button>
        </div>
      </div>
      <label class="copy-label">${t('Job description', 'Deskripsi pekerjaan')}<textarea id="tailor-post" class="ui-input" rows="5" autocomplete="off" spellcheck="false" placeholder="${t('Paste the responsibilities and requirements here…', 'Tempel tugas dan persyaratan di sini…')}"></textarea></label>
      <div data-job-scope></div>
      <div data-job-import></div>
      <p role="alert" data-input-error></p>
      <div class="copy-actions">
        <button type="button" class="ui-button ui-primary" data-compare>${t('Compare on this device', 'Bandingkan di perangkat ini')}${icon('next')}</button>
      </div>
      <div data-job-ai></div><div data-job-local></div>
      <p class="copy-foot">${icon('lock')}${t('Your original stays unchanged. The posting clears on close. AI is optional and only uses the text you approve.', 'CV asli tetap utuh. Lowongan dihapus saat ditutup. AI bersifat opsional dan hanya menggunakan teks yang Anda setujui.')}</p>
    </section>
    <section data-stage hidden>
      <h3 tabindex="-1" data-summary></h3><p data-how></p>
      <div class="copy-actions copy-nav">
        <button type="button" class="ui-button" data-back-job>${icon('back')}${t('Job', 'Lowongan')}</button>
        <button type="button" class="ui-button ui-primary" data-review>${t('Review copy', 'Tinjau salinan')} <span data-count></span>${icon('next')}</button>
      </div>
      <div data-results></div>
      <button type="button" class="ui-button ui-primary" data-next>${t('Review copy', 'Tinjau salinan')}${icon('next')}</button>
    </section>
    <section data-stage hidden>
      <h3 tabindex="-1" data-title></h3>
      <p data-description></p>
      <div data-comparison></div>
      <label class="copy-label" data-name>${t('New copy name', 'Nama salinan baru')}<input class="ui-input" maxlength="80" autocomplete="off"></label>
      <p role="alert" data-error></p>
      <div class="copy-actions">
        <button type="button" class="ui-button" data-back>${icon('back')}${t('Matches', 'Kecocokan')}</button>
        <button type="button" class="ui-button ui-primary" data-create>${t('Create copy', 'Buat salinan')}</button>
        <button type="button" class="ui-button" data-pdf>${icon('download')}${t('Create copy & download PDF', 'Buat salinan dan unduh PDF')}</button>
        <button type="button" class="ui-button ui-primary" data-finish>${t('Finish practice', 'Selesai latihan')}</button>
      </div>
    </section>
    <aside data-discard hidden><p></p><div class="copy-actions">
      <button type="button" class="ui-button ui-primary" data-stay>${t('Keep reviewing', 'Lanjutkan peninjauan')}</button>
      <button type="button" class="ui-button" data-leave>${t('Discard edits', 'Buang perubahan')}</button>
    </div></aside>`
  const get = <T extends HTMLElement = HTMLElement>(q: string) => $<T>(q, dialog)
  const select = get<HTMLSelectElement>('[data-source]')
  const post = get<HTMLTextAreaElement>('#tailor-post')
  const title = get<HTMLInputElement>('[data-name] input')
  const stages = all('[data-stage]', dialog)
  const error = get('[data-input-error]')
  const results = get('[data-results]')
  const discard = get('[data-discard]')
  const lifetime = new AbortController()
  let lines: Line[] = []
  let step = 0
  let saving = false
  let analysis = false
  let source = choices[0]
  let restart: (() => void) | undefined
  for (const item of choices) select.add(new Option(item.data.name))
  function updateSource() {
    source = choices[select.selectedIndex]
    get('[data-example]').hidden = source !== example
    title.value = ''
    title.placeholder = source.data.name.slice(0, 69) + t(' – Copy', ' – Salinan')
    lines = bullets(source)
  }
  function stage(n: number) {
    step = n
    stages.forEach((el, i) => (el.hidden = n !== i))
    all('li', get('.copy-steps')).forEach((el, i) =>
      el.setAttribute('aria-current', i === n ? 'step' : 'false'),
    )
    dialog.scrollTop = 0
    ;(n === 0 ? post : $('h3', stages[n])).focus({ preventScroll: true })
  }
  const tools = tailor(dialog, post, {
    lines: () => [],
    terms,
    reset: () => {
      error.textContent = ''
    },
    review: (rows, ai) => {
      if (!dialog.open || step !== 0) return
      if (!rows.length) {
        error.textContent = t(
          'Try shorter sentences with a specific responsibility or skill.',
          'Coba kalimat pendek berisi tugas atau keterampilan tertentu.',
        )
        return
      }
      analysis = ai
      get('[data-summary]').textContent = ai
        ? t('Check the AI suggestions', 'Periksa saran AI')
        : t('Check the matches', 'Periksa kecocokan')
      get('[data-how]').textContent = lines.length
        ? t(
            'Check the job wording against your own examples. Edit a bullet yourself, or request one rewrite at a time.',
            'Bandingkan persyaratan dengan contoh Anda. Edit sendiri atau minta AI menulis ulang satu poin setiap kali.',
          )
        : t(
            'No visible bullets to edit yet. You can create a copy and add examples in the editor.',
            'Belum ada poin yang terlihat. Buat salinan dan tambahkan contoh di editor.',
          )
      renders.length = 0
      results.replaceChildren()
      for (const row of rows) results.append(card(row))
      refreshLines()
      stage(1)
    },
  })
  function compare() {
    const text = tools.inScope()
    if (!text || text.length > 30000 || /^https?:\/\/\S+$/i.test(text)) {
      error.textContent =
        !text && tools.chooseRole()
          ? t('Choose one role.', 'Pilih satu posisi.')
          : t(
              'Paste up to 30,000 characters of job text or use Import Greenhouse link.',
              'Tempel hingga 30.000 karakter teks atau pilih Impor tautan Greenhouse.',
            )
      ;(tools.chooseRole() ?? post).focus()
      return
    }
    tools.compare()
  }
  function close() {
    if (lifetime.signal.aborted) return
    lifetime.abort()
    tools.clear()
    dialog.onclose = null
    dialog.close()
    dialog.remove()
    lines = []
    renders.length = 0
    results.replaceChildren()
    if (origin.isConnected) origin.focus()
    else $('.review-btn')?.focus()
  }
  const changed = () => lines.filter((l) => l.change)
  function confirmDiscard(next: () => void) {
    if (saving) return
    if (!changed().length) return next()
    restart = next
    stages[step].hidden = true
    discard.hidden = false
    $('p', discard).textContent = t(
      'Discard the edits you reviewed? No copy has been created yet.',
      'Buang perubahan yang sudah ditinjau? Salinan belum dibuat.',
    )
    get('[data-stay]').focus()
  }
  function stay() {
    discard.hidden = true
    restart = undefined
    stage(step)
  }
  get('[data-stay]').onclick = stay
  get('[data-leave]').onclick = () => {
    const next = restart
    stay()
    next?.()
  }
  function reset() {
    analysis = false
    renders.length = 0
    results.replaceChildren()
    get('[data-comparison]').replaceChildren()
    updateSource()
    // Keep the exact job scope and any manual redactions when going back.
    stage(0)
  }
  const renders: (() => void)[] = []
  function refreshLines() {
    for (const render of renders) render()
    get('[data-count]').textContent = '(' + changed().length + ')'
  }
  function card(row: Requirement) {
    const card = document.createElement('article')
    const levels = {
      required: t('Required', 'Wajib'),
      preferred: t('Preferred', 'Diutamakan'),
      unclear: t('Check wording', 'Periksa makna'),
      alternative: t('Alternative', 'Alternatif'),
      instruction: t('How to apply', 'Cara melamar'),
    }
    card.innerHTML = '<small></small><h4></h4>'
    $('small', card).textContent = levels[row.level]
    $('h4', card).textContent = row.quote
    if (row.level === 'instruction' || negated(row.quote) || !lines.length) return card
    const keys = [...evidenceKeys(row.quote + ' ' + (row.phrase ?? ''), true, terms)]
    const ranked = lines
      .map((line, i) => ({
        i,
        score: keys.reduce((sum, key) => sum + (line.keys.has(key) ? (key.startsWith('#') ? 3 : 1) : 0), 0),
      }))
      .sort((a, b) => b.score - a.score)
    const match = ranked[0].score > 0
    card.insertAdjacentHTML(
      'beforeend',
      `
      <label class="copy-label">${match ? t('Possible evidence', 'Bukti yang mungkin sesuai') : t('No clear match. Choose an example if relevant.', 'Tidak ada kecocokan jelas. Pilih contoh jika sesuai.')}<select class="ui-input"></select></label>
      <div data-candidate><blockquote></blockquote>
        <div class="copy-actions">
          <button type="button" class="ui-button" data-edit>${icon('pencil')}${t('Edit myself', 'Edit sendiri')}</button>
          <button type="button" class="ui-button" data-rewrite>${icon('spark')}${t('Rewrite with AI', 'Tulis ulang dengan AI')}</button>
          <button type="button" class="ui-button ui-quiet" data-revert>${t('Undo edit', 'Urungkan perubahan')}</button>
        </div>
      </div>`,
    )
    const choice = $<HTMLSelectElement>('select', card)
    choice.add(new Option(t('Skip this requirement', 'Lewati persyaratan ini'), ''))
    for (const { i } of ranked) {
      const line = lines[i]
      choice.add(
        new Option(
          i + 1 + ' · ' + line.label.slice(0, 44) + ' · ' + line.entry.lines[line.at].slice(0, 60),
          String(i),
        ),
      )
    }
    if (match) choice.selectedIndex = 1
    const current = () => (choice.value === '' ? undefined : lines[Number(choice.value)])
    const undo = $('[data-revert]', card)
    function render() {
      const line = current()
      $('[data-candidate]', card).hidden = !line
      undo.hidden = !line?.change
      const quote = $('blockquote', card)
      quote.textContent = line?.change?.text ?? (line ? line.entry.lines[line.at] : '')
      quote.classList.toggle('edited', !!line?.change)
    }
    function edit(manual: boolean) {
      const line = current()
      if (!line) return
      const previous = line.change
      reviewBullet(
        previous?.text ?? line.entry.lines[line.at],
        previous?.runs ?? line.entry.format?.[line.at] ?? [],
        row.quote,
        () => dialog.open && card.isConnected && step === 1 && current() === line && previous === line.change,
        (text, runs) => {
          line.change = text === line.entry.lines[line.at] ? undefined : { text, runs }
          refreshLines()
          choice.focus()
        },
        false,
        manual,
      )
    }
    choice.onchange = render
    $('[data-edit]', card).onclick = () => edit(true)
    const rewrite = $('[data-rewrite]', card)
    rewrite.hidden = !aiAvailable
    rewrite.onclick = () => edit(false)
    undo.onclick = () => {
      const line = current()
      if (line) line.change = undefined
      refreshLines()
      choice.focus()
    }
    renders.push(render)
    return card
  }
  function review() {
    const pending = changed()
    const demo = source === example
    get('[data-title]').textContent = demo
      ? t('Practice review', 'Tinjau latihan')
      : t('Check your new copy', 'Periksa salinan baru')
    get('[data-description]').textContent = demo
      ? t(
          'Fictional example only. Finish to clear these edits.',
          'Hanya contoh fiktif. Selesaikan untuk menghapus perubahan.',
        )
      : t(
          'Your original stays unchanged. The copy keeps your design and other sections, including hidden content. Your letter and the job posting stay out of the copy.',
          'CV asli tetap utuh. Salinan menyertakan desain dan bagian lain, termasuk konten tersembunyi. Surat dan lowongan tidak disalin.',
        )
    const list = get('[data-comparison]')
    list.replaceChildren()
    if (!pending.length)
      list.textContent = t(
        'No bullet changes yet. You can still edit your copy after creating it.',
        'Belum ada perubahan poin. Salinan bisa diedit setelah dibuat.',
      )
    for (const line of pending) {
      const article = document.createElement('article')
      article.innerHTML = `<small>${t('Before', 'Sebelum')}</small><p></p><small>${t('After', 'Sesudah')}</small><blockquote class="edited"></blockquote>
        <button type="button" class="ui-button ui-quiet">${t('Keep original', 'Pertahankan teks asli')}</button>`
      $('p', article).textContent = line.entry.lines[line.at]
      $('blockquote', article).textContent = line.change!.text
      $('button', article).onclick = () => {
        line.change = undefined
        refreshLines()
        review()
      }
      list.append(article)
    }
    for (const el of all('[data-create],[data-pdf],[data-name]', dialog)) el.hidden = demo
    get('[data-finish]').hidden = !demo
    get('[data-error]').textContent = ''
    stage(2)
  }
  async function create(pdf: boolean) {
    if (saving || step !== 2 || source === example || !dialog.open) return
    saving = true
    dialog.setAttribute('aria-busy', 'true')
    stages[2].inert = true
    get('[data-error]').textContent = t('Saving copy…', 'Menyimpan salinan…')
    try {
      const draft = structuredClone(source)
      delete draft.data.letter
      const updates = new Map<string, Line[]>()
      for (const line of changed()) {
        const edits = updates.get(line.entry.id) ?? []
        edits.push(line)
        updates.set(line.entry.id, edits)
      }
      for (const section of draft.data.sections)
        for (const entry of section.entries) {
          for (const { at, change } of updates.get(entry.id) ?? []) {
            entry.lines[at] = change!.text
            put({ owner: entry, key: String(at), value: change!.text }, change!.runs)
          }
        }
      const saved = await copyDraft(draft, false, title.value.trim())
      if (!dialog.open) return
      close()
      open(saved)
      if (pdf) $('#download').click()
    } catch (e) {
      get('[data-error]').textContent =
        e instanceof ConflictError
          ? t(
              'The original changed in another tab. Close and reopen the latest resume before creating a copy.',
              'CV asli berubah di tab lain. Tutup dan buka kembali CV terbaru sebelum membuat salinan.',
            )
          : t(
              'Could not save the copy. Check browser storage and try again.',
              'Salinan tidak dapat disimpan. Periksa penyimpanan peramban dan coba lagi.',
            )
    } finally {
      saving = false
      stages[2].inert = false
      dialog.removeAttribute('aria-busy')
    }
  }
  get('[data-compare]').onclick = compare
  get('[data-review]').onclick = get('[data-next]').onclick = review
  get('[data-back]').onclick = () => stage(1)
  get('[data-back-job]').onclick = () => confirmDiscard(reset)
  get('[data-create]').onclick = () => void create(false)
  get('[data-pdf]').onclick = () => void create(true)
  get('[data-finish]').onclick = close
  get('[data-exit]').onclick = () => confirmDiscard(close)
  get('[data-sample]').onclick = () => {
    post.value = t(
      'Order processing required.\nCustomer service preferred.\nSubmit a PDF.',
      'Pengolahan pesanan wajib.\nLayanan pelanggan diutamakan.\nKirim PDF.',
    )
    post.dispatchEvent(new Event('input'))
    post.focus()
  }
  for (const btn of all('[data-new]', dialog)) {
    btn.dataset.action = btn.dataset.new
    btn.onclick = close
  }
  post.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      compare()
    }
  }
  select.onchange = updateSource
  dialog.oncancel = (e) => {
    e.preventDefault()
    if (!discard.hidden) stay()
    else confirmDiscard(close)
  }
  dialog.onclose = close
  window.addEventListener('pagehide', close, { signal: lifetime.signal })
  onStatus((_, reason) => {
    if (reason && analysis) {
      results.replaceChildren()
      analysis = false
      renders.length = 0
      discard.hidden = true
      restart = undefined
      stage(0)
      if (changed().length) {
        tools.compare()
        review()
      }
    }
  }, lifetime.signal)
  document.body.append(dialog)
  updateSource()
  tools.attach()
  dialog.showModal()
  stage(0)
}
