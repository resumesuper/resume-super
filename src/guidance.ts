import type { Resume } from './model'
import { $, icon } from './ui'
import './guidance.css'

export function installGuidance(get: () => Resume) {
  $('.review-btn').insertAdjacentHTML(
    'beforebegin',
    `<button class="writing-trigger" type="button" data-writing-help aria-haspopup="dialog" aria-keyshortcuts="F1" title="Writing help (F1)">${icon('tip')}<span>Writing help</span><span>Examples</span></button>`,
  )
  let last: HTMLElement | undefined
  $('#resume').addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement
    if (target.matches('.field')) last = target
  })
  async function open(start: boolean) {
    const data = get()
    if ($('#writing-help')) return
    const source = start ? $('.start-summary') : $('#resume .fullName')
    const { examples } = await import('./writing-examples')
    if (!source?.isConnected || $('#writing-help') || data !== get()) return
    if (start) {
      if (source.closest('dialog[open]')) examples(false, false, '')
      return
    }
    if ($('dialog[open]:not(#touch-editor)')) return
    if (!data) return
    const sheet = $('#touch-editor')
    const field = sheet ? $('[data-field="' + CSS.escape(sheet.dataset.field!) + '"]', $('#resume')) : last
    const current = field?.isConnected ? field : undefined
    const order = data.sections.find(
      (section) => !section.hidden && ['work', 'school', 'project'].includes(section.kind),
    )
    const useWork =
      current?.closest('[data-kind="work"]') ||
      (!document.body.classList.contains('example-mode') && order?.kind === 'work')
    examples(!!useWork, $('#resume').classList.contains('letter'), data.profile.role, current)
  }
  // Keep the current caret when opening help directly from the page.
  document.addEventListener('mousedown', (event) => {
    if ((event.target as Element).closest('[data-writing-help]') && document.activeElement?.matches('.field'))
      event.preventDefault()
  })
  document.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('[data-writing-help]')
    if (button) open(!!button.closest('.start-summary'))
  })
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key === 'F1' &&
        (event.target as Element).matches('#resume .field, #touch-editor input, #touch-editor textarea')
      ) {
        event.preventDefault()
        open(false)
      }
    },
    true,
  )
}
