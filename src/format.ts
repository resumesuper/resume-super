import { $, fields, icon } from './ui'
import { covers, edited, marks, safeLink, toggle, type Effect } from './marks'
import { readCaret, restoreCaret, type Caret } from './selection'
import type { Mark } from './model'

export function linkDialog(current: string, done: (value?: string) => void) {
  const dialog = document.createElement('dialog')
  dialog.className = 'link-dialog'
  dialog.setAttribute('aria-labelledby', 'link-title')
  dialog.innerHTML = `<form>
    <header><h2 id="link-title">Edit link</h2></header>
    <label>Web or email address<input type="text" autocomplete="off" spellcheck="false" inputmode="url" placeholder="https://example.com" required maxlength="2048"></label>
    <p role="alert"></p>
    <footer><button type="button" class="btn text-btn" ${current ? '' : 'hidden'}>Remove link</button><button type="button" class="btn">Cancel</button><button class="btn primary">Apply link</button></footer></form>`
  const input = $<HTMLInputElement>('input', dialog)
  input.value = current
  const [remove, cancel] = dialog.querySelectorAll('button')
  let result: string | undefined
  remove.onclick = () => {
    result = ''
    dialog.close()
  }
  cancel.onclick = () => dialog.close()
  dialog.onsubmit = (e) => {
    e.preventDefault()
    let link = input.value.trim()
    if (/^[^@\s:/]+@[^@\s:/]+$/.test(link)) link = 'mailto:' + link
    else if (!link.includes(':') && link.includes('.')) link = 'https://' + link
    if (!safeLink(link)) {
      $('[role=alert]', dialog).textContent = 'Enter an http or https address, or an email address.'
      input.focus()
      return
    }
    result = link
    dialog.close()
  }
  dialog.onclose = () => {
    dialog.remove()
    done(result)
  }
  document.body.append(dialog)
  dialog.showModal()
  input.select()
}

type SelectionEdit = { runs: Mark[]; caret: Caret; commit: (runs: Mark[]) => void }
function toolbar(get: () => SelectionEdit | undefined) {
  const bar = document.createElement('div')
  bar.className = 'format-bar'
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', 'Format selected text')
  bar.innerHTML = `<button type="button" aria-label="Bold" title="Bold (Ctrl/⌘ B)"><b>B</b></button>
  <button type="button" aria-label="Italic" title="Italic (Ctrl/⌘ I)"><em>I</em></button>
  <button type="button" aria-label="Edit link" title="Edit link (Ctrl/⌘ K)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 15l6-6M11 6l2-2a5 5 0 0 1 7 7l-3 3M13 18l-2 2a5 5 0 0 1-7-7l3-3"/></svg></button>
  <button type="button" data-action="achievements" aria-label="Saved content" title="Saved content">${icon('library')}</button>`
  bar.onmousedown = (e) => e.preventDefault()
  const actions: Effect[] = ['bold', 'italic', 'href']
  const buttons = bar.querySelectorAll('button')
  const refresh = () => {
    const edit = get()
    const start = edit ? Math.min(edit.caret.anchor, edit.caret.focus) : 0
    const end = edit ? Math.max(edit.caret.anchor, edit.caret.focus) : 0
    actions.forEach((key, i) => {
      buttons[i].disabled = !edit || start === end
      buttons[i].setAttribute(
        'aria-pressed',
        String(!!edit && start !== end && covers(edit.runs, start, end, key)),
      )
    })
    return !!edit && start !== end
  }
  actions.forEach((key, i) => {
    buttons[i].onclick = () => {
      const edit = get()
      if (!edit) return
      const {
        runs,
        caret: { anchor, focus },
        commit,
      } = edit
      const start = Math.min(anchor, focus),
        end = Math.max(anchor, focus)
      if (start === end) return
      if (key === 'href') {
        const current = runs.find((r) => r.start <= start && r.end > start)?.href
        linkDialog(current ?? '', (link) =>
          commit(link === undefined ? runs : toggle(runs, start, end, key, link)),
        )
      } else commit(toggle(runs, start, end, key))
    }
  })
  function shortcut(e: KeyboardEvent) {
    if (e.isComposing || !(e.ctrlKey || e.metaKey) || e.altKey) return
    const i = ['b', 'i', 'k'].indexOf(e.key.toLowerCase())
    if (i < 0) return
    e.preventDefault()
    if (refresh()) buttons[i].click()
  }
  return { bar, refresh, shortcut }
}

