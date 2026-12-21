import './industries.css'

export type IndustryChoice = { template: string; slug: string }

// Keep the same starting sections when a writer enlarges an example or
// compares designs. Other layouts still open with neutral section choices.
export function templateLink(template: string, choice?: IndustryChoice) {
  return choice?.template === template
    ? '/dashboard/?studio=1&role=' + choice.slug + '&template=' + template
    : '/editor/?template=' + template
}

// These examples use the same fictional applications as the template gallery.
// Pass only catalog identifiers to the studio.
export function industries(
  root: HTMLElement,
  language: 'en' | 'id',
  showTemplate: (template: string, choice: IndustryChoice) => void,
) {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const examples = [
    {
      template: 'atlas',
      slug: 'data-engineer',
      field: t('Technology', 'Teknologi'),
      icon: 'M5 4h14q2 0 2 2v10H3V6q0-2 2-2ZM2 19h20M10 8l-2 2 2 2m4-4 2 2-2 2',
      role: t('Data engineer', 'Insinyur data'),
      tip: t(
        'Show how much time you saved. Omar cut a nightly analysis from 90 minutes to 18.',
        'Tunjukkan waktu yang Anda hemat. Analisis harian Omar kini hanya butuh 18 menit dari semula 90.',
      ),
    },
    {
      template: 'graduate',
      slug: 'design-graduate',
      field: t('New graduates', 'Lulusan baru'),
      icon: 'M2 9l10-5 10 5-10 5L2 9ZM6 11v6q6 4 12 0v-6m4-2v7',
      role: t('Design graduate', 'Lulusan desain'),
      tip: t(
        'Lead with a class project. Ari designed a campus map that students could read by touch.',
        'Mulai dengan proyek kuliah. Ari merancang peta kampus yang bisa dibaca lewat sentuhan.',
      ),
    },
    {
      template: 'journal',
      slug: 'bilingual',
      field: t('Education', 'Pendidikan'),
      icon: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
      role: t('Bilingual teacher', 'Guru bilingual'),
      tip: t(
        'Give a glimpse of your classroom. Isabel’s students turn family stories into books.',
        'Ceritakan kegiatan di kelas Anda. Murid Isabel menyusun kisah keluarga mereka menjadi buku.',
      ),
    },
    {
      template: 'compact',
      slug: 'retail',
      field: t('Retail', 'Ritel'),
      icon: 'M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Zm6 0 1-6m5 6-1-6M5 13v7h14v-7m-9 7v-4h4v4',
      role: t('Retail manager', 'Manajer ritel'),
      tip: t(
        'Show how your responsibilities grew. Ravi went from cashier to managing three stores.',
        'Tunjukkan perkembangan karier Anda. Ravi mulai sebagai kasir dan kini mengelola tiga toko.',
      ),
    },
    {
      template: 'signal',
      slug: 'art-director',
      field: t('Arts & design', 'Seni & desain'),
      icon: 'M4 20 6 9l8-4 5 5-4 8-11 2Zm0 0 7-7m3-8 3-3 5 5-3 3m-7.5 1a1.5 1.5 0 1 0 .1 0Z',
      role: t('Art director', 'Pengarah seni'),
      tip: t(
        'Make your work easy to find. Nico puts a portfolio link beside the contact details.',
        'Mudahkan orang melihat karya Anda. Nico menaruh tautan portofolio di samping kontak.',
      ),
    },
    {
      template: 'ledger',
      slug: 'financial-analyst',
      field: t('Finance', 'Keuangan'),
      icon: 'M4 4v16h17M8 16v-3m5 3V9m5 7V5',
      role: t('Financial analyst', 'Analis keuangan'),
      tip: t(
        'Put a value on your findings. Grace spotted $86,000 in duplicate shipping charges.',
        'Sebutkan nilai temuan Anda. Grace menemukan tagihan ongkir ganda senilai US$86.000.',
      ),
    },
    {
      template: 'folio',
      slug: 'housing',
      field: t('Law', 'Hukum'),
      icon: 'M12 3v17m-5 0h10M3 6h18M5 6l-3 8a4 4 0 0 0 6 0L5 6Zm14 0-3 8a4 4 0 0 0 6 0l-3-8ZM2 14h6m8 0h6',
      role: t('Housing attorney', 'Pengacara perumahan'),
      tip: t(
        'Describe the result for clients. Amina helped 34 families stay in their homes.',
        'Jelaskan manfaatnya bagi klien. Amina membantu 34 keluarga tetap tinggal di rumah mereka.',
      ),
    },
    {
      template: 'editorial',
      slug: 'copy-editor',
      field: t('Publishing', 'Penerbitan'),
      icon: 'M18 7h3v11q0 2-2 2H5q-2 0-2-2V4h14v14q0 2 2 2M7 8h6m-6 4h6m-6 4h4',
      role: t('Copy editor', 'Penyunting naskah'),
      tip: t(
        'Name your specialty. Leila makes science stories easier to read in print and online.',
        'Sebutkan keahlian Anda. Leila mempermudah pembaca memahami artikel sains cetak dan daring.',
      ),
    },
    {
      template: 'classic',
      slug: 'community',
      field: t('Nonprofits', 'Nirlaba'),
      icon: 'M9 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM2 20a7 6 0 0 1 14 0m0-15a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5',
      role: t('Community coordinator', 'Koordinator komunitas'),
      tip: t(
        'Show who took part. Maya recruited 35 volunteers for a festival with 900 visitors.',
        'Sebutkan siapa yang terlibat. Maya merekrut 35 relawan untuk festival dengan 900 pengunjung.',
      ),
    },
  ]
  const industry = t('Industry', 'Bidang')
  root.innerHTML = `<h2 id="industries-title">${t('Resume examples by industry', 'Contoh CV menurut bidang')}</h2>
    <p>${t('Pick a field to see what to highlight. You can start with the same layout and add your own details.', 'Pilih bidang untuk melihat pengalaman yang bisa Anda tonjolkan. Gunakan tata letak yang sama dan isi dengan data Anda.')}</p>
    <div class="industry-browser">
      <div class="industry-list" role="radiogroup" aria-label="${industry}">
        ${examples
          .map(
            ({ field, icon, template }) => `<label>
          <input type="radio" name="industry" value="${template}">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icon}"/></svg>
          ${field}
          <svg aria-hidden="true"><use href="#arrow"/></svg>
        </label>`,
          )
          .join('')}
      </div>
      <div class="industry-picker arrows">
        <button type="button" class="ui-icon" aria-label="${t('Previous example', 'Contoh sebelumnya')}"><svg aria-hidden="true"><use href="#arrow"/></svg></button>
        <select aria-label="${industry}">
          ${examples.map(({ field, template }) => `<option value="${template}">${field}</option>`).join('')}
        </select>
        <button type="button" class="ui-icon" aria-label="${t('Next example', 'Contoh berikutnya')}"><svg aria-hidden="true"><use href="#arrow"/></svg></button>
      </div>
      <div class="industry-example">
        <button class="industry-page" type="button" aria-haspopup="dialog">
          <img alt="" loading="lazy" width="794" height="1123">
          <svg aria-hidden="true"><use href="#zoom"/></svg>
        </button>
        <div class="industry-caption">
          <div aria-live="polite" aria-atomic="true"><h3></h3><p></p></div>
          <a class="primary ui-button ui-primary">${t('Use this layout', 'Pakai tata letak ini')}<svg aria-hidden="true"><use href="#arrow"/></svg></a>
        </div>
      </div>
    </div>`
  const choices = root.querySelectorAll('input')
  const select = root.querySelector('select')!
  const [previous, next] = root.querySelectorAll<HTMLButtonElement>('.industry-picker button')
  const preview = root.querySelector<HTMLButtonElement>('.industry-page')!
  const image = preview.querySelector('img')!
  image.onload = () => {
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches)
      image.animate(
        [
          { opacity: 0.55, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 260,
          easing: 'ease-out',
        },
      )
  }
  function choose(index: number) {
    const { template, role, tip, slug } = examples[index]
    root.dataset.industry = template
    choices[index].checked = true
    select.value = template
    root.querySelector('h3')!.textContent = role
    root.querySelector('.industry-caption p')!.textContent = tip
    const choice = { template, slug }
    root.querySelector('a')!.href = templateLink(template, choice)
    preview.setAttribute('aria-label', t('Enlarge resume', 'Perbesar CV') + ', ' + role)
    preview.onclick = () => showTemplate(template, choice)
    image.src = '/previews/' + template + '.webp'
  }
  choices.forEach((radio, index) => (radio.onchange = () => choose(index)))
  select.onchange = () => choose(select.selectedIndex)
  previous.onclick = () => choose((select.selectedIndex + examples.length - 1) % examples.length)
  next.onclick = () => choose((select.selectedIndex + 1) % examples.length)
  choose(
    Math.max(
      0,
      examples.findIndex(({ template }) => template === root.dataset.industry),
    ),
  )
}
