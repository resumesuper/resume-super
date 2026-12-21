import type { Action } from './actions.ts'
import { retryModel, rewriteModel } from './rewrite.ts'

// Integer millionths of a Neuron throughout the ledger. Rates are Neurons per
// million tokens, so multiplying them by token counts gives exactly these units.
// https://developers.cloudflare.com/workers-ai/platform/pricing/ (2026-12-21)
export const MICRO = 1_000_000
export const DAILY_BUDGET = 9_000 * MICRO
export const MIN_HOLD = 4 * MICRO
export const MAX_HOLD = 256 * MICRO
export const defaultModel = '@cf/ibm-granite/granite-4.0-h-micro'
const prices = {
  [defaultModel]: { input: 1542, output: 10158 },
  [rewriteModel]: { input: 31876, output: 50488 },
  [retryModel]: { input: 4119, output: 34868 },
}
export type Model = keyof typeof prices

// Include the schema and allow a token per serialized UTF-8 byte, another
// 256 for the chat template, and the full generation limit. This deliberately
// overestimates normal usage. Never accept a reservation from the client.
export function estimate(model: Model, input: Omit<Action, 'read'>) {
  const price = prices[model]
  const bytes = new TextEncoder().encode(JSON.stringify(input)).length
  const cost = (bytes + 256) * price.input + input.max_tokens * price.output
  if (!Number.isSafeInteger(cost) || cost <= 0 || cost > MAX_HOLD) throw new Error('Unpriced inference')
  return Math.max(MIN_HOLD, cost)
}

// Only consider provider metadata, never text the model or writer supplied.
// Keep the entire reservation on an unknown cost. A report above the hold
// must still debit the meter, even when it consumes the rest of the day.
export function measured(model: Model, result: unknown): number | null {
  if (!result || typeof result !== 'object' || !('usage' in result)) return null
  const usage = result.usage
  if (!usage || typeof usage !== 'object' || Array.isArray(usage)) return null
  if ('neurons' in usage) {
    const value = usage.neurons
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null
    return Math.min(DAILY_BUDGET, Math.ceil(value * MICRO))
  }
  // Bindings may supply only token counts. Reject partial records.
  if (!('prompt_tokens' in usage) || !('completion_tokens' in usage)) return null
  const { prompt_tokens: prompt, completion_tokens: completion } = usage
  if (
    typeof prompt !== 'number' ||
    !Number.isSafeInteger(prompt) ||
    prompt < 1 ||
    typeof completion !== 'number' ||
    !Number.isSafeInteger(completion) ||
    completion < 0 ||
    ('total_tokens' in usage && usage.total_tokens !== prompt + completion)
  )
    return null
  const price = prices[model]
  return Math.min(DAILY_BUDGET, prompt * price.input + completion * price.output)
}
