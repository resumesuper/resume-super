import { evidenceKeys, evidenceScore, evidenceText, matchedTopics, tools, topics } from './job-evidence'
import { wording, sharedWording } from './job-wording'
import { terms } from './job-terms'
import { workSignals, taskLabels } from './job-tasks'
import type { Requirement } from './job-requirements'

// Compare every visible bullet locally. These profiles are transient, never
// serialized as part of the job analysis or of an application copy.
// Do not turn evidence for a broader activity into a specific method,
// qualification or language mode the writer never mentioned.
const specifics = [
  /\b(?:affiliate|affiliates|afiliasi)\b/i,
  /\b(?:laboratory|lab|labs|laboratorium|praktikum|science|sains)\b/i,
  /\b(?:prepress|print runs?|for print|print production|crop marks|bleeds?|siap cetak|pracetak|cmyk|percetakan)\b/i,
  /\b(?:export(?:s|ing)?|overseas|ekspor|luar negeri)\b/i,
  /\b(?:instalments?|installments?|cicilan|angsuran)\b/i,
  /\b(?:credit cards?|kartu kredit)\b/i,
  /\b(?:press (?:office|releases?|enquiries|inquiries)|media (?:enquiries|inquiries)|journalists?|reporters?|wartawan|jurnalis|pers)\b/i,
  /\b(?:licen[sc]e|licensed|surat izin|SIM [ABC]|SIO)\b/i,
  /\b(?:sign language|bahasa isyarat|ASL|BISINDO|SIBI)\b/i,
  /\b(?:spoken|conversational|speaking|speak|spoke|oral|berbicara|percakapan|lisan|bercakap)\b/i,
]
function profile(text: string, request: boolean) {
  const clean = evidenceText(text, request)
  const keys = evidenceKeys(text, request, terms)
  return {
    keys,
    ...workSignals(clean),
    language: wording(clean),
    specifics: specifics.map((pattern) => pattern.test(clean)),
    hasTopic: [...keys].some((k) => k.startsWith('#')),
    names: [...keys].filter((key) => tools.has(key)),
    usable: !!clean.trim(),
  }
}
export function example(text: string) {
  return profile(text, false)
}
type Example = ReturnType<typeof example>

function shared<T>(a: Set<T>, b: Set<T>) {
  return [...a].filter((x) => b.has(x))
}

function features(request: Example, line: Example) {
  const direct = evidenceScore(request.keys, line.keys)
  const tasks = shared(request.tasks, line.tasks)
  const labels = matchedTopics(request.keys, line.keys)
  const words = shared(request.keys, line.keys).filter((w) => !w.startsWith('#'))
  const names = request.names.filter((n) => line.keys.has(n))
  const subject = shared(request.subjects, line.subjects)
  return { direct, tasks, labels, words, names, subject }
}

function anchored(a: Example, b: Example) {
  const overlap = features(a, b)
  return !!(
    overlap.labels.length ||
    overlap.tasks.length ||
    overlap.subject.length ||
    overlap.words.some((w) => w.length >= 4 && !tools.has(w))
  )
}

// Two related verbs can occur in several task families ("sort" and "group",
// for example). Use that as a clue only alongside an independent object.
// An unusually generic verb like "manage" would otherwise match almost any job.
function relatedAction(a: Example, b: Example) {
  const size = Math.sqrt(a.actions.size * b.actions.size)
  if (!size) return false
  const count = shared(a.actions, b.actions).length
  return count >= 2 && count / size >= 0.4
}

type Match = { score: number; uncertain: boolean; viaAI: boolean; reasons: (readonly [string, string])[] }
const none: Match = { score: 0, uncertain: false, viaAI: false, reasons: [] }

