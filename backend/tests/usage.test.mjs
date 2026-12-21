import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Miniflare } from 'miniflare'
import { budgetDay, decide, isRequestId, quota, resetFor } from '../src/usage.ts'

const resetAt = '2028-03-01T00:00:00.000Z'

test('a day ends exactly at the next UTC midnight, including leap day', () => {
  const before = Date.parse('2028-03-01T06:59:59.999+07:00')
  assert.equal(budgetDay(before), '2028-02-29')
  assert.equal(resetFor('2028-02-29', before), resetAt)
  assert.equal(budgetDay(before + 1), '2028-03-01')
  assert.equal(resetFor('2028-03-01', before + 1), '2028-03-02T00:00:00.000Z')
})

test('an RPC sent to a stale, future or unnamed budget fails closed', () => {
  for (const day of ['2028-02-29', '2028-03-02', undefined]) {
    assert.throws(() => resetFor(day, Date.parse(resetAt)), /Inactive budget day/)
  }
})

test('only UUIDv4 request IDs qualify for reservation', () => {
  const id = '33be6bb4-9427-44a5-9c88-23ad4fe886cc'
  assert.ok(isRequestId(id))
  assert.ok(isRequestId(id.toUpperCase()))
  for (const invalid of [
    null,
    [id],
    'note',
    id + ' ',
    id.replace('-44a5', '-14a5'),
    id.replace('-9c', '-0c'),
  ]) {
    assert.equal(isRequestId(invalid), false)
  }
})

const empty = { used: 0, pending: 0, starts: 0, total: 0, duplicate: 0, retryable: 0 }

test('pending work temporarily takes one of the three credits', () => {
  for (let used = 0; used < 3; used++) {
    const usage = { ...empty, used, starts: used, total: 12 + used }
    assert.deepEqual(quota(usage, resetAt), { remaining: 3 - used, resetAt })
    assert.deepEqual(decide(usage, resetAt), { ok: true, remaining: 2 - used, pending: 1, resetAt })
  }
  assert.deepEqual(decide({ ...empty, used: 3, starts: 3, total: 15 }, resetAt), {
    ok: false,
    reason: 'account_limit',
    remaining: 0,
    resetAt,
  })
})

test('provider limits do not change the reported credit balance', () => {
  for (const [last, blocked] of [
    [{ starts: 9, total: 50 }, 'safety_limit'],
    [{ starts: 1, total: 799 }, 'global_limit'],
  ]) {
    const usage = { ...empty, ...last }
    assert.deepEqual(quota(usage, resetAt), { remaining: 3, resetAt })
    assert.deepEqual(decide(usage, resetAt), { ok: true, remaining: 2, pending: 1, blocked, resetAt })
    const full = { ...usage, starts: usage.starts + 1, total: usage.total + 1 }
    assert.deepEqual(quota(full, resetAt), { remaining: 3, blocked, resetAt })
    assert.equal(decide(full, resetAt).reason, blocked)
    assert.equal(decide({ ...full, pending: 1, duplicate: 1, retryable: 1 }, resetAt, true).reason, blocked)
  }
})

test('only the internal retry can reuse a valid hold, even on the last credit', () => {
  const held = { ...empty, used: 2, pending: 1, duplicate: 1, retryable: 1, total: 3, starts: 3 }
  assert.equal(decide(held, resetAt).reason, 'duplicate')
  assert.deepEqual(decide(held, resetAt, true), { ok: true, remaining: 0, pending: 1, resetAt })
  assert.equal(decide({ ...held, retryable: 0 }, resetAt, true).reason, 'duplicate')
  assert.equal(decide(empty, resetAt, true).reason, 'duplicate')
})

