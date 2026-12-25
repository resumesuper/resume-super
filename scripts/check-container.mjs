// Run only against the loopback port of the provided Compose service.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const host = 'http://127.0.0.1:8080'
async function get(path, status = 200) {
  const response = await fetch(host + path, { redirect: 'error', signal: AbortSignal.timeout(5000) })
  assert.equal(response.status, status, path)
  return response
}
for (let attempt = 1; ; attempt++) {
  try {
    await get('/')
    break
  } catch (error) {
    if (attempt >= 15) throw error
    await delay(1000)
  }
}
const home = await (await get('/')).text()
const editor = await (await get('/editor/')).text()
assert.match(home, /id="create"/)
assert.match(editor, /id="resume"/)
assert.equal(await (await get('/dashboard/')).text(), editor)
for (const html of [home, editor]) {
  const script = html.match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/)
  assert.ok(script)
  assert.match((await get(script[1])).headers.get('content-type'), /javascript/)
}
for (const [url, file] of [
  ['/LICENSE.txt', 'LICENSE'],
  ['/third-party-notices.txt', 'public/third-party-notices.txt'],
]) {
  assert.equal(await (await get(url)).text(), readFileSync(file, 'utf8'))
}
for (const path of ['/missing', '/package.json', '/backend/package.json', '/.git/config'])
  await get(path, 404)
console.log('Static routes, module types, notices and missing files passed.')
