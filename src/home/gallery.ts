import { isColumns, templates as catalog } from '../catalog'

// Mix visibly distinct designs in the first row. Keep the editor’s cycling order stable.
const order = ['graduate', 'signal', 'atlas', 'folio']
const templates = [...catalog].sort((a, b) => rank(a.id) - rank(b.id))
function rank(id: string) {
  const position = order.indexOf(id)
  return position < 0 ? order.length : position
}

const descriptions: Record<string, string> = {
  classic: 'Tata letak sederhana dengan bagian yang jelas dan foto opsional.',
  compact: 'Judul singkat dan jarak rapat untuk riwayat kerja yang panjang.',
  graduate: 'Judul di tengah dengan penekanan pada pendidikan dan proyek.',
  editorial: 'Judul serif dan garis tipis untuk tampilan formal.',
  studio: 'Perkenalan yang menonjol dan tautan portofolio yang mudah ditemukan.',
  folio: 'Judul serif di tengah dan garis tipis untuk lamaran formal.',
  signal: 'Bagian atas berwarna tegas dengan pengantar yang jelas untuk pekerjaan kreatif.',
  ledger: 'Tanggal di kolom tersendiri agar perjalanan karier mudah dibaca.',
  atlas: 'Dua kolom terstruktur untuk keahlian teknis dan detail proyek.',
  journal: 'Dua kolom dengan huruf serif untuk penulisan, pengajaran dan riset.',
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
      paired = false
      choices = filtered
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
  const range = document.querySelector('.range')!
  function updateArrows() {
    const width = interval()
    const first = Math.max(0, Math.round(gallery.scrollLeft / width))
    const last = Math.min(first + pageSize(width), filtered.length)
    const label = first + 1 + '–' + last + ' / ' + filtered.length
    if (range.textContent !== label) range.textContent = label
    previous.disabled = gallery.scrollLeft <= 2
    next.disabled = gallery.scrollWidth - gallery.clientWidth - gallery.scrollLeft <= 2
  }
  let filtered = cards.map((_, i) => i)
  let choices = filtered
  const filters = document.querySelectorAll<HTMLButtonElement>('[data-filter]')
  function filter(button: HTMLButtonElement) {
    for (const control of filters) control.setAttribute('aria-pressed', String(control === button))
    const value = button.dataset.filter
    filtered = []
    cards.forEach((card, i) => {
      const id = templates[i].id
      const visible =
        value === 'all' ||
        (value === 'first'
          ? ['graduate', 'classic', 'studio', 'rail'].includes(id)
          : isColumns(id) === (value === 'columns'))
      card.hidden = !visible
      if (visible) filtered.push(i)
    })
    gallery.scrollTo({ left: 0, behavior: 'instant' })
    updateArrows()
    settle(gallery)
  }
  for (const button of filters) button.onclick = () => filter(button)
  document.querySelector<HTMLAnchorElement>('.rail a')!.onclick = () => filter(filters[0])
  const interval = () => cards[filtered[1]].offsetLeft - cards[filtered[0]].offsetLeft
  const pageSize = (width: number) => Math.max(1, Math.round(gallery.clientWidth / width))
  const step = () => interval() * pageSize(interval())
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
      const button = target.getBoundingClientRect()
      const obscured =
        button.top < document.querySelector('header')!.getBoundingClientRect().bottom + 6 ||
        button.bottom > innerHeight - 6
      if (obscured || rect.left < bounds.left || rect.right > bounds.right)
        target.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'instant' })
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
  let paired = false
  let current = 0
  function preview(i: number) {
    current = i
    const { id, name } = templates[current]
    setZoom(false)
    const title = dialog.querySelector('h3')!
    const imageTag = dialog.querySelector('img')!
    const description = dialog.querySelector('p')!
    const link = dialog.querySelector('a')!
    const isID = document.documentElement.lang === 'id'
    if (paired) {
      const letter = i === 1
      title.textContent = letter ? (isID ? 'Surat lamaran' : 'Cover letter') : isID ? 'CV' : 'Resume'
      imageTag.src = letter ? '/previews/letter.webp' : '/previews/rail.webp'
      description.textContent = isID
        ? 'Contoh CV dan surat lamaran Olivia dengan templat Rail.'
        : 'Olivia’s application for North Bay Transit, using Rail.'
      imageTag.alt = letter
        ? isID
          ? 'Olivia bercerita tentang pengujian peta rute baru bersama penumpang di halte bus.'
          : 'Olivia describes testing a new route map with commuters at their bus stop.'
        : isID
          ? 'CV Olivia Bennett dengan pendidikan desain, proyek peta, dan pengalaman sebagai relawan.'
          : 'Olivia Bennett’s design education, transit map project and volunteer work.'
      link.href = '/editor/?template=rail'
    } else {
      title.textContent = name
      imageTag.alt = ''
      imageTag.src = image(current)
      description.textContent = cards[current].querySelector('p')!.textContent
      link.href = '/editor/?template=' + id
    }
    for (const direction of ['previous', 'next']) {
      const control = dialog.querySelector<HTMLButtonElement>('[data-' + direction + ']')!
      const previous = direction === 'previous'
      const label = paired ? (isID ? 'Dokumen' : 'document') : isID ? 'Desain' : 'design'
      control.setAttribute(
        'aria-label',
        isID
          ? label + (previous ? ' sebelumnya' : ' berikutnya')
          : (previous ? 'Previous ' : 'Next ') + label,
      )
    }
  }
  document.querySelector<HTMLButtonElement>('.read-pair')!.onclick = () => {
    paired = true
    choices = [0, 1]
    preview(1)
    dialog.showModal()
  }
  function advance(delta: number) {
    preview(choices[(choices.indexOf(current) + delta + choices.length) % choices.length])
  }
  dialog.querySelector<HTMLButtonElement>('[data-previous]')!.onclick = () => advance(-1)
  dialog.querySelector<HTMLButtonElement>('[data-next]')!.onclick = () => advance(1)
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = () => dialog.close()
  dialog.onkeydown = (e) => {
    if (e.target === frame && frame.classList.contains('zoomed')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      advance(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  const featured = document.querySelector<HTMLButtonElement>('.featured')!
  const starts = document.querySelectorAll<HTMLAnchorElement>('#create, .finish .primary')
  const layouts = document.querySelectorAll<HTMLButtonElement>('[data-layout]')
  let choice = templates.findIndex((t) => t.id === 'rail')
  const examples: Record<string, string[]> = {
    rail: [
      'Tested high-contrast transit maps with 16 commuters.',
      'Menguji peta transportasi umum berkontras tinggi bersama 16 komuter.',
    ],
    graduate: [
      'Organized weekly mentoring sessions for 20 first-year design students.',
      'Mengadakan sesi bimbingan mingguan bagi 20 mahasiswa baru jurusan desain.',
    ],
    classic: [
      'Recruited 35 volunteers for an arts festival attended by 900 residents.',
      'Merekrut 35 relawan untuk festival seni yang dihadiri 900 warga.',
    ],
  }
  const rewrite = document.querySelector<HTMLElement>('.rewrite')!
  function showChoice() {
    const template = templates[choice]
    featured.setAttribute(
      'aria-label',
      (document.documentElement.lang === 'id' ? 'Lihat contoh ' : 'View example of ') + template.name,
    )
    const text = examples[template.id][document.documentElement.lang === 'id' ? 1 : 0]
    const action = document.createElement('strong')
    const split = text.indexOf(' ')
    action.textContent = text.slice(0, split)
    rewrite.replaceChildren(action, text.slice(split))
    const sample = featured.querySelector('img')!
    const source = image(choice)
    if (sample.getAttribute('src') !== source) {
      sample.onload = () => settle(sample)
      sample.src = source
    }
    document.querySelector<HTMLImageElement>('.fan img:last-child')!.src = source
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
    paired = false
    choices = cards.map((_, i) => i)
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

function settle(element: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  element.animate(
    [
      { opacity: 0.65, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 210, easing: 'ease-out' },
  )
}
