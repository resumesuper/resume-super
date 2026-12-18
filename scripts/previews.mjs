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
  await page.goto('http://127.0.0.1:5173/?example=1')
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
      if (id === 'graduate') {
        data.photo = ''
        data.profile.role = 'Interaction Design Graduate'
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
      if (id === 'editorial') data.photo = ''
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
