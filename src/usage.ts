// There is no payload parameter. Never pass a URL, identifier or document here.
export const hosted =
  import.meta.env.PROD &&
  import.meta.env.MODE === 'pages' &&
  location.origin === 'https://resumesuper.github.io' &&
  self === top
export const key = 'resumesuper:counts'
export function allowed() {
  return (
    navigator.doNotTrack !== '1' &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  )
}

export function count(event?: 'editor' | 'export') {
  if (!hosted || !allowed()) return
  try {
    const last = localStorage.getItem(key)
    if (last === 'off') return
    const today = new Date().toISOString().slice(0, 10)
    if (last !== today || sessionStorage.getItem(key) !== today) {
      sessionStorage.setItem(key, today)
      localStorage.setItem(key, today)
      send(!last ? 'new' : last === today ? 'visit' : 'daily')
    }
    if (event) send(event)
  } catch {
    // Storage or networking can be unavailable. Never interrupt the editor.
  }
}
function send(event: 'new' | 'daily' | 'visit' | 'editor' | 'export') {
  void fetch('https://resumesuper-stats.resumesuper.workers.dev/' + event, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    keepalive: true,
  }).catch(() => {})
}
