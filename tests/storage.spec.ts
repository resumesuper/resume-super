import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { build } from 'vite'
import { legacyCases, broken } from './fixtures/m1'
import baseline from './fixtures/m1-baseline.json' with { type: 'json' }
import type { Draft } from '../src/storage'

declare global {
  interface Window {
    vault: typeof import('../src/storage')
  }
}

// Exercise the real browser database in a blank, intercepted same-origin page.
// The test harness is never shipped and does not need the editor to be running.
let script: string
const key = 'resumesuper:draft:v1'
test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry: 'src/storage.ts', name: 'vault', formats: ['iife'] } },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw new Error('Storage test bundle missing')
  script = bundle.output[0].code
})
async function harness(page: Page) {
  await page.route('**/storage-test', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Storage test</title>' }),
  )
  await page.goto('/storage-test')
  await page.addScriptTag({ content: script })
}
test.beforeEach(async ({ page }) => {
  await harness(page)
})

for (const keyName of Object.keys(legacyCases) as (keyof typeof legacyCases)[]) {
  test('migrates M1 ' + keyName + ' once, preserving printable and hidden data', async ({ page }) => {
    const original = legacyCases[keyName]
    const result = await page.evaluate(
      async ({ key, original }) => {
        localStorage.setItem(key, JSON.stringify(original))
        const boot = await Promise.all([window.vault.initialize(), window.vault.initialize()])
        return { boot, legacy: window.vault.legacyBackup() }
      },
      { key, original },
    )
    expect(result.legacy).toBeNull()
    const [first, second] = result.boot
    expect(first.drafts).toHaveLength(1)
    expect(first.warning).toBeFalsy()
    expect(second).toEqual(first)
    const draft = first.drafts[0]
    expect(first.activeId).toBe(draft.id)
    expect(draft.revision).toBe(1)
    expect(draft.sample).toBe(keyName === 'sample')
    expect(!!draft.needsReview).toBe(keyName === 'edited' || keyName === 'long')
    expect(draft.data).toMatchObject(original)
    expect(draft.data.design).toMatchObject({ template: 'classic', paper: 'a4' })
    const ids = draft.data.sections.flatMap((s) => s.entries.map((e) => e.id))
    expect(ids.every(Boolean)).toBeTruthy()
    expect(new Set(ids).size).toBe(ids.length)
    const readingOrder = [
      ...Object.values(draft.data.profile),
      ...draft.data.sections
        .filter((s) => !s.hidden)
        .flatMap((s) => [
          s.label,
          ...s.entries.flatMap((e) => [e.title, e.dates, e.subtitle, e.location, ...e.lines]),
        ]),
    ].filter(Boolean)
    expect(readingOrder).toEqual(baseline[keyName].text)
    for (let i = 0; i < 2; i++) {
      await page.reload()
      await page.addScriptTag({ content: script })
      expect(await page.evaluate(() => window.vault.initialize())).toEqual(first)
    }
  })
}

test('a single leftover example contact still flags an edited legacy draft for review', async ({ page }) => {
  for (const field of ['email', 'website'] as const) {
    const original = structuredClone(legacyCases.blank)
    original.profile.fullName = 'Avery Example'
    original.profile[field] = legacyCases.sample.profile[field]
    const [draft] = await page.evaluate((raw) => window.vault.decodeBackup(raw), JSON.stringify(original))
    expect(draft.data.profile).toEqual(original.profile)
    expect(draft.sample).toBe(false)
    expect(draft.needsReview).toBe(true)
  }
})

test('invalid M1 data stays intact and available for emergency recovery', async ({ page }) => {
  for (const raw of broken) {
    const result = await page.evaluate(
      async ({ key, raw }) => {
        localStorage.setItem(key, raw)
        return { ...(await window.vault.initialize()), original: window.vault.legacyBackup() }
      },
      { key, raw },
    )
    expect(result.original).toBe(raw)
    expect(result.drafts).toHaveLength(0)
    expect(result.warning).toContain('recovery')
  }
})

