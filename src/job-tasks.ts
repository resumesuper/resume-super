import { skillTerms } from './job-skill-terms'
import { actionForms } from './job-action-forms'
import { appliedTasks } from './job-applied-tasks'
import { officeTasks } from './job-office-tasks'
import { extraTasks } from './job-extra-tasks'
import { communityTasks } from './job-community-tasks'
import { digitalTasks } from './job-digital-tasks'
import { practicalTasks } from './job-practical-tasks'
import { serviceTasks } from './job-service-tasks'

// A posting and an example can describe the same task in different languages.
// Index our own vocabulary once, then look up only phrases present in the
// current sentence. No résumé text or generated terms enter the index.
type Side = 'action' | 'subject' | 'label'
type Meaning = { task: number; side: Side }
const index = new Map<string, Meaning[]>()
const ids = new Map<string, number>()
export const taskLabels: [string, string][] = []
let longest = 1

function words(value: string) {
  return (
    value
      .toLowerCase()
      .normalize('NFKC')
      .match(/[\p{L}\p{M}\d]+/gu) ?? []
  )
}

function add(text: string, task: number, side: Side) {
  const tokens = words(text)
  longest = Math.max(longest, tokens.length)
  const key = tokens.join(' ')
  const list = index.get(key) ?? []
  if (!list.some((other) => other.task === task && other.side === side)) list.push({ task, side })
  index.set(key, list)
}

// Inflect the known vocabulary, never stem arbitrary words in an applicant's
// writing. Keep Indonesian affixes explicit to avoid conflating unrelated verbs.
function forms(phrase: string, action: boolean) {
  const tokens = words(phrase)
  const i = action ? 0 : tokens.length - 1
  const word = tokens[i]
  if (!word || word.length < 3 || !/^[a-z]+$/.test(word)) return []
  const y = /[^aeiou]y$/.test(word)
  const more = [y ? word.slice(0, -1) + 'ies' : word + (/(?:s|x|ch|sh|z)$/.test(word) ? 'es' : 's')]
  if (action) {
    more.push(...actionForms(word))
    const base = word.replace(/([^e])e$/, '$1')
    more.push((y ? word.slice(0, -1) + 'i' : base) + 'ed', base + 'ing')
    if (/[^aeiou][aeiou][bdfglmnpst]$/.test(word))
      more.push(word + word.at(-1) + 'ed', word + word.at(-1) + 'ing')
  } else if (/[^s]s$/.test(word)) more.push(word.slice(0, -1))
  return more.map((form) => {
    tokens[i] = form
    return tokens.join(' ')
  })
}

for (const source of [
  serviceTasks,
  officeTasks,
  extraTasks,
  communityTasks,
  digitalTasks,
  practicalTasks,
  appliedTasks,
]) {
  for (const row of source.trim().split('\n')) {
    const [en, id, actions, subjects] = row.split('|')
    const task = ids.get(en) ?? taskLabels.push([en, id]) - 1
    ids.set(en, task)
    add(en, task, 'label')
    add(id, task, 'label')
    for (const [side, list] of [
      ['action', actions],
      ['subject', subjects],
    ] as const) {
      for (const text of list.split(',')) {
        add(text, task, side)
        for (const form of forms(text, side === 'action')) add(form, task, side)
      }
    }
  }
}

// Index multiword objects independently of verbs. A matching object
// contributes evidence only when the person also describes related work.
const objects = new Map<string, number>()
export const objectLabels = skillTerms.split('\n').map((row, i): [string, string] => {
  const phrases = row.split(',')
  for (const name of phrases) {
    const tokens = words(name)
    longest = Math.max(longest, tokens.length)
    objects.set(tokens.join(' '), i)
  }
  return [phrases[0], phrases.at(-1)!]
})

export function workSignals(text: string) {
  const terms = new Set<number>()
  const tasks = new Set<number>()
  const subjects = new Set<number>()
  const actions = new Set<number>()
  for (const part of text.split(/[.!?;\n]/)) {
    const tokens = words(part)
    const doHere = new Set<number>()
    const onHere = new Set<number>()
    for (let i = 0; i < tokens.length; i++) {
      let phrase = ''
      for (let j = i; j < Math.min(i + longest, tokens.length); j++) {
        phrase += (j === i ? '' : ' ') + tokens[j]
        // Only strip the Indonesian suffix if that reveals a known phrase.
        const object = objects.get(phrase)
        if (object !== undefined) terms.add(object)
        const entries =
          index.get(phrase) ?? (phrase.endsWith('nya') ? index.get(phrase.slice(0, -3)) : undefined)
        if (!entries) continue
        for (const { task, side } of entries) {
          if (side === 'label') tasks.add(task)
          if (side === 'subject') onHere.add(task)
          if (side === 'action') {
            doHere.add(task)
            actions.add(task)
          }
        }
      }
    }
    for (const subject of onHere) {
      subjects.add(subject)
      if (doHere.has(subject)) tasks.add(subject)
    }
  }
  for (const task of tasks) subjects.add(task)
  return { tasks, subjects, actions, terms }
}
