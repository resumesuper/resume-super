import './fit.css'

export function fit(root: HTMLElement, language: 'en' | 'id') {
  const copy = (en: string, id: string) => (language === 'id' ? id : en)
  root.innerHTML = `<div class="fit-copy">
    <h2 id="fit-title">${copy('Never fight formatting again', 'Atur tata letak tanpa repot')}</h2>
    <p>${copy(
      'Just a few lines on the second page? Try tighter spacing on Ravi’s resume and see how everything fits without cutting a word.',
      'Hanya beberapa baris di halaman kedua? Coba rapatkan spasi pada CV Ravi agar semua isinya muat tanpa menghapus satu kata pun.',
    )}</p>
    <div class="fit-controls">
      <button type="button" class="fit-toggle ui-button ui-primary">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M4 12h16M12 1v7m-4-4 4 4 4-4M12 23v-7m-4 4 4-4 4 4"/>
          <path d="M3 4v7h7M3 11l5-5a8 8 0 1 1-1 12"/>
        </svg>
        <span></span>
      </button>
      <span role="status"></span>
    </div>
    <span class="fit-caption"></span>
  </div>
  <div class="fit-pages" aria-hidden="true">
    <div class="fit-sheet fit-second"></div>
    <div class="fit-sheet fit-first">
      <div class="fit-person">
        <strong>Ravi Patel</strong>
        ${copy('Retail Operations Manager', 'Manajer Operasional Ritel')} · Portland, OR
      </div>
      <div>
        <b>${copy('Profile', 'Profil')}</b>
        ${copy('Retail manager with ten years in grocery stores. I train teams across three locations.', 'Manajer ritel dengan pengalaman sepuluh tahun. Saya melatih tim di tiga toko.')}
      </div>
      <div>
        <b>${copy('Experience', 'Pengalaman kerja')}</b>
        <strong>${copy('Area Manager', 'Manajer Area')} · Rose Market</strong>
        ${copy('Cut food waste by 14% by reviewing produce orders every week.', 'Mengurangi limbah pangan 14% dengan meninjau pesanan tiap minggu.')}
        <strong>${copy('Store Manager', 'Manajer Toko')} · Rose Market</strong>
        ${copy('Opened a new store and hired 21 full-time and part-time staff.', 'Membuka toko baru dan merekrut 21 karyawan penuh dan paruh waktu.')}
      </div>
      <div>
        <b>${copy('Education', 'Pendidikan')}</b>
        <strong>${copy('Associate Degree in Business', 'Diploma Bisnis')}</strong>
        Valley Community College · 2015
      </div>
      <div class="fit-transfer">
        <div class="fit-skills">
          <b>${copy('Skills', 'Keahlian')}</b>
          ${copy('Staff scheduling, stock control, supplier relations, loss prevention, Excel', 'Penjadwalan staf, kontrol stok, relasi pemasok, pencegahan kerugian, Excel')}
        </div>
      </div>
    </div>
    <svg class="fit-path" viewBox="0 0 100 72">
      <path d="M75 20C93 24 84 46 74 42C66 39 79 29 83 40Q89 59 49.5 59"/>
      <path d="m53.5 56-4.5 3 4.5 3"/>
    </svg>
  </div>`

  const button = root.querySelector<HTMLButtonElement>('.fit-toggle')!
  const label = button.querySelector('span')!
  const count = root.querySelector<HTMLElement>('[role=status]')!
  const caption = root.querySelector<HTMLElement>('.fit-caption')!
  function show(compact: boolean) {
    root.dataset.pages = compact ? '1' : '2'
    label.textContent = compact
      ? copy('Undo fit', 'Kembalikan tata letak')
      : copy('Fit to one page', 'Jadikan satu halaman')
    count.textContent = compact ? copy('1 page', '1 halaman') : copy('2 pages', '2 halaman')
    caption.textContent = compact
      ? copy('Ravi’s skills now fit on page one.', 'Keahlian Ravi kini muat di halaman pertama.')
      : copy('Only Ravi’s skills spill onto page two.', 'Hanya keahlian Ravi yang ada di halaman kedua.')
  }
  show(root.dataset.pages === '1')
  button.onclick = () => show(root.dataset.pages === '2')
}
