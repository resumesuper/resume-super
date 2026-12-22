import { symbols as illustrations, introductions } from './specialties'
import { notes, editions } from '../design-copy'
import { descriptions } from '../template-id'
import { initHero } from './hero'
import { templateLink, type IndustryChoice } from './industries'
import { collections, galleryDesigns as templates } from '../template-collections'
import { initComparison } from './compare'
import { isColumns } from '../catalog'

// Short cues sit next to the paper. The full design notes are in the preview.
const cues: Record<string, [string, string]> = {
  ...Object.fromEntries(editions.map((t) => [t.id, [t.cue, t.cueId] as [string, string]])),
  muse: ['Fashion design', 'Desain busana'],
  mono: ['Brand identity', 'Identitas merek'],
  bloom: ['Illustration', 'Ilustrasi'],
  frame: ['Editorial photography', 'Fotografi editorial'],
  neo: ['Type design', 'Desain huruf'],
  forma: ['Architecture', 'Arsitektur'],
  reel: ['Film credits', 'Kredit film'],
  'canvas-pro': ['Project images', 'Gambar proyek'],
  play: ['Motion design', 'Desain gerak'],
  signature: ['Copywriting', 'Penulisan iklan'],
  studio: ['Portrait and portfolio', 'Foto dan portofolio'],
  director: ['Leadership roles', 'Posisi pimpinan'],
  poster: ['Graphic design', 'Desain grafis'],
  venture: ['Business highlights', 'Pencapaian bisnis'],
  graduate: ['Education and projects', 'Pendidikan dan proyek'],
  canvas: ['Creative projects', 'Proyek kreatif'],
  circuit: ['IT certifications', 'Sertifikasi TI'],
  folio: ['Formal applications', 'Lamaran formal'],
  signal: ['Art direction', 'Pengarah seni'],
  atlas: ['Technical skills', 'Keahlian teknis'],
  focus: ['Photography', 'Fotografi'],
  rail: ['Skills at a glance', 'Ringkasan keahlian'],
  classic: ['Simple and versatile', 'Ringkas dan serbaguna'],
  compact: ['Long work histories', 'Pengalaman panjang'],
  editorial: ['Writing and editing', 'Penulisan dan penyuntingan'],
  ledger: ['Career timeline', 'Linimasa karier'],
  journal: ['Teaching and writing', 'Mengajar dan menulis'],
  duo: ['Work and credentials', 'Pekerjaan dan kualifikasi'],
  counsel: ['Legal experience', 'Pengalaman di bidang hukum'],
  balance: ['Finance and accounting', 'Keuangan dan akuntansi'],
  stack: ['Software projects', 'Proyek perangkat lunak'],
  rounds: ['Clinical rotations', 'Rotasi klinis'],
  pulse: ['Nursing credentials', 'Kualifikasi keperawatan'],
  scholar: ['Teaching experience', 'Pengalaman mengajar'],
  thesis: ['Research and publications', 'Riset dan publikasi'],
  path: ['Internships', 'Magang'],
  field: ['Engineering and trades', 'Teknik dan keterampilan'],
  horizon: ['Sales and marketing', 'Penjualan dan pemasaran'],
  dispatch: ['Operations and logistics', 'Operasional dan logistik'],
  host: ['Hospitality roles', 'Bidang perhotelan'],
}
const symbols: Record<string, string> = {
  first: 'M2 9l10-5 10 5-10 5L2 9ZM6 11v6q6 4 12 0v-6M22 9v7',
  creative: 'M4 20 6 9l8-4 5 5-4 8-11 2Zm0 0 7-7m3-8 3-3 5 5-3 3m-7.5 1a1.5 1.5 0 1 0 .1 0Z',
  formal: 'M3 7h18v13H3zM8 7V4h8v3M3 12q9 3 18 0m-9 0v3',
  technical: 'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
}
export function initGallery() {
  const gallery = document.querySelector<HTMLElement>('#gallery')!
  const dialog = document.querySelector<HTMLDialogElement>('#preview')!
  const previous = document.querySelector<HTMLButtonElement>('#templates [data-previous]')!
  const next = document.querySelector<HTMLButtonElement>('#templates [data-next]')!
  let compare: ReturnType<typeof initComparison> | undefined
  let industry: IndustryChoice | undefined
  const cards = templates.map(({ name, id, accent }, index) => {
    const item = document.createElement('li')
    item.style.setProperty('--paper-ink', accent ?? '#2c58c7')
    item.innerHTML = `<h3>${name}</h3><p></p>
       <button aria-haspopup="dialog">
         <span class="gallery-sheet"><img width="794" height="1123" alt=""></span>
         <svg aria-hidden="true"><use href="#zoom"/></svg>
       </button>
       <a class="ui-button" href="/editor/?template=${id}"><span></span><svg aria-hidden="true"><use href="#arrow"/></svg></a>`
    item.querySelector('button')!.onclick = () => {
      paired = false
      industry = undefined
      choices = filtered
      preview(index)
      dialog.showModal()
    }
    gallery.append(item)
    return item
  })

  // Keep full-page images off the critical path, including on narrow phones.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          const card = entry.target as HTMLLIElement
          card.querySelector('img')!.src = image(cards.indexOf(card))
          observer.unobserve(card)
        }
    },
    { rootMargin: '80px 200px' },
  )
  cards.forEach((card) => observer.observe(card))
  const image = (i: number) => '/previews/' + templates[i].id + '.webp'
  const range = document.querySelector('.range')!
  const indices = cards.map((_, i) => i)
  let filtered = indices
  let choices = filtered
  const layout = document.querySelector<HTMLSelectElement>('.gallery-layout')!
  const grid = document.querySelector<HTMLButtonElement>('.grid-toggle')!
  const groups = document.querySelector<HTMLElement>('.filters')!
  const all = groups.querySelector('button')!
  const fields = groups.querySelector<HTMLButtonElement>('.more-fields')!
  fields.onclick = () =>
    fields.setAttribute('aria-expanded', String(fields.getAttribute('aria-expanded') !== 'true'))
  let selected = all
  const shelf = document.querySelector<HTMLElement>('.specialties')!
  const section = document.querySelector<HTMLElement>('#templates')!
  function intro() {
    const key = selected.dataset.filter!
    const copy = introductions[key]
    section.toggleAttribute('data-field', !!copy)
    if (!copy) return
    const isID = document.documentElement.lang === 'id'
    const group = collections.find((c) => c.id === key)!
    section.querySelector('h2 .field-intro')!.textContent = isID
      ? 'CV ' + group.idLabel
      : group.en + (key === 'academic' || key === 'international' ? ' CVs' : ' resumes')
    section.querySelector('p.field-intro')!.textContent = copy[isID ? 1 : 0]
  }
  const filters = [
    all,
    ...collections.map(({ id, en, idLabel }) => {
      const button = document.createElement('button')
      const art = illustrations[id]
      const icon = art
        ? `<svg aria-hidden="true" viewBox="0 0 44 44">${art}</svg>`
        : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[id]}"/></svg>`
      button.innerHTML = icon + `<span data-id="${idLabel}">${en}</span>`
      button.dataset.filter = id
      button.setAttribute('aria-pressed', 'false')
      if (art) shelf.append(button)
      else fields.before(button)
      return button
    }),
  ]
  function interval() {
    return filtered.length > 1
      ? cards[filtered[1]].offsetLeft - cards[filtered[0]].offsetLeft
      : gallery.clientWidth
  }
  const position = (width: number) => Math.max(0, Math.round(gallery.scrollLeft / width))
  const pageSize = (width: number) => Math.max(1, Math.round(gallery.clientWidth / width))
  const step = () => interval() * pageSize(interval())
  function updateArrows() {
    const count = filtered.length
    if (gallery.classList.contains('expanded') || count === 1) {
      previous.hidden = next.hidden = true
      range.textContent =
        document.documentElement.lang === 'id'
          ? count + ' templat'
          : count + (count === 1 ? ' template' : ' templates')
      return
    }
    const width = interval()
    if (!width) return
    const first = position(width)
    const last = Math.min(first + pageSize(width), filtered.length)
    const single = first + 1 === last
    const label = (single ? last : first + 1 + '–' + last) + ' / ' + filtered.length
    previous.hidden = next.hidden = false
    if (range.textContent !== label) range.textContent = label
    previous.disabled = gallery.scrollLeft <= 2
    next.disabled = gallery.scrollWidth - gallery.clientWidth - gallery.scrollLeft <= 2
  }
  function filter(button: HTMLButtonElement) {
    selected = button
    if (shelf.contains(document.activeElement) && fields.offsetWidth) fields.focus()
    fields.setAttribute('aria-expanded', 'false')
    intro()
    for (const control of filters) control.setAttribute('aria-pressed', String(control === button))
    const group = collections.find((c) => c.id === button.dataset.filter)
    // Keep the visible order, keyboard order and enlarged previews together.
    const order = group ? group.templates.map((id) => templates.findIndex((t) => t.id === id)) : indices
    filtered = order.filter(
      (i) => layout.value === 'all' || isColumns(templates[i].id) === (layout.value === 'columns'),
    )
    gallery.replaceChildren(...filtered.map((i) => cards[i]))
    gallery.scrollTo({ left: 0, behavior: 'instant' })
    updateArrows()
    settle(gallery)
  }
  grid.onclick = () => {
    const expanded = gallery.classList.toggle('expanded')
    grid.setAttribute('aria-expanded', String(expanded))
    gallery.scrollTo({ left: 0, behavior: 'instant' })
    updateArrows()
    settle(gallery)
  }
  const linked = (id: string) => id === 'creative' || Object.hasOwn(illustrations, id)
  for (const button of filters)
    button.onclick = () => {
      filter(button)
      const key = button.dataset.filter!
      if (linked(key) || linked(location.hash.slice(1)))
        history.replaceState(history.state, '', linked(key) ? '#' + key : '#templates')
    }
  layout.onchange = () => filter(selected)
  function followCollection() {
    const key = location.hash.slice(1)
    if (key !== 'templates' && !linked(key)) return
    layout.value = 'all'
    filter(filters.find((button) => button.dataset.filter === key) ?? all)
    if (illustrations[key]) section.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#creative"],a[href="#templates"]'))
    link.onclick = () => {
      if (link.hash === location.hash) followCollection()
    }
  window.addEventListener('hashchange', followCollection)
  followCollection()
  previous.onclick = () => gallery.scrollBy({ left: -step() })
  next.onclick = () => gallery.scrollBy({ left: step() })
  function compareFrom(i: number, options: number[], choice?: IndustryChoice) {
    // Prefer a contrasting layout in the current selection. One result can
    // still be compared with a design from the wider collection.
    const pool = options.length > 1 ? options : indices
    const start = pool.indexOf(i)
    const rest = [...pool.slice(start + 1), ...pool.slice(0, start)]
    const first = templates[i].id
    const other = rest.find((j) => isColumns(first) !== isColumns(templates[j].id)) ?? rest[0]
    compare ??= initComparison()
    compare(first, templates[other].id, choice)
  }
  document.querySelector<HTMLButtonElement>('.gallery-intro .compare-trigger')!.onclick = () =>
    compareFrom(filtered[position(interval())] ?? filtered[0], filtered)
  gallery.addEventListener('scroll', updateArrows)
  gallery.addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement
    // Check after the browser has positioned the fragment and scrolled for Tab.
    requestAnimationFrame(() => {
      if (!target.matches(':focus-visible')) return
      const bounds = gallery.getBoundingClientRect()
      const card = target.closest('li')
      if (!card) return
      const rect = card.getBoundingClientRect()
      const control = target.getBoundingClientRect()
      const obscured =
        control.top < document.querySelector('header')!.getBoundingClientRect().bottom + 6 ||
        control.bottom > innerHeight - 6
      if (obscured || rect.left < bounds.left || rect.right > bounds.right)
        target.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' })
    })
  })
  new ResizeObserver(updateArrows).observe(gallery)
  updateArrows()

  const frame = dialog.querySelector<HTMLElement>('.paper-frame')!
  const zoom = dialog.querySelector<HTMLButtonElement>('.zoom')!
  function setZoom(active: boolean) {
    zoom.setAttribute('aria-pressed', String(active))
    frame.classList.toggle('zoomed', active)
    frame.scrollTo(0, 0)
  }
  zoom.onclick = () => setZoom(!frame.classList.contains('zoomed'))
  let paired = false
  let current = 0
  const openLetters = document.querySelector<HTMLAnchorElement>('#letters a')!
  const link = dialog.querySelector('a')!
  const actionLabel = link.querySelector('span')!
  const useTemplate = actionLabel.dataset.en ?? actionLabel.textContent!
  const comparePreview = dialog.querySelector<HTMLButtonElement>('.compare-trigger')!
  comparePreview.onclick = () => compareFrom(current, choices, industry)
  function preview(i: number) {
    comparePreview.hidden = paired
    current = i
    const { id, name } = templates[current]
    setZoom(false)
    const title = dialog.querySelector('h3')!
    const imageTag = dialog.querySelector('img')!
    const description = dialog.querySelector('p')!
    const isID = document.documentElement.lang === 'id'
    const letter = paired && i === 1
    actionLabel.textContent = letter ? openLetters.textContent : isID ? actionLabel.dataset.id! : useTemplate
    if (paired) {
      title.textContent = letter ? (isID ? 'Surat lamaran' : 'Cover letter') : isID ? 'CV' : 'Resume'
      imageTag.src = letter ? '/previews/letter.webp' : '/previews/rail.webp'
      description.textContent = isID
        ? 'Contoh CV dan surat lamaran Olivia dengan templat Rail.'
        : 'Olivia’s application for North Bay Transit, using Rail.'
      imageTag.alt = letter
        ? isID
          ? 'Olivia bercerita tentang pengujian peta rute baru bersama penumpang di halte bus.'
          : 'Olivia describes testing a new route map with commuters at their bus stop.'
        : isID
          ? 'CV Olivia Bennett dengan pendidikan desain, proyek peta, dan pengalaman sebagai relawan.'
          : 'Olivia Bennett’s design education, transit map project and volunteer work.'
      link.href = letter ? openLetters.getAttribute('href')! : '/editor/?template=rail'
    } else {
      title.textContent = name
      imageTag.alt = ''
      imageTag.src = image(current)
      description.textContent = isID ? descriptions[id] : notes[id]
      link.href = templateLink(id, industry)
    }
    for (const direction of ['previous', 'next']) {
      const control = dialog.querySelector<HTMLButtonElement>('[data-' + direction + ']')!
      control.hidden = choices.length === 1
      const previous = direction === 'previous'
      const label = paired ? (isID ? 'Dokumen' : 'document') : isID ? 'Desain' : 'design'
      control.setAttribute(
        'aria-label',
        isID
          ? label + (previous ? ' sebelumnya' : ' berikutnya')
          : (previous ? 'Previous ' : 'Next ') + label,
      )
    }
  }
  document.querySelector<HTMLButtonElement>('.read-pair')!.onclick = () => {
    paired = true
    choices = [0, 1]
    preview(1)
    dialog.showModal()
  }
  function advance(delta: number) {
    preview(choices[(choices.indexOf(current) + delta + choices.length) % choices.length])
  }
  dialog.querySelector<HTMLButtonElement>('[data-previous]')!.onclick = () => advance(-1)
  dialog.querySelector<HTMLButtonElement>('[data-next]')!.onclick = () => advance(1)
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
  dialog.onkeydown = (e) => {
    if (e.target === frame && frame.classList.contains('zoomed')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      advance(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  function showTemplate(template: string, choice?: IndustryChoice) {
    paired = false
    industry = choice
    choices = indices
    preview(templates.findIndex((item) => item.id === template))
    dialog.showModal()
  }
  const hero = initHero(showTemplate)
  function display(language: 'en' | 'id') {
    hero(language)
    if (dialog.open) preview(current)
    intro()
    updateArrows()
    const id = language === 'id'
    cards.forEach((card, i) => {
      const template = templates[i]
      card
        .querySelector('button')!
        .setAttribute('aria-label', (id ? 'Pratinjau ' : 'Preview ') + template.name)
      card.querySelector('p')!.textContent = cues[template.id][id ? 1 : 0]
      card.querySelector('a span')!.textContent = (id ? 'Pakai ' : 'Use ') + template.name
    })
  }
  return { showTemplate, display }
}

function settle(element: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  element.animate(
    [
      { opacity: 0.65, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 210, easing: 'ease-out' },
  )
}
