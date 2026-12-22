import { kinds, type Kind, type Letter, type Resume } from './model'
import { writingHint } from './writing'
import { guidance } from './field-guidance'
import { readCaret, restoreCaret } from './selection'
import { $, escape, fields, icon } from './ui'
import { LIMITS } from './backup'
import { justify, marks } from './marks'
import { followUp } from './ai-coach'
import { aiAvailable } from './ai-available'
import { showRewrite } from './ai-rewrite'
import { reviewExit } from './review-exit'

// Read-only examples have no draft IDs, save commands or editable fields.
type Job = {
  title: string
  subtitle: string
  location: string
  dates: string
  lines: string[]
}
type Part = { kind: Kind; entries: Job[] } | { kind: Kind; text: string }
type Example = {
  profile: Resume['profile']
  sections: Part[]
  lesson: string
  letter: Omit<Letter, 'body'> & { body: string[] }
  letterLesson: string
}

const student: Example = {
  profile: {
    fullName: 'Lena Soto',
    role: 'Library Assistant',
    email: 'lena.soto@example.com',
    phone: '+1 503 555 0146',
    address: 'Salem, OR',
    website: 'lena.example.com',
  },
  lesson:
    'Lena puts education first. A class project and volunteer shifts show how she helps readers and organizes books.',
  letterLesson:
    'Lena connects a volunteer shift to the library’s new reading program. She shows how she would help a child choose a book.',
  letter: {
    date: 'May 4, 2026',
    recipient: 'Mira Chen, Oak Bend Library',
    subject: 'Application for Library Assistant',
    greeting: 'Dear Ms. Chen,',
    body: [
      'I’m applying for the Library Assistant position at Oak Bend Library. Your new Saturday reading program caught my eye because I volunteer with a group of young readers every weekend.',
      'At West Garden Community Center, I help 12 children choose books. When a child is unsure where to start, I ask what they like to do after school and find a few stories about it.',
      'I’d love to bring that approach to your Saturday program and help families find books to take home. I’m available for an interview on weekday afternoons.',
    ],
    closing: 'Thank you for your time.\n\nSincerely,\nLena Soto',
  },
  sections: [
    {
      kind: 'school',
      entries: [
        {
          title: 'Associate degree in English',
          subtitle: 'Riverbend Community College',
          location: 'Salem, OR',
          dates: 'Expected 2027',
          lines: ['Coursework in children’s literature and public speaking.'],
        },
      ],
    },
    {
      kind: 'project',
      entries: [
        {
          title: 'Campus book exchange',
          subtitle: 'Riverbend Community College',
          location: 'Salem, OR',
          dates: 'Oct 2025',
          lines: [
            'Cataloged 160 donated books in a spreadsheet so students could search by subject.',
            'Made shelf signs and helped visitors find books during the two-day exchange.',
          ],
        },
      ],
    },
    { kind: 'skills', text: 'Catalog searches, spreadsheets, shelving, helping visitors' },
    {
      kind: 'volunteer',
      entries: [
        {
          title: 'Reading club volunteer',
          subtitle: 'West Garden Community Center',
          location: 'Salem, OR',
          dates: 'Feb 2025 – Present',
          lines: ['Help 12 children choose books and practice reading aloud each Saturday.'],
        },
      ],
    },
    { kind: 'language', text: 'English (fluent), Spanish (conversational)' },
  ],
}

