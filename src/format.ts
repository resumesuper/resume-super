import { $, fields, icon } from './ui'
import { covers, marks, toggle, type Effect } from './marks'
import { readCaret, restoreCaret, type Caret } from './selection'
import { linkDialog } from './link'
import { typing, phoneLayout, type Control, type Command, type Commit } from './format-input'
import type { Mark } from './model'

type Edit = {
  field: HTMLElement
  input: HTMLElement
  text: string
  runs: Mark[]
  caret: Caret
  commit: (runs: Mark[], value?: string) => void
  restore: () => void
}
const styles = ['bold', 'italic', 'underline', 'subscript', 'superscript'] as const
type Style = (typeof styles)[number]
const labels = ['Bold', 'Italic', 'Underline', 'Subscript', 'Superscript']
const glyphs = ['<b>B</b>', '<em>I</em>', '<u>U</u>', 'x<sub>2</sub>', 'x<sup>2</sup>']

function bounds({ caret: { anchor, focus } }: Edit) {
  return [Math.min(anchor, focus), Math.max(anchor, focus)]
}

function isOn(edit: Edit, key: Effect) {
  const [start, end] = bounds(edit)
  if (start !== end) return covers(edit.runs, start, end, key)
  const pending = typing.get(edit.input)
  if (pending && key !== 'href') return pending.active(key)
  // At a boundary plain text is inserted outside a run.
  return edit.runs.some((r) => r.start < start && r.end > start && !!r[key])
}

function startTyping(edit: Edit, key: Style) {
  const { input, caret } = edit
  const active = new Set(styles.filter((k) => isOn(edit, k)))
  if (active.has(key)) active.delete(key)
  else {
    if (key === 'subscript') active.delete('superscript')
    if (key === 'superscript') active.delete('subscript')
    active.add(key)
  }
  typing.set(input, {
    offset: caret.focus,
    key: ':' + [...active].join('-'),
    active: (k) => active.has(k as Style),
    apply(runs, old, value, before) {
      const pos = this.offset
      const end = pos + value.length - old.length
      if (
        before?.anchor !== pos ||
        before.focus !== pos ||
        end <= pos ||
        value.slice(end) !== old.slice(pos)
      ) {
        typing.delete(input)
        return runs
      }
      for (const style of styles) {
        if (active.has(style) !== covers(runs, pos, end, style)) runs = toggle(runs, pos, end, style)
      }
      this.offset = end
      return runs
    },
  })
}

function smartKind(field: HTMLElement) {
  if (field.matches('.dates')) return 'dates'
  if (field.matches('[data-kind=skills] .body')) return 'skills'
  if (field.matches('[data-kind=language] .body')) return 'language'
}
const smartLabel = { dates: 'Pick dates', skills: 'Edit skills', language: 'Set proficiency' }
const button = (key: string, name: string, glyph: string, shortcut = '') =>
  `<button type="button" data-formatting="${key}" aria-label="${name}" title="${name}${shortcut}">${glyph}</button>`

