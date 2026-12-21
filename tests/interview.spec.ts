import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { test, expect, type Page } from '@playwright/test'
import { mentionedSkills, original, suggestBullet } from '../src/interview-writing'

const guide = (page: Page) => page.locator('dialog .interview')
const input = (page: Page, name: string) => guide(page).locator(`[name="${name}"]`)
const next = (page: Page) => guide(page).locator('button[type=submit]').click()
const more = (page: Page) => guide(page).locator('summary[data-details]')

async function stored(page: Page) {
  return page.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open('resumesuper')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const all = db.transaction('drafts').objectStore('drafts').getAll()
          all.onsuccess = () => resolve(all.result)
          all.onerror = () => reject(all.error)
          db.close()
        }
      }),
  )
}

test('optional wording preserves estimates, negations and outcomes without inventing metrics', () => {
  const facts = {
    notes: 'I helped about 12 people',
    context: 'during a school fair',
    result: 'We did not track sign-ups.',
  }
  expect(suggestBullet(facts)).toBe('Helped about 12 people during a school fair. We did not track sign-ups.')
  expect(original(facts)).toBe('I helped about 12 people during a school fair. We did not track sign-ups.')
  expect(
    suggestBullet({
      notes: 'I only helped at my parents’ food stall.',
      context: 'I took WhatsApp orders.',
      result: '',
    }),
  ).toBe('Took orders via WhatsApp at my parents’ food stall.')
  expect(suggestBullet({ notes: 'I never checked payments.', context: '', result: '' })).toBe(
    'I never checked payments.',
  )
  expect(
    mentionedSkills(['No experience with Excel.', 'Saya belum mencoba SQL.', 'Used Google Sheets.']),
  ).toEqual(['Google Sheets'])
  expect(
    suggestBullet({
      notes: 'Saya menerima pesanan lewat WhatsApp.',
      context: 'saat akhir pekan',
      result: 'Saya tidak menghitung jumlahnya.',
    }),
  ).toBe('Menerima pesanan melalui WhatsApp saat akhir pekan. Saya tidak menghitung jumlahnya.')
})

