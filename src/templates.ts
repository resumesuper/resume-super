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
]

export function templateId(name: string) {
  return templates.find((t) => t.id === name)?.id ?? 'classic'
}

// Keep spaces editable while excluding whitespace-only fields and their
// headings, bullets and icons from preview, text order and both PDF routes.
export function markBlank(field: Element) {
  field.toggleAttribute('data-blank', !field.textContent?.trim())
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
