// A validated result consumes a credit. Every model start, including a retry
// or a rejected answer, counts against the separate cost controls.
const CREDITS = 3
const ACCOUNT_STARTS = 10
const SHARED_STARTS = 800

type Blocked = 'safety_limit' | 'global_limit'
export type Usage = {
  used: number
  pending: number
  starts: number
  total: number
  duplicate: number
  retryable: number
}
export type Quota = { remaining: number; resetAt: string; pending?: number; blocked?: Blocked }
export type Reservation = Quota &
  ({ ok: true } | { ok: false; reason: 'duplicate' | 'account_limit' | Blocked })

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

export function quota({ used, pending, starts, total }: Usage, resetAt: string): Quota {
  const result: Quota = { remaining: Math.max(0, CREDITS - used - pending), resetAt }
  if (pending) result.pending = pending
  if (total >= SHARED_STARTS) result.blocked = 'global_limit'
  else if (starts >= ACCOUNT_STARTS) result.blocked = 'safety_limit'
  return result
}

export function decide(usage: Usage, resetAt: string, retry = false): Reservation {
  const current = quota(usage, resetAt)
  if (retry ? !usage.retryable : usage.duplicate) return { ...current, ok: false, reason: 'duplicate' }
  if (!retry && !current.remaining) return { ...current, ok: false, reason: 'account_limit' }
  if (current.blocked) return { ...current, ok: false, reason: current.blocked }
  const next = {
    ...usage,
    pending: usage.pending + (retry ? 0 : 1),
    starts: usage.starts + 1,
    total: usage.total + 1,
  }
  return { ok: true, ...quota(next, resetAt) }
}
