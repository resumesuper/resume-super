import { allowed, count, hosted, key } from '../usage'
import './features.css'
import './closing.css'
import { industries } from './industries'
import { why } from './why'
import { waves } from './waves'
import { initTools } from './tools'
import { tour } from './tour'
import { templateId } from '../catalog'
import { initGallery } from './gallery'
import { initDemo } from './demo'
import { initAIExample } from './ai'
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
  const resources = nav.querySelector<HTMLButtonElement>('[aria-controls=resource-links]')!
  const panel = document.getElementById('resource-links')!
  function setResources(open: boolean) {
    resources.setAttribute('aria-expanded', String(open))
    panel.hidden = !open
  }
  function close() {
    setResources(false)
    button.setAttribute('aria-expanded', 'false')
  }
  button.onclick = () => {
    if (expanded()) close()
    else button.setAttribute('aria-expanded', 'true')
  }
  resources.onclick = () => setResources(panel.hidden)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    if (CSS.supports('selector(select:open)') && document.querySelector('select:open')) return
    if (!panel.hidden) {
      resources.focus()
      setResources(false)
    } else if (expanded()) {
      close()
      button.focus()
    }
  })
  function dismiss(e: Event) {
    const target = e.target as Element
    if (button.contains(target)) return
    if (!nav.contains(target) || (e.type === 'click' && target.closest('a'))) close()
    // Wait for a tap to finish before folding a menu above its target.
    else if ((e.type === 'click' || !expanded()) && !resources.parentElement!.contains(target))
      setResources(false)
  }
  document.addEventListener('click', dismiss)
  document.addEventListener('focusin', dismiss)
  matchMedia('(max-width:985px)').addEventListener('change', close)
}

function languages() {
  const pref = 'resumesuper:language'
  const select = document.querySelector<HTMLSelectElement>('#language')!
  const demo = initDemo(document.querySelector<HTMLElement>('#how-it-works')!)
  const gallery = initGallery()
  const tools = initTools(document.getElementById('tools')!)
  const showAIExample = initAIExample(document.getElementById('ai')!)
  const labels = Array.from(document.querySelectorAll<HTMLElement>('[data-id],[data-id-aria]'), (element) => {
    const english = element.getAttribute('aria-label') ?? element.dataset.en ?? element.textContent!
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
    gallery.display(language)
    why(document.getElementById('benefits')!, language)
    tools(language)
    industries(document.getElementById('industries')!, language, gallery.showTemplate)
    demo(language)
    tour(language)
    showAIExample(language)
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
    '.exhibit, .papers, #gallery, .fan, .vault, .custom-stage, .rewrite-pair, .receipt, .fit-pages',
  ))
    observer.observe(area)
}

function returning() {
  const resume = document.querySelector<HTMLElement>('[data-continue]')!
  const create = document.querySelector<HTMLAnchorElement>('#create')!
  const importFile = document.querySelector<HTMLAnchorElement>('#home-import')!
  const links = document.querySelector<HTMLElement>('.pitch-links')!
  const skip = document.querySelector<HTMLAnchorElement>('.skip')!
  let request = 0
  async function check() {
    const version = ++request
    const found = await hasDraft()
    if (version !== request) return
    if (found === !resume.hidden) return
    // Keep one link per destination, in reading and keyboard order.
    resume.hidden = !found
    create.classList.toggle('ui-primary', !found)
    create.classList.toggle('primary', !found)
    skip.setAttribute('href', '#' + (found ? resume.id : create.id))
    if (found) links.prepend(importFile)
    else create.after(importFile)
    importFile.classList.toggle('ui-button', !found)
    importFile.classList.toggle('ui-large', !found)
  }
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void check()
  })
}

// Start the extra typefaces a screen ahead of the design and writing examples.
function prepareFonts() {
  const examples = document.getElementById('why')!
  function enable() {
    examples.classList.add('sample-fonts')
    observer.disconnect()
    examples.removeEventListener('focusin', enable)
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) enable()
    },
    { rootMargin: '850px 0px' },
  )
  // Keyboard and fragment navigation can reach the controls before a scroll.
  examples.addEventListener('focusin', enable)
  observer.observe(examples)
}

const action = editorAction()
if (action) location.replace('/editor/?' + action)
else {
  // Stop in-flight transitions and scripted page changes as soon as the preference changes.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (event) => {
    if (event.matches) document.getAnimations().forEach((animation) => animation.cancel())
  })
  menu()
  const more = document.querySelector<HTMLButtonElement>('.more-questions')!
  more.onclick = () =>
    more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'))
  languages()
  prepareFonts()
  waves()
  returning()
}

if (import.meta.env.MODE === 'pages' && hosted) {
  const control = document.querySelector<HTMLInputElement>('#counts input')!
  const sync = () => {
    try {
      control.disabled = !allowed()
      control.checked = allowed() && localStorage.getItem(key) !== 'off'
    } catch {
      control.checked = false
      control.disabled = true
    }
  }
  control.onchange = () => {
    try {
      if (control.checked) {
        localStorage.removeItem(key)
        count()
      } else localStorage.setItem(key, 'off')
    } catch {
      sync()
    }
  }
  sync()
  addEventListener('storage', sync)
  addEventListener('pageshow', sync)
  document.getElementById('counts')!.hidden = false
  if (location.hash !== '#counts') count()
}
