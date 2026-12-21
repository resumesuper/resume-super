// Run from the project root. Both paths receive the same four reviewed
// tasks and six fictional bullets. No account or model call is needed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const load = async (name) => (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { example, rank } = await load('job-ranking')
const { localRequirements } = await load('job-requirements')
const development = process.argv.includes('--development')
const path = development ? 'job-context-development' : 'job-context'
const cases = JSON.parse(readFileSync('tests/fixtures/' + path + '.json', 'utf8'))

function checkLines(lines, count, min, max) {
  assert.ok(Array.isArray(lines) && lines.length === count && new Set(lines).size === count)
  for (const text of lines) {
    assert.ok(typeof text === 'string' && text.length >= min && text.length <= max)
    assert.ok(text === text.trim() && !/[\r\n\u2028\u2029]/.test(text))
  }
}

assert.ok(Array.isArray(cases) && cases.length === 24)
assert.equal(new Set(cases.map((row) => row.id)).size, 24)
for (const { id, language, cross, requirements, examples, expected, matches, cost } of cases) {
  assert.ok(['en', 'id'].includes(language) && typeof cross === 'boolean')
  assert.match(id, /^(?:context|final)-(en|id)-(0[1-9]|1[0-2])$/)
  assert.equal(id.split('-')[1], language)
  checkLines(requirements, 4, 20, 125)
  checkLines(examples, 6, 28, 150)
  assert.ok(Buffer.byteLength(JSON.stringify({ requirements, examples })) <= 3600)
  assert.ok(Number.isSafeInteger(cost) && cost >= 0)
  for (const ids of matches === null ? [expected] : [expected, matches]) {
    assert.ok(Array.isArray(ids) && ids.length === requirements.length)
    assert.ok(ids.every((n) => Number.isInteger(n) && n >= 0 && n <= examples.length))
  }
  const supported = expected.filter(Boolean)
  assert.equal(new Set(supported).size, supported.length)
}
for (const language of ['en', 'id']) {
  const rows = cases.filter((row) => row.language === language)
  assert.equal(rows.length, 12)
  assert.equal(rows.filter((row) => row.cross).length, 4)
  assert.equal(rows.flatMap((row) => row.expected).filter((n) => !n).length, 12)
  for (let i = 1; i <= 6; i++) assert.equal(rows.filter((row) => row.expected.includes(i)).length, 6)
}

function localDecisions({ requirements, examples }) {
  const bullets = examples.map(example)
  return requirements.map((quote) => {
    // The writer already selected this duty. Extraction and priority are
    // outside this trial, so an instruction label must not suppress ranking.
    const level = localRequirements(quote).find((row) => row.quote === quote)?.level
    const task = { quote, level: !level || level === 'instruction' ? 'unclear' : level }
    const top = rank(task, bullets)[0]
    return top.score > 0 ? top.i + 1 : 0
  })
}

function score(rows, key) {
  let supported = 0
  let found = 0
  let skipped = 0
  let wrongLine = 0
  let falsePositive = 0
  let missed = 0
  let unavailable = 0
  for (const row of rows) {
    for (const [i, expected] of row.expected.entries()) {
      if (expected) supported++
      // A missing model reply earns zero even for tasks without evidence.
      if (row[key] === null) {
        unavailable++
        continue
      }
      const answer = row[key][i]
      if (expected === answer) {
        if (expected) found++
        else skipped++
      } else if (!expected) falsePositive++
      else if (!answer) missed++
      else wrongLine++
    }
  }
  const tasks = rows.length * 4
  const correct = found + skipped
  return {
    tasks,
    correct,
    accuracy: ((100 * correct) / tasks).toFixed(1) + '%',
    supported: found + '/' + supported,
    gaps: skipped + '/' + (tasks - supported),
    wrongLine,
    falsePositive,
    missed,
    unavailable,
  }
}

const evaluated = cases.map((row) => ({ ...row, local: localDecisions(row) }))
const results = {}
function compare(label, rows) {
  results[label + ' local'] = score(rows, 'local')
  results[label + ' AI'] = score(rows, 'matches')
}
compare('All', evaluated)
for (const language of ['en', 'id']) {
  const rows = evaluated.filter((row) => row.language === language)
  compare(language, rows)
  compare(
    language + ' same',
    rows.filter((row) => !row.cross),
  )
  compare(
    language + ' cross',
    rows.filter((row) => row.cross),
  )
}
console.log('Supported and gaps show correct decisions out of all tasks of that kind.')
console.table(results)
console.log('Unavailable responses', cases.filter((row) => row.matches === null).length, 'of', cases.length)
console.log('Recorded Neurons', cases.reduce((sum, row) => sum + row.cost, 0) / 1_000_000)
