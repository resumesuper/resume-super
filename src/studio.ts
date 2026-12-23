import { specialtySections } from './specialty'
import { notes } from './design-copy'
import { templates, templateId, isColumns } from './catalog'
import { collections, galleryDesigns } from './template-collections'
import { designOptions, isText, type Resume } from './model'
import { t } from './locale'
import { renderPaper } from './paper-preview'
import { professions, say, starterSections, type Profession } from './professions'
import { $, escape, guide, icon, projectPrompts } from './ui'
import { coachFields } from './ai-catalog'
import { mountAI } from './ai-panel'
import './studio.css'

type Options = {
  role?: string
  guide?: (draft: Resume, restore: () => void, prompt?: string) => void
  restore?: () => void
  letter?: boolean
  finish: (draft: Resume) => void
}
const fields = [...new Set(professions.map((job) => job.field))]
const palette = ['#2c58c7', '#006f65', '#8e395d', '#653d98', '#914924', '#172e46']
const named = (item: { en: string; id: string }) => say(item.en, item.id)
const prompt = (job: Profession) => say(job.ask, job.tanya)
const design = (id: string) => templates.find((x) => x.id === id) ?? templates[0]
const columnLabel = (two: boolean) =>
  two ? say('Two columns', 'Dua kolom') : say('One column', 'Satu kolom')

// Resolve common alternate titles locally before offering a remote request.
const aliases = new Map([
  ['software developer', 'software-engineer'],
  ['programmer', 'software-engineer'],
  ['pengembang perangkat lunak', 'software-engineer'],
  ['it help desk', 'support'],
  ['human resources', 'hr'],
  ['hrd', 'hr'],
  ['customer support', 'customer'],
  ['cs', 'customer'],
  ['office assistant', 'admin'],
  ['staf admin', 'admin'],
])
const searchKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/[-\s]+/g, ' ')
    .trim()

