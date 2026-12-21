// Replay the original 210 short postings with the same scoring criteria
// as measure-matches.mjs --blind. The earlier set is now a regression test.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const load = async (name) => (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { localRequirements } = await load('job-requirements')
const { negated } = await load('job-evidence')
const read = (suffix) => JSON.parse(readFileSync('tests/fixtures/job-blind-' + suffix + '.json', 'utf8'))
const { selectionHash, replies } = read('context')
const inputs = []

function measure(language) {
  const jobs = read(language)
  assert.equal(jobs.length, 105)
  let exact = 0
  let labels = 0
  let found = 0
  let wrong = 0
  let missed = 0
  let unavailable = 0
  for (const { id, posting, lines: examples, quote, level, best } of jobs) {
    // Take the default selection before looking up the target. Submission
    // instructions and negated requirements have no evidence picker.
    const rows = localRequirements(posting)
    const selected = rows.filter((r) => r.level !== 'instruction' && !negated(r.quote)).slice(0, 5)
    const requirements = selected.map((r) => r.quote)
    const reply = replies[inputs.length]
    inputs.push({ id, language, requirements, examples })
    assert.equal(reply.id, id)
    assert.ok(Number.isSafeInteger(reply.cost) && reply.cost >= 0)
    const { matches } = reply
    if (matches === null) {
      unavailable++
      continue
    }
    assert.equal(matches.length, selected.length)
    assert.ok(matches.every((n) => Number.isInteger(n) && n >= 0 && n <= examples.length))
    const target = rows.find((r) => r.quote === quote)
    const index = selected.indexOf(target)
    if (index < 0 && target) assert.ok(target.level === 'instruction' || negated(target.quote))
    const answer = matches[index] ? matches[index] - 1 : null
    if (target?.level === level) {
      labels++
      if (answer === best) exact++
    }
    if (answer === null) {
      if (best !== null) missed++
    } else if (answer === best) found++
    else wrong++
  }
  const accuracy = ((100 * exact) / jobs.length).toFixed(1) + '%'
  return { cases: jobs.length, labels, exact, accuracy, found, wrong, missed, unavailable }
}

const results = { English: measure('en'), Indonesian: measure('id') }
// A positional reply is meaningless if the selected inputs change.
assert.equal(inputs.length, replies.length)
assert.equal(createHash('sha256').update(JSON.stringify(inputs)).digest('hex'), selectionHash)
console.table(results)
console.log('Recorded Neurons including holds on failures', replies.reduce((s, r) => s + r.cost, 0) / 1e6)
