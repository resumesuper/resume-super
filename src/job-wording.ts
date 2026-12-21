import { actionForms } from './job-action-forms'

// Use related wording as a secondary signal. A verb alone (or two
// related verbs) is never enough. These groups convey broad meaning, so a
// candidate discovered this way always needs the writer's confirmation.
const variants = [
  'schedule reschedule book booked arrange organize organise plan calendar coordinate mengatur menjadwalkan jadwal menyelaraskan merencanakan mengoordinasikan menyiapkan',
  'review verify check inspect confirm assess evaluate examine monitor memeriksa mengecek memverifikasi memastikan mencocokkan memantau membandingkan menilai',
  'draft author write wrote written summarize record describe note compile log document menulis menyusun mencatat mendokumentasikan merekap merangkum',
  'assist help support guide advise explain show teach taught demonstrate train coach mentor tutor membantu mendampingi memandu menjelaskan membimbing memperagakan melatih mengajarkan mengajar',
  'prepare build built develop produce create make made design set membuat menyiapkan menyusun merancang mengembangkan membangun menghasilkan',
  'respond handle answer manage operate run ran work use operated menangani mengelola mengoperasikan menggunakan menjalankan melayani memakai',
  'send sent deliver distribute issue share hand mengirim mengirimkan memberikan menyerahkan menerbitkan mendistribusikan membagikan',
  'obtain collect gather receive take took accept mengumpulkan menerima mengambil meminta',
  'track trace locate monitor follow memantau mengawasi melacak menelusuri',
  'test troubleshoot fix repair patch diagnose resolve solve correct restore memperbaiki menangani mengatasi menguji memulihkan menyelesaikan',
  'place arrange position set put lay display install setup connect menempatkan menata meletakkan memasang menyambungkan menampilkan menghubungkan melakukan',
  'sort classify categorize organise organize group separate file archive divide mengelompokkan memisahkan menata mengarsipkan menyortir memilah',
  'introduce advise recommend promote present sell sold offer suggest menawarkan mempromosikan menyarankan menjual merekomendasikan mengenalkan',
  'edit proofread revise correct adjust change update modify cut mengedit menyunting mengubah memperbaiki memperbarui menyesuaikan memperbaharui',
  'lead led manage supervise coordinate guide direct run ran memimpin mengatur mengawasi mengarahkan memandu mengelola',
  'call contact reach phone remind follow menghubungi mengingatkan menelepon menindaklanjuti',
  'calculate count quantify weigh measure total tally reconcile menghitung menjumlahkan menimbang mengukur merekap',
  'pack wrap box seal bundle mengepak mengemas membungkus menyegel',
  'clean wash scrub sanitise sanitize disinfect mencuci membersihkan menyikat mensterilkan',
  'store file save enter input register record log maintain memasukkan menyimpan mencatat menginput mengarsipkan mendata mendaftarkan',
  'translate interpret localize localise menerjemahkan mengalihbahasakan',
  'serve present deliver bring brought menyediakan melayani menyajikan membawakan',
  'fit adjust install assemble attach set pasang memasang menyetel merakit menyesuaikan',
  'balance reconcile match compare crosscheck mencocokkan membandingkan merekonsiliasi',
  'reduce cut lower decrease minimize shorten mempercepat mengurangi mempersingkat menurunkan',
  'improve grow boost increase expand raise meningkatkan menambah memperluas menaikkan',
  'publish post upload release share mengunggah menerbitkan memublikasikan memposting membagikan',
  'research analyze analyse evaluate investigate audit meneliti menganalisis menyelidiki menelaah',
  'receive take accept took answer handle pick collect menerima mengambil menjawab menangani',
  'restock replenish refill mengisi menambah memajang',
  'operate drive drove transport carry mengoperasikan mengemudikan mengangkut membawa mengendarai',
]
const objects = [
  'vendor supplier pemasok penyedia',
  'attendee participant delegate visitor guest peserta tamu pengunjung delegasi',
  'enquiry inquiry question pertanyaan',
  'press media pers',
  'consumer buyer customer client shopper pelanggan pembeli konsumen klien',
  'staff employee personnel worker coworker staf pegawai karyawan rekan petugas',
  'student pupil learner child murid siswa pelajar anak',
  'dispatch shipping shipment courier ekspedisi pengiriman kurir',
  'pickup collection penjemputan pengambilan',
  'parcel package paket kiriman',
  'delivery pengantaran pengiriman',
  'vehicle van car truck fleet kendaraan armada mobil truk',
  'location position lokasi posisi',
  'written writing tulisan penulisan',
  'layout tampilan desain',
  'responsive responsif',
  'mobile phone ponsel smartphone seluler telepon',
  'website site situs web',
  'error mistake bug defect issue kesalahan galat masalah gangguan kendala',
  'application app aplikasi',
  'device perangkat alat',
  'screen layar',
  'press print printing cetak percetakan',
  'audio sound suara',
  'photo photograph picture image gambar foto',
  'white putih',
  'campaign kampanye',
  'performance kinerja',
  'email surel',
  'report laporan',
  'content konten',
  'monthly bulanan',
  'weekly mingguan',
  'software program',
  'file folder berkas',
  'document dokumen',
  'meeting rapat pertemuan',
  'contract agreement kontrak perjanjian',
  'original asli sumber source',
  'mail post korespondensi surat',
  'archive arsip',
  'bill invoice tagihan faktur',
  'purchase pembelian procurement purchasing pengadaan',
  'payment pembayaran',
  'expense expenses pengeluaran biaya',
  'training instruction pelatihan',
  'shift sif giliran',
  'math maths mathematics matematika',
  'score grade nilai',
  'class kelas',
  'attendance kehadiran absensi',
  'sms text pesan',
  'registration pendaftaran registrasi',
  'thank gratitude appreciation terima penghargaan',
  'interview wawancara pewawancara',
  'route rute',
  'ball bola',
  'onboarding induction orientation orientasi pengenalan',
  'recruitment recruiting perekrutan rekrutmen',
  'scheduling calendar timetable jadwal kalender',
  'inventory stock stok persediaan',
  'packaging kemasan',
  'live langsung',
  'social sosial',
  'developer programmer pengembang',
  'online daring',
  'ads advertising advertisement iklan',
  'visit appointment kunjungan kontrol',
  'drug medication medicine obat',
  'disease illness penyakit',
  'school sekolah',
  'room kamar ruangan',
  'kitchen dapur',
  'event acara',
  'volunteer relawan',
  'sign signage petunjuk rambu',
  'feedback suggestion masukan saran umpan',
  'temperature suhu',
  'sale penjualan',
  'account akun rekening',
  'price harga biaya',
  'quote quotation penawaran',
  'form formulir',
  'address alamat',
  'chair seat kursi',
  'guide panduan petunjuk',
  'shop store toko',
  'aeroplane flight penerbangan',
  'team tim kelompok',
  'crew kru',
  'trip perjalanan',
  'reservation booking reservasi pemesanan',
  'catalog catalogue katalog',
  'tool equipment alat peralatan',
  'dog anjing',
  'cat kucing',
  'pasien patient',
  'complaint keluhan komplain pengaduan',
  'ticket tiket',
  'change amendment update perubahan pembaruan',
  'conflict clash overlap bentrok konflik',
  'safety keselamatan keamanan',
  'quality mutu kualitas',
  'damage broken kerusakan rusak',
  'order pesanan orderan pemesanan',
  'refund pengembalian penggantian',
  'cash tunai kas uang',
  'receipt proof bukti kuitansi kwitansi nota struk',
  'balance saldo',
  'transaction transaksi',
  'tax pajak',
  'budget anggaran',
  'bank banking perbankan',
  'wage pay salary payroll gaji upah penggajian',
  'estimate estimation estimasi perkiraan',
  'deadline tenggat',
  'daily harian',
  'number nomor angka',
  'summary recap ringkasan rangkuman rekap',
  'letter surat',
  'minute minutes notulensi notulen',
  'workshop lokakarya',
  'lesson materi pelajaran',
  'session sesi',
  'promotion promo promosi',
  'design illustration graphic desain ilustrasi grafis',
  'article artikel',
  'copy caption takarir',
  'audience viewer penonton pemirsa audiens',
  'clip video footage rekaman',
  'subtitle caption takarir teks',
  'comment komentar',
  'translation terjemahan',
  'newsletter buletin nawala',
  'channel saluran kanal',
  'platform marketplace lokapasar',
  'network jaringan',
  'computer komputer pc',
  'printer pencetak',
  'table tabel',
  'sheet spreadsheet lembar',
  'graph chart grafik diagram',
  'equipment machine mesin',
  'maintenance perawatan pemeliharaan',
  'repair perbaikan',
  'shelf shelves rack rak',
  'warehouse gudang',
  'material bahan',
  'expiry expiration expired kedaluwarsa kadaluarsa',
  'menu hidangan',
  'food meal dish hidangan makanan masakan',
  'drink beverage minuman',
  'ingredient bahan',
  'tool utensil peralatan perkakas',
  'restaurant restoran',
  'cleanliness hygiene kebersihan',
  'seat seating kursi duduk',
  'admission entry masuk',
  'door gate pintu gerbang',
  'queue antrean antrian',
  'passenger penumpang',
  'floor lantai',
  'building gedung bangunan',
  'waste trash garbage sampah limbah',
  'weight berat bobot',
  'size measurement ukuran',
  'loading unloading muat bongkar',
]
const meanings = new Map<string, number[]>()
const verbs = variants.length
for (const [i, group] of [...variants, ...objects].entries()) {
  for (const key of group.split(' ')) {
    for (const word of i < verbs ? [key, ...actionForms(key)] : [key]) {
      const list = meanings.get(word) ?? []
      if (!list.includes(i)) list.push(i)
      meanings.set(word, list)
    }
  }
}

