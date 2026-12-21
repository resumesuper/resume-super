import { notes } from './design-copy'
import { descriptions } from './template-id'
import { templates } from './catalog'
import { id as inspection } from './inspection-id'
import { id as library } from './library-id'
import { id as examples } from './guidance-id'
import { id as versions } from './versions-id'
import { id as imports } from './importer-id'

const id: Record<string, string> = {
  ...inspection,
  'Plan your letter': 'Rancang surat Anda',
  'Suggested sections': 'Bagian yang disarankan',
  'Stories and publications': 'Artikel dan publikasi',
  'Projects and tools': 'Proyek dan alat',
  'Publications and research': 'Publikasi dan riset',
  'Leadership and board roles': 'Kepemimpinan dan dewan',
  'Languages and qualifications': 'Bahasa dan kualifikasi',
  'Credits and training': 'Kredit dan pelatihan',
  'Selected stories': 'Artikel pilihan',
  'Editorial experience': 'Pengalaman editorial',
  'Selected projects': 'Proyek pilihan',
  'Tools and techniques': 'Alat dan teknik',
  Publications: 'Publikasi',
  'Research and teaching': 'Riset dan pengajaran',
  'Grants and honors': 'Hibah dan penghargaan',
  Methods: 'Metode',
  'Executive profile': 'Profil eksekutif',
  'Leadership experience': 'Pengalaman kepemimpinan',
  'Board service': 'Pengalaman dewan',
  Credits: 'Kredit produksi',
  Training: 'Pelatihan',
  Production: 'Produksi',
  'Role or credit': 'Peran atau kredit',
  'Company or director': 'Perusahaan atau sutradara',
  'Publication title': 'Judul publikasi',
  'Journal or publisher': 'Jurnal atau penerbit',
  Authors: 'Penulis',
  'Story title': 'Judul artikel',
  Publication: 'Media',
  'Board role': 'Jabatan dewan',
  'Project title': 'Judul proyek',
  Client: 'Klien',
  'Creative or standard PDF': 'PDF kreatif atau standar',
  'Creative PDF': 'PDF kreatif',
  'Standard PDF': 'PDF standar',
  'Job in this tab': 'Lowongan di tab ini',
  'Return to job': 'Lanjutkan',
  'Clear job description': 'Hapus deskripsi lowongan',
  Standard: 'Standar',
  'Your current design, including any visible images.': 'Desain saat ini, termasuk gambar yang terlihat.',
  'Same text and links in one column, without images.':
    'Teks dan tautan yang sama dalam satu kolom, tanpa gambar.',
  'Add project image': 'Tambah gambar proyek',
  'Project image': 'Gambar proyek',
  'Remove image': 'Hapus gambar',
  'Replace image': 'Ganti gambar',
  'Add a project title to show this image in portfolio layouts. Other layouts and the standard PDF omit it. Use a JPG, PNG or WebP. The center is cropped to 3:2.':
    'Tambahkan judul proyek untuk menampilkan gambar ini di tata letak portofolio. Tata letak lain dan PDF standar tidak menyertakannya. Gunakan JPG, PNG, atau WebP. Bagian tengah dipotong dengan rasio 3:2.',
  'A project image could not load. Replace it or choose Standard PDF.':
    'Gambar proyek tidak bisa dimuat. Ganti gambar atau pilih PDF standar.',
  'Link project title': 'Tautkan judul proyek',
  'Add a project title before linking it.': 'Tambahkan judul proyek sebelum membuat tautan.',
  ...examples,
  ...versions,
  ...imports,
  ...library,
  ...Object.fromEntries(templates.map((t) => [notes[t.id], descriptions[t.id]])),
  'Text preview': 'Pratinjau teks',
  'Writing tools': 'Alat penulisan',
  'Compare a job': 'Bandingkan lowongan',
  'Save a backup': 'Simpan cadangan',
  Manage: 'Kelola',
  'Edit details': 'Edit data',
  'Duplicate bullet': 'Gandakan poin',
  Templates: 'Templat',
  Fonts: 'Huruf',
  Layout: 'Tata letak',
  'Hide photo': 'Sembunyikan foto',
  'Photo hidden': 'Foto disembunyikan',
  'Photo replaced. It stays hidden until you show it in Design.':
    'Foto diganti. Foto tetap tersembunyi hingga Anda menampilkannya di Desain.',
  'Page numbers': 'Nomor halaman',
  'Hidden photos stay in your editable backup.':
    'Foto yang disembunyikan tetap ada di cadangan yang bisa diedit.',
  'More download options': 'Pilihan unduhan lain',
  'Download options': 'Pilihan unduhan',
  'File name': 'Nama berkas',
  'Plain text': 'Teks biasa',
  'Keep this layout when you send or print it.': 'Tata letak tetap sama saat dikirim atau dicetak.',
  'Edit in Word. Columns and page breaks may change.': 'Edit di Word. Kolom dan batas halaman bisa berubah.',
  'Paste your words into an application form.': 'Tempel teks ke formulir lamaran.',
  'Includes both documents, hidden details and photos.':
    'Mencakup kedua dokumen, data tersembunyi, dan foto.',
  'Includes hidden details and photos. Open it in ResumeSuper.':
    'Termasuk data tersembunyi dan foto. Buka di ResumeSuper.',
  Page: 'Halaman',
  'Free Resume Builder & PDF Editor | ResumeSuper': 'Pembuat CV dan Editor PDF Gratis | ResumeSuper',
  'ResumeSuper home': 'Beranda ResumeSuper',
  'Rename resume': 'Ganti nama CV',
  'Opening…': 'Membuka…',
  'Start yours': 'Buat CV',
  'Create a separate resume with no example text or photo.': 'Buat CV terpisah tanpa teks atau foto contoh.',
  Undo: 'Urungkan',
  'Undo (Ctrl/⌘ Z)': 'Urungkan (Ctrl/⌘ Z)',
  Redo: 'Ulangi',
  'Redo (Ctrl/⌘ Shift Z)': 'Ulangi (Ctrl/⌘ Shift Z)',
  Preview: 'Pratinjau',
  'Back to editor': 'Kembali ke editor',
  'There’s nothing to preview yet. Empty fields stay out of your PDF.':
    'Belum ada isi untuk ditampilkan. Kolom kosong tidak muncul di PDF.',
  'Enter your name': 'Masukkan nama Anda',
  'Download PDF': 'Unduh PDF',
  'Free resume builder': 'Pembuat CV gratis',
  'Resume tools': 'Alat CV',
  'Editor controls': 'Kontrol editor',
  Content: 'Isi',
  Design: 'Desain',
  'Help & shortcuts': 'Bantuan',
  'Enter for the next field': 'Enter untuk kolom berikutnya',
  'Press Enter in a short field to move to the next detail. Tab also reaches buttons and headings.':
    'Tekan Enter di kolom singkat untuk beralih ke kolom berikutnya. Tab juga menjangkau tombol dan judul.',
  'Document options': 'Opsi dokumen',
  'Close tools': 'Tutup alat',
  Tools: 'Alat',
  Review: 'Periksa',
  'Compare a job description': 'Bandingkan deskripsi pekerjaan',
  'Compare job postings': 'Bandingkan lowongan',
  'Interview practice': 'Latihan wawancara',
  'Rewrite with AI': 'Tulis ulang dengan AI',
  'Sign in': 'Masuk',
  'AI account': 'Akun AI',
  'Tailor for a job': 'Sesuaikan CV',
  'Compare, rewrite and save a copy': 'Bandingkan, ubah, dan simpan salinan',
  'Find skills shared by two or three jobs.': 'Cari keahlian yang sama di dua atau tiga lowongan.',
  'Explain a bullet or try a work sample.': 'Jelaskan satu poin atau coba latihan kerja.',
  'Could not load this tool. Close and try again.': 'Alat ini gagal dimuat. Tutup dan coba lagi.',
  'Zoom out': 'Perkecil',
  'Zoom in': 'Perbesar',
  'Reset zoom': 'Atur ulang tampilan',
  'Fit page': 'Paskan halaman',
  'Editable resume': 'CV yang dapat diedit',
  'Resume preview': 'Pratinjau CV',
  'Resume canvas': 'Halaman CV',
  'Review resume': 'Periksa CV',
  Language: 'Bahasa',
  'Choose language': 'Pilih bahasa',
  'This changes the editor and new section headings. Your existing text stays the same.':
    'Bahasa editor dan judul bagian baru akan berubah. Teks yang sudah ada tetap sama.',
  Close: 'Tutup',
  Apply: 'Terapkan',
  'Save name': 'Simpan nama',
  'Resume name': 'Nama CV',
  'Resume sections': 'Bagian CV',
  'Personal Details': 'Data diri',
  'Personal details stay at the top': 'Data diri selalu di atas',
  'Main column': 'Kolom utama',
  'Side column': 'Kolom samping',
  Summary: 'Ringkasan',
  'Work Experience': 'Pengalaman Kerja',
  'Volunteer Experience': 'Pengalaman Relawan',
  Education: 'Pendidikan',
  Skills: 'Keahlian',
  Projects: 'Proyek',
  Certifications: 'Sertifikasi',
  Languages: 'Bahasa',
  'Custom Section': 'Bagian Lain',
  'Try editing this example, or start yours without the sample text or photo.':
    'Coba edit contoh ini atau buat CV tanpa teks dan foto contoh.',
  'Select a field to edit it. Empty fields disappear in Preview and your PDF.':
    'Pilih teks untuk mengeditnya. Kolom kosong tidak tampil di pratinjau dan PDF.',
  'Start with a blank resume': 'Mulai dengan CV kosong',
  'Dismiss tip': 'Tutup tips',
  'Add section': 'Tambah bagian',
  'Back to resume': 'Kembali ke CV',
  'Review cover letter': 'Periksa surat lamaran',
  'Cover letter preview': 'Pratinjau surat lamaran',
  'Editable cover letter': 'Surat lamaran yang dapat diedit',
  'This letter has its own contact details and design.':
    'Surat ini memiliki informasi kontak dan desain tersendiri.',
  'Personal details and design are shared with your resume. Download each document separately.':
    'Data diri dan desain mengikuti CV. Unduh setiap dokumen secara terpisah.',
  Date: 'Tanggal',
  'Recipient and company': 'Penerima dan perusahaan',
  Subject: 'Perihal',
  Greeting: 'Salam pembuka',
  'Letter body': 'Isi surat',
  'Closing and signature': 'Penutup dan tanda tangan',
  'Use the date you plan to send this letter.': 'Gunakan tanggal pengiriman surat.',
  'Include a name, team and company if you know them.':
    'Tulis nama penerima, tim, dan perusahaan jika Anda mengetahuinya.',
  'Name the position and include a job reference if available.':
    'Tulis posisi yang dilamar dan kode lowongan jika ada.',
  'Use a name or try “Dear Hiring Team,”.': 'Gunakan nama penerima atau “Yth. Tim Rekrutmen,”.',
  'Explain why you want this role. Share a relevant result and how it could help the team.':
    'Jelaskan minat Anda pada posisi ini. Ceritakan pencapaian yang relevan dan manfaatnya bagi tim.',
  'Thank the reader and sign with your name.': 'Ucapkan terima kasih, lalu tuliskan nama Anda.',
  Template: 'Templat',
  'Page size': 'Ukuran kertas',
  'Accent color': 'Warna aksen',
  'Font family': 'Jenis huruf',
  'Template default': 'Bawaan templat',
  'Font size': 'Ukuran huruf',
  'Section spacing': 'Jarak antarbagian',
  'Page margins': 'Margin halaman',
  'Line spacing': 'Jarak baris',
  'Letter spacing': 'Jarak huruf',
  Auto: 'Otomatis',
  Profile: 'Profil',
  'Reset design': 'Atur ulang desain',
  Ocean: 'Biru laut',
  Slate: 'Abu kebiruan',
  Forest: 'Hijau hutan',
  Plum: 'Ungu tua',
  Brick: 'Merah bata',
  Ochre: 'Kuning tua',
  'Section headings': 'Judul bagian',
  Plain: 'Polos',
  Underline: 'Garis bawah',
  'Tinted band': 'Latar berwarna',
  'Show section icons': 'Tampilkan ikon bagian',
  'Photo shape': 'Bentuk foto',
  Circle: 'Lingkaran',
  'Rounded corners': 'Sudut membulat',
  Square: 'Persegi',
  Blue: 'Biru',
  Ink: 'Biru tua',
  Teal: 'Hijau kebiruan',
  Purple: 'Ungu',
  Rose: 'Merah mawar',
  Brown: 'Cokelat',
  'Saved template unavailable. Showing Classic until you choose another.':
    'Templat tersimpan tidak tersedia. Classic digunakan sampai Anda memilih templat lain.',
  'A familiar layout with clear sections and an optional portrait.':
    'Tata letak sederhana dengan bagian yang jelas dan foto opsional.',
  'Shorter headers and tighter spacing for a longer work history.':
    'Judul dan jarak lebih ringkas untuk pengalaman kerja yang panjang.',
  'A centered heading and extra emphasis on education and projects.':
    'Judul di tengah dengan penekanan pada pendidikan dan proyek.',
  'Serif headings and fine rules for an understated, formal resume.':
    'Judul serif dan garis tipis untuk CV formal.',
  'A bold introduction and prominent links for portfolio work.':
    'Pembuka tegas dan tautan portofolio yang menonjol.',
  'Two balanced columns for experience alongside skills and credentials.':
    'Dua kolom seimbang untuk pengalaman, keahlian, dan kualifikasi.',
  'A wide work history with a tinted sidebar for quick reference.':
    'Kolom utama yang luas dan kolom samping berwarna untuk informasi singkat.',
  'A centered serif heading with fine rules for formal applications.':
    'Judul serif di tengah dan garis tipis untuk lamaran formal.',
  'A bold color banner with a clear introduction for creative roles.':
    'Bagian atas berwarna tegas dengan pengantar yang jelas untuk pekerjaan kreatif.',
  'Dates in a separate column to make your career path easy to follow.':
    'Tanggal di kolom tersendiri agar perjalanan karier mudah dibaca.',
  'A structured two-column layout for technical skills and project details.':
    'Dua kolom terstruktur untuk keahlian teknis dan detail proyek.',
  'A two-column serif layout for writing, teaching and research.':
    'Dua kolom dengan huruf serif untuk penulisan, pengajaran dan riset.',
  'Choose a template': 'Pilih templat',
  'Previous template': 'Templat sebelumnya',
  'Next template': 'Templat berikutnya',
  'Layout preview. Your resume will stay blank.': 'Pratinjau tata letak. CV Anda tetap kosong.',
  'Try a design on your own text before applying it.': 'Lihat desain dengan teks Anda sebelum menerapkannya.',
  'Preparing preview…': 'Menyiapkan pratinjau…',
  'Tighter spacing': 'Jarak lebih rapat',
  'Your words need this space. We kept the original design.':
    'Teks ini memerlukan ruang lebih luas. Desain awal tetap digunakan.',
  'Your name': 'Nama Anda',
  'Job title': 'Posisi yang dilamar',
  Email: 'Email',
  Phone: 'Telepon',
  'City, State': 'Kota, provinsi',
  Website: 'Situs web',
  Degree: 'Gelar',
  Position: 'Jabatan',
  Title: 'Judul',
  Dates: 'Periode',
  School: 'Sekolah',
  Company: 'Perusahaan',
  Organization: 'Organisasi',
  Location: 'Lokasi',
  'Add a highlight': 'Tambahkan pencapaian',
  'Add entry': 'Tambah entri',
  'Move up': 'Pindah ke atas',
  'Move down': 'Pindah ke bawah',
  'Move to main column': 'Pindah ke kolom utama',
  'Move to side column': 'Pindah ke kolom samping',
  'Show section': 'Tampilkan bagian',
  'Hide section': 'Sembunyikan bagian',
  'Remove section': 'Hapus bagian',
  Entry: 'Entri',
  'Add bullet': 'Tambah poin',
  'Duplicate entry': 'Salin entri',
  'Hide entry': 'Sembunyikan entri',
  'Remove entry': 'Hapus entri',
  'Clear entry': 'Kosongkan entri',
  Bullet: 'Poin',
  'New bullet': 'Poin baru',
  'Add bullet below': 'Tambah poin di bawah',
  'Remove bullet': 'Hapus poin',
  'Save and edit previous field': 'Simpan dan edit kolom sebelumnya',
  'Save and edit next field': 'Simpan dan edit kolom berikutnya',
  'Save and manage entry': 'Simpan dan kelola entri',
  'Save and manage section': 'Simpan dan kelola bagian',
  'Save and manage bullet': 'Simpan dan kelola poin',
  Next: 'Lanjut',
  Done: 'Selesai',
  'Change undone.': 'Perubahan diurungkan.',
  'Change redone.': 'Perubahan diterapkan kembali.',
  'Edit link': 'Edit tautan',
  'Web or email address': 'Alamat situs atau email',
  'Remove link': 'Hapus tautan',
  'Apply link': 'Terapkan tautan',
  'Enter an http or https address, or an email address.': 'Masukkan alamat http, https, atau email.',
  'Format selected text': 'Format teks yang dipilih',
  Bold: 'Tebal',
  'Bold (Ctrl/⌘ B)': 'Tebal (Ctrl/⌘ B)',
  Italic: 'Miring',
  'Italic (Ctrl/⌘ I)': 'Miring (Ctrl/⌘ I)',
  'Edit link (Ctrl/⌘ K)': 'Edit tautan (Ctrl/⌘ K)',
  'Review your resume': 'Periksa CV Anda',
  'Preview resume': 'Pratinjau CV',
  'Preview cover letter': 'Pratinjau surat lamaran',
  'Check text order': 'Periksa urutan teks',
  'Text order': 'Urutan teks',
  'Back to review': 'Kembali ke pemeriksaan',
  'Expected reading order, with layout and icons removed.':
    'Perkiraan urutan baca tanpa tata letak dan ikon.',
  'Try tighter spacing': 'Coba jarak lebih rapat',
  'Multiple pages are free. You can also try tighter spacing without changing your words.':
    'Semua halaman gratis. Anda juga bisa merapatkan jarak tanpa mengubah teks.',
  'Select a suggestion to edit the field. All checks are optional.':
    'Pilih saran untuk mengedit kolom terkait. Semua pemeriksaan bersifat opsional.',
  'No missing details found in the fields we checked. Read through the PDF before sending it.':
    'Kolom yang diperiksa sudah lengkap. Baca kembali PDF sebelum mengirimnya.',
  'This local check covers contact details, entries and dates. It cannot predict a hiring decision.':
    'Pemeriksaan di perangkat ini mencakup kontak, entri, dan tanggal. Hasil seleksi kerja tidak dapat diprediksi.',
  'Download editable Word file': 'Unduh dokumen Word',
  'Word uses a single column for easy editing. Page breaks and fonts may change.':
    'Word memakai satu kolom agar mudah diedit. Posisi halaman dan jenis huruf bisa berubah.',
  'Add your name': 'Tambah nama',
  'Put your name at the top of the page.': 'Tuliskan nama Anda di bagian atas halaman.',
  'Add a way to reach you': 'Tambah kontak',
  'Include an email address or phone number.': 'Sertakan alamat email atau nomor telepon.',
  'Check your email': 'Periksa email',
  'Include the full address, including the domain.': 'Masukkan alamat lengkap beserta domainnya.',
  'Check your phone number': 'Periksa nomor telepon',
  'Enter a phone number or leave this field empty.': 'Masukkan nomor telepon atau kosongkan kolom ini.',
  'Check the website': 'Periksa situs web',
  'Use a full domain, like portfolio.example.com.': 'Gunakan domain lengkap, misalnya portfolio.example.com.',
  'Add a title': 'Tambah judul',
  'Name the school': 'Tulis nama sekolah',
  'Name the organization': 'Tulis nama organisasi',
  'Check dates': 'Periksa tanggal',
  'Include dates': 'Cantumkan tanggal',
  'Add the letter body': 'Tambahkan isi surat',
  'Explain why you want this role and give one example.':
    'Jelaskan mengapa Anda tertarik dan beri satu contoh.',
  'Add an end date or use “Present” if this is ongoing.':
    'Masukkan tanggal akhir atau tulis “Sekarang” jika masih berjalan.',
  'The end year comes before the start year.': 'Tahun akhir mendahului tahun awal.',

  'Use the name you want employers to know you by. A photo is optional.':
    'Gunakan nama yang Anda pakai untuk melamar kerja. Foto tidak wajib.',
  'Use the title of the job you want, such as Receptionist.':
    'Tulis posisi yang diinginkan, misalnya Resepsionis.',
  'Use an email you check often. A phone number works too.':
    'Gunakan email yang sering Anda periksa. Nomor telepon juga bisa digunakan.',
  'Include your country code if applying abroad. You can skip this if you added an email.':
    'Cantumkan kode negara jika melamar ke luar negeri. Anda bisa melewati kolom ini jika sudah mengisi email.',
  'City and region are enough. Leave your street address out.':
    'Kota dan provinsi sudah cukup. Alamat lengkap tidak diperlukan.',
  'A portfolio or professional profile is optional. Leave this blank to skip it.':
    'Portofolio atau profil profesional bersifat opsional. Kosongkan jika tidak ada.',
  'Rename this heading to describe the section. Empty sections stay out of your PDF.':
    'Ganti judul sesuai isi bagian ini. Bagian kosong tidak muncul di PDF.',
  'Name your degree, diploma or course. You can include studies in progress.':
    'Tuliskan gelar, ijazah, atau pelatihan, termasuk yang sedang ditempuh.',
  'Give your project a short name. A class project or club event counts.':
    'Beri nama singkat untuk proyek Anda. Tugas kuliah atau acara organisasi juga bisa dicantumkan.',
  'Describe your role, such as event volunteer or club treasurer.':
    'Jelaskan peran Anda, misalnya relawan acara atau bendahara organisasi.',
  'Enter the name printed on your certificate.': 'Tuliskan nama sesuai sertifikat.',
  'Use the job title you held, such as Sales Assistant.':
    'Gunakan jabatan yang pernah Anda pegang, misalnya Staf Penjualan.',
  'Enter the school, college or training provider.':
    'Masukkan nama sekolah, kampus, atau penyedia pelatihan.',
  'Name the school or group behind the project. Skip this for a personal project.':
    'Tulis nama sekolah atau kelompok yang mengadakan proyek. Kosongkan untuk proyek pribadi.',
  'Name the organization that issued your certificate.': 'Tuliskan nama lembaga penerbit sertifikat.',
  'Name the employer or organization. For independent work, you can use “Self-employed”.':
    'Masukkan nama perusahaan atau organisasi. Jika bekerja mandiri, tulis “Wiraswasta”.',
  'Add a city or “Remote”, or leave this field blank.':
    'Tulis nama kota atau “Jarak jauh”, atau kosongkan kolom ini.',
  'A graduation year is enough. For ongoing studies, try “Expected 2027”.':
    'Tahun kelulusan sudah cukup. Untuk studi yang masih berjalan, coba “Perkiraan lulus 2027”.',
  'Include the year you earned it and when it expires, if applicable.':
    'Tuliskan tahun penerbitan dan masa berlaku jika ada.',
  'Use a year or a date range, such as Jun 2022 – Present.':
    'Gunakan tahun atau rentang waktu, misalnya Jun 2022 – Sekarang.',
  'Start with your area of work, one strength and the kind of role you want.':
    'Mulai dengan bidang pekerjaan, satu keunggulan, dan posisi yang Anda inginkan.',
  'List skills, tools or languages you use. Separate them with commas.':
    'Tuliskan keahlian, alat, atau bahasa yang Anda gunakan. Pisahkan dengan koma.',
  'Add a language and your level, such as “French (conversational)”.':
    'Tambahkan bahasa dan tingkat penguasaan, misalnya “Bahasa Prancis (percakapan)”.',
  'What did you organize, build or improve? Describe your part and who benefited.':
    'Apa yang Anda atur, buat, atau perbaiki? Jelaskan peran Anda dan siapa yang merasakan manfaatnya.',
  'Mention relevant classes, awards or activities.':
    'Sebutkan mata pelajaran, penghargaan, atau kegiatan yang relevan.',
  'Describe what you want the reader to know. Start a new line for each point.':
    'Tuliskan informasi yang perlu diketahui pembaca. Gunakan baris baru untuk setiap poin.',
  'Start with an action. What changed, and who benefited? Include a number only if you know it.':
    'Awali dengan kata kerja. Apa yang berubah dan siapa yang terbantu? Cantumkan angka hanya jika Anda tahu pasti.',
  'Leave this empty to keep it out of your PDF.': 'Kosongkan agar tidak muncul di PDF.',
  'Tailor a copy': 'Sesuaikan salinan',
  'Open example': 'Buka contoh',
  'Print or save as PDF': 'Cetak atau simpan sebagai PDF',
  'This field is too long. Your previous text is still here.':
    'Teks terlalu panjang. Teks sebelumnya masih tersimpan.',
  'Too much text to paste here. Try a shorter selection.':
    'Teks terlalu panjang. Coba tempel bagian yang lebih pendek.',
  'This entry has reached its bullet limit.': 'Jumlah poin dalam entri ini sudah mencapai batas.',
  'This resume has reached its section limit.': 'Jumlah bagian dalam CV ini sudah mencapai batas.',
  'This section has reached its entry limit.': 'Jumlah entri dalam bagian ini sudah mencapai batas.',
  'This section is hidden. Use the eye button to show it.':
    'Bagian ini tersembunyi. Tekan tombol mata untuk menampilkannya.',
  'Section removed. Use Undo to restore it.': 'Bagian dihapus. Tekan Urungkan untuk memulihkannya.',
  'Show this section before adding an entry.': 'Tampilkan bagian ini sebelum menambahkan entri.',
  'Entry hidden. You can show it again in the editor.':
    'Entri disembunyikan. Anda bisa menampilkannya lagi di editor.',
  'Entry shown.': 'Entri ditampilkan.',
  'Choose a JPG, PNG or WebP. The photo is cropped to a square and saved in this browser.':
    'Pilih JPG, PNG, atau WebP. Foto akan dipotong persegi dan disimpan di peramban ini.',
  'Add photo': 'Tambah foto',
  'Replace photo': 'Ganti foto',
  'Remove photo': 'Hapus foto',
  'Please choose a photo under 10 MB.': 'Pilih foto berukuran di bawah 10 MB.',
  'Please choose the photo again.': 'Silakan pilih foto lagi.',
  'Could not load this photo. Try another JPG, PNG or WebP.':
    'Foto tidak dapat dimuat. Coba berkas JPG, PNG, atau WebP lain.',
  'Click text to change it. Use the + beside a section heading for a new entry. Press Enter in a bullet to add another.':
    'Klik teks untuk mengedit. Gunakan + di samping judul bagian untuk membuat entri. Tekan Enter pada poin untuk menambah poin baru.',
  'Drag the six dots to reorder sections or click them for more options. Use the eye to hide a section without deleting it.':
    'Seret enam titik untuk mengatur urutan bagian atau klik untuk opsi lain. Gunakan ikon mata untuk menyembunyikan bagian tanpa menghapusnya.',
  'Select text to format it. Use Ctrl/⌘ B for bold, I for italics and K for links. Press F1 in a field for writing help.':
    'Pilih teks untuk mengatur format. Gunakan Ctrl/⌘ B untuk teks tebal, I untuk miring, dan K untuk tautan. Tekan F1 di kolom untuk panduan menulis.',
  'Undo with Ctrl/⌘ Z. Redo with Ctrl/⌘ Shift Z.': 'Urungkan dengan Ctrl/⌘ Z. Ulangi dengan Ctrl/⌘ Shift Z.',
  'Your draft stays in this browser. Clearing site data removes it. Preview hides empty fields before export.':
    'Draf tersimpan di peramban ini dan ikut terhapus jika Anda menghapus data situs. Kolom kosong disembunyikan di pratinjau.',
  'Write the letter body before exporting.': 'Tulis isi surat sebelum mengunduhnya.',
  'Add your details before exporting.': 'Lengkapi data diri sebelum mengunduh.',
  'Check for sample details': 'Periksa data contoh',
  'This resume still contains example details. Check the photo, contact information and work history before sharing. You can also start a separate blank resume and keep these edits.':
    'Masih ada data contoh. Periksa foto, kontak, dan pengalaman kerja sebelum mengirim. Anda juga bisa membuat CV kosong terpisah tanpa kehilangan perubahan ini.',
  'Return to editing': 'Kembali mengedit',
  'Start a clean resume': 'Buat CV kosong',
  'Continue to download': 'Lanjutkan mengunduh',
  'Continue to print': 'Lanjutkan mencetak',
  'Exporting…': 'Mengekspor…',
  'Your PDF is ready.': 'PDF Anda siap.',
  'Your editable Word file is ready.': 'Dokumen Word Anda siap diedit.',
  'Some content extends beyond the page. Adjust the layout and check the print preview.':
    'Ada isi yang melebihi halaman. Sesuaikan tata letak dan periksa pratinjau cetak.',
  'Some characters need fonts from your device. Choose Save as PDF in your browser and check the result.':
    'Beberapa karakter memerlukan huruf dari perangkat Anda. Pilih Simpan sebagai PDF di peramban dan periksa hasilnya.',
  'A font could not load. Retry when connected or check the fonts in your browser’s print preview.':
    'Jenis huruf gagal dimuat. Coba lagi saat tersambung atau periksa huruf di pratinjau cetak peramban.',
  'The profile photo could not load. Try replacing or removing the photo before exporting.':
    'Foto profil gagal dimuat. Coba ganti atau hapus foto sebelum mengunduh.',
  'The exporter could not load everything it needs. Your draft is still here. Retry or use your browser’s print preview.':
    'Ekspor belum berhasil. Draf Anda tetap ada. Coba lagi atau gunakan pratinjau cetak peramban.',
  'Could not create the Word file. Your draft is safe. Try again or choose PDF.':
    'Gagal membuat dokumen Word. Draf Anda aman. Coba lagi atau pilih PDF.',
  'Retry download': 'Unduh ulang',
  'Word export': 'Ekspor Word',
  'Use browser PDF export': 'Simpan PDF melalui peramban',
  'Unable to open this draft. Reload to retry. Existing local files have not been replaced.':
    'Draf tidak bisa dibuka. Muat ulang untuk mencoba lagi. Berkas lokal yang ada tetap aman.',
  'Unable to load the language. Try again.': 'Gagal memuat bahasa. Coba lagi.',
}

