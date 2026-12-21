import './tour.css'
import { customize } from './customize'
import { fit } from './fit'
import { copies } from './copies'

type Translate = (en: string, id: string) => string

// The homepage never passes these examples (or practice text) into a draft.
function writing(root: HTMLElement, t: Translate) {
  const roles = [
    [
      t('First job', 'Pekerjaan pertama'),
      t('Helped at a campus event.', 'Membantu acara kampus.'),
      t(
        'Organized check-in for 80 guests and showed new volunteers how to register arrivals.',
        'Mengatur registrasi 80 tamu dan melatih relawan baru menyambut peserta.',
      ),
      t('80 guests', '80 tamu'),
    ],
    [
      t('Retail', 'Ritel'),
      t('Responsible for stock.', 'Bertanggung jawab atas stok.'),
      t(
        'Counted stock at closing and flagged shortages so the morning team could restock before opening.',
        'Menghitung stok saat toko tutup dan melaporkan kekurangan agar tim pagi bisa mengisi rak.',
      ),
      t('before opening', 'tim pagi'),
    ],
    [
      t('Design', 'Desain'),
      t('Worked on a website.', 'Membantu membuat situs.'),
      t(
        'Tested a sign-up page with five visitors and rewrote the instructions they found confusing.',
        'Menguji halaman pendaftaran bersama lima pengunjung dan memperjelas petunjuk yang membingungkan.',
      ),
      t('five visitors', 'lima pengunjung'),
    ],
    [
      t('Software', 'Teknologi'),
      t('Prepared weekly reports.', 'Membuat laporan mingguan.'),
      t(
        'Automated a weekly sales report in Python so managers could review orders every Monday.',
        'Mengotomatiskan laporan penjualan dengan Python agar manajer bisa memeriksa pesanan setiap Senin.',
      ),
      t('Python', 'Python'),
    ],
    [
      t('Teaching', 'Pendidikan'),
      t('Helped with reading lessons.', 'Membantu pelajaran membaca.'),
      t(
        'Adapted reading games for small groups so each student could practice new words aloud.',
        'Menyesuaikan permainan membaca untuk kelompok kecil agar tiap siswa bisa mengucapkan kata baru.',
      ),
      t('small groups', 'kelompok kecil'),
    ],
  ]
  root.innerHTML = `<h2 id="writing-title">${t('Show what you did', 'Ceritakan apa yang Anda kerjakan')}</h2>
    <p>${t('See how one specific detail can make a stronger point. Explore examples for ten fields in the editor.', 'Lihat bagaimana satu detail memperjelas pengalaman Anda. Temukan contoh untuk sepuluh bidang di editor.')}</p>
    <div role="group" class="fields ui-tabs ui-segmented" aria-label="${t('Writing examples by field', 'Contoh penulisan menurut bidang')}">
      ${roles.map(([label]) => `<button type="button">${label}</button>`).join('')}
    </div>
    <div class="rewrite-pair" aria-live="polite" aria-atomic="true">
      <div><b>${t('First draft', 'Draf awal')}</b><p></p></div>
      <svg viewBox="0 0 128 66" aria-hidden="true">
        <path pathLength="1" d="M4 39C56 6 88 15 72 35S35 33 57 25Q76 14 120 39m-10-16 11 17-22 2"/>
      </svg>
      <div><b>${t('With detail', 'Setelah diperjelas')}</b><p></p></div>
    </div>`
  const buttons = root.querySelectorAll('button')
  const [before, after] = root.querySelectorAll('.rewrite-pair p')
  function choose(index: number) {
    root.dataset.field = String(index)
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    const [, draft, detail, evidence] = roles[index]
    before.textContent = draft
    const split = detail.indexOf(' ')
    const verb = document.createElement('mark')
    const fact = document.createElement('mark')
    const [lead, tail] = detail.slice(split).split(evidence)
    verb.textContent = detail.slice(0, split)
    fact.textContent = evidence
    after.replaceChildren(verb, lead, fact, tail)
  }
  buttons.forEach((button, i) => (button.onclick = () => choose(i)))
  choose(Number(root.dataset.field ?? 0))
}

