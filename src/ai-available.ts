// Fix both ends at build time. A copied build, a query string or a saved
// document must never select an AI service or receive a Google credential.
const origin = typeof location === 'undefined' ? '' : location.origin
const local =
  (import.meta.env.DEV && import.meta.env.MODE === 'pilot' && origin === 'http://127.0.0.1:5173') ||
  (import.meta.env.MODE === 'test' && origin === 'http://127.0.0.1:4180')
export const api = local
  ? 'http://127.0.0.1:18787'
  : import.meta.env.PROD && import.meta.env.MODE === 'pages' && origin === 'https://resumesuper.github.io'
    ? 'https://resumesuper-api.resumesuper.workers.dev'
    : ''
export const aiAvailable = Boolean(api)
