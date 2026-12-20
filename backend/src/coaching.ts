// Only catalog labels reach the model. The applicant's story stays in the editor.
const topics = {
  orders: 'taking orders',
  customers: 'helping customers',
  inventory: 'checking stock',
  records: 'keeping records',
  teamwork: 'sharing tasks with a team',
  research: 'gathering information',
  events: 'organizing events',
  teaching: 'teaching a skill',
}
const settings = {
  work: 'a job or internship',
  family: 'helping family or a small business',
  volunteer: 'volunteering in the community',
  project: 'a school or personal project',
  study: 'a class assignment',
}
const languages = { en: 'English', id: 'Indonesian' }

export type Coaching = {
  topic: keyof typeof topics
  setting: keyof typeof settings
  language: keyof typeof languages
}

function known<T extends object>(catalog: T, key: unknown): key is keyof T {
  return typeof key === 'string' && Object.hasOwn(catalog, key)
}

export function parseCoaching(value: unknown): Coaching | null {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== 3 ||
    !('topic' in value && 'setting' in value && 'language' in value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return null

  const { topic, setting, language } = value
  if (!known(topics, topic) || !known(settings, setting) || !known(languages, language)) return null
  return { topic, setting, language }
}

export function coachingMessages(input: Coaching): { role: 'system' | 'user'; content: string }[] {
  return [
    {
      role: 'system',
      content:
        'Coach a first-time resume writer. Return only a JSON array of two distinct standalone questions. ' +
        'Ask what the writer personally did and how they handled a specific step, if applicable. ' +
        'Assume no facts or results. Never request names, contacts or private details. ' +
        'Use plain words, one line each, 12 to 140 characters, ending in a question mark.',
    },
    {
      role: 'user',
      content: `Write in ${languages[input.language]}. Focus on ${topics[input.topic]} in the context of ${settings[input.setting]}.`,
    },
  ]
}

// Accept plain questions only. Reject the whole response if either option fails.
function question(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 12 &&
    value.length <= 140 &&
    // Reject common requests for contact details in both supported languages.
    !/\b(?:names?|e-?mail|phone|address|contacts?|password|passport|salary|nama|surel|telepon|ponsel|alamat|kontak|sandi|paspor|gaji|nomor|nik|ktp)\b/i.test(
      value,
    ) &&
    /^[A-Za-z]+(?:['’-][A-Za-z]+)*(?:,? [A-Za-z]+(?:['’-][A-Za-z]+)*)+\?$/.test(value)
  )
}

export function parseQuestions(raw: unknown): string[] | null {
  if (typeof raw !== 'string' || raw.length > 1024) return null
  let questions: unknown
  try {
    questions = JSON.parse(raw)
  } catch {
    return null
  }
  if (!Array.isArray(questions) || questions.length !== 2 || !questions.every(question)) return null
  const distinct = new Set(questions.map((q) => q.toLowerCase().replace(/[^a-z]/g, '')))
  return distinct.size === 2 ? questions : null
}
