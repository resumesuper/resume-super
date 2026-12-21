import { familySelect } from './specialty-filter'
import { $, all, guide, icon } from './ui'
import { templates, isColumns } from './catalog'

const root = $('#dashboard')
const first = ['classic', 'rail', 'signal', 'graduate', 'editorial', 'atlas']
const layouts = [
  ...first.map((id) => templates.find((t) => t.id === id)!),
  ...templates.filter((t) => !first.includes(t.id)),
]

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

export function starter() {
  const html = `<section class="desk-templates" aria-labelledby="desk-layouts">
    <div class="desk-line"><h2 id="desk-layouts">Start with a template</h2>
      <div class="desk-scroll"><output aria-label="Matching templates"></output>
      <button class="ui-icon" data-scroll="earlier" aria-label="Previous layouts">${icon('back')}</button>
      <button class="ui-icon" data-scroll="later" aria-label="Next layouts">${icon('next')}</button></div>
    </div>
    <div class="layout-filters"><div class="layout-filter ui-tabs ui-segmented" role="group" aria-labelledby="desk-layouts"><button aria-pressed="true" data-columns="all">All templates</button><button aria-pressed="false" data-columns="one">One column</button><button aria-pressed="false" data-columns="two">Two columns</button></div>
    ${familySelect()}</div>
    <button class="ui-button desk-skip">Skip templates</button>
    <div class="desk-rail"></div></section>`
  function connect() {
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
    const resize = new ResizeObserver(edges)
    resize.observe(rail)
    requestAnimationFrame(edges)
    return () => resize.disconnect()
  }
  return { html, connect }
}