export function desktopFormat(
  commit: (field: HTMLElement, caret: Caret, runs: Mark[]) => void,
  remember: (caret: Caret) => void,
) {
  const root = $('#resume')
  function get(): SelectionEdit | undefined {
    const field = document.activeElement
    if (!(field instanceof HTMLElement) || !field.matches('#resume:not(.preview) .field:read-write')) return
    const caret = readCaret(field)
    const binding = fields.get(field.dataset.field!)
    if (!caret || !binding) return
    remember(caret)
    const original = marks(binding)
    return {
      caret,
      runs: original,
      commit: (runs) => {
        if (!field.isConnected) return
        if (original !== runs) commit(field, caret, runs)
        else {
          field.focus({ preventScroll: true })
          restoreCaret(field, caret)
        }
      },
    }
  }
  const { bar, refresh, shortcut } = toolbar(get)
  bar.id = 'selection-tools'
  bar.hidden = true
  // Keyboard shortcuts keep the selection in the field while changing formatting.
  for (const button of bar.querySelectorAll('button')) button.tabIndex = -1
  document.body.append(bar)
  const position = () => {
    if (!(bar.hidden = !refresh())) {
      const rect = getSelection()!.getRangeAt(0).getBoundingClientRect()
      bar.style.left =
        Math.min(
          innerWidth - bar.offsetWidth - 6,
          Math.max(6, rect.left + rect.width / 2 - bar.offsetWidth / 2),
        ) + 'px'
      bar.style.top = (rect.top > 135 ? rect.top - bar.offsetHeight - 8 : rect.bottom + 8) + 'px'
      if (rect.bottom < 60 || rect.top > innerHeight) bar.hidden = true
    }
  }
  document.addEventListener('selectionchange', position)
  $('#workspace').addEventListener('scroll', position, { passive: true })
  window.addEventListener('resize', position)
  root.addEventListener('focusout', () => (bar.hidden = true))
  root.addEventListener('keydown', shortcut)
  root.addEventListener('click', (event) => {
    if (!root.matches('.preview') && (event.target as Element).closest('a')) event.preventDefault()
  })
}

// Let a reviewed replacement carry forward unsaved formatting inside the
// phone sheet. Done and Cancel still belong to the sheet.
export const phoneMarks = new WeakMap<HTMLElement, () => Mark[]>()
export function phoneFormat(control: HTMLInputElement | HTMLTextAreaElement, initial: Mark[]) {
  let runs = initial,
    old = control.value,
    before: Caret | undefined
  const selection = () => ({ anchor: control.selectionStart ?? 0, focus: control.selectionEnd ?? 0 })
  const { bar, refresh, shortcut } = toolbar(() => {
    const caret = selection()
    return {
      caret,
      runs,
      commit: (next) => {
        runs = next
        control.focus({ preventScroll: true })
        control.setSelectionRange(caret.anchor, caret.focus)
        refresh()
      },
    }
  })
  control.addEventListener('beforeinput', () => (before = selection()))
  control.addEventListener('input', (event) => {
    runs = event instanceof CustomEvent ? event.detail : edited(runs, old, control.value, before)
    old = control.value
    before = undefined
    refresh()
  })
  control.addEventListener('keydown', (event) => shortcut(event as KeyboardEvent))
  for (const event of ['select', 'keyup', 'selectionchange', 'pointerup', 'focus'])
    control.addEventListener(event, refresh)
  control.after(bar)
  phoneMarks.set(control, () => runs)
  refresh()
  return () => runs
}
