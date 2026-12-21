import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { build } from 'esbuild'
import { DAILY_BUDGET, MAX_HOLD, MICRO, MIN_HOLD } from '../src/neurons.ts'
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

const empty = { cost: 0, used: 0, pending: 0, starts: 0, total: 0, duplicate: 0, retryable: 0 }

test('pending work temporarily takes one of the three credits', () => {
  for (let used = 0; used < 3; used++) {
    const usage = { ...empty, used, starts: used, total: 12 + used }
    assert.deepEqual(quota(usage, resetAt), { remaining: 3 - used, resetAt })
    assert.deepEqual(decide(usage, resetAt, MIN_HOLD), { ok: true, remaining: 2 - used, pending: 1, resetAt })
  }
  assert.deepEqual(decide({ ...empty, used: 3, starts: 3, total: 15 }, resetAt, MIN_HOLD), {
    ok: false,
    reason: 'account_limit',
    remaining: 0,
    resetAt,
  })
})

test('provider limits do not change the reported credit balance', () => {
  for (const [last, blocked] of [
    [{ starts: 9, total: 50 }, 'safety_limit'],
    [{ starts: 1, total: 7999 }, 'global_limit'],
    [{ cost: DAILY_BUDGET - MIN_HOLD }, 'global_limit'],
  ]) {
    const usage = { ...empty, ...last }
    assert.deepEqual(quota(usage, resetAt), { remaining: 3, resetAt })
    assert.deepEqual(decide(usage, resetAt, MIN_HOLD), {
      ok: true,
      remaining: 2,
      pending: 1,
      blocked,
      resetAt,
    })
    const full = { ...usage, cost: usage.cost + MIN_HOLD, starts: usage.starts + 1, total: usage.total + 1 }
    assert.deepEqual(quota(full, resetAt), { remaining: 3, blocked, resetAt })
    assert.equal(decide(full, resetAt, MIN_HOLD).reason, blocked)
    assert.equal(
      decide({ ...full, pending: 1, duplicate: 1, retryable: 1 }, resetAt, MIN_HOLD, true).reason,
      blocked,
    )
  }
})

test('only the internal retry can reuse a valid hold, even on the last credit', () => {
  const held = { ...empty, used: 2, pending: 1, duplicate: 1, retryable: 1, total: 3, starts: 3 }
  assert.equal(decide(held, resetAt, MIN_HOLD).reason, 'duplicate')
  assert.deepEqual(decide(held, resetAt, MIN_HOLD, true), { ok: true, remaining: 0, pending: 1, resetAt })
  assert.equal(decide({ ...held, retryable: 0 }, resetAt, MIN_HOLD, true).reason, 'duplicate')
  assert.equal(decide(empty, resetAt, MIN_HOLD, true).reason, 'duplicate')
})