function toolbar(
  bar: HTMLElement,
  get: () => Edit | undefined,
  phone: boolean,
  fail: (message: string) => void,
) {
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', 'Format selected text')
  const iconButton = (style: Style, i: number) =>
    button(style, labels[i], glyphs[i], i < 3 ? ' (Ctrl/⌘ ' + 'BIU'[i] + ')' : '')
  const marksUI = styles.map(iconButton)
  const link = button('href', 'Edit link', icon('link'), ' (Ctrl/⌘ K)')
  const fieldLink = button('field', 'Link field', icon('fieldLink'))
  const align = button('left', 'Align left', icon('summary')) + button('justify', 'Justify', icon('justify'))
  const saved = `<button type="button" data-action="achievements" aria-label="Saved content" title="Saved content">${icon('library')}</button>`
  const primary = marksUI.slice(0, 2).join('')
  const extra = marksUI.slice(2).join('')
  const more = button('more', 'More formatting', icon('formatting'))
  bar.innerHTML = phone
    ? `<span class="quick-marks">${primary}${link}</span>${more}${saved}<span class="more-marks" hidden>${extra}${fieldLink}${align}</span>`
    : primary + extra + align + link + fieldLink + saved
  const controls = [...bar.querySelectorAll('button')]
  const overflow = $('.more-marks', bar)
  const expand = $('[data-formatting=more]', bar)
  if (expand) expand.setAttribute('aria-expanded', 'false')
  const smart = document.createElement('button')
  smart.type = 'button'
  smart.setAttribute('aria-haspopup', 'dialog')
  smart.hidden = true
  smart.className = 'smart-trigger'
  bar.append(smart)
  bar.onmousedown = (e) => e.preventDefault()

  function refresh() {
    const edit = get()
    if (!edit) return
    const { field, input, caret, text, runs } = edit
    const selected = caret.anchor !== caret.focus
    const pending = typing.get(input)
    if (pending && (selected || pending.offset !== caret.focus)) typing.delete(input)
    bar.classList.toggle('range', selected)
    const kind = smartKind(field)
    smart.hidden = !kind
    if (kind && smart.dataset.smart !== kind) {
      smart.dataset.smart = kind
      smart.innerHTML = icon(kind) + '<span>' + smartLabel[kind] + '</span>'
      smart.title = smartLabel[kind]
      smart.setAttribute('aria-label', smartLabel[kind])
    } else if (!kind) delete smart.dataset.smart
    for (const b of controls) {
      const key = b.dataset.formatting
      if (!key) continue
      if (key === 'field' || key === 'href') {
        b.disabled = !text.trim() || (key === 'href' && !selected && !linkAt(edit))
        b.setAttribute(
          'aria-pressed',
          String(key === 'href' ? isOn(edit, 'href') : !!text && covers(runs, 0, text.length, 'href')),
        )
      } else if (key === 'justify' || key === 'left') {
        b.hidden = !field.matches('.body')
        b.disabled = !text.trim()
        b.setAttribute('aria-pressed', String(!!runs[0]?.justify === (key === 'justify')))
      } else if (key !== 'more') b.setAttribute('aria-pressed', String(isOn(edit, key as Style)))
    }
  }

  smart.onclick = async () => {
    const edit = get()
    if (!edit || smart.hasAttribute('aria-busy')) return
    const kind = smartKind(edit.field)
    if (!kind) return
    const { input, text } = edit
    smart.setAttribute('aria-busy', 'true')
    try {
      const { openSmartField } = await import('./smart-fields')
      const latest = get()
      if (
        !input.isConnected ||
        !smart.getClientRects().length ||
        smart.dataset.smart !== kind ||
        latest?.input !== input ||
        $('dialog[open]:not(#touch-editor)') ||
        latest.text !== text
      )
        return
      openSmartField(kind, smart, text, latest.runs, (value, marks) => {
        if (input.isConnected) latest.commit(marks, value)
      })
    } catch {
      fail('Could not load this tool. Close and try again.')
    } finally {
      smart.removeAttribute('aria-busy')
    }
  }
  for (const b of controls) {
    const key = b.dataset.formatting
    if (!key) continue
    b.onclick = () => {
      if (key === 'more') {
        overflow.hidden = !overflow.hidden
        expand.setAttribute('aria-expanded', String(!overflow.hidden))
        bar.classList.toggle('expanded', !overflow.hidden)
        return
      }
      const edit = get()
      if (!edit?.input.isConnected) return
      const { runs, text, commit, restore } = edit
      let [start, end] = bounds(edit)
      if (key === 'href' || key === 'field') {
        if (key === 'field') [start, end] = [0, text.length]
        else if (start === end) {
          const link = linkAt(edit)
          if (!link) return
          start = link.start
          end = link.end
        }
        const existing = runs.find((r) => r.start <= start && r.end > start)?.href
        linkDialog(existing ?? '', (href) => {
          if (!edit.input.isConnected) return
          if (href === undefined) restore()
          else commit(toggle(runs, start, end, 'href', href))
        })
      } else if (key === 'left' || key === 'justify') {
        if (!!runs[0]?.justify !== (key === 'justify')) commit(toggle(runs, 0, text.length, 'justify'))
        else restore()
      } else if (start === end) {
        startTyping(edit, key as Style)
        restore()
        refresh()
      } else commit(toggle(runs, start, end, key as Style))
    }
  }
  function shortcut(action: string) {
    refresh()
    const btn = controls.find((b) => b.dataset.formatting === action)!
    if (action === 'href' && btn.disabled) controls.find((b) => b.dataset.formatting === 'field')!.click()
    else btn.click()
  }
  return { refresh, shortcut }
}

