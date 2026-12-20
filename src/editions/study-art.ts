// Every mark has its own viewport. Keep them independent of IDs so multiple
// thumbnails and the exported page can use the very same drawings.
function plate(box: string, drawing: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${drawing}</svg>`
}

function repeat(count: number, draw: (n: number) => string) {
  return Array.from({ length: count }, (_, n) => draw(n)).join('')
}

export const art: Record<string, string> = {
  // Gilt edges and two page blocks, seen from the spine.
  codex: plate(
    '80 72',
    `
    <path d="M2 15Q22 11 40 24Q58 11 78 15V61Q56 57 40 70Q24 57 2 61Z"/>
    <path fill="#fffbf1" d="M7 10Q23 8 40 22Q57 8 73 10V56Q55 54 40 66Q25 54 7 56Z"/>
    <g fill="none" stroke="currentColor" stroke-width="1.8">
      <path d="M12 6Q31 8 40 21Q49 8 68 6V50Q52 51 40 64Q28 51 12 50ZM40 21V64"/>
      ${repeat(5, (n) => `<path transform="translate(0 ${n * 6})" d="M18 17Q28 19 34 25M46 25Q52 19 62 17"/>`)}
    </g><path d="M50 18L56 15V50L53 47L50 52Z" fill="#b69046"/>`,
  ),
  assay: plate(
    '210 128',
    `
    <g stroke="currentColor" fill="none" stroke-width="1.6">
      <path d="M10 76L45 56V16M45 56L80 76V116M80 76L115 56V16L150 -4L185 16V56L150 76L115 56M150 76V116L185 136M185 56L220 76"/>
      <circle cx="150" cy="36" r="26" stroke-dasharray="4 5"/>
    </g>
    <path fill="#78c8b2" d="M83 77L113 60L143 77V112L113 129L83 112Z" opacity=".6"/>
    <circle cx="150" cy="36" r="14"/>
    <circle cx="45" cy="16" r="7" fill="#e58955"/>
    <circle cx="10" cy="76" r="6"/><circle cx="45" cy="56" r="12"/>
    <circle cx="80" cy="76" r="6"/><circle cx="80" cy="116" r="6"/>
    <circle cx="185" cy="56" r="8" fill="#ea9961"/>
    <circle cx="150" cy="116" r="7"/>`,
  ),
  theorem: plate(
    '200 88',
    `
    <g fill="none" stroke="currentColor" stroke-width="1.25">
      ${repeat(10, (n) => `<path d="M2 ${76 - n * 5} C44 -26 135 ${132 + n * 2} 198 ${12 + n * 5}" opacity="${1 - n * 0.088}"/>`)}
    </g>
    <path stroke="#a95510" stroke-width="1.5" d="M102 12V81"/>
    <circle cx="102" cy="47" r="5" fill="#b76316"/>`,
  ),
  herbarium: plate(
    '175 148',
    `
    <path d="M104 26Q67 77 10 147M156 31Q141 99 17 139" fill="none" stroke="currentColor" stroke-width="2"/>
    <g transform="translate(0 2) rotate(39 97 33)">
      ${repeat(7, (n) => `<g transform="translate(97 ${37 + n * 13}) scale(${0.45 + n * 0.104})"><path d="M0 4Q-41 1 -42 -23Q-8 -23 0 4"/><path d="M0 9Q6 -17 41 -18Q41 4 0 9" fill="#709276"/></g>`)}
      <path d="M97 38Q79 19 97 0Q117 22 97 38Z"/>
    </g>
    <g fill="#ae6c28"><circle cx="135" cy="44" r="6"/><circle cx="154" cy="27" r="7"/><circle cx="167" cy="48" r="5"/><circle cx="151" cy="58" r="5"/></g>
    <path fill="none" stroke="#986336" d="M135 44L146 64L167 48M151 58L154 27"/>`,
  ),
  // Cropped title tabs on the right edge of an archival folder.
  archive: plate(
    '96 46',
    `<path d="M0 0H58L76 17H96V46H0Z" fill="#f0e1ce"/><path d="M0 0H25L43 17H96V46H0Z" fill="currentColor"/><path d="M10 30H80" stroke="#fff" stroke-width="3"/>`,
  ),
  meridian: plate(
    '218 175',
    `
    <g transform="translate(127 85) rotate(-30)" fill="none" stroke="#a7c9ee">
      <circle r="77" stroke-opacity=".7"/><circle r="60" stroke-dasharray="2 4"/>
      <ellipse rx="77" ry="33"/><ellipse rx="77" ry="13"/><ellipse rx="25" ry="77"/>
      <path d="M0 -84V89M-89 0H90"/>
    </g>
    <path d="M11 75L45 60L88 96L119 85L140 96L192 32" stroke="#f8c98a" stroke-width="2" fill="none"/>
    <g fill="#ffde9e">
      <circle cx="11" cy="75" r="3"/><circle cx="45" cy="60" r="5"/><circle cx="88" cy="96" r="4"/>
      <circle cx="119" cy="85" r="6"/><circle cx="140" cy="96" r="3"/><circle cx="192" cy="32" r="4"/>
      <path d="M37 8L40 21L53 24L40 27L37 40L34 27L21 24L34 21Z"/>
    </g>`,
  ),
  crest: plate(
    '320 34',
    `
    <path stroke="#987448" d="M0 17H101M219 17H320M55 21H106M214 21H265"/>
    <path d="M144 2H176C174 20 171 26 160 32C149 26 146 20 144 2Z"/>
    <path d="M160 6L163 14L171 16L163 18L160 26L157 18L149 16L157 14Z" fill="#fff"/>
    ${repeat(
      2,
      (n) => `<g fill="#987448" transform="translate(${n * 320} 0) scale(${1 - 2 * n} 1)">
       <path d="M112 3Q120 24 149 26Q118 23 112 3ZM113 5Q126 7 124 15Q117 16 113 5ZM129 8Q137 11 136 21Q128 19 129 8ZM109 13Q117 13 123 18Q115 20 109 13ZM116 24Q125 20 132 23Q123 29 116 24ZM130 31Q135 24 145 26Q139 32 130 31Z"/></g>`,
    )}
    `,
  ),
  summit: plate(
    '260 134',
    `
    <circle cx="184" cy="58" r="49" fill="#d7a85d"/>
    <path d="M0 134L60 78L86 96L156 24L225 96L245 78L275 110V134Z" fill="#92b2bc"/>
    <path d="M31 134L110 91L159 46L201 100L220 90L268 133Z" fill="#588495"/>
    <path d="M26 134L77 89L91 103L142 55L174 89L187 79L227 117L255 98L280 134Z" fill="#365e73"/>
    <path d="M83 134L145 110L180 73L200 91L221 59L272 101V134Z"/>`,
  ),
  compass: plate(
    '122 122',
    `
    <g transform="translate(61 61)">
      <g fill="none" stroke="currentColor">
        <circle r="49"/><circle r="43" stroke-width="4" stroke-dasharray="1 4.625"/><circle r="34" opacity=".65"/>
      </g>
      ${repeat(
        4,
        (n) => `<g transform="rotate(${90 * n})">
        <path d="M0 -61L10 -9L0 0Z" />
        <path d="M0 -61L-10 -9L0 0Z" fill="#83afd0"/>
        <path d="M-29 -29L-2 -10L-10 -2Z" fill="#c49d5f"/>
      </g>`,
      )}
      <circle r="6" fill="#fff"/><circle r="3" fill="#be802f"/>
    </g>`,
  ),
  council: plate(
    '94 94',
    `
    <path d="M0 47A47 47 0 0 1 47 0V47ZM94 47A47 47 0 0 1 47 94V47Z"/>
    <path d="M0 47A47 47 0 0 0 47 94V47Z" fill="#d88957"/>
    <path d="M94 47A47 47 0 0 0 47 0V47Z" fill="#a4513c"/>
    <g fill="#fff8ed" transform="translate(47 47)">
      ${repeat(4, (n) => `<g transform="rotate(${n * 90})"><circle cx="-9" cy="-27" r="5.5"/><path d="M0 0Q-32 0 -35 -19Q-6 -20 0 0Z"/></g>`)}
    </g>`,
  ),
  forge: plate('80 100', `<path d="M0 0H80V24H0ZM0 34H58L40 58H0ZM0 68H30L6 100H0Z"/>`),
  envoy: plate(
    '150 70',
    `
    <g transform="translate(42 35) rotate(25)" fill="none" stroke="currentColor" stroke-width="1.5">
      <circle r="34"/>
      <ellipse rx="13" ry="34"/><ellipse rx="25" ry="34"/>
      <ellipse ry="14" rx="34"/><path d="M0 34V-34M-34 0H34"/>
    </g>
    <path d="M0 57Q65 56 139 8" stroke="#bd793e" stroke-width="2" fill="none"/>
    <circle cx="139" cy="8" r="5" fill="#bd793e"/>`,
  ),
}
