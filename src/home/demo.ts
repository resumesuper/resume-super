import './demo.css'

const layouts = ['Classic', 'Graduate', 'Studio'] as const
type Practice = { design: string; custom?: string; example: boolean; preview: boolean }
let practice: Practice = { design: 'classic', example: false, preview: false }
let reset: (() => void) | undefined

// This example never opens the draft library. Only the design identifier
// travels to the editor, so a first application starts with empty fields.
export function initDemo(root: HTMLElement, language: 'en' | 'id') {
  const copy = (en: string, id: string) => (language === 'id' ? id : en)
  const steps = [
    [
      copy('Pick a template', 'Pilih templat'),
      copy(
        'Try a few designs. You can switch later without retyping a word.',
        'Coba beberapa desain. Anda bisa beralih kapan saja tanpa mengetik ulang.',
      ),
    ],
    [
      copy('Write on the page', 'Tulis langsung di halaman'),
      copy(
        'Edit the highlighted line. Try a writing tip if you’re stuck.',
        'Edit baris yang disorot. Coba kiat menulis jika Anda butuh ide.',
      ),
    ],
    [
      copy('Preview your resume', 'Pratinjau CV Anda'),
      copy(
        'Preview this example here. In the editor, download your own resume as a PDF or Word file.',
        'Lihat hasil latihan di sini. Di editor, unduh CV Anda sendiri dalam format PDF atau Word.',
      ),
    ],
  ]
  const original = copy('Helped at a career fair.', 'Membantu di bursa kerja.')
  const stronger = copy(
    'Organized check-in for 120 students at the campus career fair.',
    'Mengatur pendaftaran 120 mahasiswa di bursa kerja kampus.',
  )
  const tip = copy(
    'What did you do? How many people did you help?',
    'Apa tugas Anda? Berapa orang yang Anda bantu?',
  )
  const role = copy('Business Student', 'Mahasiswa Bisnis')
  const skills = `<h4>${copy('Skills', 'Keahlian')}</h4>
    <span>${copy('Event planning, spreadsheets, teamwork', 'Perencanaan acara, pengolahan data, kerja tim')}</span>`
  root.setAttribute('aria-labelledby', 'demo-heading')
  root.innerHTML = `<div class="demo-guide">
      <h2 id="demo-heading">${copy('How it works', 'Cara kerjanya')}</h2>
      <ol>${steps.map(([title, text], n) => `<li><span aria-hidden="true">${n + 1}</span><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol>
    </div>
    <div class="demo-stage">
      <div class="demo-controls ui-tabs" role="group" aria-label="${copy('Example design', 'Desain contoh')}">
        ${layouts.map((name, n) => `<button type="button" data-demo-design="${name.toLowerCase()}" aria-pressed="${n === 0}">${name}</button>`).join('')}
      </div>
      <article id="practice-page" data-demo-paper data-template="classic" aria-label="${copy('Sample resume', 'Contoh CV')}">
        <div class="demo-person">
          <div><h3 data-demo-name>Jamie Lee</h3><span data-demo-role>${role}</span></div>
        </div>
        <div class="demo-contacts"><span data-demo-email>jamie.lee@example.com</span><span data-demo-location>San Francisco, CA</span></div>
        <h4 data-demo-work>${copy('Experience', 'Pengalaman')}</h4>
        <div class="demo-job"><strong data-demo-title>${copy('Event Volunteer', 'Relawan Acara')}</strong><span data-demo-dates>2026</span></div>
        <span data-demo-company>${copy('Campus Career Fair', 'Bursa Kerja Kampus')}</span>
        <div class="demo-modes">
          <div class="demo-entry">
            <div class="demo-edit">
              <label for="demo-line"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 16-1 5 5-1L21 7l-4-4Zm10-10 4 4"/></svg></label>
              <textarea class="ui-input" id="demo-line" data-demo-line rows="2" maxlength="160" aria-label="${copy('Edit this sample bullet', 'Edit poin contoh ini')}" aria-describedby="demo-tip demo-privacy" autocomplete="off" autocapitalize="off" spellcheck="false">${original}</textarea>
            </div>
            <div class="demo-writing">
              <span id="demo-tip">${tip}</span>
              <button type="button" data-demo-improve></button>
            </div>
            ${skills}
          </div>
          <div class="demo-result" hidden>
            <p data-demo-preview></p>
            ${skills}
          </div>
        </div>
      </article>
      <div class="demo-export">
        <span id="demo-privacy">${copy('Practice only. Your edits here aren’t saved.', 'Hanya latihan. Perubahan di sini tidak disimpan.')}</span>
        <button type="button" class="ui-button ui-primary" data-demo-toggle aria-controls="practice-page">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/></svg>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
          <span></span>
        </button>
        <small role="status" data-demo-status></small>
      </div>
    </div>
    <a data-demo-start href="/editor/?template=classic"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`

  const paper = root.querySelector<HTMLElement>('[data-demo-paper]')!
  const start = root.querySelector<HTMLAnchorElement>('[data-demo-start]')!
  const line = root.querySelector<HTMLTextAreaElement>('[data-demo-line]')!
  const improve = root.querySelector<HTMLButtonElement>('[data-demo-improve]')!
  const designs = root.querySelectorAll<HTMLButtonElement>('[data-demo-design]')
  const status = root.querySelector<HTMLElement>('[data-demo-status]')!
  const toggle = root.querySelector<HTMLButtonElement>('[data-demo-toggle]')!
  const entry = root.querySelector<HTMLElement>('.demo-entry')!
  const result = root.querySelector<HTMLElement>('.demo-result')!
  const finished = root.querySelector<HTMLElement>('[data-demo-preview]')!
  function preview(active: boolean) {
    practice.preview = active
    entry.inert = active
    result.hidden = !active
    finished.textContent = active ? line.value.trim() : ''
    finished.hidden = !finished.textContent
    toggle.querySelector('span')!.textContent = active
      ? copy('Back to editing', 'Kembali mengedit')
      : copy('Preview resume', 'Pratinjau CV')
    toggle.querySelectorAll('svg')[0].toggleAttribute('hidden', active)
    toggle.querySelectorAll('svg')[1].toggleAttribute('hidden', !active)
  }
  function switchMode() {
    preview(!practice.preview)
    status.textContent = practice.preview
      ? copy('Resume preview shown.', 'Pratinjau CV ditampilkan.')
      : copy('You can edit the example again.', 'Contoh bisa diedit lagi.')
    if (!practice.preview) line.focus({ preventScroll: true })
  }
  toggle.onclick = switchMode
  root.onkeydown = (event) => {
    if (event.key === 'Escape' && practice.preview) switchMode()
  }
  function choose(design: string) {
    practice.design = design
    for (const option of designs) {
      const selected = option.dataset.demoDesign === design
      option.setAttribute('aria-pressed', String(selected))
      if (selected)
        start.querySelector('span')!.textContent = copy('Start with ', 'Mulai dengan ') + option.textContent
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
  improve.onclick = () => {
    practice.example = !practice.example
    showPractice()
    line.focus({ preventScroll: true })
    line.select()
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
