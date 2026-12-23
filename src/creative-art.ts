import { art as press } from './editions/press-art.ts'
import { art as study } from './editions/study-art.ts'
import { art as stage } from './editions/stage-art.ts'
import { art as engineering } from './editions/engineering-art.ts'
import { art as community } from './editions/community-art.ts'
import { art as craft } from './editions/craft-art.ts'
// Standalone, ID-free marks can appear many times in a grid. Text and
// portrait stay outside the artwork so they retain their own print geometry.
function mark(box: string, paths: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${paths}</svg>`
}

function radial(count: number, shape: string) {
  return Array.from(
    { length: count },
    (_, i) => `<path transform="rotate(${i * (360 / count)})" d="${shape}"/>`,
  ).join('')
}

const marks: Record<string, string> = {
  ...press,
  ...study,
  ...stage,
  ...engineering,
  ...community,
  ...craft,
  mono: mark(
    '120 120',
    `
    <path d="M0 60A60 60 0 0 1 60 0v60Zm60 0h60a60 60 0 0 1-60 60Z"/>
    <path fill="#15161b" d="M60 0h60v60A60 60 0 0 1 60 0ZM0 60a60 60 0 0 1 60 60H0Z"/>`,
  ),

  // Three flowers, interleaved leaves and fine veins, like a botanical print.
  bloom: mark(
    '264 204',
    `
    <path fill="#d3e3bf" d="M20 204C26 126 101 107 134 68S235 14 264 40v164Z"/>
    <path fill="#97bd84" d="M54 204C-2 185-3 131 2 118c41 15 50 38 52 86Zm133-15C149 135 184 34 226 0c1 67-7 117-39 189Z"/>
    <path d="M64 204C51 179 37 165 14 153c2 24 19 40 50 51Zm56 0C77 180 72 133 81 101c36 18 46 51 39 103Zm29-16c-8-41-6-88 34-111 0 44-4 77-34 111Zm42 16c8-36 38-73 73-68v68Z"/>
    <g stroke="currentColor" stroke-width="2" fill="none">
      <path d="M151 205C180 140 169 102 109 56M110 204Q51 157 71 119m79 85q22-69 76-94M175 204q-3-123 38-172"/>
      <path d="M55 204q-9-35-38-67M103 204Q49 158 43 76m-1 45q-2-22-18-29M131 204Q91 142 136 86"/>
    </g>
    <path fill="#f5bd50" d="M95 51c-41 8-51-31-31-33C68-4 93 4 100 26 113-9 135-5 135 10c25-7 25 25-8 31 38 15 28 39 9 36-11 25-30-7-32-17C93 92 77 89 76 72 59 80 68 57 95 51Z"/>
    <g transform="translate(104 45)">
      <circle r="13" fill="#912f30"/>
      <g fill="#fff3b3">${radial(8, 'M0 -4Q-3 -18 0 -19T0 -4')}</g>
    </g>
    <path fill="#ed6451" d="M67 128q-12-31-27-19c-20 16 1 24 15 25-38 3-22 27-12 25 7 18 25-4 26-17 7 41 42 22 28 7 13-15-13-18-19-18 9-5 15-27 0-26-6-9-13 7-11 23Z"/>
    <circle cx="67" cy="135" r="8" fill="#ffc34a"/>
    <path fill="#ef8c9e" d="M215 112c-75-4-66-68-23-43 13-62 56-36 45-1 46-27 45 38 2 43 29 19 8 57-19 28-35 35-49-10-5-27Z"/>
    <g transform="translate(223 106)" fill="#5c263a">${radial(10, 'M-1 0Q-2-14 2-25Q4-11 1 0')}</g>
    <circle cx="223" cy="106" r="11" fill="#ffe4a1"/>
    <g fill="#b43538"><circle cx="23" cy="92" r="6"/><circle cx="42" cy="76" r="7"/><circle cx="55" cy="67" r="4"/></g>
    <path fill="#faf4d5" stroke="#faf4d5" stroke-width="1.3" fill-opacity="0" d="M198 204q28-42 66-55m-42 28 9-24m5 13 27-1M111 204Q88 154 88 119"/>
    <path fill="#607a55" d="M196 204q-23-47-51-47 14 39 51 47Zm-60 0q-20-36-64-21 21 15 64 21Z"/>`,
  ),

  // Six aperture blades and two focus brackets. The lens is independent of a photo.
  frame: mark(
    '184 164',
    `
    <g transform="translate(92 82)">
      <g fill="none" stroke="currentColor">
        <circle r="75" stroke-dasharray="1 4.89" stroke-width="5"/>
        <circle r="67"/><circle r="61" opacity=".45"/>
        <path stroke-width="3" d="M-88-54v-24h24M88 54v24H64"/>
      </g>
      ${radial(6, 'M9 -56.3A57 57 0 0 1 52.2 -22.9H-10.3Z')}
      <circle fill="#fb7149" r="8"/>
    </g>
    <circle fill="#fb7149" cx="177" cy="9" r="6"/>`,
  ),

  neo: mark(
    '160 160',
    `
    <g transform="translate(80 80)" fill="#151515">
      ${radial(12, 'M-10-79H10L6 2H-6Z')}
      <circle r="39"/><circle fill="#fcdf33" r="17"/>
    </g>`,
  ),

  // Elevation lines and an axonometric pavilion drawn in two inks.
  forma: mark(
    '244 164',
    `
    <g fill="none" stroke="currentColor" stroke-width=".7" opacity=".44">
      <path d="M4 63h236M4 103h236M4 141h236M47 6v151M106 6v151M179 6v151M222 6v151"/>
      <path d="m44 66 6-6m53 6 6-6m67 6 6-6m37 6 6-6M44 106l6-6m53 6 6-6m67 6 6-6m37 6 6-6M44 144l6-6m53 6 6-6m67 6 6-6m37 6 6-6"/>
    </g>
    <circle cx="179" cy="43" r="34" fill="#df744d"/>
    <g stroke="currentColor" stroke-width="1.25" fill="white" stroke-linejoin="round">
      <path d="m22 73 88-45 111 49-91 49Z"/>
      <path d="m22 73 108 53v20L22 93ZM130 146v-20l91-49v20Z"/>
      <path d="m46 85 59-31 74 33-60 34Z"/>
      <path d="M46 86V48l60-31v37Zm60-69 73 33v37l-73-33Z"/>
      <path d="m46 48 73 34v39L46 86Zm73 34 60-32v37l-60 34Z"/>
      <path d="m35 49 71-37 85 38-72 38Z"/>
      <path fill="currentColor" d="m51 62 63 29v22L51 83ZM124 92l50-27v19l-50 29Z"/>
      <path stroke="white" d="M63 65v25m13-20v26m12-20v26m13-20v26m35-24v25m12-33v26m13-32v26"/>
      <path fill="none" d="m22 100 108 53 91-49M105 33l-17 9 33 15 16-9Z"/>
    </g>`,
  ),

  reel: mark(
    '690 20',
    `
    <path d="M0 0h690v20H0Z"/>
    <path fill="#fff" d="${Array.from({ length: 15 }, (_, i) => `M${16 + i * 46} 0h22l-16 20h-22Z`).join('')}"/>`,
  ),

  // A fan of three unlabelled prints: a checkerboard, a typographic form and a landscape.
  'canvas-pro': mark(
    '232 168',
    `
    <g transform="translate(4 39) rotate(-16)">
      <path fill="#ffc653" d="M0 0h97v134H0z"/>
      <path fill="#ed6858" d="M0 0h24v24H0ZM24 24h24v24H24ZM0 48h24v24H0ZM24 72h24v24H24ZM0 96h24v24H0ZM48 0h24v24H48Z"/>
    </g>
    <g transform="translate(57 8) rotate(-2)">
      <path fill="#fbbdcb" d="M0 0h98v140H0z"/>
      <path fill="none" stroke="currentColor" stroke-width="12" d="M16 140V61a35 35 0 0 1 70 0v79m-49 0V58a13 13 0 1 1 26 0v82"/>
    </g>
    <g transform="translate(122 12) rotate(11)">
      <path fill="white" d="M0 0h107v136H0z"/>
      <path fill="#6fc8cd" d="M8 8h91v104H8z"/>
      <circle fill="#ffd865" cx="67" cy="40" r="23"/>
      <path fill="#ff7a60" d="M8 48q23 0 43 20t48 16v28H8Z"/>
      <path fill="currentColor" d="M99 59C55 59 53 99 8 94v18h91Z"/>
    </g>`,
  ),

  play: mark(
    '272 202',
    `
    <path fill="#3266cd" d="M9 152q0-82 74-82 67 0 67 82h-34q0-49-35-49-38 0-38 49Z"/>
    <path fill="#f393aa" d="M46 160c42-52 52 29 85-6s48 18 79-10l11 21c-55 43-55-14-79 11s-60-19-78 4Z"/>
    <path fill="#f5ad29" d="M117 54a54 54 0 1 1 108 0Z"/>
    <path fill="currentColor" d="M161 55h45v61h-45z"/>
    <circle fill="#31756c" cx="221" cy="106" r="48"/>
    <path fill="#fcf3ca" d="M194 114q27-41 55 0-27 38-55 0Z"/>
    <circle fill="currentColor" cx="220" cy="113" r="14"/>
    <path fill="#f56840" d="m56 52-33 9 9-21L5 26l30-2L39 1l19 20L81 4l-5 25 30 6-28 10 6 19Z"/>
    <circle fill="#ef6544" cx="88" cy="131" r="17"/>
    <path fill="#303444" d="m239 183 33-13-18 32z"/>`,
  ),

  signature: mark(
    '300 42',
    `
    <path d="M0 28C33 17 87 10 142 16L142 17C82 14 41 22 0 28ZM153 21C218 17 245 11 300 16 245 15 200 24 153 22Z"/>
    <path d="M64 35C115 27 154 2 131 2 108 2 79 37 108 37S178 5 173 5C166 5 140 38 154 38 166 38 185 10 182 10S182 38 225 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M98 29C97 19 113 7 123 5 114 10 104 18 98 29Zm72-21c-4 7-17 24-17 29-9-1 8-24 17-29Z"/>`,
  ),
}

export function creativeArt(id: string): string {
  return marks[id] ?? ''
}
