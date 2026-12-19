import { includesExample, validateDraft } from './backup'
import {
  ConflictError,
  current,
  makeDraft,
  profileKey,
  request,
  sameRevision,
  transaction,
  type Draft,
} from './storage'
import { createResume, type Resume } from './model'

// Sharing a city or job title with the example is common. Keep explicit
// warnings and sample identity/content checks without blocking those cases.
const example = createResume(true)
function exampleContent(data: Resume) {
  return includesExample({ ...data, profile: { ...data.profile, role: '', address: '' } }, example)
}
export function canBeProfile(doc: Draft) {
  return !doc.trashed && !doc.sample && !doc.needsReview && !doc.kind && !exampleContent(doc.data)
}

// A profile is an ordinary editable resume. Its local designation never
// travels in a backup or changes the draft revision or its undo history.
async function checkProfile(meta: IDBObjectStore, expected?: string) {
  if ((await request(meta.get(profileKey))) !== expected) throw new ConflictError()
}
async function checkSource(docs: IDBObjectStore, source: Draft) {
  const saved = await current(docs, source.id)
  sameRevision(saved, source)
  if (!saved || !canBeProfile(saved)) throw new ConflictError()
}

export function chooseProfile(expected: string | undefined, target?: Draft) {
  return transaction('readwrite', async (docs, meta) => {
    await checkProfile(meta, expected)
    if (!target) {
      await request(meta.delete(profileKey))
      return
    }
    await checkSource(docs, target)
    await request(meta.put(target.id, profileKey))
  })
}

// Pin a new master, or copy from the precise master the applicant reviewed.
// A concurrent edit, replacement or deletion aborts the whole operation.
export function addFromProfile(expected: string | undefined, data: Resume, source?: Draft) {
  const fresh = validateDraft(makeDraft(data))
  return transaction('readwrite', async (docs, meta) => {
    await checkProfile(meta, expected)
    if (source) {
      if (source.id !== expected) throw new ConflictError()
      await checkSource(docs, source)
    }
    const names = new Set((await request(docs.getAll())).map((row) => row.data?.name))
    const title = fresh.data.name
    for (let n = 2; names.has(fresh.data.name); n++) {
      const suffix = ' ' + n
      fresh.data.name = title.slice(0, 80 - suffix.length).trimEnd() + suffix
    }
    fresh.revision = 1
    if (exampleContent(data)) fresh.needsReview = true
    await request(docs.add(fresh))
    if (!source && !fresh.needsReview) await request(meta.put(fresh.id, profileKey))
    return fresh
  })
}
