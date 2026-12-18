import { t } from './locale'
import { isText, kinds, type Resume } from './model'
import { visiblePageText } from './layout'
import { escape, icon, choice } from './ui'

type Finding = { label: string; field: string; detail: string }

// Accept a bare portfolio domain or a web URL. Parsing stays on the device.
function validWebsite(value: string) {
  if (/[\s\\]/.test(value)) return false
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value)
    return !url.username && !url.password && /^[^.]+(?:\.[^.]+)+$/.test(url.hostname)
  } catch {
    return false
  }
}

// A single year, a season or an expected graduation date can stand alone.
function dateHint(value: string) {
  if (/[-–—]$|\bto$/i.test(value)) return 'Add an end date or use “Present” if this is ongoing.'
  const years = value.match(/^(\d{4})\s*(?:[-–—]|to)\s*(\d{4})$/i)
  if (years && years[1] > years[2]) return 'The end year comes before the start year.'
}

export function findings(data: Resume) {
  const items: Finding[] = []
  const add = (label: string, field: string, detail: string) => items.push({ label, field, detail })
  const p = data.profile
  if (!p.fullName.trim()) add('Add your name', 'fullName', 'Put your name at the top of the page.')
  if (!p.phone.trim() && !p.email.trim())
    add('Add a way to reach you', 'email', 'Include an email address or phone number.')
  if (p.email.trim() && !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(p.email.trim()))
    add('Check your email', 'email', 'Include the full address, including the domain.')
  if (p.phone.trim() && !/\p{Nd}/u.test(p.phone))
    add('Check your phone number', 'phone', 'Enter a phone number or leave this field empty.')
  if (p.website.trim() && !validWebsite(p.website.trim()))
    add('Check the website', 'website', 'Use a full domain, like portfolio.example.com.')
  for (const s of data.sections) {
    if (s.hidden || isText(s.kind)) continue
    for (const [i, e] of s.entries.entries()) {
      if (e.hidden || ![e.title, e.subtitle, e.dates, e.location, ...e.lines].some((value) => value.trim()))
        continue
      const base = s.id + '-' + i + '-'
      const where = [
        s.label.trim() || kinds[s.kind],
        t('Entry') + ' ' + (i + 1),
        e.title.trim(),
        e.subtitle.trim(),
      ]
        .filter(Boolean)
        .map((part) => (part.length > 64 ? part.slice(0, 64) + '…' : part))
        .join(' · ')
      const dates = e.dates.trim()
      const problem = dateHint(dates)
      if (!e.title.trim()) add('Add a title', base + 'title', where)
      if (s.kind === 'school' && !e.subtitle.trim()) add('Name the school', base + 'subtitle', where)
      if (['work', 'volunteer'].includes(s.kind) && !e.subtitle.trim())
        add('Name the organization', base + 'subtitle', where)
      if (problem) add('Check dates', base + 'dates', where + '. ' + t(problem))
      else if (['school', 'work', 'volunteer'].includes(s.kind) && !dates)
        add('Include dates', base + 'dates', where)
    }
  }
  return items
}
export function reviewHtml(data: Resume, starts: string[], cover = false) {
  const pages = starts.length
  const list = findings(cover ? { ...data, sections: [] } : data)
  if (cover && !data.letter?.body.trim())
    list.push({
      label: 'Add the letter body',
      detail: 'Explain why you want this role and give one example.',
      field: 'letter.body',
    })
  const summary = list.length
    ? 'Select a suggestion to edit the field. All checks are optional.'
    : 'No missing details found in the fields we checked. Read through the PDF before sending it.'
  return `<p>${summary}</p>
  ${
    pages > 1
      ? `<div class="fit-card"><strong>${pages} pages</strong><p>Multiple pages are free. You can also try tighter spacing without changing your words.</p>
  <ul class="page-breaks">${starts
    .slice(1)
    .map((v, i) => `<li><b>Page ${i + 2} starts with </b><span translate="no">${escape(v)}</span></li>`)
    .join('')}</ul>
  <button class="btn" data-action="try-fit">Try tighter spacing</button></div>`
      : ''
  }
  ${list.map((x) => `<button class="choice issue" data-action="fix" data-target="${escape(x.field)}">${icon('warning')}<span>${escape(x.label)}<small>${escape(x.detail)}</small></span>${icon('next')}</button>`).join('')}
  ${
    cover
      ? ''
      : `<div class="review-tools">
    ${choice('inspect', 'review', 'Readability and writing', 'data-note="Check headings, bullets, spacing and PDF text."')}
    ${choice('job-match', 'work', 'Compare a job description', 'data-note="See which terms appear in your resume."')}
    </div>`
  }
  ${choice('plain-text', 'content', 'Check text order')}
  ${choice('word', 'download', 'Download editable Word file')}
  <p class="fine">Word uses a single column for easy editing. Page breaks and fonts may change.</p>

  <button class="btn primary wide" data-action="review-preview">${icon('eye')}${cover ? 'Preview cover letter' : 'Preview resume'}</button>`
}