function bases(word: string) {
  const forms = [word]
  if (word.length > 4) {
    if (word.endsWith('ies') || word.endsWith('ied')) forms.push(word.slice(0, -3) + 'y')
    if (word.endsWith('s')) forms.push(word.slice(0, -1))
    if (/(?:ing|ed)$/.test(word)) {
      const root = word.replace(/(?:ing|ed)$/, '')
      forms.push(root, root + 'e')
      if (/(.)\1$/.test(root)) forms.push(root.slice(0, -1))
    }
    if (word.endsWith('nya')) forms.push(word.slice(0, -3))
  }
  return forms
}
const ignored =
  /^(?:need|experience|previous|knowledge|familiar|necessary|essential|new|baru|staff|staf|candidate|applicant|employee|able|using|used|work|working|prior|position|must|would|with|from|will|before|should|required|requirement|your|their|this|that|what|have|which|about|strong|some|ability|prefer|preferred|welcome|helpful|either|each|customer|client|team|data|product|wajib|kami|kandidat|pelamar|melakukan|pernah|terbiasa|pengalaman|mampu|diutamakan|memiliki|bisa|harus|sebagai|dengan|yang|untuk|atau|dalam|lebih|dari|pada|saat|anda|sebelum|bidang|akan|setiap|menjadi|nilai|tambah|tanpa|sesuai|sama|pelanggan|produk|tugas|kerja|sudah|digunakan|menggunakan|tanggung|jawab|pelayanan)$/
