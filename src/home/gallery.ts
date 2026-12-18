import { templates } from '../catalog'

const descriptions: Record<string, string> = {
  classic: 'Tata letak sederhana dengan bagian yang jelas dan foto opsional.',
  compact: 'Judul singkat dan jarak rapat untuk riwayat kerja yang panjang.',
  graduate: 'Judul di tengah dengan penekanan pada pendidikan dan proyek.',
  editorial: 'Judul serif dan garis tipis untuk tampilan formal.',
  studio: 'Perkenalan yang menonjol dan tautan portofolio yang mudah ditemukan.',
  duo: 'Dua kolom untuk menampilkan pengalaman, keahlian, dan kualifikasi.',
  rail: 'Ruang luas untuk pengalaman kerja dengan kolom samping berwarna.',
}

export function initGallery() {
  const gallery = document.querySelector<HTMLElement>('#gallery')!
  const dialog = document.querySelector<HTMLDialogElement>('#preview')!
  const previous = document.querySelector<HTMLButtonElement>('#templates [data-previous]')!
  const next = document.querySelector<HTMLButtonElement>('#templates [data-next]')!
  const cards = templates.map(({ id, name }, index) => {
    const item = document.createElement('li')
    item.innerHTML = `<button aria-haspopup="dialog"><img width="794" height="1123" alt="">
       <svg aria-hidden="true"><use href="#zoom"/></svg></button>
       <h3>${name}</h3><p></p>
       <a href="/editor/?template=${id}"><span></span><svg aria-hidden="true"><use href="#arrow"/></svg></a>`
    item.querySelector('button')!.onclick = () => {
      preview(index)
      dialog.showModal()
    }
    gallery.append(item)
    return item
  })

  // Keep full-page images off the critical path, including on narrow phones.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          const card = entry.target as HTMLLIElement
          card.querySelector('img')!.src = image(cards.indexOf(card))
          observer.unobserve(card)
        }
    },
    { rootMargin: '80px 200px' },
  )
  cards.forEach((card) => observer.observe(card))
  const image = (i: number) => '/previews/' + templates[i].id + '.webp'
  function updateArrows() {
    previous.disabled = gallery.scrollLeft <= 2
    next.disabled = gallery.scrollWidth - gallery.clientWidth - gallery.scrollLeft <= 2
  }
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft
  previous.onclick = () => gallery.scrollBy({ left: -step() })
  next.onclick = () => gallery.scrollBy({ left: step() })
  gallery.addEventListener('scroll', updateArrows)
  gallery.addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement
    if (target.matches(':focus-visible')) {
      const bounds = gallery.getBoundingClientRect()
      const card = target.closest('li')
      if (!card) return
      const rect = card.getBoundingClientRect()
      if (rect.left < bounds.left || rect.right > bounds.right)
        card.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' })
    }
  })
  new ResizeObserver(updateArrows).observe(gallery)
  updateArrows()

  const frame = dialog.querySelector<HTMLElement>('.paper-frame')!
  const zoom = dialog.querySelector<HTMLButtonElement>('.zoom')!
  function setZoom(active: boolean) {
    zoom.setAttribute('aria-pressed', String(active))
    frame.classList.toggle('zoomed', active)
    frame.scrollTo(0, 0)
  }
  zoom.onclick = () => setZoom(!frame.classList.contains('zoomed'))
  let current = 0
  function preview(i: number) {
    current = (i + templates.length) % templates.length
    const { id, name } = templates[current]
    dialog.querySelector('h3')!.textContent = name
    dialog.querySelector('img')!.src = image(current)
    setZoom(false)
    dialog.querySelector('p')!.textContent = cards[current].querySelector('p')!.textContent
    dialog.querySelector('a')!.href = '/editor/?template=' + id
  }
  dialog.querySelector<HTMLButtonElement>('[data-previous]')!.onclick = () => preview(current - 1)
  dialog.querySelector<HTMLButtonElement>('[data-next]')!.onclick = () => preview(current + 1)
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
  dialog.onkeydown = (e) => {
    if (e.target === frame && frame.classList.contains('zoomed')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      preview(current + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  const featured = document.querySelector<HTMLButtonElement>('.featured')!
  const starts = document.querySelectorAll<HTMLAnchorElement>('#create, .finish a')
  const layouts = document.querySelectorAll<HTMLButtonElement>('[data-layout]')
  let choice = templates.findIndex((t) => t.id === 'rail')
  function showChoice() {
    const template = templates[choice]
    featured.setAttribute(
      'aria-label',
      (document.documentElement.lang === 'id' ? 'Lihat contoh ' : 'View example of ') + template.name,
    )
    featured.querySelector('img')!.src = image(choice)
    for (const start of starts) start.href = '/editor/?start=blank&template=' + template.id
    for (const button of layouts)
      button.setAttribute('aria-pressed', String(button.dataset.layout === template.id))
  }
  for (const button of layouts)
    button.onclick = () => {
      choice = templates.findIndex((t) => t.id === button.dataset.layout)
      showChoice()
    }
  featured.onclick = () => {
    preview(choice)
    dialog.showModal()
  }
  return (language: 'en' | 'id') => {
    showChoice()
    const id = language === 'id'
    cards.forEach((card, i) => {
      const template = templates[i]
      card
        .querySelector('button')!
        .setAttribute('aria-label', (id ? 'Pratinjau ' : 'Preview ') + template.name)
      card.querySelector('p')!.textContent = id ? descriptions[template.id] : template.description
      card.querySelector('span')!.textContent = (id ? 'Pakai ' : 'Use ') + template.name
    })
  }
}
