import './tools.css'

// Share the paper, enamel and metallic finishes across the little desk objects.
const materials = `<svg class="tool-materials" aria-hidden="true"><defs>
  <linearGradient id="tool-blue" x1=".1" x2=".8" y2="1">
    <stop stop-color="#87d8ff"/><stop offset=".5" stop-color="#4a9eed"/><stop offset="1" stop-color="#4057bb"/>
  </linearGradient>
  <linearGradient id="tool-mint" x1=".1" x2=".85" y2="1">
    <stop stop-color="#93fbe0"/><stop offset=".46" stop-color="#34d6ba"/><stop offset="1" stop-color="#029780"/>
  </linearGradient>
  <linearGradient id="tool-deep" x2="1" y2="1">
    <stop stop-color="#347cbb"/><stop offset="1" stop-color="#143365"/>
  </linearGradient>
  <linearGradient id="tool-paper" x1=".35" x2=".65" y2="1">
    <stop stop-color="white"/><stop offset=".72" stop-color="#edf6ff"/><stop offset="1" stop-color="#c3ddf9"/>
  </linearGradient>
  <linearGradient id="tool-metal" x2="0" y2="1">
    <stop stop-color="#83a6cc"/><stop offset=".4" stop-color="#effaff"/><stop offset="1" stop-color="#83a5d4"/>
  </linearGradient>
  <g id="tool-swatch">
    <rect x="13" y="7" width="26" height="79" rx="6" stroke="#fff" stroke-opacity=".8"/>
    <path d="M14 28h24v18H14Z" fill="#fff" opacity=".18"/>
    <path d="M14 46h24v18H14Z" fill="#fff" opacity=".4"/>
    <path d="M14 28h24M14 46h24M14 64h24" stroke="white"/>
  </g>
  <g id="tool-resume">
    <rect x="22" y="10" width="50" height="65" rx="6" stroke="#ffffffcf" />
    <circle cx="35" cy="25" r="7" fill="currentColor"/>
    <path d="M49 22h13M49 28h8M32 41h29M32 49h29M32 57h18" stroke="currentColor" stroke-width="4"/>
  </g>
</defs></svg>`

