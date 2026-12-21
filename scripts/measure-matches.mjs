// Run from the repository root with node scripts/measure-matches.mjs.
// The first run of this set was held out from development. Keep its labels
// fixed, and prepare a fresh sample for a future independent evaluation.
import { readFileSync } from 'node:fs'
import { runnerImport } from 'vite'

const load = async (name) => (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { localRequirements, roles } = await load('job-requirements')
const { terms } = await load('job-terms')
const { evidenceKeys, evidenceScore, negated } = await load('job-evidence')
const cases = JSON.parse(readFileSync('tests/fixtures/job-tailoring-holdout.json', 'utf8'))

function suggest(row, lines) {
  if (row.level === 'instruction' || negated(row.quote)) return null
  const query = evidenceKeys(row.quote, true, terms)
  const scores = lines.map((line) => evidenceScore(query, evidenceKeys(line, false, terms)))
  const best = Math.max(...scores)
  return best > 0 ? scores.indexOf(best) : null
}

function measure(language) {
  const sample = cases.filter((f) => f.language === language)
  let labels = 0,
    exact = 0,
    correct = 0,
    wrong = 0,
    missed = 0
  for (const f of sample) {
    const text = f.role ? roles(f.posting).find((r) => r.name === f.role)?.text : f.posting
    const row = localRequirements(text ?? '').find((r) => r.quote === f.quote)
    const result = row ? suggest(row, f.lines) : null
    if (row?.level === f.level) {
      labels++
      if (result === f.best) exact++
    }
    if (result === null) {
      if (f.best !== null) missed++
    } else if (result === f.best) correct++
    else wrong++
  }
  return { cases: sample.length, labels, exact, correct, wrong, missed }
}

console.table({ English: measure('en'), Indonesian: measure('id') })
