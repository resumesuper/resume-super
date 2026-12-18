import type { Resume } from './model'
import './templates.css'

export const templates = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'A familiar layout with clear sections and an optional portrait.',
  },
  {
    id: 'compact',
    name: 'Compact',
    description: 'Shorter headers and tighter spacing for a longer work history.',
  },
  {
    id: 'graduate',
    name: 'Graduate',
    description: 'A centered heading and extra emphasis on education and projects.',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Serif headings and fine rules for an understated, formal resume.',
  },
  {
    id: 'studio',
    name: 'Studio',
    description: 'A bold introduction and prominent links for portfolio work.',
  },
  {
    id: 'duo',
    name: 'Duo',
    description: 'Two balanced columns for experience alongside skills and credentials.',
  },
  {
    id: 'rail',
    name: 'Rail',
    description: 'A wide work history with a tinted sidebar for quick reference.',
  },
]

export function templateId(name: string) {
  return templates.find((t) => t.id === name)?.id ?? 'classic'
}

export function isColumns(template: string) {
  return template === 'duo' || template === 'rail'
}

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
