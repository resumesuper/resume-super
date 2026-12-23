// Generate gallery images from the editable example in an isolated browser.
// Run against the local dev server, with no user storage or personal documents.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { collection as base } from './collection-examples.mjs'
import { examples as press } from './press-examples.mjs'
import { examples as study } from './study-examples.mjs'
import { examples as stage } from './stage-examples.mjs'
import { examples as engineering } from './engineering-examples.mjs'
import { examples as community } from './community-examples.mjs'
import { examples as craft } from './craft-examples.mjs'
const collection = { ...base, ...press, ...study, ...stage, ...engineering, ...community, ...craft }
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (existsSync(chromium.executablePath()) ? undefined : 'chrome'),
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1400 } })
  page.on('pageerror', (e) => console.log(e))
  await page.goto('http://127.0.0.1:5173/editor/?example=1')
  await page.locator('.fullName').waitFor({ timeout: 5000 })
  await page.locator('#preview').click()
  const images = new Map()
  const designs = await page.evaluate(async () =>
    (await import('/src/templates.ts')).templates.map((t) => t.id),
  )
  // Change only the layout when comparing designs. Keep the same fictional
  // person's words, contact details and photo settings for every page.
  const comparing = process.argv.includes('--compare')
  const { Tools, Languages } = collection.canvas.details
  const comparison = { ...collection.canvas, projects: [], details: { Tools, Languages } }
  const requested = process.argv.includes('--collection')
    ? Object.keys(collection)
    : process.argv.slice(2).filter((flag) => flag !== '--compare')
  for (const id of requested)
    if (!designs.includes(id) && id !== 'letter') throw new Error('Unknown preview: ' + id)
  for (const id of comparing ? designs : [...designs, 'letter']) {
    if (requested.length && !requested.includes(id)) continue
    const example = comparing ? 'canvas' : id
    const subject = [id, example, comparing ? comparison : collection[example]]
    await page.evaluate(async ([design, id, sample]) => {
      const { applyStyle, paginate } = await import('/src/layout.ts')
      const { createResume, section, entry } = await import('/src/model.ts')
      const { render } = await import('/src/ui.ts')
      const { prepareTemplate } = await import('/src/templates.ts')
      const data = createResume(true)
      const cover = id === 'letter'
      data.design.template = cover ? 'rail' : design
      const { templates } = await import('/src/catalog.ts')
      data.design.color = templates.find((t) => t.id === data.design.template).accent ?? data.design.color

      // Show a range of occupations and career stages in the gallery. These
      // fictional details are confined to preview generation.
      function profile(fullName, role, address, website = '') {
        data.photo = ''
        data.profile = {
          fullName,
          role,
          address,
          website,
          email: fullName.split(' ')[0].toLowerCase() + '@example.com',
          phone: '+1 (415) 555-0124',
        }
      }
      function text(kind, line) {
        return section(kind, entry(kind, '', '', '', '', [line]))
      }
      // The two small portfolio covers for Canvas Pro are original illustrations.
      // This script only ever paints them into a fictional gallery example.
      async function projectCover(index, drawing) {
        const art =
          index === 0
            ? `<rect width="384" height="256" fill="#132b59"/>
            <circle cx="293" cy="82" r="44" fill="#ffc66e"/>
            <path d="M0 125Q74 165 179 115T384 132V256H0" fill="#367de1"/>
            <path d="M0 174Q42 208 174 156T384 144V256H0" fill="#60ccdc"/>
            <path d="M0 214Q60 241 183 191T384 176V256H0" fill="#1c58c1"/>
            <g fill="none" stroke="#fff" stroke-width="3">
              <path d="M0 210C88 184 143 218 231 149S339 128 384 139"/>
              <path d="M233 150V256" stroke-dasharray="5 7"/>
              <circle cx="233" cy="148" r="9" fill="#132b59"/>
            </g>
            <text x="23" y="59" font-family="sans-serif" font-weight="700" font-size="37" fill="#fff">Tides</text>`
            : `<rect width="384" height="256" fill="#fff1d0"/>
            <circle cx="315" cy="74" r="96" fill="#f3bb49"/>
            <path d="M0 218Q128 108 384 184V256H0" fill="#96cf96"/>
            <g fill="#14604e">
              <path d="M204 256Q205 161 299 40Q215 189 217 256"/>
              <path d="M244 176Q242 108 363 109Q346 160 244 176"/>
              <path d="M223 218Q277 141 379 191Q296 250 223 218"/>
              <path d="M259 128Q227 19 323 9Q320 78 259 128"/>
              <path d="M229 161Q168 97 206 30Q259 85 229 161"/>
              <path d="M212 225Q139 219 105 143Q200 132 212 225"/>
            </g>
            <text x="22" y="59" font-family="serif" font-weight="700" font-size="46" fill="#153f30">Field
              <tspan x="22" dy="43">Guide</tspan>
            </text>`
        const canvas = document.createElement('canvas')
        canvas.width = 384
        canvas.height = 256
        const svg =
          '<svg xmlns="http://www.w3.org/2000/svg" width="384" height="256">' + (drawing ?? art) + '</svg>'
        const image = new Image()
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await image.decode()
        canvas.getContext('2d').drawImage(image, 0, 0)
        return canvas.toDataURL('image/jpeg', 0.95)
      }
      if (sample) {
        profile(...sample.profile)
        if (sample.phone !== undefined) data.profile.phone = sample.phone
        const [degree, school, year] = sample.education
        const education = section('school', entry('school', degree, school, '', year))
        const work = sample.experience.map(([role, company, dates, ...lines]) =>
          entry('work', role, company, '', dates, lines),
        )
        const history =
          id === 'path'
            ? [education, section('project', work[0]), section('volunteer', work[1])]
            : [section('work', ...work), education]
        const projects = []
        for (const [title, client, year, ...lines] of sample.projects ?? []) {
          const project = entry('project', title, client, '', year, lines)
          const href = 'https://' + data.profile.website + '/' + title.toLowerCase().replaceAll(' ', '-')
          project.format = { title: [{ start: 0, end: title.length, href }] }
          if (id === 'canvas-pro' || sample.images?.[projects.length])
            project.image = await projectCover(projects.length, sample.images?.[projects.length])
          projects.push(project)
        }
        data.sections = [
          ...(projects.length
            ? [{ ...section('project', ...projects), label: sample.projectLabel ?? 'Selected work' }]
            : []),
          ...(sample.summary ? [text('summary', sample.summary)] : []),
          ...history,
          text('skills', sample.skills),
          ...Object.entries(sample.details).map(([label, line]) => ({ ...text('custom', line), label })),
        ]
        for (const part of data.sections) {
          const label = sample[part.kind + 'Label']
          if (label) part.label = label
        }
        const family = templates.find((t) => t.id === id)?.family
        if (id === design && family) {
          const order = {
            academic: ['school', 'project', 'work'],
            community: ['summary', 'work', 'project', 'school'],
            executive: ['summary', 'work', 'project', 'school'],
            international: ['summary', 'language', 'work', 'school'],
          }[family]
          if (order)
            data.sections.sort(
              (a, b) =>
                (order.includes(a.kind) ? order.indexOf(a.kind) : 20) -
                (order.includes(b.kind) ? order.indexOf(b.kind) : 20),
            )
        }
      }
      if (id === 'compact') {
        profile('Ravi Patel', 'Retail Operations Manager', 'Portland, OR')
        data.sections = [
          text(
            'summary',
            'Retail manager with ten years in neighborhood grocery stores. I plan shifts, train floor leads and keep fresh food on the shelves across three locations.',
          ),
          section(
            'work',
            entry('work', 'Area Manager', 'Rose Market', 'Portland, OR', '2022 – Present', [
              'Coordinate scheduling and stock deliveries for three stores with 68 employees.',
              'Cut food waste by 14% by reviewing fresh produce orders with each team every week.',
              'Trained five shift leads to handle opening, closing and customer escalations.',
            ]),
            entry('work', 'Store Manager', 'Rose Market', 'Portland, OR', '2019 – 2022', [
              'Opened a new location and hired 21 full-time and part-time staff.',
              'Piloted a curbside pickup program that handled 60 orders a day.',
              'Worked with local farms to shorten delivery routes and improve seasonal displays.',
            ]),
            entry('work', 'Shift Lead', 'Bridge Street Grocers', 'Salem, OR', '2017 – 2019', [
              'Led a team of eight through daily opening checks, cash reconciliation and orders.',
              'Introduced a weekend checkout schedule that shortened average waits by two minutes.',
            ]),
            entry('work', 'Cashier', 'Bridge Street Grocers', 'Salem, OR', '2015 – 2017', [
              'Handled transactions and introduced new team members to the service desk.',
            ]),
          ),
          section(
            'school',
            entry('school', 'Associate Degree in Business', 'Valley Community College', 'Salem, OR', '2015'),
          ),
          text('skills', 'Staff scheduling, stock control, supplier relations, loss prevention, Excel'),
          text('language', 'English, Gujarati'),
        ]
      }
      if (id === 'classic') {
        profile('Maya Chen', 'Community Coordinator', 'Seattle, WA')
        data.sections = [
          text(
            'summary',
            'I bring neighbors together through free local events. For four years I have helped community groups find venues, reach new audiences and keep volunteers coming back.',
          ),
          section(
            'work',
            entry('work', 'Community Coordinator', 'Harbor Arts Center', 'Seattle, WA', '2023 – Present', [
              'Plan 24 public workshops a year with artists and librarians across six neighborhoods.',
              'Recruited 35 volunteers for a weekend arts festival attended by 900 residents.',
              'Coordinated accessible transport and interpretation for quarterly community forums.',
            ]),
            entry('work', 'Program Assistant', 'Green Lake Library', 'Seattle, WA', '2021 – 2023', [
              'Created a weekly calendar for five youth programs and managed registration.',
              'Paired 18 students with reading mentors and arranged monthly family events.',
            ]),
          ),
          section(
            'school',
            entry('school', 'BA in Communications', 'Northwest College', 'Seattle, WA', '2017 – 2021'),
          ),
          section(
            'volunteer',
            entry(
              'volunteer',
              'Volunteer Coordinator',
              'Neighborhood Food Pantry',
              'Seattle, WA',
              '2020 – 2022',
              ['Scheduled weekend shifts for a team of 15 volunteers.'],
            ),
          ),
          text('skills', 'Event planning, community outreach, volunteer scheduling, budgeting, newsletters'),
          text('language', 'English, Mandarin'),
        ]
      }
      if (id === 'graduate') {
        profile('Ari Santoso', 'Interaction Design Graduate', 'San Francisco, CA')
        data.sections[4] = text('language', 'Indonesian, English')
        data.sections[2].entries[0].dates = '2022 – 2026'
        data.sections = [
          data.sections[2],
          section(
            'project',
            entry('project', 'Wayfinding for everyone', 'Senior project', 'San Francisco, CA', '2026', [
              'Designed and tested campus navigation tools with students and visitors.',
              'Created a tactile map and a multilingual directory for the student center.',
            ]),
          ),
          section(
            'volunteer',
            entry('volunteer', 'Design Mentor', 'Campus Design Club', 'San Francisco, CA', '2024 – 2026', [
              'Organized weekly mentoring sessions for 20 first-year design students.',
              'Led portfolio review workshops with alumni and visiting designers.',
            ]),
          ),
          data.sections[3],
          data.sections[4],
        ]
      }
      if (id === 'editorial') {
        profile('Leila Morgan', 'Copy Editor', 'Boston, MA', 'leila.example.com')
        data.sections = [
          section(
            'project',
            entry('project', 'Field Notes', 'Independent newsletter', '', '2022 – Present', [
              'Publish a monthly interview with a local naturalist for 800 subscribers.',
              'Edit science stories for print and online readers with no technical background.',
            ]),
          ),
          section(
            'work',
            entry('work', 'Copy Editor', 'Beacon Quarterly', 'Boston, MA', '2021 – Present', [
              'Edit up to 12 features per issue and verify names, quotations and references.',
              'Wrote a house style guide with the editorial team and introduced it to 30 freelancers.',
              'Plan the print production calendar with the art director and managing editor.',
            ]),
            entry('work', 'Editorial Assistant', 'Parkside Books', 'Cambridge, MA', '2018 – 2021', [
              'Proofread manuscripts for eight nonfiction titles and tracked revisions with authors.',
              'Prepared permissions requests for archival photographs and commissioned maps.',
            ]),
          ),
          section(
            'school',
            entry('school', 'BA in English Literature', 'East Bay College', 'Boston, MA', '2014 – 2018'),
          ),
          text('skills', 'Copy editing, fact checking, proofreading, Chicago style, InDesign, WordPress'),
        ]
      }
      if (id === 'duo') {
        profile('Tomás Reyes', 'Product Designer', 'San Francisco, CA', 'reyes.example.com')
        data.sections[4] = text('language', 'Spanish, English')
      }
      if (id === 'studio' || id === 'duo') {
        const project =
          id === 'studio'
            ? entry('project', 'Project views', 'Linear', '', '2025', [
                'Designed a weekly planning view with keyboard shortcuts and saved filters for product teams.',
              ])
            : entry('project', 'Shared workspaces', 'Linear', '', '2024', [
                'Tested a new team setup flow with ten engineers, then cut the number of steps from seven to four.',
              ])
        data.sections[0] = { ...section('project', project), label: 'Selected work' }
      }
      if (id === 'rail') {
        data.profile.role = 'Communication Design Graduate'
        data.sections = [
          section(
            'school',
            entry(
              'school',
              'BA in Communication Design',
              'Bay Arts College',
              'San Francisco, CA',
              '2022 – 2026',
              ['Focused on typography, information design and accessible public spaces.'],
            ),
          ),
          section(
            'project',
            entry('project', 'Transit maps for commuters', 'Graduation project', '', '2026', [
              'Tested navigation aids with 16 commuters and published a set of high-contrast transit maps.',
              'Presented the final designs at the college exhibition.',
            ]),
            entry('project', 'Student magazine', 'Field Journal', '', '2024 – 2025', [
              'Designed page layouts and prepared four issues for print with a team of six student editors.',
            ]),
          ),
          section(
            'volunteer',
            entry('volunteer', 'Workshop Assistant', 'Community Print Studio', '', '2024 – 2026', [
              'Set up weekend workshops and taught first-time visitors how to make two-color prints.',
              'Created a bilingual guide to the studio for new volunteers.',
            ]),
          ),
          text(
            'skills',
            'Print design, typography, illustration, user interviews, accessibility, InDesign, Illustrator, Figma',
          ),
          data.sections[4],
        ]
      }
      if (id === 'duo' || id === 'rail') {
        data.sections.push(
          section('certificate', entry('certificate', 'Accessible Design', 'Design Guild', '', '2025')),
        )
      }
      if (id === 'folio') {
        profile('Amina Okafor', 'Housing Attorney', 'Chicago, IL')
        data.sections = [
          text(
            'summary',
            'I represent tenants in eviction proceedings and help families negotiate repairs. I also train volunteer lawyers to handle their first housing court cases.',
          ),
          section(
            'work',
            entry('work', 'Staff Attorney', 'Lake Street Legal Aid', 'Chicago, IL', '2021 – Present', [
              'Represent tenants at over 90 hearings each year in Cook County.',
              'Negotiated payment plans that kept 34 families in their homes last year.',
              'Lead monthly case reviews for a team of 12 volunteer attorneys.',
            ]),
            entry('work', 'Legal Fellow', 'West Park Housing Clinic', 'Chicago, IL', '2019 – 2021', [
              'Interviewed clients and prepared motions for emergency repairs.',
              'Wrote a guide to security deposits with a neighborhood tenants’ union.',
            ]),
          ),
          section(
            'school',
            entry('school', 'Juris Doctor', 'Lakeside School of Law', 'Chicago, IL', '2019'),
            entry('school', 'BA in Political Science', 'Prairie College', 'Evanston, IL', '2016'),
          ),
          { ...text('custom', 'Illinois, admitted in 2019'), label: 'Bar Admission' },
          text('skills', 'Civil litigation, mediation, legal research, client interviews, brief writing'),
        ]
      }
      if (id === 'signal') {
        profile('Nico Vega', 'Art Director', 'Austin, TX', 'vega.example.com')
        data.sections = [
          section(
            'project',
            entry('project', 'After Hours', 'City Sound Week', '', '2025', [
              'Paired six musicians with screen printers for a series of limited edition posters.',
            ]),
          ),
          section(
            'work',
            entry('work', 'Art Director', 'Offbeat Studio', 'Austin, TX', '2022 – Present', [
              'Direct a team of four designers and illustrators on eight campaigns a year.',
              'Created the stage graphics and printed program for a festival with 18,000 visitors.',
              'Commissioned local photographers for portraits of 26 emerging artists.',
            ]),
            entry('work', 'Graphic Designer', 'Wild Peach Records', 'Austin, TX', '2019 – 2022', [
              'Designed vinyl sleeves and digital artwork for 32 releases.',
              'Built a poster kit that touring bands could adapt for each venue.',
            ]),
          ),
          section(
            'school',
            entry('school', 'BFA in Graphic Design', 'Hill Country College', 'Austin, TX', '2019'),
          ),
          text(
            'skills',
            'Art direction, typography, print production, Illustrator, Photoshop, After Effects',
          ),
        ]
      }
      if (id === 'ledger') {
        profile('Grace Kim', 'Financial Analyst', 'Minneapolis, MN')
        data.sections = [
          text(
            'summary',
            'I help plant managers understand production costs and plan equipment purchases. My forecasts cover three factories and a $24 million operating budget.',
          ),
          section(
            'work',
            entry('work', 'Financial Analyst', 'North Mill Packaging', 'Minneapolis, MN', '2022 – Present', [
              'Prepare quarterly forecasts with purchasing, production and sales teams.',
              'Found $86,000 in duplicate freight charges by matching invoices to shipping records.',
              'Built a cost model to compare leasing and buying two new production lines.',
            ]),
            entry('work', 'Cost Accountant', 'Birch Lake Foods', 'Saint Paul, MN', '2019 – 2022', [
              'Reconciled inventory accounts for two warehouses at month end.',
              'Reduced the monthly close from six days to four by automating variance reports.',
            ]),
          ),
          section(
            'school',
            entry('school', 'BS in Accounting', 'Twin Rivers University', 'Saint Paul, MN', '2019'),
          ),
          section(
            'certificate',
            entry(
              'certificate',
              'Certified Management Accountant',
              'Institute of Management Accountants',
              '',
              '2024',
            ),
          ),
          text('skills', 'Budgeting, cash flow analysis, forecasting, Excel, Power Query, SQL, Power BI'),
        ]
      }
      if (id === 'atlas') {
        profile('Omar Haddad', 'Data Engineer', 'Denver, CO', 'haddad.example.com')
        data.sections = [
          text(
            'summary',
            'I build data tools for transit planners. My team turns millions of bus location records into daily reports on route reliability.',
          ),
          section(
            'work',
            entry('work', 'Data Engineer', 'Summit Transit', 'Denver, CO', '2022 – Present', [
              'Cut the nightly route analysis from 90 minutes to 18 by splitting records by depot.',
              'Added checks for missing stops and duplicate trips across 42 bus routes.',
              'Worked with dispatchers to map recurring delays during rush hour.',
            ]),
            entry('work', 'Data Analyst', 'City Paths', 'Boulder, CO', '2020 – 2022', [
              'Mapped bike counts from 30 sensors to help planners choose new crossing sites.',
              'Published monthly traffic reports for five towns.',
            ]),
          ),
          section(
            'project',
            entry('project', 'Snow Routes', 'Open data project', '', '2025', [
              'Built a public map of winter bus detours using live service alerts.',
            ]),
          ),
          section(
            'school',
            entry('school', 'BS in Computer Science', 'Alpine College', 'Boulder, CO', '2020'),
          ),
          text(
            'skills',
            'Python, SQL, data modeling, automated testing, geospatial analysis, data visualization',
          ),
          { ...text('custom', 'PostgreSQL, PostGIS, Airflow, dbt, Docker, Git, Tableau'), label: 'Tools' },
          section(
            'certificate',
            entry('certificate', 'Data Engineer Associate', 'Amazon Web Services', '', '2024'),
          ),
          {
            ...text(
              'custom',
              'I teach SQL at a free evening class. Students build a bus map using public timetable data.',
            ),
            label: 'Mentoring',
          },
          text('language', 'English, Arabic'),
        ]
      }
      if (id === 'journal') {
        profile('Isabel Torres', 'Bilingual Teacher', 'Tucson, AZ')
        data.sections = [
          text(
            'summary',
            'I teach reading and science in English and Spanish. My students collect stories from relatives and turn them into books for our classroom library.',
          ),
          section(
            'work',
            entry('work', 'Third Grade Teacher', 'Sunrise Elementary', 'Tucson, AZ', '2021 – Present', [
              'Plan bilingual lessons for a class of 24 readers.',
              'Started a family story night that brings 40 families to school each month.',
              'Guide two student teachers through their first semester in the classroom.',
            ]),
            entry('work', 'Reading Tutor', 'Desert Learning Center', 'Tucson, AZ', '2019 – 2021', [
              'Led small reading groups for children aged six to nine.',
              'Selected books with families for weekly reading practice at home.',
            ]),
          ),
          section(
            'school',
            entry('school', 'MEd in Literacy', 'Sonoran University', 'Tucson, AZ', '2023'),
            entry('school', 'BA in Elementary Education', 'Valley College', 'Mesa, AZ', '2019'),
          ),
          text('language', 'English and Spanish, fluent in both'),
          section(
            'certificate',
            entry('certificate', 'Elementary Education', 'State of Arizona', '', '2019'),
          ),
          text('skills', 'Reading assessment, lesson planning, bilingual instruction, family conferences'),
          {
            ...text('custom', 'I run a Saturday book club for young readers at the neighborhood library.'),
            label: 'Community',
          },
        ]
      }
      if (cover) {
        data.profile.role = 'Communication Design Graduate'
        data.letter = {
          date: 'June 14, 2026',
          recipient: 'Hiring team\nNorth Bay Transit',
          subject: 'Application for Junior Designer',
          greeting: 'Dear hiring team,',
          body: 'Last spring I watched sixteen commuters try to find their next bus on a crowded route map. Several people missed the same transfer. The route lines looked different in the studio, but nearly identical in sunlight.\n\nFor my graduation project, I redrew the lines using higher contrast and added a second way to recognize each route. I brought the maps back to the station and asked riders to try them at the stop where they would actually be used.\n\nAt North Bay Transit I would love to work with riders and station staff to make the new bus network easier to navigate. I would be happy to walk you through the test prints and what changed between versions.\n\nThank you for considering my application.',
          closing: 'Sincerely,\nOlivia Bennett',
        }
      }
      const resume = document.querySelector('#resume')
      resume.classList.toggle('letter', cover)
      resume.innerHTML = render(data, cover)
      prepareTemplate(data)
      applyStyle(data.design)
      paginate()
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('#resume img')].map((i) => i.decode()))
      paginate()
    }, subject)
    const count = await page.locator('.sheet').count()
    if (count !== 1) throw new Error(`Expected a one-page preview for ${id}, found ${count} pages.`)
    const rect = await page.locator('.sheet').first().boundingBox()
    const capture = await page.screenshot({ clip: rect })
    const payload = await page.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const c = document.createElement('canvas')
      c.width = 794
      c.height = 1123
      c.getContext('2d').drawImage(image, 0, 0, c.width, c.height)
      return c.toDataURL('image/webp', 0.92).split(',')[1]
    }, capture.toString('base64'))
    console.log(id, rect.width, rect.height, count)
    images.set(id, Buffer.from(payload, 'base64'))
  }
  const folder = comparing ? 'public/previews/compare' : 'public/previews'
  await mkdir(folder, { recursive: true })
  for (const [id, img] of images) await writeFile(folder + '/' + id + '.webp', img)
} finally {
  await browser.close()
}
