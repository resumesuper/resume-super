// The entire walkthrough is an illustration. No editor, draft or PDF code is loaded.
export function drawWalkthrough(stage: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const layouts = language === 'id' ? '/layouts/id/' : '/layouts/'
  const bullet = [
    t('Checked in 120 students', 'Mendata 120 mahasiswa'),
    t('at a campus career fair.', 'di bursa kerja kampus.'),
  ]
  const template = (id: string, x: number) => `<g transform="translate(${x} 53)">
    <image class="demo-shadow" width="148" height="210" href="${layouts}${id.toLowerCase()}.svg"/>
    <text x="74" y="242" text-anchor="middle" font-size="17" font-weight="600">${id}</text></g>`
  stage.innerHTML = `<svg viewBox="0 0 600 356" class="demo-scene">
    <g data-gallery>
      ${template('Classic', 36)}${template('Signal', 416)}
      <text x="300" y="308" text-anchor="middle" font-size="18" font-weight="700">Rail</text>
    </g>
    <g data-page class="demo-shadow">
      <rect width="600" height="848" fill="white"/>
      <rect x="386" y="128" width="214" height="698" fill="#ecf6f4"/>
      <g fill="#007568" font-size="16" font-weight="700">
        <text x="36" y="52" font-size="37" letter-spacing="-1.6">Jamie Lee</text>
        <text x="36" y="169">${t('EXPERIENCE', 'PENGALAMAN')}</text>
        <text x="36" y="447">${t('PROJECTS', 'PROYEK')}</text>
        <text x="36" y="653">${t('EDUCATION', 'PENDIDIKAN')}</text>
        <text x="411" y="169">${t('SKILLS', 'KEAHLIAN')}</text>
        <text x="411" y="380">${t('LANGUAGES', 'BAHASA')}</text>
        <text x="411" y="565">${t('TRAINING', 'PELATIHAN')}</text>
      </g>
      <g font-size="18" font-weight="650">
        <text x="36" y="80">${t('Event assistant', 'Asisten acara')}</text>
        <text x="36" y="205">${t('Event volunteer', 'Relawan acara')}</text>
        <text x="36" y="483">${t('Career workshop', 'Lokakarya karier')}</text>
        <text x="36" y="689">${t('Business administration', 'Administrasi bisnis')}</text>
      </g>
      <g font-size="15" fill="#4b6079">
        <text x="36" y="106">jamie@example.org  ·  Jakarta</text>
        <text x="316" y="205">2026</text>
        <text x="36" y="230">${t('Campus Career Fair', 'Bursa Kerja Kampus')}</text>
        <text x="36" y="508">${t('Student association', 'Himpunan mahasiswa')}  ·  2025</text>
        <text x="36" y="714">${t('City College', 'Akademi Bisnis')}  ·  2022 – 2025</text>
      </g>
      <g font-size="17">
        <text x="411" y="205">${t('Event planning', 'Perencanaan')}</text>
        <text x="411" y="234">${t('Registration', 'Registrasi')}</text>
        <text x="411" y="263">${t('Spreadsheets', 'Lembar kerja')}</text>
        <text x="411" y="292">${t('Teamwork', 'Kerja tim')}</text>
        <text x="411" y="416">${t('Indonesian', 'Indonesia')}</text>
        <text x="411" y="445">${t('English', 'Inggris')}</text>
        <text x="411" y="601">${t('First aid', 'P3K')}  ·  2025</text>
        <text x="36" y="361">•  ${t('Helped six employers set up', 'Membantu enam perusahaan')}</text>
        <text x="52" y="387">${t('their booths before opening.', 'menyiapkan stan sebelum acara.')}</text>
        <text x="36" y="550">•  ${t('Scheduled three speakers and', 'Mengatur jadwal tiga pembicara')}</text>
        <text x="52" y="576">${t('sent reminders to 45 students.', 'dan mengingatkan 45 mahasiswa.')}</text>
        <text x="36" y="756">${t('Coursework in marketing and', 'Mempelajari pemasaran dan')}</text>
        <text x="36" y="782">${t('project management.', 'manajemen proyek.')}</text>
      </g>
      <rect data-field x="29" y="246" width="337" height="70" rx="6" fill="#edf7ff" stroke="#3160ce" stroke-width="2"/>
      <g data-bullet font-size="19"><text x="36" y="274">•</text><text x="54" y="274"/><text x="54" y="301"/></g>
    </g>
    <g data-selection>
      <rect x="209" y="32" width="182" height="255" rx="7" stroke="#2055c6" fill="none" stroke-width="4"/>
      <circle cx="389" cy="36" r="16" fill="#2055c6" stroke="white" stroke-width="3"/>
      <path d="m382 36 5 5 9-10" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    <g data-bar font-weight="650" font-size="17">
      <rect width="600" height="58" fill="white"/>
      <image x="42" y="12" width="34" height="34" href="/mark.svg"/>
      <text x="83" y="36" font-size="21" font-weight="700" letter-spacing="-.7">Resume<tspan fill="#007568">Super</tspan></text>
      <rect data-eye x="256" y="10" width="127" height="38" rx="9" fill="white" stroke="#c6d4ea"/>
      <path d="M268 29q10-15 20 0-10 15-20 0ZM281 29a3 3 0 1 1-6 0 3 3 0 1 1 6 0" fill="none" stroke="#152e47" stroke-width="2"/>
      <text x="294" y="35">${t('Preview', 'Pratinjau')}</text>
      <rect data-file x="394" y="10" width="165" height="38" rx="9" fill="#2055c6"/>
      <path d="M415 20v13m-6-6 6 6 6-6m-15 5v5h18v-5" stroke="white" stroke-width="2" fill="none"/>
      <text x="490" y="35" text-anchor="middle" fill="white">${t('Download PDF', 'Unduh PDF')}</text>
    </g>
    <g data-saved class="demo-shadow">
      <rect width="320" height="68" rx="14" fill="white" stroke="#d7e2ee"/>
      <path d="M18 14h24l10 10v30H18Z" fill="#ffedea"/><text x="22" y="40" font-size="13" font-weight="800" fill="#b53426">PDF</text>
      <text x="63" y="40" font-size="16" font-weight="650">Jamie Lee – ${t('Resume', 'CV')}.pdf</text>
      <circle cx="288" cy="34" r="16" fill="#007568"/>
      <path d="m281 34 5 5 10-11" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>
    </g>
    <g data-pointer>
      <circle r="20" fill="#245bce" opacity=".2"/>
      <path d="M1 1 6 32l7-9 7 13 6-3-7-13 12-1Z" stroke="white" stroke-width="2.5" stroke-linejoin="round" fill="#112d4c"/>
    </g>
  </svg>`

  const part = (key: string) => stage.querySelector<SVGElement>('[data-' + key + ']')!
  const gallery = part('gallery'),
    selection = part('selection'),
    page = part('page')
  const bar = part('bar'),
    eye = part('eye'),
    file = part('file'),
    saved = part('saved')
  const field = part('field'),
    pointer = part('pointer')
  const [, first, second] = part('bullet').querySelectorAll('text')
  const original = t('Helped at a career fair.', 'Membantu di bursa kerja.')
  let typed = -2
  return (time: number, still: boolean) => {
    // All positions share the same coordinate system and clock, including pauses.
    const ease = (start: number, end: number) => {
      const fraction = Math.max(0, Math.min(1, (time - start) / (end - start)))
      return fraction * fraction * (3 - 2 * fraction)
    }
    const edit = ease(3.15, 3.95)
    const preview = ease(9.25, 10.15)
    const done = ease(13.8, 14.5)
    gallery.style.opacity = String(1 - edit)
    selection.style.opacity = String(ease(2, 2.2) * (1 - edit))
    bar.style.opacity = String(edit)
    // Zoom from the selected sheet to the experience line, then fit the full page.
    const detail = ease(4.15, 5.1) - preview
    const scale = 0.29 + 0.56 * edit + 0.57 * detail - 0.53 * preview
    const left = 300 - 300 * scale + 156 * detail - 86 * done
    const top = 36 + 36 * edit - 208 * detail - preview
    page.setAttribute('transform', `translate(${left} ${top}) scale(${scale})`)
    field.style.opacity = String(ease(4.15, 4.4) * (1 - ease(8.35, 8.65)))
    const length = bullet[0].length + bullet[1].length
    const count = Math.max(-1, Math.min(length, Math.floor(((time - 5) * length) / 2.75)))
    if (typed !== count) {
      typed = count
      const cursor = count < length ? '│' : ''
      first.textContent =
        count < 0 ? original : bullet[0].slice(0, count) + (count < bullet[0].length ? cursor : '')
      second.textContent =
        count >= bullet[0].length ? bullet[1].slice(0, count - bullet[0].length) + cursor : ''
    }
    eye.setAttribute('fill', time >= 9.1 && time < 12.5 ? '#dce9ff' : 'white')
    file.setAttribute('fill', time >= 13.35 && time < 14 ? '#123b99' : '#2055c6')
    saved.style.opacity = String(done)
    saved.setAttribute('transform', `translate(240 ${190 - 22 * done})`)

    const pick = ease(0.5, 1.8),
      focus = ease(3, 4.15),
      check = ease(8.05, 9.1),
      download = ease(12.25, 13.3)
    const x = 425 - 104 * pick - 215 * focus + 225 * check + 155 * download
    const y = 281 - 106 * pick + 130 * focus - 273 * check
    const press = [2, 4.18, 9.12, 13.4].some((at) => Math.abs(time - at) < 0.115)
    pointer.style.opacity = still
      ? '0'
      : String(
          ease(0.2, 0.5) -
            ease(4.25, 4.5) +
            ease(7.9, 8.15) -
            ease(10, 10.4) +
            ease(12, 12.3) -
            ease(13.6, 14),
        )
    pointer.setAttribute('transform', `translate(${x} ${y}) scale(${press ? 0.8 : 1})`)
  }
}
