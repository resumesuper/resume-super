// Translate interface text and accessible labels only. Never walk the user's
// field contents, names, imported text, document previews or form values.
const pref = 'resumesuper:language'
const labels = ['aria-label', 'aria-description', 'title', 'alt', 'data-hint', 'data-note', 'placeholder']
const original = new WeakMap<Node, Record<string, [string, string]>>()
let observer: MutationObserver | undefined
let translate: ((text: string) => string) | undefined
export function t(text: string) {
  return translate?.(text) ?? text
}

function localize(node: Node, key: string, current: string, write: (result: string) => void) {
  const saved = original.get(node)
  const source = saved?.[key]?.[1] === current ? saved[key][0] : current
  const clean = source.trim()
  if (!clean) return
  const result = source.replace(clean, () => t(clean))
  if (result === current) return
  original.set(node, { ...saved, [key]: [source, result] })
  write(result)
}
function visit(node: Node) {
  if (node instanceof Text) {
    if (
      !node.parentElement ||
      node.parentElement.closest('.field,[translate=no],textarea,#touch-context,svg')
    )
      return
    localize(node, 'text', node.data, (result) => (node.data = result))
    return
  }
  if (!(node instanceof HTMLElement) || node.closest('[translate=no]')) return
  for (const key of labels) {
    const value = node.getAttribute(key)
    if (value) localize(node, key, value, (result) => node.setAttribute(key, result))
  }
  if (!node.matches('.field,textarea')) node.childNodes.forEach(visit)
}

export async function prepareLanguage(language: 'en' | 'id') {
  const next = language === 'id' ? await (await import('./indonesian-messages')).indonesian() : undefined
  // Apply only while the request is still current. A cancelled language
  // download must never redraw the field underneath a later edit.
  return () => {
    observer?.disconnect()
    translate = next
    document.documentElement.lang = language
    document.title = t('Free Resume Builder & PDF Editor | ResumeSuper')
    for (const tag of document.querySelectorAll('[data-action=language] span'))
      tag.textContent = language.toUpperCase()
    visit(document.body)
    if (translate) {
      observer = new MutationObserver((records) => {
        for (const change of records) {
          if (change.type === 'attributes') visit(change.target)
          else change.addedNodes.forEach(visit)
        }
      })
      observer.observe(document.body, { subtree: true, childList: true, attributeFilter: labels })
    }
    try {
      localStorage.setItem(pref, language)
    } catch {
      /* preferences are optional */
    }
  }
}
export async function savedLanguage() {
  try {
    if (localStorage.getItem(pref) === 'id') (await prepareLanguage('id'))()
  } catch {
    /* An unavailable language pack should never block opening a draft. */
  }
}
