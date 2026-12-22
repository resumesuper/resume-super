import { LIMITS } from './backup'
import { resume } from './layout'
import { t } from './locale'
import { guidance } from './field-guidance'
import { describeBullet } from './bullet-help'
import { marks } from './marks'
import type { Mark } from './model'
import { phoneFormat } from './format-input'
import { $, all, icon, fields as bindings } from './ui'

const phone = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1024px)')
type AddBullet = (field: HTMLElement, value: string, runs: Mark[]) => void
let addBullet: AddBullet

export function initTouch(insert: AddBullet) {
  addBullet = insert
  // Let scrolling and pinch zoom work. Only suppress the mouse focus that
  // would bring up a second keyboard on the scaled page before the click.
  resume.addEventListener('mousedown', (event) => {
    if (phone.matches && event.button === 0 && (event.target as Element).closest('.field:read-write'))
      event.preventDefault()
  })
  resume.addEventListener('click', (event) => {
    const field = (event.target as Element).closest<HTMLElement>('.field')
    if (field && editOnPhone(field)) event.preventDefault()
  })
  resume.addEventListener('keydown', (event) => {
    const field = event.target as HTMLElement
    if (
      !event.defaultPrevented &&
      event.key === 'Enter' &&
      !event.isComposing &&
      field.matches('.field') &&
      editOnPhone(field)
    )
      event.preventDefault()
  })
}

// iOS and Android can shrink or pan the visual viewport without resizing the
// layout viewport. Keep both the text and Done above the keyboard.
function position(sheet: HTMLDialogElement) {
  const viewport = window.visualViewport
  const height = viewport?.height ?? innerHeight
  const width = viewport?.width ?? innerWidth
  sheet.style.setProperty('--visible-height', height + 'px')
  sheet.style.width = Math.min(width, height < 240 ? 600 : 540) + 'px'
  sheet.style.left = width / 2 + (viewport?.offsetLeft ?? 0) + 'px'
  sheet.style.top = height + (viewport?.offsetTop ?? 0) + 'px'
  sheet.classList.toggle('short-screen', height < 335)
  sheet.classList.toggle('landscape-keyboard', height < 240 && width >= 540)
  sheet.classList.toggle('narrow-screen', width < 300)
}

