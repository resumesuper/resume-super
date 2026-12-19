export const templates = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'A familiar layout with clear sections and an optional portrait.',
  },
  {
    id: 'compact',
    accent: '#495e76',
    name: 'Compact',
    description: 'Shorter headers and tighter spacing for a longer work history.',
  },
  {
    id: 'graduate',
    name: 'Graduate',
    description: 'A centered heading and extra emphasis on education and projects.',
  },
  {
    id: 'editorial',
    accent: '#873969',
    name: 'Editorial',
    description: 'Serif headings and fine rules for an understated, formal resume.',
  },
  {
    id: 'studio',
    name: 'Studio',
    description: 'A bold introduction and prominent links for portfolio work.',
  },
  {
    id: 'folio',
    accent: '#192438',
    name: 'Folio',
    description: 'A centered serif heading with fine rules for formal applications.',
  },
  {
    id: 'signal',
    accent: '#b23e5e',
    name: 'Signal',
    description: 'A bold color banner with a clear introduction for creative roles.',
  },
  {
    id: 'ledger',
    accent: '#377036',
    name: 'Ledger',
    description: 'Dates in a separate column to make your career path easy to follow.',
  },
  {
    id: 'atlas',
    accent: '#08678b',
    name: 'Atlas',
    description: 'A structured two-column layout for technical skills and project details.',
  },
  {
    id: 'journal',
    accent: '#84600b',
    name: 'Journal',
    description: 'A two-column serif layout for writing, teaching and research.',
  },
  {
    id: 'duo',
    accent: '#08678b',
    name: 'Duo',
    description: 'Two balanced columns for experience alongside skills and credentials.',
  },
  {
    id: 'rail',
    accent: '#087767',
    name: 'Rail',
    description: 'A wide work history with a tinted sidebar for quick reference.',
  },
  {
    id: 'counsel',
    accent: '#693343',
    name: 'Counsel',
    description: 'A traditional serif nameplate and ruled sections for legal work.',
  },
  {
    id: 'balance',
    accent: '#1e4d52',
    name: 'Balance',
    description: 'A split header and aligned dates for finance and accounting.',
  },
  {
    id: 'stack',
    accent: '#3730a3',
    name: 'Stack',
    description: 'A compact contact bar and clear project headings for developers.',
  },
  {
    id: 'circuit',
    accent: '#155694',
    name: 'Circuit',
    description: 'A divided page for IT experience, tools and certifications.',
  },
  {
    id: 'focus',
    accent: '#292933',
    name: 'Focus',
    description: 'A right-aligned introduction and quiet typography for photographers.',
  },
  {
    id: 'poster',
    accent: '#ba3029',
    name: 'Poster',
    description: 'An oversized name and bold section markers for graphic design.',
  },
  {
    id: 'canvas',
    accent: '#623e92',
    name: 'Canvas',
    description: 'A color header over two columns for design projects and skills.',
  },
  {
    id: 'director',
    accent: '#142b43',
    name: 'Director',
    description: 'A dark nameplate and spacious serif titles for leadership roles.',
  },
  {
    id: 'venture',
    accent: '#016650',
    name: 'Venture',
    description: 'A strong vertical accent and a sidebar for business highlights.',
  },
  {
    id: 'rounds',
    accent: '#206376',
    name: 'Rounds',
    description: 'A centered clinical profile with space for detailed rotations.',
  },
  {
    id: 'pulse',
    accent: '#00695f',
    name: 'Pulse',
    description: 'A tinted second column keeps nursing credentials easy to find.',
  },
  {
    id: 'scholar',
    accent: '#853f17',
    name: 'Scholar',
    description: 'Warm serif headings and a broad reading area for educators.',
  },
  {
    id: 'thesis',
    accent: '#523776',
    name: 'Thesis',
    description: 'Two serif columns for research, publications and fellowships.',
  },
  {
    id: 'path',
    accent: '#2159b4',
    name: 'Path',
    description: 'A bright title block and open spacing for a first application.',
  },
  {
    id: 'field',
    accent: '#85520f',
    name: 'Field',
    description: 'A sturdy two-column layout for site work and technical training.',
  },
  {
    id: 'horizon',
    accent: '#9a315d',
    name: 'Horizon',
    description: 'A wide ribbon and crisp headings frame sales and marketing wins.',
  },
  {
    id: 'dispatch',
    accent: '#325782',
    name: 'Dispatch',
    description: 'A compact two-column timeline for operations and logistics.',
  },
  {
    id: 'host',
    accent: '#754d39',
    name: 'Host',
    description: 'A welcoming serif title and centered sections for hospitality.',
  },
]

export function templateId(name: string) {
  return templates.find((t) => t.id === name)?.id ?? 'classic'
}

export function isColumns(template: string) {
  return [
    'duo',
    'rail',
    'atlas',
    'journal',
    'circuit',
    'canvas',
    'venture',
    'pulse',
    'thesis',
    'field',
    'dispatch',
  ].includes(template)
}
