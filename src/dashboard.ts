import { familySelect } from './specialty-filter'
import './dashboard.css'
import { $, all, escape, guide, icon } from './ui'
import { templates, isColumns } from './catalog'
import { t } from './locale'
import { hasLetter } from './backup'
import type { Draft, initialize } from './storage'

const root = $('#dashboard')
const lang = () => document.documentElement.lang
const first = ['classic', 'rail', 'signal', 'graduate', 'editorial', 'atlas']
const layouts = [
  ...first.map((id) => templates.find((t) => t.id === id)!),
  ...templates.filter((t) => !first.includes(t.id)),
]
export type View = 'all' | 'resumes' | 'letters'
function start(letters: boolean, welcome = false) {
  return `<div class="desk-actions">${letters ? '' : `<button class="ui-button ui-primary desk-new" data-action="new">${icon('plus')}New resume</button>`}
<button class="ui-button${letters ? ' ui-primary desk-new' : ''}" data-action="new-letter">${icon('email')}New cover letter</button>${letters || welcome ? '' : `<button class="ui-button" data-action="import-file">${icon('upload')}Import PDF or Word</button>`}</div>`
}

function paths() {
  return `<div class="desk-paths">
    ${(
      [
        ['guide', 'pencil', 'Guide me', 'Build a resume one question at a time'],
        ['studio', 'design', 'Template studio', 'Explore designs by profession'],
        ['profile', 'profile', 'My profile', 'Keep all your experience in one resume'],
        ['ai-tailor', 'spark', 'Tailor for a job', 'Match a copy to a job posting'],
      ] as const
    )
      .map(
        ([
          action,
          key,
          title,
          hint,
        ]) => `<button data-action="${action}" aria-haspopup="dialog" aria-labelledby="path-${action}" aria-describedby="hint-${action}">
    ${icon(key)}<span><b id="path-${action}">${title}</b><span id="hint-${action}">${hint}</span></span>${icon('next')}</button>`,
      )
      .join('')}
  </div>`
}

function cards(drafts: Draft[], letters: boolean, profile?: string) {
  const dates = new Intl.DateTimeFormat(lang(), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  return drafts
    .map((doc, index) => {
      const { data, updatedAt, id, trashed, sample, needsReview, tags, kind } = doc
      const asLetter = letters || !!kind
      const design = templates.find((t) => t.id === data.design.template) ?? templates[0]
      const letter = hasLetter(doc)
      const name = escape(data.name || t('My Resume'))
      const info = escape(
        [data.profile.fullName, asLetter ? data.letter?.subject : data.profile.role]
          .filter(Boolean)
          .join(' · '),
      )
      const attrs = `data-doc="${escape(id)}"`
      return `<article class="doc-row" aria-labelledby="desk-doc-${index}">
      <button class="doc-main" data-action="${trashed ? 'recover' : asLetter ? 'open-letter' : 'open-doc'}" ${attrs}>
        <span class="desk-page" data-look="${design.id}"><span class="paper-thumb" aria-hidden="true" data-index="${index}"><img alt="" src="${guide(design.id, asLetter)}" loading="lazy"></span><span class="layout-badge">${asLetter ? (kind ? 'Cover letter' : 'Matching letter') : design.name}</span></span>
        <span class="desk-name">${id === profile && !asLetter ? '<small class="desk-source">Source resume</small>' : ''}${sample ? '<small>Example</small>' : ''}<b id="desk-doc-${index}" translate="no">${name}</b>
          ${info && !sample && !needsReview ? `<span translate="no">${info}</span>` : ''}
          ${tags?.length ? `<span class="doc-tags" translate="no">${tags.map((tag) => `<em>${escape(tag)}</em>`).join('')}</span>` : ''}
          <time translate="no">${updatedAt <= 8640000000000000 ? dates.format(updatedAt) : '—'}</time>
          <span class="desk-open">${trashed ? 'Restore' : asLetter ? 'Open letter' : 'Open resume'}${icon('next')}</span>
        </span>
      </button>
      <div class="desk-row-actions">${
        trashed
          ? `<button class="ui-button ui-quiet" data-action="permanent" aria-describedby="desk-doc-${index}" ${attrs}>${icon('delete')}Delete permanently</button>`
          : `${kind ? `<button class="ui-button ui-quiet" data-action="copy" aria-describedby="desk-doc-${index}" ${attrs}>${icon('copy')}Duplicate</button>` : letters ? `<button class="ui-button ui-quiet" data-action="open-doc" aria-describedby="desk-doc-${index}" ${attrs}>${icon('page')}Open resume</button>` : `<button class="ui-button ui-quiet" data-action="open-letter" aria-describedby="desk-doc-${index}" ${attrs}>${icon('email')}${letter ? 'Cover letter' : 'Add cover letter'}</button>`}
        <button class="ui-button ui-quiet" data-action="doc-actions" aria-describedby="desk-doc-${index}" aria-haspopup="dialog" ${attrs}>${icon('more')}More</button>`
      }</div></article>`
    })
    .join('')
}

let resize: ResizeObserver | undefined
let pages: IntersectionObserver | undefined
export function disposeDashboard() {
  resize?.disconnect()
  pages?.disconnect()
  resize = pages = undefined
}
function display(drafts: Draft[], letters: boolean, profile?: string) {
  const grid = $('.desk-grid')
  grid.innerHTML = cards(drafts, letters, profile)
  // Avoid painting the whole library during search or on a narrow screen.
  pages?.disconnect()
  pages = new IntersectionObserver(
    (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        const host = target as HTMLElement
        const doc = drafts[Number(host.dataset.index)]
        if (doc.sample || doc.needsReview) continue
        void import('./paper-preview').then(
          ({ renderPaper }) => {
            if (host.isConnected) renderPaper(host, doc.data, doc.data.design.template, letters || !!doc.kind)
          },
          () => {
            /* Retain the layout guide when previews cannot load. */
          },
        )
      }
    },
    { root, rootMargin: '200px' },
  )
  for (const thumb of all('.paper-thumb', grid)) pages.observe(thumb)
}

