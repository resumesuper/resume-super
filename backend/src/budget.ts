import { DurableObject } from 'cloudflare:workers'
import {
  budgetDay,
  decide,
  isRequestId,
  quota,
  resetFor,
  type Quota,
  type Reservation,
  type Usage,
} from './usage.ts'

// The coordination boundary is one UTC day's shared allowance. Model calls
// happen outside this object, after the reservation commits.
export class DailyBudget extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    void ctx.blockConcurrencyWhile(async () => {
      // A cold start for the cleanup alarm must not recreate expired data.
      const now = Date.now()
      if (ctx.id.name !== budgetDay(now)) return
      if ((await ctx.storage.getAlarm()) === null) {
        await ctx.storage.setAlarm(Date.parse(resetFor(ctx.id.name, now)))
      }
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS attempts (
        seq INTEGER PRIMARY KEY,
        account TEXT NOT NULL,
        request_id TEXT NOT NULL,
        UNIQUE(account, request_id)
      )`)
    })
  }

  #usage(account: string, requestId: string | null): Usage {
    if (typeof account !== 'string' || !/^[0-9a-f]{64}$/.test(account)) throw new Error('Invalid account key')
    // Rows are append-only. MAX(seq) uses the primary key, and the count and
    // duplicate check visit at most three entries in the account index.
    return this.ctx.storage.sql
      .exec<Usage>(
        `SELECT COUNT(*) AS used, COALESCE(MAX(request_id = ?), 0) AS duplicate,
          (SELECT COALESCE(MAX(seq), 0) FROM attempts) AS total
        FROM attempts WHERE account = ?`,
        requestId,
        account,
      )
      .one()
  }

  status(account: string): Quota {
    const resetAt = resetFor(this.ctx.id.name)
    return quota(this.#usage(account, null), resetAt)
  }

  reserve(account: string, requestId: string): Reservation {
    if (!isRequestId(requestId)) throw new Error('Invalid request ID')
    const id = requestId.toLowerCase()
    const storage = this.ctx.storage
    return storage.transactionSync(() => {
      const resetAt = resetFor(this.ctx.id.name)
      const result = decide(this.#usage(account, id), resetAt)
      if (result.ok) storage.sql.exec('INSERT INTO attempts(account, request_id) VALUES (?, ?)', account, id)
      return result
    })
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll()
  }
}
