import { notes } from '../design-copy'
import { templates, isColumns } from '../catalog'
import { descriptions } from '../template-id'
import { templateLink, type IndustryChoice } from './industries'

// The two paper images are renders of one fictional resume. Only opening
// comparison requests them, even if the template gallery has already loaded.
export function initComparison() {
  let industry: IndustryChoice | undefined
  const dialog = document.querySelector<HTMLDialogElement>('#template-pair')!
  const switches = dialog.querySelector<HTMLElement>('.pair-switch')!
  const pages = dialog.querySelector<HTMLElement>('.pair-pages')!
  const designs = [...templates].sort((a, b) => a.name.localeCompare(b.name))
  const panels = [0, 1].map((side) => {
    const tab = document.createElement('button')
    tab.type = 'button'
    switches.append(tab)
    const panel = document.createElement('div')
    panel.innerHTML = `<div class="pair-controls">
        <select class="ui-input">${designs.map((t) => `<option value="${t.id}">${t.name}</option>`).join('')}</select>
        <span></span>
      </div>
      <div class="pair-paper"><img width="794" height="1123" alt=""></div>
      <a class="ui-button ui-primary"><span></span><svg aria-hidden="true"><use href="#arrow"/></svg></a>`
    pages.append(panel)
    const select = panel.querySelector('select')!
    tab.onclick = () => show(side)
    select.onchange = () => {
      show(side)
      paint()
    }
    select.onfocus = () => show(side)
    return { panel, tab, select }
  })

  function show(current: number) {
    panels.forEach(({ panel, tab }, i) => {
      tab.setAttribute('aria-pressed', String(i === current))
      panel.classList.toggle('pair-active', i === current)
    })
  }
  function paint() {
    const id = document.documentElement.lang === 'id'
    panels.forEach(({ panel, tab, select }, i) => {
      const design = designs[select.selectedIndex]
      const other = panels[1 - i].select.value
      for (const option of select.options) option.disabled = option.value === other
      const columns = isColumns(design.id)
      select.setAttribute(
        'aria-label',
        id ? (i ? 'Templat kedua' : 'Templat pertama') : i ? 'Second template' : 'First template',
      )
      panel.querySelector('.pair-controls span')!.textContent = columns
        ? id
          ? 'Dua kolom'
          : 'Two columns'
        : id
          ? 'Satu kolom'
          : 'One column'
      tab.textContent = design.name
      const img = panel.querySelector('img')!
      const path = '/previews/compare/' + design.id + '.webp'
      if (img.getAttribute('src') !== path) img.src = path
      img.alt = design.name + '. ' + (id ? descriptions[design.id] : notes[design.id])
      panel.style.setProperty('--paper-ink', design.accent ?? '#2c58c7')
      const start = panel.querySelector('a')!
      start.href = templateLink(design.id, industry)
      start.querySelector('span')!.textContent = (id ? 'Pakai ' : 'Use ') + design.name
    })
  }
  dialog.querySelector('button')!.onclick = () => dialog.close()
  return (first: string, second: string, choice?: IndustryChoice) => {
    industry = choice
    panels[0].select.value = first
    panels[1].select.value = second
    show(0)
    paint()
    dialog.showModal()
    dialog.scrollTop = 0
  }
}
