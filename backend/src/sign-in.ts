// The Google script runs on the Worker's origin with no access to the
// editor's IndexedDB, DOM or draft text. Hand off only to the configured app.
export function signInFrame(request: Request, env: Env) {
  const origin = env.APP_ORIGIN
  const client = env.GOOGLE_CLIENT_ID
  const url = new URL(request.url)
  if (
    request.method !== 'GET' ||
    url.search ||
    env.ENABLE_COACHING !== 'true' ||
    request.headers.get('Sec-Fetch-Dest') !== 'iframe' ||
    !/^https?:\/\/[a-z0-9.-]+(?::\d+)?$/.test(origin) ||
    origin === url.origin ||
    !/^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(client)
  ) {
    return new Response(null, { status: 404 })
  }
  const nonce = crypto.randomUUID()
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
    'frame-ancestors ' + origin,
    "script-src 'nonce-" + nonce + "' https://accounts.google.com/gsi/",
    "style-src 'unsafe-inline' https://accounts.google.com/gsi/",
    'frame-src https://accounts.google.com/gsi/',
    'connect-src https://accounts.google.com/gsi/',
    'img-src data: https://*.googleusercontent.com https://accounts.google.com',
  ].join('; ')
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Google Sign-In</title><style>body{margin:0}</style></head><body><div id="google"></div>
  <script nonce="${nonce}">
    const notify=(data)=>parent.postMessage(data,${JSON.stringify(origin)})
    function unavailable(){notify({type:'google-error'})}
    function ready(){
      google.accounts.id.initialize({client_id:${JSON.stringify(client)},auto_select:false,use_fedcm_for_button:false,
        callback:({credential})=>notify({type:'google-id',credential})})
      google.accounts.id.renderButton(document.getElementById('google'),{type:'standard',theme:'outline',size:'large'})
      notify({type:'google-ready'})
    }
    const script = document.createElement('script')
    script.src='https://accounts.google.com/gsi/client'
    script.onload=ready
    script.onerror=unavailable
    document.head.append(script)
  </script></body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'strict-origin',
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
      },
    },
  )
}
