import type { Resume } from './model'
import { $, all, escape, icon, choice } from './ui'

type Finding = { label: string; field: string; detail: string }
export function findings(data: Resume) {
  const items: Finding[] = []
  const add = (label: string, field: string, detail: string) => items.push({ label, field, detail })
  const p = data.profile
  if (!p.fullName.trim()) add('Add your name', 'fullName', 'Put your name at the top of the page.')
  if (!p.phone.trim() && !p.email.trim())
    add('Add a way to reach you', 'email', 'Include an email address or phone number.')
  if (p.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
    add('Check your email', 'email', 'Include the full address, including the domain.')
  if (p.website.trim() && !/^(https?:\/\/)?[^.\s]+\.[^\s]+$/i.test(p.website.trim()))
    add('Check the website', 'website', 'Use a full domain, like portfolio.example.com.')
  for (const s of data.sections) {
    if (s.hidden) continue
    for (const [i, e] of s.entries.entries()) {
      if (e.hidden || !(e.title.trim() || e.subtitle.trim())) continue
      const base = s.id + '-' + i + '-'
      const where = e.title.trim() || e.subtitle.trim()
      if (['school', 'work', 'volunteer'].includes(s.kind) && !e.dates.trim())
        add('Include dates', base + 'dates', where)
      if (['work', 'volunteer'].includes(s.kind) && !e.subtitle.trim())
        add('Name the organization', base + 'subtitle', where)
      if (!e.title.trim()) add('Add a title', base + 'title', where)
    }
  }
  return items
}
export function reviewHtml(data: Resume, pages: number) {
  const list = findings(data)
  const summary = list.length
    ? 'Select a suggestion to edit the field. All checks are optional.'
    : 'No missing details found in the fields we checked. Read through the PDF before sending it.'
  return `<p>${summary}</p>
  ${
    pages > 1
      ? `<div class="fit-card"><strong>${pages} pages</strong><p>Multiple pages are free. You can also try tighter spacing without changing your words.</p>
  <button class="btn" data-action="try-fit">Try tighter spacing</button></div>`
      : ''
  }
  ${list.map((x) => `<button class="choice issue" data-action="fix" data-target="${escape(x.field)}">${icon('warning')}<span>${escape(x.label)}<small>${escape(x.detail)}</small></span>${icon('next')}</button>`).join('')}
  ${choice('plain-text', 'content', 'Check text order')}
  <p class="fine">This local check covers contact details and dates. It cannot predict a hiring decision.</p>`
}

export function previewText() {
  const root = $('#resume')
  const wasPreview = root.classList.contains('preview')
  root.classList.add('preview')
  const blocks = all('.unit', root)
    .map((el) =>
      all('.field', el)
        .filter((field) => field.getBoundingClientRect().height > 0)
        .map((field) => field.textContent?.trim())
        .filter(Boolean)
        .join('   '),
    )
    .filter(Boolean)
  root.classList.toggle('preview', wasPreview)
  return (
    '<p>Expected reading order, with layout and icons removed.</p><pre class="reading">' +
    escape(blocks.join('\n')) +
    '</pre>'
  )
}

export function guidance(el: HTMLElement) {
  if (el.matches('.body')) {
    const kind = el.closest<HTMLElement>('.part')?.dataset.kind
    if (kind === 'summary') return 'Start with your area of work, one strength and the kind of role you want.'
    if (kind === 'skills') return 'List tools and skills you have used. Separate each with a comma.'
    if (kind === 'language') return 'List each language and how comfortably you use it.'
    if (kind === 'project') return 'What did you make? Describe your part in the project and who used it.'
    return 'Start with an action. What changed, and who benefited? Include a number only if you know it.'
  }
  if (el.matches('.dates')) return 'Use a consistent date format, such as Jun 2022 – Present.'
  if (el.matches('.role')) return 'Enter a job title that describes the work you do or the role you want.'
  if (el.matches('.section-name'))
    return 'Use a short heading that tells a reader what to expect in this section.'
  if (el.matches('.address')) return 'City and region are enough. Leave your street address out.'
  if (el.matches('.website'))
    return 'A portfolio or professional profile is optional. Leave it empty to hide it.'
  return 'Click any text on your resume to edit it directly.'
}
