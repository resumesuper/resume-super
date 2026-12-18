// Only decorative layers move. Native scrolling, focus and the text stay in place.
export function waves() {
  const layers = Array.from(document.querySelectorAll<SVGSVGElement>('.tide,.ripples'))
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const visible = new Set<SVGSVGElement>()
  const offsets = new Map<SVGSVGElement, number>()
  let frame = 0
  let last = 0
  function update(now: number) {
    frame = 0
    const ease = 1 - Math.exp(-Math.min(48, now - last) / 110)
    last = now
    const positions = Array.from(visible, (layer) => {
      const { top, height } = layer.getBoundingClientRect()
      const progress = (innerHeight - top) / (innerHeight + height)
      return { layer, target: Math.max(-1, Math.min(1, 2 * progress - 1)) }
    })
    for (const { layer, target } of positions) {
      const start = offsets.get(layer) ?? target
      const settling = Math.abs(target - start) > 0.002
      const x = settling ? start + (target - start) * ease : target
      offsets.set(layer, x)
      layer.style.setProperty('--drift', x.toFixed(4))
      if (settling) schedule()
    }
  }
  function schedule() {
    if (visible.size && !frame) frame = requestAnimationFrame(update)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const layer = entry.target as SVGSVGElement
        if (entry.isIntersecting && motion.matches) visible.add(layer)
        else {
          visible.delete(layer)
          offsets.delete(layer)
        }
      }
      schedule()
    },
    { rootMargin: '120px' },
  )

  function configure() {
    if (motion.matches) {
      layers.forEach((layer) => observer.observe(layer))
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
    } else {
      observer.disconnect()
      visible.clear()
      offsets.clear()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      layers.forEach((layer) => layer.style.removeProperty('--drift'))
    }
  }
  motion.addEventListener('change', configure)
  configure()
}
