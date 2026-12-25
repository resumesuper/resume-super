export type Kind =
  'summary' | 'work' | 'school' | 'skills' | 'project' | 'certificate' | 'language' | 'custom' | 'volunteer'
export type Mark = {
  start: number
  end: number
  bold?: true
  italic?: true
  underline?: true
  subscript?: true
  superscript?: true
  justify?: true
  href?: string
}
export type Formatted = { format?: Record<string, Mark[]> }
export type Letter = {
  date: string
  recipient: string
  subject: string
  greeting: string
  body: string
  closing: string
}
export const emptyLetter = (): Letter => ({
  date: '',
  recipient: '',
  subject: '',
  greeting: '',
  body: '',
  closing: '',
})
export type Entry = Formatted & {
  id: string
  hidden?: boolean
  image?: string
  title: string
  subtitle: string
  location: string
  dates: string
  lines: string[]
}
export type Section = Formatted & {
  column?: 'main' | 'side'
  id: string
  kind: Kind
  label: string
  hidden: boolean
  entries: Entry[]
}
// The editor and portable backup reader share the same closed set of choices.
export const designOptions = {
  font: { inter: 'Inter', serif: 'Source Serif 4', dm: 'DM Sans', lora: 'Lora' },
  portrait: { rounded: 'Rounded corners', square: 'Square' },
  heading: { plain: 'Plain', underline: 'Underline', band: 'Tinted band' },
}
export type DesignOption = keyof typeof designOptions
export function isDesignChoice<K extends DesignOption>(
  key: K,
  value: unknown,
): value is keyof (typeof designOptions)[K] {
  return typeof value === 'string' && Object.hasOwn(designOptions[key], value)
}
export type Resume = Formatted & {
  letter?: Letter
  name: string
  profile: { fullName: string; role: string; email: string; phone: string; address: string; website: string }
  photo: string
  sections: Section[]
  design: {
    font?: keyof typeof designOptions.font
    portrait?: keyof typeof designOptions.portrait
    heading?: keyof typeof designOptions.heading
    icons?: boolean
    pageNumbers?: boolean
    hidePhoto?: boolean
    leading?: number
    tracking?: number
    template: string
    paper: 'a4' | 'letter'
    color: string
    size: number
    gap: number
    margin: number
  }
}

export const kinds = {
  summary: 'Summary',
  work: 'Work Experience',
  volunteer: 'Volunteer Experience',
  school: 'Education',
  skills: 'Skills',
  project: 'Projects',
  certificate: 'Certifications',
  language: 'Languages',
  custom: 'Custom Section',
}

export const isText = (kind: Kind) => ['summary', 'skills', 'language', 'custom'].includes(kind)
export function entry(
  kind: Kind,
  title = '',
  subtitle = '',
  location = '',
  dates = '',
  lines?: string[],
): Entry {
  return {
    id: crypto.randomUUID(),
    title,
    subtitle,
    location,
    dates,
    lines: lines ?? (kind === 'school' || kind === 'certificate' ? [] : ['']),
  }
}
export function section(kind: Kind, ...entries: Entry[]): Section {
  return {
    kind,
    id: crypto.randomUUID(),
    label: kinds[kind],
    hidden: false,
    entries: entries.length ? entries : [entry(kind)],
  }
}
export function createResume(sample: boolean): Resume {
  const data: Resume = {
    name: 'My Resume',
    profile: { fullName: '', role: '', email: '', phone: '', address: '', website: '' },
    photo: '',
    design: { template: 'classic', paper: 'a4', color: '#2c58c7', size: 15, gap: 26, margin: 52 },
    sections: [section('summary'), section('work'), section('school'), section('skills')],
  }
  if (!sample) return data
  data.photo = '/sample.jpg'
  data.profile = {
    fullName: 'Olivia Bennett',
    role: 'Senior Product Designer',
    email: 'olivia@example.com',
    phone: '+1 (415) 555-0148',
    address: 'San Francisco, CA',
    website: 'olivia.example.com',
  }
  data.sections = [
    section(
      'summary',
      entry('summary', '', '', '', '', [
        'Product designer with 7+ years of experience turning complex problems into simple, intuitive digital experiences. I partner with engineering and product teams to build accessible tools that help people do their best work.',
      ]),
    ),
    section(
      'work',
      entry('work', 'Senior Product Designer', 'Linear', 'San Francisco, CA', 'Mar 2022 – Present', [
        'Led the redesign of project views, helping teams find and prioritize issues 32% faster.',
        'Built a design system with 60+ reusable components across web and desktop.',
        'Mentored three designers and introduced weekly design critiques.',
      ]),
      entry('work', 'Product Designer', 'Notion', 'San Francisco, CA', 'Jun 2019 – Feb 2022', [
        'Redesigned onboarding for new teams, increasing activation by 24%.',
        'Worked with researchers to simplify sharing and permissions for enterprise users.',
      ]),
    ),
    section(
      'school',
      entry(
        'school',
        'BFA in Interaction Design',
        'California College of the Arts',
        'San Francisco, CA',
        '2015 – 2019',
      ),
    ),
    section(
      'skills',
      entry('skills', '', '', '', '', [
        'Product strategy, user research, interaction design, prototyping, design systems, usability testing, accessibility, Figma, Framer, HTML & CSS',
      ]),
    ),
    section('language', entry('language', '', '', '', '', ['English (Native), Spanish (Professional)'])),
  ]
  return data
}

// Coalesce adjacent keystrokes in one field. Structural edits are always separate.
export class History<Position> {
  past: { data: Resume; position: Position }[] = []
  future: { data: Resume; position: Position }[] = []
  private field = ''
  private time = 0

  checkpoint(current: Resume, position: Position, field = '') {
    const now = performance.now()
    if (!field || field !== this.field || now - this.time > 800) {
      this.past.push({ data: structuredClone(current), position })
      if (this.past.length > 80) this.past.shift()
    }
    this.field = field
    this.time = now
    this.future.length = 0
  }
  step(current: Resume, position: Position, redo: boolean) {
    const from = redo ? this.future : this.past
    const target = from.pop()
    if (!target) return
    this.field = ''
    const to = redo ? this.past : this.future
    to.push({ data: current, position })
    return target
  }
}
