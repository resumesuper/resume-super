import { $, escape, icon } from './ui'
import { writingHint } from './writing'
import { t } from './locale'
import './coach.css'

type Example = [field: string, verbs: string, before: string, after: string, prompt: string]
type Occupation = { match: RegExp; en: Example; id: Example }

// One small, original before/after pair per field. These examples never go
// through the editable field registry, history, document model or exporter.
const occupations: Occupation[] = [
  {
    match: /student|intern\b|volunteer|event|mahasiswa|pelajar|magang|relawan|acara/i,
    en: [
      'Student projects and volunteering',
      'Organized, welcomed, coordinated, prepared',
      'Helped with a campus event.',
      'Organized check-in for 80 guests and guided new volunteers through the sign-up process.',
      'What part of the project was yours? Who relied on it?',
    ],
    id: [
      'Proyek dan kegiatan sukarela',
      'Mengatur, menyambut, mengoordinasikan, menyiapkan',
      'Membantu dalam acara kampus.',
      'Mengatur registrasi 80 tamu dan memandu relawan baru menggunakan formulir pendaftaran.',
      'Apa peran Anda dalam proyek itu? Siapa yang terbantu?',
    ],
  },
  {
    match: /retail|cashier|store|shop|sales|kasir|toko|ritel|penjual/i,
    en: [
      'Retail and sales',
      'Advised, counted, restocked, reconciled',
      'Responsible for stock.',
      'Counted stock before closing and flagged shortages so the morning team could restock before opening.',
      'What did you help a customer find or a coworker resolve?',
    ],
    id: [
      'Ritel dan penjualan',
      'Menyarankan, menghitung, mengisi ulang, mencocokkan',
      'Bertanggung jawab atas stok.',
      'Menghitung persediaan saat tutup toko dan melaporkan kekurangan agar tim pagi dapat mengisi rak sebelum toko buka.',
      'Apa yang Anda bantu temukan untuk pelanggan atau selesaikan untuk rekan kerja?',
    ],
  },
  {
    match: /support|service|reception|call cent|pelanggan|resepsionis/i,
    en: [
      'Customer service',
      'Resolved, explained, answered, followed up',
      'Helped with customer questions.',
      'Resolved delivery questions by tracing orders and calling customers back with new arrival dates.',
      'What was the problem? How did the customer know it was resolved?',
    ],
    id: [
      'Layanan pelanggan',
      'Menyelesaikan, menjelaskan, menjawab, menindaklanjuti',
      'Membantu dalam layanan pelanggan.',
      'Menangani pertanyaan pengiriman dengan melacak pesanan dan menelepon pelanggan untuk memberi tahu tanggal kedatangan terbaru.',
      'Apa masalahnya? Bagaimana pelanggan tahu masalahnya sudah selesai?',
    ],
  },
  {
    match: /admin|assistant|coordinator|office|sekretaris|asisten|kantor|koordinator/i,
    en: [
      'Administration',
      'Scheduled, filed, verified, arranged',
      'Worked on scheduling.',
      'Scheduled appointments for three advisers and confirmed changes with clients before each visit.',
      'What did you keep organized? Whose work became easier?',
    ],
    id: [
      'Administrasi',
      'Menjadwalkan, mengarsipkan, memeriksa, mengatur',
      'Bertugas untuk mengatur jadwal.',
      'Menjadwalkan janji temu untuk tiga konsultan dan mengonfirmasi perubahan dengan klien sebelum setiap kunjungan.',
      'Apa yang Anda kelola? Siapa yang terbantu?',
    ],
  },
  {
    match: /hotel|server|kitchen|cook|barista|restaurant|hospitality|restoran|pelayan|dapur|koki/i,
    en: [
      'Hospitality and food service',
      'Prepared, served, checked, trained',
      'Responsible for opening.',
      'Prepared the coffee station and checked supply levels before the morning rush.',
      'Which routines helped guests or kept the next shift running smoothly?',
    ],
    id: [
      'Perhotelan dan kuliner',
      'Menyiapkan, menyajikan, mengecek, melatih',
      'Bertanggung jawab atas pembukaan kedai.',
      'Menyiapkan area pembuatan kopi dan mengecek persediaan sebelum jam ramai di pagi hari.',
      'Rutinitas apa yang membantu tamu atau tim berikutnya?',
    ],
  },
  {
    match: /teacher|educat|tutor|trainer|guru|pengajar|pendidik|pelatih/i,
    en: [
      'Teaching and training',
      'Taught, coached, adapted, assessed',
      'Worked on reading lessons.',
      'Adapted reading games for small groups so each student could practice unfamiliar words aloud.',
      'What did learners struggle with? What did you change for them?',
    ],
    id: [
      'Pendidikan dan pelatihan',
      'Mengajar, membimbing, menyesuaikan, menilai',
      'Bertugas untuk mengajar membaca.',
      'Menyesuaikan permainan membaca di kelompok kecil agar setiap siswa bisa berlatih mengucapkan kata baru.',
      'Apa kesulitan peserta? Apa yang Anda ubah untuk mereka?',
    ],
  },
  {
    match: /nurs|clinic|health|caregiver|medical|perawat|klinik|kesehatan|medis/i,
    en: [
      'Healthcare and care work',
      'Recorded, supported, coordinated, monitored',
      'Helped with handovers.',
      'Recorded each resident’s daily activities so the next shift could follow their routine.',
      'Which part of the handover or routine did you manage? Leave out patient details.',
    ],
    id: [
      'Kesehatan dan perawatan',
      'Mencatat, mendampingi, mengoordinasikan, memantau',
      'Membantu dalam pergantian sif.',
      'Mencatat aktivitas harian setiap penghuni agar tim berikutnya dapat mengikuti rutinitasnya.',
      'Apa yang Anda kelola saat pergantian sif? Jaga kerahasiaan pasien.',
    ],
  },
  {
    match: /design|marketing|content|social media|creative|desain|pemasaran|konten|media sosial/i,
    en: [
      'Design and marketing',
      'Designed, researched, tested, produced',
      'Worked on a new website.',
      'Tested a new sign-up page with five visitors and rewrote the instructions they found confusing.',
      'Who was the work for? How did you learn what to improve?',
    ],
    id: [
      'Desain dan pemasaran',
      'Merancang, meneliti, menguji, membuat',
      'Terlibat dalam pembuatan situs.',
      'Menguji halaman pendaftaran baru bersama lima pengunjung dan memperjelas petunjuk yang membingungkan mereka.',
      'Siapa pengguna hasil pekerjaan Anda? Dari mana Anda tahu apa yang perlu diperbaiki?',
    ],
  },
  {
    match: /developer|engineer|software|data|programmer|analyst|informatika|analis|pengembang/i,
    en: [
      'Software and data',
      'Built, automated, analyzed, repaired',
      'Responsible for weekly reports.',
      'Automated a weekly sales report in Python so branch managers could review orders every Monday.',
      'What did you build or change? Name the tool and how someone used the result.',
    ],
    id: [
      'Perangkat lunak dan data',
      'Membangun, mengotomatiskan, menganalisis, memperbaiki',
      'Bertanggung jawab atas laporan mingguan.',
      'Mengotomatiskan laporan penjualan mingguan dengan Python agar kepala cabang bisa meninjau pesanan setiap Senin.',
      'Apa yang Anda buat atau ubah? Sebutkan alat dan cara hasilnya digunakan.',
    ],
  },
  {
    match: /logistics|warehouse|driver|delivery|gudang|pengemudi|logistik|pengiriman/i,
    en: [
      'Warehouse and logistics',
      'Sorted, packed, dispatched, tracked',
      'Helped with deliveries.',
      'Sorted parcels by route and marked priority orders for the first delivery run.',
      'Which step did you handle? How did your work affect the next step?',
    ],
    id: [
      'Gudang dan logistik',
      'Menyortir, mengemas, mengirim, melacak',
      'Membantu dalam pengiriman.',
      'Menyortir paket berdasarkan rute dan menandai pesanan prioritas untuk pengiriman pertama.',
      'Tahap apa yang Anda tangani? Apa pengaruhnya pada tahap berikutnya?',
    ],
  },
]

