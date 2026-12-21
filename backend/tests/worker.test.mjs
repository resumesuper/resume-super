import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { Miniflare } from 'miniflare'
import ts from 'typescript'
import { readLimited } from '../src/body.ts'

const { config, error } = ts.parseConfigFileTextToJson(
  'wrangler.jsonc',
  readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'),
)
assert.equal(error, undefined)
const origin = config.vars.APP_ORIGIN
const client = '123-demo.apps.googleusercontent.com'
const body = { language: 'en', setting: 'family', topic: 'orders' }
const questions = ['What did you do after receiving an order?', 'How did you check an order?']
const { privateKey, publicKey } = await generateKeyPair('RS256')
const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', kid: 'mock' }

function credential(subject, audience = client) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'RS256', kid: 'mock', typ: 'JWT' })
    .setIssuer('https://accounts.google.com')
    .setSubject(subject)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey)
}

// Exercise the shipped Worker, including the real SQLite Durable Object. The
// signing-key endpoint and the AI binding are replaced only in the test bundle.
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import worker, { DailyBudget } from './src/index.ts'
      export { DailyBudget }
      export default {
        fetch(request, env) {
          const BUDGET = env.BREAK_LEDGER === 'yes' ? {getByName(){throw new Error('private failure')}} : env.BUDGET
          const AI = {
            run(model, input, options) {
              return env.FIXTURE.fetch('https://model.invalid/', {
                method: 'POST', body: JSON.stringify({ model, input, timed: Boolean(options?.signal) }),
              }).then(r => {
                if (!r.ok) throw new Error('private model failure')
                return r.json()
              })
            }
          }
          return worker.fetch(request, {...env, AI, BUDGET})
        }
      }
    `,
  },
  bundle: true,
  format: 'esm',
  external: ['cloudflare:workers'],
  write: false,
})

async function sandbox(t, { enabled = 'true', limit, quotaSecret = 'test'.repeat(8), broken = false } = {}) {
  const calls = []
  const requests = []
  const outputs = []
  const [rate] = config.ratelimits
  const [budget] = config.durable_objects.bindings
  const mf = new Miniflare({
    host: '127.0.0.1',
    port: 0,
    cf: false,
    logRequests: false,
    enableDevRegistry: false,
    unsafeInspectDurableObjects: true,
    telemetry: { enabled: false },
    workers: [
      {
        config: {
          name: config.name,
          compatibilityDate: config.compatibility_date,
          compatibilityFlags: config.compatibility_flags,
          manifest: {
            mainModule: 'worker.mjs',
            modulesRoot: process.cwd(),
            modules: { 'worker.mjs': { type: 'esm', contents: bundle.outputFiles[0].text } },
          },
          env: {
            APP_ORIGIN: { type: 'text', value: origin },
            GOOGLE_CLIENT_ID: { type: 'text', value: client },
            QUOTA_SECRET: { type: 'text', value: quotaSecret },
            ENABLE_COACHING: { type: 'text', value: enabled },
            BREAK_LEDGER: { type: 'text', value: broken ? 'yes' : 'no' },
            [budget.name]: { type: 'durable-object', worker: config.name, exportName: budget.class_name },
            [rate.name]: {
              type: 'rate-limit',
              namespace: rate.namespace_id,
              simple: { ...rate.simple, limit: limit ?? rate.simple.limit },
            },
            FIXTURE: {
              type: 'fetcher',
              handler: async (request) => {
                calls.push(await request.json())
                const output = outputs.shift()
                if (output === null) return new Response(null, { status: 503 })
                return Response.json({
                  choices: [
                    {
                      finish_reason: 'stop',
                      message: { role: 'assistant', content: output ?? JSON.stringify(questions) },
                    },
                  ],
                })
              },
            },
          },
          exports: { [budget.class_name]: { type: 'durable-object', storage: 'sqlite' } },
        },
        dev: {
          rootPath: process.cwd(),
          outboundService: {
            type: 'fetcher',
            handler: async (request) => {
              requests.push([request.url, request.method, request.headers.has('authorization')])
              return Response.json({ keys: [jwk] })
            },
          },
        },
      },
    ],
  })
  t.after(async () => {
    await mf.dispose()
    for (const request of requests)
      assert.deepEqual(request, ['https://www.googleapis.com/oauth2/v3/certs', 'GET', false])
  })
  const send = async (token, overrides = {}) => {
    const { path = '/v1/coach', method = 'POST', headers = {}, data = JSON.stringify(body) } = overrides
    const result = await mf.dispatchFetch('https://backend.invalid' + path, {
      method,
      headers: {
        Origin: origin,
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        'Content-Type': 'application/json',
        'Idempotency-Key': randomUUID(),
        ...headers,
      },
      body: method === 'POST' ? data : undefined,
    })
    assert.equal(result.headers.get('cache-control'), 'no-store')
    return {
      status: result.status,
      headers: result.headers,
      data: result.status === 204 ? null : await result.json(),
    }
  }
  const status = (token) => send(token, { path: '/v1/quota', method: 'GET' })
  return { mf, send, calls, outputs, requests, status }
}

test('unconfigured installs do not contact signing or AI services', async (t) => {
  const { send, calls, requests } = await sandbox(t, { enabled: 'false' })
  assert.equal((await send(await credential('fictional'))).status, 503)
  assert.deepEqual([requests, calls], [[], []])
})

test('a missing quota secret prevents all outbound calls', async (t) => {
  const { send, calls, requests } = await sandbox(t, { quotaSecret: '' })
  assert.equal((await send(await credential('demo'))).status, 503)
  assert.deepEqual([requests, calls], [[], []])
})

test('an unavailable ledger blocks the model and never returns provider details', async (t) => {
  const { send, calls, status } = await sandbox(t, { broken: true })
  const token = await credential('demo')
  for (const response of [await status(token), await send(token)]) {
    assert.equal(response.status, 503)
    assert.deepEqual(response.data, { error: 'unavailable' })
  }
  assert.equal(calls.length, 0)
})

test('preflight, guest, wrong origin, wrong audience and malformed input never spend an attempt', async (t) => {
  const { send, calls, requests, status } = await sandbox(t)
  const pre = await send(null, {
    method: 'OPTIONS',
    headers: {
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization, idempotency-key, content-type',
    },
  })
  assert.equal(pre.status, 204)
  assert.equal(pre.headers.get('access-control-allow-origin'), origin)
  assert.equal(pre.headers.has('access-control-allow-credentials'), false)
  assert.equal((await send(null)).status, 401)
  assert.equal((await status(null)).status, 401)
  assert.equal((await send(null, { method: 'GET' })).status, 405)
  assert.equal((await send(null, { path: '/v1/coach?topic=orders' })).status, 404)
  const token = await credential('a')
  const cross = await send(token, { headers: { Origin: 'https://unrelated.invalid' } })
  assert.equal(cross.status, 403)
  assert.equal(cross.headers.has('access-control-allow-origin'), false)
  assert.equal((await send('not-an-id-token')).status, 401)
  assert.equal(requests.length, 0)
  assert.equal((await send(await credential('a', 'other-client'))).status, 401)
  for (const data of [
    '{',
    JSON.stringify({ ...body, resume: 'private' }),
    JSON.stringify({ ...body, topic: 'phone' }),
    ' '.repeat(257) + JSON.stringify(body),
  ]) {
    assert.equal((await send(token, { data })).status, 400)
  }
  assert.equal((await send(token, { headers: { 'Idempotency-Key': 'choice' } })).status, 400)
  assert.equal((await send(token, { headers: { 'Content-Type': 'text/plain' } })).status, 415)
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal(calls.length, 0)
})

test('concurrent tabs share one quota, one retry key and an isolated model input', async (t) => {
  const { send, calls, status } = await sandbox(t)
  const token = await credential('first-account')
  const key = randomUUID()
  const copies = await Promise.all(
    [key, key.toUpperCase()].map((id) => send(token, { headers: { 'Idempotency-Key': id } })),
  )
  assert.deepEqual(copies.map((r) => r.status).sort(), [200, 409])
  const first = copies.find((r) => r.status === 200)
  assert.deepEqual(first.data.questions, questions)
  assert.equal(first.data.remaining, 2)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].model, '@cf/ibm-granite/granite-4.0-h-micro')
  assert.equal(calls[0].input.max_tokens, 192)
  const format = calls[0].input.response_format
  assert.equal(format.type, 'json_schema')
  assert.equal(format.json_schema.type, 'array')
  assert.equal(format.json_schema.minItems, 2)
  assert.equal(format.json_schema.maxItems, 2)
  for (const [index, q] of questions.entries()) {
    const pattern = new RegExp(format.json_schema.prefixItems[index].pattern)
    assert.match(q, pattern)
    assert.doesNotMatch(q.replace('?', '.'), pattern)
    assert.doesNotMatch(questions[1 - index], pattern)
  }
  assert.equal(calls[0].timed, true)
  assert.doesNotMatch(JSON.stringify(calls), /first-account|googleusercontent|Bearer|@gmail/)
  assert.ok(!JSON.stringify(calls).includes(key))
  const results = await Promise.all(Array.from({ length: 6 }, () => send(token)))
  assert.equal(results.filter((r) => r.status === 200).length, 2)
  assert.equal(results.filter((r) => r.data.error === 'account_limit').length, 4)
  assert.equal((await status(await credential('first-account'))).data.remaining, 0)
  assert.equal((await status(await credential('second-account'))).data.remaining, 3)
  assert.equal(calls.length, 3)
})

test('all AI actions require authentication and share one reservation budget across routes', async (t) => {
  const { send, calls, outputs, status } = await sandbox(t)
  const token = await credential('one-account')
  const actions = [
    [
      '/v1/letter',
      { language: 'en', category: 'service', topic: 'orders' },
      ['Why are you drawn to this role?', 'How did you check orders?', 'What would you contribute?'],
      'questions',
    ],
    ['/v1/professions', body, [{ id: 'barista', focus: 'A' }], 'suggestions'],
    [
      '/v1/analyze',
      { language: 'en', excerpt: 'SQL required.' },
      [{ source: '1', level: 'required', phrase: 'SQL' }],
      'requirements',
    ],
  ]
  const key = randomUUID()
  for (const [i, [path, fields, output, property]] of actions.entries()) {
    const data = JSON.stringify(fields)
    assert.equal((await send(null, { path, data })).status, 401)
    assert.equal(
      (await send(token, { path, data: JSON.stringify({ ...fields, answer: 'private' }) })).status,
      400,
    )
    const headers = { 'Idempotency-Key': key }
    if (i > 0) assert.equal((await send(token, { path, data, headers })).status, 409)
    outputs.push(JSON.stringify(output))
    const result = await send(token, { path, data, headers: i === 0 ? headers : {} })
    assert.equal(result.status, 200)
    assert.equal(result.data.remaining, 2 - i)
    assert.ok(result.data[property].length > 0)
    assert.equal(calls.length, i + 1)
    assert.deepEqual(Object.keys(calls[i].input).sort(), [
      'max_tokens',
      'messages',
      'response_format',
      'temperature',
    ])
  }
  assert.equal((await send(token)).status, 429)
  assert.equal((await status(token)).data.remaining, 0)
  assert.equal(calls.length, 3)
  assert.doesNotMatch(JSON.stringify(calls), /one-account|Bearer|googleusercontent|@gmail/)
})

test('rewrite checks consent before reserving, then shares daily and duplicate limits with other actions', async (t) => {
  const { send, status, calls, outputs } = await sandbox(t)
  const token = await credential('fictional-editor')
  const path = '/v1/rewrite'
  const fields = { bullet: 'I recorded 15 orders.', requirement: 'Order entry', language: 'en' }
  const data = JSON.stringify({ ...fields, consent: true })
  const headers = { 'Idempotency-Key': randomUUID() }
  assert.equal((await send(null, { path, data })).status, 401)
  assert.equal((await send(await credential('wrong', 'wrong-app'), { path, data })).status, 401)
  for (const invalid of [
    JSON.stringify(fields),
    JSON.stringify({ ...fields, consent: false }),
    JSON.stringify({ ...fields, consent: true, resume: 'private' }),
    data.padEnd(4097),
  ]) {
    assert.equal((await send(token, { path, data: invalid, headers })).status, 400)
  }
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal(calls.length, 0)
  const rewrite = 'Recorded 15 orders.'
  outputs.push(JSON.stringify({ rewrite }))
  const ok = await send(token, { path, data: data.padEnd(4096), headers })
  assert.equal(ok.status, 200)
  assert.equal(ok.data.rewrite, rewrite)
  assert.equal(ok.data.remaining, 2)
  assert.equal(calls[0].model, '@cf/aisingapore/gemma-sea-lion-v4-27b-it')
  assert.deepEqual(JSON.parse(calls[0].input.messages[1].content), {
    bullet: fields.bullet,
    focus: [],
  })
  assert.doesNotMatch(JSON.stringify(calls), /fictional-editor|Bearer|googleusercontent|consent/)
  assert.equal((await send(token, { headers })).status, 409)
  assert.equal((await send(token, { path, data, headers })).status, 409)
  assert.equal(calls.length, 1)
  outputs.push(JSON.stringify({ rewrite: 'Recorded 99 orders.' }))
  const rejected = await send(token, { path, data })
  assert.equal(rejected.status, 503)
  assert.equal(rejected.data.error, 'ai_unavailable')
  assert.equal(rejected.data.remaining, 2)
  assert.equal(calls.length, 2, 'legacy consent does not authorize a retry')
  assert.doesNotMatch(JSON.stringify(rejected.data), /orders/)
  assert.equal((await send(token)).data.remaining, 1)
  assert.equal((await send(token)).data.remaining, 0)
  assert.equal((await send(token, { path, data })).status, 429)
  assert.equal(calls.length, 4)
})

const edit = {
  path: '/v1/rewrite',
  data: JSON.stringify({
    bullet: 'Saya mencatat 15 pesanan.',
    requirement: 'Memimpin tim.',
    language: 'id',
    consent: true,
    retry: true,
  }),
}
const rejectedEdit = JSON.stringify({ rewrite: 'Saya memimpin tim dan mencatat 55 pesanan.' })
const acceptedEdit = JSON.stringify({ rewrite: 'Mencatat 15 pesanan.' })

test('one approved retry uses the original input and only one credit, even across concurrent replays', async (t) => {
  const { send, outputs, status, calls } = await sandbox(t)
  const token = await credential('retry')
  outputs.push(rejectedEdit, acceptedEdit)
  const headers = { 'Idempotency-Key': randomUUID() }
  const results = await Promise.all([send(token, { ...edit, headers }), send(token, { ...edit, headers })])
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  assert.equal(results.find((r) => r.status === 200).data.rewrite, 'Mencatat 15 pesanan.')
  assert.deepEqual(
    calls.map((c) => c.model),
    ['@cf/aisingapore/gemma-sea-lion-v4-27b-it', '@cf/meta/llama-3.1-8b-instruct-fp8-fast'],
  )
  assert.deepEqual(calls[0].input.messages[1], calls[1].input.messages[1])
  assert.notEqual(calls[0].input.messages[0].content, calls[1].input.messages[0].content)
  assert.doesNotMatch(JSON.stringify(calls), /Memimpin tim|55 pesanan|retry|consent|Bearer/)
  assert.equal((await status(token)).data.remaining, 2)
  outputs.push(acceptedEdit)
  assert.equal((await send(token, edit)).data.remaining, 1)
  assert.equal(calls.length, 3, 'a usable first result needs no second call')
})

test('rejected pairs release the hold, keep duplicate protection and eventually pause only this account', async (t) => {
  const { send, outputs, status, calls } = await sandbox(t)
  const token = await credential('safety')
  for (let i = 0; i < 5; i++) {
    outputs.push(rejectedEdit, rejectedEdit)
    const headers = { 'Idempotency-Key': randomUUID() }
    const r = await send(token, { ...edit, headers })
    assert.equal(r.status, 503)
    assert.equal(r.data.remaining, 3)
    assert.equal(r.data.pending, undefined)
    assert.equal(r.data.blocked, i === 4 ? 'safety_limit' : undefined)
    assert.equal((await send(token, { ...edit, headers })).status, 409)
  }
  const refused = await send(token)
  assert.equal(refused.status, 429)
  assert.equal(refused.data.error, 'safety_limit')
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal(calls.length, 10)
  assert.equal((await send(await credential('another'))).data.remaining, 2)
})

test('unavailable models do not retry, and a failed second call also leaves credits intact', async (t) => {
  const { send, outputs, calls } = await sandbox(t)
  const token = await credential('outage')
  outputs.push(null, rejectedEdit, null, acceptedEdit)
  assert.equal((await send(token, edit)).data.remaining, 3)
  assert.equal(calls.length, 1)
  assert.equal((await send(token, edit)).data.remaining, 3)
  assert.equal(calls.length, 3)
  assert.equal((await send(token, edit)).data.remaining, 2)
  assert.equal(calls.length, 4)
})

test('the final shared start cannot be retried or consume a credit for a rejected edit', async (t) => {
  const { send, outputs, calls, status, mf } = await sandbox(t)
  const token = await credential('last')
  await status(token)
  const ledger = await mf.unsafeGetDurableObjectStorage(config.name, 'DailyBudget', {
    name: new Date().toISOString().slice(0, 10),
  })
  await ledger.exec("INSERT INTO attempts(seq, account, request_id) VALUES (799, 'fixture', 'fixture')")
  outputs.push(rejectedEdit, acceptedEdit)
  const result = await send(token, edit)
  assert.equal(result.status, 503)
  assert.equal(result.data.blocked, 'global_limit')
  assert.equal(result.data.remaining, 3)
  assert.equal((await send(token, edit)).status, 429)
  assert.equal(calls.length, 1)
})

test('malformed model responses never reach the writer or trigger a retry', async (t) => {
  const { send, outputs, calls, status } = await sandbox(t)
  outputs.push('["<script>untrusted</script>"]')
  const token = await credential('example')
  const result = await send(token)
  assert.equal(result.status, 503)
  assert.equal(result.data.error, 'coaching_unavailable')
  assert.equal(JSON.stringify(result.data).includes('untrusted'), false)
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal(calls.length, 1)
})

test('a model outage counts for safety only and the same key cannot spend again', async (t) => {
  const { send, calls, outputs } = await sandbox(t)
  const token = await credential('example')
  const headers = { 'Idempotency-Key': randomUUID() }
  outputs.push(null)
  const result = await send(token, { headers })
  assert.equal(result.status, 503)
  assert.equal(result.data.remaining, 3)
  assert.equal(result.data.error, 'coaching_unavailable')
  assert.equal((await send(token, { headers })).status, 409)
  assert.equal(calls.length, 1)
})

test('competing accounts can use the final shared slot only once', async (t) => {
  const { mf, send, calls, status } = await sandbox(t)
  const token = await credential('first')
  assert.equal((await status(token)).data.remaining, 3)
  const ledger = await mf.unsafeGetDurableObjectStorage(config.name, 'DailyBudget', {
    name: new Date().toISOString().slice(0, 10),
  })
  // Seed a nearly full day without issuing hundreds of calls.
  await ledger.exec("INSERT INTO attempts(seq, account, request_id) VALUES (799, 'fixture', 'fixture')")
  const candidates = await Promise.all(['left', 'right', 'third'].map((s) => credential(s)))
  const results = await Promise.all(candidates.map((token) => send(token)))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 429, 429])
  assert.equal(results.filter((r) => r.data.error === 'global_limit').length, 2)
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal((await status(token)).data.blocked, 'global_limit')
  assert.equal(calls.length, 1)
  const rows = await ledger.exec('SELECT * FROM attempts WHERE seq > 799')
  assert.equal(rows.length, 1)
  assert.deepEqual(Object.keys(rows[0]).sort(), ['account', 'request_id', 'seq'])
  assert.match(rows[0].account, /^[a-f0-9]{64}$/)
})

test('a burst is denied before reaching the signing-key service', async (t) => {
  const { send, calls, requests } = await sandbox(t, { limit: 1 })
  assert.equal((await send('bad')).status, 401)
  assert.equal((await send(await credential('example'))).status, 429)
  assert.deepEqual([requests, calls], [[], []])
})

test('unknown-length and malformed input streams are bounded and UTF-8 validated', async () => {
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(new Uint8Array(129))
      c.enqueue(new Uint8Array(128))
      c.close()
    },
  })
  await assert.rejects(readLimited(new Response(stream), 256), RangeError)
  await assert.rejects(readLimited(new Response(Uint8Array.from([0xff])), 256), TypeError)
  await assert.rejects(readLimited(new Response(null), 256), RangeError)
  assert.equal(await readLimited(new Response('é'), 2), 'é')
  const controller = new AbortController()
  const read = readLimited(new Response(new ReadableStream()), 256, controller.signal)
  controller.abort()
  await assert.rejects(read, /interrupted/)
})
