export function initHero(preview: (template: string) => void) {
  const hero = document.querySelector<HTMLElement>('.hero')!
  const styles = Array.from(hero.querySelectorAll<HTMLButtonElement>('[data-layout]'))
  const papers = Array.from(hero.querySelectorAll<HTMLButtonElement>('[data-paper]'))
  const guide = hero.querySelector<HTMLAnchorElement>('.home-guide')!
  const fan = document.querySelectorAll<HTMLImageElement>('.fan img')
  let indonesian = false
  let current = 0

  function show(index: number) {
    if (index !== current) hero.querySelector('.deck')!.classList.add('changing')
    current = index
    styles.forEach((style, i) => {
      const active = i === index
      const paper = papers[i]
      style.setAttribute('aria-pressed', String(active))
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
  }

  function choose(i: number) {
    show(i)
    const id = styles[i].dataset.layout!
    guide.href = '/dashboard/?guide=1&template=' + id
    fan[1].src = id === 'signal' ? '/previews/atlas.webp' : '/previews/signal.webp'
    fan[2].src = '/previews/' + id + '.webp'
    for (const link of document.querySelectorAll<HTMLAnchorElement>(
      '#create, [data-demo-start], .finish .primary',
    ))
      link.href = '/editor/?start=blank&template=' + id
  }
  styles.forEach((button, i) => {
    button.onclick = () => choose(i)
    papers[i].onclick = () => {
      if (i !== current) return choose(i)
      preview(button.dataset.layout!)
    }
  })
  return (language: 'en' | 'id') => {
    indonesian = language === 'id'
    show(current)
  }
}
