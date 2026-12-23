import { mountAI } from './ai-panel'
import { prepareSelection, type SelectionDraft } from './tailor-selection'
import type { Requirement } from './job-requirements'
import { negated } from './job-evidence'

export type ContextMatch = { index: number | null; requirement: string }
type Preview = {
  rows: Requirement[]
  examples: { text: string; section: string }[]
  personal: string[]
  expanded: (show: boolean, blocked?: boolean) => void
  current: () => boolean
  done: (matches: Map<Requirement, ContextMatch>, excerpts: Map<number, string>) => void
}

// The model only sees ordinal IDs from the checked subset. Never use a
// returned number as a document index or look up an example by its wording.
export function mountContext(host: HTMLElement, preview: Preview) {
  const tasks = preview.rows.filter((row) => row.level !== 'instruction' && !negated(row.quote))
  if (!tasks.length || !preview.examples.length) return
  const id = document.documentElement.lang === 'id'
  let sent: { tasks: Requirement[]; lines: number[]; requirements: string[]; examples: string[] } | undefined
  let snapshot: (() => SelectionDraft) | undefined
  let saved: SelectionDraft | undefined
  return mountAI(host, {
    kind: 'tailor',
    id,
    fields: [],
    label: id ? 'Cocokkan CV dengan AI' : 'Match my resume with AI',
    isCurrent: preview.current,
    context: {
      expanded(open, blocked) {
        if (!open) {
          // Keep edits only in this comparison. A reopened panel still
          // requires new consent, including after a cancelled request.
          saved = snapshot?.()
          snapshot = undefined
          sent = undefined
        }
        preview.expanded(open, blocked)
      },
      explain: id
        ? 'AI mencari contoh yang cocok dari baris yang dicentang. Edit sendiri gratis. Tulis ulang dengan AI memakai 1 kredit lagi.'
        : 'AI finds matches in the checked lines. Edit for free or use 1 more credit for an AI rewrite.',
      prepare(root, changed, update) {
        const selection = prepareSelection(
          root,
          tasks.map((row) => row.quote),
          preview.examples,
          preview.personal,
          changed,
          update,
          id,
          saved,
        )
        snapshot = selection.snapshot
        return {
          uncheck: selection.uncheck,
          read() {
            const payload = selection.read()
            if (!payload) return null
            const indexes = selection.selection()
            sent = {
              tasks: indexes.requirements.map((i) => tasks[i]),
              lines: indexes.examples,
              requirements: payload.requirements,
              examples: payload.examples,
            }
            return payload
          },
        }
      },
    },
    onResult({ matches }) {
      if (!sent || !Array.isArray(matches) || matches.length !== sent.tasks.length)
        throw Error('Invalid comparison')
      const reviewed = new Map<Requirement, ContextMatch>()
      for (const [i, ref] of matches.entries()) {
        if (!Number.isInteger(ref) || ref < 0 || ref > sent.lines.length) throw Error('Invalid example')
        reviewed.set(sent.tasks[i], {
          index: ref === 0 ? null : sent.lines[ref - 1],
          requirement: sent.requirements[i],
        })
      }
      const excerpts = new Map<number, string>()
      for (const [i, source] of sent.lines.entries()) excerpts.set(source, sent.examples[i])
      preview.done(reviewed, excerpts)
    },
  })
}
