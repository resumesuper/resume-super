import { test, expect, type Page } from '@playwright/test'
import { publicJob } from '../src/job-providers'

const uuid = '12345678-1234-4000-a000-000000000001'
const lever = 'https://jobs.lever.co/demo/' + uuid
const sr = 'https://jobs.smartrecruiters.com/Demo/744000123456789'
const external = /^https?:\/\/(?!127\.0\.0\.1:4180)/
const cors = { 'Access-Control-Allow-Origin': '*' }

async function comparison(page: Page) {
  await page.goto('/editor/?example=1')
  await page.locator('.review-btn').click()
  await page.locator('.job-checks summary').press('Enter')
  await page.locator('dialog[open] [data-action=job-match]').click()
  return page.locator('#job-description')
}

test('posting links map to a fixed provider API without URL normalization or redirects', () => {
  for (const link of [
    'https://job-boards.eu.greenhouse.io/demo/jobs/76543/?src=tracking',
    'https://boards.greenhouse.io/embed/job_app?token=76543&for=demo&utm_source=ignore#ref',
  ])
    expect(publicJob(link)?.url).toBe('https://boards-api.greenhouse.io/v1/boards/demo/jobs/76543')
  expect(publicJob(lever + '/apply/?source=discard')?.url).toBe(
    'https://api.lever.co/v0/postings/demo/' + uuid + '?mode=json',
  )
  expect(publicJob(sr + '-ing%C3%A9nieur#tracking')?.url).toBe(
    'https://api.smartrecruiters.com/v1/companies/Demo/postings/744000123456789',
  )
  for (const link of [
    'https://boards.greenhouse.io/embed/job_app?for=demo&token=76543&token=2',
    'https://boards.greenhouse.io/embed/job_app?for=demo%2Fextra&token=76543',
    'https://boards.greenhouse.io/embed/job_app?for=demo&for=elsewhere&token=76543',
    'https://boards.greenhouse.io/embed/job_app?for=demo#token=76543',
    lever.replace('https:', 'http:'),
    lever.replace('/demo/', '/%2e%2e/demo/'),
    lever.replace('/demo/', '/demo%2fextra/'),
    lever.replace('jobs.', 'name@jobs.'),
    lever.replace('lever.co', 'lever.co.example.org'),
    lever.slice(0, -1),
    lever + '/apply/submit',
    sr.replace('jobs.', 'jobs.example.'),
    sr + '-clerk%2Fmore',
    sr + '/../98765',
    sr + '-clerk/extra',
  ])
    expect(publicJob(link)).toBeNull()
})

test('import uses only the approved public endpoint and renders inert text after explicit acceptance', async ({
  page,
}) => {
  const sent: string[] = []
  await page.route(external, async (route) => {
    sent.push(route.request().url())
    await route.fulfill({
      headers: cors,
      json: {
        title: 'Clerk',
        id: 76543,
        content:
          '&lt;p&gt;Handle orders.&lt;/p&gt;&lt;img src=&quot;https://example.org/pixel&quot;&gt;&lt;script&gt;invalid()&lt;/script&gt;',
      },
    })
  })
  const old = await comparison(page)
  await old.fill('Original text')
  await page.getByRole('button', { name: 'Import job link' }).click()
  const url = page.getByLabel('Public job link')
  const load = page.getByRole('button', { name: 'Load job' })
  for (const value of [
    'https://example.org/jobs/76543',
    'https://boards.greenhouse.io.example.com/board/jobs/76543',
    'https://boards.greenhouse.io/board%2fdata/jobs/76543',
    'https://boards.greenhouse.io/board/jobs/76543/extra',
  ]) {
    await url.fill(value)
    await load.click()
    await expect(page.locator('.job-import .ai-status')).toContainText('public Greenhouse')
  }
  expect(sent).toEqual([])
  await url.fill('https://boards.greenhouse.io/demo/jobs/76543?utm_medium=remove#tracking')
  await load.click()
  await expect(page.locator('.job-import textarea')).toHaveValue('Clerk\nHandle orders.')
  await expect(old).toHaveValue('Original text')
  await page.locator('.job-import textarea').fill('Reviewed posting.')
  await url.press('Enter')
  await page.getByRole('button', { name: 'Use this posting' }).click()
  await expect(old).toHaveValue('Reviewed posting.')
  expect(sent).toEqual(['https://boards-api.greenhouse.io/v1/boards/demo/jobs/76543'])
})

