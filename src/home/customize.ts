import './customize.css'

// Match the editor's palette without loading any of its tools or document data.
const colors = [
  ['#087767', 'Teal', 'Hijau kebiruan'],
  ['#08678b', 'Ocean', 'Biru laut'],
  ['#2c58c7', 'Blue', 'Biru'],
  ['#7e45ad', 'Purple', 'Ungu'],
  ['#873969', 'Plum', 'Ungu tua'],
  ['#b23e5e', 'Rose', 'Merah mawar'],
  ['#377036', 'Forest', 'Hijau hutan'],
  ['#84600b', 'Ochre', 'Kuning tua'],
  ['#a55616', 'Brown', 'Cokelat'],
  ['#a23a32', 'Brick', 'Merah bata'],
  ['#495e76', 'Slate', 'Abu kebiruan'],
  ['#192438', 'Ink', 'Biru tua'],
]
const fonts = ['Inter', 'Lora', 'DM Sans', 'Source Serif 4']

export function customize(root: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const layouts = [t('One column', 'Satu kolom'), t('Two columns', 'Dua kolom')]
  const checked = (key: string) => root.querySelector<HTMLInputElement>(`[name=sample-${key}]:checked`)
  // Keep the chosen look when the visitor switches the page language.
  const selection: Record<string, string> = {
    font: checked('font')?.value ?? 'Source Serif 4',
    color: checked('color')?.value ?? '#873969',
    layout: checked('layout')?.value ?? '2',
  }

  function option(group: string, value: string, name: string, content: string) {
    return `<label title="${name}">
      <input type="radio" autocomplete="off" name="sample-${group}" value="${value}"
        aria-label="${name}" ${selection[group] === value ? 'checked' : ''}>
      ${content}
    </label>`
  }

  const fontOptions = fonts.map((font) =>
    option(
      'font',
      font,
      font,
      `<b style="--sample-font:'${font}'">Aa</b>${font === 'Source Serif 4' ? 'Source' : font}`,
    ),
  )
  const colorOptions = colors.map(([value, name, id]) =>
    option(
      'color',
      value,
      t(name, id),
      `<svg style="--swatch:${value}" aria-hidden="true" viewBox="0 0 24 24"><use href="#tick"/></svg>`,
    ),
  )
  const layoutOptions = layouts.map((name, i) =>
    option(
      'layout',
      String(i + 1),
      name,
      `<svg aria-hidden="true" viewBox="0 0 24 24">
      <rect x="2.5" y="2.5" width="19" height="19" rx="2"/>
      <path d="${i ? 'M6 8h6M6 12h6M6 16h6M16 8h2M16 12h2M16 16h2' : 'M6 8h12M6 12h12M6 16h8'}"/>
    </svg>${name}`,
    ),
  )

  root.innerHTML = `
    <div class="custom-guide">
      <h2 id="customize-title">${t('Make it yours', 'Sesuaikan dengan gaya Anda')}</h2>
      <p>${t('Try four fonts, twelve colors and two layouts on Amina’s resume. Switch styles without rewriting a word.', 'Coba empat font, dua belas warna, dan dua tata letak pada CV Amina. Ubah tampilannya tanpa mengetik ulang.')}</p>
      <div class="custom-options">
        <span id="custom-font">Font</span>
        <div class="custom-fonts" role="radiogroup" aria-labelledby="custom-font">${fontOptions.join('')}</div>
        <span id="custom-color">${t('Color', 'Warna')}</span>
        <div class="custom-colors" role="radiogroup" aria-labelledby="custom-color">${colorOptions.join('')}</div>
        <span id="custom-layout">${t('Layout', 'Tata letak')}</span>
        <div class="custom-layouts" role="radiogroup" aria-labelledby="custom-layout">${layoutOptions.join('')}</div>
      </div>
    </div>
    <div class="custom-stage">
      <div class="custom-paper" role="img">
        <div class="custom-person">
          <b>Amina Okafor</b>
          ${t('Housing Attorney', 'Pengacara Perumahan')} · Chicago, IL
        </div>
        <div class="custom-body">
          <div class="custom-work">
            <strong>${t('Experience', 'Pengalaman')}</strong>
            <b>Lake Street Legal Aid</b>
            ${t('Represent tenants at over 90 hearings each year.', 'Mewakili penyewa dalam lebih dari 90 sidang per tahun.')}
            <b>West Park Housing Clinic</b>
            ${t('Wrote a guide to security deposits.', 'Menulis panduan uang jaminan sewa.')}
          </div>
          <div class="custom-details">
            <div><strong>${t('Education', 'Pendidikan')}</strong>Juris Doctor, 2019</div>
            <div><strong>${t('Skills', 'Keahlian')}</strong>${t('Mediation, legal research', 'Mediasi, riset hukum')}</div>
          </div>
        </div>
      </div>
    </div>`
  const paper = root.querySelector<HTMLElement>('.custom-paper')!
  function update() {
    const font = checked('font')!
    const color = checked('color')!
    const layout = checked('layout')!
    paper.style.setProperty('--sample-font', `'${font.value}'`)
    paper.style.setProperty('--custom-accent', color.value)
    paper.dataset.columns = layout.value
    paper.setAttribute(
      'aria-label',
      [
        t('Amina’s sample resume', 'Contoh CV Amina'),
        font.value,
        color.getAttribute('aria-label'),
        layout.getAttribute('aria-label'),
      ].join(', '),
    )
  }
  update()
  root.onchange = (event) => {
    update()
    if (
      (event.target as HTMLInputElement).name !== 'sample-color' &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches
    ) {
      paper.animate(
        [
          { opacity: 0.75, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 280, easing: 'ease-out' },
      )
    }
  }
}
