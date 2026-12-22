import './tools.css'

// Share the paper, enamel and metallic finishes across the little desk objects.
const materials = `<svg class="tool-materials" aria-hidden="true"><defs>
  <linearGradient id="tool-blue" x1=".1" x2=".8" y2="1">
    <stop stop-color="#87d8ff"/><stop offset=".5" stop-color="#4a9eed"/><stop offset="1" stop-color="#4057bb"/>
  </linearGradient>
  <linearGradient id="tool-mint" x1=".1" x2=".85" y2="1">
    <stop stop-color="#93fbe0"/><stop offset=".46" stop-color="#34d6ba"/><stop offset="1" stop-color="#029780"/>
  </linearGradient>
  <linearGradient id="tool-deep" x2="1" y2="1">
    <stop stop-color="#347cbb"/><stop offset="1" stop-color="#143365"/>
  </linearGradient>
  <linearGradient id="tool-paper" x1=".35" x2=".65" y2="1">
    <stop stop-color="white"/><stop offset=".72" stop-color="#edf6ff"/><stop offset="1" stop-color="#c3ddf9"/>
  </linearGradient>
  <linearGradient id="tool-metal" x2="0" y2="1">
    <stop stop-color="#83a6cc"/><stop offset=".4" stop-color="#effaff"/><stop offset="1" stop-color="#83a5d4"/>
  </linearGradient>
  <g id="tool-swatch">
    <rect x="13" y="7" width="26" height="79" rx="6" stroke="#fff" stroke-opacity=".8"/>
    <path d="M14 28h24v18H14Z" fill="#fff" opacity=".18"/>
    <path d="M14 46h24v18H14Z" fill="#fff" opacity=".4"/>
    <path d="M14 28h24M14 46h24M14 64h24" stroke="white"/>
  </g>
  <g id="tool-resume">
    <rect x="22" y="10" width="50" height="65" rx="6" stroke="#ffffffcf" />
    <circle cx="35" cy="25" r="7" fill="currentColor"/>
    <path d="M49 22h13M49 28h8M32 41h29M32 49h29M32 57h18" stroke="currentColor" stroke-width="4"/>
  </g>
</defs></svg>`

