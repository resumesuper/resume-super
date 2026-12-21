import './hero.css'

// Three real templates. The picture, preview dialog and both clean-start
// links always follow the front sheet, including after an automatic change.
export function initHero(preview: (template: string) => void) {
  const hero = document.querySelector<HTMLElement>('.hero')!
  const styles = Array.from(hero.querySelectorAll<HTMLButtonElement>('[data-layout]'))
  const papers = Array.from(hero.querySelectorAll<HTMLButtonElement>('[data-paper]'))
  const toggle = hero.querySelector<HTMLButtonElement>('.rotation')!
  const guide = hero.querySelector<HTMLAnchorElement>('.home-guide')!
  const guideStart = guide.getAttribute('href')!
  const starts = document.querySelectorAll<HTMLAnchorElement>('#create, .finish .primary')
  const fan = document.querySelectorAll<HTMLImageElement>('.fan img')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let indonesian = false
  let current = 0
  let enabled = true
  let onscreen = false
  let hovering = false
  let timer: number | undefined

  function show(index: number) {
    if (index !== current) hero.querySelector('.deck')!.classList.add('changing')
    current = index
    const id = styles[index].dataset.layout!
    styles.forEach((style, i) => {
      const active = i === index
      style.setAttribute('aria-pressed', String(active))
      const paper = papers[i]
      paper.classList.toggle('featured', active)
      paper.tabIndex = active ? 0 : -1
      paper.setAttribute(
        'aria-label',
        (active
          ? indonesian
            ? 'Perbesar contoh '
            : 'Enlarge example, '
          : indonesian
            ? 'Pilih gaya '
            : 'Select style, ') + style.textContent,
      )
      if (active) {
        paper.removeAttribute('data-side')
        paper.setAttribute('aria-haspopup', 'dialog')
      } else {
        paper.dataset.side = i === (index + 1) % styles.length ? 'right' : 'left'
        paper.removeAttribute('aria-haspopup')
      }
    })
    fan[1].src = id === 'signal' ? '/previews/atlas.webp' : '/previews/signal.webp'
    fan[2].src = '/previews/' + id + '.webp'
    for (const link of starts) link.href = '/editor/?start=blank&template=' + id
  }

  function schedule() {
    clearTimeout(timer)
    toggle.hidden = reduced.matches
    toggle.dataset.playing = String(enabled)
    toggle.setAttribute(
      'aria-label',
      enabled
        ? indonesian
          ? 'Jeda contoh'
          : 'Pause examples'
        : indonesian
          ? 'Putar contoh'
          : 'Play examples',
    )
    if (!enabled || hovering || !onscreen || document.hidden || reduced.matches) return
    timer = window.setTimeout(() => {
      guide.href = guideStart
      show((current + 1) % styles.length)
      schedule()
    }, 6000)
  }
  function pause() {
    enabled = false
    schedule()
  }
  // Guide me should remember a style the writer picked, even after a
  // language change. A rotating example is not a selection.
  function choose(i: number) {
    pause()
    show(i)
    guide.href = guideStart + '&template=' + styles[i].dataset.layout
  }
  toggle.onclick = () => {
    enabled = !enabled
    schedule()
  }
  styles.forEach((button, i) => {
    button.onclick = () => choose(i)
    papers[i].onclick = () => {
      const enlarged = i === current
      choose(i)
      if (enlarged) preview(button.dataset.layout!)
    }
  })
  hero.addEventListener('focusin', (e) => {
    if (e.target !== toggle) pause()
  })
  for (const area of hero.querySelectorAll<HTMLElement>('.deck,.actions')) {
    area.onmouseenter = () => {
      hovering = true
      schedule()
    }
    area.onmouseleave = () => {
      hovering = false
      schedule()
    }
  }
  new IntersectionObserver(
    ([entry]) => {
      onscreen = entry.intersectionRatio >= 0.55
      schedule()
    },
    { threshold: 0.55 },
  ).observe(hero.querySelector('.showcase')!)
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', schedule)
  return (language: 'en' | 'id') => {
    indonesian = language === 'id'
    show(current)
    schedule()
  }
}
