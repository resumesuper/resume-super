import { templates, templateId } from './catalog'
import { designOptions, isText, type Resume } from './model'
import { t } from './locale'
import { renderPaper } from './paper-preview'
import { professions, say, starterSections, type Profession } from './professions'
import { $, escape, guide, icon } from './ui'
import './studio.css'

type Options = {
  role?: string
  guide?: (draft: Resume, restore: () => void, prompt?: string) => void
  restore?: () => void
  letter?: boolean
  finish: (draft: Resume) => void
}
const fields = [...new Set(professions.map((job) => job.field))]
const palette = ['#2055c6', '#006f65', '#8e395d', '#653d98', '#914924', '#172e46']
const named = (item: { en: string; id: string }) => say(item.en, item.id)
const prompt = (job: Profession) => say(job.ask, job.tanya)
const design = (id: string) => templates.find((x) => x.id === id) ?? templates[0]

// Show instructional copy on a fresh page only. These objects never enter
// editing, storage or export. Existing work uses the read-only paper renderer.
function outline(data: Resume, job?: Profession) {
  const preview = structuredClone(data)
  preview.profile = {
    ...preview.profile,
    fullName: say('Your name', 'Nama Anda'),
    role: job ? named(job) : say('Job title', 'Posisi yang dituju'),
    email: say('Your email', 'Email Anda'),
    phone: say('Phone', 'Telepon'),
    address: say('City', 'Kota'),
  }
  for (const s of preview.sections) {
    const item = s.entries[0]
    if (!isText(s.kind)) {
      item.dates = say('Dates', 'Periode')
      item.title =
        s.kind === 'school'
          ? say('Degree or course', 'Gelar atau kursus')
          : s.kind === 'certificate'
            ? say('Qualification', 'Kualifikasi')
            : s.kind === 'project'
              ? say('Project name', 'Nama proyek')
              : say('Your role', 'Peran Anda')
      item.subtitle =
        s.kind === 'school'
          ? say('School or university', 'Sekolah atau universitas')
          : say('Organization', 'Organisasi')
    }
    item.lines = [
      s.kind === 'skills'
        ? say('List the skills you use most often.', 'Tuliskan keahlian yang sering Anda gunakan.')
        : s.kind === 'summary'
          ? say(
              'Introduce yourself and the work you want to do.',
              'Perkenalkan diri dan pekerjaan yang Anda inginkan.',
            )
          : s.kind === 'school'
            ? say('Include relevant coursework or honors.', 'Cantumkan mata kuliah atau penghargaan terkait.')
            : s.kind === 'work' && job
              ? prompt(job)
              : s.kind === 'language'
                ? say('Languages you speak', 'Bahasa yang Anda kuasai')
                : s.kind === 'certificate'
                  ? say('When did you qualify?', 'Kapan Anda mendapatkannya?')
                  : say('Describe your contribution and the result.', 'Jelaskan kontribusi dan hasil Anda.'),
    ]
  }
  return preview
}

