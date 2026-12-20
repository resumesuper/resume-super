import { $, icon } from './ui'
import './ai-panel.css'

// Rebuild one documented public job resource from two bounded identifiers.
// Never visit a user-provided URL or follow a redirect.
export function publicJob(input: string) {
  const found =
    /^https:\/\/(?:job-)?boards\.greenhouse\.io\/([a-zA-Z0-9_-]{1,80})\/jobs\/([1-9]\d{0,14})\/?(?:[?#][^\s]*)?$/.exec(
      input.trim(),
    )
  if (!found) return null
  return {
    board: found[1],
    id: found[2],
    url: 'https://boards-api.greenhouse.io/v1/boards/' + found[1] + '/jobs/' + found[2],
  }
}
function cleanText(text: string) {
  // Greenhouse encodes the HTML in JSON. Decode entities without creating
  // an HTML document, loading images or running any code from the posting.
  const names: Record<string, string> = {
    amp: '&',
    quot: '"',
    lt: '<',
    gt: '>',
    apos: "'",
    nbsp: ' ',
    ndash: '–',
    mdash: '—',
    rsquo: '’',
    lsquo: '‘',
    bull: '•',
  }
  function decode(value: string) {
    return value.replace(/&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z]{2,10});/gi, (whole, key: string) => {
      if (key[0] !== '#') return Object.hasOwn(names, key) ? names[key] : whole
      const n = Number(key.slice(1).replace(/^x/i, '0x'))
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '
    })
  }
  return decode(decode(text))
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(?:p|li|h[1-6]|br|div|ul|ol|tr)\b[^>]*>/gi, '\n')
    .replace(/<[^<>]{1,2000}>/g, '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}
async function getJob(job: NonNullable<ReturnType<typeof publicJob>>, signal: AbortSignal) {
  const r = await fetch(job.url, {
    signal,
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  if (!r.ok || !r.headers.get('content-type')?.includes('application/json') || !r.body) throw Error()
  const reader = r.body.getReader()
  let raw = '',
    size = 0
  const decoder = new TextDecoder()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > 512_000) throw Error()
      raw += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel()
  }
  const { id, title, content } = JSON.parse(raw + decoder.decode())
  if (String(id) !== job.id || typeof title !== 'string' || typeof content !== 'string') throw Error()
  const body = cleanText(content)
  if (!body) throw Error()
  return cleanText(title) + '\n' + body
}

export function mountJobImport(host: HTMLElement, id: boolean, onImport: (text: string) => void) {
  const t = (en: string, indo: string) => (id ? indo : en)
  const root = document.createElement('div')
  root.className = 'job-import'
  root.translate = false
  root.innerHTML = `<button type="button" class="ai-start ui-button ui-quiet" aria-expanded="false">${icon('link')}${t('Import Greenhouse link', 'Impor tautan Greenhouse')}</button><div class="ai-box" hidden></div>`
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
  trigger.onclick = () => {
    if (!box.hidden) return close()
    trigger.setAttribute('aria-expanded', 'true')
    box.hidden = false
    box.innerHTML = `
      <label>${t('Public job link', 'Tautan lowongan publik')}<input class="ui-input" type="url" autocomplete="off" placeholder="https://job-boards.greenhouse.io/…"></label>
      <p>${t('Load a public job from Greenhouse using only its board and job ID. No AI attempt is used.', 'Muat lowongan publik dari Greenhouse hanya dengan ID perusahaan dan lowongan. Kuota AI tidak terpakai.')}</p>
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
      if (e.key === 'Enter') {
        e.preventDefault()
        if (!load.hidden && !load.disabled) load.click()
      }
    }
    url.focus()
    $('[data-stop]', box).onclick = () => {
      close()
      trigger.focus()
    }
    load.onclick = async () => {
      const job = publicJob(url.value)
      if (!job) {
        status.textContent = t(
          'Use a public Greenhouse job link or paste the description instead.',
          'Gunakan tautan lowongan Greenhouse publik atau tempel deskripsinya.',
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
  return () => {
    close()
    root.remove()
  }
}