const illustrations = {
  customize: `<use href="#tool-swatch" transform="rotate(82 26 73)" fill="url(#tool-deep)"/>
    <use href="#tool-swatch" transform="rotate(54 26 73)" fill="url(#tool-blue)"/>
    <use href="#tool-swatch" transform="rotate(26 26 73)" fill="url(#tool-mint)"/>
    <g class="tool-detail">
      <use href="#tool-swatch" transform="rotate(-3 26 73)" fill="url(#tool-paper)"/>
      <path d="M18 26l5-13h4l6 13m-12-4h9" fill="none" stroke="#235c9c" stroke-width="3"/>
      <rect x="18" y="35" width="13" height="10" rx="2" fill="#406aca"/>
      <rect x="19" y="50" width="13" height="10" rx="2" fill="#29c8ad"/>
      <circle cx="26" cy="73" r="7" fill="url(#tool-metal)"/>
      <circle cx="26" cy="73" r="4" fill="url(#tool-deep)"/>
    </g>`,
  writing: `<g transform="rotate(-7 44 44)">
      <rect x="13" y="12" width="59" height="71" rx="7" fill="url(#tool-blue)"/>
      <rect x="15" y="11" width="55" height="68" rx="5" fill="url(#tool-paper)" stroke="white"/>
      <path d="M26 7v10M37 7v10M48 7v10M59 7v10" stroke="url(#tool-deep)" stroke-width="5"/>
      <path d="M25 30h33M25 40h33M25 50h22" stroke="#94badd" stroke-width="4"/>
      <path d="M24 67c21-19 11 6 6-1s16 0 17-2" fill="none" stroke="#406aca" stroke-width="3"/>
    </g>
    <g class="tool-detail"><g transform="rotate(37 73 45)">
      <path d="M64 19q0-6 6-6h6q6 0 6 6v42l-9 17-9-17Z" fill="url(#tool-mint)" stroke="#007384" stroke-width="1"/>
      <path d="M64 61h18l-9 17Z" fill="#ffe2b7"/>
      <path d="M69 70h8l-4 8Z" fill="#173452"/>
      <path d="M70 29v29" stroke="#fff9" stroke-width="4"/>
      <path d="M64 22h18v6H64Z" fill="url(#tool-metal)"/>
    </g></g>`,
  fit: `<rect x="18" y="8" width="56" height="75" rx="7" fill="url(#tool-blue)" />
    <rect x="22" y="12" width="48" height="67" rx="4" fill="url(#tool-paper)"/>
    <path d="M32 21h28M32 29h16M32 62h28M32 70h16" stroke="#9dbbdd" stroke-width="4"/>
    <g class="tool-detail" transform="rotate(-6 52 48)">
      <rect x="6" y="35" width="92" height="23" rx="4" fill="url(#tool-mint)" stroke="#fff" stroke-width="1"/>
      <path d="M16 37v9m9-9v5m9-5v9m9-9v5m9-5v9m9-9v5m9-5v9m9-9v5m9-5v9" stroke="#096b76" stroke-width="3"/>
      <path d="M11 54h82" stroke="#fff" stroke-opacity=".5"/>
    </g>`,
  review: `<g transform="rotate(-6 46 45)">
      <rect x="14" y="10" width="61" height="73" rx="8" fill="url(#tool-blue)"/>
      <rect x="20" y="17" width="49" height="60" rx="4" fill="url(#tool-paper)"/>
      <path d="M35 11a10 10 0 0 1 20 0h2q5 0 5 5v6H28v-6q0-5 5-5Z" fill="url(#tool-deep)"/>
      <circle cx="45" cy="10" r="3" fill="white"/>
      <path d="M42 34h17M42 47h17M42 60h9" stroke="#90afd7" stroke-width="4"/>
      <path d="M26 33l3 3 5-6m-8 16 3 3 5-6m-8 16 3 3 5-6" stroke="#059b88" stroke-width="3" fill="none"/>
    </g>
    <g class="tool-detail">
      <circle cx="75" cy="65" r="21" fill="url(#tool-mint)" stroke="#e5fff9"/>
      <path d="M65 65l7 7 13-14" stroke="white" stroke-width="6" fill="none"/>
    </g>`,
  comparison: `<rect x="33" y="12" width="31" height="21" rx="6" stroke="url(#tool-deep)" stroke-width="7"/>
    <rect x="8" y="24" width="81" height="52" rx="10" fill="url(#tool-deep)"/>
    <path d="M8 35q0-11 11-11h59q11 0 11 11v9q-37 19-81 0Z" fill="url(#tool-blue)"/>
    <rect x="39" y="45" width="14" height="15" rx="4" fill="url(#tool-metal)"/>
    <g class="tool-detail">
      <path d="M81 68l13 14" stroke="#124374" stroke-width="11"/>
      <circle cx="71" cy="56" r="21" fill="url(#tool-mint)" stroke="url(#tool-metal)" stroke-width="4"/>
      <path d="M56 58q11-14 29-9a15 15 0 0 0-29 9Z" fill="#fffa"/>
    </g>`,
  copies: `<use href="#tool-resume" transform="translate(-8 1) rotate(-10 46 42)" fill="url(#tool-blue)" color="#ebf8ff"/>
    <use href="#tool-resume" transform="translate(10 2) rotate(9 46 42)" fill="url(#tool-paper)" color="#69a3d9"/>
    <g class="tool-detail">
      <rect x="60" y="52" width="34" height="34" rx="10" stroke="white" fill="url(#tool-mint)"/>
      <path d="M69 69h16m-8-8v16" stroke="white" stroke-width="5"/>
    </g>`,
  privacy: `<path d="M9 70V21q0-8 8-8h19q5 0 8 4l5 6h30q8 0 8 8v39Z" fill="url(#tool-deep)"/>
    <path d="M17 56V32q0-5 5-5h50q5 0 5 5v24Z" transform="rotate(-7 47 40)" fill="url(#tool-paper)"/>
    <path d="M9 71 7 45q0-8 8-8h67q8 0 8 8l-3 26q0 8-9 8H18q-9 0-9-8Z" fill="url(#tool-blue)" stroke="#ffffffa8"/>
    <g class="tool-detail">
      <rect x="60" y="32" width="23" height="34" rx="11.5" stroke="#fff" stroke-width="6"/>
      <rect x="50" y="48" width="43" height="37" rx="9" fill="url(#tool-mint)" stroke="#eefffc"/>
      <path d="M72 63v9" stroke="#125477" stroke-width="5"/>
      <circle cx="72" cy="62" r="5" fill="#125477"/>
    </g>`,
  free: `<rect x="9" y="51" width="86" height="32" rx="9" fill="url(#tool-deep)"/>
    <g class="tool-detail">
      <path d="M24 71V14q0-8 8-8h31l17 17v48Z" fill="url(#tool-paper)" stroke="#9fc6ee"/>
      <path d="M63 6v11q0 6 6 6h11Z" fill="#8aafe3"/>
      <path d="M52 24v30M40 43l12 12 12-12" stroke="url(#tool-mint)" stroke-width="8" fill="none"/>
    </g>
    <path d="M9 60h23q4 0 6 4l3 5h22l3-5q2-4 6-4h23v15q0 9-9 9H18q-9 0-9-9Z" fill="url(#tool-blue)" stroke="#ffffffa1"/>
    <circle cx="82" cy="73" r="3" fill="#c2fff0"/>`,
}

