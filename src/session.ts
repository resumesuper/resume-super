import type { Resume } from './model'
import { ConflictError, type Draft, saveDraft, setActive } from './storage'

export type SaveState = 'sample' | 'saving' | 'saved' | 'conflict' | 'failed'

// One writer owns the draft revision. A save always snapshots data so later
// keystrokes cannot mutate an in-flight write, or be replaced by its result.
export class Session {
  private current?: Draft
  get draft() {
    if (!this.current) throw new Error('No open resume')
    return this.current
  }

  detach() {
    if (this.writing) throw new Error('A save is still running')
    clearTimeout(this.timer)
    this.dirty = false
    this.current = undefined
    this.state = 'sample'
  }

  state: SaveState = 'sample'
  private timer = 0
  private writing?: Promise<void>
  private dirty = false

  constructor(private onState: (state: SaveState) => void) {}

  private report(state: SaveState) {
    this.state = state
    this.onState(state)
  }

  attach(doc: Draft) {
    if (this.writing) throw new Error('A save is still running')
    clearTimeout(this.timer)
    this.current = doc
    this.dirty = !doc.revision && !doc.sample
    this.report(doc.revision ? 'saved' : doc.sample ? 'sample' : 'failed')
    if (doc.revision) void setActive(doc.id).catch(() => {})
  }
  get unsaved() {
    return this.dirty || !!this.writing
  }
  change(data: Resume) {
    this.draft.data = data
    this.dirty = true
    if (this.state === 'conflict') return
    clearTimeout(this.timer)
    this.report('saving')
    this.timer = window.setTimeout(() => void this.flush(), 150)
  }
  private async drain() {
    while (this.dirty) {
      this.dirty = false
      const next = structuredClone(this.draft)
      try {
        const saved = await saveDraft(next)
        this.draft.revision = saved.revision
        this.draft.updatedAt = saved.updatedAt
        if (!next.revision) await setActive(saved.id).catch(() => {})
      } catch (error) {
        this.dirty = true
        this.report(error instanceof ConflictError ? 'conflict' : 'failed')
        return
      }
    }
    this.report('saved')
  }
  async flush() {
    clearTimeout(this.timer)
    if (this.state === 'conflict') return false
    if (!this.writing && this.dirty) {
      this.writing = this.drain().finally(() => {
        this.writing = undefined
      })
    }
    if (this.writing) await this.writing
    return !this.unsaved
  }
}