// Changes to bold or italic can divide a single hyperlink into several runs.
function linkAt({ runs, caret }: Edit) {
  const i = runs.findIndex((r) => r.href && r.start <= caret.focus && r.end >= caret.focus)
  if (i < 0) return
  let a = i,
    b = i
  while (a > 0 && runs[a - 1].href === runs[i].href && runs[a - 1].end === runs[a].start) a--
  while (b + 1 < runs.length && runs[b + 1].href === runs[i].href && runs[b].end === runs[b + 1].start) b++
  return { start: runs[a].start, end: runs[b].end }
}

export function mountDesktop(commit: Commit, command: Command, fail: (message: string) => void) {
  const root = $('#resume')
  const dock = $('#format-dock')
  const bar = document.createElement('div')
  bar.className = 'format-bar'
  bar.id = 'selection-tools'
  const commands = document.createElement('div')
  commands.className = 'record-commands'
  dock.append(bar, commands)
  const rail = $('.tools')
  const menu = $('#document-menu')
  const secondary = $('.record-actions')
  const zoom = $('.zoom')
  let active: HTMLElement | undefined
  let frozen: Caret | undefined
  function edit(): Edit | undefined {
    const field = active
    if (!field?.isConnected || !field.isContentEditable) return
    const binding = fields.get(field.dataset.field!)
    if (!binding) return
    const caret = readCaret(field) ?? frozen ?? { anchor: 0, focus: 0 }
    frozen = caret
    return {
      input: field,
      field,
      text: binding.value,
      runs: marks(binding),
      caret,
      restore() {
        field.focus({ preventScroll: true })
        restoreCaret(field, caret)
      },
      commit(runs, value) {
        if (field.isConnected) commit(field, caret, runs, value)
      },
    }
  }
  const tools = toolbar(bar, edit, false, fail)
  function sync() {
    const field = document.activeElement
    if (
      phoneLayout.matches ||
      !(field instanceof HTMLElement) ||
      !field.matches('#resume:not(.preview) .field:read-write')
    )
      return
    if (active !== field) {
      if (active) typing.delete(active)
      active = field
      frozen = undefined
      const record = field.closest<HTMLElement>('.record')
      const section = field.closest('.part')
      const entry = record?.querySelector('.entry-head')
      const quick = (action: string, title: string, glyph: Parameters<typeof icon>[0]) =>
        `<button type="button" data-entry-command="${action}" aria-label="${title}" title="${title}">${icon(glyph)}<span>${title}</span></button>`
      commands.innerHTML =
        (!entry ? '' : quick('add-line', 'Add bullet', 'line')) +
        (section?.querySelector('[data-action=add-entry]') ? quick('add-entry', 'Add entry', 'plus') : '')
      secondary.innerHTML = !entry
        ? ''
        : (record!.previousElementSibling?.matches('.record')
            ? quick('entry-up', 'Move entry up', 'up')
            : '') +
          (record!.nextElementSibling?.matches('.record')
            ? quick('entry-down', 'Move entry down', 'down')
            : '') +
          quick('duplicate-entry', 'Duplicate entry', 'copy')
      dock.classList.add('editing')
      if (!menu.contains(zoom)) menu.append(zoom)
    }
    tools.refresh()
    for (const b of dock.querySelectorAll('button')) b.tabIndex = -1
  }
  commands.onmousedown = (e) => e.preventDefault()
  commands.onclick = secondary.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-entry-command]')
    if (!b || !active) return
    const field = active
    if (menu.matches(':popover-open')) menu.hidePopover()
    edit()?.restore()
    command(field, b.dataset.entryCommand!)
  }
  root.addEventListener('focusin', sync)
  root.addEventListener('input', sync)
  document.addEventListener('selectionchange', () => {
    if (active && document.activeElement === active) tools.refresh()
  })
  document.addEventListener('focusin', (e) => {
    if (
      !active ||
      e.target === active ||
      rail.contains(e.target as Node) ||
      (e.target as Element).closest('dialog')
    )
      return
    reset()
  })
  function reset() {
    if (active) typing.delete(active)
    active = undefined
    frozen = undefined
    if (menu.matches(':popover-open')) menu.hidePopover()
    if (menu.contains(zoom)) rail.append(zoom)
    secondary.replaceChildren()
    dock.classList.remove('editing')
  }
  phoneLayout.addEventListener('change', () => (phoneLayout.matches ? reset() : sync()))
  // Keep the same hit areas through a click, including browsers where
  // pointer activation of a button does not itself move focus.
  rail.addEventListener('mousedown', (e) => {
    if (!active || dock.contains(e.target as Node)) return
    const button = (e.target as Element).closest('button')
    if (button && !button.matches('[data-writing-help]')) {
      e.preventDefault()
      button.focus({ preventScroll: true })
    }
  })
  // A redraw can detach the active field without a blur event.
  new MutationObserver(() => {
    if (active && !active.isConnected) reset()
  }).observe(root, { childList: true })
  // A click on blank paper doesn't fire focusin.
  document.addEventListener('focusout', () => {
    if (active)
      queueMicrotask(() => {
        if (
          active &&
          (!active.isConnected || (document.activeElement === document.body && !$('dialog[open]')))
        )
          reset()
      })
  })
  rail.addEventListener('keydown', (e) => {
    if (!active || menu.matches(':popover-open')) return
    if (e.key === 'Escape' || (e.key === 'Tab' && dock.contains(e.target as Node))) {
      e.stopPropagation()
      e.preventDefault()
      edit()?.restore()
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    navigate(e.key)
  })
  function navigate(key: string) {
    const buttons = Array.from(rail.querySelectorAll('button:enabled')).filter(
      (b) => b.getClientRects().length,
    ) as HTMLButtonElement[]
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      key === 'Home'
        ? 0
        : key === 'End'
          ? buttons.length - 1
          : (i + (key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
    buttons[next]?.focus({ preventScroll: true })
  }
  sync()
  return (action: string, navigation: string[] = []) => {
    if (action === 'focus') {
      edit()
      $('button:enabled', bar).focus({ preventScroll: true })
      for (const key of navigation) {
        const button = document.activeElement
        if (!(button instanceof HTMLButtonElement) || !rail.contains(button)) break
        if (key === 'Enter' || key === ' ') {
          button.click()
          break
        }
        navigate(key)
      }
    } else tools.shortcut(action)
  }
}

export function mountPhone(
  bar: HTMLElement,
  control: Control,
  field: HTMLElement,
  selection: () => Caret,
  read: () => Mark[],
  set: (runs: Mark[]) => void,
) {
  const tools = toolbar(
    bar,
    () => {
      const caret = selection()
      function restore() {
        control.focus({ preventScroll: true })
        control.setSelectionRange(caret.anchor, caret.focus)
      }
      return {
        input: control,
        field,
        caret,
        text: control.value,
        runs: read(),
        restore,
        commit(runs, value) {
          if (value !== undefined) {
            control.value = value
            control.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: runs }))
          } else set(runs)
          restore()
          tools.refresh()
        },
      }
    },
    true,
    (msg) => ($('#touch-error').textContent = msg),
  )
  for (const e of ['input', 'select', 'keyup', 'selectionchange', 'pointerup', 'focus'])
    control.addEventListener(e, tools.refresh)
  tools.refresh()
  return tools.shortcut
}
