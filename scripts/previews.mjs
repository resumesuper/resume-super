// Generate gallery images from the editable example in an isolated browser.
// Run against the local dev server, with no user storage or personal documents.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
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
  const requested = process.argv.slice(2)
  for (const id of designs) {
    if (requested.length && !requested.includes(id)) continue
    await page.evaluate(async (id) => {
      const { applyStyle, paginate } = await import('/src/layout.ts')
      const { createResume, section, entry } = await import('/src/model.ts')
      const { render } = await import('/src/ui.ts')
      const { prepareTemplate } = await import('/src/templates.ts')
      const data = createResume(true)
      data.design.template = id
      const { templates } = await import('/src/catalog.ts')
      data.design.color = templates.find((t) => t.id === id).accent ?? data.design.color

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
        profile('Leila Morgan', 'Copy Editor', 'Boston, MA')
        data.sections = [
          text(
            'summary',
            'I edit reported features, interviews and book reviews for print and online readers. My specialty is making complex science stories clear without losing the voice of the writer.',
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
          section(
            'project',
            entry('project', 'Field Notes', 'Independent newsletter', '', '2022 – Present', [
              'Publish a monthly interview with a local naturalist for 800 subscribers.',
            ]),
          ),
          text('skills', 'Copy editing, fact checking, proofreading, Chicago style, InDesign, WordPress'),
        ]
      }
      if (id === 'duo') {
        profile('Tomás Reyes', 'Product Designer', 'San Francisco, CA', 'reyes.example.com')
        data.sections[4] = text('language', 'Spanish, English')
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
      document.querySelector('#resume').innerHTML = render(data)
      prepareTemplate(data)
      applyStyle(data.design)
      paginate()
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('#resume img')].map((i) => i.decode()))
      paginate()
    }, id)
    const count = await page.locator('.sheet').count()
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
  await mkdir('public/previews', { recursive: true })
  for (const [id, img] of images) await writeFile('public/previews/' + id + '.webp', img)
} finally {
  await browser.close()
}