test('blocked IndexedDB keeps prior work editable and available for backup', async ({ page }) => {
  const result = await page.evaluate(
    async ({ key, original }) => {
      localStorage.setItem(key, original)
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw new DOMException('Disabled', 'SecurityError')
        },
      })
      const { drafts, warning } = await window.vault.initialize()
      return {
        warning,
        legacy: window.vault.legacyBackup(),
        recovered: window.vault.decodeBackup(window.vault.encodeBackup(drafts))[0],
      }
    },
    { key, original: JSON.stringify(legacyCases.edited) },
  )
  expect(result.warning).toContain('unavailable')
  expect(result.legacy).toBe(JSON.stringify(legacyCases.edited))
  expect(result.recovered.revision).toBe(0)
  expect(result.recovered.data).toMatchObject(legacyCases.edited)
})

test('failure during migration can retry without duplicates or data loss', async ({ page }) => {
  const result = await page.evaluate(
    async ({ key, original }) => {
      localStorage.setItem(key, original)
      const get = IDBObjectStore.prototype.get
      let failed = false
      IDBObjectStore.prototype.get = function (k) {
        if (!failed && this.name === 'drafts') {
          failed = true
          throw new DOMException('Read interrupted', 'AbortError')
        }
        return get.call(this, k)
      }
      const interrupted = await window.vault.initialize()
      IDBObjectStore.prototype.get = get
      const raw = window.vault.legacyBackup()
      return { interrupted, raw, after: await window.vault.initialize(), legacy: window.vault.legacyBackup() }
    },
    { key, original: JSON.stringify(legacyCases.edited) },
  )
  expect(result.interrupted.warning).toBeTruthy()
  expect(result.raw).toBe(JSON.stringify(legacyCases.edited))
  expect(result.after.drafts).toHaveLength(1)
  expect(result.after.drafts).toEqual(result.interrupted.drafts)
  expect(result.after.warning).toBeFalsy()
  expect(result.legacy).toBeNull()
})

test('two tabs saving the same revision produce one writer and a recoverable conflict', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await harness(other)
  const base = await page.evaluate(
    async (data) => window.vault.saveDraft(window.vault.decodeBackup(data)[0]),
    JSON.stringify(legacyCases.blank),
  )
  function write(tab: Page, draft: Draft, name: string) {
    return tab.evaluate(
      async ({ draft, name }) => {
        draft.data.name = name
        const pending = window.vault.saveDraft(draft)
        draft.data.name = 'Changed after request'
        try {
          return { saved: await pending }
        } catch (e) {
          if (!(e instanceof window.vault.ConflictError)) throw e
          return { conflict: e.current }
        }
      },
      { draft, name },
    )
  }
  const attempts = await Promise.all([write(page, base, 'One'), write(other, base, 'Two')])
  const winner = attempts.find((x) => x.saved)?.saved
  expect(winner?.revision).toBe(2)
  expect(['One', 'Two']).toContain(winner?.data.name)
  expect(attempts.find((x) => x.conflict)?.conflict).toEqual(winner)
  expect(await page.evaluate(() => window.vault.listDrafts())).toEqual([winner])
})

test('restore into another origin preserves user data and assigns new identities', async ({
  page,
  browser,
}) => {
  const { docs, file } = await page.evaluate(
    async (data) => {
      const [first, second] = data.map((json) => window.vault.decodeBackup(json)[0])
      first.data.design.template = 'future-template'
      first.data.design.paper = 'letter'
      first.data.sections[1].entries[0].hidden = true
      second.trashed = true
      const docs = await window.vault.importDrafts([first, second])
      return { docs, file: window.vault.encodeBackup(docs) }
    },
    [JSON.stringify(legacyCases.edited), JSON.stringify(legacyCases.long)],
  )
  const clean = await browser.newPage({ baseURL: 'http://localhost:4382' })
  try {
    await harness(clean)
    const copies = await clean.evaluate(async (file) => {
      const pending = window.vault.decodeBackup(file)
      await window.vault.importDrafts(pending)
      await window.vault.importDrafts(pending)
      return window.vault.listDrafts()
    }, file)
    expect(new Set([...docs, ...copies].map((x) => x.id)).size).toBe(6)
    for (const doc of docs) {
      const pair = copies.filter((c) => c.data.name === doc.data.name)
      expect(pair).toHaveLength(2)
      for (const copy of pair)
        expect(copy).toMatchObject({ data: doc.data, trashed: doc.trashed, sample: doc.sample, revision: 1 })
    }
  } finally {
    await clean.close()
  }
})