test('family work builds a live resume, with only approved wording saved alongside a second entry', async ({
  page,
}) => {
  const urls: string[] = []
  page.on('request', (request) => urls.push(request.url()))
  await page.goto('/dashboard/?guide=1')
  const panel = guide(page)
  const preview = panel.locator('.interview-paper')
  const role = input(page, 'role')
  await expect(role).toBeFocused()
  await role.fill('Customer service intern')
  await expect(preview.locator('.paper-role')).toHaveText('Customer service intern')
  await role.press('Enter')
  await panel.locator('[data-path=family]').press('Enter')
  const notes = 'I took WhatsApp orders, checked payments and packed food for pickup.'
  await input(page, 'tasks').fill(notes)
  await expect(preview.locator('.paper-bullet')).toHaveText(notes)
  await expect(input(page, 'context')).toBeHidden()
  await more(page).press('Enter')
  await input(page, 'context').fill('on busy weekends')
  await input(page, 'result').fill('We had fewer missed orders.')
  await next(page)
  const bullet = input(page, 'bullet')
  await expect(bullet).toHaveValue(
    'I took WhatsApp orders, checked payments and packed food for pickup on busy weekends. We had fewer missed orders.',
  )
  const suggestion =
    'Took orders via WhatsApp, verified payments and packed food for pickup on busy weekends. We had fewer missed orders.'
  await expect(panel.locator('.interview-suggestion p')).toHaveText(suggestion)
  await panel.getByRole('button', { name: 'Use suggestion' }).click()
  await expect(bullet).toHaveValue(suggestion)
  await panel.getByRole('button', { name: 'Use my words' }).click()
  await expect(bullet).toHaveValue(
    'I took WhatsApp orders, checked payments and packed food for pickup on busy weekends. We had fewer missed orders.',
  )
  const final = 'Took weekend orders via WhatsApp & packed food for pickup.'
  await bullet.fill(final)
  await next(page)
  await input(page, 'title').fill('Stall assistant')
  await input(page, 'subtitle').fill('River & Pine')
  await panel.getByRole('button', { name: 'Back' }).click()
  await expect(bullet).toHaveValue(final)
  await next(page)
  await expect(input(page, 'subtitle')).toHaveValue('River & Pine')
  await next(page)
  await panel.getByRole('button', { name: 'Add another' }).click()
  await panel.locator('[data-path=volunteer]').click()
  await input(page, 'tasks').fill('I sorted books.')
  await next(page)
  await expect(input(page, 'bullet')).toHaveValue('I sorted books.')
  await next(page)
  await input(page, 'title').fill('Library volunteer')
  await next(page)
  await next(page)
  await input(page, 'title').fill('Hospitality diploma')
  await next(page)
  await expect(input(page, 'skills')).toHaveValue('')
  const skill = panel.getByRole('button', { name: 'WhatsApp' })
  await skill.click()
  await expect(input(page, 'skills')).toHaveValue('WhatsApp')
  await expect(skill).toBeDisabled()
  await input(page, 'skills').fill('Scheduling, customer support')
  await next(page)
  await input(page, 'fullName').fill('Priya West')
  await next(page)
  await panel.locator('.interview-line').filter({ hasText: 'Scheduling' }).click()
  await input(page, 'skills').fill('Scheduling')
  await next(page)
  await expect(panel.getByRole('button', { name: 'Create resume' })).toBeVisible()
  expect(await stored(page)).toEqual([])
  await next(page)
  const editor = page.locator('#resume')
  await expect(editor.locator('.fullName')).toHaveText('Priya West')
  await expect(editor.locator('[data-kind=work] .bullet .body')).toHaveText(final)
  await expect(editor.locator('[data-kind=volunteer] .bullet .body')).toHaveText('I sorted books.')
  await expect(editor.locator('[data-kind=skills] .body')).toHaveText('Scheduling')
  const drafts = await stored(page)
  expect(drafts).toHaveLength(1)
  expect(JSON.stringify(drafts)).not.toMatch(
    /missed orders|checked payments|I took WhatsApp|customer support/,
  )
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
  const task = getDocument({ data: new Uint8Array(await readFile(await file.path())) })
  try {
    const pdf = await task.promise
    const sheet = await pdf.getPage(1)
    const text = (await sheet.getTextContent()).items
      .map((item) => ('str' in item ? item.str : ''))
      .join('')
      .replace(/\s/g, '')
    expect(text).toContain('PriyaWest')
    expect(text).toContain(final.replace(/\s/g, ''))
    expect(text).not.toMatch(/missedorders|checkedpayments|ItookWhatsApp|customersupport|Yourname/i)
  } finally {
    await task.destroy()
  }
  expect(urls.join(' ')).not.toMatch(/Priya|WhatsApp|River|orders|\/sample\.jpg/)
})