const label = (text: string) => (Object.hasOwn(id, text) ? id[text] : text)
// Dynamic labels carry the original entry names and counts separately from the UI copy.
export function message(text: string): string {
  if (Object.hasOwn(id, text)) return id[text]
  if (text.endsWith('. Storage and backup'))
    return label(text.split('. ')[0]) + '. ' + label('Storage and backup')
  if (text.endsWith(' Your library is unchanged.'))
    return (
      label(text.slice(0, -' Your library is unchanged.'.length)) + ' ' + label('Your library is unchanged.')
    )
  // Local migration and storage warnings can appear together on the dashboard.
  if (text.startsWith('Browser settings prevented') || text.startsWith('Your original draft is still'))
    return text
      .split(/ (?=Local saving is unavailable\.|Some local (?:documents|resumes) could not be read\.)/)
      .map(label)
      .join(' ')
  const bulk = /^This file contains (\d+) saved documents?, including any in Trash\.(?: (.+))?$/.exec(text)
  if (bulk)
    return [
      label('This file contains'),
      bulk[1],
      label('saved documents, including any in Trash.'),
      label(bulk[2] ?? ''),
    ]
      .filter(Boolean)
      .join(' ')
  const restore =
    /^Restore (\d+) documents? as separate copies\. No existing document will be replaced\.$/.exec(text)
  if (restore)
    return [
      label('Restore'),
      restore[1],
      label('documents as separate copies. No existing document will be replaced.'),
    ].join(' ')
  if (text.startsWith('Write your ')) {
    const name = text.slice(11)
    const heading = ['Summary', 'Skills', 'Languages', 'Custom Section'].find(
      (key) => key.toLowerCase() === name,
    )
    return 'Tulis ' + (heading ? label(heading).toLowerCase() : name)
  }
  if (text.includes(', entry ')) {
    return text
      .replace(/, entry (\d+)$/, ', entri $1')
      .replace(/^Add a highlight, bullet (\d+) in /, 'Tambahkan pencapaian, poin $1 di ')
      .replace(/^Manage bullet (\d+) in /, 'Kelola poin $1 di ')
      .replace(/^([^,]+), (.+), entri /, (_, a, b) => label(a) + ', ' + label(b) + ', entri ')
      .replace(/ di (.+), entri /, (_, a) => ' di ' + label(a) + ', entri ')
  }
  if (text.startsWith('· ') && text.includes(' → '))
    return text
      .replace(/ pages?/, ' halaman')
      .replace('Section spacing', 'Jarak antarbagian')
      .replace('Margins', 'Margin')
      .replace('Type', 'Huruf')
  if (text.includes(' · ') || text.startsWith('· '))
    return text
      .replace(/^Example · /, 'Contoh · ')
      .replaceAll('· Cover letter', '· Surat lamaran')
      .replaceAll('· Same name', '· Nama sama')
      .replaceAll('· Trash', '· Sampah')
      .replaceAll('· Example', '· Contoh')
  return text
    .replace(/^Page (\d+) of (\d+)$/, 'Halaman $1 dari $2')
    .replace(/^Page (\d+) starts with$/, 'Halaman $1 dimulai dengan')
    .replace(/^(\d+) pages$/, '$1 halaman')
    .replace(/^Bullet (\d+)$/, 'Poin $1')
    .replace(/^Trash \(/, 'Sampah (')
    .replace(/^Move (.*) to trash$/, 'Pindahkan $1 ke Sampah')
    .replace(/^Tailor a copy of /, 'Sesuaikan salinan ')
    .replace(/^Restore /, 'Pulihkan ')
    .replace(/^Start with /, 'Mulai dengan ')
    .replace(/^Choose /, 'Pilih ')
    .replace(/^Preview /, 'Pratinjau ')
    .replace(/^Manage entry (\d+) in (.+)$/, (_, n, kind) => 'Kelola entri ' + n + ' di ' + label(kind))
    .replace(/^Add entry to /, 'Tambah entri ke ')
    .replace(/^Move or manage /, 'Pindahkan atau kelola ')
    .replace(/^Manage /, 'Kelola ')
    .replace(/^Show /, 'Tampilkan ')
    .replace(/^Hide /, 'Sembunyikan ')
    .replace(/ hidden\.$/, ' disembunyikan.')
    .replace(/ shown\.$/, ' ditampilkan.')
    .replace(/ moved up\.$/, ' dipindah ke atas.')
    .replace(/ moved down\.$/, ' dipindah ke bawah.')
}