test('copying the same master concurrently reserves distinct names and rejects stale sources', async ({
  page,
}) => {
  const result = await page.evaluate(async (raw) => {
    const db = window.vault
    const initial = db.decodeBackup(raw)[0]
    initial.data.name = 'Sam Rivera'
    initial.data.design.paper = 'letter'
    initial.data.sections[1].entries[0].hidden = true
    const original = await db.saveDraft(initial)
    const copies = await Promise.all([db.copyDraft(original), db.copyDraft(original)])
    const changed = structuredClone(original)
    changed.data.profile.role = 'Events assistant'
    const latest = await db.saveDraft(changed)
    const stale = await db.copyDraft(original).catch((error) => error instanceof db.ConflictError)
    return { stale, original, copies, latest, library: await db.listDrafts() }
  }, JSON.stringify(legacyCases.edited))
  expect(result.stale).toBe(true)
  expect(result.library).toHaveLength(3)
  expect(result.library).toContainEqual(result.latest)
  expect(result.copies.map((copy) => copy.data.name).sort()).toEqual([
    'Sam Rivera – Copy',
    'Sam Rivera – Copy 2',
  ])
  for (const copy of result.copies) {
    expect(copy.needsReview).toBe(true)
    expect({ ...copy.data, name: result.original.data.name }).toEqual(result.original.data)
  }
})

test('malformed, oversized, and unsafe files cannot be restored', async ({ page }) => {
  const failed = await page.evaluate(async (text) => {
    const { decodeBackup, encodeBackup, MAX_BACKUP_BYTES } = window.vault
    const [base] = decodeBackup(text)
    const files = [
      '{',
      'null',
      '{}',
      ' '.repeat(MAX_BACKUP_BYTES + 1),
      JSON.stringify({ ...JSON.parse(encodeBackup([base])), version: 3 }),
      ...[
        { photo: 'https://example.org/photo.jpg' },
        { photo: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
        { photo: 'data:image/png;base64,AAAA' },
        { design: { ...base.data.design, template: '<script>bad</script>' } },
        { design: { ...base.data.design, color: 'url(https://example.com)' } },
        { html: '<script>bad</script>' },
        { sections: [base.data.sections[0], base.data.sections[0]] },
        {
          sections: [
            base.data.sections[0],
            { ...base.data.sections[1], id: base.data.sections[0].id + '-0-0' },
          ],
        },
        { sections: [{ ...base.data.sections[0], id: '" onclick="bad' }] },
        { sections: [{ ...base.data.sections[0], kind: 'constructor' }] },
        { sections: [{ ...base.data.sections[0], entries: [] }] },
        { sections: new Array(201).fill(base.data.sections[0]) },
      ].map((invalid) =>
        JSON.stringify({
          format: 'resumesuper',
          version: 2,
          documents: [base, { ...base, data: { ...base.data, ...invalid } }],
        }),
      ),
    ]
    return files.map((file) => {
      try {
        decodeBackup(file)
        return false
      } catch {
        return true
      }
    })
  }, JSON.stringify(legacyCases.sample))
  expect(failed).not.toContain(false)
})

test('simulated quota failure rolls back a batch and leaves current revision unchanged', async ({ page }) => {
  const result = await page.evaluate(async (text) => {
    const initial = await window.vault.saveDraft(window.vault.decodeBackup(text)[0])
    const add = IDBObjectStore.prototype.add
    let count = 0,
      failed = false
    IDBObjectStore.prototype.add = function (value, key) {
      if (++count === 2) throw new DOMException('No capacity', 'QuotaExceededError')
      return add.call(this, value, key)
    }
    try {
      await window.vault.importDrafts([initial, initial])
    } catch (error) {
      failed = error instanceof DOMException && error.name === 'QuotaExceededError'
    } finally {
      IDBObjectStore.prototype.add = add
    }
    return { failed, initial, docs: await window.vault.listDrafts() }
  }, JSON.stringify(legacyCases.edited))
  expect(result.failed).toBeTruthy()
  expect(result.docs).toEqual([result.initial])
})

test('a save interrupted after put offers the latest text as an emergency backup, then retries', async ({
  page,
}) => {
  await page.goto('/editor/?start=blank')
  await page.locator('[data-action=start-first]').click()
  await page.locator('.fullName').fill('Sam Rivera')
  await expect(page.locator('#status')).toHaveText('Saved locally')
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const req = put.call(this, value, key)
      if (this.name === 'drafts') {
        IDBObjectStore.prototype.put = put
        req.addEventListener('success', () => this.transaction.abort())
      }
      return req
    }
  })
  await page.locator('.role').fill('Events assistant')
  await expect(page.locator('#status')).toHaveText('Not saved')
  await page.addScriptTag({ content: script })
  const previous = await page.evaluate(async () => (await window.vault.listDrafts())[0])
  expect(previous.data.profile.role).toBe('')
  await page.locator('#notice button').click()
  await page.locator('dialog [data-action=backup]').click()
  const download = page.waitForEvent('download')
  await page.locator('[data-action=save-json]').click()
  const json = await readFile(await (await download).path(), 'utf8')
  const [recovered] = await page.evaluate((raw) => window.vault.decodeBackup(raw), json)
  expect(recovered.data.profile).toMatchObject({ fullName: 'Sam Rivera', role: 'Events assistant' })
  await page.locator('#notice button').click()
  await page.locator('[data-action=retry]').click()
  await expect(page.locator('#status')).toHaveText('Saved locally')
  const [saved] = await page.evaluate(() => window.vault.listDrafts())
  expect(saved.revision).toBe(previous.revision + 1)
  expect(saved.data).toEqual(recovered.data)
})

