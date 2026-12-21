import {
  coachingMessages,
  formatQuestions,
  known,
  parseCoaching,
  questionFormat,
  readArray,
  readCoachingResult,
  readQuestions,
  resultText,
  topicContext,
  topics,
  topicsId,
  type Coaching,
} from './coaching.ts'
import { analyze } from './analyze.ts'
import { rewrite } from './rewrite.ts'
import { tailor } from './tailor.ts'

export type Action = {
  messages: { role: 'system' | 'user'; content: string }[]
  response_format: { type: string; json_schema: object }
  max_tokens: number
  temperature: number
  read: (result: unknown) => object | null
}

const categories = {
  tech: ['technology', 'teknologi'],
  art: ['design and media', 'desain dan media'],
  law: ['law', 'hukum'],
  finance: ['finance', 'keuangan'],
  health: ['healthcare', 'kesehatan'],
  teaching: ['education and research', 'pendidikan dan riset'],
  business: ['business', 'bisnis'],
  sales: ['sales and marketing', 'penjualan dan pemasaran'],
  trades: ['engineering and trades', 'teknik dan pertukangan'],
  service: ['hospitality and service', 'perhotelan dan layanan'],
  operations: ['operations', 'operasional'],
  start: ['early career and community', 'karier awal dan komunitas'],
}

function letter(value: unknown): Action | null {
  if (
    !value ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype ||
    Object.keys(value).length !== 3 ||
    !('language' in value && 'category' in value && 'topic' in value)
  )
    return null
  const { language, category, topic } = value
  if ((language !== 'en' && language !== 'id') || !known(categories, category) || !known(topics, topic))
    return null

  const id = language === 'id'
  const starts = id
    ? ['Mengapa Anda', 'Bagaimana Anda', 'Apa yang ingin Anda']
    : ['Why are you', 'How did you', 'What would you']
  const system = id
    ? 'Bantu penulis menyusun surat lamaran. Buat tiga pertanyaan singkat secara berurutan. Tanyakan alasan melamar, satu contoh pengalaman nyata sesuai topik, lalu kontribusi yang ingin dibahas saat wawancara. Hindari rekaan dan data pribadi. Balas hanya dengan array JSON.'
    : 'Help plan a cover letter. Ask three short questions in order about interest in the role, one past example of the task, then a contribution to discuss at an interview. No invented facts or private details. Return only a JSON array.'
  const context = id
    ? `Gunakan Bahasa Indonesia. Bidang: ${categories[category][1]}. Topik: ${topicsId[topic]}.`
    : `Write in English. Field: ${categories[category][0]}. Topic: ${topics[topic]}.`
  return {
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: context },
    ],
    response_format: formatQuestions(starts),
    max_tokens: 192,
    temperature: 0.1,
    read(result) {
      const questions = readQuestions(result, starts)
      return questions && { questions }
    },
  }
}