export function tools(root: HTMLElement, language: 'en' | 'id') {
  const t = (en: string, id: string) => (language === 'id' ? id : en)
  const links = [
    [
      'customize',
      t('Resume design', 'Desain CV'),
      t('Try fonts, colors and columns.', 'Coba jenis huruf, warna, dan kolom.'),
    ],
    [
      'writing',
      t('Writing examples', 'Contoh kalimat'),
      t('See how to describe what you did.', 'Lihat cara menjelaskan tugas Anda.'),
    ],
    [
      'fit',
      t('Page spacing', 'Jarak antarbaris'),
      t('Fit a few extra lines on one page.', 'Muat lebih banyak teks di satu halaman.'),
    ],
    [
      'review',
      t('Resume review', 'Periksa CV'),
      t('Spot repeated lines and missing details.', 'Temukan kalimat ganda dan data yang kurang.'),
    ],
    [
      'comparison',
      t('Job comparison', 'Cek lowongan'),
      t(
        'Find skills mentioned in both your resume and the job ad.',
        'Lihat keahlian yang ada di CV dan di iklan kerja.',
      ),
    ],
    [
      'copies',
      t('Tailored copies', 'Salinan CV'),
      t(
        'Edit a copy for each job and keep the original.',
        'Ubah salinan untuk tiap lamaran. CV asli tetap utuh.',
      ),
    ],
    [
      'privacy',
      t('Private backups', 'Cadangan pribadi'),
      t('Move your draft to another device.', 'Pindahkan draf ke perangkat lain.'),
    ],
    [
      'free',
      t('PDF or Word', 'PDF atau Word'),
      t('Choose which file to send.', 'Pilih format file yang akan dikirim.'),
    ],
  ] as const
  root.innerHTML = `${materials}
    <h2 id="tools-title">${t('What can ResumeSuper do?', 'Apa saja fitur ResumeSuper?')}</h2>
    <p>${t('Choose a tool to see how it works.', 'Pilih fitur untuk melihat cara kerjanya.')}</p>
    <ul class="tour-index" aria-labelledby="tools-title">
      ${links
        .map(
          ([id, title, description]) => `<li>
        <a href="#${id}">
          <svg class="tool-art" viewBox="0 0 104 92" aria-hidden="true">${illustrations[id]}</svg>
          <strong>${title}</strong>
          <span>${description}</span>
          <svg class="tool-arrow" aria-hidden="true"><use href="#arrow"/></svg>
        </a>
      </li>`,
        )
        .join('')}
    </ul>`
}
