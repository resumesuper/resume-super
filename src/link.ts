import { $ } from './ui'
import { safeLink } from './marks'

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
