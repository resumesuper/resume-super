import type { Resume } from './model'
import './templates.css'
import './more-templates.css'
import './column-templates.css'
import './collection.css'
import './creative.css'
import './editions/press.css'
import './editions/study.css'
import './editions/stage.css'
import './editions/engineering.css'
import './editions/community.css'
import './editions/craft.css'
import './template-options.css'

import { isColumns } from './catalog'
export { templates, templateId, isColumns } from './catalog'

// Use the portrait's percentage radius in both file formats, independent of zoom.
export function portraitPng(image: HTMLImageElement, size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const radius = parseFloat(getComputedStyle(image).borderTopLeftRadius) / 100
  ctx.roundRect(0, 0, size, size, size * Math.min(radius, 0.5))
  ctx.clip()
  ctx.drawImage(image, 0, 0, size, size)
  return canvas.toDataURL('image/png')
}

export function defaultColumn(kind: string): 'main' | 'side' {
  return ['skills', 'language', 'certificate', 'custom'].includes(kind) ? 'side' : 'main'
}

// DOM order is also the keyboard order. Preserve the section order from
// the draft when changing back to a single column or canceling a trial.
export function arrangeSections(root: HTMLElement, template: string) {
  const previous = root.querySelector('.columns')
  if (isColumns(template) === !!previous) return
  const parts = [...root.querySelectorAll<HTMLElement>('.part')]
  if (previous) {
    root.append(...parts.sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order)))
    previous.remove()
    return
  }
  const columns = document.createElement('div')
  columns.className = 'columns'
  const main = document.createElement('div')
  const side = document.createElement('div')
  main.className = 'main-column'
  side.className = 'side-column'
  columns.append(main, side)
  root.append(columns)
  parts.forEach((part, i) => {
    part.dataset.order = String(i)
    const lane = part.dataset.column || defaultColumn(part.dataset.kind!)
    if (lane === 'side') side.append(part)
    else main.append(part)
  })
}

// Keep spaces editable while excluding whitespace-only fields and their
// headings, bullets and icons from preview, text order and both PDF routes.
export function markBlank(field: Element) {
  field.toggleAttribute('data-blank', !field.textContent?.trim())
  field.querySelector('[data-caret-end]')?.remove()
  if (field.matches('.body') && field.textContent?.endsWith('\n')) {
    const end = document.createElement('span')
    end.contentEditable = 'false'
    end.dataset.caretEnd = ''
    end.setAttribute('aria-hidden', 'true')
    field.append(end)
  }
}

// Decorations live on the rendered page only. The document stays portable.
export function prepareTemplate(data: Resume) {
  const root = document.querySelector<HTMLElement>('#resume')!
  for (const field of root.querySelectorAll('.field')) markBlank(field)
  const personal = root.querySelector('.personal')
  if (personal && !personal.querySelector('.masthead')) {
    const mark = document.createElement('span')
    mark.className = 'masthead'
    mark.setAttribute('aria-hidden', 'true')
    personal.prepend(mark)
  }
  const kinds = new Map(data.sections.map((section) => [section.id, section.kind]))
  for (const el of root.querySelectorAll<HTMLElement>('.part')) {
    el.dataset.kind = kinds.get(el.dataset.id!) ?? 'custom'
  }
}

export function mountArt(profile: Element | null, layout: string) {
  if (!profile) return
  const art = document.querySelector<HTMLTemplateElement>('#art-' + layout)
  const old = profile.querySelector('.creative-art')
  if (old?.getAttribute('data-art') === layout) return
  old?.remove()
  if (!art) return
  const graphic = art.content.firstElementChild!.cloneNode(true) as SVGElement
  graphic.setAttribute('data-art', layout)
  profile.insertBefore(graphic, profile.querySelector('.identity') ?? profile.firstChild)
}

// The application version is a rendering choice, never a saved edit.
export function standardDesign({ paper, pageNumbers }: Resume['design']): Resume['design'] {
  return {
    template: 'classic',
    paper,
    pageNumbers,
    hidePhoto: true,
    font: 'inter',
    heading: 'plain',
    color: '#19293c',
    size: 15,
    gap: 22,
    margin: 52,
  }
}
