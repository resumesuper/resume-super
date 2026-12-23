import { aiAvailable, onStatus } from './ai-session'
import { holdJob, takeJob, type FollowSetup } from './tailor-return'
import { mountContext, type ContextMatch } from './ai-context'
import { t as translate } from './locale'
import { reviewPrompt, tailor } from './ai-tailor'
import { negated } from './job-evidence'
import { example as describeBullet, rank } from './job-ranking'
import { localRequirements, type Requirement } from './job-requirements'
import { renderPaper } from './paper-preview'
import { standardDesign } from './templates'
import { LIMITS } from './backup'
import { reviewBullet } from './ai-rewrite'
import { createResume, isText, kinds, type Entry, type Mark } from './model'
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
  section: string
  qualification?: string
  list?: 'skills' | 'language'
  keys: ReturnType<typeof describeBullet>
  change?: Change
  added?: boolean
}
const originalText = (line: Line) => line.qualification ?? line.entry.lines[line.at] ?? ''
function bullets(draft: Draft) {
  const lines: Line[] = []
  for (const section of draft.data.sections) {
    if (section.hidden || section.kind === 'custom' || section.kind === 'summary') continue
    for (const entry of section.entries) {
      if (entry.hidden) continue
      if ((section.kind === 'school' || section.kind === 'certificate') && entry.title.trim()) {
        // A named qualification may support a requirement, but it is not a
        // bullet to rewrite. Never infer expertise from a job title.
        lines.push({
          entry,
          at: -1,
          label: section.label,
          section: translate(kinds[section.kind]),
          qualification: entry.title,
          keys: describeBullet(''),
        })
      }
      entry.lines.forEach((text, at) => {
        if (!text.trim()) return
        lines.push({
          entry,
          at,
          label: isText(section.kind) ? section.label : entry.title || section.label,
          list: section.kind === 'skills' || section.kind === 'language' ? section.kind : undefined,
          section: translate(kinds[section.kind]),
          keys: describeBullet(text),
        })
      })
    }
  }
  return lines
}
// A native select truncates long examples, especially on a phone. Only build
// the full list for an open comparison and use the same selection as the menu.
function examplePicker(choice: HTMLSelectElement, lines: Line[], ranked: ReturnType<typeof rank>) {
  const panel = document.createElement('details')
  panel.className = 'copy-examples'
  panel.innerHTML = `<summary>${t('Compare full examples', 'Bandingkan contoh lengkap')} (${lines.length})</summary>
    <div>
      <label class="copy-label" hidden>${t('Find in your resume', 'Cari di CV Anda')}<input type="search" class="ui-input" autocomplete="off" spellcheck="false"></label>
      <div data-options></div>
      <p role="status"></p>
      <button type="button" class="ui-button ui-quiet" data-skip>${t('Skip this requirement', 'Lewati persyaratan ini')}</button>
    </div>`
  const search = $<HTMLInputElement>('input', panel)
  const list = $('[data-options]', panel)
  const status = $('[role=status]', panel)
  $('label', panel).hidden = lines.length < 6
  function choose(value: string) {
    panel.open = false
    if (choice.value !== value) {
      choice.value = value
      choice.dispatchEvent(new Event('change'))
    }
    choice.focus({ preventScroll: true })
    choice.scrollIntoView({ block: 'center' })
  }
  $('[data-skip]', panel).onclick = () => choose('')
  function draw() {
    list.replaceChildren()
    status.textContent = ''
    if (!panel.open) {
      search.value = ''
      return
    }
    const query = search.value.trim().toLowerCase()
    for (const { i } of ranked) {
      const line = lines[i]
      const text = line.change?.text ?? originalText(line)
      if (query && !(line.label + ' ' + text).toLowerCase().includes(query)) continue
      const button = document.createElement('button')
      button.type = 'button'
      const label = document.createElement('small')
      const selected = choice.value === String(i)
      const parts = [i + 1, line.label]
      if (line.change) parts.push(t('Edited for this copy', 'Diedit untuk salinan ini'))
      if (selected) {
        parts.push(t('Selected', 'Dipilih'))
        button.setAttribute('aria-current', 'true')
      }
      label.textContent = parts.join(' · ')
      button.append(label, text)
      button.onclick = () => choose(String(i))
      list.append(button)
    }
    if (!list.childElementCount)
      status.textContent = t('No examples found. Try another word.', 'Tidak ada contoh. Coba kata lain.')
  }
  panel.ontoggle = draw
  search.oninput = draw
  choice.closest('label')!.after(panel)
  return () => {
    if (panel.open) draw()
  }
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
export function startTailor(
  drafts: Draft[],
  open: (doc: Draft) => void,
  origin: HTMLElement,
  exportCopy: (standard: boolean) => void,
  followSetup: (follow?: FollowSetup) => void,
) {
  if (document.getElementById('tailor-copy')) return
  const carried = takeJob()
  let samplePost = ''
  const choices = drafts.filter((d) => !d.trashed && !d.kind && !d.sample && !d.needsReview)
  const example = practice()
  const personal = choices.length > 0
  choices.push(example)
  const dialog = document.createElement('dialog')
  dialog.id = 'tailor-copy'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'tailor-title')
  dialog.innerHTML = `<header><div><h2 id="tailor-title">${icon('spark')}${t('Tailor my resume', 'Sesuaikan CV saya')}</h2>
    <small data-original hidden translate="no"></small></div>
    <button type="button" class="ui-icon" aria-label="${t('Close', 'Tutup')}" data-exit>${icon('x')}</button></header>
    <ol class="copy-steps">
      <li><div data-job-label><span>1</span>${t('Job', 'Lowongan')}</div>
        <button type="button" class="ui-button ui-quiet" data-back-job hidden>${icon('back')}${t('Job', 'Lowongan')}</button></li>
      <li><span>2</span>${t('Match', 'Cocokkan')}</li>
      <li><span>3</span>${t('Review', 'Tinjau')}</li>
    </ol>
    <section data-stage>
      <label class="copy-label">${t('Resume to tailor', 'CV yang akan disesuaikan')}<select data-source class="ui-input"></select></label>
      <div data-example hidden>
        <h3>${t('Start with your resume', 'Mulai dengan CV Anda')}</h3>
        <p>${t('Import or create a resume to tailor and download. We’ll keep the job in this tab during setup.', 'Impor atau buat CV untuk disesuaikan dan diunduh. Lowongan tetap di tab ini selama persiapan.')}</p>
        <div class="copy-actions">
          <button type="button" class="ui-button ui-primary" data-new="import-file">${icon('upload')}${t('Import PDF or Word', 'Impor PDF atau Word')}</button>
          <button type="button" class="ui-button" data-new="new">${icon('plus')}${t('New resume', 'CV baru')}</button>
        </div>
      </div>
      <div data-no-examples hidden><p>${t('No examples to match yet. Add experience or skills in the editor, or compare privately and write an example.', 'Belum ada contoh untuk dicocokkan. Tambahkan pengalaman atau keahlian di editor, atau bandingkan secara pribadi lalu tulis contoh.')}</p><button type="button" class="ui-button" data-fill>${t('Edit resume and keep job', 'Edit CV dan simpan lowongan di tab ini')}</button></div>
      <label class="copy-label">${t('Job description or link', 'Deskripsi atau tautan lowongan')}<textarea id="tailor-post" class="ui-input" rows="4" autocomplete="off" spellcheck="false" placeholder="${t('Paste job text or a Greenhouse, Lever or SmartRecruiters link…', 'Tempel teks lowongan atau tautan Greenhouse, Lever, atau SmartRecruiters…')}"></textarea></label>
      <div data-job-scope></div>
      <div data-job-import></div>
      <p role="alert" data-input-error></p>
      <div data-practice-note>
        <strong>${t('Practice with a fictional resume', 'Latihan dengan CV fiktif')}</strong>
        <p>${t('No credits, saved changes or downloads.', 'Tanpa kredit, penyimpanan, atau unduhan.')}</p>
      </div>
      <div class="copy-actions" data-ways>
        <button type="button" class="ui-button ui-primary" data-compare><span></span>${icon('next')}</button>
        <button type="button" class="ui-button" data-context-start hidden>${icon('spark')}${t('Match with AI · 1 credit', 'Cocokkan dengan AI · 1 kredit')}</button>
        <button type="button" class="ui-button ui-quiet" data-sample>${t('Fill sample job', 'Isi contoh lowongan')}</button>
      </div>
      <details data-analysis-help><summary>${t('Need help finding the requirements?', 'Perlu bantuan menemukan persyaratan?')}</summary>
        <p>${t('Extract key lines from the posting without sharing your resume. A valid analysis uses one credit.', 'Temukan persyaratan tanpa mengirim CV Anda. Hasil analisis yang valid memakai satu kredit.')}</p>
        <div data-job-ai></div>
      </details>
      <div data-job-local></div>
      <p class="copy-foot">${icon('lock')}${t('Your original stays unchanged. Closing clears the job. Only text you approve goes to AI.', 'CV asli tetap utuh. Lowongan dihapus saat ditutup. AI bersifat opsional dan hanya menggunakan teks yang Anda setujui.')}</p>
    </section>
    <section data-stage class="copy-match" hidden>
      <div class="copy-body">
        <h3 tabindex="-1" data-summary></h3><p data-how></p>
        <div data-context-ai></div>
        <div data-results></div>
      </div>
      <div class="copy-actions copy-forward">
        <button type="button" class="ui-button" data-review data-next><span data-review-label></span>${icon('next')}</button>
      </div>
    </section>
    <section data-stage hidden>
      <h3 tabindex="-1" data-title></h3>
      <p data-description></p>
      <div data-comparison></div>
      <aside data-directions hidden><strong>${t('Before you apply', 'Sebelum melamar')}</strong><ul></ul></aside>
      <label class="copy-label" data-name>${t('New copy name', 'Nama salinan baru')}<input class="ui-input" maxlength="80" autocomplete="off"></label>
      <fieldset data-styles>
        <legend>${t('PDF layout', 'Tata letak PDF')} · <span data-paper></span></legend>
        <div>
        <label><span data-thumb></span><span><input type="radio" name="copy-layout" checked>${t('My design', 'Desain saya')}</span><small>${t('Keep visible images and styling.', 'Sertakan gambar yang terlihat dan gaya CV.')}</small></label>
        <label><span data-thumb></span><span><input type="radio" name="copy-layout" data-standard>${t('Standard PDF', 'PDF standar')}</span><small>${t('One column, no images. Keep text and links.', 'Satu kolom tanpa gambar. Teks dan tautan tetap ada.')}</small></label>
        </div>
      </fieldset>
      <p data-empty hidden>${t('Add details in the editor before downloading a PDF.', 'Tambahkan detail di editor sebelum mengunduh PDF.')}</p>
      <p role="alert" data-error></p>
      <div class="copy-actions">
        <button type="button" class="ui-button" data-back>${icon('back')}${t('Matches', 'Kecocokan')}</button>
        <button type="button" class="ui-button" data-create>${t('Create copy', 'Buat salinan')}</button>
        <button type="button" class="ui-button ui-primary" data-pdf>${icon('download')}${t('Create copy & download PDF', 'Buat salinan dan unduh PDF')}</button>
        <button type="button" class="ui-button ui-primary" data-finish>${t('Finish practice', 'Selesai latihan')}</button>
      </div>
    </section>
    <aside data-discard hidden role="alertdialog" aria-modal="true" aria-labelledby="discard-copy"><p id="discard-copy"></p><div class="copy-actions">
      <button type="button" class="ui-button ui-primary" data-stay>${t('Keep reviewing', 'Lanjutkan peninjauan')}</button>
      <button type="button" class="ui-button ui-danger" data-leave>${t('Discard edits', 'Buang perubahan')}</button>
    </div></aside>`
  const get = <T extends HTMLElement = HTMLElement>(q: string) => $<T>(q, dialog)
  const select = get<HTMLSelectElement>('[data-source]')
  select.parentElement!.hidden = !personal
  const post = get<HTMLTextAreaElement>('#tailor-post')
  const title = get<HTMLInputElement>('[data-name] input')
  const stages = all('[data-stage]', dialog)
  const error = get('[data-input-error]')
  const results = get('[data-results]')
  const contextHost = get('[data-context-ai]')
  const contextStart = get('[data-context-start]')
  post.addEventListener('input', () => {
    get('[data-sample]').hidden = source !== example || !!post.value.trim()
  })
  let disposeContext: (() => void) | undefined
  function clearContext() {
    disposeContext?.()
    disposeContext = undefined
    contextHost.replaceChildren()
    contextHost.hidden = true
  }
  const discard = get('[data-discard]')
  const lifetime = new AbortController()
  let lines: Line[] = []
  const additions: Line[] = []
  let destinations: { entry: Entry; label: string }[] = []
  let step = 0
  let saving = false
  let analysis = false
  let instructions: string[] = []
  let source = choices[0]
  let restart: (() => void) | undefined
  for (const item of choices) select.add(new Option(item.data.name))
  function updateSource() {
    source = choices[select.selectedIndex]
    get('[data-example]').hidden = source !== example
    title.value = ''
    get<HTMLInputElement>('[name=copy-layout]').checked = true
    title.placeholder = source.data.name.slice(0, 69) + t(' – Copy', ' – Salinan')
    lines = bullets(source)
    contextStart.hidden = !aiAvailable || !lines.length || source === example
    get('[data-practice-note]').hidden = source !== example
    get('[data-ways]').classList.toggle('is-practice', source === example)
    get('[data-compare] span').textContent =
      source === example
        ? t('Practice on this device', 'Latihan di perangkat ini')
        : t('Compare on this device', 'Bandingkan di perangkat ini')
    get('[data-no-examples]').hidden = source === example || !!lines.length
    if (!$('#dashboard').hidden) {
      const button = get('[data-fill]')
      button.dataset.action = 'open-doc'
      button.dataset.doc = source.id
    }
    get('[data-sample]').hidden = source !== example || !!post.value.trim()
    additions.length = 0
    destinations = source.data.sections.flatMap((section) =>
      section.hidden || isText(section.kind)
        ? []
        : section.entries
            .filter((entry) => !entry.hidden && entry.lines.length < LIMITS.lines)
            .map((entry, i) => ({
              entry,
              label: section.label + ' · ' + (entry.title || entry.subtitle || i + 1),
            })),
    )
  }
  function stage(n: number) {
    step = n
    const original = get('[data-original]')
    original.hidden = n === 0 || source === example
    original.textContent = original.hidden ? '' : t('From ', 'Dari ') + source.data.name
    stages.forEach((el, i) => (el.hidden = n !== i))
    get('[data-job-label]').hidden = n === 1
    get('[data-back-job]').hidden = n !== 1
    all('li', get('.copy-steps')).forEach((el, i) =>
      el.setAttribute('aria-current', i === n ? 'step' : 'false'),
    )
    dialog.scrollTop = 0
    ;(n === 0 ? (!personal && !post.value ? get('[data-new]') : post) : $('h3', stages[n])).focus({
      preventScroll: true,
    })
  }
  const tools = tailor(dialog, post, {
    allowAI: () => source !== example,
    lines: () => [],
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
      // Keep submission instructions on this device even if a short AI
      // excerpt omitted them. Never copy a posting into the document.
      const scoped = tools.inScope()
      instructions = [
        ...new Set(
          [...rows, ...(scoped.length <= 30000 ? localRequirements(scoped, Infinity) : [])]
            .filter((row) => row.level === 'instruction')
            .map((row) => row.quote),
        ),
      ].slice(0, 5)
      get('[data-summary]').textContent = ai
        ? t('Job analysis · 1 credit used', 'Analisis lowongan · 1 kredit terpakai')
        : t('Check the matches', 'Periksa kecocokan')
      get('[data-how]').textContent = lines.length
        ? t('Only edits you approve go into the copy.', 'Hanya perubahan yang Anda setujui masuk ke salinan.')
        : destinations.length
          ? t(
              'Choose where to add an example from your own experience.',
              'Pilih tempat untuk menambahkan contoh pengalaman Anda.',
            )
          : t(
              'No visible bullets to edit yet. You can create a copy and add examples in the editor.',
              'Belum ada poin yang terlihat. Buat salinan dan tambahkan contoh di editor.',
            )
      showRows(rows)
      offerContext(rows)
      stage(1)
    },
  })
  function showRows(
    rows: Requirement[],
    reviewed?: Map<Requirement, ContextMatch>,
    excerpts?: Map<number, string>,
  ) {
    renders.length = 0
    // Signing out clears the AI recommendations and rebuilds the local
    // comparison. Keep approved new bullets for the copy review.
    additions.splice(0, additions.length, ...additions.filter((item) => item.change))
    results.replaceChildren()
    const compact = rows.filter((r) => r.level !== 'instruction').length >= 4
    const articles = rows.map((row) => card(row, reviewed?.get(row), excerpts))
    // Lead with an actual suggestion even if the posting starts with an
    // instruction or a gap. Keep the other requirements in the same order.
    const first =
      articles.find((item) => item.querySelector('[data-context-verdict="match"]')) ??
      articles.find((item) => item.querySelector('select')?.value) ??
      articles.find((item) => item.querySelector('select'))
    if (first) articles.unshift(...articles.splice(articles.indexOf(first), 1))
    for (const article of articles) {
      const candidate = article.querySelector('[data-candidate]')
      if (compact && candidate) {
        const group = document.createElement('details')
        const summary = document.createElement('summary')
        group.className = 'copy-requirement'
        while (article.firstChild && article.firstChild !== candidate) summary.append(article.firstChild)
        group.append(summary, ...Array.from(article.childNodes))
        group.open = article === first
        article.append(group)
      }
      results.append(article)
    }
    refreshLines()
  }
  function offerContext(rows: Requirement[]) {
    clearContext()
    if (!aiAvailable || source === example) return
    const { fullName, phone, address, email, website } = source.data.profile
    const originalHeading = get('[data-summary]').textContent
    const sourceId = source
    disposeContext = mountContext(contextHost, {
      rows,
      examples: lines.map((line) => ({ text: originalText(line), section: line.section })),
      personal: [fullName, phone, address, email, website],
      current: () => dialog.open && step === 1 && source === sourceId && !changed().length,
      expanded(show, blocked) {
        get('[data-summary]').textContent = blocked
          ? t('You can still compare without AI', 'Anda tetap bisa membandingkan tanpa AI')
          : show
            ? t('Choose what to share', 'Pilih teks yang akan dikirim')
            : originalHeading
        results.hidden = show
        get('.copy-forward').hidden = show
        get('[data-how]').hidden = show
      },
      done(reviewed, excerpts) {
        clearContext()
        analysis = true
        showRows(rows, reviewed, excerpts)
        const gaps = [...reviewed.values()].filter((match) => match.index === null).length
        const count = reviewed.size - gaps
        get('[data-summary]').textContent = t('AI match · 1 credit used', 'Pencocokan AI · 1 kredit terpakai')
        get('[data-how]').textContent = t(
          `Possible matches for ${count} of ${reviewed.size} selected requirements.`,
          `Kemungkinan cocok untuk ${count} dari ${reviewed.size} persyaratan pilihan.`,
        )
        stage(1)
      },
    })
    contextHost.hidden = !disposeContext
  }
  function compare() {
    if (source === example && !post.value.trim()) get('[data-sample]').click()
    if (tools.focusImport()) return
    const text = tools.inScope()
    if (!text || text.length > 30000 || /^https?:\/\/\S+$/i.test(text)) {
      error.textContent =
        !text && tools.chooseRole()
          ? t('Choose one role.', 'Pilih satu posisi.')
          : t(
              'Paste a job link or select up to 30,000 characters of job text.',
              'Tempel tautan lowongan atau pilih hingga 30.000 karakter teks.',
            )
      ;(tools.chooseRole() ?? post).focus()
      return
    }
    tools.compare()
  }
  function close() {
    if (lifetime.signal.aborted) return
    lifetime.abort()
    clearContext()
    tools.clear()
    dialog.onclose = null
    dialog.close()
    dialog.remove()
    lines = []
    renders.length = 0
    results.replaceChildren()
    if (origin.isConnected) origin.focus()
    else $('#dashboard:not([hidden]) [data-action=ai-tailor], .review-btn')?.focus()
  }
  const changed = () => [...lines, ...additions].filter((l) => l.change)
  const pending = () => changed().length > 0 || !!title.value.trim()
  let returnFocus: HTMLElement | null = null
  let returnScroll = 0
  function confirmDiscard(next: () => void) {
    if (saving || !discard.hidden) return
    if (!pending()) return next()
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    returnScroll = dialog.scrollTop
    restart = next
    stages[step].hidden = true
    discard.hidden = false
    $('p', discard).textContent = t(
      'Discard your changes? The new copy hasn’t been saved.',
      'Buang perubahan Anda? Salinan baru belum disimpan.',
    )
    get('[data-stay]').focus()
  }
  function stay() {
    discard.hidden = true
    restart = undefined
    stages[step].hidden = false
    dialog.scrollTop = returnScroll
    if (returnFocus && dialog.contains(returnFocus)) returnFocus.focus({ preventScroll: true })
    else stage(step)
    returnFocus = null
  }
  get('[data-stay]').onclick = stay
  get('[data-leave]').onclick = () => {
    const next = restart
    stay()
    next?.()
  }
  function reset() {
    clearContext()
    analysis = false
    instructions = []
    renders.length = 0
    results.replaceChildren()
    get('[data-comparison]').replaceChildren()
    get('[data-directions] ul').replaceChildren()
    for (const el of all('[data-thumb]', dialog)) el.replaceChildren()
    updateSource()
    // Keep the exact job scope and any manual redactions when going back.
    stage(0)
  }
  const renders: (() => void)[] = []
  function refreshLines() {
    for (const render of renders) render()
    const count = changed().length
    if (disposeContext) contextHost.hidden = count > 0
    get('[data-review]').classList.toggle('ui-primary', count > 0)
    get('[data-review-label]').textContent = count
      ? t(count === 1 ? 'Review 1 change' : `Review ${count} changes`, `Tinjau ${count} perubahan`)
      : source === example
        ? t('Review practice', 'Tinjau latihan')
        : t('Review unchanged copy', 'Tinjau salinan tanpa perubahan')
  }
  function card(row: Requirement, context?: ContextMatch, excerpts?: Map<number, string>) {
    const card = document.createElement('article')
    const levels = {
      required: t('Required', 'Wajib'),
      preferred: t('Preferred', 'Diutamakan'),
      unclear: t('Check wording', 'Periksa makna'),
      alternative: t('Alternative', 'Alternatif'),
      instruction: t('How to apply', 'Cara melamar'),
    }
    card.innerHTML = '<small></small><h4></h4>'
    card.dataset.level = row.level
    $('small', card).textContent = levels[row.level]
    $('h4', card).textContent = context?.requirement ?? row.quote
    if (row.level === 'instruction' || negated(row.quote) || !(lines.length || destinations.length))
      return card
    if (!context && (row.local || (row.phrase && row.translation))) {
      const note = document.createElement('small')
      note.textContent = row.local
        ? t('Found on this device', 'Ditemukan di perangkat ini')
        : t('AI wording', 'Istilah AI') + ' · ' + [row.phrase, row.translation].join(' / ')
      card.append(note)
    }
    const ranked = rank(
      row,
      lines.map((line) => line.keys),
    )
    // A zero from the model is a gap in the reviewed selection. Do not
    // replace that decision with the keyword match from private mode.
    const suggested = context ? context.index : ranked[0]?.score > 0 ? ranked[0].i : null
    const match = suggested !== null
    const verdict = document.createElement('small')
    if (excerpts) {
      verdict.dataset.contextVerdict = context ? (match ? 'match' : 'gap') : 'local'
      verdict.textContent = context
        ? match
          ? t(`AI suggestion · Example ${suggested + 1}`, `Saran AI · Contoh ${suggested + 1}`)
          : t('AI found no evidence in the selected lines.', 'AI tidak menemukan bukti dalam baris pilihan.')
        : t('Compared on this device', 'Dibandingkan di perangkat ini')
      card.append(verdict)
    }
    const initialVerdict = verdict.textContent
    card.insertAdjacentHTML(
      'beforeend',
      `
      <div data-candidate><small data-reason></small><blockquote tabindex="-1"></blockquote>
        <div class="copy-actions" data-decision hidden>
          <label data-check-match><input type="checkbox"> ${t('Yes, this example fits', 'Ya, contoh ini cocok')}</label>
          <button type="button" class="ui-button ui-quiet" data-decline>${t('Skip', 'Lewati')}</button>
        </div>
        <div class="copy-actions">
          <button type="button" class="ui-button" data-edit></button>
          <button type="button" class="ui-button" data-rewrite>${icon('spark')}${t('Rewrite with AI', 'Tulis ulang dengan AI')}</button>
          <button type="button" class="ui-button ui-quiet" data-revert>${t('Undo edit', 'Urungkan perubahan')}</button>
        </div>
      </div>
      <label class="copy-label"><span data-choice-label></span><select class="ui-input"></select></label>`,
    )
    const choice = $<HTMLSelectElement>('select', card)
    choice.add(new Option(t('Skip this requirement', 'Lewati persyaratan ini'), ''))
    const extras = new Map<string, Line>()
    for (const { entry, label } of destinations) {
      const value = 'add-' + extras.size
      const addition = { entry, label, section: label, added: true, at: -1, keys: describeBullet('') }
      extras.set(value, addition)
      additions.push(addition)
      choice.add(new Option(t('New bullet · ', 'Poin baru · ') + label.slice(0, 80), value))
    }
    for (const { i } of ranked) {
      const line = lines[i]
      choice.add(
        new Option(
          i + 1 + ' · ' + line.label.slice(0, 44) + ' · ' + originalText(line).slice(0, 60),
          String(i),
        ),
      )
    }
    if (match) choice.value = String(suggested)
    const refreshPicker =
      lines.length > 1 || (lines.length === 1 && !match) ? examplePicker(choice, lines, ranked) : undefined
    const current = () =>
      choice.value === '' ? undefined : (extras.get(choice.value) ?? lines[Number(choice.value)])
    const undo = $('[data-revert]', card)
    const editSelf = $<HTMLButtonElement>('[data-edit]', card)
    const rewrite = $('[data-rewrite]', card)
    const check = $('[data-decision]', card)
    const confirmed = $<HTMLInputElement>('input', check)
    const quote = $('blockquote', card)
    function render() {
      refreshPicker?.()
      const line = current()
      $('[data-choice-label]', card).textContent = line
        ? t('Choose another example', 'Pilih contoh lain')
        : match
          ? t('Choose an example', 'Pilih contoh')
          : t(
              'No clear match. Choose or add an example if relevant.',
              'Tidak ada kecocokan jelas. Pilih atau tambahkan contoh jika sesuai.',
            )
      if (context) {
        verdict.textContent =
          line && (context.index === null || lines[context.index] !== line)
            ? t('Your choice', 'Pilihan Anda')
            : !line && context.index !== null
              ? t('Skipped', 'Dilewati')
              : initialVerdict
      }
      $('[data-candidate]', card).hidden = !line
      if (!line) return
      const fresh = line.added && !line.change
      const fromAI = context?.index != null && lines[context.index] === line
      // A skills or languages list can support a requirement, but it is
      // not a work example for the bullet rewriter.
      rewrite.hidden = source === example || !aiAvailable || !!fresh || !!line.qualification || !!line.list
      editSelf.hidden = !!line.qualification
      const full =
        fresh &&
        line.entry.lines.filter((text) => text.trim()).length +
          additions.filter((item) => item.entry === line.entry && item.change).length >=
          LIMITS.lines
      const result = ranked.find((r) => lines[r.i] === line)
      const needsCheck = fromAI || (result?.uncertain && !line.change)
      check.hidden = !needsCheck || !!line.qualification || (!!line.change && confirmed.checked)
      const pending = !check.hidden && !confirmed.checked
      editSelf.disabled = !!full || pending
      rewrite.toggleAttribute('disabled', pending)
      editSelf.parentElement!.hidden = pending
      editSelf.classList.toggle('ui-primary', !line.change)
      editSelf.innerHTML =
        icon('pencil') + (fresh ? t('Write an example', 'Tulis contoh') : t('Edit myself', 'Edit sendiri'))
      undo.hidden = !line.change
      quote.textContent = line.change?.text ?? originalText(line)
      quote.hidden = !!fresh
      quote.classList.toggle('edited', !!line?.change)
      const reason = $('[data-reason]', card)
      reason.textContent = ''
      if (full)
        reason.textContent = t(
          'This entry is full. Choose another entry.',
          'Entri ini penuh. Pilih entri lain.',
        )
      else if (line.added) reason.textContent = t('New bullet · ', 'Poin baru · ') + line.label
      else if (line.change) reason.textContent = t('Edited for this copy', 'Diedit untuk salinan ini')
      else if (line.qualification)
        reason.textContent = t(
          'Check the qualification in your copy. Edit it in the editor.',
          'Periksa kualifikasi dalam salinan. Sunting di editor.',
        )
      else if (fromAI)
        reason.textContent = t(
          'Does this example show the work required?',
          'Apakah contoh ini menunjukkan tugas yang diminta?',
        )
      else if (result?.score) {
        const labels = [...new Set(result.reasons.map((pair) => t(...pair)))].slice(0, 2)
        const label = result.viaAI
          ? t('Possible match from AI wording', 'Kemungkinan cocok berdasarkan istilah AI')
          : result.uncertain
            ? t('Check this possible match', 'Periksa kemungkinan kecocokan ini')
            : t('Related to', 'Terkait')
        const summary = [label, ...labels].join(' · ')
        reason.textContent = result.uncertain ? summary + ' · ' + reviewPrompt(row, result) : summary
      }
      reason.hidden = !reason.textContent
    }
    function edit(manual: boolean) {
      const line = current()
      if (!line || line.qualification || (!check.hidden && !confirmed.checked)) return
      const previous = line.change
      reviewBullet(
        previous?.text ?? originalText(line),
        previous?.runs ?? line.entry.format?.[line.at] ?? [],
        context?.requirement ?? row.quote,
        () => dialog.open && card.isConnected && step === 1 && current() === line && previous === line.change,
        (text, runs) => {
          line.change = text === originalText(line) ? undefined : { text, runs }
          refreshLines()
          quote.focus({ preventScroll: true })
          quote.scrollIntoView({ block: 'nearest' })
        },
        source === example ? 'practice' : 'copy',
        {
          manual,
          reviewedExcerpt: !previous ? excerpts?.get(lines.indexOf(line)) : undefined,
          list: line.list,
        },
      )
    }
    confirmed.onchange = () => {
      render()
      if (confirmed.checked) editSelf.parentElement!.scrollIntoView({ block: 'nearest' })
    }
    $('[data-decline]', card).onclick = () => {
      choice.value = ''
      choice.dispatchEvent(new Event('change'))
      choice.focus()
    }
    choice.onchange = () => {
      confirmed.checked = false
      render()
    }
    editSelf.onclick = () => edit(true)
    rewrite.onclick = () => edit(false)
    undo.onclick = () => {
      const line = current()
      if (line) line.change = undefined
      refreshLines()
      if (quote.hidden) choice.focus()
      else quote.focus()
    }
    renders.push(render)
    return card
  }
  // Clone the draft and edit targets together so the copied entries retain
  // their identity, even if a legacy backup reused an entry ID.
  function editedCopy() {
    const { draft, edits } = structuredClone({ draft: source, edits: changed() })
    delete draft.data.letter
    for (const { entry, at, change, added } of edits) {
      let index = at
      if (added) {
        index = entry.lines.findIndex((text) => !text.trim())
        if (index < 0) index = entry.lines.length
      }
      entry.lines[index] = change!.text
      put({ owner: entry, key: String(index), value: change!.text }, change!.runs)
    }
    return draft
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
      list.textContent = demo
        ? t('No practice edits yet.', 'Belum ada perubahan dalam latihan.')
        : t(
            'No bullet changes yet. You can still edit your copy after creating it.',
            'Belum ada perubahan poin. Salinan bisa diedit setelah dibuat.',
          )
    for (const line of pending) {
      const article = document.createElement('article')
      article.innerHTML = `<small>${t('Before', 'Sebelum')}</small><p></p><small>${t('After', 'Sesudah')}</small><blockquote class="edited"></blockquote>
        <button type="button" class="ui-button ui-quiet">${t('Keep original', 'Pertahankan teks asli')}</button>`
      $('p', article).textContent = originalText(line)
      if (line.added) {
        $('small', article).textContent = t('New bullet · ', 'Poin baru · ') + line.label
        $('p', article).remove()
        $('button', article).textContent = t('Remove new bullet', 'Hapus poin baru')
      }
      $('blockquote', article).textContent = line.change!.text
      $('button', article).onclick = () => {
        line.change = undefined
        refreshLines()
        review()
      }
      list.append(article)
    }
    const directions = get('[data-directions]')
    directions.hidden = !instructions.length
    $('ul', directions).replaceChildren(
      ...instructions.map((text) => {
        const item = document.createElement('li')
        item.textContent = text
        return item
      }),
    )
    get('[data-create]').hidden = get('[data-name]').hidden = demo
    const data = editedCopy().data
    const [creative, standard] = all('[data-thumb]', dialog)
    const printable = !demo && renderPaper(creative, data, data.design.template)
    if (printable) {
      const design = standardDesign(data.design)
      renderPaper(standard, { ...data, design }, design.template)
      get('[data-paper]').textContent = design.paper === 'letter' ? 'US Letter' : 'A4'
    }
    get('[data-empty]').hidden = demo || printable
    get('[data-styles]').hidden = get('[data-pdf]').hidden = !printable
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
      const standard = get<HTMLInputElement>('[data-standard]').checked
      const saved = await copyDraft(
        editedCopy(),
        false,
        title.value
          .trim()
          .replace(/\.pdf$/i, '')
          .trim(),
      )
      if (!dialog.open) return
      close()
      open(saved)
      if (pdf) exportCopy(standard)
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
  get('[data-fill]').onclick = () => {
    holdJob(post.value, followSetup, source.id)
    close()
    if ($('#dashboard').hidden) $('.review-btn')?.focus()
  }
  get('[data-compare]').onclick = compare
  contextStart.onclick = () => {
    compare()
    if (step !== 1) return
    const trigger = contextHost.querySelector<HTMLButtonElement>('.ai-start')
    if (trigger) {
      trigger.click()
      trigger.focus()
    } else {
      get('[data-how]').textContent = t(
        'No task to send. Check the posting or continue privately.',
        'Tidak ada tugas untuk dikirim. Periksa lowongan atau lanjutkan secara pribadi.',
      )
    }
  }
  get('[data-review]').onclick = review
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
    samplePost = post.value
    post.dispatchEvent(new Event('input'))
    post.focus()
  }
  for (const btn of all('[data-new]', dialog)) {
    btn.dataset.action = btn.dataset.new
    btn.onclick = () => {
      if (post.value && post.value !== samplePost) holdJob(post.value, followSetup)
      close()
    }
  }
  post.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      compare()
    }
  }
  select.onchange = () => {
    updateSource()
    get<HTMLDetailsElement>('[data-analysis-help]').open = false
    tools.refreshAI()
  }
  function dismiss() {
    if (!discard.hidden) stay()
    else confirmDiscard(close)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    dismiss()
  }
  dialog.onkeydown = (e) => {
    if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented || (discard.hidden && !pending())) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) dismiss()
  }
  dialog.onclose = close
  window.addEventListener(
    'beforeunload',
    (event) => {
      if (dialog.open && pending()) event.preventDefault()
    },
    { signal: lifetime.signal },
  )
  window.addEventListener('pagehide', close, { signal: lifetime.signal })
  onStatus((_, reason) => {
    if (reason && analysis) {
      clearContext()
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
  if (carried) {
    post.value = carried
    post.dispatchEvent(new Event('input'))
    post.setSelectionRange(0, 0)
  }
  dialog.showModal()
  stage(0)
}