test('optional details make one approved bullet and early review saves only after approval', async ({
  page,
}) => {
  await page.goto('/dashboard/?guide=1')
  const panel = guide(page)
  const back = panel.getByRole('button', { name: 'Back', exact: true })
  const bullet = input(page, 'bullet')
  const count = panel.locator('.interview-count')
  const review = panel.getByRole('button', { name: 'Review now' })
  const expected = 'I handled orders for the evening shift. Orders arrived on time.'
  await next(page)
  await panel.locator('[data-path=work]').click()
  await input(page, 'tasks').fill('I handled orders.')
  await more(page).click()
  await input(page, 'context').fill('for the evening shift')
  await input(page, 'result').fill('Orders arrived on time.')
  await more(page).click()
  await next(page)
  await expect(bullet).toHaveValue(expected)
  await expect(panel.locator('#interview-progress b')).toHaveText('Experience · Wording')
  await expect(panel.getByRole('button', { name: 'Confirm wording' })).toBeVisible()
  await expect(count).toHaveText('1 bullet')
  await expect(panel.locator('.paper-bullet')).toHaveText([expected])
  await back.click()
  await expect(input(page, 'tasks')).toHaveValue('I handled orders.')
  await expect(input(page, 'context')).toHaveValue('for the evening shift')
  await expect(input(page, 'result')).toHaveValue('Orders arrived on time.')
  await next(page)
  await bullet.fill(expected + '\nI also counted supplies.')
  await expect(count).toHaveText('2 bullets')
  await expect(panel.locator('.paper-bullet')).toHaveText([expected, 'I also counted supplies.'])
  await panel.getByRole('button', { name: 'Combine into one bullet' }).click()
  await expect(bullet).toHaveValue(expected + ' I also counted supplies.')
  await expect(count).toHaveText('1 bullet')
  await panel.getByRole('button', { name: 'Use my words' }).click()
  await expect(count).toHaveText('1 bullet')
  await next(page)
  await input(page, 'title').fill('Shop assistant')
  await next(page)
  await review.press('Enter')
  await expect(panel.locator('#interview-progress')).toContainText('Review')
  await back.click()
  await expect(review).toBeVisible()
  await review.click()
  await panel.locator('.interview-line').filter({ hasText: 'Contact' }).click()
  await input(page, 'fullName').fill('Mira West')
  await next(page)
  await expect(panel.getByRole('button', { name: 'Create resume' })).toBeVisible()
  expect(await stored(page)).toEqual([])
  await next(page)
  await expect(page.locator('#resume [data-kind=work] .bullet .body')).toHaveText([expected])
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
  const task = getDocument({ data: new Uint8Array(await readFile(await download.path())) })
  try {
    const sheet = await (await task.promise).getPage(1)
    const text = (await sheet.getTextContent()).items
      .map((item) => ('str' in item ? item.str : ''))
      .join('')
      .replace(/\s/g, '')
    expect(text).toContain(expected.replace(/\s/g, ''))
    expect(text).not.toContain('supplies')
  } finally {
    await task.destroy()
  }
})

