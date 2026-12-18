import sample from './m1-sample.json' with { type: 'json' }
import blank from './m1-blank.json' with { type: 'json' }

// Frozen M1 data has no entry IDs, document wrapper, template name or paper size.
// Do not construct it with the current model. Upgrades must continue to accept it.
const edited = structuredClone(sample)
edited.name = 'Events coordinator'
edited.profile.fullName = 'María Fernández'
edited.photo =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
edited.sections[1].entries.push({
  title: 'Intern',
  subtitle: 'Neighborhood Events',
  location: 'San Diego, CA',
  dates: 'Summer 2018',
  lines: ['Prepared weekly attendance reports for five venues.'],
})
edited.sections.push({
  kind: 'custom',
  id: '00000000-0000-4000-8000-000000000006',
  label: 'Earlier projects',
  hidden: true,
  entries: [{ title: '', subtitle: '', location: '', dates: '', lines: ['Keep for the next application.'] }],
})
const long = structuredClone(sample)
long.sections[0].entries[0].lines = [
  Array.from({ length: 96 }, (_, i) => 'Sentence ' + i + ' ends here.').join('\n'),
]

export const legacyCases = { blank, sample, edited, long }
export const broken = ['{"name":"unfinished"', JSON.stringify({ ...blank, version: 77 })]
