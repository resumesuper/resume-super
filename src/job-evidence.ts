// The matcher proposes visible examples for review. It cannot establish that
// someone meets a requirement or infer a missing tool, degree or duration.
type Terms = (value: string, description: boolean) => Iterable<{ key: string; label?: string }>

// "Helpful but not required" is an invitation to show relevant experience.
// A bare waiver ("not required") still supplies no evidence to match.
export function optionalWording(value: string) {
  return value
    .replace(
      /\b(helpful|preferred|beneficial|desirable|a plus|an advantage)[, ]+(?:but )?not (?:required|essential|mandatory)\b/gi,
      '$1',
    )
    .replace(
      /\b(diutamakan|nilai tambah|lebih disukai)[, ]+(?:tetapi |tapi |namun )?(?:tidak|bukan) (?:wajib|keharusan|persyaratan)\b/gi,
      '$1',
    )
}

export function negated(text: string) {
  return /\b(?:no|never|not|without|neither|cannot|unable|unfamiliar|lack(?:s|ed|ing)?|[a-z]+n['’]t|zero experience|belum|bukan|tak|tanpa|tidak|nggak|gak)\b/i.test(
    optionalWording(text)
      .normalize('NFKC')
      .replace(
        /\b(?:(?:paket|kiriman|barang) yang belum (?:diterima|tiba|sampai)|(?:barang|ukuran|ukurannya) (?:yang )?tidak (?:sesuai|cocok)|(?:agar|supaya) tidak (?:bentrok|bertabrakan|tumpang tindih)|tanpa (?:kalkulator|bentrok|kesalahan|pengawasan|konflik|kendala)|without (?:notice|a calculator|overlap|errors|conflicts)|(?:pelanggan|nasabah) yang belum membayar|(?:tagihan|faktur) yang belum dibayar|no recorded (?:start|end|finish|time)|printer yang tidak (?:bisa|dapat) mencetak)\b/gi,
        (match) => match.replace(/\b(?:tanpa|without|tidak|belum|no)\b/gi, ''),
      )
      // A customer's access problem describes the task. Retain denials by
      // the applicant, including any other negative in the same sentence.
      .replace(
        /\b(?:users?|customers?) who (?:cannot|can't) (?:log in|sign in)|\b(?:pengguna|pelanggan) yang tidak (?:bisa|dapat) (?:masuk|login)\b/gi,
        '',
      )
      .replace(
        /\b(?:without (?:direct |close |constant )?supervision|tanpa (?:pengawasan|supervisi)(?: langsung)?)\b/gi,
        '',
      ),
  )
}

// The labels are also literal search phrases. All expressions are authored
// here. Neither a posting nor a model response can supply a pattern.
function topic(en: string, id: string, ...variants: RegExp[]) {
  const labels = [en, id] as const
  const aliases = labels.map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  for (const variant of variants) aliases.push(variant.source)
  return {
    labels,
    pattern: new RegExp('\\b(?:' + aliases.join('|') + ')\\b', 'i'),
    both: null as [RegExp, RegExp] | null,
  }
}

// Some tasks are ambiguous if only a noun or channel is shared. Match a
// pair of concepts in the same sentence, in either order and language.
function activity(en: string, id: string, action: RegExp, subject: RegExp) {
  const result = topic(en, id)
  const whole = (part: RegExp) => new RegExp('\\b(?:' + part.source + ')\\b', 'i')
  result.both = [whole(action), whole(subject)]
  return result
}

const vocabulary = [
  topic(
    'Order processing',
    'Pemrosesan pesanan',
    /(?:tak(?:e|ing)|took|receiv(?:e[ds]?|ing)|process(?:ed|ing)?|handl(?:e[ds]?|ing)|check(?:ed|ing)?|record(?:ed|ing)?|enter(?:ed|ing)?|manag(?:e[ds]?|ing)|fulfill?(?:ed|ing)?) (?:online |incoming |customer |sales |purchase |daily |food |drink |cake |retail |phone |delivery |store |product |shop |catering ){0,2}orders?/,
    /order (?:entry|fulfill?ment|management)/,
    /(?:menerima|melayani|mencatat|memproses|memasukkan|menginput|mengelola|menangani|pengolahan|pengelolaan|memeriksa|mengecek|pencatatan|proses|input) (?:pesanan|order)/,
  ),
  topic(
    'Cash handling',
    'Penanganan uang tunai',
    /cash(?:ier| register| payments?| transactions?)|(?:handl(?:e[ds]?|ing)|accepted|took|counted|received) cash/,
    /(?:menerima|menangani|memproses|menghitung|mengelola) uang tunai|(?:pembayaran|transaksi) tunai|kasir/,
  ),
  topic(
    'Inventory control',
    'Pengelolaan stok',
    /inventory|stock (?:management|control|taking|counts?|checks?|levels?|opname)|stocktaking/,
    /(?:check(?:ed|ing)?|count(?:ed|ing)?|monitor(?:ed|ing)?|track(?:ed|ing)?|audit(?:ed|ing)?|manag(?:e[ds]?|ing)) stock/,
    /(?:memeriksa|memantau|mencatat|menghitung|mengecek|mengelola|mengontrol|mengendalikan|pengendalian|pengelolaan|manajemen|pencatatan|pengecekan|kontrol|cek) (?:ketersediaan |jumlah |data )?(?:stok|persediaan|inventaris)|stok (?:barang|opname)|persediaan barang|inventarisasi|menghitung barang|catatan persediaan/,
  ),
  topic(
    'Customer service',
    'Layanan pelanggan',
    /customer (?:support|care|relations|enquiries|inquiries|questions|requests)|(?:help(?:ed|ing)?|serv(?:e[ds]?|ing)|assist(?:ed|ing)?|support(?:ed|ing)?|greet(?:ed|ing)?) (?:store )?(?:customers?|clients?)/,
    /(?:melayani|membantu|pelayanan|layanan|dukungan|pertanyaan|permintaan) (?:para )?(?:pelanggan|konsumen|klien|pembeli|customer)/,
  ),
  topic(
    'Data entry',
    'Entri data',
    /data input|(?:enter(?:ed|ing)?|input(?:ted|ting)?|record(?:ed|ing)?|keyed in) (?:customer |client |sales |transaction |student )?(?:data|details|records)/,
    /(?:input|entry|memasukkan|menginput|mengentri|menyalin|mencatat|pencatatan) data|pendataan/,
  ),
  topic(
    'Event planning',
    'Perencanaan acara',
    /event (?:coordination|management|organization)|(?:plan(?:ned|ning)?|coordinat(?:e[ds]?|ing)|organi[sz](?:e[ds]?|ing)) (?:a |an |school |community |campus |local |neighbou?rhood |charity |public |company |volunteer |fundraising |annual ){0,2}(?:events?|seminars?|conferences?|workshops?)/,
    /(?:mengatur|mengelola|merencanakan|menyelenggarakan|mengkoordinasikan|mengoordinasikan|mengorganisir|penyelenggaraan|koordinasi|manajemen) (?:acara|kegiatan|event|seminar|konferensi|lokakarya)/,
  ),
  topic(
    'Complaint handling',
    'Penanganan keluhan',
    /(?:customer|guest|client) complaints?|(?:handl(?:e[ds]?|ing)|resolv(?:e[ds]?|ing)|responded to) (?:guest |client |customer )?complaints?|(?:menangani|menyelesaikan|menanggapi|merespons|penanganan) (?:komplain|keluhan)|(?:keluhan|komplain) (?:pelanggan|tamu)/,
    /resolved (?:[a-z]+ ){0,2}(?:issues|concerns|problems) (?:for|from) (?:[a-z]+ )?(?:customers|guests|clients)/,
  ),
  topic(
    'Processing payments',
    'Pemrosesan pembayaran',
    /payment processing|(?:handled|processed|accepted|took|received) (?:cash |card |online )?payments?|(?:menerima|menangani|memproses) pembayaran/,
  ),
  topic(
    'Invoicing',
    'Pembuatan faktur',
    /invoices?|faktur|(?:membuat|menerbitkan|menyiapkan|mengirim) tagihan/,
  ),
  topic(
    'Bookkeeping',
    'Pembukuan',
    /book keeping|kept (?:the )?books|mencatat (?:pemasukan dan pengeluaran|transaksi keuangan)/,
  ),
  topic(
    'Bank reconciliation',
    'Rekonsiliasi bank',
    /reconcil(?:e[ds]?|ing) (?:monthly |weekly |daily )?bank (?:statements?|accounts?|transactions?)|(?:match(?:ed|ing)?|balanc(?:e[ds]?|ing)|compar(?:e[ds]?|ing)) bank (?:transactions?|statements?) (?:to|with|against)|(?:mencocokkan|merekonsiliasi) (?:rekening koran|mutasi (?:rekening )?bank|transaksi bank)/,
  ),
  topic('Financial reporting', 'Pelaporan keuangan', /financial (?:reports?|statements?)|laporan keuangan/),
  topic('Sales reports', 'Laporan penjualan', /sales report(?:ing)?/),
  topic(
    'Data analysis',
    'Analisis data',
    /data analytics|analy[sz](?:e[ds]?|ing) (?:sales |survey |customer |research )?data|(?:menganalisis|analisa|menganalisa) data/,
  ),
  topic(
    'Data visualization',
    'Visualisasi data',
    /data visualisation|visuali[zs](?:ed|ing) data|memvisualisasikan data/,
  ),
  topic('Dashboards', 'Dasbor', /dashboards?/),
  topic('Pivot tables', 'Tabel pivot', /pivot ?tables?/),
  topic(
    'Project management',
    'Manajemen proyek',
    /manag(?:e[ds]?|ing) (?:a )?projects?|(?:pengelolaan|mengelola) proyek/,
  ),
  topic(
    'Meeting scheduling',
    'Penjadwalan rapat',
    /schedul(?:e[ds]?|ing) (?:team |client )?meetings?|calendar management|manag(?:e[ds]?|ing) calendars?/,
    /(?:menjadwalkan|mengatur jadwal|menyusun jadwal) (?:rapat|pertemuan)|(?:mengelola|manajemen) kalender/,
  ),
  topic(
    'Shift planning',
    'Penjadwalan shift',
    /shift schedul(?:ing|es?)|staff (?:rotas?|schedules?)|jadwal (?:kerja|shift)/,
  ),
  topic('Social media', 'Media sosial', /medsos/),
  topic('Digital marketing', 'Pemasaran digital', /online marketing|pemasaran daring/),
  topic(
    'Content creation',
    'Pembuatan konten',
    /(?:creat(?:e[ds]?|ing)|produc(?:e[ds]?|ing)) (?:social media |digital |video )?content|(?:membuat|memproduksi|menulis) konten/,
  ),
  topic(
    'Graphic design',
    'Desain grafis',
    /designed (?:graphics|posters|banners)|mendesain (?:grafis|poster|spanduk)/,
  ),
  topic(
    'Video editing',
    'Penyuntingan video',
    /edit(?:ed|ing)? (?:[a-z]+ ){0,2}videos?|(?:mengedit|menyunting) (?:konten )?video/,
  ),
  topic('User research', 'Riset pengguna', /user interviews?|wawancara pengguna|penelitian pengguna/),
  topic(
    'Software testing',
    'Pengujian perangkat lunak',
    /(?:application|app) testing|test(?:ed|ing) (?:software|applications|apps)|(?:menguji|pengujian) (?:aplikasi|perangkat lunak)/,
  ),
  topic('Quality assurance', 'Jaminan mutu', /qa|penjaminan mutu/),
  topic('Machine learning', 'Pembelajaran mesin'),
  topic(
    'Web development',
    'Pengembangan web',
    /(?:built|developed|created) (?:a )?websites?|(?:membuat|membangun|mengembangkan) (?:situs web|website)/,
  ),
  topic('Recruitment', 'Rekrutmen', /recruit(?:ed|ing)|merekrut|perekrutan/),
  topic('Tutoring', 'Bimbingan belajar', /tutored|bimbel|mengajar les/),
  topic(
    'Lesson planning',
    'Perencanaan pembelajaran',
    /lesson plans?|rencana pembelajaran|rencana pelaksanaan pembelajaran/,
  ),
  topic(
    'Product photography',
    'Fotografi produk',
    /(?:photographed|took photos of) products|memotret produk|foto produk/,
  ),
  topic(
    'Booking management',
    'Pengelolaan reservasi',
    /(?:confirmed|handled|managed|took) (?:room |hotel |guest |table )?(?:bookings|reservations)|(?:mengelola|menangani|mengonfirmasi|menerima|mencatat) (?:reservasi|pemesanan kamar)/,
  ),
  topic(
    'Refund processing',
    'Pemrosesan pengembalian dana',
    /(?:processed|handled|issued) refunds?|(?:menangani|memproses) (?:refund|pengembalian dana)/,
  ),
  topic(
    'Delivery tracking',
    'Pelacakan pengiriman',
    /(?:tracked|monitored) (?:shipments|deliveries)|(?:melacak|memantau) (?:pengiriman|kiriman)/,
  ),
  topic(
    'Packing orders',
    'Pengemasan pesanan',
    /pack(?:ed|ing)? (?:customer |online |sales )?orders|(?:mengemas|membungkus|mengepak) pesanan/,
  ),
  topic(
    'Software installation',
    'Instalasi perangkat lunak',
    /install(?:ed|ing)? (?:[a-z]+ ){0,2}(?:software|apps?|applications?|programs?|drivers?)|(?:memasang|menginstal|menginstalasi|pemasangan|instalasi) (?:aplikasi|perangkat lunak|program|software)/,
  ),
  topic(
    'Guest check in',
    'Check in tamu',
    /check(?:ed|ing)? (?:hotel |incoming )?guests? in|check(?:ed|ing)? in (?:hotel )?guests?|guest registration|registrasi tamu|mendaftarkan tamu/,
  ),
  topic(
    'Attendance tracking',
    'Pencatatan kehadiran',
    /attendance (?:reports?|logs?|records?|lists?|sheets?)|(?:updated|took|tracked|recorded) attendance|(?:data|daftar|rekap) kehadiran|(?:mencatat|mendata|merekap) (?:presensi|kehadiran|absensi)/,
  ),
  topic(
    'Visitor registration',
    'Pendaftaran pengunjung',
    /register(?:ed|ing)? visitors|(?:mendata|mendaftarkan|mencatat) pengunjung/,
  ),
  topic(
    'Ticket scanning',
    'Pemindaian tiket',
    /scan(?:ned|ning)? (?:entry |admission |event )?tickets?|memindai tiket/,
  ),
  topic(
    'Interview scheduling',
    'Penjadwalan wawancara',
    /(?:schedul(?:e[ds]?|ing)|coordinat(?:e[ds]?|ing)|arrang(?:e[ds]?|ing)) (?:candidate |applicant |job )?interviews?|(?:menjadwalkan|mengatur jadwal|mengoordinasikan|menyusun jadwal) (?:sesi )?wawancara/,
  ),
  topic(
    'Customer tickets',
    'Tiket pelanggan',
    /(?:customer|help desk|support|service) (?:billing |technical )?tickets?|tiket (?:layanan|bantuan|dukungan)/,
  ),
  topic(
    'Content calendar',
    'Kalender konten',
    /(?:content|posting|editorial|publishing|publication|social media) (?:schedules?|calendars?)|(?:schedul(?:e[ds]?|ing)|plann(?:ed|ing)) (?:social media )?posts|(?:kalender|jadwal) (?:editorial|publikasi|postingan|unggahan|tayang)|menjadwalkan (?:unggahan|konten)/,
  ),
  topic(
    'Application deployment',
    'Deployment aplikasi',
    /deploy(?:ed|ing|ment)? (?:web |mobile |cloud )?(?:services?|apps?|applications?|software|websites?)|(?:deployed|released|pushed) (?:[a-z]+ ){0,3}(?:to|into) production|(?:merilis|menerapkan|melakukan deploy|meluncurkan) aplikasi/,
  ),
  topic(
    'Prototyping',
    'Pembuatan prototipe',
    /(?:interactive|clickable|working) (?:[a-z]+ )?prototypes?|prototipe (?:interaktif|alur|yang bisa diklik)|(?:membuat|merancang) prototipe/,
  ),
  topic(
    'Test automation',
    'Otomatisasi pengujian',
    /automat(?:e[ds]?|ing) (?:browser |unit |software |integration )?tests?|test suites?|(?:pengujian|tes) (?:otomatis|otomasi)|rangkaian (?:pengujian|tes)/,
  ),
  topic(
    'Payroll processing',
    'Pemrosesan gaji',
    /process(?:ed|ing)? payroll|managed payroll|mengelola (?:gaji|penggajian)|memproses gaji/,
  ),
  topic('First aid', 'Pertolongan pertama', /p3k/),
  topic('Patient care', 'Perawatan pasien', /cared for patients?|merawat pasien/),
  topic('Food safety', 'Keamanan pangan', /keamanan makanan/),
  topic('Public speaking', 'Berbicara di depan umum'),
  topic('English language', 'Bahasa Inggris', /english|berbahasa inggris/),
  topic('Indonesian language', 'Bahasa Indonesia', /indonesian|berbahasa indonesia/),
  topic('Technical support', 'Dukungan teknis', /troubleshooting|bantuan teknis|menangani kendala teknis/),
  topic('REST API', 'API REST', /restful apis?|rest apis|api restful|rest endpoints?|endpoint rest/),
  topic(
    'Teamwork',
    'Kerja sama',
    /team work|kolaborasi|berkolaborasi|bekerja sama|collaborat(?:ed|ing) with/,
  ),
  topic('Problem solving', 'Pemecahan masalah', /solved problems?|memecahkan masalah|menyelesaikan masalah/),
  topic('Data collection', 'Pengumpulan data', /collect(?:ed|ing) data|mengumpulkan data/),
  topic(
    'Filing documents',
    'Pengarsipan dokumen',
    /document archiving|filed documents|mengarsipkan (?:berkas|dokumen)/,
  ),
  activity(
    'Cash reconciliation',
    'Rekonsiliasi kas',
    /reconcil(?:e[ds]?|ing)|balanc(?:e[ds]?|ing)|checked against|checked it against|till totals|mencocokkan|selisih(?:nya)?|rekonsiliasi/,
    /cash|till|register|kasir|uang tunai|kas|laci kas/,
  ),
  activity(
    'Checking deliveries',
    'Pemeriksaan barang masuk',
    /check(?:ed|ing)?|match(?:ed|ing)?|verif(?:y|ied|ying)|compar(?:e[ds]?|ing)|mencocokkan|memeriksa|mengecek|memverifikasi/,
    /incoming (?:deliveries|shipments|goods)|purchase orders|barang masuk|barang yang diterima|pesanan pembelian/,
  ),
  activity(
    'Payment collection',
    'Penagihan pembayaran',
    /follow(?:ed|ing)? up|called|contact(?:ed|ing)?|remind(?:ed|ers?|ing)?|collect(?:ed|ing)?|menagih|menindaklanjuti|menghubungi|mengingatkan|mengejar|chase|chasing|chased/,
    /overdue|outstanding|unpaid|past due|belum membayar|tenggat faktur|late payments|jatuh tempo|menunggak|tunggakan|belum dibayar/,
  ),
  activity(
    'Teaching mathematics',
    'Pengajaran matematika',
    /teach(?:ing)?|taught|tutor(?:ed|ing)?|instructed|led lessons|mengajar(?:kan)?|membimbing|mengampu/,
    /maths?|mathematics|algebra|arithmetic|geometry|matematika|aritmetika|aljabar/,
  ),
  activity(
    'Scheduling appointments',
    'Penjadwalan janji temu',
    /book(?:ed|ing)?|schedul(?:e[ds]?|ing)|arrang(?:e[ds]?|ing)|memesan|pemesanan|mengatur|menjadwalkan|mendaftarkan/,
    /appointments?|clinic visits?|their visits|consultations?|konsultasi|slot pemeriksaan|kunjungan pasien|janji temu|jadwal kunjungan/,
  ),
  activity(
    'Campaign analytics',
    'Evaluasi kampanye',
    /measur(?:e[ds]?|ing)|track(?:ed|ing)?|performance|open rates?|click through rates?|mengukur|kinerja|mengevaluasi|persentase|rasio/,
    /email campaigns?|promotional emails?|newsletter|kampanye|surel/,
  ),
  activity(
    'Brewing espresso',
    'Penyeduhan espresso',
    /brew(?:ed|ing)?|prepar(?:e[ds]?|ing)|making|made|pull(?:ed|ing)?|steamed milk|menyeduh|meracik|membuat|mengekstraksi/,
    /espresso|cappuccinos?|lattes?|kapucino|kopi|coffee drinks?/,
  ),
  activity(
    'Password recovery',
    'Pemulihan kata sandi',
    /reset(?:ting)?|restor(?:e[ds]?|ing)|recover(?:ed|ing)?|issu(?:e[ds]?|ing)|temporary|mengatur ulang|menyetel ulang|memulihkan|sementara/,
    /passwords?|kata sandi|sandi akun/,
  ),
  activity(
    'Route planning',
    'Perencanaan rute',
    /plann?(?:ed|ing)?|optimi[sz](?:e[ds]?|ing)|mapped|sequenc(?:ed|ing)|menyusun|mengurutkan|mengoptimalkan|merencanakan/,
    /routes?|delivery stops|rute|alamat pengantaran|urutan pengiriman/,
  ),
  activity(
    'Recording minutes',
    'Pencatatan notulen',
    /tak(?:e|ing)|took|draft(?:ed|ing)?|prepar(?:e[ds]?|ing)|writ(?:e|ing)|wrote|record(?:ed|ing)?|menyusun|mencatat|menulis|membuat/,
    /meeting minutes|minutes of (?:the )?meeting|notulen|notula/,
  ),
  activity(
    'First aid certification',
    'Sertifikasi P3K',
    /certificat(?:e|ion)|certified|sertifikat|sertifikasi|bersertifikat/,
    /first aid|p3k|pertolongan pertama/,
  ),
  activity(
    'Print production',
    'Persiapan cetak',
    /prepar(?:e[ds]?|ing)|produc(?:e[ds]?|ing)|creat(?:e[ds]?|ing)|design(?:ed|ing)?|menyiapkan|membuat|mendesain/,
    /print ready|for print|prepress|siap cetak|untuk dicetak|pracetak/,
  ),
  activity(
    'Interactive wireframes',
    'Purwarupa interaktif',
    /linked|connected|clickable|interactive|interaktif|menghubungkan|bisa diklik/,
    /prototypes?|screens|wireframes?|prototipe|layar aplikasi|purwarupa/,
  ),
]
export const topics = vocabulary.map(({ labels }) => labels)
const calendar = topics.findIndex(([name]) => name === 'Content calendar')
const socialMedia = topics.findIndex(([name]) => name === 'Social media')

function plain(text: string) {
  return text
    .normalize('NFKC')
    .replace(/<[^<>\n]*>/g, ' ')
    .replace(/\S+/g, (word) => (/@|https?:\/\/|www\./i.test(word) ? ' ' : word))
}

export function relatedTopics(text: string) {
  // A count or a hyphen should not obscure the action ("checked 24 orders").
  // Never use words inside a URL, email address or HTML tag as evidence.
  const clean = plain(text)
    .replace(
      /\b(?:\d[\d,.]*\+?|one|two|three|four|five|six|seven|eight|nine|ten|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|several|beberapa)(?=\s)/gi,
      '',
    )
    .replace(/[\s‐‑–—-]+/g, ' ')
  const clauses = clean.split(/[.!?;]/)
  return vocabulary.flatMap(({ pattern, both }, i) =>
    pattern.test(clean) || (both && clauses.some((part) => both[0].test(part) && both[1].test(part)))
      ? [i]
      : [],
  )
}

// Overlap on "data", "project" or a shared verb is not enough. Specific
// phrases, names and task groups still count in either language.
const generic = new Set(
  `
mandatory essential optional desirable before after always needed additional only
requirement require requires skill proficiency proficient tools tool systems system familiar
familiarity advanced basic intermediate daily weekly monthly via per every during used
manage managing managed management prepare prepared preparing create created creating build built develop developed
perform performed organize organized track tracked assist assisted helped coordinate coordinated handled handling
process processing processed checking checked maintain maintained customer customers clients client orders order
project projects data records reports report reporting sales online digital content media service services
design developer engineer software applications platforms solutions queries query server office google
development multiple shared internal external
ensure maintaining others communication operate operated operating know independently efficiently properly safely
independent effectively successful successfully deadlines team members large small duties help companies
harus nilai tambah telah pernah disukai opsional keahlian
terbiasa mahir fasih paham memahami membuat menggunakan mengelola melakukan menyiapkan
menyusun membantu melayani menangani mencatat memproses memeriksa mengatur mengembangkan setiap
mingguan bulanan pelanggan proyek pesanan laporan penjualan layanan pelayanan analisis manajemen
sistem aplikasi konten bahasa melalui menerima berbagai bertanggung aktif saya mandiri mengoperasikan menjalankan efisien efektif aman mengawasi maupun
`
    .trim()
    .split(/\s+/),
)

const aliases = new Map([
  ['nextjs', 'next.js'],
  ['nodejs', 'node.js'],
  ['react.js', 'react'],
  ['reactjs', 'react'],
  ['vue.js', 'vue'],
  ['vuejs', 'vue'],
  ['postgres', 'postgresql'],
  ['golang', 'go'],
  ['msword', 'word'],
  ['korea', 'korean'],
  ['jepang', 'japanese'],
  ['jerman', 'german'],
  ['spanyol', 'spanish'],
  ['prancis', 'french'],
  ['arab', 'arabic'],
  ['belanda', 'dutch'],
  ['italia', 'italian'],
  ['portugis', 'portuguese'],
  ['vietnam', 'vietnamese'],
  ['powerbi', 'power bi'],
  ['ui/ux', 'ux/ui'],
])
export const tools = new Set(
  `
excel sql nosql mysql postgresql mongodb oracle sqlite tableau python java javascript typescript
c c++ c# f# go r ruby rust php kotlin swift dart .net asp.net react node.js vue angular laravel docker
coreldraw opera cloudbeds vhp bpjs kubernetes git github aws azure gcp linux html css figma canva photoshop illustrator indesign
zendesk freshdesk jira hubspot notion trello asana slack playwright cypress selenium postman jest gitlab
flask fastapi django spring rails ruby symfony jquery nuxt svelte elasticsearch hadoop kafka terraform
flutter firebase redis graphql express next.js sketch capcut autocad solidworks blender wordpress shopify
amadeus sabre galileo mailchimp brevo klaviyo accurate jurnal inkscape audacity garageband lightroom premiere davinci
googlemeet microsoftteams aftereffects obs odoo xero zoho midtrans woocommerce shopee tokopedia outlook powerquery looker pandas spss stata matlab zoom
windows macos android ios forklift powerpoint salesforce quickbooks sap xlookup vlookup hlookup
korean japanese mandarin cantonese french german spanish arabic thai dutch italian vietnamese portuguese
`
    .trim()
    .split(/\s+/),
)
for (const name of ['power bi', 'google sheets', 'google docs', 'microsoft office', 'ci/cd']) tools.add(name)

export function evidenceText(text: string, description: boolean) {
  // Keep the action, but never credit a task that someone no longer has to do.
  if (!description)
    text = text.split(
      /\s+(?:(?:agar|supaya)\s+(?:\p{L}+\s+){0,3}tidak (?:perlu|terjadi|terpakai|rusak|pecah|berbenturan|bentrok|bertabrakan|hilang|tercampur|terlambat)|so\s+(?:[a-z]+\s+){0,3}(?:would not|did not|wouldn['’]t|didn['’]t) have to)\b/iu,
      1,
    )[0]
  if (negated(text)) return ''
  if (
    !description &&
    /\b(?:(?:want|hope|plan|willing|eager|would like|wish) to learn|interested in learning|tertarik untuk belajar|(?:ingin|mau|akan) (?:belajar|mempelajari))\b/i.test(
      text,
    )
  )
    return ''
  if (!description)
    text = text.replace(
      /\b(?:(?:prepared|created|drafted|recorded|designed|submitted|provided|checked|completed|compiled|approved|scheduled|booked|signed|processed) by|written by|made by|taken by|(?:yang )?(?:(?:sudah|telah) )?(?:dibuat|dipesan|disetujui|dijadwalkan|ditandatangani|diproses|disusun|ditulis|disiapkan|diperiksa|dicatat|dikerjakan) (?:oleh|kepala|pimpinan|pelanggan|sekretaris|rekan|atasan|anggota|ketua|teman|tim|kolega|supervisor|manajer))\b.*/i,
      '',
    )
  return plain(text)
    .replace(
      /\b(?:to|with|for) (?:the )?(?:already )?(?:shortlisted|selected|screened) (applicants|candidates)\b/gi,
      '$1',
    )
    .replace(/\b(?:bathing|washing) (tubs?|stations?|areas?)\b/gi, '$1')
    .replace(/\bgoogle (?:spreadsheets?|sheet)\b/gi, 'Google Sheets')
    .replace(/\bms\.? office\b/gi, 'Microsoft Office')
    .replace(/\bnode js\b/gi, 'Node.js')
    .replace(/(?<!\.)\bJS\b/g, 'JavaScript')
    .replace(/\bgoogle meet\b/gi, 'GoogleMeet')
    .replace(/\b(?:microsoft|ms) teams\b/gi, 'MicrosoftTeams')
    .replace(/\b(?:accurate|jurnal)\b/gi, (word) =>
      /\b(?:akuntansi|pembukuan|keuangan|transaksi|laporan|kas|penjualan|pembelian|software|accounting|bookkeeping|accurate online)\b/i.test(
        text,
      )
        ? word
        : ' ',
    )
    .replace(/\b(?:adobe )?after effects\b/gi, 'AfterEffects')
}

export function evidenceKeys(text: string, description: boolean, terms: Terms) {
  const keys = new Set<string>()
  const wording = evidenceText(text, description)
  if (!wording) return keys
  for (const { key, label } of terms(wording, description)) {
    if (key === 'go' && label === 'go') continue
    if (!generic.has(key)) keys.add(aliases.get(key) ?? key)
  }
  const matches = relatedTopics(wording)
  // A more precise action should not lose to a broad channel mention.
  const hasCalendar = matches.includes(calendar)
  const focused = description && matches.some((i) => vocabulary[i].both)
  for (const index of matches) {
    if (focused && !vocabulary[index].both) continue
    if (description && hasCalendar && index === socialMedia) continue
    keys.add('#' + index)
  }
  return keys
}

export function matchedTopics(keys: Set<string>, lineKeys: Set<string>) {
  return Array.from(keys)
    .filter((key) => key.startsWith('#') && lineKeys.has(key))
    .map((key) => Number(key.slice(1)))
}

export function evidenceScore(keys: Set<string>, lineKeys: Set<string>): number {
  let tasks = 0,
    names = 0,
    words = 0
  let asksForTool = false,
    asksForTask = false
  for (const key of keys) {
    if (tools.has(key)) {
      asksForTool = true
      if (lineKeys.has(key)) names++
    } else if (key.startsWith('#')) {
      asksForTask = true
      if (lineKeys.has(key)) tasks++
    } else if (lineKeys.has(key)) words++
  }
  // A related task alone cannot prove use of a named tool. Likewise a
  // generic word in the requirement cannot substitute for the task.
  if ((asksForTool && !names) || (asksForTask && !tasks)) return 0
  // For an unfamiliar multi-word activity, a shared noun alone cannot
  // establish the action. Leave the choice to the writer.
  if (!names && !tasks && keys.size > 1 && words < 2) return 0
  return 8 * names + 6 * tasks + Math.min(3, words)
}