// Keep the model's choices relevant to the task. Only existing profession
// slugs are accepted. The browser resolves the title and design locally.
// Each role offers two concrete, reviewed examples. The model chooses a
// focus for each suggestion. No prose or links come back from the model.
function role(enA: string, idA: string, enB: string, idB: string) {
  return { en: { A: enA, B: enB }, id: { A: idA, B: idB } }
}
const roles = {
  customer: role(
    'confirming order details',
    'mengonfirmasi pesanan',
    'resolving customer requests',
    'menangani permintaan pelanggan',
  ),
  barista: role(
    'taking drink orders',
    'menerima pesanan minuman',
    'checking special requests',
    'memeriksa permintaan khusus',
  ),
  retail: role(
    'checking stock',
    'memeriksa stok',
    'helping shoppers choose items',
    'membantu pembeli memilih barang',
  ),
  sales: role(
    'following up on orders',
    'menindaklanjuti pesanan',
    'explaining products',
    'menjelaskan produk',
  ),
  logistics: role(
    'coordinating deliveries',
    'mengatur pengiriman',
    'tracking supplies',
    'memantau persediaan',
  ),
  warehouse: role('counting stock', 'menghitung stok', 'logging incoming goods', 'mencatat barang masuk'),
  hotel: role(
    'confirming bookings',
    'mengonfirmasi reservasi',
    'answering guest questions',
    'menjawab pertanyaan tamu',
  ),
  support: role(
    'solving technical issues',
    'mengatasi masalah teknis',
    'teaching a software task',
    'mengajarkan penggunaan perangkat lunak',
  ),
  admin: role(
    'updating records',
    'memperbarui catatan',
    'tracking office supplies',
    'memantau perlengkapan kantor',
  ),
  accountant: role(
    'checking receipts',
    'memeriksa tanda terima',
    'recording transactions',
    'mencatat transaksi',
  ),
  project: role('assigning tasks', 'membagi tugas', 'organizing schedules', 'mengatur jadwal'),
  research: role(
    'gathering information',
    'mengumpulkan informasi',
    'organizing research notes',
    'menata catatan riset',
  ),
  analyst: role(
    'checking data quality',
    'memeriksa kualitas data',
    'comparing findings',
    'membandingkan temuan',
  ),
  student: role('sharing class tasks', 'berbagi tugas kelas', 'comparing sources', 'membandingkan sumber'),
  volunteer: role(
    'helping at events',
    'membantu pelaksanaan acara',
    'guiding newcomers',
    'membimbing anggota baru',
  ),
  teacher: role(
    'planning lessons',
    'menyiapkan materi pelajaran',
    'demonstrating a skill',
    'memperagakan keterampilan',
  ),
  community: role(
    'coordinating volunteers',
    'mengoordinasikan relawan',
    'leading workshops',
    'memimpin lokakarya',
  ),
  marketing: role('researching audiences', 'meneliti audiens', 'promoting events', 'mempromosikan acara'),
  hr: role(
    'coordinating training',
    'mengoordinasikan pelatihan',
    'helping new team members',
    'membantu anggota tim baru',
  ),
}
export const candidates: Record<Coaching['topic'], (keyof typeof roles)[]> = {
  orders: ['customer', 'barista', 'retail', 'sales', 'logistics'],
  customers: ['customer', 'hotel', 'support', 'sales', 'retail'],
  inventory: ['warehouse', 'logistics', 'retail', 'admin'],
  records: ['admin', 'accountant', 'warehouse', 'research'],
  teamwork: ['project', 'student', 'community', 'volunteer', 'hr'],
  research: ['research', 'analyst', 'student', 'marketing'],
  events: ['community', 'project', 'marketing', 'volunteer'],
  teaching: ['teacher', 'volunteer', 'support', 'community'],
}

function professions(input: Coaching): Action {
  const ids = candidates[input.topic]
  const system =
    'Rank up to two distinct resume starts by how closely their tasks match the given activity and setting. Choose the closer task A or B for each. Return a JSON array of id and focus only.'
  const options = ids
    .map((slug) => {
      const tasks = roles[slug][input.language]
      return slug + ' A: ' + tasks.A + ', B: ' + tasks.B
    })
    .join('\n')
  return {
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: topicContext(input) + ' ' + options },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        type: 'array',
        minItems: 1,
        maxItems: 2,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'focus'],
          properties: { id: { type: 'string', enum: ids }, focus: { type: 'string', enum: ['A', 'B'] } },
        },
      },
    },
    max_tokens: 96,
    temperature: 0.1,
    read(result) {
      const list = readArray(resultText(result), 2)
      if (!list) return null
      const suggestions: { id: string; reason: string }[] = []
      for (const item of list) {
        if (
          !item ||
          typeof item !== 'object' ||
          !('id' in item && 'focus' in item) ||
          Object.keys(item).length !== 2 ||
          !known(roles, item.id) ||
          !ids.includes(item.id) ||
          (item.focus !== 'A' && item.focus !== 'B')
        )
          return null
        if (suggestions.some((s) => s.id === item.id)) continue
        const task = roles[item.id][input.language][item.focus]
        const reason =
          input.language === 'id'
            ? 'Cocok untuk menceritakan pengalaman ' + task + '.'
            : 'Use this to highlight experience ' + task + '.'
        suggestions.push({ id: item.id, reason })
      }
      return { suggestions }
    },
  }
}

// Decode and bound the input before reserving a slot. The reader is used
// after inference only, and is never passed to the provider.
export function prepareAction(path: string, value: unknown): Action | null {
  if (path === '/v1/rewrite') return rewrite(value)
  if (path === '/v1/tailor') return tailor(value)
  if (path === '/v1/letter') return letter(value)
  if (path === '/v1/analyze') return analyze(value)
  const input = parseCoaching(value)
  if (!input) return null
  if (path === '/v1/professions') return professions(input)
  if (path !== '/v1/coach') return null
  return {
    messages: coachingMessages(input),
    response_format: questionFormat(input.language),
    max_tokens: 192,
    temperature: 0.1,
    read(result) {
      const questions = readCoachingResult(result, input.language)
      return questions && { questions }
    },
  }
}