export function wording(text: string) {
  const skills = new Set<number>(),
    nouns = new Map<string, string>()
  for (const token of text.toLowerCase().match(/\p{L}{3,}/gu) ?? []) {
    const forms = bases(token)
    let verb = false
    for (const word of forms) {
      // A sales area or hiring preference is context, not an action.
      if (/^(?:penjualan|pengiriman|pembayaran|pembelian|tambah|terima|buat|dapat)$/.test(word)) continue
      for (const i of meanings.get(word) ?? []) {
        if (i < verbs) {
          skills.add(i)
          verb = true
        } else if (!ignored.test(word)) nouns.set(':' + i, token)
      }
    }
    if (!verb && !forms.some((w) => ignored.test(w))) {
      for (const word of forms) if (word.length >= 4) nouns.set(word, token)
    }
  }
  return { skills, nouns }
}
export function sharedWording(request: ReturnType<typeof wording>, line: ReturnType<typeof wording>) {
  const objects = new Set<string>(),
    found = new Set<string>()
  for (const [key, value] of request.nouns) {
    const other = line.nouns.get(key)
    if (other) {
      objects.add(value)
      found.add(other)
    }
  }
  const count = Math.min(objects.size, found.size)
  const sameVerb = [...request.skills].some((i) => line.skills.has(i))
  return { count, sameVerb, words: [...objects] }
}
