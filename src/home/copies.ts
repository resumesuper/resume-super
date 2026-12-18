import './copies.css'

// These are illustrations of Olivia's library. Only the selected view and
// the sample insertion survive a language change, never a page reload.
export function copies(root: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const line = t(
    'Tested high-contrast transit maps with 16 commuters.',
    'Menguji peta transportasi umum berkontras tinggi bersama 16 komuter.',
  )
  const saved = t(
    'Presented the final designs at the college exhibition.',
    'Mempresentasikan desain akhir di pameran kampus.',
  )
  const views = [
    {
      id: 'copies',
      label: t('Tailored copies', 'Salinan CV'),
      icon: 'M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3 M9 9h12v12H9z',
      rows: [
        [t('Junior Designer', 'Desainer Junior'), 'North Bay Transit', line],
        [
          t('Studio Assistant', 'Asisten Studio'),
          'City Print Studio',
          t(
            'Prepared four issues of a student magazine for print.',
            'Menyiapkan empat edisi majalah kampus untuk dicetak.',
          ),
        ],
      ],
    },
    {
      id: 'achievements',
      label: t('Saved achievements', 'Pencapaian'),
      icon: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4Z M9 9l2 2 4-4',
      rows: [
        [t('Saved achievement', 'Pencapaian tersimpan'), '', saved],
        ['North Bay Transit', '', ''],
      ],
    },
    {
      id: 'history',
      label: t('Version history', 'Riwayat versi'),
      icon: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7 M12 7v5l3 2',
      rows: [
        [
          t('Yesterday', 'Kemarin'),
          t('4:20 pm', '16.20'),
          t('Helped with a transit map.', 'Membantu membuat peta transportasi umum.'),
        ],
        [t('Today', 'Hari ini'), t('9:15 am', '09.15'), line],
      ],
    },
  ]
  const controls = views.map(
    ({ id, label, icon }) => `
    <button type="button" data-library-view="${id}" aria-controls="library-preview">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>${label}
      <svg aria-hidden="true"><use href="#arrow"/></svg>
    </button>`,
  )
  const examples = views.map(({ id, rows }) => {
    const contents = rows.map(
      ([title, detail, text], index) => `
      <div class="copy-row">
        <strong>${title}</strong>${detail ? `<span> ${detail}</span>` : ''}
        <p>${text}</p>
        ${id === 'achievements' && index === 0 ? '<button type="button" data-library-insert></button>' : ''}
      </div>`,
    )
    return `<div data-library-panel="${id}">${contents.join('')}</div>`
  })
  root.innerHTML = `
    <div class="copy-guide">
      <h2 id="copies-title">${t('One resume, many opportunities', 'Satu CV, banyak peluang')}</h2>
      <p>${t(
        'Keep your original and make a copy for each job. Reuse your best lines or bring back an earlier version.',
        'Simpan CV asli dan buat salinan untuk tiap lowongan. Gunakan kembali kalimat terbaik Anda atau pulihkan versi sebelumnya.',
      )}</p>
      <div class="copy-views" role="group" aria-label="${t('Explore Olivia’s resumes', 'Lihat koleksi CV Olivia')}">
        ${controls.join('')}
      </div>
    </div>
    <div class="exhibit">
      <div class="copy-stack">
        <div class="files">
          <div class="copy-master">
            <img alt="" loading="lazy" width="46" height="65" src="/previews/rail.webp">
            <div><strong>${t('Olivia’s master resume', 'CV utama Olivia')}</strong>
              <span>${t('Communication Design Graduate', 'Lulusan Desain Komunikasi Visual')}</span></div>
          </div>
          <div id="library-preview" aria-live="polite" aria-atomic="true">
            ${examples.join('')}
          </div>
        </div>
      </div>
    </div>`

  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-library-view]')
  const panels = root.querySelectorAll<HTMLElement>('[data-library-panel]')
  function select(id: string) {
    root.dataset.view = id
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.libraryView === id))
    for (const panel of panels) panel.setAttribute('aria-hidden', String(panel.dataset.libraryPanel !== id))
  }
  const insert = root.querySelector<HTMLButtonElement>('[data-library-insert]')!
  const target = root.querySelector<HTMLElement>(
    '[data-library-panel="achievements"] .copy-row:last-child p',
  )!
  function reuse(added: boolean) {
    root.dataset.reused = String(added)
    insert.textContent = added ? t('Undo', 'Urungkan') : t('Add to example', 'Tambahkan ke contoh')
    target.textContent = added
      ? saved
      : t('Add the saved line to this copy.', 'Tambahkan kalimat tadi ke salinan ini.')
  }
  insert.onclick = () => reuse(root.dataset.reused !== 'true')
  for (const button of buttons) button.onclick = () => select(button.dataset.libraryView!)
  select(root.dataset.view ?? 'copies')
  reuse(root.dataset.reused === 'true')
}