function compare(request: Example, line: Example, hints: Example[], alternative: boolean): Match {
  if (!request.usable || !line.usable) return none
  const { direct, tasks, labels, words, names, subject } = features(request, line)
  // A related activity cannot establish use of a named tool. For explicit
  // alternatives, a single listed tool is sufficient to suggest a review.
  if (request.names.length && !names.length) return none
  if (!alternative && request.specifics.some((flag, i) => flag && !line.specifics[i])) return none
  const reasons: (readonly [string, string])[] = [
    ...labels.map((i) => topics[i]),
    ...tasks.map((i) => taskLabels[i]),
    ...words.map((word): [string, string] => [word, word]),
  ]
  const positive = direct > 0 && (labels.length > 0 || names.length > 0)
  const related = subject.filter((i) => request.tasks.has(i) || line.tasks.has(i))
  const mismatch = request.tasks.size > 0 && !tasks.length
  // An API, a social channel or a dashboard can be the subject of
  // very different work. A shared channel alone cannot establish the task.
  if (
    mismatch &&
    !alternative &&
    labels.length &&
    labels.every((i) => ['REST API', 'Social media', 'Dashboards'].includes(topics[i][0]))
  )
    return none
  let score = direct || (alternative && names.length ? 4 : 0)
  if (tasks.length) score += 12 + Math.min(4, tasks.length - 1)
  if (mismatch && !alternative && !labels.length && !names.length) score = 0
  if (
    !positive &&
    !tasks.length &&
    !score &&
    (!request.hasTopic || alternative) &&
    !request.tasks.size &&
    related.length &&
    words.length
  ) {
    score = 2
    reasons.push(...related.map((i) => taskLabels[i]))
  }
  const common = sharedWording(request.language, line.language)
  let tentative = false
  if (score) {
    // Favor a fuller explanation over a tie on a tool or broad task.
    score += Math.min(3, common.count) + Number(common.sameVerb)
  } else {
    const verb = common.sameVerb || relatedAction(request, line)
    const paired = (verb && common.count > 0) || (common.sameVerb && related.length > 0 && !mismatch)
    const detailed = common.count >= 2
    const ambiguous = (request.hasTopic && !labels.length) || mismatch
    if (
      (paired || detailed) &&
      (!ambiguous ||
        alternative ||
        (paired && detailed) ||
        (!request.hasTopic && !!related.length && common.sameVerb && common.count > 0))
    ) {
      score = Math.max(1, common.count) + Number(verb)
      tentative = true
      reasons.push(...related.map((i) => taskLabels[i]))
      reasons.push(...common.words.map((word): [string, string] => [word, word]))
    }
  }
  // Never let ungrounded generated wording alone introduce a task. Require a
  // connection back to the quote AND independent overlap with the candidate.
  let viaAI = false
  for (const hint of hints) {
    const h = features(hint, line)
    const paraphrase = sharedWording(hint.language, line.language)
    const pair = paraphrase.sameVerb && paraphrase.count >= 1
    if (!h.tasks.length && !h.labels.length && h.words.length < 2 && !pair) continue
    if (!score && request.hasTopic && !labels.length && !alternative) continue
    if (!score && !anchored(request, line)) {
      // With no recognized task, a translation may be the only connection.
      // Ask for confirmation only when the source-side paraphrase overlaps
      // the original and the other language supplies two distinct terms.
      if (
        request.hasTopic ||
        request.tasks.size ||
        request.names.length ||
        (h.words.length < 2 && !pair) ||
        hints.length < 2
      )
        continue
    }
    if (!score && mismatch && !alternative && !related.length && !(common.count && pair)) continue
    if (!score) {
      reasons.push(
        ...h.tasks.map((i) => taskLabels[i]),
        ...h.labels.map((i) => topics[i]),
        ...h.words.map((w): [string, string] => [w, w]),
        ...paraphrase.words.map((w): [string, string] => [w, w]),
      )
      viaAI = true
    }
    score += 2
  }
  if (!score) return none
  return {
    score,
    uncertain:
      viaAI ||
      tentative ||
      (!direct && !tasks.length) ||
      (!positive && !tasks.length) ||
      (mismatch && !labels.length) ||
      names.length < request.names.length,
    viaAI,
    reasons,
  }
}

export function rank(row: Requirement, lines: Example[]) {
  const request = profile(row.level === 'instruction' ? '' : row.quote, true)
  const hints: Example[] = []
  if (request.usable && row.phrase && row.translation) {
    const pair = [row.phrase, row.translation].map((value) => profile(value, true))
    if (
      pair.every((hint) => hint.usable && hint.names.every((name) => request.keys.has(name))) &&
      pair.some((hint) => anchored(request, hint))
    )
      hints.push(...pair)
  }
  const matches = lines
    .map((line, i) => ({ i, ...compare(request, line, hints, row.level === 'alternative') }))
    .sort((a, b) => b.score - a.score)
  // A single extra word can favor one language. Ask the writer to choose
  // when the strongest candidates are separated by that margin or less.
  const close = matches.filter((m) => m.score > 0 && matches[0].score - m.score <= 1)
  if (close.length > 1) for (const match of close) match.uncertain = true
  return matches
}
