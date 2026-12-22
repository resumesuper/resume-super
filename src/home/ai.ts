import { aiAvailable } from '../ai-available'
import './ai.css'

// All examples are written in advance. Keep edits in this page only, separate
// from saved resumes, sign-in and the actual AI request flow.
export function initAIExample(root: HTMLElement) {
  const edits = new Map<string, string>()
  let role = 0
  function display(language: 'en' | 'id') {
    const t = (en: string, id: string) => (language === 'id' ? id : en)
    const before = t(
      'I helped at our family shop. I replied to customers’ WhatsApp messages about orders and counted stock when we closed.',
      'Saya membantu di toko keluarga. Saya membalas pesan WhatsApp pelanggan soal pesanan dan menghitung stok saat tutup.',
    )
    const roles = [
      {
        name: t('Customer support', 'Layanan pelanggan'),
        requirement: t(
          'Answer customer questions about orders by chat.',
          'Jawab pertanyaan pelanggan soal pesanan lewat chat.',
        ),
        lead: t(
          'Handled customer order inquiries via WhatsApp',
          'Menjawab pertanyaan pelanggan tentang pesanan melalui WhatsApp',
        ),
        rest: t(
          'and counted stock at closing for a family shop.',
          'dan menghitung stok saat toko keluarga tutup.',
        ),
      },
      {
        name: t('Inventory clerk', 'Petugas stok'),
        requirement: t('Count stock at the end of the day.', 'Hitung stok barang setiap akhir hari.'),
        lead: t('Counted inventory at closing', 'Menghitung stok barang saat toko keluarga tutup'),
        rest: t(
          'for a family shop and answered order questions on WhatsApp.',
          'dan menjawab pertanyaan pelanggan soal pesanan lewat WhatsApp.',
        ),
      },
    ]
    const tools = [
      [
        t('Resume matching', 'Pencocokan CV'),
        t(
          'Sends only checked job lines and resume examples with your consent.',
          'Hanya mengirim persyaratan dan contoh dari CV yang Anda centang dan setujui.',
        ),
      ],
      [
        t('Job analysis', 'Analisis lowongan'),
        t(
          'Finds requirements in the excerpt you review.',
          'Mencari persyaratan dalam kutipan lowongan yang Anda tinjau.',
        ),
      ],
      [
        t('Bullet rewrite', 'Penulisan ulang'),
        t(
          'Sends one bullet and an optional requirement with your explicit consent each time. If the result fails the checks, the service may retry once with the same text.',
          'Mengirim satu poin dan persyaratan opsional dengan persetujuan Anda setiap kali. Jika hasilnya tidak lolos pemeriksaan, layanan dapat mencoba lagi satu kali dengan teks yang sama.',
        ),
      ],
      [
        t('Writing coach', 'Panduan menulis'),
        t(
          'Uses your menu choices to ask two questions. Your answers stay in this browser.',
          'Menyusun dua pertanyaan dari pilihan menu Anda. Jawaban Anda tetap di peramban ini.',
        ),
      ],
      [
        t('Letter planner', 'Kerangka surat'),
        t(
          'Suggests three prompts from your menu choices. Your draft stays in this browser.',
          'Menyusun tiga pertanyaan dari pilihan menu Anda. Draf surat tetap di peramban ini.',
        ),
      ],
      [
        t('Related roles', 'Profesi terkait'),
        t(
          'Suggests up to two section layouts based on your menu choices.',
          'Menyarankan hingga dua susunan bagian CV berdasarkan pilihan menu Anda.',
        ),
      ],
    ]
    const practiceOpen = root.querySelector('[data-how]')?.getAttribute('aria-expanded') === 'true'
    const guideOpen = root.querySelector('[data-terms]')?.getAttribute('aria-expanded') === 'true'
    root.innerHTML = `
      <div class="ai-intro">
        <div class="ai-kicker"><svg aria-hidden="true"><use href="#spark"/></svg><span translate="no">ResumeSuper AI</span></div>
        <h2 id="ai-title">${t('Make your experience stand out', 'Tonjolkan pengalaman Anda')}</h2>
        <p>${t('AI helps you highlight the skills each job calls for.', 'AI membantu Anda menyusun poin CV sesuai kebutuhan tiap posisi.')}</p>
      </div>
      <div class="ai-launch">
        <div class="tailor-links">
          <a class="ui-button ui-primary ui-large" href="/dashboard/?tailor=1">${t('Tailor my resume', 'Sesuaikan CV saya')}<svg aria-hidden="true"><use href="#arrow"/></svg></a>
          <button type="button" data-how aria-controls="ai-try"><span></span><svg aria-hidden="true"><use href="#chevron"/></svg></button>
        </div>
        <p>${t('Edit and download a copy for free without signing in. Your original stays unchanged.', 'Edit dan unduh salinan CV gratis tanpa masuk. CV asli Anda tetap utuh.')}</p>
        <button type="button" data-terms aria-controls="ai-guide" aria-expanded="${guideOpen}">
          <span>${aiAvailable ? t('3 free AI credits a day · Google sign-in and privacy', '3 kredit AI gratis per hari · Akun Google dan privasi') : t('AI unavailable here · How sharing works', 'AI tidak tersedia di sini · Informasi privasi')}</span>
          <svg aria-hidden="true"><use href="#chevron"/></svg>
        </button>
      </div>
      <div class="ai-guide" id="ai-guide" ${guideOpen ? '' : 'hidden'}>
        <div>
          <b>${t('AI credits', 'Kredit AI')}</b>
          <p>${t('All six tools share 3 credits per Google account per UTC day. Only results that pass our checks use a credit. Request limits and a shared daily AI budget also apply.', 'Keenam fitur berbagi 3 kredit per akun Google per hari (UTC). Hanya hasil yang lolos pemeriksaan yang memakai satu kredit. Ada juga batas permintaan dan kuota AI harian bersama.')}</p>
          <p>${t('A valid suggestion uses one credit even if you keep the original. Signing in, failed checks and automatic retries use no extra credits.', 'Saran yang lolos pemeriksaan memakai satu kredit meski Anda tetap memakai teks asli. Masuk dan percobaan ulang otomatis tidak memakai kredit tambahan. Hasil yang tidak lolos pemeriksaan tidak mengurangi kredit Anda.')}</p>
          ${aiAvailable ? `<a class="ui-button" href="/dashboard/?account=1">${t('Sign in for AI', 'Masuk untuk AI')}</a>` : ''}
        </div>
        <div>
          <b>${t('What goes to Cloudflare Workers AI?', 'Apa yang dikirim ke Cloudflare Workers AI?')}</b>
          <p>${t('Review each request and remove private details first. Every request includes your language choice. Signing in won’t sync your drafts.', 'Tinjau setiap permintaan dan hapus data pribadi terlebih dahulu. Setiap permintaan menyertakan pilihan bahasa Anda. Masuk tidak menyinkronkan draf Anda.')}</p>
          <ul>${tools.map(([title, copy]) => `<li><b>${title}</b> ${copy}</li>`).join('')}</ul>
        </div>
      </div>
      <div class="ai-sample">
        <div class="ai-role ui-tabs ui-segmented" role="group" aria-label="${t('Choose a sample role', 'Pilih contoh posisi')}">
          ${roles.map((item) => `<button type="button">${item.name}</button>`).join('')}
        </div>
        <div class="ai-requirement" aria-live="polite" aria-atomic="true">
          <b>${t('Job post', 'Lowongan')}</b><q></q>
        </div>
        <div class="ai-paper">
          <div class="ai-line">
            <b>${t('Before', 'Sebelum')}</b>
            <p>${before}</p>
          </div>
          <div class="ai-line" data-after aria-live="polite" aria-atomic="true">
            <b>${t('After', 'Sesudah')}</b>
            <p><mark></mark> <span></span></p>
          </div>
          <div id="ai-try" hidden>
            <div data-edit>
              <label for="ai-example">${t('After · edit the example', 'Sesudah · ubah contoh')}</label>
              <textarea class="ui-input" rows="3" maxlength="300" spellcheck="false" autocomplete="off" autocorrect="off" id="ai-example" aria-describedby="ai-practice"></textarea>
            </div>
            <div data-preview id="ai-preview" hidden aria-live="polite">
              <b>${t('Sample resume', 'Contoh CV')}</b>
              <div class="ai-person">Maya Rahman</div>
              <div data-title></div>
              <strong>${t('Experience', 'Pengalaman')}</strong>
              <ul><li dir="auto"></li></ul>
            </div>
            <div class="ai-example-actions">
              <button type="button" class="ui-button" aria-controls="ai-preview" data-toggle></button>
              <button type="button" class="ui-button ui-quiet" data-reset>${t('Reset example', 'Atur ulang')}</button>
            </div>
            <small id="ai-practice">${t('Practice only. Your edits stay on this page.', 'Hanya latihan. Perubahan Anda tetap di halaman ini.')}</small>
          </div>
        </div>
        <small class="ai-disclosure">${t('Prewritten example. Nothing goes to AI and no credits are used.', 'Contoh siap pakai. Tanpa mengirim data ke AI atau memakai kredit.')}</small>
      </div>`
    const tabs = root.querySelectorAll<HTMLButtonElement>('.ai-role button')
    const edit = root.querySelector<HTMLElement>('[data-edit]')!
    const preview = root.querySelector<HTMLElement>('[data-preview]')!
    const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!
    const text = root.querySelector('textarea')!
    const after = root.querySelector<HTMLElement>('[data-after]')!
    const practice = root.querySelector<HTMLElement>('#ai-try')!
    const how = root.querySelector<HTMLButtonElement>('[data-how]')!
    const terms = root.querySelector<HTMLButtonElement>('[data-terms]')!
    const guide = root.querySelector<HTMLElement>('#ai-guide')!
    const key = () => language + role
    function showPreview(show: boolean) {
      edit.hidden = show
      preview.hidden = !show
      toggle.setAttribute('aria-expanded', String(show))
      toggle.disabled = !text.value.trim()
      toggle.textContent = show
        ? t('Undo preview', 'Batalkan pratinjau')
        : t('Preview change', 'Lihat perubahan')
      preview.querySelector('li')!.textContent = show ? text.value.trim() : ''
      preview.querySelector('[data-title]')!.textContent = roles[role].name
    }
    function choose(i: number) {
      role = i
      const item = roles[role]
      tabs.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)))
      root.querySelector('q')!.textContent = item.requirement
      after.querySelector('mark')!.textContent = item.lead
      after.querySelector('span')!.textContent = item.rest
      text.value = edits.get(key()) ?? item.lead + ' ' + item.rest
      showPreview(false)
    }
    function showPractice(open: boolean) {
      practice.hidden = !open
      after.hidden = open
      const label = open ? t('Close practice', 'Tutup latihan') : t('See how it works', 'Lihat cara kerjanya')
      how.querySelector('span')!.textContent = label
      how.setAttribute('aria-label', label + ' · ResumeSuper AI')
      how.setAttribute('aria-expanded', String(open))
      showPreview(false)
    }
    how.onclick = (event) => {
      showPractice(practice.hidden)
      if (!practice.hidden) {
        if (!event.detail || how.matches(':focus-visible')) text.focus({ preventScroll: true })
        practice.scrollIntoView({ block: 'nearest' })
      }
    }
    practice.onkeydown = (event) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      showPractice(false)
      how.focus()
    }
    terms.onclick = () => {
      guide.hidden = !guide.hidden
      terms.setAttribute('aria-expanded', String(!guide.hidden))
      if (!guide.hidden) terms.scrollIntoView({ block: 'start' })
    }
    tabs.forEach((button, i) => (button.onclick = () => choose(i)))
    text.oninput = () => {
      edits.set(key(), text.value)
      toggle.disabled = !text.value.trim()
    }
    toggle.onclick = () => {
      showPreview(preview.hidden)
      const active = preview.hidden ? edit : preview
      active.scrollIntoView({ block: 'nearest' })
    }
    root.querySelector<HTMLButtonElement>('[data-reset]')!.onclick = () => {
      edits.delete(key())
      choose(role)
    }
    choose(role)
    showPractice(practiceOpen)
  }
  window.addEventListener('pagehide', () => {
    edits.clear()
    display(document.documentElement.lang === 'id' ? 'id' : 'en')
  })
  return display
}
