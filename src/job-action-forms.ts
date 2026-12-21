// Expand only known action tokens when building the indexes. Keep nouns that
// name the work (penjadwalan), leaving objects like jadwal to the task lists.
const groups = `memeriksa periksa pemeriksaan diperiksa meriksa periksain
mengecek cek pengecekan dicek ngecek ngecekin cekin
membuat membuatkan buatkan dibikin dibuat dibuatkan pembuatan bikin bikinin ngebuat
menyiapkan siapkan menyiapin nyiapin siapin disiapkan penyiapan mempersiapkan dipersiapkan persiapan
menyusun susun disusun penyusunan nyusun nyusunin
mencatat catat mencatatkan pencatatan dicatat dicatatkan nyatat nyatet catet
mengatur atur pengaturan diatur ngatur ngaturin
mengelola kelola pengelolaan dikelola ngelola
memantau pantau pemantauan dipantau mantau
menangani tangani penanganan ditangani nangani nanganin
mengurus urus pengurusan diurus ngurus ngurusin
menulis menuliskan tulis tuliskan penulisan ditulis dituliskan nulis nulisin
merancang rancang perancangan dirancang ngerancang
mendata pendataan didata ngedata
memproses pemrosesan diproses memroses memproseskan memprosesnya
memasang pasang dipasang pemasangan masang pasangin
memperbarui memperbaharui perbarui perbaharui pembaruan pembaharuan diperbarui diperbaharui
menata penataan ditata nata menatanya
merekap rekap direkap perekapan merekapitulasi rekapitulasi direkapitulasi ngerekap
memperbaiki perbaiki perbaikan diperbaiki membetulkan dibetulkan betulin benerin memperbaikinya
mengembangkan kembangkan dikembangkan pengembangan ngembangin
mengoordinasikan mengkoordinasikan koordinasikan dikoordinasikan koordinasi pengoordinasian berkoordinasi
memastikan pastikan dipastikan mastiin
membersihkan bersihkan dibersihkan pembersihan bersihin ngebersihin membersihkannya
menerima penerimaan diterima nerima nerimain
mengumpulkan kumpulkan pengumpulan dikumpulkan ngumpulin kumpulin
mengukur ukur pengukuran diukur ngukur
mengganti ganti penggantian diganti gantiin
menjalankan jalankan dijalankan ngejalanin jalanin
menjadwalkan jadwalkan dijadwalkan penjadwalan ngejadwalin
mengirim mengirimkan kirim kirimkan dikirim dikirimkan pengiriman ngirim ngirimin kirimin
memandu pandu pemanduan dipandu mandu
memberikan memberi beri berikan diberikan diberi pemberian ngasih
melaporkan lapor laporkan pelaporan dilaporkan ngelapor ngelaporin
mengisi pengisian diisi mengisikan isikan diisikan ngisi ngisiin
mencari cari pencarian dicari nyari mencarikan carikan dicarikan nyariin
mencocokkan cocokkan dicocokkan pencocokan mencocokan dicocokan nyocokin cocokin
melayani layani dilayani pelayanan ngelayanin layanin
menghitung hitung perhitungan penghitungan dihitung ngitung ngitungin
menganalisis menganalisa analisis analisa dianalisis dianalisa penganalisisan
menggunakan gunakan penggunaan digunakan memakai pakai dipakai pemakaian pake
membagikan bagikan pembagian dibagikan bagiin ngebagiin
merapikan rapikan dirapikan rapiin ngerapiin merapihkan rapihin
mengambil ambil pengambilan diambil mengambilkan ambilkan ngambil ngambilin
menyesuaikan sesuaikan disesuaikan penyesuaian nyesuaiin
membantu bantu dibantu membantuin bantuin ngebantu
menerapkan terapkan penerapan diterapkan nerapin
mengawasi awasi diawasi pengawasan ngawasin
menginput menginputkan penginputan diinput diinputkan mengentri dientri nginput
mendampingi dampingi didampingi pendampingan dampingin
membangun bangun dibangun pembangunan ngebangun
mendokumentasikan dokumentasikan dokumentasi pendokumentasian didokumentasikan dokumentasiin
memilah pilah pemilahan dipilah milah
mengadakan adakan diadakan ngadain
memverifikasi verifikasi diverifikasi memverifikasikan
memasukkan masukkan memasukan dimasukkan dimasukan masukin masukkin
memimpin pimpin dipimpin mimpin
mengidentifikasi identifikasi diidentifikasi pengidentifikasian
memesan pemesanan dipesan memesankan pesankan pesen pesenin mesen
mengonfirmasi mengkonfirmasi konfirmasi dikonfirmasi konfirmasikan mengonfirmasikan konfirmasinya
menemukan temukan ditemukan penemuan nemuin
menerbitkan terbitkan diterbitkan penerbitan nerbitin
membawakan bawakan dibawakan bawain
menilai penilaian dinilai menilainya
menjelaskan jelaskan penjelasan dijelaskan jelasin ngejelasin
mencuci cuci pencucian dicuci nyuci cuciin
menelusuri telusuri penelusuran ditelusuri
membandingkan bandingkan perbandingan dibandingkan membandingkannya bandingin
menyelesaikan selesaikan penyelesaian diselesaikan nyelesaiin selesaiin
menyerahkan serahkan penyerahan diserahkan nyerahin serahin
mendaftarkan daftarkan pendaftaran didaftarkan daftarin ngedaftarin
melatih latih pelatihan dilatih ngelatih
menjaga jaga penjagaan dijaga jagain ngejaga
mengoperasikan operasikan pengoperasian dioperasikan ngoperasiin
menguji uji pengujian diuji nguji mengetes dites ngetes
mencetak cetak pencetakan dicetak nyetak cetakin
mengelompokkan kelompokkan pengelompokan dikelompokkan mengelompokan dikelompokan ngelompokin
meneliti penelitian diteliti
melacak lacak pelacakan dilacak ngelacak
melengkapi lengkapi dilengkapi ngelengkapin lengkapin
membimbing bimbing bimbingan dibimbing membimbingnya
mengatasi atasi diatasi mengatasinya ngatasin
memotong potong pemotongan dipotong motong potongin
menentukan tentukan penentuan ditentukan nentuin
menjawab dijawab njawab ngejawab jawabin
menyampaikan sampaikan penyampaian disampaikan nyampein sampein
mengarahkan arahkan pengarahan diarahkan ngarahin arahin
memvalidasi validasi divalidasi
mendeteksi deteksi pendeteksian dideteksi
meninjau tinjau peninjauan ditinjau
menyajikan sajikan penyajian disajikan nyajiin
mengevaluasi evaluasi dievaluasi pengevaluasian
mengemas kemas pengemasan dikemas ngemas kemasin
membungkus bungkus pembungkusan dibungkus bungkusin ngebungkus
mengantar mengantarkan antarkan pengantaran diantar diantarkan ngantar nganter nganterin anterin
merangkum rangkum perangkuman dirangkum ngerangkum
menyortir sortir penyortiran disortir nyortir
menghubungi hubungi dihubungi ngehubungin hubungin
menandai tandai penandaan ditandai nandain
mengolah olah pengolahan diolah ngolah
menyunting sunting penyuntingan disunting
mengajar mengajari mengajarkan ajar ajari ajarkan pengajaran diajar diajari diajarkan ngajar ngajarin
mengikuti ikuti diikuti ngikutin
menyetel setel penyetelan disetel nyetel
menambahkan tambah tambahkan ditambah ditambahkan penambahan menambah nambah nambahin tambahin
mendesain didesain pendesainan mendisain ngedesain
meneruskan teruskan penerusan diteruskan nerusin
menghubungkan hubungkan dihubungkan nyambungin menyambungkan disambungkan sambungkan
mendistribusikan distribusikan pendistribusian distribusi didistribusikan
memindai pindai pemindaian dipindai mindai
meminta minta diminta mintain
membagi dibagi ngebagi
menutup tutup penutupan ditutup nutup
merencanakan rencanakan perencanaan direncanakan ngerencanain
menyelenggarakan selenggarakan penyelenggaraan diselenggarakan
menempelkan tempelkan penempelan ditempelkan menempel ditempel tempel nempel nempelin
menimbang timbang penimbangan ditimbang nimbang
menggosok gosok digosok penggosokan nggosok
merawat rawat perawatan dirawat ngerawat
menanggapi tanggapi ditanggapi nanggepin
menindaklanjuti tindaklanjuti ditindaklanjuti menindaklanjutin
mengangkat angkat pengangkatan diangkat ngangkat
mengontrol pengontrolan dikontrol ngontrol
mengajukan ajukan pengajuan diajukan ngajuin
memindahkan pindahkan pemindahan dipindahkan memindah dipindah mindahin pindahin
menggabungkan gabungkan penggabungan digabungkan digabung gabungin
melaksanakan laksanakan pelaksanaan dilaksanakan
menunjukkan tunjukkan ditunjukkan menunjukan ditunjukan nunjukin
merekomendasikan rekomendasikan direkomendasikan ngerekomendasiin
memisahkan pisahkan pemisahan dipisahkan dipisah misahin pisahin
mengunggah unggah pengunggahan diunggah mengupload diupload ngunggah
menerangkan terangkan diterangkan nerangin
mencampur campur pencampuran dicampur mencampurkan dicampurkan nyampur
menggambar digambar penggambaran ngegambar
merespons merespon direspons direspon meresponi
mengedit pengeditan diedit ngedit ngeditin
mengimplementasikan implementasikan implementasi diimplementasikan pengimplementasian
menyimpan simpan penyimpanan disimpan nyimpen nyimpan simpen
mengoreksi mengkoreksi koreksi dikoreksi pengoreksian ngoreksi
menghimpun himpun penghimpunan dihimpun
mengingatkan ingatkan diingatkan ngingetin ingetin
melabeli melabelkan pelabelan dilabeli dilabelkan
memilih pilih pemilihan dipilih memilihkan dipilihkan milih milihin
menyarankan sarankan disarankan nyaranin
mengoptimalkan optimalkan pengoptimalan dioptimalkan mengoptimasi dioptimasi optimasi
menyediakan sediakan penyediaan disediakan nyediain
menawarkan tawarkan penawaran ditawarkan nawarin
mengamati amati pengamatan diamati ngamatin
memonitor dimonitor memonitoring
menagih tagih penagihan ditagih nagih
mengetik ketik pengetikan diketik ngetik
mengarsipkan arsipkan pengarsipan diarsipkan mengarsip diarsip ngarsipin
memutakhirkan mutakhirkan pemutakhiran dimutakhirkan
mengembalikan kembalikan pengembalian dikembalikan kembaliin balikin
mengepak pengepakan dipak ngepak
meracik racik peracikan diracik ngeracik
membalas balas dibalas bales ngebales
mengurutkan urutkan pengurutan diurutkan ngurutin urutin
merekam rekam perekaman direkam ngerekam
merakit rakit perakitan dirakit ngerakit
meningkatkan tingkatkan peningkatan ditingkatkan ningkatin
membeli beli pembelian dibeli membelikan dibelikan belikan beliin
menyalin salin penyalinan disalin nyalin
menghapus hapus penghapusan dihapus ngapus hapusin
menyeleksi seleksi penyeleksian diseleksi
memfasilitasi fasilitasi difasilitasi
memasak masak dimasak memasakkan masakin
menyeduh seduh penyeduhan diseduh nyeduh
memperkenalkan perkenalkan pengenalan diperkenalkan ngenalin
menerjemahkan menerjemah terjemahkan diterjemahkan penerjemahan nerjemahin
menjual jual penjualan dijual ngejual jualan
memasarkan pasarkan pemasaran dipasarkan masarin
menelepon menelpon ditelepon ditelpon nelepon nelpon
memotret pemotretan dipotret motret
membayar bayar dibayar pembayaran membayarkan dibayarkan bayarin
menyetor setor penyetoran disetor menyetorkan disetorkan nyetor
membukukan dibukukan pembukuan
membuka buka pembukaan dibuka bukain
menyaring saring penyaringan disaring nyaring
merekrut rekrut perekrutan direkrut ngerekrut
mengundang undang diundang ngundang
mewawancarai diwawancarai mewawancara wawancarai
menyambut sambut penyambutan disambut nyambut
menyapa sapa disapa nyapa
menjemput jemput penjemputan dijemput njemput ngejemput
mengangkut angkut pengangkutan diangkut ngangkut
mengemudikan kemudikan dikemudikan menyetir disetir nyetir
mengendarai kendarai dikendarai ngendarain
memelihara pelihara pemeliharaan dipelihara melihara
menanam tanam penanaman ditanam nanam
menyiram siram penyiraman disiram nyiram
memangkas pangkas pemangkasan dipangkas
menjahit jahit penjahitan dijahit njahit ngejahit
menyetrika menyeterika setrika seterika disetrika diseterika nyetrika
melipat lipat pelipatan dilipat ngelipat
memanggang panggang pemanggangan dipanggang manggang
menakar takar penakaran ditakar nakar
menghidangkan hidangkan dihidangkan penghidangan
menyapu sapu penyapuan disapu nyapu
mengepel pel pengepelan dipel ngepel
mensterilkan sterilkan disterilkan sterilisasi
menginstal menginstall instalasi diinstal diinstall penginstalan
mencadangkan cadangkan dicadangkan pencadangan
memulihkan pulihkan pemulihan dipulihkan
mengunduh unduh pengunduhan diunduh
mengintegrasikan integrasikan diintegrasikan pengintegrasian integrasi
mengonfigurasi mengkonfigurasi dikonfigurasi konfigurasi pengonfigurasian
mempromosikan promosikan dipromosikan promosi promosiin
menayangkan tayangkan penayangan ditayangkan nayangin
memproduksi diproduksi memproduksikan
menyebarkan sebarkan penyebaran disebarkan menyebar disebar nyebarin`

const alternatives = new Map<string, string[]>()
for (const row of groups.split('\n')) {
  const forms = row.split(' ')
  for (const form of forms) alternatives.set(form, forms)
}

export function actionForms(action: string): string[] {
  return alternatives.get(action)?.filter((word) => word !== action) ?? []
}
