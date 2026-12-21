import { getJob, publicJob } from './job-providers'
import { $, icon } from './ui'
import './ai-panel.css'

export { publicJob }

export function mountJobImport(host: HTMLElement, id: boolean, onImport: (text: string) => void) {
  const t = (en: string, indo: string) => (id ? indo : en)
  const root = document.createElement('div')
  root.className = 'job-import'
  root.translate = false
  root.innerHTML = `<button type="button" class="ai-start ui-button ui-quiet" aria-expanded="false">${icon('link')}${t('Import job link', 'Impor tautan lowongan')}</button><div class="ai-box" hidden></div>`
  host.append(root)
  const trigger = $('button', root)
  const box = $('.ai-box', root)
  let active: AbortController | undefined
  function close() {
    active?.abort()
    active = undefined
    box.hidden = true
    box.replaceChildren()
    trigger.setAttribute('aria-expanded', 'false')
  }
  function show(initial?: string) {
    close()
    trigger.setAttribute('aria-expanded', 'true')
    box.hidden = false
    box.innerHTML = `
      <label>${t('Public job link', 'Tautan lowongan publik')}<input class="ui-input" type="url" autocomplete="off" placeholder="https://job-boards.greenhouse.io/…"></label>
      <p>${t('Greenhouse, Lever and SmartRecruiters links work here. Loading contacts the job board with just the company and job IDs. No AI credit is used.', 'Gunakan tautan Greenhouse, Lever, atau SmartRecruiters. Saat memuat, hanya ID perusahaan dan lowongan yang dikirim ke situs tersebut. Kredit AI tidak terpakai.')}</p>
      <p class="ai-status" role="status"></p>
      <label hidden>${t('Check the posting before replacing the current text', 'Periksa lowongan sebelum mengganti teks saat ini')}<textarea class="ui-input" rows="6" autocomplete="off" spellcheck="false"></textarea></label>
      <div class="ai-actions"><button type="button" class="ui-button ui-primary" data-load>${t('Load job', 'Muat lowongan')}</button>
      <button type="button" class="ui-button ui-primary" data-use hidden>${t('Use this posting', 'Gunakan lowongan ini')}</button>
      <button type="button" class="ui-button ui-quiet" data-stop>${t('Cancel', 'Batal')}</button></div>`
    const url = $<HTMLInputElement>('input', box)
    const status = $('[role=status]', box)
    const preview = $<HTMLTextAreaElement>('textarea', box)
    const load = $<HTMLButtonElement>('[data-load]', box)
    const use = $<HTMLButtonElement>('[data-use]', box)
    function change() {
      active?.abort()
      active = undefined
      load.disabled = false
      load.hidden = false
      use.hidden = true
      status.textContent = ''
      preview.value = ''
      preview.parentElement!.hidden = true
    }
    url.oninput = change
    url.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        if (!load.hidden && !load.disabled) load.click()
      }
    }
    if (initial === undefined) url.focus()
    else url.value = initial
    preview.oninput = () => {
      use.disabled = !preview.value.trim()
    }
    $('[data-stop]', box).onclick = () => {
      close()
      trigger.focus()
    }
    load.onclick = async () => {
      const job = publicJob(url.value)
      if (!job) {
        status.textContent = t(
          'Use a public Greenhouse, Lever or SmartRecruiters job link or paste the description instead.',
          'Gunakan tautan publik dari Greenhouse, Lever, atau SmartRecruiters atau tempel deskripsi lowongan.',
        )
        return
      }
      const request = new AbortController()
      active = request
      const timer = setTimeout(() => request.abort(), 9000)
      load.disabled = true
      status.textContent = t('Loading job…', 'Memuat lowongan…')
      try {
        const text = await getJob(job, request.signal)
        if (active !== request || !box.isConnected) return
        preview.value = text
        preview.parentElement!.hidden = false
        load.hidden = true
        use.disabled = false
        use.hidden = false
        status.textContent = ''
        preview.focus()
      } catch {
        if (active === request)
          status.textContent = t(
            'This job could not be loaded. Paste the job description to continue.',
            'Lowongan tidak dapat dimuat. Tempel deskripsi untuk melanjutkan.',
          )
      } finally {
        clearTimeout(timer)
        if (active === request) load.disabled = false
      }
    }
    use.onclick = () => {
      const text = preview.value.trim()
      if (!text || use.hidden) return
      close()
      onImport(text)
    }
  }
  trigger.onclick = () => (box.hidden ? show() : close())
  function cleanup() {
    close()
    root.remove()
  }
  // A pasted link can fill this form. Only the writer can initiate a fetch.
  cleanup.prefill = (url: string) => show(url)
  return cleanup
}
