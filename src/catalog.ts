// The editor loads full descriptions only when browsing designs.
export type Design = { id: string; name: string; accent?: string; family?: string; columns?: boolean }
export const templates: Design[] = [
  {
    id: 'classic',
    name: 'Classic',
  },
  {
    id: 'compact',
    accent: '#495e76',
    name: 'Compact',
  },
  {
    id: 'graduate',
    name: 'Graduate',
  },
  {
    id: 'editorial',
    accent: '#873969',
    name: 'Editorial',
  },
  {
    id: 'studio',
    name: 'Studio',
  },
  {
    id: 'folio',
    accent: '#192438',
    name: 'Folio',
  },
  {
    id: 'signal',
    accent: '#b23e5e',
    name: 'Signal',
  },
  {
    id: 'ledger',
    accent: '#377036',
    name: 'Ledger',
  },
  {
    id: 'atlas',
    columns: true,
    accent: '#08678b',
    name: 'Atlas',
  },
  {
    id: 'journal',
    columns: true,
    accent: '#84600b',
    name: 'Journal',
  },
  {
    id: 'duo',
    columns: true,
    accent: '#08678b',
    name: 'Duo',
  },
  {
    id: 'rail',
    columns: true,
    accent: '#087767',
    name: 'Rail',
  },
  {
    id: 'counsel',
    accent: '#693343',
    name: 'Counsel',
  },
  {
    id: 'balance',
    accent: '#1e4d52',
    name: 'Balance',
  },
  {
    id: 'stack',
    accent: '#3730a3',
    name: 'Stack',
  },
  {
    id: 'circuit',
    columns: true,
    accent: '#155694',
    name: 'Circuit',
  },
  {
    id: 'focus',
    accent: '#292933',
    name: 'Focus',
  },
  {
    id: 'poster',
    accent: '#ba3029',
    name: 'Poster',
  },
  {
    id: 'canvas',
    columns: true,
    accent: '#623e92',
    name: 'Canvas',
  },
  {
    id: 'director',
    accent: '#142b43',
    name: 'Director',
  },
  {
    id: 'venture',
    columns: true,
    accent: '#016650',
    name: 'Venture',
  },
  {
    id: 'rounds',
    accent: '#206376',
    name: 'Rounds',
  },
  {
    id: 'pulse',
    columns: true,
    accent: '#00695f',
    name: 'Pulse',
  },
  {
    id: 'scholar',
    accent: '#853f17',
    name: 'Scholar',
  },
  {
    id: 'thesis',
    columns: true,
    accent: '#523776',
    name: 'Thesis',
  },
  {
    id: 'path',
    accent: '#2159b4',
    name: 'Path',
  },
  {
    id: 'field',
    columns: true,
    accent: '#85520f',
    name: 'Field',
  },
  {
    id: 'horizon',
    accent: '#9a315d',
    name: 'Horizon',
  },
  {
    id: 'dispatch',
    columns: true,
    accent: '#325782',
    name: 'Dispatch',
  },
  {
    id: 'host',
    accent: '#754d39',
    name: 'Host',
  },
  {
    id: 'muse',
    name: 'Muse',
    accent: '#85364b',
  },
  {
    id: 'mono',
    columns: true,
    name: 'Mono',
    accent: '#ce311e',
  },
  {
    id: 'bloom',
    name: 'Bloom',
    accent: '#24634d',
  },
  {
    id: 'frame',
    columns: true,
    name: 'Frame',
    accent: '#18242e',
  },
  {
    id: 'neo',
    name: 'Neo',
    accent: '#19191b',
  },
  {
    id: 'forma',
    columns: true,
    name: 'Forma',
    accent: '#26567a',
  },
  {
    id: 'reel',
    name: 'Reel',
    accent: '#25232a',
  },
  {
    id: 'canvas-pro',
    columns: true,
    name: 'Canvas Pro',
    accent: '#4935be',
  },
  {
    id: 'play',
    name: 'Play',
    accent: '#a72b52',
  },
  {
    id: 'signature',
    name: 'Signature',
    accent: '#32406f',
  },
  { id: 'gazette', name: 'Gazette', accent: '#9d2429', family: 'editorial', columns: true },
  { id: 'quill', name: 'Quill', accent: '#682784', family: 'editorial' },
  { id: 'almanac', name: 'Almanac', accent: '#245647', family: 'editorial', columns: true },
  { id: 'cutout', name: 'Cutout', accent: '#a72f18', family: 'editorial' },
  { id: 'tabloid', name: 'Tabloid', accent: '#14183d', family: 'editorial' },
  { id: 'letterpress', name: 'Letterpress', accent: '#1e3e71', family: 'editorial', columns: true },
  { id: 'margin', name: 'Margin', accent: '#713c16', family: 'editorial' },
  { id: 'curator', name: 'Curator', accent: '#863844', family: 'portfolio' },
  { id: 'pigment', name: 'Pigment', accent: '#3e3583', family: 'portfolio', columns: true },
  { id: 'loom', name: 'Loom', accent: '#893442', family: 'portfolio' },
  { id: 'maquette', name: 'Maquette', accent: '#255364', family: 'portfolio', columns: true },
  { id: 'prism', name: 'Prism', accent: '#5131ac', family: 'portfolio' },
  { id: 'vista', name: 'Vista', accent: '#944320', family: 'portfolio' },
  { id: 'contact-sheet', name: 'Contact Sheet', accent: '#393e4d', family: 'portfolio', columns: true },
  { id: 'codex', name: 'Codex', accent: '#7d3641', family: 'academic' },
  { id: 'assay', name: 'Assay', accent: '#006865', family: 'academic', columns: true },
  { id: 'theorem', name: 'Theorem', accent: '#254992', family: 'academic' },
  { id: 'herbarium', name: 'Herbarium', accent: '#42623d', family: 'academic', columns: true },
  { id: 'archive', name: 'Archive', accent: '#834619', family: 'academic' },
  { id: 'lecture', name: 'Lecture', accent: '#613b7e', family: 'academic' },
  { id: 'meridian', name: 'Meridian', accent: '#293d77', family: 'academic', columns: true },
  { id: 'crest', name: 'Crest', accent: '#613243', family: 'executive' },
  { id: 'summit', name: 'Summit', accent: '#1d4b63', family: 'executive', columns: true },
  { id: 'capital', name: 'Capital', accent: '#185443', family: 'executive' },
  { id: 'compass', name: 'Compass', accent: '#194e87', family: 'executive', columns: true },
  { id: 'council', name: 'Council', accent: '#873d28', family: 'executive' },
  { id: 'forge', name: 'Forge', accent: '#a03719', family: 'executive' },
  { id: 'envoy', name: 'Envoy', accent: '#413565', family: 'executive', columns: true },
  { id: 'zurich', name: 'Zurich', accent: '#bb3427', family: 'international' },
  { id: 'kyoto', name: 'Kyoto', accent: '#364462', family: 'international' },
  { id: 'helsinki', name: 'Helsinki', accent: '#164fd0', family: 'international', columns: true },
  { id: 'porto', name: 'Porto', accent: '#1b528a', family: 'international' },
  { id: 'jakarta', name: 'Jakarta', accent: '#8c412b', family: 'international', columns: true },
  { id: 'berlin', name: 'Berlin', accent: '#1c3436', family: 'international' },
  { id: 'nairobi', name: 'Nairobi', accent: '#1b6053', family: 'international', columns: true },
  { id: 'marquee', name: 'Marquee', accent: '#8e2138', family: 'entertainment' },
  { id: 'vinyl', name: 'Vinyl', accent: '#ac3624', family: 'entertainment', columns: true },
  { id: 'sprocket', name: 'Sprocket', accent: '#224059', family: 'entertainment' },
  { id: 'onair', name: 'On Air', accent: '#7631ac', family: 'entertainment', columns: true },
  { id: 'pirouette', name: 'Pirouette', accent: '#8a3567', family: 'entertainment' },
  { id: 'score', name: 'Score', accent: '#47385d', family: 'entertainment' },
  { id: 'arcade', name: 'Arcade', accent: '#3348ab', family: 'entertainment', columns: true },
]

export function templateId(name: string) {
  return templates.find((t) => t.id === name)?.id ?? 'classic'
}

export function isColumns(template: string) {
  return !!templates.find((t) => t.id === template)?.columns
}

export function portfolio(id: string) {
  return id === 'canvas-pro' || templates.find((t) => t.id === id)?.family === 'portfolio'
}
