import './demo.css'
import { drawWalkthrough } from './demo-scene'

const duration = 16
const clock = (seconds: number) => '0:' + String(Math.floor(seconds)).padStart(2, '0')

// One timeline per page. Language changes replace the artwork and captions,
// keeping the playhead and the visitor's pause choice.
export function initDemo(root: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  // Update playback and rendering together. Reading matches in a frame can
  // observe the new preference before Chrome delivers the change event.
  let still = motion.matches
  let visible = false
  let playing = !still
  let time = 0
  let frame = 0
  let last = 0
  let render: () => void

  function tick(now: number) {
    time = Math.min(duration, time + Math.max(0, now - last) / 1000)
    last = now
    playing = time < duration
    render()
    frame = playing ? requestAnimationFrame(tick) : 0
  }

  function sync() {
    cancelAnimationFrame(frame)
    frame = 0
    if (visible && playing && !document.hidden) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  // Watch the player itself so that the CTA can sit below it on phones.
  const player = document.createElement('div')
  player.className = 'demo-player'
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.4
      sync()
    },
    { threshold: 0.4 },
  )
  observer.observe(player)
  document.addEventListener('visibilitychange', sync)
  motion.addEventListener('change', ({ matches }) => {
    still = matches
    if (still) playing = false
    render()
    sync()
  })

  return (language: 'en' | 'id') => {
    const t = (en: string, id: string) => (language === 'id' ? id : en)
    const captions = [
      t('Choose a template', 'Pilih templat'),
      t('Write directly on the page', 'Tulis langsung di halaman CV'),
      t('Check the layout in Preview', 'Periksa tata letak di Pratinjau'),
      t('Select Download PDF', 'Pilih Unduh PDF'),
    ]
    const complete = t('Jamie’s PDF is ready', 'PDF Jamie sudah siap')
    const play = t('Play walkthrough', 'Putar panduan')
    const pause = t('Pause walkthrough', 'Jeda panduan')
    const replay = t('Replay walkthrough', 'Putar ulang panduan')
    root.setAttribute('aria-labelledby', 'demo-heading')
    root.innerHTML = `<div class="demo-intro">
      <h2 id="demo-heading">${t('How it works', 'Cara kerja')}</h2>
      <p>${t('Pick a template, add your experience and preview the page. Download your PDF for free without signing in.', 'Pilih templat, tulis pengalaman Anda, lalu lihat pratinjau CV. Unduh PDF gratis tanpa perlu masuk.')}</p>
    </div>
    <a data-demo-start class="ui-button ui-primary ui-large">
      ${t('Create my resume', 'Buat CV saya')}<svg aria-hidden="true"><use href="#arrow" /></svg>
    </a>`
    const start = root.querySelector('a')!
    start.href = document.getElementById('create')!.getAttribute('href')!
    start.before(player)
    player.innerHTML = `
      <div class="demo-stage" aria-hidden="true"></div>
      <div class="demo-track" aria-hidden="true"><div></div></div>
      <div class="demo-transport">
        <button type="button" data-demo-toggle>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>
        </button>
        <strong></strong>
        <span aria-hidden="true"><span></span> / ${clock(duration)}</span>
      </div>`
    const draw = drawWalkthrough(player.querySelector('.demo-stage')!, language)
    const button = player.querySelector('button')!
    const icon = button.querySelector('path')!
    const caption = player.querySelector('strong')!
    const elapsed = player.querySelector('.demo-transport span span')!
    const progress = player.querySelector<HTMLElement>('.demo-track div')!
    let lastSecond = -1
    let wasStill = false
    render = () => {
      const step = time < 3.5 ? 0 : time < 9 ? 1 : time < 12.5 ? 2 : 3
      const label = playing ? pause : time === duration ? replay : play
      if (button.title !== label) {
        button.title = label
        button.setAttribute('aria-label', label)
        icon.setAttribute(
          'd',
          playing
            ? 'M6 4h4v16H6zm8 0h4v16h-4z'
            : time === duration
              ? 'M5 6V1L0 7l5 6V9a7 7 0 1 1 0 7H2A10 10 0 1 0 5 6Z'
              : 'M6 3v18l15-9z',
        )
      }
      if (still && wasStill && lastSecond === Math.floor(time)) return
      wasStill = still
      if (lastSecond !== Math.floor(time)) {
        lastSecond = Math.floor(time)
        elapsed.textContent = clock(time)
      }
      const title = time === duration ? complete : captions[step]
      if (caption.textContent !== title) caption.textContent = title
      // A deliberate Play with reduced motion shows four still illustrations.
      progress.style.transform = 'scaleX(' + (still ? lastSecond : time) / duration + ')'
      draw(still ? [2.8, 8, 11, 16][step] : time, still)
    }
    button.onclick = () => {
      if (time === duration) time = 0
      playing = !playing
      render()
      sync()
    }
    render()
  }
}
