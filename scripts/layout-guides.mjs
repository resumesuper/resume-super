// With Vite on its development origin, measure neutral prompts in the real
// renderer. Keep the guides static and independent of the applicant's data.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'

const collection = [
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
]

const creative = ['muse', 'mono', 'bloom', 'frame', 'neo', 'forma', 'reel', 'canvas-pro', 'play', 'signature']

// `node scripts/layout-guides.mjs` rebuilds the original 40 templates. Select
// a subset by ID or use --creative or --collection. The specialty entry
// point supplies its own outline but shares exactly the same measurements.
export async function generateGuides(specialty = false) {
  const args = process.argv.slice(2)
  const ids = args.includes('--creative') ? creative : args.includes('--collection') ? collection : args
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || (existsSync(chromium.executablePath()) ? undefined : 'chrome'),
  })
  try {
    for (const lang of ['en', 'id']) {
      const page = await browser.newPage({ viewport: { width: 1500, height: 1350 }, reducedMotion: 'reduce' })
      await page.addInitScript((l) => localStorage.setItem('resumesuper:language', l), lang)
      await page.goto('http://127.0.0.1:5173/editor/?example=1')
      await page.locator('#preview').click()
      const dir = new URL(lang === 'en' ? '../public/layouts/' : '../public/layouts/id/', import.meta.url)
      await mkdir(dir, { recursive: true })
      const guides = await page.evaluate(
        async ({ lang, ids, specialty, creative }) => {
          const { templates } = await import('/src/catalog.ts')
          const { createResume, entry, section } = await import('/src/model.ts')
          const { t } = await import('/src/locale.ts')
          const { specialtySections } = await import('/src/specialty.ts')
          const { outline } = await import('/src/studio.ts')
          const { render, escape } = await import('/src/ui.ts')
          const layout = await import('/src/layout.ts')
          const { prepareTemplate } = await import('/src/templates.ts')
          const { resume } = layout
          const result = {}
          function guide() {
            const origin = resume.getBoundingClientRect()
            const round = (v) => Math.round(v * 10) / 10
            const locate = (rect) => ({
              x: round((rect.left - origin.left) / layout.scale),
              y: round((rect.top - origin.top) / layout.scale),
              width: round(rect.width / layout.scale),
              height: round(rect.height / layout.scale),
            })
            const { WIDTH, HEIGHT } = layout
            const svg = [
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/>`,
            ]
            for (const el of resume.querySelectorAll(
              '.masthead,.creative-art,.rule,.column-accent,.field,.dot,.contact svg,.heading-icon svg,[data-heading="band"] .heading-label',
            )) {
              const { x, y, width, height } = locate(el.getBoundingClientRect())
              if (!width || !height) continue
              const style = getComputedStyle(el)
              if (el.matches('svg')) {
                const shape = el.cloneNode(true)
                for (const [name, value] of Object.entries({ x, y, width, height, color: style.color }))
                  shape.setAttribute(name, value)
                svg.push(shape.outerHTML)
              } else if (el.matches('.field')) {
                const family = /Lora|Source Serif/.test(style.fontFamily)
                  ? 'Georgia,serif'
                  : 'Arial,sans-serif'
                const node = el.firstChild
                if (!node?.length) continue
                for (const row of layout.textRows(node)) {
                  const r = locate(row.rect)
                  if (!r.width) continue
                  const label = node.data.slice(row.start, row.end)
                  const text = style.textTransform === 'uppercase' ? label.toUpperCase() : label
                  svg.push(
                    `<text x="${r.x}" y="${round(r.y + r.height * 0.79)}" font-family="${family}" font-size="${parseFloat(style.fontSize)}" font-style="${style.fontStyle}" font-weight="${style.fontWeight}" fill="${style.color}" textLength="${r.width}" lengthAdjust="spacingAndGlyphs">${escape(text)}</text>`,
                  )
                }
              } else if (el.matches('.dot')) {
                svg.push(
                  `<circle cx="${round(x + width / 2)}" cy="${round(y + height / 2)}" r="${width / 2}" fill="${style.backgroundColor}"/>`,
                )
              } else {
                svg.push(
                  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${style.backgroundColor}" opacity="${style.opacity}"/>`,
                )
              }
            }
            return [...svg, '</svg>', ''].join('\n')
          }
          // Only use neutral prompts. Give people enough lines to judge the
          // layout at its normal font size, including the balance of two columns.
          function standardOutline(data, design) {
            const say = (en, id) => (lang === 'id' ? id : en)
            const early = ['graduate', 'path'].includes(design.id)
            const compact = design.id === 'compact'
            const portfolio = ['studio', 'stack', 'focus', 'poster', 'canvas', ...creative].includes(
              design.id,
            )
            const credits = design.id === 'reel'
            const city = say('City', 'Kota')
            const dates = say('Dates', 'Periode')
            const year = say('Year', 'Tahun')
            const company = say('Company', 'Perusahaan')
            data.profile = {
              fullName: say('Your name', 'Nama Anda'),
              role: say('Job title', 'Posisi yang dituju'),
              email: say('Your email', 'Email Anda'),
              phone: say('Phone', 'Telepon'),
              address: city,
              website: portfolio ? say('Portfolio', 'Portofolio') : say('Website', 'Situs web'),
            }
            const paragraph = (kind, text) => section(kind, entry(kind, '', '', '', '', [text]))
            const summary = paragraph(
              'summary',
              say(
                'Introduce your area of work and the skills you use most. Describe a recent contribution that relates to the role you want.',
                'Jelaskan bidang kerja dan keahlian yang paling sering Anda gunakan. Ceritakan kontribusi terbaru yang relevan dengan posisi yang Anda tuju.',
              ),
            )
            const work = section(
              'work',
              entry('work', say('Your role', 'Jabatan'), company, city, dates, [
                say(
                  'Describe a problem you helped solve and who benefited from your work.',
                  'Jelaskan masalah yang Anda bantu atasi dan siapa yang merasakan manfaatnya.',
                ),
                say(
                  'Explain what you did, the tools you used and how you checked the result.',
                  'Ceritakan langkah yang Anda ambil, alat yang digunakan, dan cara Anda menilai hasilnya.',
                ),
              ]),
            )
            if (!early)
              work.entries.push(
                entry('work', say('Previous role', 'Jabatan sebelumnya'), company, city, dates, [
                  say(
                    'Give an example of a responsibility you took on as your role grew.',
                    'Berikan contoh tanggung jawab baru yang Anda terima seiring perkembangan peran Anda.',
                  ),
                  say(
                    'Show how your contribution helped your team or customers.',
                    'Jelaskan manfaat kontribusi Anda bagi tim atau pelanggan.',
                  ),
                ]),
              )
            const school = section(
              'school',
              entry(
                'school',
                say('Degree or course', 'Gelar atau kursus'),
                say('School or university', 'Sekolah atau universitas'),
                city,
                year,
                [
                  say(
                    'Mention relevant coursework, research or honors.',
                    'Cantumkan mata kuliah, penelitian, atau penghargaan yang relevan.',
                  ),
                ],
              ),
            )
            const project = section(
              'project',
              entry(
                'project',
                credits ? say('Production', 'Produksi') : say('Project name', 'Nama proyek'),
                credits
                  ? say('Role or credit', 'Peran dalam produksi')
                  : early
                    ? say('Course or club', 'Mata kuliah atau organisasi')
                    : say('Client or team', 'Klien atau tim'),
                '',
                year,
                [
                  say(
                    'Explain the goal, what you created and how others used it.',
                    'Jelaskan tujuan, karya Anda, dan bagaimana orang lain menggunakannya.',
                  ),
                ],
              ),
            )
            const volunteer = section(
              'volunteer',
              entry(
                'volunteer',
                say('Volunteer role', 'Peran relawan'),
                say('Organization', 'Organisasi'),
                city,
                dates,
                [
                  say(
                    'Describe the activity you organized and who took part.',
                    'Ceritakan kegiatan yang Anda selenggarakan dan siapa yang berpartisipasi.',
                  ),
                ],
              ),
            )
            const skills = paragraph(
              'skills',
              say(
                'List the skills and tools you can demonstrate in an interview.',
                'Sebutkan keahlian dan alat yang bisa Anda peragakan saat wawancara.',
              ),
            )
            const languages = paragraph(
              'language',
              say(
                'Include each language and your level of proficiency.',
                'Sebutkan bahasa yang Anda kuasai beserta tingkat kemahirannya.',
              ),
            )
            const certificate = section(
              'certificate',
              entry(
                'certificate',
                say('Qualification', 'Kualifikasi'),
                say('Issuing body', 'Penerbit'),
                '',
                year,
              ),
            )
            const parts = early ? [school, project, volunteer, work] : [summary, work, school]
            if (!early && (compact || design.columns || portfolio))
              parts.splice(portfolio ? 1 : 2, 0, project)
            parts.push(skills)
            if (compact || design.columns) parts.push(certificate)
            parts.push(languages)
            for (const part of parts) part.label = t(part.label)
            if (credits) project.label = t('Credits')
            data.sections = parts
            return data
          }

          const selected = templates.filter(
            (d) => !!d.family === specialty && (!ids.length || ids.includes(d.id)),
          )
          for (const id of ids) {
            if (!selected.some((d) => d.id === id)) throw Error('Unknown guide: ' + id)
          }
          for (const design of selected) {
            const blank = createResume(false)
            blank.design.template = design.id
            blank.design.color = design.accent ?? blank.design.color
            if (design.family) blank.sections = specialtySections(design.family)
            const data = design.family ? outline(blank) : standardOutline(blank, design)
            data.letter =
              lang === 'id'
                ? {
                    date: 'Tanggal',
                    recipient: 'Nama penerima\nNama perusahaan',
                    subject: 'Posisi yang dilamar',
                    greeting: 'Salam pembuka',
                    body: 'Ceritakan alasan Anda tertarik pada pekerjaan ini dan apa yang Anda sukai dari perusahaan ini.\n\nBerikan contoh pekerjaan yang relevan. Jelaskan apa yang Anda lakukan dan dampaknya bagi orang lain.\n\nSampaikan bagaimana Anda dapat membantu tim dan ucapkan terima kasih.',
                    closing: 'Salam hormat,\nNama Anda',
                  }
                : {
                    date: 'Date',
                    recipient: 'Recipient name\nCompany name',
                    subject: 'Role you are applying for',
                    greeting: 'Dear hiring team,',
                    body: 'Explain what interests you about this role and why you want to work with this team.\n\nShare one relevant example. Describe what you did, who you helped and what changed as a result.\n\nMention how you could contribute and thank the reader for their time.',
                    closing: 'Best regards,\nYour name',
                  }
            for (const cover of [false, true]) {
              resume.classList.toggle('letter', cover)
              async function measure() {
                resume.innerHTML = render(data, cover)
                prepareTemplate(data)
                layout.applyStyle(data.design)
                layout.paginate()
                await document.fonts.ready
                layout.paginate()
              }
              await measure()
              // Trim optional detail for taller mastheads and narrow columns.
              // Never change the type size, page margins or section spacing to fit.
              if (layout.pages > 1 && !cover && !design.family) {
                const previous = data.sections.find((s) => s.kind === 'work').entries[1]
                if (previous) previous.lines.pop()
                data.sections.find((s) => s.kind === 'school').entries[0].lines = []
                await measure()
              }
              const file = cover
                ? design.id === 'classic'
                  ? 'letter.svg'
                  : 'letter-' + design.id + '.svg'
                : design.id + '.svg'
              if (layout.pages !== 1) throw Error('Check guide length for ' + lang + '/' + file)
              const markup = guide()
              if (!markup.includes('<text ') || /Olivia|bennett|example\.com|NaN|<use\b/.test(markup))
                throw Error('Unusable guide ' + file)
              const image = new Image()
              image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup)
              await image.decode().catch(() => {
                throw Error('Invalid SVG ' + file)
              })
              result[file] = markup
            }
          }
          return result
        },
        { lang, ids, specialty, creative },
      )
      for (const [file, svg] of Object.entries(guides)) await writeFile(new URL(file, dir), svg)
      console.log(lang, Object.keys(guides).length, 'guides checked')
      await page.close()
    }
  } finally {
    await browser.close()
  }
}

if (process.argv[1] === import.meta.filename) await generateGuides()
