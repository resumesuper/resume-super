import './why.css'

export function why(root: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const role = t('Pastry Chef', 'Koki Pastri')
  // The three illustrations share the exact same words. The real PDF reader
  // is only loaded in the editor when someone chooses to test their own file.
  const sample = `<div class="benefit-person">
      <b>Nina Flores</b>${role}<span>nina@example.com</span>
    </div>
    <strong>${t('Experience', 'Pengalaman')}</strong>
    <div class="benefit-job"><b>${role}</b> <span>2024–2026</span></div>
    <div>Maple Bakery</div>
    <div class="benefit-line">${t('Trained four new bakers.', 'Melatih empat pembuat roti.')}</div>
    <div class="benefit-job"><b>${t('Kitchen Assistant', 'Asisten Dapur')}</b> <span>2022–2024</span></div>
    <div>Sun Café</div>
    <div class="benefit-line">${t('Baked 80 loaves a day.', 'Memanggang 80 roti per hari.')}</div>
    <strong>${t('Skills', 'Keahlian')}</strong>
    <div>${t('Cake decorating, sourdough', 'Dekorasi kue, roti sourdough')}</div>`
  const sheet = (style: string, label: string) => `<div class="benefit-sheet ${style}">
      <span>${label}</span><div class="benefit-paper">${sample}</div>
    </div>`

  root.innerHTML = `<div class="benefit-guide">
      <h2 id="benefits-title">${t('How will your PDF read?', 'Bagaimana urutan teks PDF Anda?')}</h2>
      <div>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 4v16m16-16v16M8 6h8M8 12h5m-5 6h8"/>
        </svg>
        <h3>${t('Skip the manual formatting', 'Tak perlu mengatur format sendiri')}</h3>
        <p>${t(
          'Add a new job and your template lines up the dates, spaces out the entries and keeps the headings consistent.',
          'Saat Anda menambahkan pekerjaan, templat otomatis meratakan tanggal, mengatur jarak, dan menyeragamkan judul.',
        )}</p>
      </div>
      <div>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8 3H5Q3 3 3 5v3m13-5h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M8 9h8M8 12h8m-8 3h5"/>
        </svg>
        <h3>${t('Check how your PDF reads', 'Periksa urutan teks di PDF')}</h3>
        <p>${t(
          'Your PDF has selectable text. Check the reading order before you apply. Each applicant tracking system (ATS) may read the file differently.',
          'Anda bisa memilih dan menyalin teks PDF. Periksa urutannya sebelum melamar. Tiap sistem pelacakan pelamar (ATS) bisa membaca file secara berbeda.',
        )}</p>
      </div>
    </div>
    <div class="benefit-example">
      <div class="benefit-options ui-tabs ui-segmented" role="group" aria-label="${t('Compare resume examples', 'Bandingkan contoh CV')}">
        <button type="button" aria-controls="benefit-pages">${t('Before &amp; after', 'Sebelum &amp; sesudah')}</button>
        <button type="button" aria-controls="benefit-pages">${t('PDF text order', 'Urutan teks PDF')}</button>
      </div>
      <div id="benefit-pages" role="img" aria-label="${t(
        'Nina Flores worked as a pastry chef from 2024 to 2026 and a kitchen assistant from 2022 to 2024.',
        'Nina Flores bekerja sebagai koki pastri pada 2024–2026 dan asisten dapur pada 2022–2024.',
      )}">
        ${sheet('by-hand', t('By hand', 'Format manual'))}
        ${sheet('formatted', 'ResumeSuper')}
        ${sheet('pdf-text', t('PDF text', 'Teks PDF'))}
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#arrow"/></svg>
      </div>
      <p role="status"></p>
    </div>
    <a class="benefit-import ui-button" href="/editor/?import=1">
      ${t('Import an existing resume', 'Impor CV Anda')}
      <svg aria-hidden="true"><use href="#arrow"/></svg>
    </a>`

  const [layouts, text] = root.querySelectorAll<HTMLButtonElement>('button')
  const caption = root.querySelector('[role=status]')!
  function show(reading: boolean) {
    root.dataset.reading = String(reading)
    layouts.setAttribute('aria-pressed', String(!reading))
    text.setAttribute('aria-pressed', String(reading))
    caption.textContent = reading
      ? t(
          'Each date follows the right job. Try it in Review → Readability and writing → Test PDF text order.',
          'Setiap tanggal mengikuti pekerjaan yang sesuai. Coba di Periksa → Keterbacaan dan penulisan → Uji urutan teks PDF.',
        )
      : t(
          'The same two jobs, with both dates lined up beside Nina’s job titles.',
          'Dua pekerjaan yang sama, dengan tanggal sejajar di samping jabatan Nina.',
        )
  }
  layouts.onclick = () => show(false)
  text.onclick = () => show(true)
  show(root.dataset.reading === 'true')
}
