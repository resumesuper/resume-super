// With Vite on its development origin, measure neutral prompts in the real
// renderer. Keep the guides static and independent of the applicant's data.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'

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
      async ({ lang, ids }) => {
        const { templates } = await import('/src/catalog.ts')
        const { createResume } = await import('/src/model.ts')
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
          const svg = [
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 794 1123" width="794" height="1123"><rect width="794" height="1123" fill="#fff"/>',
          ]
          for (const el of resume.querySelectorAll(
            '.masthead,.creative-art,.rule,.column-accent,.field,.dot,.contact svg',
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
              const family = /Lora|Source Serif/.test(style.fontFamily) ? 'Georgia,serif' : 'Arial,sans-serif'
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
            } else {
              svg.push(
                `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${style.backgroundColor}" opacity="${style.opacity}"/>`,
              )
            }
          }
          return [...svg, '</svg>', ''].join('\n')
        }
        for (const design of templates.filter((t) => t.family && (!ids.length || ids.includes(t.id)))) {
          const blank = createResume(false)
          blank.design.template = design.id
          blank.design.color = design.accent
          blank.sections = specialtySections(design.family)
          const data = outline(blank)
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
            resume.innerHTML = render(data, cover)
            prepareTemplate(data)
            layout.applyStyle(data.design)
            layout.paginate()
            await document.fonts.ready
            layout.paginate()
            if (layout.pages !== 1) throw Error('Check guide length for ' + design.id)
            const file = (cover ? 'letter-' : '') + design.id + '.svg'
            const markup = guide()
            if (!markup.includes('<text ') || /Olivia|bennett|example\.com|NaN/.test(markup))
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
      { lang, ids: process.argv.slice(2) },
    )
    for (const [file, svg] of Object.entries(guides)) await writeFile(new URL(file, dir), svg)
    console.log(lang, Object.keys(guides).length, 'guides checked')
    await page.close()
  }
} finally {
  await browser.close()
}
