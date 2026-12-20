import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { accountKey, verifyGoogle } from '../src/identity.ts'

const client = 'fictional.apps.googleusercontent.com'
const kid = 'local-fixture'
const { publicKey, privateKey } = await generateKeyPair('RS256')
const jwk = { ...(await exportJWK(publicKey)), kid, alg: 'RS256', use: 'sig' }
const now = Math.floor(Date.now() / 1000)

function credential(claims = {}, header = {}) {
  return new SignJWT({
    iss: 'https://accounts.google.com',
    aud: client,
    sub: 'fictional-subject',
    iat: now - 10,
    exp: now + 600,
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid, typ: 'JWT', ...header })
    .sign(privateKey)
}

test('rejects malformed tokens, unsupported headers and oversized input without a request', async (t) => {
  const requests = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected request'))
  for (const token of [
    '',
    'x.y.z',
    'eyJhbGciOiJub25lIn0.e30.',
    await credential({}, { typ: 'access_token' }),
    await credential({}, { kid: undefined }),
    await credential({}, { kid: 'k'.repeat(129) }),
    await credential({}, { jku: 'https://untrusted.invalid/keys' }),
    await credential({}, { jwk }),
    await credential({ email: 'a'.repeat(4096) }),
  ]) {
    assert.equal(await verifyGoogle(token, client), null)
  }
  assert.equal(requests.mock.callCount(), 0)
})

test('a failed, redirected, invalid or oversized key response is a service failure', async (t) => {
  // A new module instance gives this test an independent signing-key cache.
  const { verifyGoogle: check } = await import('../src/identity.ts?unavailable')
  const token = await credential()
  const responses = [
    new Response(null, { status: 503 }),
    Response.redirect('https://untrusted.invalid/'),
    new Response('invalid'),
    new Response(' '.repeat(32_768) + JSON.stringify({ keys: [jwk] })),
  ]
  t.mock.method(globalThis, 'fetch', async () => {
    const next = responses.shift()
    if (!next) throw new Error('offline')
    return next
  })
  for (let attempt = 0; attempt < 5; attempt++) {
    await assert.rejects(check(token, client), { message: 'Signing keys unavailable' })
  }
})

test('verifies only Google ID tokens for this web client, fetching public keys once', async (t) => {
  const requests = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://www.googleapis.com/oauth2/v3/certs')
    assert.equal(options.redirect, 'manual')
    assert.ok(options.signal instanceof AbortSignal)
    assert.equal(options.headers, undefined)
    assert.equal(options.body, undefined)
    return Response.json({ keys: [jwk] })
  })
  const valid = await credential({ azp: client })
  assert.equal(await verifyGoogle(valid, client), 'fictional-subject')
  const legacy = await credential({ iss: 'accounts.google.com', email: 'fiction@example.invalid' })
  assert.equal(await verifyGoogle(legacy, client), 'fictional-subject')
  assert.equal(await verifyGoogle(valid, 'different-client'), null)
  assert.equal(await verifyGoogle(await credential({}, { kid: 'unknown' }), client), null)
  const [head, body, signature] = valid.split('.')
  const changed = (signature[0] === 'Z' ? 'A' : 'Z') + signature.slice(1)
  assert.equal(await verifyGoogle([head, body, changed].join('.'), client), null)
  for (const claims of [
    { iss: 'https://other.invalid' },
    { aud: [client, 'different-client'] },
    { azp: 'different-client' },
    { iat: undefined },
    { iat: now + 120 },
    { iat: now - 7200 },
    { exp: undefined },
    { exp: now - 1 },
    { sub: undefined },
    { sub: 1234 },
    { sub: '' },
    { sub: 'a'.repeat(256) },
  ]) {
    assert.equal(await verifyGoogle(await credential(claims), client), null)
  }
  assert.equal(requests.mock.callCount(), 1)
})

test('daily opaque quota keys are stable per subject and deployment within one UTC day', async () => {
  const secret = 'fixture-only'.repeat(3)
  const day = '2026-12-19'
  const key = await accountKey('first', day, secret)
  assert.match(key, /^[0-9a-f]{64}$/)
  assert.equal(await accountKey('first', day, secret), key)
  assert.notEqual(await accountKey('second', day, secret), key)
  assert.notEqual(await accountKey('first', '2026-12-20', secret), key)
  assert.notEqual(await accountKey('first', day, secret + 'other'), key)
  await assert.rejects(accountKey('first', day, 'too-short'))
})
