import { t } from './locale'
import { asNewDocument, LIMITS, migrateLegacy, validateDraft, type Draft } from './backup'

export { makeDraft, decodeBackup, encodeBackup, MAX_BACKUP_BYTES, type Draft } from './backup'

const legacyKey = 'resumesuper:draft:v1'
const databaseName = 'resumesuper'
export const profileKey = 'profile-id'
const activeKey = 'active'
const achievementRevision = 'achievement-revision'
export const VERSION_LIMIT = 10

// Use the existing metadata store. Compound keys isolate each draft's
// revisions and keep history out of both draft reads and portable files.
const versionRange = (id: string) =>
  IDBKeyRange.bound(['version', id, 0], ['version', id, Number.MAX_SAFE_INTEGER])

export class ConflictError extends Error {
  constructor(public current?: Draft) {
    super(
      current
        ? 'This document has newer changes in another tab.'
        : 'This document was removed in another tab.',
    )
    this.name = 'ConflictError'
  }
}

export function legacyBackup(): string | null {
  try {
    return localStorage.getItem(legacyKey)
  } catch {
    return null
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(databaseName, 1)
    let blocked = false
    open.onupgradeneeded = () => {
      open.result.createObjectStore('drafts', { keyPath: 'id' })
      open.result.createObjectStore('meta')
    }
    open.onerror = () => reject(open.error)
    open.onblocked = () => {
      blocked = true
      reject(new Error('Close other ResumeSuper tabs and try again.'))
    }
    open.onsuccess = () => {
      if (blocked) open.result.close()
      else resolve(open.result)
    }
  })
}

export function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

// Keep every revision check and write in one serializable transaction. Returning
// from put() alone does not mean that the browser committed a write.
export async function transaction<T>(
  mode: IDBTransactionMode,
  run: (docs: IDBObjectStore, meta: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await openDatabase()
  try {
    const tx = db.transaction(['drafts', 'meta'], mode)
    const committed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error ?? new Error('Could not save changes on this device.'))
    })
    try {
      const result = await run(tx.objectStore('drafts'), tx.objectStore('meta'))
      await committed
      return result
    } catch (error) {
      try {
        tx.abort()
      } catch {
        /* Already aborted or committed. */
      }
      await committed.catch(() => {})
      throw error
    }
  } finally {
    db.close()
  }
}

export async function current(docs: IDBObjectStore, id: string): Promise<Draft | undefined> {
  const value = await request(docs.get(id))
  return value === undefined ? undefined : validateDraft(value)
}

export function sameRevision(actual: Draft | undefined, expected: Draft) {
  if (actual ? actual.revision !== expected.revision : expected.revision !== 0)
    throw new ConflictError(actual)
}

async function commitRevision(docs: IDBObjectStore, meta: IDBObjectStore, next: Draft, saved?: Draft) {
  if (saved && !saved.trashed && !next.trashed) {
    const keys = await request(meta.getAllKeys(versionRange(next.id)))
    for (const key of keys.slice(0, Math.max(0, keys.length + 1 - VERSION_LIMIT)))
      await request(meta.delete(key))
    await request(meta.put(saved, ['version', saved.id, saved.revision]))
  }
  if (next.trashed && (await request(meta.get(profileKey))) === next.id)
    await request(meta.delete(profileKey))
  next.revision++
  next.updatedAt = Math.max(Date.now(), (saved?.updatedAt ?? 0) + 1)
  await request(docs.put(next))
  return next
}

export async function saveDraft(draft: Draft): Promise<Draft> {
  // Capture the caller's data before the first await. More keystrokes may
  // arrive while this revision is pending.
  const next = validateDraft(draft)
  return transaction('readwrite', async (docs, meta) => {
    const saved = await current(docs, next.id)
    sameRevision(saved, next)
    return commitRevision(docs, meta, next, saved)
  })
}

export function previousVersions({ id, revision }: Draft): Promise<Draft[]> {
  return transaction('readonly', async (docs, meta) => {
    const saved = await current(docs, id)
    if (!saved || saved.trashed || saved.revision !== revision) throw new ConflictError(saved)
    const versions = await request(meta.getAll(versionRange(id)))
    return versions
      .map(validateDraft)
      .filter((d) => d.id === id && !d.trashed)
      .reverse()
  })
}