function starter() {
  return `<section class="desk-templates" aria-labelledby="desk-layouts">
    <div class="desk-line"><h2 id="desk-layouts">Start with a template</h2>
      <div class="desk-scroll"><output aria-label="Matching templates"></output>
      <button class="ui-icon" data-scroll="earlier" aria-label="Previous layouts">${icon('back')}</button>
      <button class="ui-icon" data-scroll="later" aria-label="Next layouts">${icon('next')}</button></div>
    </div>
    <div class="layout-filters"><div class="layout-filter ui-tabs" role="group" aria-labelledby="desk-layouts"><button aria-pressed="true" data-columns="all">All templates</button><button aria-pressed="false" data-columns="one">One column</button><button aria-pressed="false" data-columns="two">Two columns</button></div>
    ${familySelect()}</div>
    <button class="ui-button desk-skip">Skip templates</button>
    <div class="desk-rail"></div></section>`
}
function layoutTiles(columns: string, family: string) {
  return layouts
    .filter((item) => !family || item.family === family)
    .filter((item) => columns === 'all' || isColumns(item.id) === (columns === 'two'))
    .map(
      ({
        id,
        name,
      }) => `<div class="desk-layout"><button data-action="select-template" data-template="${id}" aria-label="Start with ${name}" aria-description="${isColumns(id) ? 'Two columns' : 'One column'}">
        <span data-look="${id}"><img loading="lazy" src="${guide(id)}" alt=""></span><b>${name}${icon('next')}</b>
    </button><button class="ui-icon" data-action="inspect-layout" data-layout="${id}" aria-label="Preview ${name}" aria-haspopup="dialog">${icon('fit')}</button></div>`,
    )
    .join('')
}