export function showStudio(dialog: HTMLDialogElement, source: Resume, options: Options) {
  const fresh = !!options.guide
  const root = document.createElement('div')
  root.className = 'studio'
  root.translate = false
  let job = fresh ? professions.find((j) => j.slug === options.role) : undefined
  const style = { ...source.design, template: templateId(source.design.template) }
  let customColor = !fresh
  const roleLabel = say('Profession', 'Profesi')
  const designLabel = say('Design', 'Desain')
  const heading = say('Template studio', 'Studio templat')
  const back = say('Back', 'Kembali')
  const fontLabel = say('Font', 'Huruf')
  const action = fresh
    ? say('Start writing', 'Mulai menulis')
    : options.letter === undefined
      ? say('Create application', 'Buat lamaran')
      : say('Apply design', 'Terapkan desain')
  root.innerHTML = `<header>${options.restore ? `<button class="ui-icon" data-return aria-label="${back}">${icon('back')}</button>` : icon('design')}<h2 id="dialog-title" tabindex="-1">${heading}</h2>
  <button class="ui-icon" data-close aria-label="${say('Close', 'Tutup')}">${icon('x')}</button></header>
  <div class="studio-main">
  <div class="studio-tools">
    ${
      fresh
        ? `<div class="ui-tabs" role="group" aria-label="${heading}"><button data-mode="jobs">${icon('work')} ${roleLabel}</button>
    <button data-mode="looks">${icon('design')} ${designLabel}</button></div>`
        : ''
    }
    <div class="studio-jobs">
    <div class="studio-filter">
    <input type="search" class="ui-input" aria-label="${say('Search professions', 'Cari profesi')}" placeholder="${say('Search roles', 'Cari profesi')}" autocomplete="off">
    <select class="ui-input" aria-label="${say('Field of work', 'Bidang pekerjaan')}"><option value="">${say('All fields', 'Semua bidang')}</option>
    ${fields.map((f, i) => `<option value="${i}">${named(f)}</option>`).join('')}</select>
    </div>
    <div class="studio-roles"></div>
    </div>
    <div class="studio-looks">
      <div class="studio-personalize">
        <div class="studio-palette" role="group" aria-label="${say('Color', 'Warna')}"></div>
        <select class="ui-input" aria-label="${fontLabel}" data-face>
          <option value="">${say('Default', 'Bawaan')}</option>
          ${Object.entries(designOptions.font)
            .map(([key, name]) => `<option value="${key}">${name}</option>`)
            .join('')}
        </select>
      </div>
      <div class="studio-grid">${templates.map((d) => `<button data-style-id="${d.id}"><img alt="" loading="lazy" src="${guide(d.id, options.letter)}"><span>${d.name}</span></button>`).join('')}</div>
    </div>
  </div>
  <div class="studio-stage">
    <button type="button" class="studio-sheet" aria-expanded="false" aria-label="${say('Enlarge first page', 'Perbesar halaman pertama')}"><span class="studio-paper" aria-hidden="true"></span><span class="studio-zoom">${icon('fit')}</span></button>
    <div class="studio-caption" aria-live="polite" aria-atomic="true"></div>
  </div>
  </div>
  <div class="studio-actions">
    ${
      fresh
        ? `<button class="ui-button ui-quiet" data-adjust>${icon('design')}${say('Customize design', 'Ubah desain')}</button>
    <button class="ui-button" data-guided>${say('Guide me', 'Pandu saya')}</button>`
        : `<span>${say('Your text stays the same.', 'Teks Anda tetap sama.')}</span>`
    }
    <button class="ui-button ui-primary" data-finish>${action}${icon('next')}</button>
  </div>`
  const sheet = $('.studio-sheet', root)
  const paper = $('.studio-paper', root)
  const zoom = (large: boolean) => {
    root.classList.toggle('studio-expanded', large)
    sheet.setAttribute('aria-expanded', String(large))
    sheet.setAttribute(
      'aria-label',
      large
        ? say('Return to choices', 'Kembali ke pilihan')
        : say('Enlarge first page', 'Perbesar halaman pertama'),
    )
    $('.studio-zoom', root).innerHTML = icon(large ? 'minus' : 'fit')
  }
  const cancel = (e: Event) => {
    if (dialog.contains(root) && root.classList.contains('studio-expanded')) {
      e.preventDefault()
      zoom(false)
      sheet.focus()
    }
  }
  sheet.onclick = () => zoom(!root.classList.contains('studio-expanded'))
  const resize = new ResizeObserver((entries) => {
    for (const item of entries) if (item.contentRect.width > 0) scrollToChoice(item.target as HTMLElement)
  })
  const cleanup = () => {
    if (dialog.open && dialog.contains(root)) return
    dialog.removeEventListener('close', cleanup)
    dialog.removeEventListener('cancel', cancel)
    resize.disconnect()
    root.remove()
  }
  const attach = () => {
    dialog.replaceChildren(root)
    resize.observe(grid)
    resize.observe(roles)
    dialog.addEventListener('close', cleanup)
    dialog.addEventListener('cancel', cancel)
  }
  const input = $<HTMLInputElement>('input', root)
  const filter = $<HTMLSelectElement>('.studio-filter select', root)
  const face = $<HTMLSelectElement>('[data-face]', root)
  const roles = $('.studio-roles', root)
  const grid = $('.studio-grid', root)
  sheet.dataset.size = source.design.paper
  const paletteBox = $('.studio-palette', root)
  const result = (): Resume => {
    if (!fresh || !job) return { ...source, design: { ...style } }
    return {
      ...source,
      design: { ...style },
      name: named(job),
      profile: { ...source.profile, role: named(job) },
      sections: starterSections(job),
    }
  }
  // Keep long lists a single Tab stop while preserving direct keyboard
  // access to every choice. Arrow keys move focus, Enter or Space picks.
  function tabStop(list: HTMLElement, chosen?: HTMLElement | null) {
    const items = list.querySelectorAll<HTMLElement>('button')
    const target = chosen ?? items[0]
    for (const el of items) el.tabIndex = el === target ? 0 : -1
  }
  for (const list of [roles, grid]) {
    list.setAttribute('role', 'group')
    list.setAttribute('aria-label', list === roles ? roleLabel : designLabel)
    list.onkeydown = (event) => {
      const steps: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: list === grid ? -3 : -1,
        ArrowDown: list === grid ? 3 : 1,
        Home: -Infinity,
        End: Infinity,
      }
      if (!Object.hasOwn(steps, event.key) || event.altKey || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      const items = Array.from(list.querySelectorAll('button'))
      const i = items.indexOf(event.target as HTMLButtonElement)
      const next = items[Math.max(0, Math.min(items.length - 1, i + steps[event.key]))]
      tabStop(list, next)
      next.focus()
    }
  }
  function paint() {
    const d = design(style.template)
    const data = result()
    if (!renderPaper(paper, fresh ? outline(data, job) : data, d.id, options.letter)) {
      paper.innerHTML = `<img alt="" src="${guide(d.id, options.letter)}">`
    }
    const note = job
      ? data.sections.map((s) => s.label).join(' · ')
      : options.letter
        ? say('Cover letter preview', 'Pratinjau surat lamaran')
        : t(d.description)
    $('.studio-caption', root).innerHTML =
      `<b>${job ? escape(named(job)) + ' · ' : ''}${d.name}</b><span>${escape(note)}</span>`
    for (const el of grid.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.styleId === d.id))
    for (const el of roles.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.job === (job?.slug ?? '')))
    tabStop(grid, grid.querySelector<HTMLElement>('[aria-pressed=true]'))
    tabStop(roles, job ? roles.querySelector<HTMLElement>('[aria-pressed=true]') : null)
    for (const el of paletteBox.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.swatch === style.color))
  }
  const colorsByName = [
    say('Blue', 'Biru'),
    say('Teal', 'Hijau kebiruan'),
    say('Berry', 'Merah beri'),
    say('Purple', 'Ungu'),
    say('Copper', 'Tembaga'),
    say('Navy', 'Biru tua'),
  ]
  function swatches() {
    const colors = [...new Set([design(style.template).accent ?? '#2c58c7', ...palette, style.color])]
    paletteBox.innerHTML = colors
      .map(
        (color, i) =>
          `<button aria-label="${i === 0 ? say('Template color', 'Warna templat') : (colorsByName[palette.indexOf(color)] ?? say('Current color', 'Warna saat ini'))}" data-swatch="${color}" style="--tone:${color}">${icon('check')}</button>`,
      )
      .join('')
  }
  const setDesign = (id: string) => {
    style.template = id
    if (!customColor) style.color = design(id).accent ?? '#2c58c7'
    swatches()
    paint()
  }
  function fill() {
    const q = input.value.trim().toLowerCase()
    const jobs = professions.filter(
      (j) =>
        (!filter.value || j.field === fields[Number(filter.value)]) &&
        [j.en, j.id, j.field.en, j.field.id].some((name) => name.toLowerCase().includes(q)),
    )
    roles.innerHTML =
      (jobs.length
        ? ''
        : `<p>${say('No matches. Try another title or start with general sections.', 'Tidak ada hasil. Coba jabatan lain atau gunakan bagian umum.')}</p>`) +
      jobs
        .map(
          (j) => `<button data-job="${j.slug}" aria-pressed="${job === j}">
      <img src="${guide(j.template)}" alt="" loading="lazy">
      <span><b>${named(j)}</b><small>${named(j.field)} · ${design(j.template).name}</small></span>${icon('check')}</button>`,
        )
        .join('') +
      `<button data-job="" aria-pressed="${!job}">${icon('page')}${say('Use general sections', 'Gunakan bagian umum')}${icon('check')}</button>`
    tabStop(roles, job ? roles.querySelector<HTMLElement>('[aria-pressed=true]') : null)
    roles.scrollTop = 0
  }
  function scrollToChoice(area: HTMLElement) {
    const selected = area.querySelector<HTMLElement>('[aria-pressed=true]')
    if (selected && (area !== roles || job)) area.scrollTop = selected.offsetTop - 4
  }
  function mode(jobs: boolean) {
    $('.studio-jobs', root).hidden = !jobs
    $('.studio-looks', root).hidden = jobs
    for (const el of root.querySelectorAll<HTMLElement>('[data-mode]'))
      el.setAttribute('aria-pressed', String((el.dataset.mode === 'jobs') === jobs))
    if (fresh) $('[data-adjust]', root).hidden = !jobs
    scrollToChoice(jobs ? roles : grid)
  }
  root.onclick = (e) => {
    const el = (e.target as Element).closest('button')
    if (!el) return
    const cmd = el.dataset
    if ('return' in cmd) {
      dialog.close()
      options.restore?.()
    } else if ('close' in cmd) dialog.close()
    else if ('finish' in cmd) options.finish(result())
    else if ('guided' in cmd)
      options.guide?.(
        result(),
        () => {
          attach()
          dialog.showModal()
          $('[data-guided]', root).focus()
        },
        job ? prompt(job) : undefined,
      )
    else if ('adjust' in cmd) {
      zoom(false)
      mode(false)
      $('[data-mode=looks]', root).focus()
    } else if (cmd.mode) mode(cmd.mode === 'jobs')
    else if ('job' in cmd) {
      job = professions.find((j) => j.slug === cmd.job)
      setDesign(job?.template ?? source.design.template)
    } else if (cmd.styleId) setDesign(cmd.styleId)
    else if (cmd.swatch) {
      style.color = cmd.swatch
      customColor = el !== paletteBox.firstElementChild
      paint()
    }
  }
  input.oninput = filter.onchange = fill
  face.value = style.font ?? ''
  face.onchange = () => {
    if (face.value) style.font = face.value as Resume['design']['font']
    else delete style.font
    paint()
  }
  attach()
  if (fresh) fill()
  if (job) setDesign(job.template)
  else {
    swatches()
    paint()
  }
  if (!dialog.open) dialog.showModal()
  mode(fresh)
  $('#dialog-title', root).focus({ preventScroll: true })
}
