import { LIMITS } from './backup'
import { $, escape, icon } from './ui'
import { edited, justify } from './marks'
import type { Mark } from './model'
import './smart-fields.css'

type Kind = 'dates' | 'skills' | 'language'
type Value = { text: string; runs: Mark[] }

const say = (en: string, id: string) => (document.documentElement.lang === 'id' ? id : en)
const monthNames = [
  'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
  'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' '),
]
const fullMonths = [
  'january february march april may june july august september october november december'.split(' '),
  'januari februari maret april mei juni juli agustus september oktober november desember'.split(' '),
]

// The existing date field accepts any text. Never coerce a custom date into
// the nearest year or month, or change its language just by opening the picker.
function parseDate(part: string) {
  const match = /^(?:([a-z]+)\.?\s+|(\d{1,2})\s*\/\s*)?(\d{4})$/i.exec(part)
  if (!match) return
  const name = match[1]?.toLowerCase()
  const month = name
    ? monthNames[0].findIndex((_, i) =>
        [...monthNames, ...fullMonths].some((names) => names[i].toLowerCase() === name),
      ) + 1
    : Number(match[2] ?? 0)
  if (((name || match[2]) && !month) || month > 12) return
  return { month, year: match[3] }
}

function dates(panel: HTMLElement, original: Value) {
  const months = monthNames[document.documentElement.lang === 'id' ? 1 : 0]
  const parts = original.text.split(/[–—-]/, 3).map((part) => part.trim())
  const present = /^(present|now|sekarang|saat ini)$/i.test(parts[1] ?? '')
  const start = parseDate(parts[0]),
    end = parseDate(parts[1] ?? '')
  const known = start && (parts.length === 1 || (parts.length === 2 && (end || present)))
  const mode = known && parts.length > 1 ? (present ? 2 : 1) : 0
  const modes = [
    say('Single date', 'Satu tanggal'),
    say('Range', 'Rentang'),
    say('To present', 'Sampai kini'),
  ]
  function pair(first: boolean) {
    const date = known && (first ? start : end)
    return `<div class="smart-date" ${!first && mode !== 1 ? 'hidden' : ''}>
      <label>${first ? say('Start month', 'Bulan mulai') : say('End month', 'Bulan selesai')}
        <select class="ui-input"><option value="0">${say('Year only', 'Tahun saja')}</option>
        ${months.map((month, i) => `<option value="${i + 1}" ${date && date.month === i + 1 ? 'selected' : ''}>${month}</option>`).join('')}</select>
      </label>
      <label>${first ? say('Start year', 'Tahun mulai') : say('End year', 'Tahun selesai')}
        <input class="ui-input" type="number" min="1000" max="9999" inputmode="numeric" list="smart-years" placeholder="${say('YYYY', 'TTTT')}" value="${date ? date.year : ''}">
      </label>
    </div>`
  }
  panel.innerHTML = `
    ${!known && original.text ? `<p>${say('Choosing dates will replace this text.', 'Tanggal yang dipilih akan menggantikan teks ini.')}<br><strong>${escape(original.text)}</strong></p>` : ''}
    <div class="ui-tabs smart-options" role="group" aria-label="${say('Date format', 'Format tanggal')}">
    ${modes.map((name, i) => `<button type="button" aria-pressed="${i === mode}">${name}</button>`).join('')}
    </div>
    ${pair(true)}${pair(false)}
    <datalist id="smart-years">${Array.from({ length: 30 }, (_, i) => `<option value="${new Date().getFullYear() + 3 - i}"></option>`).join('')}</datalist>
    <output></output>`
  const [first, last] = panel.querySelectorAll<HTMLElement>('.smart-date')
  const buttons = panel.querySelectorAll('button')
  const output = $('output', panel)
  output.id = 'smart-preview'
  for (const input of panel.querySelectorAll('input')) input.setAttribute('aria-describedby', output.id)
  let selected = mode
  function read(group: HTMLElement) {
    const year = $<HTMLInputElement>('input', group).value
    const index = Number($<HTMLSelectElement>('select', group).value)
    return {
      valid: /^[1-9]\d{3}$/.test(year),
      year,
      month: index,
      text: (index ? months[index - 1] + ' ' : '') + year,
    }
  }
  function preview() {
    const a = read(first),
      b = read(last)
    const backwards =
      selected === 1 &&
      a.valid &&
      b.valid &&
      (a.year > b.year || (a.year === b.year && b.month && a.month > b.month))
    const invalid = !a.valid || (selected === 1 && !b.valid)
    const text =
      a.text + (selected === 0 ? '' : ' – ' + (selected === 1 ? b.text : say('Present', 'Sekarang')))
    output.textContent = backwards
      ? say('End date must be on or after the start.', 'Tanggal selesai tidak boleh sebelum tanggal mulai.')
      : invalid
        ? say('Enter a four-digit year.', 'Masukkan tahun empat digit.')
        : text
    output.classList.toggle('invalid', !!backwards)
    $<HTMLButtonElement>('[data-done]', panel.parentElement!).disabled = invalid || !!backwards
    return text
  }
  buttons.forEach((button, i) => {
    button.onclick = () => {
      selected = i
      buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)))
      last.hidden = i !== 1
      preview()
    }
  })
  panel.oninput = panel.onchange = preview
  const initial = preview()
  return () => {
    const text = preview()
    return known && initial === text ? original : { text, runs: change(original, text) }
  }
}

