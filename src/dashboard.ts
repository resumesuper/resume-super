import './dashboard.css'
import { $, choice, escape, icon } from './ui'
import { templates } from './catalog'
import { t } from './locale'
import type { Draft, initialize } from './storage'

const root = $('#dashboard')
const lang = () => document.documentElement.lang
const first = ['classic', 'rail', 'signal', 'graduate', 'editorial', 'atlas']
const layouts = [
  ...first.map((id) => templates.find((t) => t.id === id)!),
  ...templates.filter((t) => !first.includes(t.id)),
]
const start = `<div class="desk-actions"><button class="desk-new" data-action="new">${icon('plus')}New resume</button>
<button data-action="import-file">${icon('upload')}Import PDF or Word</button></div>`

export function documentActions(doc: Draft) {
  const attrs = `data-doc="${escape(doc.id)}"`
  return (
    `<p translate="no">${escape(doc.data.name)}</p>` +
    choice('rename-doc', 'pencil', 'Rename resume', attrs) +
    choice('copy', 'copy', 'Tailor a copy', attrs) +
    choice('doc-backup', 'download', 'Download editable backup', attrs) +
    choice('trash', 'delete', 'Move to Trash', attrs)
  )
}

function cards(drafts: Draft[]) {
  const dates = new Intl.DateTimeFormat(lang(), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  return drafts
    .map(({ data, updatedAt, id, trashed, sample, needsReview }, index) => {
      const design = templates.find((t) => t.id === data.design.template) ?? templates[0]
      const letter = data.letter && Object.values(data.letter).some((value) => value.trim())
      const name = escape(data.name || t('My Resume'))
      const info = escape([data.profile.fullName, data.profile.role].filter(Boolean).join(' · '))
      const attrs = `data-doc="${escape(id)}"`
      return `<article class="doc-row" aria-labelledby="desk-doc-${index}">
      <button class="doc-main" data-action="${trashed ? 'recover' : 'open-doc'}" ${attrs}>
        <span class="desk-page" data-look="${design.id}"><img alt="" src="/layouts/${design.id}.svg" loading="lazy"><span>${design.name}</span></span>
        <span class="desk-name">${sample ? '<small>Example</small>' : ''}<b id="desk-doc-${index}" translate="no">${name}</b>
          ${info && !sample && !needsReview ? `<span translate="no">${info}</span>` : ''}
          <time translate="no">${updatedAt <= 8640000000000000 ? dates.format(updatedAt) : '—'}</time>
          <span class="desk-open">${trashed ? 'Restore' : 'Open resume'}${icon('next')}</span>
        </span>
      </button>
      <div class="desk-row-actions">${
        trashed
          ? `<button data-action="permanent" aria-describedby="desk-doc-${index}" ${attrs}>${icon('delete')}Delete permanently</button>`
          : `<button data-action="open-letter" aria-describedby="desk-doc-${index}" ${attrs}>${icon('email')}${letter ? 'Cover letter' : 'Add cover letter'}</button>
        <button data-action="doc-actions" aria-describedby="desk-doc-${index}" aria-haspopup="dialog" ${attrs}>${icon('more')}More</button>`
      }</div></article>`
    })
    .join('')
}

function starter() {
  return `<section class="desk-templates" aria-labelledby="desk-layouts">
    <div class="desk-line"><h2 id="desk-layouts">Start with a template</h2>
      <div class="desk-scroll"><button data-scroll="earlier" aria-label="Previous layouts">${icon('back')}</button>
      <button data-scroll="later" aria-label="Next layouts">${icon('next')}</button></div>
    </div>
    <div class="desk-rail">${layouts
      .map(
        ({
          id,
          name,
          description,
        }) => `<button data-action="select-template" data-template="${id}" aria-label="Start with ${name}" aria-description="${escape(description)}">
        <span data-look="${id}"><img loading="lazy" src="/layouts/${id}.svg" alt=""></span><b>${name}${icon('next')}</b>
    </button>`,
      )
      .join('')}</div>
  </section>`
}

export function dashboard(
  { drafts, warning, snapshot }: Awaited<ReturnType<typeof initialize>>,
  trash: boolean,
  legacy: boolean,
) {
  const count = drafts.filter((d) => d.trashed).length
  const visible = drafts.filter((d) => d.trashed === trash)
  const empty = !visible.length && !trash
  const restore = `<button data-action="restore">${icon('reset')}Restore backup</button>`
  const search = $<HTMLInputElement>('#desk-search')?.value || ''
  const sort = $<HTMLSelectElement>('#desk-sort')?.value || 'recent'
  root.innerHTML = `<div class="desk-nav"><div class="desk-width">
    <a href="/" aria-label="ResumeSuper home"><img src="/mark.svg" width="34" height="34" alt="">ResumeSuper</a>
    <nav aria-label="Documents">
      <button data-action="library" ${trash ? '' : 'aria-current="page"'}>${icon('library')}My resumes</button>
      <button data-action="trashed" ${trash ? 'aria-current="page"' : ''}>${icon('delete')}Trash${count ? `<span>${count}</span>` : ''}</button>
    </nav>
    <button data-action="language" aria-label="Language">${icon('website')}<span>${lang().toUpperCase()}</span></button>
  </div></div>
  <div class="desk-width desk-body">
    ${warning ? `<div class="desk-alert" role="alert">${icon('warning')}<div>${escape(warning)}</div>${legacy ? '<button data-action="legacy">Save original Phase 1 file</button>' : ''}<button data-action="library">Try again</button></div>` : ''}
    ${
      empty
        ? `<div class="desk-welcome empty-list">
        <div>
          <h1 tabindex="-1">${warning ? 'My resumes' : count ? 'Start a new resume' : 'Create your first resume'}</h1>
          <p>${count ? 'Your previous work is in Trash. You can restore it at any time.' : 'Start with a blank page or bring your own file. You can change the design as you write.'}</p>
          ${start}
          ${restore}
        </div><img class="desk-art" src="/desk.svg" alt="">
      </div>${starter()}`
        : `<div class="desk-line desk-title"><h1 tabindex="-1">${trash ? 'Trash' : 'My resumes'}</h1>${trash ? '' : start}</div>
        ${trash ? '<p>Open a resume to restore it. Items stay here until you delete them permanently.</p>' : ''}
        ${
          visible.length === 1
            ? `<div class="desk-grid desk-single">${cards(visible)}</div>`
            : visible.length
              ? `<div class="desk-tools"><label><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="desk-search" type="search" placeholder="Search by title, name or job" aria-label="Search resumes" autocomplete="off"></label>
          <select id="desk-sort" aria-label="Sort resumes"><option value="recent">Last edited</option><option value="name">Title A–Z</option><option value="old">Oldest first</option></select></div>
          <div class="desk-results" role="status"></div><div class="desk-grid"></div>`
              : '<div class="desk-none empty-list">Trash is empty.<button data-action="library">Back to resumes</button></div>'
        }`
    }
    <div class="desk-footer"><div>${icon('lock')}<span>${snapshot ? 'Stored in this browser. Back up your work before clearing site data or changing devices.' : 'Local saving is unavailable. Download an editable backup before leaving.'}</span></div>
      ${drafts.length && snapshot ? `<button data-action="all-backups">${icon('download')}${warning ? 'Back up readable resumes' : 'Back up all'}</button>` : ''}
      ${empty ? '' : restore}
      ${snapshot && (drafts.length || warning || snapshot.achievements) ? '<button data-action="clear-local">Clear device</button>' : ''}
    </div>
  </div>`
  document.title = t(trash ? 'Trash' : 'My resumes') + ' | ResumeSuper'
  if (empty) {
    const rail = $('.desk-rail')
    const prev = $<HTMLButtonElement>('[data-scroll=earlier]')
    const next = $<HTMLButtonElement>('[data-scroll=later]')
    const edges = () => {
      prev.disabled = rail.scrollLeft < 2
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2
    }
    rail.onscroll = edges
    prev.onclick = next.onclick = (e) => {
      const step =
        rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left
      rail.scrollBy({
        left: (e.currentTarget === prev ? -1 : 1) * Math.max(1, Math.floor(rail.clientWidth / step)) * step,
      })
    }
    requestAnimationFrame(edges)
    return
  }
  if (visible.length < 2) return
  const input = $<HTMLInputElement>('#desk-search')
  const order = $<HTMLSelectElement>('#desk-sort')
  input.value = search
  order.value = sort
  const update = () => {
    const query = input.value.trim().toLowerCase()
    const results = visible.filter(({ data, sample, needsReview }) =>
      [data.name, ...(sample || needsReview ? [] : [data.profile.fullName, data.profile.role])].some((s) =>
        s.toLowerCase().includes(query),
      ),
    )
    if (order.value === 'name')
      results.sort((a, b) => a.data.name.localeCompare(b.data.name, lang(), { numeric: true }))
    if (order.value === 'old') results.reverse()
    $('.desk-grid').innerHTML = cards(results)
    $('.desk-results').innerHTML = results.length
      ? `<span class="sr">Results</span><span class="sr"> ${results.length}</span>`
      : '<div class="desk-none">No matching resumes<button type="button">Clear search</button></div>'
    if (!results.length)
      $('.desk-none button').onclick = () => {
        input.value = ''
        update()
        input.focus()
      }
  }
  input.oninput = order.onchange = update
  update()
}
