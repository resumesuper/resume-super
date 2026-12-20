import assert from 'node:assert/strict'
import { test } from 'node:test'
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

test('each account can reserve three attempts while the shared allowance lasts', () => {
  for (let used = 0; used < 3; used++) {
    const usage = { used, total: 12 + used, duplicate: 0 }
    assert.deepEqual(quota(usage, resetAt), { remaining: 3 - used, resetAt })
    assert.deepEqual(decide(usage, resetAt), { ok: true, remaining: 2 - used, resetAt })
  }
  assert.deepEqual(decide({ used: 3, total: 15, duplicate: 0 }, resetAt), {
    ok: false,
    reason: 'account_limit',
    remaining: 0,
    resetAt,
  })
})

test('the last of 800 shared attempts caps even a fresh account', () => {
  const usage = { used: 0, total: 799, duplicate: 0 }
  assert.deepEqual(quota(usage, resetAt), { remaining: 1, resetAt })
  assert.deepEqual(decide(usage, resetAt), { ok: true, remaining: 0, resetAt })
  for (const total of [800, 801]) {
    assert.deepEqual(decide({ ...usage, total }, resetAt), {
      ok: false,
      reason: 'global_limit',
      remaining: 0,
      resetAt,
    })
  }
})

test('a retry preserves the allowance even when either limit has been reached', () => {
  for (const [used, total, remaining] of [
    [1, 1, 2],
    [3, 42, 0],
    [1, 800, 0],
  ]) {
    assert.deepEqual(decide({ used, total, duplicate: 1 }, resetAt), {
      ok: false,
      reason: 'duplicate',
      remaining,
      resetAt,
    })
  }
})