export function editOnPhone(field: HTMLElement) {
  if (!phone.matches || !field.isContentEditable || resume.matches('.preview, [inert]')) return false

  const sheet = document.createElement('dialog')
  sheet.id = 'touch-editor'
  sheet.setAttribute('aria-labelledby', 'touch-title')
  sheet.innerHTML = `
    <header>
      <div>
        <small id="touch-context"></small>
        <h2 id="touch-title"></h2>
      </div>
      <button type="button" class="icon-btn" aria-label="Save and edit previous field">${icon('next')}</button>
      <button type="button" class="icon-btn next-field" aria-label="Save and edit next field"><span>Next</span>${icon('next')}</button>
    </header>
    <form>
      <div class="touch-tools">
        <button type="button" class="ui-button" data-skip-section hidden>Skip section</button>
        <button type="button" class="ui-button" data-bullet-help aria-keyshortcuts="Alt+Enter" aria-haspopup="dialog" hidden></button>
        <button type="button" id="touch-actions" class="icon-btn">${icon('more')}</button>
        <button type="button" data-writing-help class="icon-btn" aria-label="Writing help">${icon('tip')}</button>
      </div>
      <p id="touch-guide"></p>
      <div id="touch-error" role="alert"></div>
      <footer>
        <button type="button" class="btn text-btn">Cancel</button>
        <button type="button" class="btn add">${icon('plus')}Add bullet</button>
        <button type="submit" class="btn primary">Done</button>
      </footer>
    </form>`
  const [back, next, actions, cancel, add, done] = sheet.querySelectorAll<HTMLButtonElement>(
    'button:not([data-writing-help], [data-bullet-help], [data-skip-section])',
  )
  const form = $('form', sheet)
  const guide = $('#touch-guide', sheet)
  const error = $('#touch-error', sheet)
  const tools = $('.touch-tools', sheet)
  const skip = $('[data-skip-section]', sheet)
  const help = $('[data-bullet-help]', sheet)
  const fields = all('.field', resume)
  let control: HTMLInputElement | HTMLTextAreaElement
  let inserting = false
  let initial = ''
  let formatting: () => Mark[], original: Mark[]

  // Tapping a heading still edits it. Moving through personal details should
  // never drop someone into a heading where they expect to type an answer.
  function adjacent(direction: -1 | 1) {
    let index = fields.indexOf(field) + direction
    while (fields[index]?.matches('.section-name')) index += direction
    return fields[index]
  }

  function show(target: HTMLElement, newBullet = false) {
    sheet.dataset.field = target.dataset.field!
    field = target
    inserting = newBullet
    back.disabled = !adjacent(-1)
    next.disabled = !adjacent(1)
    back.hidden = next.hidden = newBullet
    const record = target.closest('.record')
    const bullet = target.closest<HTMLElement>('.bullet')
    // Give people a full-size route to menus that shrink with the page.
    const bulletMenu = bullet?.querySelector<HTMLButtonElement>('[data-action="line-menu"]')
    const entryMenu = record?.querySelector<HTMLButtonElement>('[data-action="entry-menu"]')
    const sectionMenu = target
      .closest('.part')
      ?.querySelector<HTMLButtonElement>('[data-action="section-menu"]')
    const menu = bulletMenu ?? entryMenu ?? sectionMenu
    actions.hidden = newBullet || !menu
    const subject = bulletMenu ? 'bullet' : entryMenu ? 'entry' : 'section'
    actions.setAttribute('aria-label', 'Save and manage ' + subject)
    actions.onclick = () => {
      if (!menu) return
      save()
      finish()
      menu.focus({ preventScroll: true })
      menu.click()
    }
    add.hidden = newBullet || !bullet || record!.querySelectorAll('.bullet').length >= LIMITS.lines
    // Several entries can share a field label such as "Dates". Show where
    // the edit belongs even when the keyboard covers the original text.
    const context = $('#touch-context', sheet)
    const group = target.closest<HTMLElement>('.part, .personal')
    const section = group?.querySelector('.section-name')
    const organization = record?.querySelector('.subtitle')
    const steps = group ? all('.field:not(.section-name)', group) : all('[data-field^="letter."]', resume)
    const index = steps.indexOf(target)
    // Skipping is only navigation. It never hides a section or deletes a field.
    const following =
      !newBullet &&
      group?.matches('.part') &&
      index === 0 &&
      steps.every((step) => !step.textContent?.trim()) &&
      fields
        .slice(fields.indexOf(target) + 1)
        .find((step) => !group.contains(step) && !step.matches('.section-name'))
    skip.onclick = () => {
      if (following && !control.value.trim()) show(following)
    }
    help.hidden = !bullet
    context.textContent = [
      !newBullet && index >= 0 && steps.length > 1 ? `${index + 1}/${steps.length}` : '',
      !group ? t('Cover letter') : group.matches('.personal') ? t('Personal Details') : '',
      section !== target && !target.matches('.plain .body') ? section?.textContent : '',
      organization !== target ? organization?.textContent : '',
    ]
      .filter(Boolean)
      .join(' · ')
    context.hidden = !context.textContent
    const label = bullet ? 'Bullet ' + (Number(bullet.dataset.line) + 1) : target.dataset.hint!
    $('#touch-title', sheet).textContent = newBullet ? 'New bullet' : label
    $('.format-bar', form)?.remove()
    control?.remove()
    const value = newBullet ? '' : target.textContent || ''
    // Existing backups can include line breaks in a short field. A native
    // single-line input silently deletes them even when just moving through.
    control = document.createElement(target.matches('.body') || /[\r\n]/.test(value) ? 'textarea' : 'input')
    control.maxLength = target.matches('.body') ? LIMITS.line : LIMITS.field
    control.setAttribute('aria-labelledby', 'touch-title')
    control.placeholder = target.dataset.hint!
    control.value = value
    initial = control.value
    control.autofocus = true
    if (target.matches('.email, .phone, .website')) {
      control.inputMode = target.matches('.phone') ? 'tel' : target.matches('.email') ? 'email' : 'url'
      control.autocapitalize = 'off'
      control.spellcheck = false
    }
    if (control instanceof HTMLInputElement) control.enterKeyHint = 'done'
    guide.textContent = guidance(target)
    control.setAttribute('aria-describedby', context.hidden ? guide.id : context.id + ' ' + guide.id)
    // Keep a new bullet local until it has actual text. Cancel and Escape
    // should never leave a blank row or an undo step behind.
    function checkText() {
      error.textContent = ''
      const empty = !control.value.trim()
      skip.hidden = !following || !empty
      if (bullet) describeBullet(help, control.value)
      done.disabled = newBullet && empty
      add.disabled = empty
    }
    control.oninput = checkText
    control.onpaste = (event) => {
      const pasted = event.clipboardData?.getData('text/plain').replace(/\r\n?/g, '\n')
      const selected = (control.selectionEnd ?? 0) - (control.selectionStart ?? 0)
      if (pasted && control.value.length - selected + pasted.length > control.maxLength) {
        event.preventDefault()
        error.textContent = 'Too much text to paste here. Try a shorter selection.'
      }
    }
    checkText()
    form.prepend(control)
    original = newBullet ? [] : marks(bindings.get(target.dataset.field!)!)
    formatting = phoneFormat(control, original, target)
    tools.prepend($('.format-bar', form))
    if (!sheet.open) sheet.showModal()
    control.focus({ preventScroll: true })
    if (document.body.classList.contains('example-mode')) control.select()
  }

  function hasPendingEdit() {
    if (control.value !== initial) return true
    const runs = formatting()
    return runs !== original && JSON.stringify(runs) !== JSON.stringify(original)
  }
  // The draft's autosave only sees a phone edit after it is confirmed.
  // Request a browser warning on reload without making Cancel irreversible.
  function warnIfEditing(event: BeforeUnloadEvent) {
    if (!hasPendingEdit()) return
    event.preventDefault()
    event.returnValue = true
  }
  function save() {
    if (!inserting && !hasPendingEdit()) return
    const runs = formatting()
    const text = control.value.trim() ? control.value : ''
    if (inserting) {
      const index = fields.indexOf(field)
      addBullet(field, text, runs)
      field = all('.field', resume)[index + 1]
    } else if (field.textContent !== text || runs !== original) {
      field.textContent = text
      field.dispatchEvent(new CustomEvent('input', { bubbles: true, detail: text ? runs : [] }))
    }
  }

  function finish() {
    window.removeEventListener('beforeunload', warnIfEditing)
    window.visualViewport?.removeEventListener('resize', reposition)
    window.visualViewport?.removeEventListener('scroll', reposition)
    sheet.close()
    sheet.remove()
    // Return keyboard and assistive technology users to the edited field
    // without reopening the on-screen keyboard on the tiny original text.
    field.inputMode = 'none'
    field.focus({ preventScroll: true })
    field.addEventListener('blur', () => field.removeAttribute('inputmode'), { once: true })
    field.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  back.onclick = next.onclick = (event) => {
    const target = adjacent(event.currentTarget === back ? -1 : 1)
    if (!target) return
    save()
    show(target)
  }
  add.onclick = () => {
    save()
    show(field, true)
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    if (done.disabled) return
    save()
    finish()
  }
  cancel.onclick = finish
  sheet.oncancel = (event) => {
    event.preventDefault()
    finish()
  }
  sheet.onkeydown = (event) => {
    // Keep native text undo scoped to the editor until Done.
    event.stopPropagation()
    if (!event.isComposing && event.altKey && event.key === 'Enter' && !help.hidden) {
      event.preventDefault()
      help.click()
      return
    }
    if (!event.isComposing && (event.ctrlKey || event.metaKey) && ['Enter', 's'].includes(event.key)) {
      event.preventDefault()
      done.click()
    }
  }
  const reposition = () => position(sheet)
  document.body.append(sheet)
  reposition()
  window.visualViewport?.addEventListener('resize', reposition)
  window.visualViewport?.addEventListener('scroll', reposition)
  show(field)
  window.addEventListener('beforeunload', warnIfEditing)
  return true
}