const illustrations = {
  customize: `<use href="#tool-swatch" transform="rotate(82 26 73)" fill="url(#tool-deep)"/>
    <use href="#tool-swatch" transform="rotate(54 26 73)" fill="url(#tool-blue)"/>
    <use href="#tool-swatch" transform="rotate(26 26 73)" fill="url(#tool-mint)"/>
    <g class="tool-detail">
      <use href="#tool-swatch" transform="rotate(-3 26 73)" fill="url(#tool-paper)"/>
      <path d="M18 26l5-13h4l6 13m-12-4h9" fill="none" stroke="#235c9c" stroke-width="3"/>
      <rect x="18" y="35" width="13" height="10" rx="2" fill="#406aca"/>
      <rect x="19" y="50" width="13" height="10" rx="2" fill="#29c8ad"/>
      <circle cx="26" cy="73" r="7" fill="url(#tool-metal)"/>
      <circle cx="26" cy="73" r="4" fill="url(#tool-deep)"/>
    </g>`,
  writing: `<g transform="rotate(-7 44 44)">
      <rect x="13" y="12" width="59" height="71" rx="7" fill="url(#tool-blue)"/>
      <rect x="15" y="11" width="55" height="68" rx="5" fill="url(#tool-paper)" stroke="white"/>
      <path d="M26 7v10M37 7v10M48 7v10M59 7v10" stroke="url(#tool-deep)" stroke-width="5"/>
      <path d="M25 30h33M25 40h33M25 50h22" stroke="#94badd" stroke-width="4"/>
      <path d="M24 67c21-19 11 6 6-1s16 0 17-2" fill="none" stroke="#406aca" stroke-width="3"/>
    </g>
    <g class="tool-detail"><g transform="rotate(37 73 45)">
      <path d="M64 19q0-6 6-6h6q6 0 6 6v42l-9 17-9-17Z" fill="url(#tool-mint)" stroke="#007384" stroke-width="1"/>
      <path d="M64 61h18l-9 17Z" fill="#ffe2b7"/>
      <path d="M69 70h8l-4 8Z" fill="#173452"/>
      <path d="M70 29v29" stroke="#fff9" stroke-width="4"/>
      <path d="M64 22h18v6H64Z" fill="url(#tool-metal)"/>
    </g></g>`,
  fit: `<rect x="18" y="8" width="56" height="75" rx="7" fill="url(#tool-blue)" />
    <rect x="22" y="12" width="48" height="67" rx="4" fill="url(#tool-paper)"/>
    <path d="M32 21h28M32 29h16M32 62h28M32 70h16" stroke="#9dbbdd" stroke-width="4"/>
    <g class="tool-detail" transform="rotate(-6 52 48)">
      <rect x="6" y="35" width="92" height="23" rx="4" fill="url(#tool-mint)" stroke="#fff" stroke-width="1"/>
      <path d="M16 37v9m9-9v5m9-5v9m9-9v5m9-5v9m9-9v5m9-5v9m9-9v5m9-5v9" stroke="#096b76" stroke-width="3"/>
      <path d="M11 54h82" stroke="#fff" stroke-opacity=".5"/>
    </g>`,
  review: `<g transform="rotate(-6 46 45)">
      <rect x="14" y="10" width="61" height="73" rx="8" fill="url(#tool-blue)"/>
      <rect x="20" y="17" width="49" height="60" rx="4" fill="url(#tool-paper)"/>
      <path d="M35 11a10 10 0 0 1 20 0h2q5 0 5 5v6H28v-6q0-5 5-5Z" fill="url(#tool-deep)"/>
      <circle cx="45" cy="10" r="3" fill="white"/>
      <path d="M42 34h17M42 47h17M42 60h9" stroke="#90afd7" stroke-width="4"/>
      <path d="M26 33l3 3 5-6m-8 16 3 3 5-6m-8 16 3 3 5-6" stroke="#059b88" stroke-width="3" fill="none"/>
    </g>
    <g class="tool-detail">
      <circle cx="75" cy="65" r="21" fill="url(#tool-mint)" stroke="#e5fff9"/>
      <path d="M65 65l7 7 13-14" stroke="white" stroke-width="6" fill="none"/>
    </g>`,
  comparison: `<rect x="33" y="12" width="31" height="21" rx="6" stroke="url(#tool-deep)" stroke-width="7"/>
    <rect x="8" y="24" width="81" height="52" rx="10" fill="url(#tool-deep)"/>
    <path d="M8 35q0-11 11-11h59q11 0 11 11v9q-37 19-81 0Z" fill="url(#tool-blue)"/>
    <rect x="39" y="45" width="14" height="15" rx="4" fill="url(#tool-metal)"/>
    <g class="tool-detail">
      <path d="M81 68l13 14" stroke="#124374" stroke-width="11"/>
      <circle cx="71" cy="56" r="21" fill="url(#tool-mint)" stroke="url(#tool-metal)" stroke-width="4"/>
      <path d="M56 58q11-14 29-9a15 15 0 0 0-29 9Z" fill="#fffa"/>
    </g>`,
  copies: `<use href="#tool-resume" transform="translate(-8 1) rotate(-10 46 42)" fill="url(#tool-blue)" color="#ebf8ff"/>
    <use href="#tool-resume" transform="translate(10 2) rotate(9 46 42)" fill="url(#tool-paper)" color="#69a3d9"/>
    <g class="tool-detail">
      <rect x="60" y="52" width="34" height="34" rx="10" stroke="white" fill="url(#tool-mint)"/>
      <path d="M69 69h16m-8-8v16" stroke="white" stroke-width="5"/>
    </g>`,
  industries: `<use href="#tool-resume" transform="rotate(-12 40 55)" color="#d5f0ff" fill="url(#tool-deep)"/>
    <use href="#tool-resume" transform="translate(12 4) rotate(8 49 42)" color="#277bb9" fill="url(#tool-paper)"/>
    <circle cx="75" cy="64" r="13" fill="url(#tool-mint)" stroke="white" stroke-width="3"/>
    <path d="m84 74 10 10" stroke="#19798a" stroke-width="6"/>`,
  benefits: `<rect x="9" y="51" width="86" height="32" rx="9" fill="url(#tool-deep)"/>
    <g class="tool-detail">
      <path d="M24 71V14q0-8 8-8h31l17 17v48Z" fill="url(#tool-paper)" stroke="#9fc6ee"/>
      <path d="M63 6v11q0 6 6 6h11Z" fill="#8aafe3"/>
      <path d="M52 24v30M40 43l12 12 12-12" stroke="url(#tool-mint)" stroke-width="8" fill="none"/>
    </g>
    <path d="M9 60h23q4 0 6 4l3 5h22l3-5q2-4 6-4h23v15q0 9-9 9H18q-9 0-9-9Z" fill="url(#tool-blue)" stroke="#ffffffa1"/>
    <circle cx="82" cy="73" r="3" fill="#c2fff0"/>`,
}

