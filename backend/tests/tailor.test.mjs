import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { prepareAction } from '../src/actions.ts'
import { DAILY_BUDGET, MAX_HOLD, estimate } from '../src/neurons.ts'
import { rewriteModel } from '../src/rewrite.ts'
import { credential, ledgerFor, meter, sandbox } from './worker-fixture.mjs'

const path = '/v1/tailor'
const fields = {
  language: 'id',
  consent: true,
  requirements: ['Menyiapkan jadwal kerja.', 'Mewawancarai pelamar.'],
  examples: ['Printed a roster prepared by the manager.', 'Created shift schedules for eight cashiers.'],
}
const request = { path, data: JSON.stringify(fields) }
const first = { task: '1', line: '2', verdict: 'direct' }
const second = { task: '2', line: '1', verdict: 'related_only' }
const reply = JSON.stringify([second, first])

test('tailoring accepts only a bounded selection of reviewed lines with explicit consent', () => {
  for (const invalid of [
    null,
    [fields],
    Object.create(fields),
    { ...fields, language: 'fr' },
    { ...fields, consent: 'true' },
    { ...fields, consent: false },
    { ...fields, resume: { name: 'Someone' } },
    { ...fields, retry: true },
    { ...fields, requirements: Array.from({ length: 6 }, (_, i) => 'Job ' + i) },
    { ...fields, examples: Array.from({ length: 13 }, (_, i) => 'Line ' + i) },
  ])
    assert.equal(prepareAction(path, invalid), null)

  const full = 'Read '.repeat(60).trim() + '.'
  for (const key of ['examples', 'requirements']) {
    assert.ok(prepareAction(path, { ...fields, [key]: [full] }))
    for (const bad of [
      undefined,
      null,
      'Unreviewed text',
      [],
      ['Read orders.', 'Read orders.'],
      [null],
      [{ text: 'Read orders.' }],
      [''],
      [' Read orders.'],
      ['Read orders. '],
      [full + '.'],
      ['Read orders.\nPrivate notes.'],
      ['Read orders.\rPrivate notes.'],
      ['Read orders.\u0000'],
      ['Contact me at demo@example.org'],
      ['Call +62 812 1234 5678'],
      ['See https://example.org'],
      ['See www.example.org'],
      ['Read <b>orders</b>.'],
    ])
      assert.equal(prepareAction(path, { ...fields, [key]: bad }), null, key + ' ' + JSON.stringify(bad))
  }
})

test('the largest reviewed selection fits the reservation and can select the last line', () => {
  const requirements = Array.from({ length: 5 }, (_, i) => 'Count inventory in aisle ' + (i + 1))
  const examples = Array.from(
    { length: 12 },
    (_, i) => 'Claim ' + (i + 1) + ' ' + 'café '.repeat(44) + 'approved',
  )
  const bytes = () => Buffer.byteLength(JSON.stringify({ requirements, examples }))
  examples[0] += 'a'.repeat(3600 - bytes())
  assert.equal(bytes(), 3600)
  const value = { ...fields, requirements, examples, language: 'en' }
  const { read, ...input } = prepareAction(path, value)
  const hold = estimate(rewriteModel, input)
  assert.ok(hold > 0 && hold <= MAX_HOLD)
  const gaps = requirements.map((_, i) => ({ task: String(i + 1), line: '0', verdict: 'unrelated' }))
  assert.deepEqual(read({ response: JSON.stringify(gaps) }), { matches: [0, 0, 0, 0, 0] })
  const last = { task: '5', line: '12', verdict: 'direct' }
  const response = JSON.stringify([...gaps.slice(0, 4), last])
  assert.deepEqual(read({ response }), { matches: [0, 0, 0, 0, 12] })
  examples[0] += 'é'
  assert.equal(prepareAction(path, value), null)
})

test('tailoring resolves IDs in job order and rejects partial, ambiguous or unsolicited output', () => {
  const action = prepareAction(path, fields)
  assert.deepEqual(action.read({ response: reply }), { matches: [2, 0] })
  for (const verdict of ['related_only', 'unrelated']) {
    for (const line of ['0', '1', '2']) {
      const response = JSON.stringify([first, { ...second, line, verdict }])
      assert.deepEqual(action.read({ response }), { matches: [2, 0] })
    }
  }
  for (const invalid of [
    [],
    [first],
    [first, first],
    [first, second, second],
    [first, null],
    [first, { task: '2', line: '1' }],
    [first, { ...second, verdict: 'possible' }],
    [first, { ...second, verdict: ['direct'] }],
    [{ ...first, line: '0' }, second],
    [first, { ...second, task: '3' }],
    [first, { ...second, task: '0' }],
    [first, { ...second, task: 2 }],
    [first, { ...second, line: 0 }],
    [first, { ...second, line: '3' }],
    [first, { ...second, line: '01' }],
    [first, { ...second, line: '-1' }],
    [first, { ...second, line: 'constructor' }],
    [first, { ...second, text: 'Invented claim' }],
    { matches: [2, 0] },
  ])
    assert.equal(action.read({ response: JSON.stringify(invalid) }), null)
  const message = { role: 'assistant', content: reply }
  const choices = [{ finish_reason: 'stop', message }]
  const response = [second, first]
  assert.deepEqual(action.read({ response }), { matches: [2, 0] })
  assert.deepEqual(action.read({ response, choices }), { matches: [2, 0] })
  assert.equal(action.read({ response: [second, { ...first, line: '1' }], choices }), null)
  assert.equal(action.read({ response, tool_calls: [] }), null)
  assert.equal(action.read({ response, choices: [{ finish_reason: 'length', message }] }), null)
  assert.equal(action.read({ choices: [{ finish_reason: 'length', message }] }), null)
  assert.equal(action.read({ response: reply, tool_calls: [] }), null)
  assert.equal(action.read({ response: reply + ' Extra explanation' }), null)
})