test('project notes stay plain text and Escape protects unsaved answers until discarded', async ({
  page,
}) => {
  await page.goto('/dashboard/?guide=1')
  await next(page)
  await guide(page).locator('[data-path=project]').click()
  const notes = 'I created <img src="https://example.invalid/test"> & tested it.'
  await input(page, 'tasks').fill(notes)
  await next(page)
  await expect(guide(page).locator('.interview-suggestion p')).toContainText('<img')
  await expect(guide(page).locator('img')).toHaveCount(0)
  const bullet = input(page, 'bullet')
  await bullet.focus()
  const confirm = page.getByRole('alertdialog')
  await page.keyboard.press('Escape')
  await expect(confirm.getByRole('button', { name: 'Keep writing' })).toBeFocused()
  expect(await stored(page)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(bullet).toBeFocused()
  await expect(bullet).toHaveValue(notes)
  await page.keyboard.press('Escape')
  await confirm.getByRole('button', { name: 'Discard answers' }).press('Enter')
  await expect(guide(page)).toHaveCount(0)
  expect(await stored(page)).toEqual([])
})

test('first-step Back checks for edits and leaves a clean interview without interruption', async ({
  page,
}) => {
  await page.goto('/dashboard/?guide=1')
  const role = input(page, 'role')
  const back = guide(page).getByRole('button', { name: 'Back', exact: true })
  const leaving = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  await expect(role).toBeVisible()
  expect(await leaving()).toBe(false)
  await role.fill('Event assistant')
  expect(await leaving()).toBe(true)
  await back.press('Enter')
  await page.getByRole('button', { name: 'Keep writing' }).press('Enter')
  await expect(back).toBeFocused()
  await expect(role).toHaveValue('Event assistant')
  await role.fill('')
  await back.press('Enter')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(page.locator('#start-design')).toBeVisible()
  expect(await leaving()).toBe(false)
  expect(await stored(page)).toEqual([])
})

test('correcting an answer discards obsolete suggestions and flags hand edits for review', async ({
  page,
}) => {
  await page.goto('/dashboard/?guide=1')
  await next(page)
  const panel = guide(page)
  await panel.locator('[data-path=work]').click()
  await input(page, 'tasks').fill('I organized a workshop.')
  await more(page).click()
  await input(page, 'result').fill('24 people attended.')
  await next(page)
  await panel.getByRole('button', { name: 'Use suggestion' }).click()
  const bullet = input(page, 'bullet')
  await expect(bullet).toHaveValue('Organized a workshop. 24 people attended.')
  const back = panel.getByRole('button', { name: 'Back' })
  await back.click()
  await input(page, 'result').fill('14 people attended.')
  await next(page)
  await expect(bullet).toHaveValue('I organized a workshop. 14 people attended.')
  await expect(panel.locator('.interview-suggestion p')).not.toContainText('24')
  await bullet.fill('Ran a workshop for 14.')
  await back.click()
  await input(page, 'result').fill('Around 14 people attended.')
  await next(page)
  await expect(bullet).toHaveValue('Ran a workshop for 14.')
  await expect(panel.locator('#interview-hint')).toContainText('You changed an answer')
  await panel.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Discard answers' }).click()
  await expect(panel).toHaveCount(0)
  expect(await stored(page)).toEqual([])
})

test.describe('A first resume on a phone', () => {
  test.use({ viewport: { width: 320, height: 590 }, hasTouch: true, reducedMotion: 'reduce' })
  test('Indonesian writing keeps optional details editable on a narrow screen', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/dashboard/?guide=1')
    const panel = guide(page)
    await next(page)
    await panel.locator('[data-path=family]').tap()
    await input(page, 'tasks').fill('Saya menerima pesanan.')
    await more(page).tap()
    await input(page, 'context').fill('saat akhir pekan')
    await input(page, 'result').fill('Semua pesanan tercatat.')
    expect(
      await panel.locator('.interview-scroll').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1)
    await next(page)
    await expect(panel.locator('.interview-count')).toHaveText('1 poin')
    const expected = 'Saya menerima pesanan saat akhir pekan. Semua pesanan tercatat.'
    await expect(input(page, 'bullet')).toHaveValue(expected)
    await panel.getByRole('button', { name: 'Pratinjau' }).tap()
    await expect(panel.locator('.paper-bullet')).toHaveText([expected])
    await panel.getByRole('button', { name: 'Pertanyaan' }).tap()
    await next(page)
    await next(page)
    await panel.getByRole('button', { name: 'Periksa sekarang' }).tap()
    await expect(panel.getByRole('button', { name: 'Buat CV' })).toBeVisible()
    expect(await stored(page)).toEqual([])
  })

  test('Indonesian study path keeps the preview and questions reachable and avoids sample entries', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('resumesuper:language', 'id'))
    await page.goto('/dashboard/?guide=1')
    const panel = guide(page)
    await expect(panel.locator('h2')).toHaveText('Pandu saya')
    await next(page)
    await panel.locator('[data-path=study]').tap()
    await input(page, 'title').fill('Administrasi sekolah')
    await panel.getByRole('button', { name: 'Batal', exact: true }).tap()
    await page.getByRole('button', { name: 'Lanjutkan menulis' }).tap()
    await expect(input(page, 'title')).toHaveValue('Administrasi sekolah')
    await panel.getByRole('button', { name: 'Pratinjau' }).tap()
    await expect(panel.locator('.interview-paper .paper-title')).toHaveText('Administrasi sekolah')
    await expect(panel.locator('.interview-paper .paper-title')).toBeInViewport()
    await panel.getByRole('button', { name: 'Pertanyaan' }).tap()
    await next(page)
    await next(page)
    await input(page, 'fullName').fill('Sari Prasetya')
    await next(page)
    for (const element of [panel, panel.locator('.interview-scroll'), panel.locator('.interview-nav')]) {
      expect(await element.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    }
    await panel.getByRole('button', { name: 'Buat CV' }).tap()
    await expect(page.locator('#resume .fullName')).toHaveText('Sari Prasetya')
    await expect(page.locator('#resume [data-kind=school] .title')).toHaveText('Administrasi sekolah')
    await expect(page.locator('#resume')).not.toContainText('Olivia Bennett')
    await expect(page.locator('#touch-editor')).not.toBeVisible()
    await page.locator('#preview').tap()
    await expect(page.locator('body')).toHaveClass(/previewing/)
  })
})