export function restoreVersion({ id, revision }: Draft, selected: number): Promise<Draft> {
  return transaction('readwrite', async (docs, meta) => {
    const saved = await current(docs, id)
    if (!saved || saved.trashed || saved.revision !== revision) throw new ConflictError(saved)
    const earlier = validateDraft(await request(meta.get(['version', id, selected])))
    if (earlier.id !== id || earlier.revision !== selected || earlier.trashed) throw new ConflictError(saved)
    // Always advance the live revision, even when returning to older content.
    return commitRevision(docs, meta, { ...earlier, revision }, saved)
  })
}

// Older entries have no category. Keep their keys and the same revision
// marker so a pending Clear device confirmation covers every kind of text.
export type ContentCategory =
  'achievement' | 'summary' | 'work' | 'project' | 'skills' | 'education' | 'letter'
export type Achievement = {
  id: string
  name: string
  text: string
  createdAt: number
  category?: ContentCategory
}
const achievementKey = (id: string) => ['achievement', id]

export function listAchievements(): Promise<Achievement[]> {
  return transaction('readonly', async (_, meta) => {
    const range = IDBKeyRange.bound(achievementKey(''), achievementKey('\uffff'))
    const items: Achievement[] = await request(meta.getAll(range))
    return items.sort((a, b) => b.createdAt - a.createdAt)
  })
}

export function saveAchievement(
  name: string,
  text: string,
  category: ContentCategory = 'achievement',
): Promise<Achievement> {
  return transaction('readwrite', async (_, meta) => {
    if (!name.trim() || name.length > 80 || !text.trim() || text.length > LIMITS.line)
      throw new Error('Check the name and achievement text.')
    const item = { id: crypto.randomUUID(), createdAt: Date.now(), name: name.trim(), text, category }
    await request(meta.add(item, achievementKey(item.id)))
    await request(meta.put(crypto.randomUUID(), achievementRevision))
    return item
  })
}

export function deleteAchievement(expected: Achievement): Promise<void> {
  return transaction('readwrite', async (_, meta) => {
    const key = achievementKey(expected.id)
    const saved: Achievement | undefined = await request(meta.get(key))
    if (
      !saved ||
      saved.id !== expected.id ||
      saved.createdAt !== expected.createdAt ||
      saved.name !== expected.name ||
      saved.text !== expected.text ||
      saved.category !== expected.category
    )
      throw new ConflictError()
    await request(meta.delete(key))
    await request(meta.put(crypto.randomUUID(), achievementRevision))
  })
}

// Check the source and reserve a distinct name in the same transaction. Only
// conflict recovery intentionally copies a stale tab's in-memory changes.
export function copyDraft(source: Draft, rescue = false, name?: string): Promise<Draft> {
  const original = validateDraft(source)
  const copy = asNewDocument(original)
  return transaction('readwrite', async (docs) => {
    if (!rescue && original.revision) sameRevision(await current(docs, original.id), original)
    const names = new Set((await request(docs.getAll())).map((row) => row.data?.name))
    for (let n = 1; ; n++) {
      const suffix = (name ? '' : ' – ' + t('Copy')) + (n === 1 ? '' : ' ' + n)
      copy.data.name = (name || original.data.name).slice(0, 80 - suffix.length).trimEnd() + suffix
      if (!names.has(copy.data.name)) break
    }
    copy.revision = 1
    await request(docs.add(copy))
    return copy
  })
}

export async function importDrafts(drafts: Draft[]): Promise<Draft[]> {
  // Validate all members first, then commit fresh IDs together or none at all.
  const copies = drafts.map((d) => ({ ...asNewDocument(validateDraft(d)), revision: 1 }))
  return transaction('readwrite', async (docs) => {
    for (const copy of copies) await request(docs.add(copy))
    return copies
  })
}

export function setActive(id: string): Promise<void> {
  return transaction('readwrite', async (docs, meta) => {
    const draft = await current(docs, id)
    if (!draft || draft.trashed) throw new ConflictError(draft)
    await request(meta.put(id, activeKey))
  })
}

export function deleteDraft(draft: Draft): Promise<void> {
  const { id, revision } = draft
  return transaction('readwrite', async (docs, meta) => {
    const saved = await current(docs, id)
    if (!saved || saved.revision !== revision) throw new ConflictError(saved)
    if ((await request(meta.get(profileKey))) === id) await request(meta.delete(profileKey))
    await request(docs.delete(id))
    await request(meta.delete(versionRange(id)))
    if ((await request(meta.get(activeKey))) === id) await request(meta.delete(activeKey))
  })
}

type Snapshot = { drafts: Pick<Draft, 'id' | 'revision'>[]; achievements?: string; profile?: string }

