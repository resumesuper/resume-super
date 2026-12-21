import './tools.css'

// Keep each demonstration addressable and leave its edits in place when switching tools.
const chapters = [
  [
    'customize',
    'Design',
    'Desain',
    'M12 3a9 9 0 0 0 0 18h1a2 2 0 0 0 1-4c-2-1 0-3 1-3h3c5 0 4-11-6-11ZM7 11h.1M10 7h.1M15 8h.1',
  ],
  ['writing', 'Writing', 'Menulis', 'M4 20h4L21 7l-4-4L4 16v4Zm10-14 4 4'],
  ['fit', 'Page fit', 'Atur halaman', 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M8 10h8M8 14h5'],
  ['review', 'Review', 'Periksa CV', 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10l2 2 4-4'],
  ['benefits', 'PDF layout', 'Format PDF', 'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6M9 16h4'],
  ['copies', 'Copies', 'Salinan', 'M4 16V3h11M9 8h11v13H9z'],
  ['comparison', 'Job match', 'Lowongan', 'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3'],
  [
    'ai',
    'Try the AI demo',
    'Coba demo AI',
    'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2V8M16 5H22',
  ],
]

export function initTools(root: HTMLElement) {
  const panels = chapters.map(([id]) => document.getElementById(id)!)
  const fragment = () => chapters.findIndex(([id]) => location.hash === '#' + id)
  let current = Math.max(0, fragment())
  function select(index: number) {
    current = index
    panels.forEach((panel, i) => (panel.hidden = i !== current))
    root.querySelectorAll('.tour-index a').forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  function follow() {
    const i = fragment()
    if (i === -1) return
    const panel = panels[i]
    select(i)
    const title = panel.querySelector('h2')!
    title.tabIndex = -1
    title.focus({ preventScroll: true })
    panel.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  // A fragment may come from an old bookmark, the feature menu or browser history.
  window.addEventListener('hashchange', follow)
  // On reload, let the browser finish its own fragment navigation before focusing the heading.
  if (fragment() !== -1) window.addEventListener('load', () => requestAnimationFrame(follow), { once: true })
  return (language: 'en' | 'id') => {
    const id = language === 'id'
    root.innerHTML = `<div class="tool-heading">
 <h2 id="tools-title">${id ? 'Fitur lainnya' : 'More tools'}</h2>
 <a href="/dashboard/?tailor=1">${id ? 'Sesuaikan CV' : 'Tailor to a job'}<svg aria-hidden="true"><use href="#arrow"/></svg></a></div>
 <ul class="tour-index" aria-labelledby="tools-title">${chapters.map(([key, en, local, d]) => `<li><a href="#${key}"><svg aria-hidden="true" viewBox="0 0 24 24" class="tool-art"><path d="${d}"/></svg>${id ? local : en}</a></li>`).join('')}</ul>`
    select(current)
  }
}
