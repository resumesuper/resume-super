import { designOptions, type Resume } from './model'
import { t } from './locale'
import { colors, icon } from './ui'
import './style-presets.css'

type Design = Resume['design']

// Use existing swatches and font files. Each choice touches only the settings
// it advertises, including when a letter shares its design with a resume.
const looks = [
  { font: 'inter', color: 'Blue', label: ['Clean', 'Rapi'] },
  { font: 'serif', color: 'Ink', label: ['Book', 'Buku'] },
  { font: 'dm', color: 'Teal', label: ['Fresh', 'Segar'] },
  { font: 'lora', color: 'Brick', label: ['Warm', 'Hangat'] },
] as const
const spacing = [
  { id: 'compact', gap: 18, margin: 40, label: ['Compact', 'Rapat'] },
  { id: 'normal', gap: 26, margin: 52, label: ['Normal', 'Normal'] },
  { id: 'roomy', gap: 34, margin: 64, label: ['Roomy', 'Lega'] },
] as const

function local(en: string, id: string) {
  return document.documentElement.lang === 'id' ? id : en
}

// A manual change can leave neither group with a matching preset. Do not
// persist a separate selection that could disagree with undo or a backup.
export function syncPresets(host: HTMLElement, design: Design) {
  for (const { font, color } of looks) {
    const button = host.querySelector(`[data-style-preset="${font}"]`)
    button?.setAttribute(
      'aria-pressed',
      String(font === design.font && colors[color] === design.color.toLowerCase()),
    )
  }
  for (const { id, gap, margin } of spacing) {
    const button = host.querySelector(`[data-spacing-preset="${id}"]`)
    button?.setAttribute('aria-pressed', String(gap === design.gap && margin === design.margin))
  }
}

export function setupPresets(
  host: HTMLElement,
  design: Design,
  apply: (patch: Partial<Design>) => void,
): void {
  host.innerHTML = `<div class="style-presets" translate="no">
    <h2 id="looks-title">${local('Font and color', 'Jenis huruf dan warna')}</h2>
    <div role="group" aria-labelledby="looks-title" class="looks">
      ${looks
        .map(({ font, color, label }) => {
          const name = local(label[0], label[1])
          const family = designOptions.font[font]
          return `<button type="button" data-style-preset="${font}" title="${family} · ${t(color)}"
          aria-label="${name}, ${family}" aria-description="${t(color)}" style="--look:${colors[color]}">
          <span aria-hidden="true" style="font-family:'${family}'">Aa</span>${name}${icon('check')}
        </button>`
        })
        .join('')}
    </div>
    <h2 id="spacing-title">${local('Page spacing', 'Jarak dan margin')}</h2>
    <div role="group" aria-labelledby="spacing-title" class="spacing-choices ui-tabs">
      ${spacing
        .map(({ id, gap, margin, label }) => {
          const description = local(
            `Section spacing ${gap} px, page margins ${margin} px`,
            `Jarak antarbagian ${gap} px, margin halaman ${margin} px`,
          )
          return `<button type="button" data-spacing-preset="${id}"
          title="${description}" aria-description="${description}">${local(label[0], label[1])}</button>`
        })
        .join('')}
    </div>
  </div>`
  const sync = () => syncPresets(host, design)
  sync()
  host.addEventListener('presets-sync', sync)
  host.onclick = (event) => {
    const button = (event.target as HTMLElement).closest('button')
    if (!button || button.getAttribute('aria-pressed') === 'true') return
    const look = looks.find(({ font }) => font === button.dataset.stylePreset)
    const space = spacing.find(({ id }) => id === button.dataset.spacingPreset)
    if (look) apply({ font: look.font, color: colors[look.color] })
    if (space) apply({ gap: space.gap, margin: space.margin })
    sync()
  }
}
