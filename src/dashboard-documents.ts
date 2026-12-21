import { $, all, escape, guide, icon } from './ui'
import { templates } from './catalog'
import { t } from './locale'
import { hasLetter } from './backup'
import type { Draft } from './storage'

const root = $('#dashboard')
const lang = () => document.documentElement.lang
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
          ? `<button class="ui-button ui-quiet ui-danger" data-action="permanent" aria-describedby="desk-doc-${index}" ${attrs}>${icon('delete')}Delete permanently</button>`
          : `${kind ? `<button class="ui-button ui-quiet" data-action="copy" aria-describedby="desk-doc-${index}" ${attrs}>${icon('copy')}Duplicate</button>` : letters ? `<button class="ui-button ui-quiet" data-action="open-doc" aria-describedby="desk-doc-${index}" ${attrs}>${icon('page')}Open resume</button>` : `<button class="ui-button ui-quiet" data-action="open-letter" aria-describedby="desk-doc-${index}" ${attrs}>${icon('email')}${letter ? 'Cover letter' : 'Add cover letter'}</button>`}
        <button class="ui-button ui-quiet" data-action="doc-actions" aria-describedby="desk-doc-${index}" aria-haspopup="dialog" ${attrs}>${icon('more')}More</button>`
      }</div></article>`
    })
    .join('')
}

export function documents(visible: Draft[], letters: boolean, profile?: string, focusId?: string) {
  const tags = [...new Set(visible.flatMap((d) => d.tags ?? []))].sort((a, b) => a.localeCompare(b, lang()))
  const tag = $<HTMLSelectElement>('#desk-tag')?.value || ''
  const search = $<HTMLInputElement>('#desk-search')?.value || ''
  const sort = $<HTMLSelectElement>('#desk-sort')?.value || 'recent'
  const html =
    visible.length === 1
      ? `<div class="desk-grid desk-single"></div>`
      : `<div class="desk-tools"><label><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="desk-search" class="ui-input" type="search" placeholder="Search" aria-label="Search documents" title="Search by title, name, job or tag" autocomplete="off"></label>
          ${tags.length ? `<select id="desk-tag" class="ui-input" aria-label="Filter by tag"><option value="">All tags</option>${tags.map((tag) => `<option translate="no" value="${escape(tag)}">${escape(tag)}</option>`).join('')}</select>` : ''}
          <select id="desk-sort" class="ui-input" aria-label="Sort documents"><option value="recent">Last edited</option><option value="name">Title A–Z</option><option value="reverse">Title Z–A</option><option value="old">Oldest first</option></select></div>
          <div class="desk-results" role="status"></div><div class="desk-grid"></div>`

  let pages: IntersectionObserver | undefined
  function display(drafts: Draft[]) {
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
              if (host.isConnected)
                renderPaper(host, doc.data, doc.data.design.template, letters || !!doc.kind)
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

  function connect() {
    if (visible.length === 1) return display(visible)
    const picker = $<HTMLSelectElement>('#desk-tag')
    if (picker && tags.includes(tag)) picker.value = tag
    const input = $<HTMLInputElement>('#desk-search')
    const order = $<HTMLSelectElement>('#desk-sort')
    input.value = search
    order.value = sort
    // A rename or tag edit may remove the focused document from the matching set.
    // Retain every filter that still matches and clear only the ones hiding that document.
    const matches = ({ data, tags = [], sample, needsReview }: Draft, query: string) =>
      [
        data.name,
        ...tags,
        ...(sample || needsReview
          ? []
          : [data.profile.fullName, data.profile.role, data.letter?.subject ?? '']),
      ].some((s) => s.toLowerCase().includes(query))
    const query = () => input.value.trim().toLowerCase()
    const changed = visible.find((doc) => doc.id === focusId)
    if (changed) {
      if (picker?.value && !changed.tags?.includes(picker.value)) picker.value = ''
      if (!matches(changed, query())) input.value = ''
    }
    const update = () => {
      const term = query()
      const results = visible.filter(
        (doc) => (!picker?.value || doc.tags?.includes(picker.value)) && matches(doc, term),
      )
      if (order.value === 'name' || order.value === 'reverse')
        results.sort((a, b) => a.data.name.localeCompare(b.data.name, lang(), { numeric: true }))
      if (order.value === 'old' || order.value === 'reverse') results.reverse()
      display(results)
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

  return {
    html,
    connect: () => {
      connect()
      return () => pages?.disconnect()
    },
  }
}
