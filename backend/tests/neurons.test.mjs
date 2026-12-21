import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prepareAction } from '../src/actions.ts'
import { DAILY_BUDGET, MAX_HOLD, MICRO, MIN_HOLD, defaultModel, estimate, measured } from '../src/neurons.ts'
import { retryInput, retryModel, rewriteModel } from '../src/rewrite.ts'
import { cases } from './quality-fixtures.mjs'
import { evaluation } from './rewrite-evaluation.mjs'
import { validation } from './rewrite-validation.mjs'
import { audit } from './rewrite-audit.mjs'
import { blind } from './rewrite-blind.mjs'

test('charge positive provider usage in millionths rounded up, including rejected output', () => {
  assert.equal(DAILY_BUDGET, 9000 * MICRO)
  const usage = { neurons: 0.46417418122291565 }
  assert.equal(measured(defaultModel, { usage, response: 'invalid' }), 464175)
  assert.equal(measured(rewriteModel, { usage: { neurons: 6.301176071166992 } }), 6301177)
  assert.equal(measured(retryModel, { usage: { neurons: 1.125 } }), 1125000)
  assert.equal(measured(retryModel, { usage: { neurons: 1e-8 } }), 1)
  assert.equal(measured(defaultModel, { usage: { neurons: 13000 } }), DAILY_BUDGET)
})

test('complete provider token counts have a distinct exact rate per model', () => {
  const usage = { prompt_tokens: 150, completion_tokens: 27, total_tokens: 177 }
  for (const [model, input, output] of [
    [defaultModel, 1542, 10158],
    [rewriteModel, 31876, 50488],
    [retryModel, 4119, 34868],
  ]) {
    assert.equal(measured(model, { usage }), input * 150 + output * 27)
    assert.equal(measured(model, { usage: { prompt_tokens: 150, completion_tokens: 0 } }), input * 150)
    assert.equal(measured(model, { usage: { ...usage, neurons: 2.5 } }), 2500000)
  }
})

test('unreported or malformed cost never releases a reservation', () => {
  for (const usage of [
    undefined,
    null,
    1,
    '10',
    [],
    {},
    { prompt_tokens: 13 },
    { completion_tokens: 14 },
    { prompt_tokens: 13, completion_tokens: -1 },
    { prompt_tokens: 13, completion_tokens: 1.75 },
    { prompt_tokens: 0, completion_tokens: 1 },
    { prompt_tokens: 13, completion_tokens: 1, total_tokens: 17 },
    ...[NaN, Infinity, 0, -0.1, null, '5', true, {}, [2]].map((neurons) => ({
      neurons,
      prompt_tokens: 3,
      completion_tokens: 4,
    })),
  ])
    assert.equal(measured(defaultModel, { usage }), null)
  assert.equal(measured(defaultModel, { response: { usage: { neurons: 0.1 } } }), null)
  assert.equal(
    measured(defaultModel, { choices: [{ message: { content: '{"usage":{"neurons":0.1}}' } }] }),
    null,
  )
})

test('quotes include the serialized UTF-8 input, a template margin and the entire output limit', () => {
  const build = (bullet) => {
    const { read, ...input } = prepareAction('/v1/rewrite', {
      language: 'en',
      bullet,
      requirement: '',
      consent: true,
    })
    return input
  }
  const simple = build('I helped at a cafe.')
  const accented = build('I helped at a café.')
  const quote = estimate(rewriteModel, simple)
  const bytes = Buffer.byteLength(JSON.stringify(simple))
  assert.equal(quote, (bytes + 256) * 31876 + simple.max_tokens * 50488)
  assert.equal(estimate(rewriteModel, accented) - quote, 31876)
  assert.throws(() => estimate(rewriteModel, { ...simple, max_tokens: 1_000_000 }))
  assert.throws(() => estimate('unsupported', simple))
  const longest = build(('長'.repeat(125) + ' ').repeat(4) + '長'.repeat(96))
  assert.ok(estimate(rewriteModel, longest) > quote)
  assert.ok(estimate(rewriteModel, longest) < MAX_HOLD)
})

test('all 192 fictional requests and fallback prompts fit and are priced independently', () => {
  for (const item of [...cases, ...evaluation, ...validation, ...audit, ...blind]) {
    const { read, ...input } = prepareAction('/v1/rewrite', { ...item, retry: true })
    const primary = estimate(rewriteModel, input)
    const fallback = estimate(retryModel, retryInput(input, item.language))
    assert.ok(primary <= MAX_HOLD && primary > fallback && fallback >= MIN_HOLD)
  }
})
