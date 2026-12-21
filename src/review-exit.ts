import './review-exit.css'

// These forms deliberately have no draft until the writer approves the result.
// Keep the live inputs in place while asking, including across browser Back.
export function reviewExit(
  dialog: HTMLDialogElement,
  root: HTMLElement,
  changed: () => boolean,
  labels: { question: string; keep: string; discard: string },
) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const active = () => !signal.aborted && dialog.open && dialog.contains(root)
  let prompt: HTMLElement | undefined
  let origin: HTMLElement | null = null
  let scroll = 0
  function dispose() {
    lifetime.abort()
    prompt?.remove()
    prompt = undefined
  }
  function stay() {
    prompt?.remove()
    prompt = undefined
    dialog.scrollTop = scroll
    if (origin && dialog.contains(origin)) origin.focus({ preventScroll: true })
  }
  function exit(next = () => dialog.close()) {
    if (!active()) return
    if (prompt) return stay()
    if (!changed()) return next()
    confirm(() => {
      dispose()
      next()
    }, labels)
  }
  // Losing an in-progress edit inside a step also needs a decision. Discarding
  // just that edit leaves the exit guard active for the rest of the form.
  function confirm(next: () => void, copy: typeof labels) {
    if (!active() || prompt) return
    origin = document.activeElement instanceof HTMLElement ? document.activeElement : null
    scroll = dialog.scrollTop
    prompt = document.createElement('section')
    prompt.className = 'review-exit'
    prompt.translate = false
    prompt.setAttribute('role', 'alertdialog')
    prompt.setAttribute('aria-modal', 'true')
    prompt.setAttribute('aria-label', copy.question)
    const question = document.createElement('h2')
    question.textContent = copy.question
    const keep = document.createElement('button')
    keep.type = 'button'
    keep.className = 'ui-button ui-primary'
    keep.dataset.keep = ''
    keep.textContent = copy.keep
    keep.onclick = stay
    const discard = document.createElement('button')
    discard.type = 'button'
    discard.className = 'ui-button'
    discard.dataset.discard = ''
    discard.textContent = copy.discard
    discard.onclick = () => {
      prompt?.remove()
      prompt = undefined
      next()
    }
    prompt.append(question, keep, discard)
    dialog.append(prompt)
    keep.focus()
  }
  // Repeated native close requests can become non-cancelable. Handle an
  // explicit Escape before the browser closes the form behind the prompt.
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key !== 'Escape' ||
        event.isComposing ||
        event.defaultPrevented ||
        !active() ||
        (!prompt && !changed())
      )
        return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) exit()
    },
    { signal },
  )
  dialog.addEventListener(
    'cancel',
    (event) => {
      if (!active() || (!prompt && !changed())) return
      event.preventDefault()
      exit()
    },
    { signal },
  )
  dialog.addEventListener(
    'close',
    () => {
      // The editor can reopen the same dialog before a queued close fires.
      if (!active()) dispose()
    },
    { signal },
  )
  window.addEventListener(
    'beforeunload',
    (event) => {
      if (active() && changed()) event.preventDefault()
    },
    { signal },
  )
  return { exit, confirm, dispose }
}