// The same keys identify the illustrations, anchors and example panels.
const chapters = [
  ['industries', 'Resume examples', 'Contoh CV'],
  ['customize', 'Design', 'Desain'],
  ['writing', 'Writing tips', 'Kiat menulis'],
  ['fit', 'Page fit', 'Atur halaman'],
  ['review', 'Review', 'Periksa CV'],
  ['benefits', 'PDF layout', 'Format PDF'],
  ['copies', 'Copies', 'Salinan CV'],
  ['comparison', 'Job match', 'Cek lowongan'],
] as const

export function initTools(root: HTMLElement) {
  const panels = chapters.map(([id]) => document.getElementById(id)!)
  const fragment = () => chapters.findIndex(([id]) => location.hash === '#' + id)
  const examples = document.querySelector<HTMLElement>('.examples')!
  let current = fragment()
  function select(index: number) {
    current = index
    examples.hidden = index === -1
    panels.forEach((panel, i) => (panel.hidden = i !== current))
    root.querySelectorAll('.tour-index a').forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  function focusExample(i: number) {
    const title = panels[i].querySelector('h2')!
    title.tabIndex = -1
    title.focus({ preventScroll: true })
    return title
  }
  function follow(fromHistory = false) {
    const i = fragment()
    if (i === -1) {
      if (!location.hash || location.hash === '#tools' || location.hash === '#why') {
        select(-1)
        if (location.hash === '#tools') root.querySelector('h2')!.focus({ preventScroll: true })
      }
      return
    }
    select(i)
    // Some browsers scroll to the fragment again on Back/Forward. Keep the
    // selected topic where it was tapped, even if content above it has changed.
    if (fromHistory && history.state?.topic === location.hash) {
      const link = root.querySelector('[aria-current]')!
      const top = Math.min(history.state.top, innerHeight - link.clientHeight)
      window.scrollBy({ top: link.getBoundingClientRect().top - top, behavior: 'instant' })
      return
    }
    focusExample(i)
    panels[i].scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  // Bookmarks and browser history can open an example without visiting the index.
  window.addEventListener('hashchange', () => follow(true))
  // Wait for native fragment navigation, but never take focus back from a control.
  const initial = location.hash
  if (current !== -1)
    window.addEventListener(
      'load',
      () => {
        requestAnimationFrame(() => {
          if (location.hash === initial && document.activeElement === document.body) follow()
        })
      },
      { once: true },
    )
  return (language: 'en' | 'id') => {
    const id = language === 'id'
    const links = chapters.map(
      ([key, english, indonesian]) => `
      <li><a href="#${key}" aria-controls="${key}">
        <svg class="tool-art" viewBox="0 0 104 92" aria-hidden="true">${illustrations[key]}</svg>
        ${id ? indonesian : english}
      </a></li>`,
    )
    root.innerHTML = `${materials}
      <h2 id="tools-title" tabindex="-1">${id ? 'Jelajahi fitur editor' : 'Explore the editor'}</h2>
      <p>${id ? 'Pilih topik untuk melihat contohnya di bawah ini. Draf Anda tetap utuh.' : 'Choose a topic to see an example below. Your drafts stay unchanged.'}</p>
      <ul class="tour-index" aria-labelledby="tools-title">${links.join('')}</ul>`
    root.querySelectorAll<HTMLAnchorElement>('.tour-index a').forEach((link, i) => {
      link.onclick = (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        // Keep the topics under the pointer, even when reselecting the same link.
        event.preventDefault()
        // Firefox reports a click count of one for Enter, with no pointer type.
        const keyboard = event.detail === 0 || event.pointerType === ''
        if (link.hash !== location.hash) {
          const state = keyboard ? null : { topic: link.hash, top: link.getBoundingClientRect().top }
          history.pushState(state, '', link.hash)
        }
        select(i)
        if (keyboard) focusExample(i).scrollIntoView({ block: 'nearest', behavior: 'instant' })
      }
    })
    select(current)
  }
}