function review(root: HTMLElement, t: Translate) {
  const line = t(
    'Recruited 35 volunteers for a weekend arts festival.',
    'Merekrut 35 relawan untuk festival seni akhir pekan.',
  )
  const steps = [
    [
      t('Check a repeated line', 'Periksa baris yang berulang'),
      t('This bullet appears twice in the same job.', 'Poin ini muncul dua kali dalam pekerjaan yang sama.'),
      t('Remove duplicate', 'Hapus duplikat'),
    ],
    [
      t('One line removed', 'Satu baris dihapus'),
      t('Run the check again to see the result.', 'Periksa lagi untuk melihat hasilnya.'),
      t('Check again', 'Periksa lagi'),
    ],
    [
      t('No repeated lines found', 'Tidak ada baris berulang'),
      t('Each point now adds something new.', 'Sekarang tiap poin memberi informasi baru.'),
      t('Reset example', 'Ulangi contoh'),
    ],
  ]
  root.innerHTML = `<div class="review-copy">
    <h2 id="review-title">${t('Check before you apply', 'Periksa sebelum melamar')}</h2>
    <p>${t('Catch repeated lines, unfinished sections and inconsistent dates. Try fixing the duplicate in Maya’s work history.', 'Temukan baris berulang, bagian yang belum lengkap, dan tanggal yang tidak konsisten. Coba hapus duplikat di pengalaman kerja Maya.')}</p>
    <p>${t('You can also check the order a PDF reader sees your text in, even across columns.', 'Anda juga bisa memeriksa urutan teks yang dibaca dari PDF, bahkan di dua kolom.')}</p>
  </div>
  <div class="exhibit proof">
    <div class="draft-sheet">
      <div><strong>Maya Chen</strong><span>2023 – ${t('Today', 'Kini')}</span></div>
      <b>${t('Community Coordinator', 'Koordinator Komunitas')}</b>
      <ul><li>${t('Plan 24 public workshops a year with local artists.', 'Merancang 24 lokakarya setahun bersama seniman lokal.')}</li><li>${line}</li><li><mark>${line}</mark></li></ul>
    </div>
    <div class="correction">
      <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 7v6m0 4v-.2"/></svg>
      <div class="messages" aria-live="polite" aria-atomic="true">
        ${steps.map(([title, details]) => `<div><strong>${title}</strong><span>${details}</span></div>`).join('')}
      </div>
      <button type="button" class="ui-button"></button>
    </div>
  </div>`
  const messages = root.querySelectorAll('.messages > div')
  const button = root.querySelector('button')!
  function display(index: number) {
    root.dataset.step = String(index)
    messages.forEach((message, i) => message.setAttribute('aria-hidden', String(i !== index)))
    button.textContent = steps[index][2]
    root.querySelector('li:last-child')!.setAttribute('aria-hidden', String(index > 0))
    root
      .querySelector('svg path')!
      .setAttribute('d', ['M12 7v6m0 4v-.2', 'M12 7v5l3 2', 'm7 12 3 3 7-7'][index])
  }
  display(Number(root.dataset.step ?? 0))
  button.onclick = () => display((Number(root.dataset.step) + 1) % steps.length)
}

function comparison(root: HTMLElement, t: Translate) {
  const postings = [
    {
      company: 'North Bay Transit',
      role: t('Junior Designer', 'Desainer Junior'),
      intro: t(
        'Help us design new route maps. We need experience in',
        'Bantu kami membuat peta rute. Kami mencari pengalaman di bidang',
      ),
      skills: [
        t('Typography', 'Tipografi'),
        t('Accessibility', 'Aksesibilitas'),
        t('GIS mapping', 'Pemetaan GIS'),
      ],
      icon: 'M3 8h15l-3-3M21 16H6l3 3M3 8l4 4m14 4-4-4',
    },
    {
      company: 'City Print Studio',
      role: t('Studio Assistant', 'Asisten Studio'),
      intro: t(
        'Help us prepare books and posters for print. We need experience in',
        'Bantu kami mencetak buku dan poster. Kami mencari pengalaman di bidang',
      ),
      skills: [t('Print design', 'Desain cetak'), 'InDesign', t('Screen printing', 'Sablon')],
      icon: 'm12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
    },
  ]
  root.innerHTML = `<h2 id="comparison-title">${t('Which skills match the job?', 'Keahlian apa yang sesuai dengan lowongan ini?')}</h2>
    <p>${t('Compare a job posting with your resume. See which words appear in both, then decide what’s worth adding from your own experience.', 'Bandingkan lowongan dengan CV Anda. Lihat kata yang muncul di keduanya, lalu tambahkan detail yang sesuai dengan pengalaman Anda.')}</p>
    <div class="employers ui-tabs ui-segmented" role="group" aria-label="${t('Sample job posting', 'Contoh lowongan')}">
      ${postings.map(({ company }) => `<button type="button">${company}</button>`).join('')}
    </div>
    <div class="exhibit match" aria-live="polite" aria-atomic="true"></div>`
  const buttons = root.querySelectorAll('button')
  const match = root.querySelector('.match')!
  function choose(index: number) {
    root.dataset.job = String(index)
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    const { company, role, skills, intro, icon } = postings[index]
    const [a, b, c] = skills
    match.innerHTML = `<div class="posting">
        <div class="identity"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><div><b>${role}</b><span>${company}</span></div></div>
        <p>${intro} <mark>${a.toLowerCase()}</mark>, <mark>${index ? b : b.toLowerCase()}</mark> ${t('and', 'dan')} <mark>${c.startsWith('GIS') ? c : c[0].toLowerCase() + c.slice(1)}</mark>.</p>
      </div>
      <div class="matches">
        <div class="identity"><img alt="" src="/sample.jpg" loading="lazy" width="44" height="44"><div><b>Olivia Bennett</b><span>${t('Communication Design Graduate', 'Lulusan Desain Komunikasi Visual')}</span></div></div>
        <div class="match-row"><svg aria-hidden="true"><use href="#tick"/></svg><strong>${t('On her resume', 'Di CV Olivia')}</strong><span>${a}, ${b}</span></div>
        <div class="match-row"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14"/></svg><strong>${t('Not mentioned', 'Belum disebutkan')}</strong><span class="missing">${c}</span></div>
      </div>`
  }
  buttons.forEach((button, i) => (button.onclick = () => choose(i)))
  choose(Number(root.dataset.job ?? 0))
}

export function tour(language: 'en' | 'id') {
  const t: Translate = (en, id) => (language === 'id' ? id : en)
  const section = (id: string) => document.getElementById(id)!
  customize(section('customize'), language)
  writing(section('writing'), t)
  fit(section('fit'), language)
  review(section('review'), t)
  comparison(section('comparison'), t)
  copies(section('copies'), language)
}
