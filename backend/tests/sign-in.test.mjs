import assert from 'node:assert/strict'
import { test } from 'node:test'
import { signInFrame } from '../src/sign-in.ts'

const env = {
  APP_ORIGIN: 'http://127.0.0.1:5173',
  GOOGLE_CLIENT_ID: '123-demo.apps.googleusercontent.com',
  ENABLE_COACHING: 'true',
  QUOTA_SECRET: 'fixture-never-display',
}
const address = 'http://127.0.0.1:18787/v1/sign-in'
const init = { headers: { 'Sec-Fetch-Dest': 'iframe' } }
test('only allow the Google button in a distinct, pinned editor frame', async () => {
  const req = new Request(address, init)
  const response = signInFrame(req, env)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Cache-Control'), 'no-store')
  const csp = response.headers.get('Content-Security-Policy')
  assert.ok(csp.includes('frame-ancestors ' + env.APP_ORIGIN + ';'))
  const text = await response.text()
  assert.ok(text.includes('parent.postMessage(data,"' + env.APP_ORIGIN + '")'))
  assert.ok(text.includes(env.GOOGLE_CLIENT_ID))
  assert.ok(!text.includes(env.QUOTA_SECRET))
  for (const override of [
    { ENABLE_COACHING: 'false' },
    { APP_ORIGIN: new URL(address).origin },
    { APP_ORIGIN: 'https://bad.example/*' },
    { GOOGLE_CLIENT_ID: 'demo<script>' },
  ]) {
    assert.equal(signInFrame(req, { ...env, ...override }).status, 404)
  }
  for (const attempt of [
    new Request(address),
    new Request(address + '?param=test', init),
    new Request(address, { ...init, method: 'POST' }),
  ]) {
    assert.equal(signInFrame(attempt, env).status, 404)
  }
})
