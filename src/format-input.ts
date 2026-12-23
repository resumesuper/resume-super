import type { Mark } from './model'
import { edited } from './marks'
import { $ } from './ui'
import { readCaret, type Caret } from './selection'
import { t } from './locale'

export const phoneLayout = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1024px)')
export type Control = HTMLInputElement | HTMLTextAreaElement
export type Commit = (field: HTMLElement, caret: Caret, runs: Mark[], text?: string) => void
export type Command = (field: HTMLElement, action: string) => void

// An empty caret carries a transient typing style, never a zero-length mark in a draft.
export const typing = new WeakMap<
  HTMLElement,
  {
    key: string
    apply: (runs: Mark[], old: string, value: string, caret?: Caret) => Mark[]
    active: (key: string) => boolean
    offset: number
  }
>()
export const phoneMarks = new WeakMap<HTMLElement, () => Mark[]>()

// Capture browser shortcuts even when a slow connection delays the first toolbar.
// Never replay a queued command on a different field or document.
type Handle = (action: string, navigation?: string[]) => void
function shortcuts(root: HTMLElement, ready: Promise<Handle | undefined>, desktop = false) {
  // While the toolbar downloads, End and Enter still target the paper.
  // Keep navigation with the requested toolbar so Enter cannot split a bullet.
  let pending: string[] | undefined
  const cancel = () => (pending = undefined)
  if (desktop) root.addEventListener('focusout', cancel)
  const press = (e: KeyboardEvent) => {
    if (pending) {
      if (!e.isComposing && ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        pending.push(e.key)
        return
      }
      cancel()
    }
    if (e.isComposing || (desktop && !(e.target as HTMLElement).isContentEditable)) return
    const action =
      desktop && e.altKey && e.key === 'F10'
        ? 'focus'
        : (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey
          ? ['bold', 'italic', 'underline', 'href']['biuk'.indexOf(e.key.toLowerCase())]
          : undefined
    if (!action) return
    e.preventDefault()
    const target = e.target
    const navigation = action === 'focus' ? (pending = []) : undefined
    void ready.then((run) => {
      if (navigation && navigation !== pending) return
      if (navigation) cancel()
      if (target === document.activeElement) run?.(action, navigation)
    })
  }
  root.addEventListener('keydown', press)
  return () => {
    root.removeEventListener('keydown', press)
    root.removeEventListener('focusout', cancel)
  }
}

// The same toolbar serves the paper and the phone's provisional text input.
// Load it at the first edit, keeping startup and the document library lean.
export function desktopFormat(
  commit: Commit,
  remember: (caret: Caret) => void,
  command: Command,
  toast: (message: string) => void,
) {
  const root = $('#resume')
  function start(e: FocusEvent) {
    if (phoneLayout.matches || !(e.target as HTMLElement).isContentEditable) return
    root.removeEventListener('focusin', start)
    const ready = import('./format')
      .then(({ mountDesktop }) => mountDesktop(commit, command, toast))
      .catch(() => {
        remove()
        root.addEventListener('focusin', start)
        toast('Could not load this tool. Close and try again.')
        return undefined
      })
    const remove = shortcuts(root, ready, true)
  }
  root.addEventListener('focusin', start)
  root.addEventListener('click', (e) => {
    if (!root.matches('.preview') && (e.target as Element).closest('a')) e.preventDefault()
  })
  // WebKit can clear its native range before the Document options button gains focus.
  document.addEventListener('selectionchange', () => {
    const field = document.activeElement
    if (field instanceof HTMLElement && field.dataset.field && root.contains(field)) {
      const caret = readCaret(field)
      if (caret) remember(caret)
    }
  })
}

export function phoneFormat(control: Control, initial: Mark[], field: HTMLElement) {
  let runs = initial,
    old = control.value,
    before: Caret | undefined
  const selection = () => ({ anchor: control.selectionStart ?? 0, focus: control.selectionEnd ?? 0 })
  control.addEventListener('beforeinput', () => (before = selection()))
  control.addEventListener('input', (event) => {
    if (event instanceof CustomEvent) runs = event.detail
    else {
      runs = edited(runs, old, control.value, before)
      runs = typing.get(control)?.apply(runs, old, control.value, before) ?? runs
    }
    old = control.value
    before = undefined
  })
  const read = () => runs
  phoneMarks.set(control, read)
  const bar = document.createElement('div')
  bar.className = 'format-bar'
  control.after(bar)
  const ready = import('./format')
    .then(({ mountPhone }) => {
      if (control.isConnected)
        return mountPhone(bar, control, field, selection, read, (next) => (runs = next))
    })
    .catch(() => {
      if (control.isConnected)
        $('#touch-error').textContent = t('Could not load this tool. Close and try again.')
      return undefined
    })
  shortcuts(control, ready)
  return read
}