const experienced: Example = {
  profile: {
    fullName: 'Dev Patel',
    role: 'Customer Support Lead',
    email: 'dev.patel@example.com',
    phone: '+1 414 555 0128',
    address: 'Milwaukee, WI',
    website: 'dev.example.com',
  },
  lesson:
    'Dev leads with recent work. His first bullet connects a change he made to a result the team measured.',
  letterLesson:
    'Dev explains how he solved a staffing problem. He uses that experience to suggest a first step for his new team.',
  letter: {
    date: 'June 8, 2026',
    recipient: 'Hiring Team, Lakeview Outfitters',
    subject: 'Customer Support Lead application · Ref. 241',
    greeting: 'Dear Hiring Team,',
    body: [
      'I’m applying for the Customer Support Lead role at Lakeview Outfitters. I’d like to help your growing team keep response times short during the holiday rush.',
      'At Park Row Books, I noticed that most order questions arrived just before our shift change. I worked with eight advisers to stagger their shifts. Average reply time fell from six hours to two.',
      'I’d start by reviewing a week of incoming requests with your advisers to spot any gaps in coverage. I’d welcome the chance to hear how your team prepares for the holidays.',
    ],
    closing: 'Thank you for considering my application.\n\nBest regards,\nDev Patel',
  },
  sections: [
    {
      kind: 'summary',
      text: 'Customer support lead with six years in retail. I coach new staff and help customers resolve order issues by phone and email.',
    },
    {
      kind: 'work',
      entries: [
        {
          title: 'Customer Support Lead',
          subtitle: 'Park Row Books',
          location: 'Milwaukee, WI',
          dates: 'Apr 2023 – Present',
          lines: [
            'Reassigned shifts around busy hours, cutting average reply time from six hours to two.',
            'Coach eight advisers and review difficult cases with the team each week.',
          ],
        },
        {
          title: 'Customer Service Adviser',
          subtitle: 'Linden Kitchen Supply',
          location: 'Milwaukee, WI',
          dates: 'Jan 2020 – Mar 2023',
          lines: ['Wrote a returns guide that new staff used to resolve exchanges on the first call.'],
        },
      ],
    },
    {
      kind: 'school',
      entries: [
        {
          title: 'Diploma in Business Administration',
          subtitle: 'Northfield College',
          location: 'Milwaukee, WI',
          dates: '2019',
          lines: [],
        },
      ],
    },
    { kind: 'skills', text: 'Staff training, shift planning, complaint resolution, order tracking' },
    {
      kind: 'certificate',
      entries: [
        {
          title: 'Conflict Resolution Certificate',
          subtitle: 'Northfield College',
          location: 'Online',
          dates: 'Jun 2024',
          lines: ['Practiced handling complaints through simulated customer calls.'],
        },
      ],
    },
  ],
}

function fieldExample(example: Example, field: HTMLElement) {
  const id = field.dataset.field!
  if (id.startsWith('letter.')) {
    const key = id.slice('letter.'.length) as keyof Letter
    return key === 'body' ? example.letter.body[1] : example.letter[key]
  }
  const kind = field.closest<HTMLElement>('.part')?.dataset.kind as Kind | undefined
  if (!kind) return example.profile[id as keyof Resume['profile']]
  if (field.matches('.section-name')) return kind === 'custom' ? 'Community activities' : kinds[kind]
  if (kind === 'custom') return 'Organize a monthly repair workshop at the neighborhood center.'

  // A section can be relevant to just one career stage, e.g. volunteering.
  const find = (part: Part) => part.kind === kind
  const section =
    example.sections.find(find) ?? student.sections.find(find) ?? experienced.sections.find(find)
  if (!section) return ''
  if ('text' in section) return section.text
  const entry = section.entries[0]
  for (const key of ['title', 'subtitle', 'dates', 'location'] as const)
    if (field.classList.contains(key)) return entry[key]
  return entry.lines[0] ?? 'Completed a team project on retail inventory planning.'
}

function advice(example: Example, cover: boolean, field?: HTMLElement) {
  const kind = field?.closest<HTMLElement>('.part')?.dataset.kind as Kind | undefined
  const quote = field && fieldExample(example, field)
  const topic = kind
    ? kinds[kind]
    : field?.dataset.field?.startsWith('letter.')
      ? 'Cover letter'
      : 'Personal details'
  const title = field ? (field.closest('.bullet') ? 'Writing a bullet' : topic) : 'What to notice'
  return {
    quote,
    html: `<section class="writing-tip">
      <h3>${icon('tip')}${title}</h3>
      <p>${escape(field ? guidance(field) : cover ? example.letterLesson : example.lesson)}</p>
      ${quote ? `<strong>Example wording</strong><blockquote>${escape(quote)}</blockquote>` : ''}
    </section>`,
  }
}

