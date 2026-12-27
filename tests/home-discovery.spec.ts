import { expect, test } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('the header supports keyboard dismissal, outside clicks and links to the feature tour', async ({
  page,
}) => {
  await page.goto('/')
  const resources = page.getByRole('button', { name: 'Resources' })
  const links = page.locator('#resource-links')
  await expect(page.locator('nav > a')).toHaveText(['Templates', 'ResumeSuper AI'])
  await resources.press('Space')
  await expect(links).toBeVisible()
  await links.getByRole('link', { name: 'How it works' }).press('Escape')
  await expect(links).toBeHidden()
  await expect(resources).toBeFocused()
  await resources.press('Enter')
  await page.locator('h1').click()
  await expect(resources).toHaveAttribute('aria-expanded', 'false')
  await resources.press('Enter')
  await links.getByRole('link', { name: 'Editor tools' }).press('Enter')
  await expect(links).toBeHidden()
  await expect(page.locator('#tools-title')).toBeInViewport()
  await expect(page.locator('.tour-index .tool-art')).toHaveCount(8)
  await expect(page.locator('.examples')).toBeHidden()
  await resources.press('Enter')
  await links.locator('a[href="#project"]').press('Enter')
  await expect(page.locator('#project')).toBeInViewport()
  await expect(page.locator('#project')).toContainText('MIT license')
  await expect(page.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/resumesuper/resume-super',
  )
  const broken = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links.map((a) => a.getAttribute('href')!).filter((hash) => !document.getElementById(hash.slice(1))),
    )
  expect(broken).toEqual([])
  const credits = page.locator('footer a[href$=".txt"]')
  const response = await page.request.get((await credits.getAttribute('href'))!)
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('@fontsource')
})

test('the PDF comparison uses the same experience, explains the real check and keeps the view in Indonesian', async ({
  page,
}) => {
  await page.goto('/#benefits')
  const why = page.locator('#benefits')
  const sample = (kind: string) => why.locator('.' + kind + ' .benefit-paper')
  const words = await sample('formatted').textContent()
  await expect(sample('by-hand')).toBeVisible()
  expect(await sample('by-hand').textContent()).toEqual(words)
  await why.getByRole('button', { name: 'PDF text order' }).press('Space')
  await expect(sample('by-hand')).toBeHidden()
  await expect(sample('pdf-text')).toBeVisible()
  expect(await sample('pdf-text').textContent()).toEqual(words)
  await expect(why.getByRole('status')).toContainText('Test PDF text order')
  await expect(why).toContainText('applicant tracking system')
  await expect(why.getByRole('link')).toHaveAttribute('href', '/editor/?import=1')
  await page.locator('#language').selectOption('id')
  await expect(why.getByRole('button', { name: 'Urutan teks PDF', pressed: true })).toBeVisible()
  await expect(why.getByRole('status')).toContainText('Uji urutan teks PDF')
  await why.getByRole('button', { name: 'Sebelum & sesudah' }).press('Enter')
  await expect(sample('by-hand')).toBeVisible()
  await expect(sample('pdf-text')).toBeHidden()
})

