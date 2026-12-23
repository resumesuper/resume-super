import { preferences, save } from './template-preferences'
import type { Resume } from './model'
import { renderPaper } from './paper-preview'
import { t } from './locale'
import { portfolio, templates, templateId, type Design } from './catalog'
import { collections, specialities } from './template-collections'
import { notes, editions } from './design-copy'
import { $, guide, escape, icon } from './ui'
import './picker-v2.css'

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const columns = (d: Design) => (d.columns ? say('Two columns', 'Dua kolom') : say('One column', 'Satu kolom'))

// Every design accepts an optional portrait. Filter by its position relative
// to the byline, and separately by support for images on individual projects.
function portrait(id: string) {
  if (['graduate', 'folio', 'datum'].includes(id)) return 'above'
  if (
    [
      'studio',
      'duo',
      'focus',
      'pulse',
      'margin',
      'lecture',
      'relay',
      'trace',
      'commons',
      'canopy',
      'bridge',
      'tide',
      'mosaic',
      'atelier',
      'spade',
      'yard',
    ].includes(id)
  )
    return 'left'
  return 'right'
}

const heart =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 21 3.8 13C-2.2 6 6.7-1 12 5.8 17.3-1 26.2 6 20.2 13Z"/></svg>'

export function gallery(id: string, start = false, cover = false) {
  const current = templateId(id)
  const label = say('Find a template', 'Cari templat')
  const choices = (family: boolean) =>
    collections
      .filter((g) => specialities.some((s) => s.id === g.id) === family)
      .map((g) => `<option value="${g.id}">${say(g.en, g.idLabel)}</option>`)
      .join('')
  return `<div class="picker-filters">
    <div class="picker-search">
      <input class="ui-input" type="search" placeholder="${label}" aria-label="${label}" autocomplete="off" />
      ${start ? '' : `<button type="button" class="ui-button" data-action="style-studio" aria-label="Template studio" title="Template studio">${icon('design')}<span>Template studio</span></button>`}
    </div>
    <div class="picker-fields">
      <select class="ui-input family-select" aria-label="${say('Template field', 'Bidang templat')}">
        <option value="">${say('All fields', 'Semua bidang')}</option>
        <optgroup label="${say('By purpose', 'Menurut tujuan')}">${choices(false)}</optgroup>
        <optgroup label="${say('By field', 'Menurut bidang')}">${choices(true)}</optgroup>
      </select>
      ${
        cover
          ? ''
          : `<select class="ui-input" data-layout-filter aria-label="${say('Columns', 'Kolom')}">
        <option value="">${say('Columns', 'Kolom')}</option>
        <option value="one">${say('One column', 'Satu kolom')}</option>
        <option value="two">${say('Two columns', 'Dua kolom')}</option>
      </select>`
      }
      <select class="ui-input" data-photo-filter aria-label="${say('Photo options', 'Pilihan foto')}">
        <option value="">${say('Photos', 'Foto')}</option>
        <option value="left">${say('Photo left', 'Foto di kiri')}</option>
        <option value="above">${say('Photo above', 'Foto di atas')}</option>
        <option value="right">${say('Photo right', 'Foto di kanan')}</option>
        ${cover ? '' : `<option value="project">${say('Project images', 'Gambar proyek')}</option>`}
      </select>
    </div>
    <div class="picker-lists" role="group" aria-label="${say('Template lists', 'Daftar templat')}">
      <button type="button" data-list="all" aria-pressed="true">${say('All', 'Semua')}</button>
      <button type="button" data-list="favorites" aria-pressed="false">${heart}${say('Favorites', 'Favorit')}</button>
      <button type="button" data-list="recent" aria-pressed="false">${say('Recent', 'Terakhir')}</button>
      <span role="status"></span>
    </div>
  </div>
  <div class="template-browser">
    <div class="template-grid" role="group" tabindex="-1" aria-label="${say('Templates', 'Templat')}" aria-description="${say('Use the arrow keys to browse. Press Tab to reach the favorite button.', 'Gunakan tombol panah untuk menjelajah. Tekan Tab untuk membuka tombol favorit.')}">
      ${templates
        .map(
          (d) => `
        <div class="picker-item">
          <button type="button" class="template-card" data-action="${start ? 'select-template' : 'try-template'}" data-template="${d.id}" aria-label="${start ? 'Choose' : 'Preview'} ${d.name}" ${cover ? '' : `aria-description="${escape(notes[d.id])}"`} aria-pressed="${d.id === current}">
            <span class="picker-page" aria-hidden="true"><span class="paper-thumb" data-layout="${d.id}"><img loading="lazy" src="${guide(d.id, cover)}" alt=""></span></span>
            <span class="picker-name"><b translate="no">${d.name}</b>${cover ? '' : `<small>${columns(d)}</small>`}</span>
            ${d.id === current ? `<span class="picker-current">${icon('check')}</span>` : ''}
          </button>
          <button type="button" class="picker-favorite" aria-label="${say('Favorite', 'Favorit')} ${d.name}">${heart}</button>
        </div>`,
        )
        .join('')}
    </div>
    <div class="picker-empty" hidden>
      <b></b><p></p>
      <button type="button" class="ui-button">${say('Show all templates', 'Tampilkan semua templat')}</button>
    </div>
    <div class="template-sample">
      <div class="picker-sheet" aria-hidden="true"></div>
      <div class="picker-caption">
        <div><b translate="no"></b><p></p></div>
        <button type="button" class="ui-button ui-primary">${start ? say('Choose design', 'Pilih desain') : say('Open preview', 'Buka pratinjau')}${icon('next')}</button>
      </div>
    </div>
  </div>`
}

