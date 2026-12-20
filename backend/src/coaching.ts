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
  family: 'helping a family business',
  volunteer: 'volunteering in the community',
  project: 'a school or personal project',
  study: 'a class assignment',
}
const topicsId: Record<keyof typeof topics, string> = {
  orders: 'menerima pesanan',
  customers: 'melayani pelanggan',
  inventory: 'memeriksa stok',
  records: 'mencatat data',
  teamwork: 'pembagian tugas',
  research: 'mengumpulkan informasi',
  events: 'mengatur acara',
  teaching: 'mengajarkan keterampilan',
}
const settingsId: Record<keyof typeof settings, string> = {
  work: 'bekerja atau magang',
  family: 'membantu usaha keluarga',
  volunteer: 'menjadi sukarelawan',
  project: 'mengerjakan proyek sekolah atau pribadi',
  study: 'mengerjakan tugas kelas',
}
const openings = {
  en: ['What did you do', 'How did you'],
  id: ['Apa yang Anda lakukan', 'Bagaimana Anda'],
}

export type Coaching = {
  topic: keyof typeof topics
  setting: keyof typeof settings
  language: keyof typeof openings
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
  if (!known(topics, topic) || !known(settings, setting) || !known(openings, language)) return null
  return { topic, setting, language }
}

export function coachingMessages(input: Coaching): { role: 'system' | 'user'; content: string }[] {
  if (input.language === 'id') {
    return [
      {
        role: 'system',
        content:
          'Penulis CV ini sudah melakukan tugas tersebut. Tanyakan pengalaman pribadi di masa lalu. ' +
          'Pertanyaan pertama tentang tugasnya, pertanyaan kedua tentang satu langkah yang sudah dilakukan. ' +
          'Gunakan kalimat pendek dan sederhana seperti saat mengobrol. Hindari rencana, asumsi, data pribadi dan saran. ' +
          'Balas dengan array JSON berisi dua pertanyaan saja.',
      },
      {
        role: 'user',
        content: `Gunakan Bahasa Indonesia. Kegiatan: ${settingsId[input.setting]}. Topik: ${topicsId[input.topic]}.`,
      },
    ]
  }
  return [
    {
      role: 'system',
      content:
        'Help a resume writer recall real past work. Ask two short questions about the same topic. ' +
        'Ask about their own role then one concrete step they took. Assume no facts or results. Never request private details. ' +
        'Return only a JSON array. Example for sales: ' +
        '["What did you sell?","How did you explain the product to customers?"]',
    },
    {
      role: 'user',
      content: `Write in English. Setting: ${settings[input.setting]}. Topic: ${topics[input.topic]}.`,
    },
  ]
}

// Let the model finish each word. A hard character limit in the generation
// pattern can force the provider to insert a question mark mid-word.
export function questionFormat(language: Coaching['language']) {
  return {
    type: 'json_schema',
    json_schema: {
      type: 'array',
      minItems: 2,
      maxItems: 2,
      prefixItems: openings[language].map((start) => ({
        type: 'string',
        pattern: '^' + start + " [A-Za-z ,'-]+\\?$",
      })),
    },
  }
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

// Granite can return chat completions through the binding even when the
// generated Worker types describe a single text response.
function resultText(result: unknown): unknown {
  if (!result || typeof result !== 'object' || 'tool_calls' in result) return null
  if ('response' in result) return 'choices' in result ? null : result.response
  if (!('choices' in result) || !Array.isArray(result.choices) || result.choices.length !== 1) return null
  const [choice] = result.choices
  const message = choice?.message
  if (
    choice?.finish_reason !== 'stop' ||
    message?.role !== 'assistant' ||
    message.refusal != null ||
    message.tool_calls != null ||
    message.function_call != null
  )
    return null
  return message.content
}

export function readCoachingResult(result: unknown, language: Coaching['language']): string[] | null {
  const pair = parseQuestions(resultText(result))
  if (!pair || !openings[language].every((start, i) => pair[i]?.startsWith(start + ' '))) return null
  return pair
}