export function previewText() {
  const blocks = visiblePageText()
  return (
    '<p>Expected reading order, with layout and icons removed.</p><pre class="reading" translate="no">' +
    escape(blocks.join('\n')) +
    '</pre>' +
    choice('review-back', 'back', 'Back to review')
  )
}

export function guidance(el: HTMLElement) {
  const letter: Record<string, string> = {
    'letter.date': 'Use the date you plan to send this letter.',
    'letter.recipient': 'Include a name, team and company if you know them.',
    'letter.subject': 'Name the position and include a job reference if available.',
    'letter.greeting': 'Use a name or try “Dear Hiring Team,”.',
    'letter.body': 'Explain why you want this role. Share a relevant result and how it could help the team.',
    'letter.closing': 'Thank the reader and sign with your name.',
  }
  if (Object.hasOwn(letter, el.dataset.field!)) return letter[el.dataset.field!]
  const kind = el.closest<HTMLElement>('.part')?.dataset.kind
  if (el.matches('.fullName')) return 'Use the name you want employers to know you by. A photo is optional.'
  if (el.matches('.role')) return 'Use the title of the job you want, such as Receptionist.'
  if (el.matches('.email')) return 'Use an email you check often. A phone number works too.'
  if (el.matches('.phone'))
    return 'Include your country code if applying abroad. You can skip this if you added an email.'
  if (el.matches('.address')) return 'City and region are enough. Leave your street address out.'
  if (el.matches('.website'))
    return 'A portfolio or professional profile is optional. Leave this blank to skip it.'
  if (el.matches('.section-name'))
    return 'Rename this heading to describe the section. Empty sections stay out of your PDF.'
  if (el.matches('.title')) {
    if (kind === 'school') return 'Name your degree, diploma or course. You can include studies in progress.'
    if (kind === 'project') return 'Give your project a short name. A class project or club event counts.'
    if (kind === 'volunteer') return 'Describe your role, such as event volunteer or club treasurer.'
    if (kind === 'certificate') return 'Enter the name printed on your certificate.'
    return 'Use the job title you held, such as Sales Assistant.'
  }
  if (el.matches('.subtitle')) {
    if (kind === 'school') return 'Enter the school, college or training provider.'
    if (kind === 'project')
      return 'Name the school or group behind the project. Skip this for a personal project.'
    if (kind === 'certificate') return 'Name the organization that issued your certificate.'
    return 'Name the employer or organization. For independent work, you can use “Self-employed”.'
  }
  if (el.matches('.location')) return 'Add a city or “Remote”, or leave this field blank.'
  if (el.matches('.dates')) {
    if (kind === 'school') return 'A graduation year is enough. For ongoing studies, try “Expected 2027”.'
    if (kind === 'certificate') return 'Include the year you earned it and when it expires, if applicable.'
    return 'Use a year or a date range, such as Jun 2022 – Present.'
  }
  if (el.matches('.body')) {
    if (kind === 'summary') return 'Start with your area of work, one strength and the kind of role you want.'
    if (kind === 'skills') return 'List skills, tools or languages you use. Separate them with commas.'
    if (kind === 'language') return 'Add a language and your level, such as “French (conversational)”.'
    if (kind === 'project')
      return 'What did you organize, build or improve? Describe your part and who benefited.'
    if (kind === 'school') return 'Mention relevant classes, awards or activities.'
    if (kind === 'custom')
      return 'Describe what you want the reader to know. Start a new line for each point.'
    return 'Start with an action. What changed, and who benefited? Include a number only if you know it.'
  }
  return 'Leave this empty to keep it out of your PDF.'
}
