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
      'At our family shop I checked stock at closing and answered customer questions on WhatsApp.',
      'Di toko keluarga saya memeriksa stok saat toko tutup dan menjawab pertanyaan pelanggan lewat WhatsApp.',
    )
    const roles = [
      {
        name: t('Customer support', 'Layanan pelanggan'),
        requirement: t(
          'Respond to customer questions by chat.',
          'Tanggapi pertanyaan pelanggan melalui pesan singkat.',
        ),
        draft: t(
          'Answered customer questions on WhatsApp and checked stock at closing for a family shop.',
          'Menjawab pertanyaan pelanggan lewat WhatsApp dan memeriksa stok saat toko keluarga tutup.',
        ),
      },
      {
        name: t('Inventory clerk', 'Petugas stok'),
        requirement: t('Check stock at the end of the day.', 'Periksa stok setiap akhir hari.'),
        draft: t(
          'Checked stock at closing for a family shop and answered customer questions on WhatsApp.',
          'Memeriksa stok saat toko keluarga tutup dan menjawab pertanyaan pelanggan lewat WhatsApp.',
        ),
      },
    ]
    const tools = [
      [
        t('Resume matching', 'Pencocokan CV'),
        t(
          'Check selected examples against job requirements.',
          'Cocokkan contoh pilihan dengan persyaratan kerja.',
        ),
      ],
      [
        t('Job analysis', 'Analisis lowongan'),
        t('Find requirements in a posting.', 'Temukan persyaratan di lowongan.'),
      ],
      [
        t('Bullet rewrite', 'Penulisan ulang'),
        t('Review a new version of one line.', 'Tinjau versi baru satu poin CV.'),
      ],
      [
        t('Writing coach', 'Panduan menulis'),
        t('Recall details with two questions.', 'Ingat kembali detail lewat dua pertanyaan.'),
      ],
      [
        t('Letter planner', 'Kerangka surat'),
        t('Plan a cover letter with three prompts.', 'Susun surat lamaran lewat tiga pertanyaan.'),
      ],
      [
        t('Related roles', 'Profesi terkait'),
        t('Explore up to two section layouts.', 'Coba hingga dua susunan bagian CV.'),
      ],
    ]
    const disclosure = root.querySelector('details')?.open
    root.innerHTML = `
      <div class="ai-intro">
        <div class="ai-kicker"><svg aria-hidden="true"><use href="#spark"/></svg>${t('Optional AI tools', 'Fitur AI opsional')}</div>
        <h3 id="ai-title">${t('One bullet, two job openings', 'Satu poin CV, dua lowongan')}</h3>
        <p>${t('Pick a role and try putting the most relevant part of Maya’s work first. This fictional demo runs in your browser and uses no AI credits.', 'Pilih posisi dan coba dahulukan bagian pekerjaan Maya yang paling relevan. Demo fiktif ini berjalan di peramban tanpa memakai kredit AI.')}</p>
      </div>
      <div class="ai-sample">
        <div class="ai-role ui-tabs" role="group" aria-label="${t('Choose a sample role', 'Pilih contoh posisi')}">
          ${roles.map((item) => `<button type="button">${item.name}</button>`).join('')}
        </div>
        <div class="ai-requirement" aria-live="polite" aria-atomic="true">
          <b>${t('From the job post', 'Dari lowongan')}</b>
          <q></q>
        </div>
        <div class="ai-paper">
          <div data-edit>
            <b>${t('Before', 'Sebelum')}</b>
            <p>${before}</p>
            <label for="ai-example">${t('After · edit the example', 'Sesudah · ubah contoh')}</label>
            <textarea class="ui-input" rows="4" maxlength="300" spellcheck="false" autocomplete="off" autocorrect="off" id="ai-example"></textarea>
          </div>
          <div data-preview id="ai-preview" hidden>
            <b>${t('Sample resume', 'Contoh CV')}</b>
            <div class="ai-person">Maya Rahman</div>
            <div data-title></div>
            <strong>${t('Experience', 'Pengalaman')}</strong>
            <ul><li dir="auto"></li></ul>
          </div>
          <div class="ai-example-actions">
            <button type="button" class="ui-button ui-primary" aria-controls="ai-preview" data-toggle></button>
            <button type="button" class="ui-button ui-quiet" data-reset>${t('Reset example', 'Atur ulang')}</button>
          </div>
          <small>${t('Practice here. Your edits stay out of your resume.', 'Khusus latihan. Perubahan di sini tidak masuk ke CV Anda.')}</small>
        </div>
      </div>
      <div class="ai-guide">
        <ul>${tools.map(([title, copy]) => `<li><b>${title}</b> ${copy}</li>`).join('')}</ul>
        <div class="ai-launch">
          <a class="ui-button ui-primary" href="/dashboard/?tailor=1">${t('Tailor my resume', 'Sesuaikan CV saya')}<svg aria-hidden="true"><use href="#arrow"/></svg></a>
          ${aiAvailable ? `<a class="ui-button ui-quiet" href="/dashboard/?account=1">${t('Sign in for AI', 'Masuk untuk AI')}</a>` : ''}
        </div>
        <p>${t('Compare a posting, edit and export without signing in.', 'Bandingkan lowongan, edit, dan unduh tanpa masuk.')}</p>
        <p>${
          aiAvailable
            ? t(
                'All six AI tools share 3 credits per Google account per UTC day. Only results that pass our checks use a credit. Request limits and a shared daily AI budget also apply.',
                'Keenam fitur AI berbagi 3 kredit per akun Google per hari UTC. Hanya hasil yang lolos pemeriksaan yang memakai satu kredit. Ada juga batas permintaan dan kuota AI harian bersama.',
              )
            : t(
                'Live AI is unavailable here. You can still use local tools.',
                'AI tidak tersedia di sini. Anda tetap bisa memakai fitur lokal.',
              )
        }</p>
        <details ${disclosure ? 'open' : ''}>
          <summary>${t('What goes to Cloudflare Workers AI?', 'Apa yang dikirim ke Cloudflare Workers AI?')}</summary>
          <p>${t('Review what you’ll share before sending. Each request includes your language choice. The coach, letter planner and related roles use fixed menu choices. Your answers stay in this browser.', 'Tinjau pilihan Anda sebelum mengirim. Semua fitur mengirim pilihan bahasa. Panduan menulis, kerangka surat, dan profesi terkait memakai pilihan menu. Jawaban Anda tetap di peramban ini.')}</p>
          <p>${t('Job analysis sends the excerpt you review. Resume matching sends only checked job lines and resume examples with your consent. A rewrite sends one bullet and an optional requirement with your explicit consent each time. If the result fails the checks, the service may retry once with the same text. Remove names, contacts and confidential details first. Check every suggestion before using it.', 'Analisis lowongan mengirim kutipan yang Anda tinjau. Pencocokan CV hanya mengirim persyaratan dan contoh dari CV yang Anda centang dan setujui. Penulisan ulang mengirim satu poin dan persyaratan opsional dengan persetujuan Anda setiap kali. Jika hasilnya tidak lolos pemeriksaan, layanan dapat mencoba lagi satu kali dengan teks yang sama. Hapus nama, kontak, dan informasi rahasia dahulu. Periksa setiap saran sebelum memakainya.')}</p>
          <p>${t('A valid suggestion uses one credit even if you keep the original. Signing in, failed checks and automatic retries use no extra credits.', 'Saran yang lolos pemeriksaan memakai satu kredit meski Anda tetap memakai teks asli. Masuk, hasil yang ditolak, dan percobaan ulang otomatis tidak memakai kredit tambahan.')}</p>
        </details>
      </div>`
    const tabs = root.querySelectorAll<HTMLButtonElement>('.ai-role button')
    const edit = root.querySelector<HTMLElement>('[data-edit]')!
    const preview = root.querySelector<HTMLElement>('[data-preview]')!
    const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!
    const text = root.querySelector('textarea')!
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
      tabs.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)))
      root.querySelector('q')!.textContent = roles[i].requirement
      text.value = edits.get(key()) ?? roles[i].draft
      showPreview(false)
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
  }
  window.addEventListener('pagehide', () => {
    edits.clear()
    display(document.documentElement.lang === 'id' ? 'id' : 'en')
  })
  return display
}
