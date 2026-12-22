// Loaded together before the first draft opens. In particular, a phone
// needs the full-size input synchronously when a field receives focus.
export { desktopFormat, typing } from './format-input'
export { linkDialog } from './link'
export { guidance } from './field-guidance'
export { editOnPhone, initTouch } from './touch'
export { installBulletHelp } from './bullet-help'

// Keep the native dialog's Escape and focus return while anchoring short
// action menus to the paper. Touch sheets retain their full-width layout.
export function anchorMenu(dialog: HTMLDialogElement, button: HTMLElement) {
  if (!matchMedia('(pointer: fine) and (min-width: 761px)').matches) return
  dialog.classList.add('at-field')
  const place = () => {
    const rect = button.getBoundingClientRect()
    const x =
      rect.right + dialog.offsetWidth + 16 < innerWidth ? rect.right + 8 : rect.left - dialog.offsetWidth - 8
    const y =
      rect.bottom + dialog.offsetHeight + 16 < innerHeight
        ? rect.bottom + 6
        : rect.top > dialog.offsetHeight + 16
          ? rect.top - dialog.offsetHeight - 6
          : rect.top
    dialog.style.setProperty(
      '--menu-left',
      Math.max(8, Math.min(innerWidth - dialog.offsetWidth - 8, x)) + 'px',
    )
    dialog.style.setProperty(
      '--menu-top',
      Math.max(8, Math.min(innerHeight - dialog.offsetHeight - 8, y)) + 'px',
    )
  }
  place()
  const observer = new ResizeObserver(place)
  observer.observe(dialog)
  window.addEventListener('resize', place)
  dialog.addEventListener(
    'close',
    () => {
      window.removeEventListener('resize', place)
      observer.disconnect()
    },
    { once: true },
  )
}
