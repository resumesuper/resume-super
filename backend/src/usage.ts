// One reservation buys one bounded model attempt, including timeouts and failures.
const ACCOUNT_LIMIT = 3
const SHARED_LIMIT = 800

export type Usage = { used: number; total: number; duplicate: number }
export type Quota = { remaining: number; resetAt: string }
export type Reservation = Quota &
  ({ ok: true } | { ok: false; reason: 'duplicate' | 'account_limit' | 'global_limit' })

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

export function quota({ used, total }: Usage, resetAt: string): Quota {
  const remaining = Math.max(0, Math.min(ACCOUNT_LIMIT - used, SHARED_LIMIT - total))
  return { remaining, resetAt }
}

export function decide(usage: Usage, resetAt: string): Reservation {
  const current = quota(usage, resetAt)
  if (usage.duplicate) return { ...current, ok: false, reason: 'duplicate' }
  if (usage.used >= ACCOUNT_LIMIT) return { ...current, ok: false, reason: 'account_limit' }
  if (usage.total >= SHARED_LIMIT) return { ...current, ok: false, reason: 'global_limit' }
  return { ok: true, remaining: current.remaining - 1, resetAt }
}