export async function clearAll(expected: Snapshot, legacy: string | null): Promise<void> {
  await transaction('readwrite', async (docs, meta) => {
    // getAll returns primary key order. Include unreadable records in the
    // comparison so the confirmation cannot silently cover a changed library.
    const rows = await request(docs.getAll())
    if (
      rows.length !== expected.drafts.length ||
      rows.some(
        (row, i) => row.id !== expected.drafts[i].id || row.revision !== expected.drafts[i].revision,
      ) ||
      (await request(meta.get(achievementRevision))) !== expected.achievements ||
      (await request(meta.get(profileKey))) !== expected.profile ||
      localStorage.getItem(legacyKey) !== legacy
    )
      throw new Error('Your library changed in another tab. Reopen My documents before clearing this device.')
    await request(docs.clear())
    await request(meta.clear())
  })
  // Local storage cannot roll back with IndexedDB. Retire the exact legacy
  // source only after the database confirms the clear has committed.
  if (localStorage.getItem(legacyKey) === legacy) localStorage.removeItem(legacyKey)
  localStorage.removeItem('resumesuper:tip')
}

type Library = { drafts: Draft[]; activeId?: string; warning?: string }

export function readLibrary(): Promise<Library & { snapshot: Snapshot }> {
  return transaction('readonly', async (docs, meta) => {
    const draftRows = await request(docs.getAll())
    const active = await request(meta.get(activeKey))
    const drafts: Draft[] = []
    let warning: string | undefined
    for (const row of draftRows) {
      try {
        drafts.push(validateDraft(row))
      } catch {
        warning =
          'Some local documents could not be read. Their data is still stored. Try updating ResumeSuper before clearing site data.'
      }
    }
    drafts.sort((a, b) => b.updatedAt - a.updatedAt)
    const activeId = drafts.find((d) => d.id === active && !d.trashed)?.id
    const snapshot = {
      drafts: draftRows.map(({ id, revision }) => ({ id, revision })),
      achievements: await request(meta.get(achievementRevision)),
      profile: await request(meta.get(profileKey)),
    }
    return { drafts, activeId, warning, snapshot }
  })
}

export async function listDrafts(): Promise<Draft[]> {
  return (await readLibrary()).drafts
}

// The marker and draft are committed together. Reading them again through a
// fresh connection ensures a failed write cannot retire the original. A digest
// lets two tabs retry the same migration without making duplicate drafts.
async function migrateOnce(json: string, draft: Draft) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))
  const key = 'm1:' + Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
  const staged = { ...draft, revision: 1 }
  await transaction('readwrite', async (docs, meta) => {
    if ((await request(meta.get(key))) !== undefined) return
    await request(docs.add(staged))
    await request(meta.put(staged.id, key))
    if (!(await request(meta.get(activeKey)))) await request(meta.put(staged.id, activeKey))
  })
  await transaction('readwrite', async (docs, meta) => {
    const id = await request(meta.get(key))
    if (id === 'verified') return
    // Entry IDs are assigned during migration and may differ on a retry.
    const signature = (d: Draft) =>
      JSON.stringify(d.data, (field, value) =>
        field === 'entries'
          ? value.map(({ id: _id, ...entry }: Draft['data']['sections'][number]['entries'][number]) => entry)
          : value,
      )
    const saved = await current(docs, id)
    if (!saved || signature(saved) !== signature(staged))
      throw new Error('Could not verify your original draft.')
    await request(meta.put('verified', key))
  })
  if (localStorage.getItem(legacyKey) === json) localStorage.removeItem(legacyKey)
}

export async function initialize(): Promise<Library & { snapshot?: Snapshot }> {
  let raw: string | null = null
  let original: Draft | undefined
  const warnings: string[] = []
  try {
    raw = localStorage.getItem(legacyKey)
  } catch {
    warnings.push('Browser settings prevented checking for an older draft.')
  }
  if (raw !== null) {
    try {
      original = migrateLegacy(raw)
      await migrateOnce(raw, original)
    } catch {
      warnings.push(
        'Your original draft is still in this browser. Save its recovery file before clearing site data.',
      )
    }
  }
  let result: Library & { snapshot?: Snapshot }
  try {
    result = await readLibrary()
  } catch {
    result = { drafts: [] }
    warnings.push('Local saving is unavailable. Download an editable backup before leaving.')
  }
  if (!result.drafts.length && original) {
    // Fresh storage failure. Keep the valid input editable in memory and allow
    // an emergency backup without claiming a successful save.
    result = { drafts: [original], activeId: original.id }
  }
  if (result.warning) warnings.push(result.warning)
  return { ...result, warning: warnings.join(' ') || undefined }
}