test('only a signed, consented comparison reaches AI and shares credits with other tools', async (t) => {
  const { send, status, calls, outputs, usages, mf } = await sandbox(t)
  const token = await credential('fictional-tailor')
  const headers = { 'Idempotency-Key': randomUUID() }
  assert.equal((await send(null, request)).status, 401)
  assert.equal((await send(await credential('other', 'wrong-app'), request)).status, 401)
  const cross = await send(token, { ...request, headers: { Origin: 'https://unrelated.invalid' } })
  assert.equal(cross.status, 403)
  for (const data of [
    JSON.stringify({ ...fields, consent: undefined }),
    JSON.stringify({ ...fields, consent: false }),
    JSON.stringify({ ...fields, retry: true }),
    JSON.stringify({ ...fields, email: 'private@example.org' }),
    request.data.padEnd(8193),
  ])
    assert.equal((await send(token, { path, headers, data })).status, 400)
  assert.equal((await status(token)).data.remaining, 3)
  assert.equal(calls.length, 0)

  outputs.push(reply)
  usages.push({ neurons: 2.25 })
  const result = await send(token, { path, headers, data: request.data.padEnd(8192) })
  assert.equal(result.status, 200)
  assert.deepEqual(result.data, { matches: [2, 0], remaining: 2, resetAt: result.data.resetAt })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].timed, true)
  const prompt = JSON.stringify(calls[0].input.messages)
  for (const line of [...fields.requirements, ...fields.examples]) assert.ok(prompt.includes(line))
  assert.doesNotMatch(prompt, /fictional-tailor|Bearer|googleusercontent|private@example/)
  assert.ok(!prompt.includes(headers['Idempotency-Key']))
  const ledger = await ledgerFor(mf)
  assert.deepEqual(await meter(ledger), { starts: 1, cost: 2_250_000 })
  const attempts = await ledger.exec('SELECT * FROM attempts')
  assert.equal(attempts.length, 1)
  assert.deepEqual(Object.keys(attempts[0]).sort(), ['account', 'request_id', 'seq'])
  assert.match(attempts[0].account, /^[a-f0-9]{64}$/)
  assert.equal(attempts[0].request_id, headers['Idempotency-Key'])
  const credits = await ledger.exec('SELECT * FROM credits')
  assert.deepEqual(credits, [{ seq: attempts[0].seq, deadline: null, retry_no: null, reserved: 0 }])

  assert.equal((await send(token, { ...request, headers })).status, 409)
  assert.equal((await send(token, { headers })).status, 409)
  assert.equal((await send(token)).data.remaining, 1)
  assert.equal((await send(token)).data.remaining, 0)
  assert.equal((await send(token, request)).data.error, 'account_limit')
  assert.equal(calls.length, 3)
})

test('rejected matches never retry or spend a credit but still count toward cost and abuse limits', async (t) => {
  const { send, outputs, usages, calls, mf } = await sandbox(t)
  const token = await credential('invalid-tailor')
  for (let start = 1; start <= 10; start++) {
    outputs.push(JSON.stringify([first, { ...second, text: 'Untrusted detail' }]))
    usages.push({ neurons: 1.25 })
    const headers = { 'Idempotency-Key': randomUUID() }
    const result = await send(token, { ...request, headers })
    assert.equal(result.status, 503)
    assert.equal(result.data.error, 'ai_unavailable')
    assert.equal(result.data.remaining, 3)
    assert.equal(result.data.blocked, start === 10 ? 'safety_limit' : undefined)
    assert.doesNotMatch(JSON.stringify(result.data), /Untrusted detail|Printed|pelamar|matches/)
    assert.equal((await send(token, { ...request, headers })).status, 409)
    assert.equal(calls.length, start)
  }
  assert.equal((await send(token, request)).data.error, 'safety_limit')
  assert.deepEqual(await meter(await ledgerFor(mf)), { starts: 10, cost: 12_500_000 })
})

test('a provider outage keeps its full cost reservation and the shared limit stops further calls', async (t) => {
  const { send, outputs, calls, mf } = await sandbox(t)
  const token = await credential('tailor-outage')
  outputs.push(null)
  const result = await send(token, request)
  assert.equal(result.status, 503)
  assert.equal(result.data.remaining, 3)
  assert.equal(calls.length, 1)
  const ledger = await ledgerFor(mf)
  const cost = estimate(calls[0].model, calls[0].input)
  assert.deepEqual(await meter(ledger), { starts: 1, cost })
  await ledger.exec('UPDATE meter SET cost = ? WHERE id = 1', DAILY_BUDGET)
  const denied = await send(token, request)
  assert.equal(denied.status, 429)
  assert.equal(denied.data.error, 'global_limit')
  assert.equal(denied.data.remaining, 3)
  assert.equal(calls.length, 1)
})
