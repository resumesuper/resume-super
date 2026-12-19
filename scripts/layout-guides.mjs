// Rebuild the thumbnail guides with node --experimental-strip-types scripts/layout-guides.mjs.
// Only the catalog and the prompts below feed these images. They never use a draft or example.
import { mkdir, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import fontkit from '@pdf-lib/fontkit'
import { templates, isColumns } from '../src/catalog.ts'

const collection = new Set([
  'counsel',
  'balance',
  'stack',
  'circuit',
  'focus',
  'poster',
  'canvas',
  'director',
  'venture',
  'rounds',
  'pulse',
  'scholar',
  'thesis',
  'path',
  'field',
  'horizon',
  'dispatch',
  'host',
])

const en = {
  name: 'Your Name',
  role: 'Job title',
  shortRole: 'Job title',
  contacts: ['Email', 'Phone', 'City', 'Website'],
  summary: 'Summary',
  intro: 'Highlight your strengths and the kind of work you want to do next.',
  work: 'Work Experience',
  experience: 'Experience',
  position: 'Position',
  previous: 'Previous role',
  dates: 'Dates',
  company: 'Company',
  location: 'Location',
  duties: 'Show how you solved a problem.',
  impact: 'Explain what changed as a result.',
  earlier: 'Share a result from an earlier job.',
  education: 'Education',
  degree: 'Degree or course',
  shortDegree: 'Degree',
  school: 'School',
  year: 'Year',
  skills: 'Skills',
  abilities: 'List the tools and skills you use in this role.',
  languages: 'Languages',
  fluency: 'Include each language and your level.',
  training: 'Training',
  course: 'Course title',
  provider: 'Provider',
  projects: 'Projects',
  project: 'Project name',
  task: 'Explain what you made and why.',
  part: 'Describe your part in the project.',
  volunteer: 'Volunteer Experience',
  group: 'Organization',
  date: 'Date',
  recipient: 'Recipient and company',
  subject: 'Application for [job title]',
  greeting: 'Dear Hiring Manager,',
  opening: 'Explain why this role interests you and what drew you to this company.',
  example:
    'Choose one skill the job calls for. Give an example of how you used it and what changed as a result.',
  thanks: 'Thank the reader for their time.',
  closing: 'Sincerely,',
}
const id = {
  name: 'Nama Anda',
  role: 'Posisi yang dilamar',
  shortRole: 'Posisi tujuan',
  contacts: ['Email', 'Telepon', 'Kota', 'Situs web'],
  summary: 'Ringkasan',
  intro: 'Ceritakan keahlian Anda dan jenis pekerjaan yang Anda inginkan.',
  work: 'Pengalaman Kerja',
  experience: 'Pengalaman',
  position: 'Jabatan',
  previous: 'Posisi sebelumnya',
  dates: 'Periode',
  company: 'Perusahaan',
  location: 'Lokasi',
  duties: 'Uraikan masalah yang Anda atasi.',
  impact: 'Jelaskan hasil yang Anda capai.',
  earlier: 'Tuliskan hasil kerja Anda sebelumnya.',
  education: 'Pendidikan',
  degree: 'Gelar atau kursus',
  shortDegree: 'Gelar',
  school: 'Sekolah',
  year: 'Tahun',
  skills: 'Keahlian',
  abilities: 'Sebutkan keahlian dan alat yang relevan.',
  languages: 'Bahasa',
  fluency: 'Tulis bahasa dan tingkat kemahiran Anda.',
  training: 'Pelatihan',
  course: 'Nama kursus',
  provider: 'Lembaga',
  projects: 'Proyek',
  project: 'Nama proyek',
  task: 'Jelaskan karya Anda dan tujuannya.',
  part: 'Ceritakan peran Anda dalam proyek ini.',
  volunteer: 'Pengalaman Relawan',
  group: 'Organisasi',
  date: 'Tanggal',
  recipient: 'Nama penerima dan perusahaan',
  subject: 'Lamaran untuk posisi [jabatan]',
  greeting: 'Dengan hormat,',
  opening: 'Jelaskan mengapa Anda tertarik pada posisi dan perusahaan ini.',
  example:
    'Pilih satu keahlian yang dibutuhkan. Berikan contoh penggunaannya dan ceritakan hasil yang Anda capai.',
  thanks: 'Akhiri dengan ucapan terima kasih.',
  closing: 'Hormat saya,',
}

// Use the same fonts for measuring as the editor. SVG images use local fallbacks
// on devices without these typefaces, so allow some extra space when wrapping.
const fonts = {
  inter: 'Inter, Arial, sans-serif',
  serif: "'Source Serif 4', Georgia, serif",
  lora: 'Lora, Georgia, serif',
  dm: "'DM Sans', Arial, sans-serif",
}
const cache = new Map()
function width(label, size, face, weight = 400) {
  const family = fonts[face].split(',')[0].replaceAll("'", '').toLowerCase().replaceAll(' ', '-')
  const file = `@fontsource/${family}/files/${family}-latin-${weight}-normal.woff`
  if (!cache.has(file)) cache.set(file, fontkit.create(readFileSync(new URL(import.meta.resolve(file)))))
  const font = cache.get(file)
  return (font.layout(label).advanceWidth * size) / font.unitsPerEm
}

// Original contact symbols at 8 × 8.
const symbols = [
  'M.5 1.5h7v5h-7z M.5 1.5 4 4.3l3.5-2.8',
  'M1 .6h1.7l.6 2-1 1q.6 1.4 2.1 2.1l1-1 2 .6V7q-2.1 1.2-5-1.5T1 .6Z',
  'M4 7.6Q1 4.6 1 3.4a3 3 0 0 1 6 0Q7 4.6 4 7.6ZM5 3.3a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  'M.5 4a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0ZM4 .5Q1 4 4 7.5Q7 4 4 .5ZM.5 4h7',
]

function guide({ id: design, accent = '#2c58c7' }, t, language, letter = false) {
  const is = (...names) => names.includes(design)
  const columns = isColumns(design)
  const compact = is('compact')
  const centered = is('folio', 'journal', 'graduate', 'director', 'rounds', 'host')
  const split = is('balance', 'circuit', 'venture')
  const left = 14,
    right = 196
  const ink = '#16243b',
    muted = '#40516a'
  const base = is('folio', 'counsel', 'thesis') ? 'serif' : is('signal', 'canvas', 'poster') ? 'dm' : 'inter'
  const body = is('journal') ? 'serif' : base
  const title = is('editorial')
    ? 'serif'
    : is('journal', 'director')
      ? 'lora'
      : is('atlas', 'stack', 'path', 'circuit')
        ? 'dm'
        : base
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297" lang="${language}" fill="#344155" font-family="${fonts[base]}">`,
    '<rect width="210" height="297" fill="white"/>',
  ]
  function bar(x, y, w, h, color = accent, opacity = 1) {
    const tint = opacity === 1 ? '' : ` opacity="${opacity}"`
    svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"${tint}/>`)
  }
  function text(x, y, label, size, weight = 400, color = '#344155', face = base, extra = '') {
    const font = face !== base ? ` font-family="${fonts[face]}"` : ''
    const bold = weight === 400 ? '' : ` font-weight="${weight}"`
    const fill = color === '#344155' ? '' : ` fill="${color}"`
    const content = label.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    svg.push(`<text x="${x}" y="${y}" font-size="${size}"${bold}${fill}${font}${extra}>${content}</text>`)
  }
  function paragraph(x, y, label, w = right - x, size = 8.6, lead = 11.5) {
    let line = ''
    for (const word of label.split(' ')) {
      const next = line ? line + ' ' + word : word
      if (width(next, size, body) > w) {
        text(x, y, line, size, 400, '#344155', body)
        y += lead
        line = word
      } else line = next
    }
    text(x, y, line, size, 400, '#344155', body)
    return y + lead
  }
  function bullet(x, y, label, end = right) {
    const color = is('classic', 'editorial', 'folio', 'compact') ? muted : accent
    svg.push(`<circle cx="${x + 1.5}" cy="${y - 3}" r="1.15" fill="${color}"/>`)
    return paragraph(x + 7, y, label, end - x - 7, columns || is('ledger') ? 8.2 : 8.6)
  }

  // The nameplate and contact row follow the template even at thumbnail size.
  const inverted = is('signal', 'director', 'canvas')
  const linksInverted = inverted || is('stack', 'circuit')
  const start = centered ? 105 : is('focus') ? right : is('atlas', 'poster', 'canvas', 'path') ? 24 : left
  const anchor = centered ? ' text-anchor="middle"' : is('focus') ? ' text-anchor="end"' : ''
  const name = is('duo', 'editorial', 'venture', 'rounds')
    ? 'serif'
    : is('journal', 'folio', 'balance', 'scholar', 'host')
      ? 'lora'
      : is('pulse', 'horizon')
        ? 'dm'
        : title
  const accentName = is(
    'studio',
    'rail',
    'folio',
    'balance',
    'focus',
    'poster',
    'venture',
    'thesis',
    'horizon',
  )
  const nameColor = accentName ? accent : inverted ? 'white' : ink
  const roleColor = accentName && !is('balance', 'focus') ? ink : inverted ? 'white' : accent
  let nameSize = 22
  if (split) nameSize = 17
  if (compact) nameSize = 17.5
  if (is('graduate', 'ledger', 'rail', 'duo')) nameSize = 20
  if (is('focus', 'canvas', 'horizon', 'studio', 'signal', 'atlas')) nameSize = 24
  if (is('poster')) nameSize = 28
  const offset = is('ledger', 'editorial', 'counsel', 'scholar', 'pulse', 'host', 'poster')
    ? 6
    : compact
      ? -3
      : 0
  const contactY = compact ? 43 : 59 + offset
  if (is('classic')) bar(left, 66, 182, 0.8, accent, 0.36)
  if (is('studio')) bar(7, 7, 196, 61, accent, 0.075)
  if (is('signal')) bar(0, 0, 210, 69)
  if (is('journal')) bar(left, 66, 182, 1.6, '#263349')
  if (is('editorial')) bar(left, 13, 21, 2)
  if (is('ledger')) bar(left, 12, 182, 3)
  if (is('atlas')) bar(left, 13, 3, 47)
  if (is('counsel')) bar(left, 11, 182, 1.4)
  if (is('balance')) bar(left, 66, 182, 1)
  if (is('stack')) bar(0, 49, 210, 15)
  if (is('circuit')) bar(122, 10, 88, 54)
  if (is('focus')) bar(left, 12, 32, 4)
  if (is('poster')) bar(0, 10, 11, 57)
  if (is('canvas', 'path')) bar(10, 8, 190, 60, accent, is('canvas') ? 1 : 0.1)
  if (is('director')) bar(0, 0, 210, 67)
  if (is('venture')) bar(132, 11, 1.7, 49)
  if (is('rounds')) bar(left, 49, 182, 15, accent, 0.09)
  if (is('pulse')) bar(0, 10, 196, 3.5)
  if (is('scholar')) bar(left, 10, 60, 3.5)
  if (is('thesis')) bar(left, 65, 182, 0.7)
  if (is('field')) bar(0, 0, 210, 6)
  if (is('horizon')) bar(0, 65, 210, 3)
  if (is('dispatch')) bar(0, 49, 210, 15, accent, 0.12)
  if (is('host')) bar(84, 10, 42, 1.6)
  text(
    start,
    split ? 34 : 30 + offset,
    t.name,
    nameSize,
    is('folio', 'focus', 'director') ? 500 : 700,
    nameColor,
    name,
    anchor + ' letter-spacing="-.035em"',
  )
  const italic = ' font-style="italic"'
  text(
    compact ? 119 : start,
    compact ? 27 : 45 + offset,
    compact || split ? t.shortRole : t.role,
    compact ? 9 : 11.4,
    is('studio', 'rail', 'atlas', 'ledger', 'compact') ? 600 : 500,
    roleColor,
    is('editorial', 'director') ? base : is('scholar', 'host') ? name : title,
    anchor + (is('folio', 'journal', 'counsel', 'scholar', 'thesis', 'host') ? italic : ''),
  )
  const icons = !is(
    'compact',
    'editorial',
    'journal',
    'folio',
    'counsel',
    'balance',
    'focus',
    'director',
    'venture',
    'thesis',
  )
  const contactWidths = t.contacts.map((label) => Math.ceil(width(label, 8, base, 600)) + (icons ? 11 : 0))
  const total = contactWidths.reduce((a, b) => a + b, 0)
  const gap = Math.min(
    centered ? 11 : is('compact', 'editorial', 'atlas') ? 13 : 20,
    Math.floor((right - (centered || is('focus') ? left : start) - total) / 3),
  )
  let x = centered ? Math.round(105 - (total + 3 * gap) / 2) : is('focus') ? right - total - 3 * gap : start
  t.contacts.forEach((label, i) => {
    if (split) x = is('balance') ? right - contactWidths[i] : is('venture') ? 140 : 130
    const line = split ? 21 + 12 * i : contactY
    const link = is('studio') && (i === 0 || i === 3)
    if (icons)
      svg.push(
        `<path transform="translate(${x} ${line - 7})" fill="none" stroke="${linksInverted ? 'white' : accent}" stroke-width=".8" stroke-linejoin="round" d="${symbols[i]}"/>`,
      )
    text(
      x + (icons ? 11 : 0),
      line,
      label,
      8,
      link ? 600 : 400,
      linksInverted ? 'white' : link ? accent : '#34445a',
    )
    x += contactWidths[i] + gap
  })

  function heading(y, label, x = left, end = right) {
    const side = x > left
    if (collection.has(design)) {
      const caps = is(
        'counsel',
        'balance',
        'stack',
        'focus',
        'director',
        'venture',
        'field',
        'horizon',
        'dispatch',
      )
      const face = is('scholar', 'host') ? 'lora' : base
      const value = caps ? label.toUpperCase() : label
      const ideal = caps ? (columns ? 8 : 9) : columns ? 10 : 11.5
      const inset = is('stack', 'pulse') ? 6 : is('path') ? 9 : 0
      const size = Math.min(
        ideal,
        Math.floor(
          ((end - x - inset) / (width(value, 1, face, 700) + (caps ? 0.065 * label.length : 0))) * 10,
        ) / 10,
      )
      const length = Math.ceil(width(value, size, face, 700) + (caps ? 0.065 * label.length * size : 0))
      if (is('counsel', 'field')) bar(x, y - 12, end - x, is('field') ? 2 : 0.65)
      if (is('stack', 'pulse')) bar(x, y - 8, 2.2, 9)
      if (is('path')) bar(x, y - 6, 5, 5)
      if (is('focus')) bar(x, y - 3, end - x - length - 7, 0.6, '#a8b1be')
      if (is('poster')) bar(x, y - 12, 23, 2.7)
      if (is('circuit', 'thesis')) bar(x, y + 3, is('circuit') ? end - x : 17, 0.9)
      if (is('host')) bar(91, y + 4, 28, 1)
      if (is('canvas', 'director', 'rounds', 'horizon', 'dispatch') && length + 8 < end - x)
        bar(
          x + length + 5,
          y - 3,
          Math.min(is('canvas') ? 13 : 182, end - x - length - 5),
          0.9,
          accent,
          is('canvas') ? 1 : 0.4,
        )
      text(
        is('focus') ? right : is('host') ? 105 : x + inset,
        y,
        value,
        size,
        700,
        is('stack', 'poster', 'field') ? ink : accent,
        face,
        (is('focus', 'host') ? anchor : '') + (caps ? ' letter-spacing=".06em"' : is('thesis') ? italic : ''),
      )
    } else if (is('graduate', 'studio', 'atlas')) {
      const marker = is('graduate')
        ? [x, y - 9, 2.5, 10]
        : is('studio')
          ? [x, y - 5, 14, 2.2]
          : [x, y - 6.5, 5.5, 5.5]
      bar(...marker)
      text(x + marker[2] + 4, y, label, columns ? 9.7 : 11.5, 700, side ? accent : ink, title)
    } else if (is('duo')) {
      text(x, y, label, 10.8, 700, accent, 'serif')
    } else if (is('folio')) {
      bar(x, y - 12, 182, 0.7, accent, 0.55)
      text(105, y, label.toUpperCase(), 9, 600, accent, base, anchor + ' letter-spacing=".13em"')
    } else if (is('journal', 'rail', 'ledger', 'compact')) {
      if (is('rail')) bar(x, y - 11, 13, 1.8)
      else
        bar(x, y + 4, end - x, is('ledger') ? 1 : 0.7, is('journal') ? '#9ba3ab' : accent, compact ? 0.55 : 1)
      text(
        x,
        y,
        label.toUpperCase(),
        columns ? 8 : 9,
        700,
        side || is('journal') ? accent : ink,
        base,
        ' letter-spacing=".075em"',
      )
    } else {
      const classic = is('classic')
      const value = classic ? label.toUpperCase() : label
      const size = classic ? 9.5 : 12
      const tracking = classic ? 0.6 : 0
      text(x, y, value, size, 700, accent, title, ` letter-spacing="${tracking}"`)
      const after =
        x +
        Math.ceil(width(value, size, title, 700) * (is('editorial') ? 1.1 : 1) + tracking * value.length) +
        7
      bar(
        after,
        y - 4,
        end - after,
        is('signal') ? 1.5 : 0.7,
        is('signal') ? accent : is('editorial') ? '#b5bac2' : '#d5dde9',
      )
    }
  }

  function entry(y, label, organization, dates, end = right) {
    const x = is('ledger') ? 56 : left
    const dateFirst = is('ledger')
    const emphasis = is('graduate') && [t.degree, t.project].includes(label)
    text(x, y, label, columns || compact ? 9 : 10, 700, emphasis ? accent : ink, title)
    text(
      dateFirst ? left : end,
      y,
      dates,
      8,
      is('ledger', 'signal') ? 700 : 500,
      is('ledger', 'folio', 'journal', 'duo') ? accent : muted,
      base,
      dateFirst ? '' : ' text-anchor="end"',
    )
    const companyX = compact ? x + Math.ceil(width(label, 9, title, 700)) + 8 : x
    const companyY = compact ? y : y + 12
    const color = is('studio', 'signal', 'atlas', 'compact') ? accent : '#27364c'
    text(companyX, companyY, organization, 8.5, 600, color, base, is('folio') ? italic : '')
    if (!compact && !columns) {
      const after = companyX + Math.ceil(width(organization, 8.5, base, 600)) + (is('folio') ? 10 : 4)
      text(after, companyY, '·  ' + t.location, 8.5, 400, muted)
    }
  }

  // Letters share the resume's header but always use the whole page width.
  if (letter) {
    const top = compact ? 69 : 85
    text(left, top, t.date, 9, 400, muted, body)
    text(left, top + 17, t.recipient, 9, 400, '#344155', body)
    text(left, top + 37, t.subject, 10.5, 700, accent, body)
    text(left, top + 57, t.greeting, 9, 400, '#344155', body)
    let y = paragraph(left, top + 76, t.opening, 182, 9, 13)
    y = paragraph(left, y + 6, t.example, 182, 9, 13)
    y = paragraph(left, y + 6, t.thanks, 182, 9, 13)
    text(left, y + 9, t.closing, 9, 400, '#344155', body)
    text(left, y + 23, t.name, 9, 600, ink, body)
  } else if (is('graduate')) {
    heading(81, t.education)
    entry(97, t.degree, t.school, t.year)
    heading(131, t.projects)
    entry(147, t.project, t.group, t.year)
    bullet(left, 173, t.task)
    bullet(left, 185, t.part)
    heading(207, t.skills)
    paragraph(left, 222, t.abilities)
    heading(245, t.volunteer)
    entry(261, t.position, t.group, t.dates)
  } else if (columns) {
    const divider = {
      duo: 118,
      atlas: 127,
      journal: 120,
      rail: 135,
      circuit: 122,
      canvas: 130,
      venture: 132,
      pulse: 128,
      thesis: 134,
      field: 124,
      dispatch: 126,
    }[design]
    const end = divider - 7,
      side = divider + 7
    if (is('rail')) bar(divider, 68, 210 - divider, 222, accent, 0.075)
    if (is('atlas', 'duo')) bar(divider, 68, is('atlas') ? 1 : 0.65, 222, accent, is('atlas') ? 0.45 : 0.28)
    if (is('pulse')) bar(divider, 70, 202 - divider, 220, accent, 0.09)
    if (is('circuit', 'thesis', 'dispatch', 'venture'))
      bar(
        divider,
        69,
        is('venture') ? 1.7 : is('circuit') ? 1 : 0.65,
        221,
        accent,
        is('venture') ? 0.85 : is('thesis') ? 0.55 : 0.32,
      )
    heading(83, t.summary, left, end)
    paragraph(left, 99, t.intro, end - left, 8.2)
    heading(145, is('journal', 'duo') ? t.experience : t.work, left, end)
    entry(161, t.position, t.company, t.dates, end)
    const y = bullet(left, 187, t.duties, end)
    bullet(left, y + 2, t.impact, end)
    heading(245, t.education, left, end)
    entry(261, t.shortDegree, t.school, t.year, end)
    heading(83, t.skills, side)
    paragraph(side, 99, t.abilities, right - side, 8.2)
    heading(165, t.languages, side)
    paragraph(side, 181, t.fluency, right - side, 8.2)
    heading(245, t.training, side)
    text(side, 261, t.course, is('rail', 'thesis', 'venture', 'canvas') ? 8.1 : 9, 700, ink, title)
    text(side, 273, t.provider, 8.2, 500, is('atlas') ? accent : muted)
  } else if (compact) {
    heading(62, t.summary)
    paragraph(left, 77, t.intro)
    heading(108, t.work)
    entry(123, t.position, t.company, t.dates)
    bullet(left, 136, t.duties)
    bullet(left, 148, t.impact)
    entry(165, t.previous, t.company, t.dates)
    bullet(left, 178, t.earlier)
    heading(198, t.education)
    entry(213, t.degree, t.school, t.year)
    heading(231, t.skills)
    paragraph(left, 246, t.abilities)
    heading(264, t.languages)
    paragraph(left, 279, t.fluency)
  } else {
    const inset = is('ledger') ? 56 : left
    heading(85, t.summary)
    paragraph(left, 101, t.intro)
    heading(135, t.work)
    entry(151, t.position, t.company, t.dates)
    const y = bullet(inset, 177, t.duties)
    bullet(inset, y + 1, t.impact)
    heading(212, t.education)
    entry(228, t.degree, t.school, t.year)
    heading(262, t.skills)
    paragraph(left, 278, t.abilities)
  }
  return [...svg, '</svg>', ''].join('\n')
}

for (const [language, copy] of Object.entries({ en, id })) {
  const dir = new URL(language === 'en' ? '../public/layouts/' : '../public/layouts/id/', import.meta.url)
  await mkdir(dir, { recursive: true })
  for (const template of templates) {
    if (process.argv.includes('--collection') && !collection.has(template.id)) continue
    await writeFile(new URL(template.id + '.svg', dir), guide(template, copy, language))
    const letter = template.id === 'classic' ? 'letter.svg' : `letter-${template.id}.svg`
    await writeFile(new URL(letter, dir), guide(template, copy, language, true))
  }
}