test('clear rejects a changed library and an aborted clear preserves the original recovery file', async ({
  page,
}) => {
  const result = await page.evaluate(
    async ({ key, raw }) => {
      const db = window.vault
      const original = await db.saveDraft(db.decodeBackup(raw)[0])
      const { snapshot } = await db.readLibrary()
      original.data.profile.role = 'Changed in another tab'
      const latest = await db.saveDraft(original)
      const stale = await db.clearAll(snapshot, null).catch(() => true)
      const refreshed = await db.readLibrary()
      localStorage.setItem(key, raw)
      const legacyChanged = await db.clearAll(refreshed.snapshot, null).catch(() => true)
      const clear = IDBObjectStore.prototype.clear
      IDBObjectStore.prototype.clear = function () {
        if (this.name === 'meta') throw new DOMException('Interrupted', 'AbortError')
        return clear.call(this)
      }
      const aborted = await db.clearAll(refreshed.snapshot, raw).catch((e) => e.name === 'AbortError')
      IDBObjectStore.prototype.clear = clear
      return { stale, legacyChanged, aborted, latest, drafts: await db.listDrafts(), raw: db.legacyBackup() }
    },
    { key, raw: JSON.stringify(legacyCases.edited) },
  )
  expect(result.stale && result.legacyChanged && result.aborted).toBe(true)
  expect(result.drafts).toEqual([result.latest])
  expect(result.raw).toBe(JSON.stringify(legacyCases.edited))
})

test('trash, recovery, stale delete, permanent delete and clear preserve unrelated data', async ({
  page,
}) => {
  const result = await page.evaluate(
    async ({ key, raw }) => {
      const db = window.vault
      const original = await db.saveDraft(db.decodeBackup(raw)[0])
      await db.setActive(original.id)
      const trash = await db.saveDraft({ ...original, trashed: true })
      const hidden = await db.initialize()
      const restored = await db.saveDraft({ ...trash, trashed: false })
      const active = await db.initialize()
      let stale = false,
        deleted = false
      try {
        await db.deleteDraft(trash)
      } catch (e) {
        stale = e instanceof db.ConflictError
      }
      await db.deleteDraft(restored)
      try {
        await db.saveDraft(restored)
      } catch (e) {
        deleted = e instanceof db.ConflictError
      }
      await db.importDrafts([original])
      localStorage.setItem(key, raw)
      localStorage.setItem('unrelated', 'untouched')
      await db.clearAll((await db.readLibrary()).snapshot, raw)
      return {
        hidden,
        active,
        stale,
        deleted,
        final: await db.initialize(),
        other: localStorage.getItem('unrelated'),
      }
    },
    { key, raw: JSON.stringify(legacyCases.edited) },
  )
  expect(result.hidden.activeId).toBeFalsy()
  expect(result.active.activeId).toBe(result.active.drafts[0].id)
  expect(result.stale && result.deleted).toBeTruthy()
  expect(result.final.drafts).toHaveLength(0)
  expect(result.other).toBe('untouched')
})
