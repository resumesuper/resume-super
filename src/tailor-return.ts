import { onStatus } from './ai-session'
import { $, icon } from './ui'

// Only an explicit move from the job step to resume setup carries text.
// Nothing goes into a URL, history entry, draft or browser storage.
export type FollowSetup = (id?: string, clear?: boolean, fresh?: boolean) => void
type Job = { text: string; clear: () => void }
let held: Job | undefined

export function takeJob() {
  const text = held?.text
  held?.clear()
  return text
}

export function holdJob(text: string, changed: (watch?: FollowSetup) => void, draft?: string) {
  if (!text.trim()) return
  const bar = document.createElement('aside')
  bar.id = 'return-job'
  bar.innerHTML = `<span>Job in this tab</span>
  <button type="button" data-action="ai-tailor">Return to job</button>
  <button type="button" aria-label="Clear job description">${icon('x')}</button>`
  const lifetime = new AbortController()
  const clear = () => {
    if (lifetime.signal.aborted) return
    lifetime.abort()
    bar.remove()
    held = undefined
    changed()
  }
  held = { text, clear }

  changed((id, leave, fresh) => {
    // Follow only the first new resume. Do not offer this posting to an
    // unrelated document, a letter or the next person opening the library.
    if (leave || (draft ? draft !== id : id && !fresh)) return clear()
    draft = id
  })
  $('button:last-child', bar).onclick = () => {
    clear()
    const target = $<HTMLElement>('#dashboard:not([hidden]) [data-action=ai-tailor], .review-btn')
    target?.focus()
  }
  onStatus((_, reason) => {
    if (reason) clear()
  }, lifetime.signal)
  window.addEventListener('pagehide', clear, { signal: lifetime.signal })
  document.body.prepend(bar)
}