function paper(example: Example, cover: boolean, quote?: string) {
  const value = (s: string) => (s === quote ? '<mark>' + escape(s) + '</mark>' : escape(s))
  const p = example.profile
  const header = `<h3>${value(p.fullName)}</h3><strong>${value(p.role)}</strong>
    <div class="writing-row">${[p.email, p.phone, p.address, p.website].map((detail) => '<span>' + value(detail) + '</span>').join('')}</div>`
  if (cover) {
    const letter = example.letter
    return `<article class="writing-paper writing-letter" aria-label="Example cover letter">
      ${header}
      <p>${value(letter.date)}</p><p>${value(letter.recipient)}</p>
      <p><b>${value(letter.subject)}</b></p><p>${value(letter.greeting)}</p>
      ${letter.body.map((paragraph) => '<p>' + value(paragraph) + '</p>').join('')}
      <p>${value(letter.closing)}</p>
    </article>`
  }
  const job = (e: Job) => `<section>
    <div class="writing-job"><b>${value(e.title)}</b><span>${value(e.dates)}</span></div>
    <div class="writing-row"><span>${value(e.subtitle)}</span><span>${value(e.location)}</span></div>
    ${e.lines.length ? '<ul>' + e.lines.map((line) => '<li>' + value(line) + '</li>').join('') + '</ul>' : ''}
  </section>`
  return `<article class="writing-paper" aria-label="Example resume">
    ${header}
    ${example.sections
      .map(
        (part) => `<h4>${value(kinds[part.kind])}</h4>
      ${'text' in part ? value(part.text) : part.entries.map(job).join('')}`,
      )
      .join('')}
  </article>`
}