// Call the real SQLite object directly. This fixture exposes no HTTP handlers
// for changing balances and requires neither an identity provider nor a model.
async function ledger(t, seed = '') {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import {DailyBudget as Original} from './src/budget.ts'
      export class DailyBudget extends Original {
        constructor(ctx, env) {
          ${seed}
          super(ctx, env)
        }
      }
    `,
    },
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
  const meter = async () => (await db.exec('SELECT cost, starts FROM meter WHERE id = 1'))[0]
  return { account, call, db, meter }
}

const rejected = { success: false, retry: false, measured: 7 * MICRO }
const accepted = { success: true, retry: false, measured: 5 * MICRO }
const replace = { ...rejected, nextHold: 10 * MICRO }

test('concurrent holds and retries cannot double-spend or double-refund', async (t) => {
  const { call, meter } = await ledger(t)
  const keys = Array.from({ length: 5 }, () => randomUUID())
  const results = await Promise.all(keys.map((id) => call('reserve', id, 50 * MICRO)))
  const held = keys.filter((_, i) => results[i].ok)
  assert.equal(held.length, 3)
  assert.equal(results.filter((r) => r.reason === 'account_limit').length, 2)
  const quota = await call('status')
  assert.equal(quota.pending, 3)
  assert.equal(quota.remaining, 0)
  assert.deepEqual(await meter(), { starts: 3, cost: 150 * MICRO })
  const retries = await Promise.allSettled(
    [held[0], held[0].toUpperCase()].map((id) => call('settle', id, replace)),
  )
  assert.equal(retries.filter((r) => r.value?.retry).length, 1)
  assert.equal(retries.filter((r) => r.status === 'rejected').length, 1)
  assert.deepEqual(await call('status'), quota)
  assert.deepEqual(await meter(), { starts: 4, cost: 117 * MICRO })
  const failure = { ...rejected, retry: true, measured: 2 * MICRO }
  assert.equal((await call('settle', held[0], failure)).remaining, 1)
  assert.equal((await call('settle', held[1], accepted)).remaining, 1)
  await assert.rejects(call('settle', held[1], rejected), /Inactive credit hold/)
  await assert.rejects(call('settle', held[0], failure), /Inactive credit hold/)
  assert.equal((await call('reserve', held[0], MIN_HOLD)).reason, 'duplicate')
  await assert.rejects(call('settle', held[1], replace), /Inactive credit hold/)
  assert.equal((await call('settle', held[2], rejected)).remaining, 2)
  assert.equal((await call('status')).pending, undefined)
  assert.deepEqual(await meter(), { starts: 4, cost: 21 * MICRO })
})

test('migration counts older attempts and retries once, preserving charged and released credits', async (t) => {
  const old = randomUUID()
  const { call, meter } = await ledger(
    t,
    `
    const sql = ctx.storage.sql
    sql.exec('CREATE TABLE attempts(seq INTEGER PRIMARY KEY, account TEXT, request_id TEXT, UNIQUE(account, request_id))')
    sql.exec('CREATE TABLE credits(seq INTEGER PRIMARY KEY REFERENCES attempts(seq), deadline INTEGER, retry_no INTEGER UNIQUE)')
    sql.exec('INSERT INTO attempts VALUES (1, ?, ?), (2, ?, ?)', 'a'.repeat(64), '${old}', 'a'.repeat(64), 'released')
    sql.exec('INSERT INTO credits VALUES (2, 0, 1)')
  `,
  )
  assert.equal((await call('status')).remaining, 2)
  assert.equal((await call('reserve', old, MIN_HOLD)).reason, 'duplicate')
  await assert.rejects(call('settle', old, accepted), /Inactive credit hold/)
  assert.deepEqual(await meter(), { starts: 3, cost: 3 * MAX_HOLD })
  const id = randomUUID()
  assert.equal((await call('reserve', id, MIN_HOLD)).remaining, 1)
  await call('settle', id, { ...rejected, measured: 500_000 })
  assert.deepEqual(await meter(), { starts: 4, cost: 3 * MAX_HOLD + 500_000 })
})

test('an expired credit releases without refunding unreported compute or freeing the request key', async (t) => {
  const { call, db, meter } = await ledger(t)
  const key = randomUUID()
  assert.equal((await call('reserve', key, 30 * MICRO)).remaining, 2)
  const [{ deadline }] = await db.exec('SELECT deadline FROM credits')
  assert.ok(deadline > Date.now() && deadline <= Date.now() + 45000)
  await db.exec('UPDATE credits SET deadline = 1')
  assert.equal((await call('status')).remaining, 3)
  assert.equal((await call('reserve', key, MIN_HOLD)).reason, 'duplicate')
  await assert.rejects(call('settle', key, accepted), /Inactive credit hold/)
  await assert.rejects(call('settle', key, replace), /Inactive credit hold/)
  assert.deepEqual(await meter(), { starts: 1, cost: 30 * MICRO })
})

test('five rejected pairs block further inference while retaining all credits', async (t) => {
  const { call, meter } = await ledger(t)
  for (let n = 0; n < 5; n++) {
    const key = randomUUID()
    assert.ok((await call('reserve', key, 50 * MICRO)).ok)
    assert.ok((await call('settle', key, replace)).retry)
    assert.equal((await call('settle', key, { ...rejected, retry: true, measured: 2 * MICRO })).remaining, 3)
  }
  assert.equal((await call('reserve', randomUUID(), MIN_HOLD)).reason, 'safety_limit')
  const result = await call('status')
  assert.equal(result.remaining, 3)
  assert.equal(result.blocked, 'safety_limit')
  assert.deepEqual(await meter(), { starts: 10, cost: 45 * MICRO })
})

test('a temporary global pause clears when the actual cost arrives, including on rejection', async (t) => {
  const { call, db, meter } = await ledger(t)
  const key = randomUUID()
  const spent = DAILY_BUDGET - 50 * MICRO
  await db.exec('UPDATE meter SET cost = ?', spent)
  assert.equal((await call('reserve', key, 50 * MICRO)).blocked, 'global_limit')
  assert.equal((await call('reserve', randomUUID(), MIN_HOLD)).reason, 'global_limit')
  const refunded = await call('settle', key, rejected)
  assert.equal(refunded.blocked, undefined)
  assert.equal(refunded.remaining, 3)
  assert.deepEqual(await meter(), { starts: 1, cost: spent + 7 * MICRO })
  const second = randomUUID()
  assert.equal((await call('reserve', second, 50 * MICRO)).reason, 'budget_low')
  assert.ok((await call('reserve', second, MIN_HOLD)).ok)
})

test('the storage backstop applies to retries even when enough compute remains', async (t) => {
  const { call, db, meter } = await ledger(t)
  await db.exec('UPDATE meter SET starts = 7998')
  const key = randomUUID()
  await call('reserve', key, 50 * MICRO)
  const retry = await call('settle', key, replace)
  assert.equal(retry.retry, true)
  assert.equal(retry.blocked, 'global_limit')
  assert.equal((await call('settle', key, { ...accepted, retry: true })).remaining, 2)
  assert.deepEqual(await meter(), { starts: 8000, cost: 12 * MICRO })
  assert.equal((await call('reserve', randomUUID(), MIN_HOLD)).reason, 'global_limit')
})

test('overruns are fully charged and an unaffordable retry leaves the credit available', async (t) => {
  const { call, db, meter } = await ledger(t)
  const key = randomUUID()
  const spent = DAILY_BUDGET - 50 * MICRO
  await db.exec('UPDATE meter SET cost = ?', spent)
  await call('reserve', key, 50 * MICRO)
  const result = await call('settle', key, { ...replace, measured: 51 * MICRO })
  assert.equal(result.blocked, 'global_limit')
  assert.equal(result.retry, undefined)
  assert.equal(result.remaining, 3)
  assert.deepEqual(await meter(), { starts: 1, cost: DAILY_BUDGET + MICRO })
})

test('a pre-dispatch cancellation returns only the unused hold and keeps duplicate protection', async (t) => {
  const { call, meter } = await ledger(t)
  const key = randomUUID()
  await call('reserve', key, 50 * MICRO)
  await call('settle', key, replace)
  const skipped = { success: false, retry: true, measured: 'not_started' }
  assert.equal((await call('settle', key, skipped)).remaining, 3)
  assert.deepEqual(await meter(), { starts: 2, cost: 7 * MICRO })
  assert.equal((await call('reserve', key, MIN_HOLD)).reason, 'duplicate')
  const fresh = randomUUID()
  await call('reserve', fresh, 50 * MICRO)
  await assert.rejects(call('settle', fresh, { ...accepted, measured: 'not_started' }), /Invalid outcome/)
  await assert.rejects(call('settle', fresh, { ...replace, measured: 'not_started' }), /Invalid outcome/)
})

test('invalid costs, phase changes and missing meter fail closed', async (t) => {
  const { call, db, meter } = await ledger(t)
  for (const bad of [0, -1, 0.5, MAX_HOLD + 1, undefined, null])
    await assert.rejects(call('reserve', randomUUID(), bad), /Invalid hold/)
  const id = randomUUID()
  await call('reserve', id, 50 * MICRO)
  for (const bad of [0, -1, 0.5, DAILY_BUDGET + 1, undefined])
    await assert.rejects(call('settle', id, { ...accepted, measured: bad }), /Invalid outcome/)
  await assert.rejects(call('settle', id, { ...accepted, retry: true }), /Inactive credit hold/)
  await assert.rejects(call('settle', id, { ...accepted, nextHold: MIN_HOLD }), /Invalid outcome/)
  await assert.rejects(call('settle', id, { ...replace, nextHold: 0 }), /Invalid hold/)
  assert.deepEqual(await meter(), { starts: 1, cost: 50 * MICRO })
  await db.exec('DELETE FROM meter')
  await assert.rejects(call('reserve', randomUUID(), MIN_HOLD), /Unavailable daily meter/)
  await assert.rejects(call('status'), /Unavailable daily meter/)
})