// Call the real SQLite object directly. This fixture exposes no HTTP handlers
// for changing balances and requires neither an identity provider nor a model.
async function ledger(t) {
  const { outputFiles } = await build({
    entryPoints: ['src/budget.ts'],
    bundle: true,
    footer: { js: 'export default { fetch() { return new Response(null, { status: 404 }) } }' },
    format: 'esm',
    external: ['cloudflare:workers'],
    write: false,
  })
  const name = 'ledger'
  const mf = new Miniflare({
    host: '127.0.0.1',
    port: 0,
    cf: false,
    enableDevRegistry: false,
    telemetry: { enabled: false },
    logRequests: false,
    unsafeInspectDurableObjects: true,
    workers: [
      {
        config: {
          name,
          compatibilityDate: '2026-12-16',
          manifest: {
            mainModule: 'worker.mjs',
            modulesRoot: process.cwd(),
            modules: { 'worker.mjs': { type: 'esm', contents: outputFiles[0].text } },
          },
          env: { BUDGET: { type: 'durable-object', worker: name, exportName: 'DailyBudget' } },
          exports: { DailyBudget: { type: 'durable-object', storage: 'sqlite' } },
        },
        dev: { rootPath: process.cwd() },
      },
    ],
  })
  t.after(() => mf.dispose())
  const { BUDGET } = await mf.getBindings(name)
  const day = budgetDay()
  const account = 'a'.repeat(64)
  const call = async (method, ...args) => {
    const result = await BUDGET.getByName(day)[method](account, ...args)
    return JSON.parse(JSON.stringify(result))
  }
  await call('status')
  const db = await mf.unsafeGetDurableObjectStorage(name, 'DailyBudget', { name: day })
  return { account, call, db }
}

test('concurrent holds and retries cannot double-spend or double-refund', async (t) => {
  const { call } = await ledger(t)
  const keys = Array.from({ length: 5 }, () => randomUUID())
  const results = await Promise.all(keys.map((id) => call('reserve', id)))
  const held = keys.filter((_, i) => results[i].ok)
  assert.equal(held.length, 3)
  assert.equal(results.filter((r) => r.reason === 'account_limit').length, 2)
  const quota = await call('status')
  assert.equal(quota.pending, 3)
  assert.equal(quota.remaining, 0)
  const retries = await Promise.all([held[0], held[0].toUpperCase()].map((id) => call('retry', id)))
  assert.equal(retries.filter((r) => r.ok).length, 1)
  assert.deepEqual(await call('status'), quota)
  assert.equal((await call('settle', held[0], false)).remaining, 1)
  assert.equal((await call('settle', held[1], true)).remaining, 1)
  await assert.rejects(call('settle', held[1], false), /Inactive credit hold/)
  await assert.rejects(call('settle', held[0], true), /Inactive credit hold/)
  assert.equal((await call('reserve', held[0])).reason, 'duplicate')
  assert.equal((await call('retry', held[1])).reason, 'duplicate')
  assert.equal((await call('settle', held[2], false)).remaining, 2)
  assert.equal((await call('status')).pending, undefined)
})

test('older rows remain charged, while an expired hold frees a credit but keeps its key', async (t) => {
  const { account, call, db } = await ledger(t)
  const old = randomUUID()
  await db.exec('INSERT INTO attempts(account, request_id) VALUES (?, ?)', account, old)
  assert.equal((await call('status')).remaining, 2)
  assert.equal((await call('reserve', old)).reason, 'duplicate')
  await assert.rejects(call('settle', old, false), /Inactive credit hold/)
  const key = randomUUID()
  assert.equal((await call('reserve', key)).remaining, 1)
  const [{ deadline }] = await db.exec('SELECT deadline FROM credits')
  assert.ok(deadline > Date.now() && deadline <= Date.now() + 45000)
  await db.exec('UPDATE credits SET deadline = 1')
  assert.equal((await call('status')).remaining, 2)
  assert.equal((await call('reserve', key)).reason, 'duplicate')
  assert.equal((await call('retry', key)).reason, 'duplicate')
  await assert.rejects(call('settle', key, true), /Inactive credit hold/)
})

test('five rejected pairs block further inference while retaining all credits', async (t) => {
  const { call } = await ledger(t)
  for (let n = 0; n < 5; n++) {
    const key = randomUUID()
    assert.ok((await call('reserve', key)).ok)
    assert.ok((await call('retry', key)).ok)
    assert.equal((await call('settle', key, false)).remaining, 3)
  }
  assert.equal((await call('reserve', randomUUID())).reason, 'safety_limit')
  const result = await call('status')
  assert.equal(result.remaining, 3)
  assert.equal(result.blocked, 'safety_limit')
})

test('the 800th model start can be a retry and still blocks every further call', async (t) => {
  const { call, db } = await ledger(t)
  await db.exec("INSERT INTO attempts(seq, account, request_id) VALUES (798, 'earlier', 'earlier')")
  const key = randomUUID()
  assert.ok((await call('reserve', key)).ok)
  assert.equal((await call('retry', key)).blocked, 'global_limit')
  assert.equal((await call('settle', key, false)).remaining, 3)
  assert.equal((await call('reserve', randomUUID())).reason, 'global_limit')
})
