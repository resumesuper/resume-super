import type { Resume } from '../model'

// A hint for the home screen only. Validation, migration and choosing the
// active document belong to the editor. Never pass a record back to the page.
export async function hasDraft(): Promise<boolean> {
  try {
    const raw = localStorage.getItem('resumesuper:draft:v1')
    if (raw) {
      const legacy = JSON.parse(raw)
      if (legacy?.version === undefined && looksLikeResume(legacy)) return true
    }
  } catch {
    // A bad legacy file or blocked localStorage must not hide newer drafts.
  }

  try {
    const name = 'resumesuper'
    if (indexedDB.databases && !(await indexedDB.databases()).some((db) => db.name === name)) return false
    return await new Promise<boolean>((resolve) => {
      const open = indexedDB.open(name)
      // Older engines cannot enumerate databases. Also cover deletion in
      // another tab between enumeration and open. Never create an empty store.
      open.onupgradeneeded = () => open.transaction?.abort()
      open.onblocked = open.onerror = () => resolve(false)
      open.onsuccess = () => {
        const db = open.result
        try {
          const tx = db.transaction('drafts', 'readonly')
          tx.onabort = () => resolve(false)
          // There is no Trash index. Avoid copying the whole library and its
          // photos into memory by stopping at the first personal document.
          const request = tx.objectStore('drafts').openCursor()
          request.onsuccess = () => {
            const cursor = request.result
            if (!cursor) return resolve(false)
            const draft = cursor.value
            if (
              draft?.formatVersion === 2 &&
              draft.trashed === false &&
              !draft.sample &&
              looksLikeResume(draft.data)
            )
              return resolve(true)
            cursor.continue()
          }
        } catch {
          resolve(false)
        } finally {
          db.close()
        }
      }
    })
  } catch {
    return false
  }
}

function looksLikeResume(data?: Resume) {
  return (
    typeof data?.name === 'string' &&
    typeof data.profile?.fullName === 'string' &&
    typeof data.design?.color === 'string' &&
    Array.isArray(data.sections)
  )
}