function showHelp(initial: Example, cover: boolean, role: string, field?: HTMLElement) {
  const dialog = document.createElement('dialog')
  dialog.id = 'writing-help'
  dialog.setAttribute('aria-labelledby', 'writing-title')
  dialog.setAttribute('aria-describedby', 'writing-note')
  dialog.innerHTML = `<header><div>
    <h2 id="writing-title" tabindex="-1" autofocus>Writing help</h2>
    <p id="writing-note">${cover ? 'These fictional examples won’t change your letter. Use your own facts.' : 'These fictional examples won’t change your resume. Use your own facts.'}</p>
    </div><button type="button" class="icon-btn" aria-label="Close writing help">${icon('x')}</button></header>
    <div class="writing-options ui-tabs" role="group" aria-label="Choose an example">
      <button type="button">${icon('school')}First job</button>
      <button type="button">${icon('work')}Experienced</button>
      <button type="button">${icon('pencil')}Action verbs</button>
    </div>
    <div class="writing-content"  tabindex="0" role="region" aria-label="${cover ? 'Writing tips and example cover letter' : 'Writing tips and example resume'}"></div>`
  const [close, first, work, verbs] = dialog.querySelectorAll('button')
  const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    '#touch-editor :is(input, textarea)',
  )
  const line = field?.closest('.bullet') ? (input?.value ?? field.textContent ?? '') : ''
  const current = field?.closest('.record')?.querySelector('.title')?.textContent
  const hint = writingHint(line)
  const content = $('.writing-content', dialog)
  let stopQuestions: (() => void) | undefined
  function clearQuestions() {
    stopQuestions?.()
    stopQuestions = undefined
  }
  // Coaching always stays separate from the explicit rewrite consent flow.
  const key = field?.dataset.field
  const binding = key && fields.get(key)
  const source = field?.textContent
  const edit =
    field && field.closest('.bullet') && binding
      ? {
          original: line,
          limit: input?.maxLength ?? LIMITS.line,
          phone: !!input,
          draft: '',
          current: () =>
            dialog.open &&
            field.isConnected &&
            // WebKit reports isContentEditable=false behind a modal, even
            // when the underlying editor is still in writing mode.
            field.getAttribute('contenteditable') === 'plaintext-only' &&
            !field.closest('[inert], #resume.preview') &&
            fields.get(key!) === binding &&
            field.textContent === source &&
            (!input || (input.isConnected && input.value === line)),
          append: (suffix: string) => {
            dismiss()
            if (input) {
              // The touch sheet still owns Done, Cancel and pending formatting.
              input.setRangeText(suffix, line.length, line.length, 'end')
              input.dispatchEvent(new Event('input', { bubbles: true }))
              return
            }
            field.focus({ preventScroll: true })
            // Only append plain text. Existing marks keep exactly the same offsets.
            field.append(suffix)
            const end = line.length + suffix.length
            const runs = marks(binding)
            const detail = runs[0]?.justify ? justify(runs, end) : runs
            field.dispatchEvent(new CustomEvent('input', { bubbles: true, detail }))
            restoreCaret(field, { anchor: end, focus: end })
            field.scrollIntoView({ block: 'nearest' })
          },
        }
      : undefined
  // The detail may live only in memory while a different example is open.
  const id = document.documentElement.lang === 'id'
  const hasDetail = () => !!edit?.draft.trim()
  const keep = id ? 'Lanjutkan menulis' : 'Keep writing'
  const guard = reviewExit(dialog, content, hasDetail, {
    question: id ? 'Buang detail yang belum ditambahkan ke poin ini?' : 'Discard your unsaved detail?',
    keep,
    discard: id ? 'Buang detail' : 'Discard detail',
  })
  function rewriteOption() {
    if (!aiAvailable || !edit || cover || !field || !line.trim()) return
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ui-button ui-quiet writing-rewrite'
    button.innerHTML = icon('spark') + (id ? 'Tulis ulang dengan AI' : 'Rewrite with AI')
    button.onclick = () => {
      if (!edit.current()) return
      if (!hasDetail()) return showRewrite(field, '', input ?? undefined, dismiss)
      guard.confirm(
        () => {
          if (!edit.current()) return
          edit.draft = ''
          const detail = content.querySelector<HTMLTextAreaElement>('#follow-detail')
          if (detail) {
            detail.value = ''
            detail.dispatchEvent(new Event('input'))
          }
          button.focus({ preventScroll: true })
          showRewrite(field, '', input ?? undefined, dismiss)
        },
        {
          question: id
            ? 'Buang detail ini dan buka alat penulisan ulang?'
            : 'Discard this detail and open the rewrite tool?',
          keep,
          discard: id ? 'Buang dan lanjutkan' : 'Discard and continue',
        },
      )
    }
    content.prepend(button)
  }
  const choose = (example: Example) => {
    clearQuestions()
    verbs.setAttribute('aria-pressed', 'false')
    first.setAttribute('aria-pressed', String(example === student))
    work.setAttribute('aria-pressed', String(example === experienced))
    const { html, quote } = advice(example, cover, field)
    content.innerHTML = html + paper(example, cover, quote)
    rewriteOption()
    if (hint) $('.writing-tip p', content).textContent = hint
    content.scrollTop = 0
  }
  first.onclick = () => choose(student)
  work.onclick = () => choose(experienced)
  verbs.onclick = async () => {
    if (verbs.getAttribute('aria-pressed') === 'true') return
    clearQuestions()
    first.setAttribute('aria-pressed', 'false')
    work.setAttribute('aria-pressed', 'false')
    verbs.setAttribute('aria-pressed', 'true')
    content.innerHTML = '<p role="status">Opening…</p>'
    const loading = $('[role=status]', content)
    try {
      const { coach } = await import('./coach')
      if (dialog.open && loading.isConnected) {
        coach(content, current || role, line)
        rewriteOption()
        if (!cover) {
          const host = document.createElement('div')
          $('#coach-example', content).before(host)
          const kind = field?.closest<HTMLElement>('.part')?.dataset.kind
          const setting =
            kind === 'school' ? 'study' : kind === 'project' || kind === 'volunteer' ? kind : 'work'
          stopQuestions = followUp(host, setting, edit)
        }
        content.scrollTop = 0
      }
    } catch {
      if (!loading.isConnected) return
      verbs.setAttribute('aria-pressed', 'false')
      loading.textContent = 'Could not load this tool. Close and try again.'
    }
  }
  choose(initial)

  const caret = field && document.activeElement === field && readCaret(field)
  // The native close event runs later and can move the caret after the
  // applicant has already resumed typing. Restore it during dismissal.
  function dismiss() {
    dialog.onclose = null
    guard.dispose()
    clearQuestions()
    dialog.close()
    dialog.remove()
    if (input) input.focus({ preventScroll: true })
    else if (field && document.activeElement === field && caret) restoreCaret(field, caret)
  }
  close.onclick = () => guard.exit(dismiss)
  dialog.onclose = dismiss
  dialog.oncancel = (event) => {
    if (event.defaultPrevented) return
    event.preventDefault()
    dismiss()
  }
  document.body.append(dialog)
  dialog.showModal()
}

export function examples(work: boolean, cover: boolean, role: string, field?: HTMLElement) {
  showHelp(work ? experienced : student, cover, role, field)
}