export function coach(root: HTMLElement, role: string, line: string) {
  const lang = document.documentElement.lang === 'id' ? 'id' : 'en'
  const hint = writingHint(line)
  root.innerHTML = `<div class="coach">
    <div><label for="occupation">Choose a field of work</label>
      <select id="occupation">${occupations.map((job, i) => `<option value="${i}" translate="no">${job[lang][0]}</option>`).join('')}</select>
      <div id="verb-list"></div>
    </div>
    <div class="coach-content">
      ${
        line.trim()
          ? `<div class="coach-current"><h3>Your line</h3><p translate="no">${escape(line.trim().slice(0, 300))}${line.trim().length > 300 ? '…' : ''}</p>
      <p>${hint ?? 'Check that the verb reflects your role and the outcome is accurate.'}</p></div>`
          : ''
      }
      <div id="coach-example" aria-live="polite"></div>
      <p class="coach-foot">${icon('tip')}<span>Only include numbers you can verify. A clear outcome also works.</span></p>
    </div>
  </div>`
  const select = $<HTMLSelectElement>('#occupation', root)
  select.selectedIndex = Math.max(
    0,
    occupations.findIndex((job) => job.match.test(role)),
  )
  const update = () => {
    const [, verbs, before, after, prompt] = occupations[select.selectedIndex][lang]
    $('#verb-list', root).innerHTML = `<h3>${t('Action verbs')}</h3><ul translate="no">${verbs
      .split(', ')
      .map((v) => `<li>${escape(v.charAt(0).toUpperCase() + v.slice(1))}</li>`)
      .join('')}</ul>`
    $('#coach-example', root).innerHTML = `<h3>From a task to a result</h3>
      <div><strong>Before</strong><p translate="no">${escape(before)}</p></div>
      <div><strong>After</strong><p translate="no">${escape(after)}</p></div>
      <p translate="no">${escape(prompt)}</p>`
  }
  select.onchange = update
  update()
}