export function filterPicker(doc?: Resume, cover = false) {
  const root = $('.picker-filters')
  const family = $<HTMLSelectElement>('.family-select', root)
  const layout = root.querySelector<HTMLSelectElement>('[data-layout-filter]')
  const photo = $<HTMLSelectElement>('[data-photo-filter]', root)
  const query = $<HTMLInputElement>('input', root)
  const count = $('[role=status]', root)
  const grid = $('.template-grid')
  const sheet = $('.picker-sheet')
  const caption = $('.picker-caption')
  const empty = $('.picker-empty')
  const lists = [...root.querySelectorAll<HTMLButtonElement>('[data-list]')]
  const favorites = new Set(preferences('favorites'))
  const recent = preferences('recent')
  let list = 'all'
  const items = [...grid.querySelectorAll<HTMLElement>('.picker-item')].map((el, index) => {
    const design = templates[index]
    const hint = editions.find((e) => e.id === design.id)
    const terms = [design.name, t(notes[design.id]), hint && say(hint.cue, hint.cueId)]
      .join(' ')
      .toLowerCase()
    const card = $<HTMLButtonElement>('.template-card', el)
    const favorite = $<HTMLButtonElement>('.picker-favorite', el)
    const thumb = $('.paper-thumb', el)
    return { el, design, terms, card, favorite, thumb }
  })
  type Item = (typeof items)[number]
  let ordered = items
  let matches: Item[] = []
  let active: Item | undefined
  let focus: Item | undefined

  function tabStop(item?: Item) {
    if (focus) focus.card.tabIndex = focus.favorite.tabIndex = -1
    focus = item
    if (focus) focus.card.tabIndex = focus.favorite.tabIndex = 0
  }
  function show(item?: Item) {
    if (active === item) return
    active = item
    if (!item) {
      sheet.replaceChildren()
      return
    }
    preview(item)
    sheet.replaceChildren(item.thumb.cloneNode(true))
    $('b', caption).textContent = item.design.name
    $('p', caption).textContent = cover ? '' : t(notes[item.design.id])
    grid.querySelector('.showing')?.classList.remove('showing')
    item.el.classList.add('showing')
  }
  $('button', caption).onclick = () => active?.card.click()

  // Personal thumbnails are prepared only when visible, focused or previewed.
  function preview({ thumb, design }: Item) {
    if (doc && !thumb.querySelector('.paper-preview')) renderPaper(thumb, doc, design.id, cover)
  }
  if (doc) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          preview(items.find((i) => i.el === target)!)
          observer.unobserve(target)
        }
    })
    items.forEach((item) => observer.observe(item.el))
    const dialog = grid.closest('dialog')!
    const cleanup = new MutationObserver(() => {
      if (dialog.open && grid.isConnected) return
      observer.disconnect()
      cleanup.disconnect()
    })
    cleanup.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] })
  }

  function update() {
    const group = collections.find((c) => c.id === family.value)
    const phrase = query.value.trim().toLowerCase()
    matches = ordered.filter(({ design: d, terms, el }) => {
      el.hidden = !!(
        (list === 'favorites' && !favorites.has(d.id)) ||
        (list === 'recent' && !recent.includes(d.id)) ||
        (group && !group.templates.includes(d.id)) ||
        (layout?.value && !!d.columns !== (layout.value === 'two')) ||
        (photo.value && (photo.value === 'project' ? !portfolio(d.id) : portrait(d.id) !== photo.value)) ||
        (phrase && !terms.includes(phrase))
      )
      return !el.hidden
    })
    const target =
      list === 'all'
        ? (matches.find((i) => i.card.getAttribute('aria-pressed') === 'true') ?? matches[0])
        : matches[0]
    tabStop(target)
    show(target)
    const total = matches.length
    count.textContent = total
      ? total + say(total === 1 ? ' template' : ' templates', ' templat')
      : say('No matches', 'Tidak ada hasil')
    grid.hidden = !total
    caption.hidden = !total
    empty.hidden = !!total
    // Keep the current design in view even near the end of a long catalog.
    grid.scrollTop = target ? target.el.offsetTop - 16 : 0
    if (!total) {
      const noStars = list === 'favorites' && !favorites.size
      const noRecent = list === 'recent' && !recent.length
      $('b', empty).textContent = noStars
        ? say('No favorites yet', 'Belum ada favorit')
        : noRecent
          ? say('No recent templates', 'Belum ada templat terbaru')
          : count.textContent
      $('p', empty).textContent = noStars
        ? say(
            'Select the heart on a template to save it here.',
            'Pilih ikon hati pada templat untuk menyimpannya di sini.',
          )
        : noRecent
          ? say(
              'Designs you open here will appear in this list.',
              'Desain yang Anda buka di sini akan muncul dalam daftar ini.',
            )
          : say('Try another term or change the filters.', 'Coba kata lain atau ubah filter.')
    }
  }
  function selectList(button: HTMLButtonElement) {
    list = button.dataset.list!
    for (const option of lists) option.setAttribute('aria-pressed', String(option === button))
    // Use actual DOM order so visual and keyboard order never disagree.
    const order =
      list === 'recent'
        ? [...items].sort((a, b) => recent.indexOf(a.design.id) - recent.indexOf(b.design.id))
        : items
    if (ordered !== order) {
      ordered = order
      grid.append(...ordered.map((item) => item.el))
    }
    update()
  }
  for (const button of lists) button.onclick = () => selectList(button)
  $('button', empty).onclick = () => {
    family.value = photo.value = query.value = ''
    if (layout) layout.value = ''
    selectList(lists[0])
    query.focus()
  }
  query.oninput = family.onchange = photo.onchange = update
  if (layout) layout.onchange = update

  function favoriteState(item: Item) {
    const saved = favorites.has(item.design.id)
    item.favorite.setAttribute('aria-pressed', String(saved))
    item.favorite.title = saved
      ? say('Remove from favorites', 'Hapus dari favorit')
      : say('Add to favorites', 'Tambahkan ke favorit')
  }
  for (const item of items) {
    favoriteState(item)
    item.card.tabIndex = item.favorite.tabIndex = -1
    item.el.onpointermove = () => show(item)
    item.el.addEventListener('focusin', () => {
      tabStop(item)
      show(item)
    })
    item.card.onclick = () => {
      const id = item.design.id
      save('recent', [id, ...recent.filter((other) => other !== id)].slice(0, 12))
    }
    item.favorite.onclick = () => {
      const id = item.design.id
      if (favorites.has(id)) favorites.delete(id)
      else favorites.add(id)
      save('favorites', [...favorites])
      favoriteState(item)
      if (list === 'favorites') {
        const before = matches.indexOf(item)
        update()
        const next = matches[before] ?? matches.at(-1)
        ;(next?.favorite ?? lists[1]).focus()
      }
    }
  }
  grid.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !focus) return
    const stride = getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -stride,
      ArrowDown: stride,
      Home: -Infinity,
      End: Infinity,
    }
    if (!Object.hasOwn(steps, event.key)) return
    event.preventDefault()
    const target =
      matches[Math.max(0, Math.min(matches.length - 1, matches.indexOf(focus) + steps[event.key]))]
    if (target) (event.target === focus.favorite ? target.favorite : target.card).focus()
  }
  update()
}
