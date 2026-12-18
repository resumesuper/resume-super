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
]

export function templateId(name: string) {
  return templates.find((t) => t.id === name)?.id ?? 'classic'
}
