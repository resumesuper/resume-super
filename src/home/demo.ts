import './demo.css'

const layouts = ['Classic', 'Graduate', 'Studio'] as const
type Practice = { design: string; custom?: string; example: boolean }
let practice: Practice = { design: 'classic', example: false }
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
      copy('Download your PDF', 'Unduh PDF Anda'),
      copy(
        'Check the finished page and download it for free, without a watermark.',
        'Periksa hasilnya dan unduh secara gratis tanpa tanda air.',
      ),
    ],
  ]
  const original = copy('Helped with a transit map.', 'Membantu membuat peta transportasi umum.')
  const stronger = copy(
    'Tested high-contrast transit maps with 16 commuters.',
    'Menguji peta transportasi umum berkontras tinggi bersama 16 komuter.',
  )
  const tip = copy(
    'Use an action verb and a specific detail.',
    'Gunakan kata kerja aktif dan detail yang spesifik.',
  )
  const role = copy('Communication Design Graduate', 'Lulusan Desain Komunikasi Visual')
  root.setAttribute('aria-labelledby', 'demo-heading')
  root.innerHTML = `<div class="demo-guide">
      <h2 id="demo-heading">${copy('How it works', 'Cara kerjanya')}</h2>
      <ol>${steps.map(([title, text], n) => `<li><span aria-hidden="true">${n + 1}</span><div><h3>${title}</h3><p>${text}</p></div></li>`).join('')}</ol>
    </div>
    <div class="demo-stage">
      <div class="demo-controls" role="group" aria-label="${copy('Example design', 'Desain contoh')}">
        ${layouts.map((name, n) => `<button type="button" data-demo-design="${name.toLowerCase()}" aria-pressed="${n === 0}">${name}</button>`).join('')}
      </div>
      <article data-demo-paper data-template="classic" aria-label="${copy('Sample resume', 'Contoh CV')}">
        <div class="demo-person">
          <img loading="lazy" width="54" height="54" src="/sample.jpg" alt="">
          <div><h3 data-demo-name>Olivia Bennett</h3><span data-demo-role>${role}</span></div>
        </div>
        <div class="demo-contacts"><span data-demo-email>olivia@bennett.design</span><span data-demo-location>San Francisco, CA</span></div>
        <h4 data-demo-work>${copy('Projects', 'Proyek')}</h4>
        <div class="demo-job"><strong data-demo-title>${copy('Transit maps for commuters', 'Peta transportasi umum untuk komuter')}</strong><span data-demo-dates>2026</span></div>
        <span data-demo-company>${copy('Graduation project', 'Proyek akhir')}</span>
        <div class="demo-edit">
          <label for="demo-line"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 16-1 5 5-1L21 7l-4-4Zm10-10 4 4"/></svg></label>
          <textarea id="demo-line" data-demo-line rows="2" maxlength="160" aria-label="${copy('Edit this sample bullet', 'Edit poin contoh ini')}" aria-describedby="demo-tip demo-privacy" autocomplete="off" autocapitalize="off" spellcheck="false">${original}</textarea>
        </div>
        <div class="demo-writing">
          <span id="demo-tip">${tip}</span>
          <button type="button" data-demo-improve></button>
        </div>
        <h4 data-demo-skills>${copy('Skills', 'Keahlian')}</h4>
        <span data-demo-tools>${copy('Typography, illustration, accessibility, Figma', 'Tipografi, ilustrasi, aksesibilitas, Figma')}</span>
      </article>
      <div class="demo-export">
        <span id="demo-privacy">${copy('Practice only. Edits stay separate from your resume and aren’t saved.', 'Hanya untuk latihan. Perubahan terpisah dari CV Anda dan tidak disimpan.')}</span>
        <button type="button" data-demo-pdf>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
          ${copy('Download sample PDF', 'Unduh PDF contoh')}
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
  // Clear temporary practice text even if Back restores this exact page.
  if (reset) window.removeEventListener('pagehide', reset)
  reset = () => {
    practice = { design: 'classic', example: false }
    choose(practice.design)
    showPractice()
  }
  window.addEventListener('pagehide', reset)
}
