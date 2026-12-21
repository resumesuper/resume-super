import { $ } from './ui'
import { t } from './locale'
import { resume, workspace } from './layout'

export function describeBullet(button: HTMLElement, text: string) {
  const label = t(text.trim() ? 'Improve this bullet' : 'Help me start')
  if (button.textContent !== label) button.textContent = label
}

// Keep the action out of the paper and its reading order. When zoom or a
// pinned panel takes the margin, keep the same button in the sidebar.
export function installBulletHelp(closePanel: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'ui-button bullet-help'
  button.dataset.bulletHelp = ''
  button.hidden = true
  button.setAttribute('aria-keyshortcuts', 'Alt+Enter')
  button.setAttribute('aria-haspopup', 'dialog')
  button.title = 'Alt + Enter'
  $('#controls').before(button)
  let active: HTMLElement | undefined
  function position() {
    if (!active?.isConnected || resume.classList.contains('preview')) {
      button.hidden = true
      active = undefined
      return
    }
    const page = resume.getBoundingClientRect()
    const area = workspace.getBoundingClientRect()
    const rect = active.getBoundingClientRect()
    const aside = area.right - page.right >= 168 && rect.bottom > area.top + 60 && rect.top < area.bottom
    button.classList.toggle('beside-paper', aside)
    if (aside) {
      button.style.left = page.right + 8 + 'px'
      button.style.top = Math.max(area.top + 62, Math.min(rect.top - 8, area.bottom - 54)) + 'px'
    }
  }
  function update(event: Event) {
    const el = event.target as HTMLElement
    if (!el.matches('.field')) return
    active = el.closest('.bullet') ? el : undefined
    button.hidden = !active
    if (active) {
      describeBullet(button, el.textContent ?? '')
      position()
    }
  }
  resume.addEventListener('focusin', update)
  resume.addEventListener('input', update)
  workspace.addEventListener('scroll', position, { passive: true })
  const sizing = new ResizeObserver(position)
  sizing.observe($('#bounds'))
  sizing.observe(workspace)
  button.onmousedown = (event) => event.preventDefault()
  resume.addEventListener('keydown', (event) => {
    if (event.altKey && event.key === 'Enter' && !event.isComposing && event.target === active) {
      event.preventDefault()
      button.click()
    }
  })
  document.addEventListener('click', async (event) => {
    const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-bullet-help]')
    if (!trigger) return
    const sheet = trigger.closest<HTMLElement>('#touch-editor')
    const input = sheet ? $<HTMLInputElement | HTMLTextAreaElement>('input, textarea', sheet) : undefined
    const field = sheet ? $('[data-field="' + CSS.escape(sheet.dataset.field!) + '"]', resume) : active
    if (!field?.isConnected) return
    if (workspace.inert && !sheet) {
      closePanel()
      field.focus({ preventScroll: true })
    }
    const pending = new AbortController()
    const cancel = () => pending.abort()
    for (const name of ['keydown', 'pointerdown', 'input', 'pagehide'])
      window.addEventListener(name, cancel, { signal: pending.signal, capture: true })
    trigger.setAttribute('aria-busy', 'true')
    try {
      const { showRewrite } = await import('./ai-rewrite')
      if (
        !pending.signal.aborted &&
        !$('dialog[open]:not(#touch-editor)') &&
        (sheet ? input?.isConnected : active === field && !$('#touch-editor'))
      )
        showRewrite(field, '', input, undefined, true)
    } catch {
      if (pending.signal.aborted) return
      const message = sheet ? $('#touch-error', sheet) : document.createElement('p')
      message.setAttribute('role', 'alert')
      message.textContent = t('Could not load this tool. Close and try again.')
      if (!sheet) {
        trigger.after(message)
        setTimeout(() => message.remove(), 4000)
      }
    } finally {
      cancel()
      trigger.removeAttribute('aria-busy')
    }
  })
}
