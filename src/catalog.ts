// The editor loads full descriptions only when browsing designs.
export type Design = { id: string; name: string; accent?: string; family?: string; columns?: boolean }

// IDs are stored in drafts and URLs. Derive the usual display name from
// the ID so the editor can load the complete catalog before opening a draft.
type Layout = [id: string, accent?: string, columns?: boolean, name?: string]
function series(family: string | undefined, ...layouts: Layout[]): Design[] {
  return layouts.map(([id, accent, columns, name = id[0].toUpperCase() + id.slice(1)]) => ({
    id,
    name,
    accent,
    family,
    columns,
  }))
}

export const templates: Design[] = [
  ...series(
    undefined,
    ['classic'],
    ['compact', '#495e76'],
    ['graduate'],
    ['editorial', '#873969'],
    ['studio'],
    ['folio', '#192438'],
    ['signal', '#b23e5e'],
    ['ledger', '#377036'],
    ['atlas', '#08678b', true],
    ['journal', '#84600b', true],
    ['duo', '#08678b', true],
    ['rail', '#087767', true],
    ['counsel', '#693343'],
    ['balance', '#1e4d52'],
    ['stack', '#3730a3'],
    ['circuit', '#155694', true],
    ['focus', '#292933'],
    ['poster', '#ba3029'],
    ['canvas', '#623e92', true],
    ['director', '#142b43'],
    ['venture', '#016650', true],
    ['rounds', '#206376'],
    ['pulse', '#00695f', true],
    ['scholar', '#853f17'],
    ['thesis', '#523776', true],
    ['path', '#2159b4'],
    ['field', '#85520f', true],
    ['horizon', '#9a315d'],
    ['dispatch', '#325782', true],
    ['host', '#754d39'],
    ['muse', '#85364b'],
    ['mono', '#ce311e', true],
    ['bloom', '#24634d'],
    ['frame', '#18242e', true],
    ['neo', '#19191b'],
    ['forma', '#26567a', true],
    ['reel', '#25232a'],
    ['canvas-pro', '#4935be', true, 'Canvas Pro'],
    ['play', '#a72b52'],
    ['signature', '#32406f'],
  ),
  ...series(
    'editorial',
    ['gazette', '#9d2429', true],
    ['quill', '#682784'],
    ['almanac', '#245647', true],
    ['cutout', '#a72f18'],
    ['tabloid', '#14183d'],
    ['letterpress', '#1e3e71', true],
    ['margin', '#713c16'],
  ),
  ...series(
    'portfolio',
    ['curator', '#863844'],
    ['pigment', '#3e3583', true],
    ['loom', '#893442'],
    ['maquette', '#255364', true],
    ['prism', '#5131ac'],
    ['vista', '#944320'],
    ['contact-sheet', '#393e4d', true, 'Contact Sheet'],
  ),
  ...series(
    'academic',
    ['codex', '#7d3641'],
    ['assay', '#006865', true],
    ['theorem', '#254992'],
    ['herbarium', '#42623d', true],
    ['archive', '#834619'],
    ['lecture', '#613b7e'],
    ['meridian', '#293d77', true],
  ),
  ...series(
    'executive',
    ['crest', '#613243'],
    ['summit', '#1d4b63', true],
    ['capital', '#185443'],
    ['compass', '#194e87', true],
    ['council', '#873d28'],
    ['forge', '#a03719'],
    ['envoy', '#413565', true],
  ),
  ...series(
    'international',
    ['zurich', '#bb3427'],
    ['kyoto', '#364462'],
    ['helsinki', '#164fd0', true],
    ['porto', '#1b528a'],
    ['jakarta', '#8c412b', true],
    ['berlin', '#1c3436'],
    ['nairobi', '#1b6053', true],
  ),
  ...series(
    'entertainment',
    ['marquee', '#8e2138'],
    ['vinyl', '#ac3624', true],
    ['sprocket', '#224059'],
    ['onair', '#7631ac', true, 'On Air'],
    ['pirouette', '#8a3567'],
    ['score', '#47385d'],
    ['arcade', '#3348ab', true],
  ),
  ...series(
    'engineering',
    ['lattice', '#195178', true],
    ['terminal', '#12604e'],
    ['relay', '#433596', true],
    ['datum', '#0c4b6c'],
    ['gantry', '#993b13'],
    ['trace', '#7a3258', true],
    ['vector', '#2343ad'],
  ),
  ...series(
    'community',
    ['commons', '#166453', true],
    ['beacon', '#a63524'],
    ['canopy', '#3d6230'],
    ['bridge', '#3b4788', true],
    ['haven', '#7e385b', true],
    ['tide', '#006583'],
    ['mosaic', '#6d3688'],
  ),
  ...series(
    'craft',
    ['atelier', '#803f35'],
    ['kiln', '#913321', true],
    ['dovetail', '#744412'],
    ['bistro', '#165142'],
    ['spade', '#3f5e2e', true],
    ['spindle', '#603965'],
    ['yard', '#1e4866', true],
  ),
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
