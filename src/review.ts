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
  const id = document.documentElement.lang === 'id'
  if (!cover && !list.length) {
    let first = ''
    const filled = data.sections.some(
      (s) =>
        !s.hidden &&
        s.entries.some((e, i) => {
          if (e.hidden) return false
          const text = isText(s.kind)
          first ||= s.id + '-' + i + '-' + (text ? '0' : 'title')
          return (text ? e.lines : [e.title, e.subtitle, e.dates, e.location, ...e.lines]).some((v) =>
            v.trim(),
          )
        }),
    )
    if (!filled)
      list.push({
        label: id ? 'Tambahkan isi CV' : 'Add details below your contact information',
        detail: id
          ? 'Ceritakan pendidikan, proyek, atau keahlian Anda.'
          : 'Include your education, a project or skills.',
        field: first,
      })
  }
  const pageCount = id ? pages + ' halaman' : pages + (pages === 1 ? ' page' : ' pages')
  const count = list.length
    ? id
      ? list.length + ' saran'
      : list.length + (list.length === 1 ? ' suggestion' : ' suggestions')
    : id
      ? 'Tidak ada saran'
      : 'No suggestions'
  const issues = list.map(
    (x) =>
      `<button class="choice issue" data-action="${x.field ? 'fix' : 'add-section'}" data-target="${escape(x.field)}">${icon('warning')}<span>${escape(x.label)}<small>${escape(x.detail)}</small></span>${icon('next')}</button>`,
  )
  const remaining = issues.length - 3
  return `<div class="review-summary${pages > 1 ? ' fit-card' : ''}">
    <div class="review-overview">
      <div translate="no"><strong>${count}</strong><span>${pageCount} · ${data.design.paper === 'letter' ? 'US Letter' : 'A4'}</span></div>
      <button class="ui-button ui-primary" data-action="review-preview">${icon('eye')}${cover ? 'Preview cover letter' : 'Preview resume'}</button>
    </div>
  ${
    pages > 1
      ? `<p>Multiple pages are free. You can also try tighter spacing without changing your words.</p>
  <details class="review-more"><summary>${id ? 'Lihat batas halaman' : 'See page breaks'}</summary>
  <ul class="page-breaks">${starts
    .slice(1)
    .map((v, i) => `<li><b>Page ${i + 2} starts with </b><span translate="no">${escape(v)}</span></li>`)
    .join('')}</ul></details>
  <button class="btn" data-action="try-fit">Try tighter spacing</button>`
      : ''
  }
  </div>
  <p class="review-note">${
    list.length
      ? 'Select a suggestion to edit the field. All checks are optional.'
      : 'No missing details found in the fields we checked. Read through the PDF before sending it.'
  }</p>
  ${issues.slice(0, 3).join('')}
  ${remaining > 0 ? `<details class="review-more"><summary>${id ? remaining + ' saran lainnya' : remaining + (remaining === 1 ? ' more suggestion' : ' more suggestions')}</summary>${issues.slice(3).join('')}</details>` : ''}
  <h3 class="review-heading">${id ? 'Sebelum mengirim' : 'Before you send'}</h3>
  <div class="review-tools">
    ${cover ? '' : choice('inspect', 'review', 'Readability and writing', 'data-note="Check headings, bullets, spacing and PDF text."')}
    ${choice('plain-text', 'content', 'Check text order')}
    ${choice('formats', 'download', 'Download options', 'data-note="PDF, Word or plain text"')}
  </div>
  ${
    cover
      ? ''
      : `<h3 class="review-heading">Job applications</h3><div class="review-tools">
    ${choice('ai-tailor', 'spark', 'Tailor my resume', 'data-note="Compare, rewrite and save a copy"')}
    <details class="review-more job-checks"><summary>Keyword and job comparisons</summary>
    ${choice('job-match', 'work', 'Compare a job description', 'data-note="See which terms appear in your resume."')}
    ${choice('opportunities', 'copy', 'Compare job postings', 'data-note="Find skills shared by two or three jobs."')}
    </details>
    ${choice('practice', 'volunteer', 'Interview practice', 'data-note="Explain a bullet or try a work sample."')}
    </div>`
  }`
}

export async function reviewTool(
  action: string,
  data: Resume,
  back: () => void,
  origin: HTMLElement,
  update: (edit: () => void) => void,
  watch: (check: (resume?: Resume) => void) => void,
  prepareEdit: () => void,
) {
  if (action === 'practice') {
    const { showPractice } = await import('./practice')
    return () => showPractice(data, back)
  }
  if (action === 'opportunities') {
    const { showOpportunities } = await import('./opportunities')
    return () => showOpportunities(data, back)
  }
  const { showJobMatch, checkEvidence } = await import('./job-match')
  return () => {
    watch(checkEvidence)
    showJobMatch(data, back, origin.dataset.shortcut ? origin : undefined, update, prepareEdit)
  }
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
