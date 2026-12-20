// Independent SVGs are reused in the editor, the chooser and the PDF. Avoid
// IDs and fonts so multiple copies can share a document in either language.
function drawing(box: string, layers: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="creative-art" viewBox="0 0 ${box}" fill="currentColor">${layers}</svg>`
}
function row(count: number, cell: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => cell(i)).join('')
}

const tiles = row(
  15,
  (i) => `<g transform="translate(${i * 44} 0)">
  <path fill="#e0eff3" d="M1 1h42v42H1z"/>
  <path d="M1 1q21 2 21 21Q1 20 1 1Zm42 42q-21-2-21-21 21 2 21 21Z"/>
  <path fill="${i % 2 ? '#3689ac' : '#e59a32'}" d="M1 43q2-21 21-21-2 21-21 21Zm42-42q-2 21-21 21Q24 1 43 1Z"/>
  <circle fill="white" cx="22" cy="22" r="5"/>
  <circle cx="22" cy="22" r="2.6"/>
</g>`,
)
const diamonds = row(5, (i) => `<path d="M${i * 34 - 9} 0l17 17-17 17-17-17Z"/>`)
const weave = row(
  5,
  (i) => `<g transform="translate(0 ${i * 34})">
  <g fill="${i % 2 ? '#d07945' : '#3f384f'}">${diamonds}</g>
  <path fill="none" stroke="#fff1d1" stroke-width="2" d="M0 17l8-8 17 17L42 9l17 17L76 9l17 17 17-17 17 17 17-17 8 8"/>
  <path fill="none" stroke="#fff1d1" stroke-width="2" d="M0 17l8 8L25 8l17 17L59 8l17 17L93 8l17 17 17-17 17 17 8-8"/>
</g>`,
)

export const art: Record<string, string> = {
  kyoto: drawing(
    '190 148',
    `
    <circle fill="#ea6a4d" cx="100" cy="68" r="57"/>
    <path fill="#fce7cd" d="M0 114h145v6H0zm112-11h78v4h-78z"/>
    <path d="M40 59 16 78l24-9 33 40 15-11ZM71 81l12 15L48 7z"/>
    <path fill="#677f9d" d="m72 82 14 26 19-16L48 7Z"/>
    <path fill="#fff5dc" d="M71 81l34 11L182 17 136 94l-49 14Z"/>
    <path fill="#d6e4ea" d="M87 108 182 17 106 115Z"/>
    <path d="m73 109 14-1 19 7 68-42-67 25z"/>
    <path fill="#f5dbaf" d="M87 108l-5 36 24-29z"/>
    <path fill="#b9cfda" d="M40 59l33 50 14-1z"/>
    <path fill="#324865" d="M87 108l-5 36-9-35z"/>
  `,
  ),
  porto: drawing('660 44', tiles),
  jakarta: drawing(
    '152 170',
    `
    <path d="M0 0h152v170H0z"/>
    ${weave}
    <g fill="none" stroke="#fed995" stroke-width="3" stroke-dasharray="2 3">
      <path d="M0 1h152M0 35h152M0 69h152M0 103h152M0 137h152M0 169h152"/>
    </g>`,
  ),
  nairobi: drawing(
    '700 76',
    `
    <circle cx="491" cy="45" r="41" fill="#feb052"/>
    <path fill="#f2d0a4" d="M0 65 38 60 115 28l49 9 39 15 80-22 139 15 45-10 109 11 45 9 67 2 12 5v14H0Z"/>
    <path fill="#c68454" d="M0 62 96 54 176 59 230 45 322 5l7 6 7-2 22 11 50 13 16 9 29-2 55 17 92-1 31 5 69-5v20H0Z"/>
    <path fill="#7f9e82" d="M0 49Q32 39 114 55t146 2l83-14 39 2q33 5 54 13l89 4 110-20 65 16v18H0Z"/>
    <path d="M0 70q55 0 148-7t191 4q106 8 238-7t123 2v14H0Z"/>
    <g transform="translate(550 20)">
      <path d="M27 45h8l-3-15 16-14-17 10-3-12v12L13 16l15 15Z"/>
      <path d="M0 15Q-4 10 11 8q1-6 16-5 15-6 24 2 13-1 17 9-5 5-29 3l-15 3Q1 21 0 15Z"/>
    </g>
    <path stroke="#41483d" stroke-width="2" fill="none" d="M432 16q7 0 10 5 3-6 10-6m-38-7q5 0 7 4 2-4 8-5"/>`,
  ),
  marquee: drawing(
    '680 18',
    `
    <path d="M0 0h680v18H0Z"/>
    <g fill="#ffe1a6">${row(34, (i) => `<circle cx="${10 + 20 * i}" cy="9" r="4"/>`)}</g>`,
  ),
  vinyl: drawing(
    '180 154',
    `
    <circle cx="104" cy="77" r="74" fill="#252125"/>
    <path d="m104 77 13-72q32 6 51 37zm0 0-18 71q-37-11-48-39z" fill="#474446"/>
    <g fill="none" stroke="#d1c3a3" opacity=".43">${row(8, (i) => `<circle cx="104" cy="77" r="${34 + i * 5}"/>`)}</g>
    <circle cx="104" cy="77" r="24"/>
    <circle cx="104" cy="77" r="4" fill="#fff2ca"/>
    <path d="M0 2h89v150H0Z"/>
    <path fill="#faaf64" d="M0 2h89v41H0Zm0 150q0-76 76-76h13v76Z"/>
    <path fill="#ffe2a1" d="M0 106q32-63 89-63H0Zm26 46q0-43 44-43h19v43Z"/>
    <path d="M0 43Q3 2 43 2T89 43Z"/>`,
  ),
  sprocket: drawing(
    '196 128',
    `
    <path fill="#1f2c39" d="M0 5h196v118H0Z"/>
    <g fill="white">${row(14, (i) => `<path d="M${3 + i * 14} 10h8v6h-8zm0 102h8v6h-8z"/>`)}</g>
    <path d="M6 22h184v84H6Z"/>
    <path fill="#9fd0d7" d="M22 22h146v84H22Z"/>
    <circle cx="110" cy="61" r="32" fill="#ffe1a0"/>
    <path d="M22 80 90 51l46 20 32-10v45H22Z"/>
    <path fill="#152839" d="m22 95 44-7 25 4 47-11 30 11v14H22Z"/>
    <path stroke="white" fill="none" d="M31 45V31h15m98 0h15v14M31 83v14h15m98 0h15V83"/>`,
  ),
  onair: drawing(
    '660 48',
    `<g stroke-width="5" stroke-linecap="round">${row(66, (i) => {
      const height = Math.round(2 + Math.abs(Math.sin(i / 3.05) * Math.sin(i * 1.8)) * 19)
      const stroke = i < 23 ? 'currentColor' : i < 40 ? '#c64d84' : '#e7804d'
      return `<path stroke="${stroke}" d="M${5 + 10 * i} ${24 - height}v${height * 2}"/>`
    })}</g>`,
  ),
  pirouette: drawing(
    '172 172',
    `
    <path fill="#f0d6e5" d="M89 3C49 13 0 72 12 105s105 54 141-18C97 158-57 117 89 3Z"/>
    <path d="M168 22C105 7-11 63 3 111c8 29 59 41 126-5-78 32-129 10-90-32 31-33 83-52 129-52Z"/>
    <path fill="#e58e85" d="M168 22C84 3 40 46 57 101c14 46 59 65 94 71C77 146 30 28 168 22Z"/>
    <path d="M34 163c99-13 148-90 124-108-14-11-50 0-70 20 48-30 93 20-54 88Z"/>
    <path fill="#e89675" d="m126 44-5-16 5-14 5 14zm0-16 14-4 10 4-10 5zm0 0-12 5-16-5 16-4z"/>`,
  ),
  score: drawing(
    '180 100',
    `
    <g stroke="currentColor" fill="none">${row(5, (i) => `<path transform="translate(0 ${i * 10})" d="M1 28Q41 4 93 25t86-1"/>`)}</g>
    <g transform="rotate(-9 46 38)">
      <path d="M40 11h47v36h-3V20H43v19h-3Z"/>
      <ellipse cx="34" cy="39" rx="9" ry="5"/><ellipse cx="78" cy="47" rx="9" ry="5"/>
    </g>
    <path fill="#c97630" d="M154 44v35h-3V34q3 5 9 7t5 16q-3-8-11-13Z"/>
    <ellipse fill="#c97630" transform="rotate(-25 144 79)" cx="144" cy="79" rx="10" ry="6"/>`,
  ),
  arcade: drawing(
    '220 146',
    `
    <path fill="#9de0f6" d="M0 0h220v146H0Z"/>
    <path fill="#fff5d3" d="M0 44h12V32h8V22h22v11h8v7h10v9H0Zm128 25h12V57h11v-8h27v12h11v8h8v8h-69Z"/>
    <path fill="#7b8edb" d="M0 112h13V99h8V85h11V72h9V59h22v16h8v7h8v14h7v14h25v27H0ZM145 131V90h12V79h27v14h11v11h9v9h16v23Z"/>
    <path d="M0 120h22v-9h25v9h25v8h91v-10h15v-7h18v10h24v25H0Z"/>
    <path fill="#4a2c64" d="M69 135v-31h65v30h-15v12H85v-11Z"/>
    <path fill="#92d473" d="M0 137h60v-9h26v9h78v-8h27v8h29v9H0Zm69-39h65v10H69Z"/>
    <path fill="#fa653a" d="M83 71h9V60h20v11h11v19H83Z"/>
    <path fill="#331e52" d="M83 90h10v8H83Zm27 0h12v8h-12ZM93 72h6v9h-6zm12 0h6v9h-6Z"/>
    <path fill="#ffcf4f" d="M92 14h19v7h9v18h-9v9H92v-9h-8V21h8zM156 20h9v8h7v9h-7v9h-9v-9h-7v-9h7z"/>
    <path fill="#fff5d3" d="M93 21h6v16h-6Z"/>`,
  ),
}
