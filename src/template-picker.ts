import type { Resume } from './model'
import { renderPaper } from './paper-preview'
import { t } from './locale'
import { familySelect } from './specialty-filter'
import { templates, templateId } from './catalog'
import { notes, editions } from './design-copy'
import { guide, escape, icon } from './ui'
export function gallery(id: string, start = false, cover = false) {
  const current = templateId(id)
  const label = document.documentElement.lang === 'id' ? 'Cari templat' : 'Find a template'
  return `<div class="picker-filters">
      ${familySelect()}
      <input class="ui-input" type="search" placeholder="${label}" aria-label="${label}" autocomplete="off" />
      <span role="status"></span>
      ${start ? '' : `<button class="ui-button" data-action="style-studio" aria-label="Template studio" title="Template studio">${icon('design')}<span>Template studio</span></button>`}
    </div><div class="template-browser">
    <div class="template-sample" aria-hidden="true"><span class="paper-thumb" data-layout="${current}"><img src="${guide(current, cover)}" alt=""></span></div>
    <div class="template-grid">${templates
      .map(
        (t) =>
          `<button class="template-card" data-action="${start ? 'select-template' : 'try-template'}" data-template="${t.id}" aria-label="${start ? 'Choose' : 'Preview'} ${t.name}" ${cover ? '' : `aria-description="${escape(notes[t.id])}"`} aria-pressed="${t.id === current}">
        <span class="paper-thumb" aria-hidden="true" data-layout="${t.id}"><img loading="lazy" src="${guide(t.id, cover)}" alt=""></span>
        <span><b>${t.name}</b>${cover ? '' : `<small>${notes[t.id]}</small>`}</span>
        ${icon(t.id === current ? 'check' : 'next')}</button>`,
      )
      .join('')}</div></div>`
}

export function filterPicker(doc?: Resume, cover = false) {
  const root = document.querySelector('.picker-filters')!
  const family = root.querySelector('select')!
  const query = root.querySelector('input')!
  const grid = document.querySelector<HTMLElement>('.template-grid')!
  const count = root.querySelector('[role=status]')!
  const cards = [...grid.querySelectorAll<HTMLElement>('.template-card')]
  const id = document.documentElement.lang === 'id'
  const sample = grid.parentElement!.querySelector<HTMLElement>('.template-sample')!
  const terms = templates.map((d) => {
    const hint = editions.find((e) => e.id === d.id)
    return [d.name, t(notes[d.id]), id ? hint?.cueId : hint?.cue].join(' ').toLowerCase()
  })
  // Build personal previews only for visible cards and the active sample.
  function preview(card: HTMLElement) {
    const thumb = card.querySelector<HTMLElement>('.paper-thumb')!
    if (doc && !thumb.querySelector('.paper-preview')) renderPaper(thumb, doc, thumb.dataset.layout!, cover)
    return thumb
  }
  if (doc) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          preview(target as HTMLElement)
          observer.unobserve(target)
        }
    })
    cards.forEach((card) => observer.observe(card))
    const dialog = grid.closest('dialog')!
    const cleanup = new MutationObserver(() => {
      if (dialog.open && grid.isConnected) return
      observer.disconnect()
      cleanup.disconnect()
    })
    cleanup.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] })
  }
  function show(card?: HTMLElement) {
    if (!card) {
      sample.replaceChildren()
      return
    }
    const thumb = preview(card)
    if (
      sample.firstElementChild?.getAttribute('data-layout') !== thumb.dataset.layout ||
      (doc && !sample.querySelector('.paper-preview'))
    )
      sample.replaceChildren(thumb.cloneNode(true))
  }
  function activate(event: Event) {
    const card = (event.target as Element).closest<HTMLElement>('.template-card')
    if (card) show(card)
  }
  grid.addEventListener('pointerover', activate)
  grid.addEventListener('focusin', activate)
  const update = () => {
    const phrase = query.value.trim().toLowerCase()
    let total = 0
    cards.forEach((card, index) => {
      const design = templates[index]
      card.hidden = (!!family.value && family.value !== design.family) || !terms[index].includes(phrase)
      if (!card.hidden) total++
    })
    grid.scrollTop = 0
    show(
      cards.find((c) => !c.hidden && c.getAttribute('aria-pressed') === 'true') ??
        cards.find((c) => !c.hidden),
    )
    count.textContent = total
      ? total + (id ? ' templat' : total === 1 ? ' template' : ' templates')
      : id
        ? 'Tidak ada hasil'
        : 'No matches'
  }
  query.oninput = family.onchange = update
  update()
}