// Show instructional copy on a fresh page only. These objects never enter
// editing, storage or export. Existing work uses the read-only paper renderer.
export function outline(data: Resume, job?: Profession, hints = job) {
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
    if (s.kind === 'project' && projectPrompts[s.label]) {
      const [title, subtitle, location] = projectPrompts[s.label]
      item.title = t(title)
      item.subtitle = t(subtitle)
      if (location) item.location = t(location)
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
            : s.kind === 'work' && hints
              ? prompt(hints)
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
  // A related profession contributes only its section order and prompts.
  // The writer's title, search, font, color and template remain independent.
  let structure: Profession | undefined
  let stopAI: (() => void) | undefined
  const style = { ...source.design, template: templateId(source.design.template) }
  // Keep the original within reach while trying different styles. Swapping
  // designs should never move the card under a pointer or keyboard focus.
  const initial = design(job?.template ?? style.template)
  const designs = [initial, ...galleryDesigns.filter((d) => d.id !== initial.id)]
  let customColor = !fresh
  const roleLabel = say('Profession', 'Profesi')
  const designLabel = say('Design', 'Desain')
  const heading = say('Template studio', 'Studio templat')
  const back = say('Back', 'Kembali')
  const fontLabel = say('Font', 'Huruf')
  const colorLabel = say('Accent color', 'Warna aksen')
  const action = fresh
    ? say('Start writing', 'Mulai menulis')
    : options.letter === undefined
      ? say('Create application', 'Buat lamaran')
      : say('Apply design', 'Terapkan desain')
  root.innerHTML = `<header>${options.restore ? `<button class="ui-icon" data-return aria-label="${back}">${icon('back')}</button>` : icon('design')}<h2 id="dialog-title">${heading}</h2>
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
    <div class="studio-related"></div>
    </div>
    <div class="studio-looks">
      <div class="studio-personalize">
        <label><span>${say('Collection', 'Koleksi')} <span data-count></span></span>
        <select class="ui-input" data-collection>
          <option value="">${say('All designs', 'Semua desain')}</option>
          ${collections.map((c) => `<option value="${c.id}">${say(c.en, c.idLabel)}</option>`).join('')}
          ${options.letter ? '' : `<option value="one">${columnLabel(false)}</option><option value="two">${columnLabel(true)}</option>`}
        </select></label>
        <label>${fontLabel}<select class="ui-input" data-face>
          <option value="">${say('Default', 'Bawaan')}</option>
          ${Object.entries(designOptions.font)
            .map(([key, name]) => `<option value="${key}">${name}</option>`)
            .join('')}
        </select></label>
      </div>
      <div class="studio-colors"><span>${colorLabel}</span><div class="studio-palette"></div></div>
      <div class="studio-grid"></div>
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
    stopAI?.()
    stopAI = undefined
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
  const collection = $<HTMLSelectElement>('[data-collection]', root)
  const face = $<HTMLSelectElement>('[data-face]', root)
  const roles = $('.studio-roles', root)
  const related = $('.studio-related', root)
  const grid = $('.studio-grid', root)
  sheet.dataset.size = source.design.paper
  const paletteBox = $('.studio-palette', root)
  const result = (guided = false): Resume => {
    const start = structure ?? job
    if (!fresh || (guided && !start)) return { ...source, design: { ...style } }
    if (!start) {
      const family = design(style.template).family
      return {
        ...source,
        design: { ...style },
        sections: family ? specialtySections(family) : source.sections,
      }
    }
    return {
      ...source,
      design: { ...style },
      name: job ? named(job) : source.name,
      profile: { ...source.profile, role: job ? named(job) : source.profile.role },
      sections: starterSections(start),
    }
  }
  // Keep long lists a single Tab stop while preserving direct keyboard
  // access to every choice. Arrow keys move focus, Enter or Space picks.
  function tabStop(list: HTMLElement, chosen?: HTMLElement | null) {
    const items = list.querySelectorAll<HTMLElement>('button')
    const target = chosen ?? items[0]
    for (const el of items) el.tabIndex = el === target ? 0 : -1
  }
  for (const [list, label] of [
    [roles, roleLabel],
    [grid, designLabel],
    [paletteBox, colorLabel],
  ] as const) {
    list.setAttribute('role', 'group')
    list.setAttribute('aria-label', label)
    // A scrollable list can otherwise add its own, redundant Tab stop.
    list.tabIndex = -1
    list.onkeydown = (event) => {
      const stride = list === grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1
      const steps: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -stride,
        ArrowDown: stride,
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
  function showCollection() {
    const group = collections.find((c) => c.id === collection.value)
    const choices = group
      ? group.templates.map(design)
      : designs.filter((d) => !collection.value || isColumns(d.id) === (collection.value === 'two'))
    $('[data-count]', root).textContent = `(${choices.length})`
    grid.innerHTML = choices
      .map(
        (d) => `
      <button data-style-id="${d.id}" aria-pressed="${style.template === d.id}" style="--studio-accent:${d.accent ?? '#2c58c7'}" ${options.letter ? '' : `aria-description="${escape(t(notes[d.id]))}"`}>
        <span class="studio-sample"><img loading="lazy" alt="" src="${guide(d.id, options.letter)}"></span>
        <span class="studio-card-name"><span><b>${d.name}</b>${options.letter ? '' : `<small>${columnLabel(isColumns(d.id))}</small>`}</span>${icon('check')}</span>
      </button>`,
      )
      .join('')
    tabStop(grid, grid.querySelector<HTMLElement>('[aria-pressed=true]'))
    grid.scrollTop = 0
    scrollToChoice(grid)
  }
  function paint() {
    const d = design(style.template)
    const data = result()
    const start = structure ?? job
    if (!renderPaper(paper, fresh ? outline(data, job, start) : data, d.id, options.letter)) {
      paper.innerHTML = `<img alt="" src="${guide(d.id, options.letter)}">`
    }
    const note = start
      ? data.sections.map((s) => s.label).join(' · ')
      : options.letter
        ? say('Cover letter preview', 'Pratinjau surat lamaran')
        : t(notes[d.id])
    const title = structure
      ? say(named(structure) + ' sections', 'Bagian ' + named(structure))
      : job && named(job)
    $('.studio-caption', root).innerHTML =
      `<b>${title ? escape(title) + ' · ' : ''}${d.name}</b><span>${escape(note)}</span>`
    for (const el of grid.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.styleId === d.id))
    for (const el of roles.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(!structure && el.dataset.job === (job?.slug ?? '')))
    for (const el of related.querySelectorAll<HTMLElement>('[data-structure]'))
      el.setAttribute('aria-pressed', String(el.dataset.structure === structure?.slug))
    tabStop(grid, grid.querySelector<HTMLElement>('[aria-pressed=true]'))
    tabStop(roles, job ? roles.querySelector<HTMLElement>('[aria-pressed=true]') : null)
    for (const el of paletteBox.querySelectorAll<HTMLElement>('button'))
      el.setAttribute('aria-pressed', String(el.dataset.swatch === style.color))
    tabStop(paletteBox, paletteBox.querySelector<HTMLElement>('[aria-pressed=true]'))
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
  function suggest() {
    const id = document.documentElement.lang === 'id'
    stopAI = mountAI(related, {
      kind: 'professions',
      id,
      label: say('Suggest resume sections with AI', 'Cari saran bagian CV dengan AI'),
      fields: coachFields(id),
      onResult: ({ suggestions }, slot) => {
        if (!Array.isArray(suggestions) || !suggestions.length || suggestions.length > 2)
          throw new Error('Unexpected profession suggestions')
        const seen = new Set<string>()
        const choices = suggestions.map(({ id, reason }) => {
          const match = professions.find((j) => j.slug === id)
          if (!match || seen.has(id) || typeof reason !== 'string' || !reason.trim() || reason.length > 240)
            throw new Error('Unexpected profession suggestion')
          seen.add(id)
          const label = say('Use ' + named(match) + ' sections', 'Gunakan bagian ' + named(match))
          const order = starterSections(match)
            .map((s) => s.label)
            .join(' · ')
          return `<button class="ui-button" type="button" data-structure="${match.slug}" aria-pressed="${structure === match}">
            <span><b>${escape(label)}</b><small>${escape(reason)}</small><small>${escape(order)}</small></span>${icon('check')}</button>`
        })
        slot.innerHTML =
          `<p>${say('Choose a section order. Your title and design stay the same.', 'Pilih urutan bagian. Judul dan desain Anda tetap sama.')}</p>` +
          choices.join('')
      },
    })
  }
  function fill() {
    stopAI?.()
    stopAI = undefined
    const q = searchKey(input.value)
    const alias = aliases.get(q)
    const matches = professions.filter(
      (j) =>
        j.slug === alias || [j.en, j.id, j.field.en, j.field.id].some((name) => searchKey(name).includes(q)),
    )
    const jobs = matches.filter((j) => !filter.value || j.field === fields[Number(filter.value)])
    roles.innerHTML =
      (jobs.length
        ? ''
        : matches.length
          ? `<p>${say('No matches in this field. Try All fields.', 'Tidak ada hasil di bidang ini. Coba Semua bidang.')}</p>`
          : `<p>${say('No matches. Try another title or start with general sections.', 'Tidak ada hasil. Coba jabatan lain atau gunakan bagian umum.')}</p>`) +
      jobs
        .map(
          (j) => `<button data-job="${j.slug}" aria-pressed="${!structure && job === j}">
      <img src="${guide(j.template)}" alt="" loading="lazy">
      <span><b>${named(j)}</b><small>${named(j.field)} · ${design(j.template).name}</small></span>${icon('check')}</button>`,
        )
        .join('') +
      `<button data-job="" aria-pressed="${!structure && !job}">${icon('page')}${say('Use general sections', 'Gunakan bagian umum')}${icon('check')}</button>`
    if (fresh && q && !matches.length) suggest()
    tabStop(roles, job ? roles.querySelector<HTMLElement>('[aria-pressed=true]') : null)
    roles.scrollTop = 0
    $('.studio-jobs', root).scrollTop = 0
  }
  function scrollToChoice(area: HTMLElement) {
    const selected =
      area.querySelector<HTMLElement>('button:focus') ??
      (area === roles && !job ? null : area.querySelector<HTMLElement>('[aria-pressed=true]'))
    if (
      selected &&
      (selected.offsetTop < area.scrollTop ||
        selected.offsetTop + selected.offsetHeight > area.scrollTop + area.clientHeight)
    )
      area.scrollTop = selected.offsetTop - 6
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
        result(true),
        () => {
          attach()
          if (input.value) fill()
          dialog.showModal()
          $('[data-guided]', root).focus()
        },
        structure ? prompt(structure) : job ? prompt(job) : undefined,
      )
    else if ('adjust' in cmd) {
      zoom(false)
      mode(false)
      $('[data-mode=looks]', root).focus()
    } else if (cmd.mode) mode(cmd.mode === 'jobs')
    else if (cmd.structure) {
      structure = professions.find((j) => j.slug === cmd.structure)
      paint()
    } else if ('job' in cmd) {
      const keepDesign = structure && !cmd.job
      structure = undefined
      job = professions.find((j) => j.slug === cmd.job)
      if (keepDesign) return paint()
      const id = job?.template ?? templateId(source.design.template)
      if (!grid.querySelector(`[data-style-id="${id}"]`)) {
        collection.value = ''
        showCollection()
      }
      setDesign(id)
    } else if (cmd.styleId) setDesign(cmd.styleId)
    else if (cmd.swatch) {
      style.color = cmd.swatch
      customColor = el !== paletteBox.firstElementChild
      paint()
    }
  }
  input.oninput = filter.onchange = fill
  collection.onchange = showCollection
  face.value = style.font ?? ''
  face.onchange = () => {
    if (face.value) style.font = face.value as Resume['design']['font']
    else delete style.font
    paint()
  }
  attach()
  showCollection()
  if (fresh) fill()
  if (job) setDesign(job.template)
  else {
    swatches()
    paint()
  }
  mode(fresh)
  if (!dialog.open) dialog.showModal()
  // The heading labels the dialog. Give keyboard users the active choice
  // without summoning a phone keyboard before they choose to search.
  const start = fresh
    ? job
      ? $('[aria-pressed=true]', roles)
      : $('[data-mode=jobs]', root)
    : $('[aria-pressed=true]', grid)
  start.focus({ preventScroll: true })
}