export function dashboard(
  { drafts, warning, snapshot }: Awaited<ReturnType<typeof initialize>>,
  trash: boolean,
  legacy: boolean,
  view: View,
) {
  disposeDashboard()
  const count = drafts.filter((d) => d.trashed).length
  const hasResumes = drafts.some((d) => !d.trashed && !d.kind && !d.sample && !d.needsReview)
  const letters = !trash && view === 'letters'
  const visible = drafts.filter(
    (d) => d.trashed === trash && (trash || view === 'all' || (letters ? hasLetter(d) : !d.kind)),
  )
  const tags = [...new Set(visible.flatMap((d) => d.tags ?? []))].sort((a, b) => a.localeCompare(b, lang()))
  const tag = $<HTMLSelectElement>('#desk-tag')?.value || ''
  const title = trash ? 'Trash' : letters ? 'Cover letters' : view === 'resumes' ? 'Resumes' : 'My documents'
  const empty = !visible.length && !trash
  const restore = `<button class="ui-button ui-quiet" data-action="restore">${icon('reset')}Restore backup</button>`
  const search = $<HTMLInputElement>('#desk-search')?.value || ''
  const sort = $<HTMLSelectElement>('#desk-sort')?.value || 'recent'
  root.innerHTML = `<div class="desk-nav"><div class="desk-width">
    <a href="/" aria-label="ResumeSuper home"><img src="/mark.svg" width="34" height="34" alt=""><span translate="no">Resume<b>Super</b></span></a>
    <nav aria-label="Documents">
      <button class="ui-button ui-quiet" data-action="library" ${trash ? '' : 'aria-current="page"'}>${icon('library')}My documents</button>
      <button class="ui-button ui-quiet" data-action="saved-content" aria-haspopup="dialog">${icon('project')}Saved content</button>
      <button class="ui-button ui-quiet" data-action="trashed" ${trash ? 'aria-current="page"' : ''}>${icon('delete')}Trash${count ? `<span>${count}</span>` : ''}</button>
    </nav>
    <button class="ui-button ui-quiet" data-action="language" aria-label="Language">${icon('website')}<span>${lang().toUpperCase()}</span></button>
  </div></div>
  <div class="desk-width desk-body">
    ${trash ? '' : `<div class="desk-views ui-tabs" role="group" aria-label="Document type">${(['all', 'resumes', 'letters'] as const).map((tab) => `<button data-action="document-view" data-view="${tab}" aria-pressed="${tab === view}">${tab === 'all' ? 'All' : tab === 'letters' ? 'Cover letters' : 'Resumes'}</button>`).join('')}</div>`}
    ${warning ? `<div class="desk-alert" role="alert">${icon('warning')}<div>${escape(warning)}</div>${legacy ? '<button class="ui-button ui-quiet" data-action="legacy">Save original Phase 1 file</button>' : ''}<button class="ui-button ui-quiet" data-action="library">Try again</button></div>` : ''}
    ${
      empty
        ? `<div class="desk-welcome empty-list">
        <div>
          <h1 tabindex="-1">${letters ? 'Write a cover letter' : warning ? title : count ? 'Start a new resume' : 'Create your first resume'}</h1>
          <p>${letters ? (!hasResumes ? 'Start a letter on its own. You can add a matching letter to any resume you create later.' : 'Start with a blank letter or match a resume you’ve already written. You can download each one separately.') : count ? 'Your previous work is in Trash. You can restore it at any time.' : 'Start blank, import a file or answer a few questions with Guide me.'}</p>
          ${start(letters, true)}
          <div class="welcome-files">${letters ? `<button class="ui-button ui-quiet" data-action="new">${icon('plus')}New resume</button>` : `<button class="ui-button ui-quiet" data-action="import-file">${icon('upload')}Import PDF or Word</button>`}${restore}</div>
        </div><img class="desk-art" src="${letters ? guide('letter') : '/desk.svg'}" alt="">
      </div>${letters ? '' : paths() + starter()}`
        : `<div class="desk-line desk-title"><h1 tabindex="-1">${title}</h1>${trash ? '' : start(letters)}</div>${trash || letters ? '' : paths()}
        ${trash ? '<p>Open a document to restore it. Items stay here until you delete them permanently.</p>' : ''}
        ${
          visible.length === 1
            ? `<div class="desk-grid desk-single"></div>`
            : visible.length
              ? `<div class="desk-tools"><label><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="desk-search" type="search" placeholder="Search by title, name, job or tag" aria-label="Search documents" autocomplete="off"></label>
          ${tags.length ? `<select id="desk-tag" aria-label="Filter by tag"><option value="">All tags</option>${tags.map((tag) => `<option translate="no" value="${escape(tag)}">${escape(tag)}</option>`).join('')}</select>` : ''}
          <select id="desk-sort" aria-label="Sort documents"><option value="recent">Last edited</option><option value="name">Title A–Z</option><option value="reverse">Title Z–A</option><option value="old">Oldest first</option></select></div>
          <div class="desk-results" role="status"></div><div class="desk-grid"></div>`
              : `<div class="desk-none empty-list">${icon('delete')}Trash is empty.<button class="ui-button" data-action="library">Back to documents</button></div>`
        }`
    }
    <div class="desk-footer" tabindex="-1"><div>${icon('lock')}<span>${snapshot ? 'Stored in this browser. Back up your work before clearing site data or changing devices.' : 'Local saving is unavailable. Download an editable backup before leaving.'}</span></div>
      ${drafts.length && snapshot ? `<button class="ui-button ui-quiet" data-action="all-backups">${icon('download')}${warning ? 'Back up readable documents' : 'Back up all'}</button>` : ''}
      ${empty ? '' : restore}
      ${snapshot && (drafts.length || warning || snapshot.achievements) ? '<button class="ui-button ui-quiet" data-action="clear-local">Clear device</button>' : ''}
    </div>
  </div>`
  document.title = t(title) + ' | ResumeSuper'
  if (empty && !letters) {
    const rail = $('.desk-rail')
    $('.desk-skip').onclick = () => $('.desk-footer').focus()
    const prev = $<HTMLButtonElement>('[data-scroll=earlier]')
    const next = $<HTMLButtonElement>('[data-scroll=later]')
    const edges = () => {
      prev.disabled = rail.scrollLeft < 2
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2
    }
    rail.onscroll = edges
    prev.onclick = next.onclick = (e) => {
      if (rail.children.length < 2) return
      const step =
        rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left
      rail.scrollBy({
        left: (e.currentTarget === prev ? -1 : 1) * Math.max(1, Math.floor(rail.clientWidth / step)) * step,
      })
    }
    const families = $<HTMLSelectElement>('.family-select', root)
    families.onchange = () => filter($('[data-columns][aria-pressed=true]', root))
    function filter(button: HTMLElement) {
      for (const child of all('[data-columns]')) child.setAttribute('aria-pressed', String(child === button))
      rail.innerHTML = layoutTiles(button.dataset.columns!, families.value)
      $('.desk-scroll output').textContent = String(rail.childElementCount)
      rail.scrollLeft = 0
      edges()
    }
    for (const button of all('[data-columns]')) button.onclick = () => filter(button)
    filter($('[data-columns=all]'))
    resize = new ResizeObserver(edges)
    resize.observe(rail)
    requestAnimationFrame(edges)
    return
  }
  if (!visible.length) return
  if (visible.length === 1) return display(visible, letters, snapshot?.profile)
  const picker = $<HTMLSelectElement>('#desk-tag')
  if (picker && tags.includes(tag)) picker.value = tag
  const input = $<HTMLInputElement>('#desk-search')
  const order = $<HTMLSelectElement>('#desk-sort')
  input.value = search
  order.value = sort
  const update = () => {
    const query = input.value.trim().toLowerCase()
    const results = visible.filter(
      ({ data, sample, needsReview, tags = [] }) =>
        (!picker?.value || tags.includes(picker.value)) &&
        [
          data.name,
          ...tags,
          ...(sample || needsReview
            ? []
            : [data.profile.fullName, data.profile.role, data.letter?.subject ?? '']),
        ].some((s) => s.toLowerCase().includes(query)),
    )
    if (order.value === 'name' || order.value === 'reverse')
      results.sort((a, b) => a.data.name.localeCompare(b.data.name, lang(), { numeric: true }))
    if (order.value === 'old' || order.value === 'reverse') results.reverse()
    display(results, letters, snapshot?.profile)
    $('.desk-results').innerHTML = results.length
      ? `<span class="sr">Results</span><span class="sr"> ${results.length}</span>`
      : `<div class="desk-none">${icon('page')}No matching documents<button class="ui-button" type="button">Clear search</button></div>`
    if (!results.length)
      $('.desk-none button').onclick = () => {
        input.value = ''
        if (picker) picker.value = ''
        update()
        input.focus()
      }
  }
  if (picker) picker.onchange = update
  input.oninput = order.onchange = update
  update()
}
