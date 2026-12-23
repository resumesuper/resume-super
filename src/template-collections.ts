import { families } from './specialty-filter'
import { templates } from './catalog'

// Mix visibly distinct designs in the first row. Keep the editor’s cycling order stable.
const order = [
  'bloom',
  'director',
  'canvas-pro',
  'studio',
  'lattice',
  'bistro',
  'canopy',
  'gazette',
  'kyoto',
  'marquee',
  'codex',
  'summit',
  'pigment',
  'neo',
  'forma',
  'muse',
  'frame',
  'poster',
  'venture',
  'graduate',
  'play',
  'reel',
  'canvas',
  'circuit',
  'folio',
  'signal',
  'mono',
  'signature',
  'atlas',
  'focus',
  'rail',
]
export const galleryDesigns = [...templates].sort((a, b) => rank(a.id) - rank(b.id))
function rank(id: string) {
  const position = order.indexOf(id)
  return position < 0 ? order.length : position
}

// Editorial groupings shared by the public gallery and the on-demand studio.
// A design can suit several goals. None of the groups changes the applicant's text.
export const specialities = families.map(([id, en, idLabel]) => ({
  id,
  en,
  idLabel,
  templates: templates.filter((t) => t.family === id).map((t) => t.id),
}))

export const collections = [
  {
    id: 'first',
    en: 'First job',
    idLabel: 'Kerja pertama',
    templates: ['graduate', 'classic', 'studio', 'rail', 'path', 'stack', 'host'],
  },
  {
    id: 'creative',
    en: 'Creative',
    idLabel: 'Kreatif',
    templates: [
      'bloom',
      'frame',
      'neo',
      'muse',
      'canvas-pro',
      'signature',
      'play',
      'forma',
      'reel',
      'mono',
      'poster',
      'canvas',
      'studio',
      'signal',
      'focus',
      'horizon',
      'duo',
      'editorial',
    ],
  },
  {
    id: 'formal',
    en: 'Formal',
    idLabel: 'Formal',
    templates: [
      'director',
      'counsel',
      'folio',
      'editorial',
      'ledger',
      'balance',
      'scholar',
      'journal',
      'rounds',
      'thesis',
      'host',
      'classic',
    ],
  },
  {
    id: 'technical',
    en: 'Technical',
    idLabel: 'Teknis',
    templates: [
      'circuit',
      'atlas',
      'stack',
      'field',
      'dispatch',
      'pulse',
      'compact',
      'thesis',
      ...templates.filter((t) => t.family === 'engineering').map((t) => t.id),
    ],
  },
  ...specialities,
]
