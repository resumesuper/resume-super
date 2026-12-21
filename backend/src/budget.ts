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

// Longer than the two bounded model calls. If the Worker vanishes, the
// credit becomes available automatically. The request ID stays spent.
const HOLD_MS = 45_000

function checkAccount(account: string) {
  if (typeof account !== 'string' || !/^[0-9a-f]{64}$/.test(account)) throw new Error('Invalid account key')
}
function requestKey(requestId: string) {
  if (!isRequestId(requestId)) throw new Error('Invalid request ID')
  return requestId.toLowerCase()
}

// One ledger per UTC day. No network calls happen inside a transaction.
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
      // Existing attempts predate refundable credits. A missing row or
      // NULL deadline counts as charged, zero as released and a future
      // deadline as held. Keep only counters and expiry times here.
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS credits (
        seq INTEGER PRIMARY KEY REFERENCES attempts(seq),
        deadline INTEGER,
        retry_no INTEGER UNIQUE
      )`)
    })
  }

  #usage(account: string, now: number, id: string | null = null): Usage {
    // Each request has at most one retry. Neither sequence ever shrinks.
    // Both MAX queries use indexes. The account index visits at most ten rows.
    return this.ctx.storage.sql
      .exec<Usage>(
        `SELECT COUNT(*) FILTER (WHERE deadline IS NULL) AS used,
          COUNT(*) FILTER (WHERE deadline > ?) AS pending,
          COUNT(*) FILTER (WHERE request_id = ?) AS duplicate,
          COUNT(*) FILTER (WHERE request_id = ? AND deadline > ? AND retry_no IS NULL) AS retryable,
          COUNT(*) + COUNT(retry_no) AS starts,
          (SELECT COALESCE(MAX(seq), 0) FROM attempts) +
          (SELECT COALESCE(MAX(retry_no), 0) FROM credits) AS total
        FROM attempts LEFT JOIN credits USING(seq) WHERE account = ?`,
        now,
        id,
        id,
        now,
        account,
      )
      .one()
  }

  status(account: string): Quota {
    checkAccount(account)
    const now = Date.now()
    const resetAt = resetFor(this.ctx.id.name, now)
    return quota(this.#usage(account, now), resetAt)
  }

  reserve(account: string, requestId: string): Reservation {
    return this.#start(account, requestId, false)
  }

  retry(account: string, requestId: string): Reservation {
    return this.#start(account, requestId, true)
  }

  #start(account: string, requestId: string, retry: boolean): Reservation {
    checkAccount(account)
    const id = requestKey(requestId)
    const storage = this.ctx.storage
    return storage.transactionSync(() => {
      const now = Date.now()
      const resetAt = resetFor(this.ctx.id.name, now)
      const result = decide(this.#usage(account, now, id), resetAt, retry)
      if (!result.ok) return result
      if (retry) {
        // The second start shares the existing hold and its deadline.
        const changed = storage.sql.exec(
          `UPDATE credits SET retry_no = (SELECT COALESCE(MAX(retry_no), 0) + 1 FROM credits)
           WHERE seq = (SELECT seq FROM attempts WHERE account = ? AND request_id = ?)
             AND deadline > ? AND retry_no IS NULL`,
          account,
          id,
          now,
        )
        // rowsWritten can include the retry_no index as well as the row.
        if (changed.rowsWritten === 0) throw new Error('Inactive credit hold')
      } else {
        const { seq } = storage.sql
          .exec<{ seq: number }>(
            'INSERT INTO attempts(account, request_id) VALUES (?, ?) RETURNING seq',
            account,
            id,
          )
          .one()
        storage.sql.exec('INSERT INTO credits(seq, deadline) VALUES (?, ?)', seq, now + HOLD_MS)
      }
      return result
    })
  }

  settle(account: string, requestId: string, success: boolean): Quota {
    checkAccount(account)
    const id = requestKey(requestId)
    if (typeof success !== 'boolean') throw new Error('Invalid outcome')
    const storage = this.ctx.storage
    return storage.transactionSync(() => {
      const now = Date.now()
      const resetAt = resetFor(this.ctx.id.name, now)
      const changed = storage.sql.exec(
        `UPDATE credits SET deadline = ?
         WHERE seq = (SELECT seq FROM attempts WHERE account = ? AND request_id = ?) AND deadline > ?`,
        success ? null : 0,
        account,
        id,
        now,
      )
      if (changed.rowsWritten === 0) throw new Error('Inactive credit hold')
      return quota(this.#usage(account, now), resetAt)
    })
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll()
  }
}
