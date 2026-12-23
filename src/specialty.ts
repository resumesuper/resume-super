import { section, type Kind } from './model'
import { t } from './locale'

// Only an explicit fresh start uses this outline. An existing draft keeps its
// own section names, order, visibility, column assignments and project images.
const outlines: Record<string, (Kind | [Kind, string])[]> = {
  editorial: [
    ['project', 'Selected stories'],
    ['work', 'Editorial experience'],
    'school',
    'skills',
    'language',
  ],
  portfolio: [
    ['project', 'Selected projects'],
    'work',
    'school',
    ['skills', 'Tools and techniques'],
    'language',
  ],
  academic: [
    'school',
    ['project', 'Publications'],
    ['work', 'Research and teaching'],
    ['certificate', 'Grants and honors'],
    ['skills', 'Methods'],
  ],
  executive: [
    ['summary', 'Executive profile'],
    ['work', 'Leadership experience'],
    ['project', 'Board service'],
    'school',
    'skills',
  ],
  international: ['summary', 'language', 'work', 'school', 'certificate', 'skills'],
  engineering: [
    ['project', 'Engineering projects'],
    'work',
    'school',
    ['skills', 'Technical skills'],
    'certificate',
  ],
  community: [
    'summary',
    ['work', 'Community experience'],
    ['project', 'Programs'],
    'school',
    'skills',
    'language',
  ],
  craft: [
    ['project', 'Selected work'],
    'work',
    ['school', 'Training'],
    ['skills', 'Tools and techniques'],
    'certificate',
  ],
  entertainment: [['project', 'Credits'], 'work', 'skills', ['school', 'Training'], 'language'],
}

export function specialtySections(family: string) {
  return outlines[family].map((spec) => {
    const s = section(typeof spec === 'string' ? spec : spec[0])
    s.label = t(typeof spec === 'string' ? s.label : spec[1])
    return s
  })
}
