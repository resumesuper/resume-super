import './features.css'
import './waves.css'
import { waves } from './waves'
import { tour } from './tour'
import { templateId } from '../catalog'
import { initGallery } from './gallery'
import { initDemo } from './demo'
import { hasDraft } from './returning'

// Keep old editor bookmarks working. Forward only known actions and design IDs.
function editorAction() {
  const params = new URLSearchParams(location.search)
  const safe = new URLSearchParams()
  for (const key of ['restore', 'library', 'example', 'start', 'import'])
    if (params.has(key)) safe.set(key, '1')
  if (params.has('template')) safe.set('template', templateId(params.get('template')!))
  return safe.toString()
}

function menu() {
  const button = document.querySelector<HTMLButtonElement>('.menu')!
  const nav = document.querySelector('nav')!
  const expanded = () => button.getAttribute('aria-expanded') === 'true'
  const close = () => button.setAttribute('aria-expanded', 'false')
  button.onclick = () => button.setAttribute('aria-expanded', String(!expanded()))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && expanded()) {
      close()
      button.focus()
    }
  })
  document.addEventListener('click', (e) => {
    const target = e.target as Element
    if (!button.contains(target) && (!nav.contains(target) || target.closest('a'))) close()
  })
  document.addEventListener('focusin', (e) => {
    const target = e.target as Element
    if (target !== button && !nav.contains(target)) close()
  })
  matchMedia('(max-width:985px)').addEventListener('change', close)
}

function practice(root: HTMLElement, language: 'en' | 'id') {
  initDemo(root, language)
  const button = root.querySelector<HTMLButtonElement>('[data-demo-pdf]')!
  const status = root.querySelector<HTMLElement>('[data-demo-status]')!
  const id = language === 'id'
  button.onclick = async () => {
    const paper = root.querySelector<HTMLElement>('[data-demo-paper]')!.cloneNode(true) as HTMLElement
    button.disabled = true
    status.textContent = id ? 'Menyiapkan PDF…' : 'Preparing PDF…'
    try {
      const { downloadSample } = await import('./sample-pdf')
      if (!button.isConnected) return
      await downloadSample(paper)
      status.textContent = id ? 'PDF contoh siap.' : 'Sample PDF ready.'
    } catch (error) {
      status.textContent =
        error instanceof Error && error.message === 'Browser font fallback required'
          ? id
            ? 'Beberapa karakter tidak didukung. Ganti karakter tersebut lalu coba lagi.'
            : 'Some characters are unsupported. Replace them and try again.'
          : id
            ? 'PDF belum bisa dibuat. Coba lagi.'
            : 'Couldn’t create the PDF. Please try again.'
    } finally {
      button.disabled = false
    }
  }
}

function languages() {
  const pref = 'resumesuper:language'
  const select = document.querySelector<HTMLSelectElement>('#language')!
  const demo = document.querySelector<HTMLElement>('#how-it-works')!
  const gallery = initGallery()
  const labels = Array.from(document.querySelectorAll<HTMLElement>('[data-id],[data-id-aria]'), (element) => {
    const english = element.getAttribute('aria-label') ?? element.textContent!
    return (id: boolean) => {
      if (element.dataset.idAria) element.setAttribute('aria-label', id ? element.dataset.idAria : english)
      else element.textContent = id ? element.dataset.id! : english
    }
  })
  function display(id: boolean) {
    const language = id ? 'id' : 'en'
    select.value = language
    document.documentElement.lang = language
    document.title = id ? 'ResumeSuper · Pembuat CV gratis' : 'ResumeSuper · Free resume builder'
    document.querySelector('.language span')!.textContent = language.toUpperCase()
    labels.forEach((render) => render(id))
    gallery(language)
    practice(demo, language)
    tour(language)
    revealExamples()
  }
  select.onchange = () => {
    display(select.value === 'id')
    try {
      localStorage.setItem(pref, select.value)
    } catch {
      /* Optional preference. */
    }
  }
  const saved = () => {
    try {
      return localStorage.getItem(pref) === 'id'
    } catch {
      return false
    }
  }
  display(saved())
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && saved() !== (document.documentElement.lang === 'id')) display(saved())
  })
}

let observer: IntersectionObserver | undefined
function revealExamples() {
  observer?.disconnect()
  // Start each example once, when someone actually reaches it. Keep the
  // finished state visible with reduced motion and in background tabs.
  observer = new IntersectionObserver(
    (entries, current) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('arrived')
        current.unobserve(entry.target)
      }
    },
    { threshold: 0.24 },
  )
  for (const area of document.querySelectorAll(
    '.exhibit, .papers, .demo-stage, #gallery, .fan, .custom-stage, .rewrite-pair, .vault, .samples, .fit-pages',
  ))
    observer.observe(area)
}

function returning() {
  const editor = document.querySelector<HTMLElement>('[data-editor]')!
  const resume = document.querySelector<HTMLElement>('[data-continue]')!
  let request = 0
  async function check() {
    const version = ++request
    const found = await hasDraft()
    if (version !== request) return
    editor.hidden = found
    resume.hidden = !found
  }
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void check()
  })
}

// Start the extra typefaces a screen ahead of the design and writing examples.
function prepareFonts() {
  const examples = document.getElementById('why')!
  new IntersectionObserver(
    ([entry], observer) => {
      if (!entry.isIntersecting) return
      examples.classList.add('sample-fonts')
      observer.disconnect()
    },
    { rootMargin: '850px 0px' },
  ).observe(examples)
}

const action = editorAction()
if (action) location.replace('/editor/?' + action)
else {
  menu()
  languages()
  prepareFonts()
  waves()
  returning()
}
