import { DurableObject } from 'cloudflare:workers'
import { DAILY_BUDGET, MAX_HOLD } from './neurons.ts'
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

type Outcome = {
  retry: boolean
  success: boolean
  measured: number | null | 'not_started'
  nextHold?: number
}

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
      ctx.storage.transactionSync(() => {
        const sql = ctx.storage.sql
        sql.exec(`CREATE TABLE IF NOT EXISTS credits (
          seq INTEGER PRIMARY KEY REFERENCES attempts(seq),
          deadline INTEGER,
          retry_no INTEGER UNIQUE,
          reserved INTEGER NOT NULL DEFAULT 0
        )`)
        if (
          !sql
            .exec('PRAGMA table_info(credits)')
            .toArray()
            .some((column) => column.name === 'reserved')
        ) {
          sql.exec('ALTER TABLE credits ADD COLUMN reserved INTEGER NOT NULL DEFAULT 0')
        }
        // One aggregate avoids scanning the whole day on every request.
        // Older versions counted starts but did not record their cost.
        sql.exec(`CREATE TABLE IF NOT EXISTS meter (
          id INTEGER PRIMARY KEY CHECK(id = 1),
          starts INTEGER NOT NULL CHECK(starts >= 0),
          cost INTEGER NOT NULL CHECK(cost >= 0)
        )`)
        if (!sql.exec('SELECT 1 FROM meter WHERE id = 1').toArray().length) {
          sql.exec(
            `INSERT INTO meter (id, starts, cost) SELECT 1, n, n * ? FROM
            (SELECT (SELECT COUNT(*) FROM attempts) + (SELECT COUNT(retry_no) FROM credits) AS n)`,
            MAX_HOLD,
          )
        }
      })
    })
  }

  #usage(account: string, now: number, id: string | null = null): Usage {
    // Only visit this account's rows (at most ten) and the daily aggregate.
    return this.ctx.storage.sql
      .exec<Usage>(
        `SELECT COUNT(*) FILTER (WHERE deadline IS NULL) AS used,
          COUNT(*) FILTER (WHERE deadline > ?) AS pending,
          COUNT(*) FILTER (WHERE request_id = ?) AS duplicate,
          COUNT(*) FILTER (WHERE request_id = ? AND deadline > ? AND retry_no IS NULL) AS retryable,
          COUNT(*) + COUNT(retry_no) AS starts,
          (SELECT starts FROM meter WHERE id = 1) AS total,
          (SELECT cost FROM meter WHERE id = 1) AS cost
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

  reserve(account: string, requestId: string, hold: number): Reservation {
    checkAccount(account)
    const id = requestKey(requestId)
    const storage = this.ctx.storage
    return storage.transactionSync(() => {
      const now = Date.now()
      const resetAt = resetFor(this.ctx.id.name, now)
      const result = decide(this.#usage(account, now, id), resetAt, hold)
      if (!result.ok) return result
      const { seq } = storage.sql
        .exec<{ seq: number }>(
          'INSERT INTO attempts(account, request_id) VALUES (?, ?) RETURNING seq',
          account,
          id,
        )
        .one()
      storage.sql.exec(
        'INSERT INTO credits(seq, deadline, reserved) VALUES (?, ?, ?)',
        seq,
        now + HOLD_MS,
        hold,
      )
      storage.sql.exec('UPDATE meter SET starts = starts + 1, cost = cost + ? WHERE id = 1', hold)
      return result
    })
  }

  // Reconcile the completed call and, only for a rejected primary, authorize
  // one replacement atomically. The phase check prevents a repeated settlement
  // from releasing a retry's reservation. Lost calls keep their full cost.
  settle(account: string, requestId: string, outcome: Outcome): Quota & { retry?: true } {
    checkAccount(account)
    const id = requestKey(requestId)
    const { success, retry, measured, nextHold } = outcome
    if (
      typeof success !== 'boolean' ||
      typeof retry !== 'boolean' ||
      (measured === 'not_started'
        ? success || nextHold !== undefined
        : measured !== null &&
          (!Number.isSafeInteger(measured) || measured <= 0 || measured > DAILY_BUDGET)) ||
      (nextHold !== undefined && (retry || success))
    )
      throw new Error('Invalid outcome')
    const storage = this.ctx.storage
    return storage.transactionSync(() => {
      const now = Date.now()
      const resetAt = resetFor(this.ctx.id.name, now)
      const [active] = storage.sql
        .exec<{ seq: number; reserved: number }>(
          `SELECT seq, reserved FROM attempts JOIN credits USING(seq)
          WHERE account = ? AND request_id = ? AND deadline > ?
          AND (retry_no IS NOT NULL) = ? AND reserved > 0`,
          account,
          id,
          now,
          Number(retry),
        )
        .toArray()
      if (!active) throw new Error('Inactive credit hold')
      const usage = this.#usage(account, now, id)
      const cost = measured === 'not_started' ? 0 : (measured ?? active.reserved)
      const delta = cost - active.reserved
      usage.cost += delta
      if (nextHold !== undefined) {
        const replacement = decide(usage, resetAt, nextHold, true)
        if (replacement.ok) {
          storage.sql.exec(
            'UPDATE credits SET reserved = ?, retry_no = ? WHERE seq = ?',
            nextHold,
            usage.total + 1,
            active.seq,
          )
          storage.sql.exec(
            'UPDATE meter SET starts = starts + 1, cost = cost + ? WHERE id = 1',
            delta + nextHold,
          )
          const { ok: _, ...balance } = replacement
          return { ...balance, retry: true as const }
        }
      }
      storage.sql.exec(
        'UPDATE credits SET deadline = ?, reserved = 0 WHERE seq = ?',
        success ? null : 0,
        active.seq,
      )
      if (delta !== 0) storage.sql.exec('UPDATE meter SET cost = cost + ? WHERE id = 1', delta)
      return quota({ ...usage, used: usage.used + Number(success), pending: usage.pending - 1 }, resetAt)
    })
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll()
  }
}
