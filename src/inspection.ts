import { isText, kinds, type Resume } from './model'
import { escape, icon, choice } from './ui'
import { t } from './locale'
import { isColumns, defaultColumn } from './templates'
import { writingHint } from './writing'
import './inspection.css'

type Suggestion = {
  title: string
  detail: string
  where: string
  action: 'fix' | 'inspect-design' | 'inspect-bullet'
  target: string
}

function clean(text: string) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ')
}

function contrastOnWhite(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((p) => (p <= 0.04045 ? p / 12.92 : ((p + 0.055) / 1.055) ** 2.4))
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

// Ignore empty prompts, entries in Trash/hidden sections and all letter text.
// Field targets keep original indexes even when preceding entries are hidden.
export function inspect(data: Resume) {
  const layout: Suggestion[] = []
  const structure: Suggestion[] = []
  const writing: Suggestion[] = []
  const { design } = data
  const setting = (title: string, detail: string, target: string) =>
    layout.push({ title, detail, where: t('Design'), action: 'inspect-design', target })
  if (design.size < 14)
    setting('Try larger text', 'At 13 px the body may be hard to read on paper. Try 14 px or more.', 'size')
  if (design.leading !== undefined && design.leading < 1.3)
    setting(
      'Give lines more space',
      'Try a line spacing of 1.3 or more so each line is easier to follow.',
      'leading',
    )
  if (design.tracking !== undefined && design.tracking < -0.01)
    setting(
      'Separate crowded letters',
      'Try zero letter spacing for small text and tight columns.',
      'tracking',
    )
  if (design.margin < 38)
    setting(
      'Check the page edges',
      'The margins are narrow. Leave extra space if the document will be printed.',
      'margin',
    )
  if (contrastOnWhite(design.color) < 4.5)
    setting('Choose a darker accent', 'This color can be difficult to read on white paper.', 'color')

  const columns = new Set<string>()
  const labels = new Set<string>()
  const bullets = new Set<string>()
  const openings = new Map<string, number>()
  let dated = ''
  for (const section of data.sections) {
    if (section.hidden) continue
    const { kind, id } = section
    const visible = section.entries
      .map((e, i) => ({ e, i }))
      .filter(
        ({ e }) =>
          !e.hidden &&
          (e.lines.some((text) => text.trim()) ||
            (!isText(kind) && [e.title, e.subtitle, e.location, e.dates].some((v) => v.trim()))),
      )
    if (!visible.length) continue
    columns.add(section.column ?? defaultColumn(kind))
    const name = section.label.trim() || t(kinds[kind])
    const label = clean(section.label)
    const heading = (title: string, detail: string) =>
      structure.push({ title, detail, where: name.slice(0, 60), target: id, action: 'fix' })
    if (!/\p{L}/u.test(label))
      heading(
        'Use a descriptive heading',
        'A blank heading or a symbol can cause readers to group these entries with the previous section.',
      )
    else if (labels.has(label))
      heading(
        'Distinguish repeated headings',
        'Give each section a distinct heading so readers can tell the groups apart.',
      )
    else if (
      label.length > 60 ||
      /^(?:other|misc|stuff|etc|more|custom section|lainnya|bagian khusus)\.?$/.test(label)
    )
      heading(
        'Make this heading specific',
        'Use a short heading that names the content, such as Projects or Skills.',
      )
    labels.add(label)
    if (isText(kind)) continue

    for (const { e, i } of visible) {
      const base = id + '-' + i + '-'
      const where =
        name.slice(0, 36) +
        ' · ' +
        t('Entry') +
        ' ' +
        (i + 1) +
        (e.title.trim() ? ' · ' + e.title.trim().slice(0, 46) : '')
      const flag = (list: Suggestion[], title: string, detail: string, key: string | number) =>
        list.push({
          title,
          detail,
          where: typeof key === 'number' ? where + ' · ' + t('Bullet') + ' ' + (key + 1) : where,
          action: 'fix',
          target: base + key,
        })
      const dates = e.dates.trim()
      const style = /^\d{4}(?:\s*[–—-]|$)/.test(dates)
        ? 'year'
        : /^(?:\d{1,2}[/.]|\p{L}{3,10}\.?\s+)\d{4}/u.test(dates)
          ? 'month'
          : ''
      if (style && ['work', 'volunteer'].includes(kind)) {
        if (dated && style !== dated)
          flag(
            structure,
            'Use consistent dates',
            'Some roles use only years and others include months. Choose one style where possible.',
            'dates',
          )
        dated ||= style
      }
      const lines = e.lines.map((value, index) => ({ text: value.trim(), index })).filter(({ text }) => text)
      if (!lines.length && ['work', 'volunteer', 'project'].includes(kind)) {
        writing.push({
          title: 'Describe your contribution',
          detail: 'Add one example of what you did, who it helped or what changed.',
          where,
          action: e.lines.length ? 'fix' : 'inspect-bullet',
          target: base + '0',
        })
      }
      const punctuation = new Set<boolean>()
      for (const { text, index } of lines) {
        const key = clean(text).replace(/[.!?]+$/, '')
        const word = key.match(/^\p{L}+/u)?.[0] ?? ''
        const count = (openings.get(word) ?? 0) + 1
        openings.set(word, count)
        const hint = writingHint(text)
        if (bullets.has(key))
          flag(
            writing,
            'Check a repeated line',
            'This wording already appears above. Consider a different contribution or remove the duplicate.',
            index,
          )
        else if (hint) flag(writing, 'Strengthen this bullet', hint, index)
        else if (word.length > 2 && count === 3)
          flag(
            writing,
            'Vary the opening verb',
            'Three bullets start with the same word. Try a more precise verb for this task.',
            index,
          )
        bullets.add(key)
        if (/^[-•●▪*]\s/.test(text))
          flag(
            structure,
            'Remove a second bullet mark',
            'This line already has a bullet. An extra mark can confuse text readers.',
            index,
          )
        const end = /[.!?]$/.test(text)
        if (punctuation.size === 1 && !punctuation.has(end))
          flag(
            structure,
            'Match bullet endings',
            'Some bullets in this entry end with punctuation and others do not. Use one style.',
            index,
          )
        punctuation.add(end)
      }
    }
  }
  if (isColumns(design.template) && columns.size === 2)
    setting(
      'Check the column order',
      'Some readers combine columns. Check the PDF text or try a single column if a form mixes your details.',
      'templates',
    )
  return { structure, writing, layout }
}

export function inspectionHtml(data: Resume) {
  const { structure, writing, layout } = inspect(data)
  const group = (title: string, list: Suggestion[]) => {
    if (!list.length) return ''
    const row = ({ title, detail, where, target, action }: Suggestion) =>
      `<button type="button" class="choice check-row" data-action="${action}" data-target="${escape(target)}">
      <span><small translate="no">${escape(where)}</small><strong>${title}</strong><span>${detail}</span></span>${icon('next')}</button>`
    return `<section><h3>${title}<span>${list.length}</span></h3>${list.slice(0, 10).map(row).join('')}
      ${list.length > 10 ? '<p>Showing the first ten. Check again after editing.</p>' : ''}</section>`
  }
  return `<div class="inspection"><p>${
    structure.length + writing.length + layout.length
      ? 'Choose a suggestion to edit. Keep the wording that fits your experience.'
      : 'No extra concerns found in the headings, bullets or spacing we checked.'
  }</p>
    ${choice('verify-pdf', 'review', 'Test PDF text order', 'data-note="Read back a temporary PDF on this device. Nothing is downloaded."')}
    ${group('Structure and consistency', structure)}
    ${group('Writing', writing)}
    ${group('Page readability', layout)}
    <p class="fine">These checks cannot predict how every hiring system reads a resume.</p>
    ${choice('review-back', 'back', 'Back to review')}</div>`
}
