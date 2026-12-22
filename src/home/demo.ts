import './demo.css'

const layouts = ['Classic', 'Graduate', 'Studio'] as const
type Practice = { design: string; custom?: string; example: boolean; preview: boolean }
let practice: Practice = { design: 'classic', example: false, preview: false }
let reset: (() => void) | undefined

// This example never opens the draft library. Only the design identifier
// travels to the editor, so a first application starts with empty fields.
export function initDemo(root: HTMLElement, language: 'en' | 'id') {
  const copy = (en: string, id: string) => (language === 'id' ? id : en)
  const original = copy('Helped at a career fair.', 'Membantu di bursa kerja.')
  const stronger = copy(
    'Organized check-in for 120 students at the campus career fair.',
    'Mengatur pendaftaran 120 mahasiswa di bursa kerja kampus.',
  )
  root.setAttribute('aria-labelledby', 'demo-heading')
  root.innerHTML = `<div class="demo-intro">
      <h2 id="demo-heading">${copy('Try editing a resume', 'Coba edit CV')}</h2>
      <p id="demo-tip">${copy('Edit the highlighted line. This sample isn’t saved.', 'Ubah kalimat yang disorot. Contoh ini tidak disimpan.')}</p>
      <div class="demo-controls ui-tabs ui-segmented" role="group" aria-label="${copy('Example design', 'Desain contoh')}">
        ${layouts.map((name) => `<button type="button" id="demo-${name}" data-demo-design="${name.toLowerCase()}">${name}</button>`).join('')}
      </div>
    </div>
    <article id="practice-page" data-demo-paper aria-label="${copy('Sample resume', 'Contoh CV')}">
      <div class="demo-person">
        <h3 data-demo-name>Jamie Lee</h3>
        <span data-demo-role>${copy('Business Student', 'Mahasiswa Bisnis')}</span>
      </div>
      <h4>${copy('Experience', 'Pengalaman')}</h4>
      <div class="demo-job"><strong data-demo-title>${copy('Event Volunteer', 'Relawan Acara')}</strong><span>2026</span></div>
      <span data-demo-company>${copy('Campus Career Fair', 'Bursa Kerja Kampus')}</span>
      <div class="demo-modes">
        <div class="demo-entry">
          <label for="demo-line"><svg aria-hidden="true"><use href="#pen" /></svg></label>
          <textarea class="ui-input" id="demo-line" data-demo-line rows="2" maxlength="160" aria-label="${copy('Edit this sample bullet', 'Edit poin contoh ini')}" aria-describedby="demo-tip" autocomplete="off" autocapitalize="off" spellcheck="false">${original}</textarea>
        </div>
        <p data-demo-preview hidden></p>
      </div>
      <div class="demo-actions">
        <button type="button" data-demo-improve aria-controls="demo-line"></button>
        <button type="button" class="ui-button" data-demo-toggle aria-controls="practice-page">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/></svg>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
          <span></span>
        </button>
        <span role="status" data-demo-status></span>
      </div>
    </article>
    <a data-demo-start class="ui-button ui-primary ui-large" href="/editor/?template=classic">
      ${copy('Create my resume', 'Buat CV saya')}<svg aria-hidden="true"><use href="#arrow" /></svg>
    </a>`

  const paper = root.querySelector<HTMLElement>('[data-demo-paper]')!
  const start = root.querySelector<HTMLAnchorElement>('[data-demo-start]')!
  const line = root.querySelector<HTMLTextAreaElement>('[data-demo-line]')!
  const improve = root.querySelector<HTMLButtonElement>('[data-demo-improve]')!
  const designs = root.querySelectorAll<HTMLButtonElement>('[data-demo-design]')
  const status = root.querySelector<HTMLElement>('[data-demo-status]')!
  const toggle = root.querySelector<HTMLButtonElement>('[data-demo-toggle]')!
  const entry = root.querySelector<HTMLElement>('.demo-entry')!
  const finished = root.querySelector<HTMLElement>('[data-demo-preview]')!
  function preview(active: boolean) {
    practice.preview = active
    entry.inert = active
    improve.hidden = active
    finished.textContent = active ? line.value.trim() : ''
    finished.hidden = !finished.textContent
    if (active) finished.tabIndex = finished.scrollHeight > finished.clientHeight ? 0 : -1
    toggle.querySelector('span')!.textContent = active
      ? copy('Back to editing', 'Kembali mengedit')
      : copy('Preview resume', 'Pratinjau CV')
    toggle.querySelectorAll('svg')[0].toggleAttribute('hidden', active)
    toggle.querySelectorAll('svg')[1].toggleAttribute('hidden', !active)
  }
  function switchMode(focusLine = true) {
    preview(!practice.preview)
    status.textContent = practice.preview
      ? copy('Resume preview shown.', 'Pratinjau CV ditampilkan.')
      : copy('You can edit the example again.', 'Contoh bisa diedit lagi.')
    if (!practice.preview && focusLine) line.focus({ preventScroll: true })
  }
  // Keep taps on the controls from pulling up a phone keyboard mid-comparison.
  toggle.onclick = (event) => switchMode(event.detail === 0)
  root.onkeydown = (event) => {
    if (event.key === 'Escape' && practice.preview) switchMode()
  }
  function choose(design: string) {
    practice.design = design
    for (const option of designs) {
      const selected = option.dataset.demoDesign === design
      option.setAttribute('aria-pressed', String(selected))
      if (selected) start.setAttribute('aria-describedby', option.id)
    }
    paper.dataset.template = design
    start.href = '/editor/?template=' + design
    status.textContent = ''
  }
  for (const button of designs) button.onclick = () => choose(button.dataset.demoDesign!)
  function update() {
    improve.textContent = practice.example
      ? copy('Undo example', 'Urungkan contoh')
      : copy('Try an example', 'Coba contoh')
    status.textContent = ''
  }
  function showPractice() {
    line.value = practice.example ? stronger : (practice.custom ?? original)
    update()
  }
  improve.onclick = (event) => {
    practice.example = !practice.example
    showPractice()
    if (event.detail === 0) {
      line.focus({ preventScroll: true })
      line.select()
    }
  }
  line.oninput = () => {
    practice.custom = line.value
    practice.example = false
    update()
  }
  choose(practice.design)
  showPractice()
  preview(practice.preview)
  // Clear temporary practice text even if Back restores this exact page.
  if (reset) window.removeEventListener('pagehide', reset)
  reset = () => {
    practice = { design: 'classic', example: false, preview: false }
    choose(practice.design)
    showPractice()
    preview(false)
  }
  window.addEventListener('pagehide', reset)
}
