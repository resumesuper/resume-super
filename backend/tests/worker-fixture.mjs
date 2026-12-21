import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { Miniflare } from 'miniflare'
import ts from 'typescript'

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

async function sandbox(
  t,
  { enabled = 'true', limit, quotaSecret = 'test'.repeat(8), broken = false, appOrigin = origin } = {},
) {
  const calls = []
  const requests = []
  const outputs = []
  const usages = []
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
            APP_ORIGIN: { type: 'text', value: appOrigin },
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
                const usage = usages.shift()
                if (output === null) return new Response(null, { status: 503 })
                return Response.json({
                  usage,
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
        Origin: appOrigin,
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
  return { mf, send, calls, outputs, usages, requests, status }
}

function ledgerFor(mf) {
  return mf.unsafeGetDurableObjectStorage(config.name, 'DailyBudget', {
    name: new Date().toISOString().slice(0, 10),
  })
}

async function meter(ledger) {
  const [row] = await ledger.exec('SELECT cost, starts FROM meter WHERE id = 1')
  return { cost: row.cost, starts: row.starts }
}

export { body, credential, ledgerFor, meter, origin, questions, sandbox }