test('pasted Lever EU and SmartRecruiters links only load on approval and keep section boundaries', async ({
  page,
}) => {
  const sent: string[] = []
  const eu = lever.replace('jobs.', 'jobs.eu.')
  const cases = [
    {
      link: eu + '/apply?ref=tracking',
      api: 'https://api.eu.lever.co/v0/postings/demo/' + uuid + '?mode=json',
      json: {
        id: uuid,
        hostedUrl: eu,
        text: 'Clerk',
        descriptionPlain: 'Check orders.',
        description: '<p>Duplicate</p>',
        lists: [{ text: 'Requirements', content: '<li>Cash handling</li><li>Excel &amp; SQL</li>' }],
        additionalPlain: 'Submit a PDF.',
      },
      text: 'Clerk\nCheck orders.\nRequirements:\nCash handling\nExcel & SQL\nSubmit a PDF.',
    },
    {
      link: sr + '-staf-toko?source=tracking',
      api: 'https://api.smartrecruiters.com/v1/companies/Demo/postings/744000123456789',
      json: {
        id: '744000123456789',
        name: 'Staf Toko',
        active: true,
        visibility: 'PUBLIC',
        company: { identifier: 'Demo' },
        creator: { name: 'Omit this name' },
        jobAd: {
          sections: {
            jobDescription: { title: 'Tugas', text: '<p>Melayani pelanggan.</p>' },
            qualifications: { title: 'Kualifikasi:', text: '<ul><li>Wajib menguasai Excel.</li></ul>' },
            additionalInformation: { title: 'Cara melamar', text: 'Kirim CV dalam format PDF.' },
          },
        },
      },
      text: 'Staf Toko\nTugas:\nMelayani pelanggan.\nKualifikasi:\nWajib menguasai Excel.\nCara melamar:\nKirim CV dalam format PDF.',
    },
  ]
  await page.route(external, async (route) => {
    const request = route.request()
    const headers = await request.allHeaders()
    expect(request.method()).toBe('GET')
    expect(request.postData()).toBeNull()
    expect(headers.referer).toBeUndefined()
    expect(headers.authorization).toBeUndefined()
    expect(headers.cookie).toBeUndefined()
    sent.push(request.url())
    const match = cases.find((item) => item.api === request.url())
    await route.fulfill({ headers: cors, json: match?.json ?? {} })
  })
  const field = await comparison(page)
  const box = page.locator('.job-import')
  const expected: string[] = []
  for (const item of cases) {
    await field.fill(item.link)
    await expect(field).toBeFocused()
    await expect(box.locator('input')).toHaveValue(item.link)
    await expect(page.locator('[data-job-ai] button')).toHaveCount(0)
    expect(sent).toEqual(expected)
    await box.locator('[data-load]').press('Enter')
    const preview = box.locator('textarea')
    await expect(preview).toHaveValue(item.text)
    await expect(field).toHaveValue(item.link)
    await preview.fill('  ')
    await expect(box.locator('[data-use]')).toBeDisabled()
    await preview.fill(item.text)
    await box.locator('[data-use]').click()
    await expect(field).toHaveValue(item.text)
    expected.push(item.api)
    expect(sent).toEqual(expected)
  }
})

test('expired, mismatched, private or oversized postings preserve the current job and offer paste', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
  const old = await comparison(page)
  await old.fill('Persyaratan asli.')
  await page.getByRole('button', { name: 'Impor tautan lowongan' }).click()
  const box = page.locator('.job-import')
  const job = {
    id: '744000123456789',
    name: 'Staf',
    active: true,
    visibility: 'PUBLIC',
    company: { identifier: 'Demo' },
    jobAd: { sections: { jobDescription: { text: 'Tugas' } } },
  }
  const item = { text: 'Clerk', id: uuid, descriptionPlain: 'Handle orders.' }
  const cases = [
    { link: sr, json: { ...job, active: false } },
    { link: sr, json: { ...job, visibility: 'INTERNAL' } },
    { link: sr, json: { ...job, company: { identifier: 'Elsewhere' } } },
    { link: lever, json: { ...item, hostedUrl: lever.replace('/demo/', '/other/') } },
    { link: lever, json: { ...item, id: 'another job' } },
    { link: lever, json: { ...item, descriptionPlain: 'a'.repeat(512_000) } },
  ]
  let calls = 0
  await page.route(external, async (route) => {
    await route.fulfill({ headers: cors, json: cases[calls++].json })
  })
  for (const { link } of cases) {
    await box.locator('input').fill(link)
    await box.locator('[data-load]').click()
    await expect(box.getByRole('status')).toContainText('Tempel deskripsi')
    await expect(box.locator('[data-use]')).toBeHidden()
    await expect(old).toHaveValue('Persyaratan asli.')
  }
  expect(calls).toBe(cases.length)
})
