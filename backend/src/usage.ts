import { DAILY_BUDGET, MAX_HOLD, MIN_HOLD } from './neurons.ts'

// A validated result consumes a credit. Every model start, including a retry
// or a rejected answer, counts against the separate cost controls.
const CREDITS = 3
const ACCOUNT_STARTS = 10
// A backstop for exceptionally cheap calls. At most ~11 SQLite row writes
// per start including indexes, settlement and the previous day's cleanup.
// The Free allowance is 100,000 writes a day. Rewrites hit the cost cap first.
const STORAGE_STARTS = 8_000

type Blocked = 'safety_limit' | 'global_limit'
export type Usage = {
  used: number
  pending: number
  starts: number
  total: number
  cost: number
  duplicate: number
  retryable: number
}
export type Quota = { remaining: number; resetAt: string; pending?: number; blocked?: Blocked }
export type Reservation = Quota &
  ({ ok: true } | { ok: false; reason: 'duplicate' | 'account_limit' | 'budget_low' | Blocked })

export function isRequestId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  )
}

export function budgetDay(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10)
}

// A queued RPC can arrive after midnight. Never charge yesterday's budget.
export function resetFor(day: string | undefined, now = Date.now()): string {
  if (day !== budgetDay(now)) throw new Error('Inactive budget day')
  const reset = new Date(now)
  reset.setUTCHours(24, 0, 0, 0)
  return reset.toISOString()
}

export function quota({ used, pending, starts, total, cost }: Usage, resetAt: string): Quota {
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(cost) || cost < 0)
    throw new Error('Unavailable daily meter')
  const result: Quota = { remaining: Math.max(0, CREDITS - used - pending), resetAt }
  if (pending) result.pending = pending
  if (cost + MIN_HOLD > DAILY_BUDGET || total >= STORAGE_STARTS) result.blocked = 'global_limit'
  else if (starts >= ACCOUNT_STARTS) result.blocked = 'safety_limit'
  return result
}

export function decide(usage: Usage, resetAt: string, hold: number, retry = false): Reservation {
  if (!Number.isSafeInteger(hold) || hold < MIN_HOLD || hold > MAX_HOLD) throw new Error('Invalid hold')
  const current = quota(usage, resetAt)
  if (retry ? !usage.retryable : usage.duplicate) return { ...current, ok: false, reason: 'duplicate' }
  if (!retry && !current.remaining) return { ...current, ok: false, reason: 'account_limit' }
  if (current.blocked) return { ...current, ok: false, reason: current.blocked }
  // A long rewrite might not fit while a smaller coaching request still can.
  if (usage.cost + hold > DAILY_BUDGET) return { ...current, ok: false, reason: 'budget_low' }
  const next = {
    ...usage,
    pending: usage.pending + (retry ? 0 : 1),
    starts: usage.starts + 1,
    total: usage.total + 1,
    cost: usage.cost + hold,
  }
  return { ok: true, ...quota(next, resetAt) }
}