// Keep styles and links on an entire label when the writer renames it.
function change(item: Value, text: string) {
  const run = item.runs[0]
  if (run && run.start === 0 && run.end === item.text.length) return [{ ...run, end: text.length }]
  return edited(item.runs, item.text, text)
}

type Chip = Value & { name: string; level: string }

function list(panel: HTMLElement, original: Value, languages: boolean) {
  const itemLabel = languages ? say('Language', 'Bahasa') : say('Skill', 'Keterampilan')
  const addLabel = languages ? say('Add language', 'Tambah bahasa') : say('Add skill', 'Tambah keterampilan')
  const levels = [
    say('Basic', 'Dasar'),
    say('Conversational', 'Percakapan'),
    say('Professional', 'Profesional'),
    say('Fluent', 'Fasih'),
    say('Native', 'Bahasa ibu'),
    'A1',
    'A2',
    'B1',
    'B2',
    'C1',
    'C2',
  ]
  const items: Chip[] = []
  const separators: string[] = []
  let cursor = 0,
    firstRun = 0
  for (const segment of original.text.matchAll(/[^,\r\n]+/g)) {
    const text = segment[0].trim()
    if (!text) continue
    const start = segment.index! + segment[0].indexOf(text)
    separators.push(original.text.slice(cursor, start))
    cursor = start + text.length
    const level = languages ? /^(.+?)\s+\(([^()]+)\)$/.exec(text) : null
    const runs: Mark[] = []
    while (original.runs[firstRun]?.end <= start) firstRun++
    for (let i = firstRun; original.runs[i]?.start < cursor; i++) {
      const run = original.runs[i]
      runs.push({
        ...run,
        start: Math.max(run.start - start, 0),
        end: Math.min(run.end - start, text.length),
      })
    }
    items.push({ text, runs, name: level?.[1] ?? text, level: level?.[2] ?? '' })
  }
  // Delimiters belong to positions, while a style or link moves with its
  // item. An unchanged list must also retain nonstandard spacing and marks.
  const initial = [...items]
  const separator = original.text.includes('\n') ? '\n' : ', '
  const button = (graphic: 'up' | 'down' | 'delete', label: string) =>
    `<button type="button" class="ui-icon" aria-label="${label}" title="${label}">${icon(graphic)}</button>`
  panel.innerHTML = `
    <div class="smart-list" role="group" aria-label="${say('Select an item to edit', 'Pilih item untuk diedit')}"></div>
    <div class="smart-edit">
      <label>${itemLabel}<input type="text" autocomplete="off" class="ui-input" maxlength="${LIMITS.line}"></label>
      <label ${languages ? '' : 'hidden'}>${say('Proficiency', 'Kemahiran')}<select class="ui-input"></select></label>
    </div>
    <div class="smart-tools">
      <button type="button" class="ui-button">${icon('plus')}${addLabel}</button>
      ${button('up', say('Move earlier', 'Pindah ke depan'))}
      ${button('down', say('Move later', 'Pindah ke belakang'))}
      ${button('delete', say('Remove', 'Hapus'))}
    </div>
    <div class="sr" role="status"></div>`
  const chips = $('.smart-list', panel)
  const name = $<HTMLInputElement>('input', panel)
  const level = $<HTMLSelectElement>('select', panel)
  const [add, earlier, later, remove] = panel.querySelectorAll('button')
  const status = $('[role=status]', panel)
  name.setAttribute('aria-describedby', 'smart-error')
  let selected = 0
  const label = (item: Chip) => {
    const name = item.name.trim()
    if (!item.level) return name
    if (item.text.startsWith(name) && item.text.slice(name.length).trim() === '(' + item.level + ')')
      return item.text
    return name + ` (${item.level})`
  }
  function select(i: number) {
    selected = i
    const item = items[i]
    name.removeAttribute('aria-invalid')
    $('[role=alert]', panel.parentElement!).textContent = ''
    name.value = item?.name ?? ''
    if (languages) {
      const options = new Set([...levels, item?.level])
      level.replaceChildren(new Option(say('No level', 'Tanpa tingkat'), ''))
      for (const text of options) if (text) level.add(new Option(text, text))
      level.value = item?.level ?? ''
    }
    chips.innerHTML = items
      .map(
        (entry, n) =>
          `<button type="button" class="ui-button" aria-pressed="${i === n}">${escape(label(entry) || itemLabel)}</button>`,
      )
      .join('')
    chips.hidden = items.length === 0
    earlier.disabled = i === 0 || !item
    later.disabled = i >= items.length - 1
    remove.disabled = !item
    if (item) {
      status.textContent = `${label(item)}, ${i + 1} / ${items.length}`
      chips.children[i].scrollIntoView({ block: 'nearest' })
    }
  }
  function update() {
    if (!items[selected]) {
      items.push({ name: '', level: '', text: '', runs: [] })
      chips.insertAdjacentHTML(
        'beforeend',
        '<button type="button" class="ui-button" aria-pressed="true"></button>',
      )
      chips.hidden = false
      remove.disabled = false
      earlier.disabled = selected === 0
    }
    const item = items[selected]
    item.name = name.value
    item.level = level.value
    chips.children[selected].textContent = label(item) || itemLabel
    name.removeAttribute('aria-invalid')
    $('[role=alert]', panel.parentElement!).textContent = ''
  }
  name.oninput = level.onchange = update
  chips.onclick = (event) => {
    const target = (event.target as Element).closest('button')
    if (!target) return
    select([...chips.children].indexOf(target))
    name.focus()
    name.select()
  }
  add.onclick = () => {
    const empty = items.findIndex((x) => !x.name.trim())
    select(empty < 0 ? items.length : empty)
    name.focus()
  }
  name.onkeydown = (event) => {
    if (event.key !== 'Enter' || event.isComposing || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    add.click()
  }
  function move(to: number) {
    items.splice(to, 0, items.splice(selected, 1)[0])
    select(to)
    if (document.activeElement === document.body)
      chips.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
  }
  earlier.onclick = () => move(selected - 1)
  later.onclick = () => move(selected + 1)
  remove.onclick = () => {
    items.splice(selected, 1)
    select(Math.max(0, Math.min(selected, items.length - 1)))
    name.focus()
  }
  select(0)
  return (): Value | undefined => {
    const missing = items.findIndex((item) => !item.name.trim() && (item.text || item.level))
    if (missing >= 0) {
      select(missing)
      name.setAttribute('aria-invalid', 'true')
      name.focus()
      $('[role=alert]', panel.parentElement!).textContent = say(
        'Enter a name or remove the item.',
        'Masukkan nama atau hapus item.',
      )
      return
    }
    const filled = items.filter((item) => item.name.trim())
    if (
      initial.length === filled.length &&
      filled.every((item, i) => item === initial[i] && label(item) === item.text)
    )
      return original
    if (!filled.length) return { text: '', runs: [] }
    let text = ''
    const runs: Mark[] = []
    for (const [i, item] of filled.entries()) {
      text += separators[i] ?? (i ? separator : '')
      const part = label(item)
      for (const run of change(item, part))
        runs.push({ ...run, start: run.start + text.length, end: run.end + text.length })
      text += part
    }
    return { text: text + (cursor ? original.text.slice(cursor) : ''), runs }
  }
}

// A native modal keeps keyboard navigation scoped to the open editor, including
// when it is launched from the larger pending-edit sheet on phones.
export function openSmartField(
  kind: Kind,
  anchor: HTMLElement,
  value: string,
  runs: Mark[],
  done: (text: string, runs: Mark[]) => void,
) {
  const dialog = document.createElement('dialog')
  dialog.id = 'smart-field'
  dialog.translate = false
  dialog.setAttribute('aria-labelledby', 'smart-title')
  const title =
    kind === 'dates'
      ? say('Pick dates', 'Pilih tanggal')
      : kind === 'skills'
        ? say('Edit skills', 'Edit keterampilan')
        : say('Set proficiency', 'Atur kemahiran')
  dialog.innerHTML = `
    <header><h2 id="smart-title" tabindex="-1" autofocus>${title}</h2>
      <button type="button" class="icon-btn" aria-label="${say('Close', 'Tutup')}">${icon('x')}</button>
    </header>
    <section></section>
    <div role="alert" id="smart-error"></div>
    <footer><button type="button" class="ui-button ui-quiet">${say('Cancel', 'Batal')}</button>
      <button type="button" data-done class="ui-button ui-primary">${say('Done', 'Selesai')}</button>
    </footer>`
  const panel = $('section', dialog)
  const [close, cancel, apply] = dialog.querySelectorAll('button')
  const original = { text: value, runs }
  const read = kind === 'dates' ? dates(panel, original) : list(panel, original, kind === 'language')
  function position() {
    const viewport = window.visualViewport
    const w = viewport?.width ?? innerWidth,
      h = viewport?.height ?? innerHeight
    const x = viewport?.offsetLeft ?? 0,
      y = viewport?.offsetTop ?? 0
    dialog.style.maxHeight = Math.max(h - 16, 80) + 'px'
    dialog.style.width = Math.min(420, w - 16) + 'px'
    dialog.classList.toggle('smart-short', h < 300)
    const rect = anchor.getBoundingClientRect()
    const width = dialog.offsetWidth,
      height = dialog.offsetHeight
    const narrow = w < 580
    const below = rect.bottom + 8
    const top = narrow ? y + h - 8 - height : below + height <= y + h - 8 ? below : rect.top - height - 8
    const left = narrow
      ? (w - width) / 2 + x
      : Math.max(x + 8, Math.min(x + w - width - 8, rect.left + (rect.width - width) / 2))
    dialog.style.left = left + 'px'
    dialog.style.top = Math.max(y + 8, top) + 'px'
  }
  const watch = new ResizeObserver(position)
  const changes = new AbortController()
  const options = { signal: changes.signal }
  let dirty = false
  const pending = () => {
    dirty = true
  }
  dialog.oninput = pending
  panel.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.smart-options button, .smart-tools .ui-icon')) pending()
  })
  window.addEventListener(
    'beforeunload',
    (e) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    },
    options,
  )
  window.addEventListener('resize', position, options)
  window.visualViewport?.addEventListener('resize', position, options)
  window.visualViewport?.addEventListener('scroll', position, options)
  function finish(result?: Value) {
    changes.abort()
    watch.disconnect()
    dialog.close()
    dialog.remove()
    anchor.focus({ preventScroll: true })
    if (result && (result.text !== value || JSON.stringify(result.runs) !== JSON.stringify(runs))) {
      done(result.text, result.runs)
    }
  }
  close.onclick = cancel.onclick = () => finish()
  dialog.onclick = (e) => {
    if (e.target === dialog && !dirty) finish()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    finish()
  }
  apply.onclick = () => {
    const result = read()
    if (!result) return
    if (result.text.length > (kind === 'dates' ? LIMITS.field : LIMITS.line)) {
      $('#smart-error', dialog).textContent = say(
        'Too much text. Shorten this list.',
        'Teks terlalu panjang. Persingkat daftar.',
      )
      return
    }
    if (runs.some((r) => r.justify) && result !== original && result.text.length)
      result.runs = justify(result.runs, result.text.length)
    finish(result)
  }
  dialog.onkeydown = (e) => {
    e.stopPropagation()
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      apply.click()
    }
  }
  document.body.append(dialog)
  dialog.showModal()
  position()
  watch.observe(dialog)
}
