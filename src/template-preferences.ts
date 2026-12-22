import { templates } from './catalog'

// Preferences contain only recognized template IDs. Keep them out of the
// document, its backup and undo history, even when storage is unavailable.
type List = 'favorites' | 'recent'
const prefix = 'resumesuper:templates:'
const memory: Partial<Record<List, string[]>> = {}
export function preferences(key: List) {
  if (memory[key]) return memory[key]
  try {
    const ids = JSON.parse(localStorage.getItem(prefix + key) ?? '[]')
    if (Array.isArray(ids))
      return [...new Set<string>(ids.filter((id) => templates.some((d) => d.id === id)))]
  } catch {
    // The picker also works in a browser that blocks local storage.
  }
  return []
}
export function save(key: List, ids: string[]) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(ids))
    delete memory[key]
  } catch {
    // Keep these choices in memory for the current page.
    memory[key] = ids
  }
}

export function clearTemplatePreferences() {
  for (const key of ['favorites', 'recent'] as const) {
    delete memory[key]
    localStorage.removeItem(prefix + key)
  }
}
