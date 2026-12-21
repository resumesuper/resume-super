// Keep ordinary recruiting language out of the short list. Both languages
// apply regardless of the interface language or the language of the resume.
const common = new Set(
  `
a an and are as at be been being can do for from has have how in into is it its of on or our that the their
them they this those to was what when where who will with you your us we about all also any by each if more
other some such than these through under using use well within would must should may able ability across
apply applicant applicants application candidate candidates company day days description duties employer
excellent experience experienced hiring ideal include includes including join job jobs looking minimum months
need needs offer opportunity opportunities person position preferred qualifications required requirements
responsibilities responsible role seeking skills strong team teams work working years year knowledge good
full part time plus successful new based environment provide support professional benefits competitive
salary learn demonstrate demonstrated proven one two three least best help want following desired
please today friendly microsoft fast paced motivated someone bring great exciting welcome
dan atau dari hingga dalam dengan yang untuk pada di ke dapat bisa kami anda akan ini serta secara
terhadap sebagai oleh antara adalah juga lebih memiliki mempunyai minimal mampu wajib paling
sangat bekerja kerja terkait baik sesuai dibutuhkan mencari kualifikasi persyaratan deskripsi
tugas tanggung jawab pengalaman pekerjaan posisi lowongan perusahaan pelamar dibidang
kandidat tim menjadi membuka tahun bulan bergabung berpengalaman kemampuan
diperlukan diutamakan menguasai keterampilan bidang harian silakan melamar membutuhkan
`
    .trim()
    .split(/\s+/),
)

export const phrases = new Set(
  `
customer service|customer support|customer care|customer relations|customer success|phone support|email support|technical support|
cash handling|cash register|point of sale|inventory control|inventory management|stock control|food safety|
order processing|event planning|event coordination|event management|venue booking|shift planning|first aid|patient care|
data entry|data analysis|problem solving|attention to detail|time management|project management|public speaking|
social media|digital marketing|graphic design|user research|product design|quality assurance|machine learning|
power bi|google sheets|google docs|microsoft office|layanan pelanggan|pelayanan pelanggan|dukungan pelanggan|layanan konsumen|
pengelolaan stok|manajemen stok|pengelolaan inventaris|penanganan keluhan|pengolahan data|analisis data|
entri data|input data|manajemen waktu|manajemen proyek|pemecahan masalah|kerja sama|media sosial|
pemasaran digital|desain grafis|bahasa inggris|bahasa indonesia|koordinasi acara|perencanaan acara
`
    .trim()
    .replaceAll('\n', '')
    .split('|'),
)

const token = /(?:ci\/cd|ui\/ux|ux\/ui)\b|\.?[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/giu

export type Term = { key: string; label: string }
export function* terms(text: string, description: boolean): Generator<Term> {
  // Keep punctuation in C++, C#, Node.js and .NET. Only whitespace or a
  // hyphen can connect phrase members, never separate resume fields.
  const clean = text
    .normalize('NFKC')
    .replace(/<[^<>\n]*>/g, ' ')
    .replace(/\S+/g, (word) => (word.includes('@') || /^(?:https?:\/\/|www\.)/i.test(word) ? ' ' : word))
  const words = [...clean.matchAll(token)]
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const label = word[0]
    const key = label.toLowerCase()
    let grouped = false
    for (const n of [3, 2]) {
      const end = words[i + n - 1]
      if (!end) continue
      const span = clean.slice(word.index, end.index + end[0].length)
      const phrase = span.toLowerCase().replace(/[\s‐‑–-]+/g, ' ')
      if (!phrases.has(phrase)) continue
      yield { key: phrase, label: span.replace(/\s+/g, ' ') }
      if (description) {
        i += n - 1
        grouped = true
      }
      break
    }
    if (grouped || key.length > 48 || !/\p{L}/u.test(key)) continue
    if (key.length < 3 && !/^(?:C|R|C#|F#|Go|HR|PR|AI|ML|BI|UI|UX|QA|IT|RN)$/i.test(label)) continue
    if (common.has(key) && label !== 'IT') continue
    yield { key, label }
  }
}
