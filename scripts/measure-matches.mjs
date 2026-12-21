// Run from the repository root. This compares the two production paths on
// identical fictional examples using saved model replies, without a network.
// Keep the original labels fixed. Use fresh examples for new blind trials.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const load = async (name) => (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { example, rank } = await load('job-ranking')
const { localRequirements, reviewedRequirements } = await load('job-requirements')
const set = process.argv.includes('--field')
  ? 'field'
  : process.argv.includes('--audit')
    ? 'audit'
    : 'matching'
const size = set === 'matching' ? 110 : 105
const read = (name) => JSON.parse(readFileSync('tests/fixtures/job-' + set + '-' + name + '.json', 'utf8'))
const recordings = read('ai')
const replies = new Map(recordings.map((r) => [r.id, r.requirements]))
assert.equal(recordings.length, size * 2)
assert.equal(replies.size, size * 2)
for (const row of recordings) assert.ok(Number.isSafeInteger(row.cost) && row.cost >= 0)

function measure(language, assisted) {
  const cases = read(language)
  assert.equal(cases.length, size)
  assert.equal(new Set(cases.map((f) => f.id)).size, size)
  const supported = cases.filter((f) => f.best !== null).length
  if (set !== 'matching') {
    assert.equal(supported, 75)
    assert.equal(cases.filter((f) => f.level === 'instruction').length, 10)
    for (const slot of [0, 1, 2]) assert.equal(cases.filter((f) => f.best === slot).length, 25)
  }
  let labels = 0,
    exact = 0,
    correct = 0,
    wrong = 0,
    missed = 0,
    unavailable = 0,
    suggested = 0,
    needsCheck = 0,
    wrongFlagged = 0,
    quoted = 0
  for (const f of cases) {
    assert.equal(f.language, language)
    assert.ok(f.id.includes(language + '-'))
    assert.ok(['required', 'preferred', 'alternative', 'unclear', 'instruction'].includes(f.level))
    assert.ok(f.posting.includes(f.quote))
    assert.equal(f.lines.length, 3)
    assert.ok([null, 0, 1, 2].includes(f.best))
    if (f.level === 'instruction') assert.equal(f.best, null)
    const reply = replies.get(f.id)
    assert.notEqual(reply, undefined)
    if (reply) for (const r of reply) assert.ok(f.posting.includes(r.quote))
    if (assisted && !reply) unavailable++
    const rows = assisted
      ? reply
        ? reviewedRequirements(f.posting, reply)
        : []
      : localRequirements(f.posting)
    const row = rows.find((r) => r.quote === f.quote)
    if (row && !row.local) quoted++
    const top = row && rank(row, f.lines.map(example))[0]
    const result = top?.score > 0 ? top.i : null
    if (row?.level === f.level) {
      labels++
      if (result === f.best) exact++
    }
    if (result !== null) {
      suggested++
      if (top.uncertain) needsCheck++
      if (result === f.best) correct++
      else {
        wrong++
        if (top.uncertain) wrongFlagged++
      }
    } else if (f.best !== null) missed++
  }
  return {
    cases: cases.length,
    quoted,
    labels,
    exact,
    suggested,
    correct,
    wrong,
    missed,
    needsCheck,
    wrongFlagged,
    unavailable,
    accuracy: percent(exact, cases.length),
    precision: percent(correct, suggested),
    recall: percent(correct, supported),
  }
}

function percent(n, total) {
  return total ? ((n / total) * 100).toFixed(1) + '%' : '–'
}

console.log('Fixture set', set)
console.table({
  'English local': measure('en', false),
  'English assisted': measure('en', true),
  'Indonesian local': measure('id', false),
  'Indonesian assisted': measure('id', true),
})
console.log(
  'Recorded Neurons including conservative holds on failures',
  recordings.reduce((sum, r) => sum + r.cost, 0) / 1_000_000,
)
