// Keep each drawing self-contained for the inline editor, SVG guides and PDF.
function illustration(box: string, shapes: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${shapes}</svg>`
}

function repeat(count: number, draw: (i: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

const neighbors = ['#f5bd60', '#8fdbbb', '#ff9571', '#ffeece', '#74c8dd', '#eeb0b4']
const quilt = ['#b35569', '#f3be94', '#844362', '#d98086']

export const art: Record<string, string> = {
  commons: illustration(
    '160 160',
    `<g transform="translate(80 80) rotate(16)">
      ${neighbors
        .map(
          (color, n) => `<g transform="rotate(${60 * n})" fill="${color}">
        <circle cy="-65" r="11"/>
        <path d="M-31 -55Q-16 -51 0 -51T31 -55Q27 -43 18 -39L11 -27Q0 -31 -11 -27L-18 -39Q-27 -43 -31 -55Z"/>
      </g>`,
        )
        .join('')}
      <circle r="24" fill="#fff6db"/>
      <path d="M0 -18Q1 -1 18 0Q1 1 0 18Q-1 1 -18 0Q-1 -1 0 -18Z"/>
    </g>`,
  ),
  beacon: illustration(
    '178 142',
    `<circle cx="70" cy="74" r="62" fill="#ffe5b9"/>
     <path fill="#f5ac43" d="M75 39L178 8V57L75 46ZM64 39L0 18V56L64 46Z"/>
     <path fill="#fffaf1" d="M58 35H82V54L94 122H46L58 54Z"/>
     <path d="M49 35L70 18L91 35ZM55 54H85L87 68L52 79ZM50 94L88 83L91 98L47 111Z"/>
     <g fill="#253342">
       <path d="M51 50H89V55H51ZM56 34H60V51H56ZM80 34H84V51H80ZM68 11H72V24H68ZM66 114V104A4 4 0 0 1 74 104V114Z"/>
       <circle cx="70" cy="42" r="5" fill="#ffb623"/>
       <path d="M1 119L20 109L39 111L54 104L76 113L91 108L120 121L146 122L176 139H1Z"/>
     </g>
     <path d="M1 128L18 121L49 126L69 119L119 139H1Z" fill="#386884"/>
     <path d="M13 131H40M49 133H67M119 131H136M147 134H159" stroke="#fff6da" stroke-width="2"/>
     <path d="M112 79Q119 77 125 84Q131 77 139 79M134 67Q141 66 145 71Q150 65 156 66" stroke="#253342" fill="none" stroke-width="2.5"/>`,
  ),
  canopy: illustration(
    '700 138',
    `<circle cx="607" cy="43" r="32" fill="#ffc65a"/>
     <path d="M0 87Q78 82 157 115L213 138H0ZM700 84Q583 85 481 138H700Z" fill="#e4e5a2"/>
     <path d="M0 116Q49 91 144 120L202 138H0ZM700 116Q620 86 512 138H700Z" fill="#8fb962"/>
     <path d="M42 106C-7 107 -21 44 14 30C31 -3 72 2 79 32C119 49 92 110 42 106Z"/>
     <path d="M44 98C44 63 60 33 81 32Q101 67 44 98Z" fill="#659b54"/>
     <path d="M110 108C85 104 84 68 113 35C143 67 143 107 110 108Z" fill="#e89349"/>
     <path d="M624 114L664 5L703 114Z"/>
     <path d="M664 5V114H703Z" fill="#5b9050"/>
     <path d="M593 118L620 40L647 118Z" fill="#81ac54"/>
     <path d="M563 115L588 65L610 115Z"/>
     <g fill="none" stroke="#603e31" stroke-width="3.5" stroke-linecap="round">
       <path d="M44 131V51M44 85L20 62M44 76L66 52M113 130V76M113 99L125 86M664 131V93M620 130V99M588 129V103"/>
     </g>
     <path d="M0 104Q49 108 155 138H0ZM700 102Q637 101 536 138H700Z" fill="#2d6443"/>
     <g fill="#f2b433"><circle cx="23" cy="44" r="5"/><circle cx="73" cy="71" r="6"/><circle cx="24" cy="81" r="5"/></g>
     <path d="M120 17Q128 16 132 24Q139 17 147 20M147 34Q152 33 156 39Q160 34 167 35" stroke="#384735" fill="none" stroke-width="2.5"/>`,
  ),
  bridge: illustration(
    '700 88',
    `<circle cx="478" cy="36" r="29" fill="#f6ad5f"/>
     <path d="M0 24H18V38H24V19H35V9H42V19H55V43H62V26H85V51H107V35H133V47H155V29H173V59H217V78H0ZM700 31H687V47H673V24H652V36H642V7H632V15H625V47H618V29H599V32H594V46H577V37H565V50H541V70H700Z" fill="#c3d5ee"/>
     <path d="M0 54Q106 42 202 68L350 88H0ZM700 39Q584 51 504 70L367 88H700Z" fill="#8eacd3"/>
     <path d="M0 77H700V88H0Z" fill="#689dbf"/>
     <path d="M0 59H700V84H663A67 18 0 0 0 529 84H515A165 20 0 0 0 185 84H171A67 18 0 0 0 37 84H0Z"/>
     <path d="M180 6V84M520 6V84" stroke="currentColor" stroke-width="8"/>
     <g fill="none" stroke="currentColor">
       <path d="M0 54Q114 57 180 10Q350 99 520 10Q586 57 700 54" stroke-width="3"/>
       ${repeat(17, (i) => `<path d="M${190 + i * 20} ${55 - (i - 8) ** 2 * 0.616}V60"/>`)}
       ${repeat(
         2,
         (i) => `<g transform="translate(${700 * i} 0) scale(${1 - i * 2} 1)">
       ${repeat(8, (j) => `<path d="M${20 + j * 20} ${54 - j * j * 0.65}V60"/>`)}</g>`,
       )}
     </g>
     <g fill="#e36d40"><path d="M203 58V46H273L286 58ZM142 46H168V58H132Z"/></g>
     <path stroke="#fff" stroke-width="4" stroke-dasharray="6 3" d="M144 51H167M207 51H274"/>
     <path stroke="#fff" stroke-width="1.5" d="M52 83H118M285 81H386M419 85H463M573 81H622"/>`,
  ),
  haven: illustration(
    '700 140',
    repeat(
      2,
      (n) => `<g transform="translate(${n ? 630 : 70} 70) rotate(${n * 90})">
      ${quilt
        .map(
          (color, i) => `<g transform="rotate(${90 * i})">
        <path fill="${color}" d="M0 0L-24 -24L0 -63L24 -24Z"/>
        <path fill="#fff" opacity=".24" d="M0 0L-24 -24L0 -63Z"/>
        <path fill="${quilt[(i + 2) % 4]}" d="M-3 -44L-44 -44L-44 -3L-25 -25Z"/>
        <path d="M-44 -44L-44 -3L-25 -25Z" fill="#fff" opacity=".25"/>
        <path d="M-58 -10V-58H-10" fill="none" stroke="#ac6678" stroke-width="2" stroke-dasharray="4 4"/>
      </g>`,
        )
        .join('')}
    </g>`,
    ),
  ),
  tide: illustration(
    '700 77',
    `<path d="M0 0H700V65C562 85 425 22 295 39S101 98 0 62Z" fill="#ddf2f5"/>
     <path d="M0 0H700V59C509 81 463 4 296 31S114 93 0 53Z" fill="#80d6d2"/>
     <path d="M0 0H700V31C581 10 458 59 326 32S110 64 0 67Z" fill="#3297ad"/>
     <path d="M0 0H700V47C559 58 471 -5 315 21S133 84 0 36Z"/>
     <path fill="none" stroke="#fff" stroke-width="1.1" opacity=".8" d="M0 24C158 78 258 -14 431 15S578 72 700 34M0 31C145 82 281 -16 431 18S584 79 700 39"/>
     <circle cx="601" cy="36" r="22" fill="#ffc57f"/>
     <path d="M552 56Q582 39 613 48T670 54Q620 74 552 56Z" fill="#b1e4df"/>
     <path d="M550 56Q576 43 613 52T684 51" fill="none" stroke="#fff" stroke-width="2"/>`,
  ),
  mosaic: illustration(
    '225 135',
    `<path fill="#f8e1dc" d="M0 0H225V135H0Z"/>
     <path d="M0 0H45V45H0ZM90 0H135V45H90ZM135 90H180V135H135ZM90 90H45V45H90Z"/>
     <path fill="#e97353" d="M45 0H90A45 45 0 0 1 45 45ZM135 0H180V45H135ZM0 90H45V135H0ZM90 90H135L90 135ZM180 45H225V90A45 45 0 0 1 180 45Z"/>
     <path fill="#eeb637" d="M0 45A45 45 0 0 1 45 0V45ZM90 0H135L90 45ZM90 45A45 45 0 0 1 135 90H90ZM180 90H225V135H180Z"/>
     <path fill="#238679" d="M0 45L45 90H0ZM45 90H90V135A45 45 0 0 1 45 90ZM135 45H180V90H135ZM180 0H225V45H180Z"/>
     <circle cx="202.5" cy="22.5" r="15" fill="#9edfca"/>
     <circle cx="22.5" cy="112.5" r="15" fill="#fff4d2"/>
     <path d="M135 45Q135 90 180 90Q180 45 135 45ZM180 90Q180 135 225 135Q225 90 180 90Z" fill="#f9e8d1"/>
     <path d="M45 90L67.5 45L90 90ZM135 45A45 45 0 0 1 180 0V45Z" fill="#eaa7ce"/>
     <path stroke="#fff" stroke-width="2.5" d="M45 0V135M90 0V135M135 0V135M180 0V135M0 45H225M0 90H225" fill="none"/>`,
  ),
}