test('an enlarged industry example carries its role through comparison only for that layout', async ({
  page,
}) => {
  await page.goto('/#industries')
  const section = page.locator('#industries')
  const dialog = page.locator('#preview')
  const start = dialog.getByRole('link')
  const industry = '/dashboard/?studio=1&role=financial-analyst&template=ledger'
  await section.getByRole('radio', { name: 'Finance' }).press('Space')
  await section.locator('.industry-page').press('Enter')
  await expect(start).toHaveAttribute('href', industry)
  await dialog.locator('[data-next]').press('Enter')
  await expect(start).toHaveAttribute('href', /^\/editor\/\?template=/)
  await dialog.locator('[data-previous]').press('Enter')
  await expect(start).toHaveAttribute('href', industry)
  await dialog.locator('.compare-trigger').press('Enter')
  const pair = page.locator('#template-pair')
  await expect(pair.getByRole('link', { name: 'Use Ledger' })).toHaveAttribute('href', industry)
  await expect(pair.getByRole('link').last()).toHaveAttribute('href', /^\/editor\/\?template=/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('#gallery').getByRole('button', { name: 'Preview Ledger', exact: true }).press('Enter')
  await expect(start).toHaveAttribute('href', '/editor/?template=ledger')
  await page.keyboard.press('Escape')
  await section.locator('.industry-page').press('Enter')
  await start.press('Enter')
  await expect(page.locator('.studio-caption')).toContainText('Financial analyst · Ledger')
})

test('industry choices stay separate from gallery filters, keep their layout across languages and start clean', async ({
  page,
}) => {
  await page.goto('/#templates')
  await page.locator('[data-filter=first]').click()
  await page.locator('.by-industry').click()
  const section = page.locator('#industries')
  await expect(section.locator('h2')).toBeInViewport()
  const before = await page.context().storageState({ indexedDB: true })
  const choices = section.getByRole('radio')
  await expect(choices).toHaveCount(9)
  const preview = section.locator('.industry-page')
  const link = section.getByRole('link')
  for (const choice of await choices.all()) {
    await choice.press('Space')
    await expect(choice).toBeChecked()
    const template = await choice.inputValue()
    await expect(preview.locator('img')).toHaveAttribute('src', '/previews/' + template + '.webp')
    await expect(link).toHaveAttribute(
      'href',
      new RegExp('/dashboard/\\?studio=1&role=[a-z-]+&template=' + template + '$'),
    )
  }
  await choices.first().press('Space')
  await page.keyboard.press('ArrowDown')
  await expect(section.getByRole('radio', { name: 'New graduates' })).toBeChecked()
  await section.getByRole('radio', { name: 'Finance' }).press('Space')
  await expect(section.locator('h3')).toHaveText('Financial analyst')
  await preview.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('Ledger')
  await dialog.locator('.zoom').press('Enter')
  await expect(dialog.locator('.zoom')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(preview).toBeFocused()
  await expect(page.locator('#gallery li:visible')).toHaveCount(7)
  expect(await page.context().storageState({ indexedDB: true })).toEqual(before)
  await page.locator('#language').selectOption('id')
  await expect(section.getByRole('radio', { name: 'Keuangan' })).toBeChecked()
  await expect(section.locator('h3')).toHaveText('Analis keuangan')
  await page.locator('#language').selectOption('en')
  await link.press('Enter')
  await expect(page.locator('.studio-caption')).toContainText('Financial analyst · Ledger')
  await page.locator('.studio [data-finish]').click()
  await expect(page.locator('#resume')).toHaveAttribute('data-template', 'ledger')
  await expect(page.locator('.fullName')).toBeEmpty()
  await expect(page.locator('#resume')).not.toContainText('Grace')
})

test.describe('compact homepage navigation', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('mobile Resources keeps taps on target and the compact FAQ reveals its second half', async ({
    page,
  }) => {
    await page.goto('/')
    const menu = page.getByRole('button', { name: 'Menu' })
    const nav = page.getByRole('navigation')
    const resources = nav.getByRole('button', { name: 'Resources' })
    await menu.tap()
    await resources.tap()
    await expect(resources).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(resources).toBeFocused()
    await expect(resources).toHaveAttribute('aria-expanded', 'false')
    await resources.tap()
    await nav.getByRole('link', { name: 'Common questions' }).tap()
    await expect(nav).toBeHidden()
    await expect(page.locator('#faq-title')).toBeInViewport()
    const more = page.locator('.more-questions')
    const topics = page.locator('#faq details:visible')
    await expect(topics).toHaveCount(5)
    await more.tap()
    await expect(topics).toHaveCount(10)
    await topics.last().locator('summary').tap()
    await expect(topics.last().locator('p')).toBeVisible()
    await more.tap()
    await expect(topics).toHaveCount(5)
    await menu.tap()
    await resources.tap()
    await nav.getByRole('link', { name: 'What’s free' }).tap()
    await expect(nav).toBeHidden()
    await expect(page.locator('.receipt strong')).toBeInViewport()
    await expect(page.locator('.receipt strong')).toHaveText('$0')
    await expect(page.locator('.receipt li')).toHaveCount(4)
    await menu.tap()
    await nav.locator('#language').selectOption('id')
    await page.keyboard.press('Escape')
    await expect(page.locator('.receipt strong')).toHaveText('Rp0')
    await expect(more).toHaveAccessibleName('Lihat 5 pertanyaan lain')
    await expect(page.locator('#project')).toContainText('kode sumber')
    await expect(page.getByRole('link', { name: 'Lihat di GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/resumesuper/resume-super',
    )
    await menu.tap()
    await nav.getByRole('button', { name: 'Sumber daya' }).tap()
    await nav.getByRole('link', { name: 'Contoh CV' }).tap()
    await expect(page.locator('#industries-title')).toBeInViewport()
    await expect(nav).toBeHidden()
    await page.locator('.back-tools').tap()
    await expect(page.locator('.examples')).toBeHidden()
    await expect(page.locator('#tools-title')).toBeFocused()
  })
  test('industry controls wrap both ways and keep a selected example when the screen grows', async ({
    page,
  }) => {
    await page.goto('/#industries')
    const section = page.locator('#industries')
    const select = section.getByRole('combobox')
    await expect(select).toHaveValue('atlas')
    await section.getByRole('button', { name: 'Previous example' }).tap()
    await expect(select).toHaveValue('classic')
    await section.getByRole('button', { name: 'Next example' }).tap()
    await expect(select).toHaveValue('atlas')
    await select.selectOption('journal')
    await expect(section.locator('h3')).toHaveText('Bilingual teacher')
    await page.setViewportSize({ width: 820, height: 900 })
    await expect(section.getByRole('radio', { name: 'Education' })).toBeChecked()
    await expect(section.getByRole('link')).toHaveAttribute(
      'href',
      '/dashboard/?studio=1&role=bilingual&template=journal',
    )
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })
})
