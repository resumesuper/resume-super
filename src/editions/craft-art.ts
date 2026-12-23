// Each drawing is self-contained so the same SVG can appear more than once in the picker.
function drawing(box: string, shapes: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${shapes}</svg>`
}

function repeat(count: number, shape: (n: number) => string) {
  return Array.from({ length: count }, (_, n) => shape(n)).join('')
}

export const art: Record<string, string> = {
  // The seam allowance follows the bodice and continues along the hem.
  atelier: drawing(
    '198 148',
    `
    <circle cx="101" cy="74" r="69" fill="#f9e9db"/>
    <g fill="none" stroke="#b68065" stroke-width="1">
      <path d="M6 21H192M6 125H192M31 4V142M166 4V142" stroke-dasharray="2 4"/>
      <path d="M22 21H13V125H22M176 21H185V125H176"/>
      ${repeat(13, (i) => `<path d="M185 ${25 + i * 8}h${i % 3 ? -4 : -8}"/>`)}
    </g>
    <path fill="#d68973" d="M72 59Q91 65 123 59L153 124Q100 147 42 124Z"/>
    <path d="M77 60L60 130L44 124L72 59ZM89 62L83 135L73 133ZM113 62L128 133L118 135ZM123 59L153 124L139 129L118 61Z"/>
    <path fill="#fffcf5" stroke="currentColor" stroke-width="1.7" d="M89 11L70 18Q77 34 65 37L74 60Q100 66 122 60L131 37Q119 32 126 18L107 11Q99 35 89 11Z"/>
    <g fill="none" stroke="currentColor" stroke-width="1.15">
      <path d="M90 11L99 28L107 11M99 28V62M74 61L42 124Q98 149 154 124L122 61M87 61L84 38L81 61M109 61L112 38L115 61"/>
      <path d="M83 16Q99 45 113 16M73 21Q81 34 70 39L77 57Q101 62 119 57L126 39Q116 33 123 21" stroke-dasharray="3 2"/>
    </g>
    <path d="M46 119Q98 142 150 119" stroke="#fff6e5" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>
    <path d="M27 21H35M31 17V25M162 125H170M166 121V129" stroke="currentColor" stroke-width="2"/>
    `,
  ),
  // The overlapping vessels sit on one shelf. The handles have open centers.
  kiln: drawing(
    '239 154',
    `
    <circle cx="101" cy="74" r="66" fill="#f3b177"/>
    <path d="M28 126H224V131H28Z" fill="#5e3123"/>
    <g transform="translate(34 0)">
      <path d="M28 52Q-5 40 3 74Q8 90 32 98M70 52Q104 40 94 74Q89 90 65 98" stroke="currentColor" stroke-width="8" fill="none"/>
      <path d="M30 21H68L61 40C97 56 81 83 66 126H32C16 83 3 55 37 40Z"/>
      <path d="M30 20H68M29 55Q48 63 69 55M27 60Q48 68 71 60" fill="none" stroke="#ffd4ac" stroke-width="2.5"/>
      <g fill="#f8b581">${repeat(4, (i) => `<path transform="translate(${26 + i * 11} 71)" d="M0 0L5 -6L10 0L5 6Z"/>`)}</g>
    </g>
    <path d="M154 43H180V62Q211 68 201 108L194 126H140Q115 75 154 62Z" fill="#33625c"/>
    <path d="M152 43H182M136 90H199M136 95H199" stroke="#ebe1bd" stroke-width="3"/>
    <path d="M88 94H158Q155 120 133 122V126H113V122Q92 119 88 94Z" fill="#fbf2d9"/>
    <ellipse cx="123" cy="94" rx="35" ry="4.5" fill="#d17449"/>
    <path d="M98 108L103 114M109 110L114 116M121 110L126 116M134 110L139 115M145 108L149 111" stroke="#bb6442" stroke-width="2.5"/>
    `,
  ),
  // End grain on the walnut pins and fine lines on the maple tails.
  dovetail: drawing(
    '690 34',
    `
    <path fill="#eac18a" d="M0 0H690V34H0Z"/>
    <path stroke="#ca8d52" fill="none" stroke-width="1" d="M0 23Q156 18 269 23T560 22L690 21M0 30Q125 26 228 29T456 29T690 28"/>
    <path d="M0 0H690V9H0Z"/>
    ${repeat(
      10,
      (i) => `<g transform="translate(${i * 69} 0)">
      <path d="M18 7H51L58 26H11Z"/>
      <g fill="none" stroke="#b7773d" stroke-width="1">
        <path d="M17 23Q32 -1 53 23M23 23Q33 9 46 23M29 23Q34 17 39 23"/>
      </g>
    </g>`,
    )}
    `,
  ),
  // A sprig of bay on either side of a ripe tomato.
  bistro: drawing(
    '348 58',
    `
    ${repeat(
      2,
      (i) => `<g transform="translate(${i * 348} 0) scale(${1 - 2 * i} 1)">
      <path d="M3 30H84M53 34H86" stroke="#b08236" stroke-width="1.3"/>
      <path d="M93 25Q118 49 151 34" stroke="currentColor" fill="none" stroke-width="1.5"/>
      <path d="M110 35Q93 37 89 22Q104 21 110 35ZM122 38Q101 28 109 10Q124 20 122 38ZM136 38Q116 48 107 44Q114 35 136 38ZM141 36Q122 30 126 15Q140 20 141 36ZM154 33Q151 47 130 50Q136 38 154 33Z"/>
      <circle cx="99" cy="42" r="3.5" fill="#cd973a"/>
    </g>`,
    )}
    <path d="M174 17C155 2 141 27 157 43Q174 58 191 43C207 27 193 2 174 17Z" fill="#bf4933"/>
    <path d="M173 18Q163 29 172 45M179 22Q188 31 179 45" fill="none" stroke="#ed9862" stroke-width="2"/>
    <path d="M174 17Q174 12 168 3L173 2L177 14Q185 7 193 9L181 17L189 23L177 20L172 27L170 21L158 23L168 16L159 9Q167 8 174 17Z"/>
    `,
  ),
  spade: drawing(
    '690 77',
    `
    <circle cx="522" cy="32" r="27" fill="#efb752"/>
    <path d="M0 62Q82 -2 197 38T383 41Q466 8 569 42T690 26V77H0Z" fill="#d2dba3"/>
    <path d="M0 53Q93 22 218 52Q316 69 423 44T597 51Q657 36 690 36V77H0Z" fill="#94ab6b"/>
    ${repeat(
      5,
      (i) => `<g transform="translate(${50 + i * 22} 62) scale(${[0.72, 1.1, 0.88, 0.6, 0.46][i]})">
      <path d="M0 -55Q-17 -26 -9 -13Q0 -4 9 -13Q17 -26 0 -55Z"/>
      <path d="M-1 -17H1V0H-1Z"/>
    </g>`,
    )}
    <g stroke="currentColor" stroke-width="2.3">
      <path fill="#f2f2cb" d="M196 61V32L222 13H286L312 32V61Z"/>
      <path fill="none" d="M196 32H312M222 13L248 32V61M238 13L264 32V61M254 13L280 32V61M270 13L296 32V61"/>
      <path d="M215 61V40H229V61"/>
    </g>
    <path fill="#e8d098" d="M0 65Q246 51 690 62V77H0Z"/>
    <path d="M0 51Q105 72 202 62Q358 39 513 60Q342 57 269 77H0ZM385 77Q449 62 546 61Q589 31 634 54Q664 34 690 54V77Z"/>
    <g fill="#537a4c">
      <circle cx="589" cy="35" r="19"/><circle cx="622" cy="27" r="26"/><circle cx="655" cy="39" r="17"/>
    </g>
    <path d="M589 63V36M622 64V18M610 28L622 40L633 26M655 59V39" fill="none" stroke="#2d4727" stroke-width="3"/>
    `,
  ),
  spindle: drawing(
    '130 146',
    `
    <path d="M4 10H126" stroke="#996634" stroke-width="6" stroke-linecap="round"/>
    ${repeat(17, (i) => `<path d="M${17 + 6 * i} 5V143" stroke="${i % 2 ? '#cb875e' : '#a85a82'}" stroke-width="3"/>`)}
    <path d="M14 14H116V123H14Z"/>
    <path fill="#b85976" d="M14 23H116V42H14ZM14 94H116V113H14Z"/>
    ${repeat(5, (i) => `<path d="M${15 + i * 20} 32l10 -8l10 8l-10 8ZM${15 + i * 20} 104l10 -8l10 8l-10 8Z" fill="#fed990"/>`)}
    <path d="M14 68L65 30L116 68L65 106Z" fill="#e9b588"/>
    <path d="M26 68L65 39L104 68L65 97Z"/>
    <path d="M45 68H52V61H59V54H71V61H78V68H85V69H78V76H71V83H59V76H52V69H45Z" fill="#f9e6cb"/>
    <circle cx="65" cy="68" r="5" fill="#ce644a"/>
    <g stroke="#fff0d9" stroke-width="1" opacity=".28">
      ${repeat(21, (i) => `<path d="M14 ${18 + 5 * i}h102"/>`)}
    </g>`,
  ),
  // A toothed wheel in plan alongside a dimensioned side elevation.
  yard: drawing(
    '232 156',
    `
    <g stroke="#82b6cf" stroke-width=".6" opacity=".45">
      ${repeat(11, (i) => `<path d="M5 ${3 + 15 * i}h222"/>`)}
      ${repeat(15, (i) => `<path d="M${11 + 15 * i} 2v152"/>`)}
    </g>
    <g transform="translate(79 78)" fill="none" stroke="#c2e8f2" stroke-width="1.5">
      <path d="${repeat(16, (i) => {
        const node = (r: number, n: number) => {
          const a = ((i + n) * Math.PI) / 8
          return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`
        }
        return `${i ? 'L' : 'M'}${node(52, -0.32)}L${node(63, -0.16)}L${node(63, 0.16)}L${node(52, 0.32)}`
      })}Z"/>
      <circle r="44"/><circle r="24"/><circle r="14"/>
      ${repeat(6, (i) => `<circle transform="rotate(${60 * i})" cy="-34" r="5"/>`)}
    </g>
    <path d="M6 78H226M79 6V150M193 10V146" fill="none" stroke="#ffcb6e" stroke-width="1.5" stroke-dasharray="8 4 2 4"/>
    <path d="M176 15H209V54H216V102H209V141H176V102H169V54H176ZM176 26H209M176 130H209M169 64H216M169 92H216" stroke="#cfebf9" stroke-width="1.5" fill="none"/>
    <path d="M142 15H170M142 141H170M156 15V141" stroke="#ffcb6e" stroke-width="1"/>
    <path fill="#ffcb6e" d="M156 15L152 25H160ZM156 141L152 131H160Z"/>
    `,
  ),
}
