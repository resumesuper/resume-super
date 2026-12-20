// Crops and marks are deliberately self-contained. A template comparison can
// display several copies of the same drawing next to each other.
function mark(box: string, paths: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${paths}</svg>`
}

export const art: Record<string, string> = {
  // Registration lines with a compass rose, like the top of a newspaper.
  gazette: mark(
    '700 30',
    `
    <path fill="#242527" d="M0 9H320V13H0ZM380 9H700V13H380ZM0 17H320V18H0ZM380 17H700V18H380Z"/>
    <path d="M350 0L353 12L370 15L353 18L350 30L347 18L330 15L347 12Z"/>
    <path d="M340 5L360 25M340 25L360 5" stroke="currentColor" stroke-width="2"/>`,
  ),

  // An ink pen over an open bottle. The feather follows the arc of the ink.
  quill: mark(
    '216 190',
    `
    <path d="M19 176C4 167 74 155 91 165C104 173 119 178 154 176C132 184 32 188 19 176" fill="#d8c7f5"/>
    <path d="M50 110C50 82 61 36 120 25L110 38L130 23Q164 14 193 0Q178 42 163 58L144 64L156 65Q142 84 112 92L88 94L94 98Q67 109 50 110" fill="#cdb8ef"/>
    <path d="M44 121Q67 64 153 27Q67 74 43 137Z"/>
    <path d="M49 112L56 79L62 88L59 72L67 60L67 76L73 54Q96 28 116 29L109 39L127 26L164 16Q104 45 89 59L92 46L83 63Q68 79 49 112"/>
    <path d="M52 113Q100 92 149 40L137 65L159 56L128 72L114 88L118 70Q87 111 52 113" fill="#9658c4"/>
    <path d="M70 123L76 119L83 126L75 131ZM183 129A5 5 0 1 1 173 129A5 5 0 1 1 183 129M194 120A2 2 0 1 1 190 120A2 2 0 1 1 194 120"/>
    <path d="M27 128H60V136L74 145V169L65 175H22L13 169V145L27 136Z" fill="#292046"/>
    <path d="M13 145H74V153H13M25 126Q46 123 62 126V132H25Z"/>
    <path d="M25 148V165M31 146V150M30 129H38" fill="none" stroke="#f7eef9" stroke-width="3" stroke-linecap="round"/>
    <path d="M83 149Q137 125 107 146C69 172 189 134 155 149Q116 166 212 155" stroke="currentColor" stroke-width="2.25" fill="none"/>`,
  ),

  almanac: mark(
    '800 86',
    `
    <circle cx="601" cy="34" r="31" fill="#ef9553"/>
    <path fill="#a0c6b1" d="M0 41L70 4L89 15L102 9L195 40L252 23L315 51L428 24L482 44L501 40L552 50L721 7L751 24L800 6V86H0"/>
    <path fill="#579485" d="M0 36L90 19L140 46L172 39L250 63L375 46L439 49L556 24L677 66L800 16V86H0"/>
    <path d="M0 19Q95 29 160 59Q241 86 313 59Q371 44 458 65Q532 86 633 60L800 30V86H0" fill="#2f6855"/>
    <path d="M0 39L221 75H360L458 81L726 46L800 28V86H0"/>
    <path d="M0 71Q76 53 145 66T279 77Q447 69 530 74Q702 54 800 51V86H0" fill="#1a473c"/>
    <path d="M70 21L52 63H88ZM43 12L16 70H70ZM110 32L97 68H126ZM691 30L673 76H710ZM739 5L703 80H773ZM776 11L745 77H800V68Z" fill="#1a473c"/>
    <path d="M336 10L347 13L353 6M363 23L371 24L378 18M305 28L314 30L317 26" stroke="#24423b" stroke-width="2.5" fill="none"/>`,
  ),

  cutout: mark(
    '238 188',
    `
    <path d="M20 7L186 36L166 159L7 137Z" fill="#ffb3c2"/>
    <path d="M38 153L81 6L202 15L160 185Z" fill="#ffbe22"/>
    <path d="M108 182L102 140L62 156L75 116L30 112L66 85L42 56L84 60L86 20L112 50L145 9L148 54L189 36L174 77L223 85L181 106L212 146L164 136L160 178L128 143Z"/>
    <path d="M30 109Q103 35 194 92Q130 168 30 109" fill="#fff6eb"/>
    <circle cx="115" cy="101" r="30" fill="#252546"/>
    <circle cx="124" cy="90" r="9" fill="#fff6eb"/>
    <path d="M43 56L32 17M60 53L71 10M30 70L2 52M194 159L230 134M183 172L231 169" stroke="#202547" stroke-width="6"/>`,
  ),

  letterpress: mark(
    '64 180',
    `
    <path fill="#f2cb7e" d="M31 5H33V175H31ZM23 14L32 0L41 14L32 28ZM23 166L32 152L41 166L32 180Z"/>
    <path fill="#f2cb7e" d="M32 85Q3 85 14 63Q14 81 27 79Q7 68 16 46Q29 56 24 68Q32 41 21 31Q39 39 31 63ZM32 85Q61 85 50 63Q50 81 37 79Q57 68 48 46Q35 56 40 68Q32 41 43 31Q25 39 33 63Z"/>
    <path fill="#f2cb7e" d="M32 95Q3 95 14 117Q14 99 27 101Q7 112 16 134Q29 124 24 112Q32 139 21 149Q39 141 31 117ZM32 95Q61 95 50 117Q50 99 37 101Q57 112 48 134Q35 124 40 112Q32 139 43 149Q25 141 33 117Z"/>
    <path d="M9 90H55" stroke="#f2cb7e" stroke-width="3"/>`,
  ),

  pigment: mark(
    '245 226',
    `
    <path fill="#f5844f" d="M211 1L242 9L117 109L112 124L24 186L17 162L7 170L24 119L101 62L70 90L143 36Z"/>
    <path fill="#f7b7d9" d="M234 38C189 31 8 140 58 167Q105 185 221 85L213 84L240 56L216 63L232 48L179 71Z"/>
    <path d="M107 49Q112 142 213 114L217 140L224 130L216 152L230 172Q116 228 80 129L83 137L69 103Q58 40 84 19L86 54L89 36L98 9Z"/>
    <path fill="#fce452" d="M53 190C94 167 92 52 147 55C192 48 150 188 210 172Q178 210 150 162Q138 138 137 94Q109 185 90 193L50 210Z"/>
    <path d="M25 32Q71 0 128 57Q181 111 218 13M127 221Q182 174 208 210" stroke="#843352" stroke-width="6" fill="none"/>
    <circle cx="52" cy="93" r="13" fill="#203d33"/>
    <circle cx="195" cy="59" r="9" fill="#203d33"/>
    <circle cx="213" cy="72" r="3" fill="#203d33"/>`,
  ),

  loom: mark(
    '780 52',
    Array.from(
      { length: 13 },
      (_, i) => `<g transform="translate(${60 * i})">
    <path d="M0 0H60L30 26L60 52H0L30 26Z"/>
    <path d="M30 10L49 26L30 42L11 26Z" fill="#da8145"/>
    <path d="M0 12L16 26L0 40ZM60 12L44 26L60 40Z" fill="#0b4d50"/>
    <circle cx="30" cy="26" r="5" fill="#fff4d4"/>
    </g>`,
    ).join(''),
  ),

  maquette: mark(
    '300 204',
    `
    <path d="M0 196L214 94L296 138L184 188L107 152M44 154L66 164L262 69L220 48L30 143V83L214 3L286 38V150M173 190V22M118 198V48M60 106L60 195" stroke="#52919c" fill="none" stroke-width="1"/>
    <path d="M29 79L181 13L260 50L107 121Z" fill="#bdd8d9"/>
    <path d="M29 79V141L107 185V121Z" fill="#427882"/>
    <path d="M107 121V185L260 108V50Z"/>
    <path d="M78 90L181 43L210 57L106 104Z" fill="#223844"/>
    <path d="M171 24L195 36V66L171 53Z" fill="#f09561"/>
    <path d="M195 36V66L221 54V23Z" fill="#cd5832"/>
    <path d="M171 24L195 36L221 23L198 12Z" fill="#ffd99a"/>
    <path d="M107 121L261 50L261 110L107 185L29 141L29 79L181 13L261 50M107 185V121L29 79M117 149L252 86M117 158L252 95M117 168L252 105M146 108V166M187 88V142M227 69V123" stroke="#fcfff8" stroke-width="2" fill="none"/>`,
  ),

  prism: mark(
    '275 206',
    `
    <path d="M0 188L113 8L237 188Z" fill="#78ece9"/>
    <path d="M8 174L145 7L239 192Z" fill="#40b6ff"/>
    <path d="M21 161L173 3L241 194Z" fill="#6760e8"/>
    <path d="M32 151L199 1L243 196Z"/>
    <path d="M41 139L231 0L246 199Z" fill="#f670eb"/>
    <path d="M55 128L267 2L247 202Z" fill="#ffb478"/>
    <path d="M138 49L63 162L188 194Z" fill="#ffec9e"/>
    <path d="M142 64L75 157L183 185Z" fill="#8b5aff"/>
    <path d="M145 85L95 154L178 176Z" fill="#2ce1ca"/>
    <path d="M149 110L122 149L165 160Z" fill="#fff"/>`,
  ),

  vista: mark(
    '230 216',
    `
    <circle cx="115" cy="102" r="93" fill="#fcba61"/>
    <path fill="#fac782" d="M25 79H205L213 104H17Z"/>
    <path fill="#ffdf9c" d="M43 49H186L197 60H32ZM66 26H164L172 32H58Z"/>
    <path fill="#ecc489" d="M4 160L53 69L100 133L168 46L223 138L215 164Z"/>
    <path fill="#cd744b" d="M5 158L66 95L135 174L53 190Z"/>
    <path fill="#a3492f" d="M66 203L118 135L190 86L226 172L159 203Z"/>
    <path fill="#265f55" d="M1 139Q39 107 82 152Q100 172 174 181L229 160L229 211H1Z"/>
    <path fill="#162e2f" d="M0 194L39 71L78 194H60L13 211H0ZM26 209L102 171L157 190L201 167L230 194V216H0ZM205 105L228 185H179Z"/>
    <path fill="#fff3d9" d="M158 155L160 161C93 170 178 173 126 191L106 194Q67 215 161 216H80C31 184 164 181 130 174Q107 160 158 155"/>`,
  ),

  'contact-sheet': mark(
    '654 24',
    `
    <path d="M0 0H654V24H0Z" fill="#202126"/>
    <path d="M7 12H647" stroke="#fff" stroke-width="10" stroke-dasharray="10 14"/>`,
  ),
}
