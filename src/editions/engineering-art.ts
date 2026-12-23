// Independent viewports keep these diagrams reusable on the same page.
// currentColor picks up the writer’s accent in print and on screen.
function diagram(box: string, geometry: string) {
  return `<svg class="creative-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}" fill="currentColor">${geometry}</svg>`
}

function repeat(count: number, draw: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => draw(i)).join('')
}

export const art: Record<string, string> = {
  // An exploded flange, seen at an angle. The construction axes pass
  // through the four bolt holes of both parts.
  lattice: diagram(
    '168 148',
    `
    <path d="M0 0H168V148H0Z"/>
    <g fill="none" stroke="#90d8fc" stroke-width=".7" opacity=".44">
      ${repeat(10, (i) => `<path d="M${i * 16 + 12} 0V148M0 ${i * 16 + 10}H168"/>`)}
    </g>
    <g stroke="#c2ebff" stroke-width="1" stroke-dasharray="3 3" fill="none">
      <path d="M84 3V145M39 44V111M129 44V111M7 44H161M7 103H161"/>
    </g>
    ${[103, 44]
      .map(
        (y, i) => `<g transform="translate(84 ${y})" stroke="#f5fdff" stroke-width="1.4">
       <path d="M-55 0A55 26 0 0 0 55 0V10A55 26 0 0 1 -55 10Z" fill="currentColor"/>
       <ellipse rx="55" ry="26" fill="none"/>
       <path d="M-30 0V-12A30 14 0 0 0 30 -12V0A30 14 0 0 1 -30 0Z" fill="currentColor"/>
       <ellipse cy="-12" rx="30" ry="14" fill="currentColor"/>
       <ellipse cy="-12" rx="17" ry="8" fill="#70bbdc"/>
       <g fill="${i ? '#ffb866' : '#fff'}" stroke="none">
         <ellipse cx="45" rx="5" ry="2.6"/><ellipse cx="-45" rx="5" ry="2.6"/>
         <ellipse cy="20" rx="5" ry="2.6"/><ellipse cy="-20" rx="5" ry="2.6"/>
       </g>
    </g>`,
      )
      .join('')}
    <path d="M14 37V111M9 44H20M9 103H20M146 11H160M153 4V18" stroke="#ffd597" stroke-width="1.6"/> `,
  ),
  // A little pixel terminal with a stepped prompt, cursor and activity lights.
  terminal: diagram(
    '132 90',
    `
    <path d="M0 0H132V90H0Z" fill="#103632"/>
    <path d="M0 0H132V18H0Z"/>
    <path d="M6 6H12V12H6ZM18 6H24V12H18ZM30 6H36V12H30Z" fill="#f3cd71"/>
    <path d="M12 30H24V36H30V42H36V48H42V60H36V66H30V72H24V78H12V66H18V60H24V48H18V42H12Z" fill="#7bf2ae"/>
    <path d="M48 66H78V78H48Z" fill="#f4fdd7"/>
    <g fill="#63d5be">
      ${[0, 1, 2, 2, 0, 3, 1, 2].map((n, i) => `<path opacity="${i % 3 === 0 ? '.38' : '.82'}" d="M${84 + 12 * (i % 4)} ${30 + n * 12 + (i > 3 ? 6 : 0)}h6v6h-6Z"/>`).join('')}
    </g>`,
  ),
  // Three network switches with offset ports and two independent links.
  relay: diagram(
    '146 118',
    `
    <g stroke="currentColor" fill="none" stroke-width="2.6" stroke-linejoin="round">
      <path d="M0 59H34L57 36M89 82L112 59H146"/>
      <path stroke="#18a79c" d="M0 69H26L54 97H101L128 69H146M0 49H15L46 18H89L120 49H146"/>
    </g>
    ${[78, 51, 24]
      .map(
        (y, i) => `<g transform="translate(73 ${y})">
      <path d="M-43 0L-4 -19L43 -4L4 16Z" fill="${['#b6b0ec', '#8fe4d6', '#d4d0ff'][i]}"/>
      <path d="M4 16L43 -4V10L4 30Z"/>
      <path d="M-43 0L4 16V30L-43 14Z" fill="#282452"/>
      ${repeat(4, (n) => `<path fill="${n === i ? '#ffc079' : '#77e8d8'}" d="M${n * 9 - 38} ${6 + n * 3}l5 1.7v5l-5 -1.7Z"/>`)}
      <path d="M-16 1L-3 -5L16 1L3 8Z" fill="#fff"/>
    </g>`,
      )
      .join('')}`,
  ),
  // A survey cross-section. Use irregular samples between the two benchmarks.
  datum: diagram(
    '690 66',
    `
    <path d="M0 55L36 46L59 50L113 32L164 42L203 23L242 39L301 16L329 29L351 24L412 41L463 39L483 31L522 42L591 15L606 23L633 18L690 40V59H0Z" fill="#e0eced"/>
    <path d="M0 54L50 49L115 41L167 28L197 34L235 25L265 29L302 9L329 27L358 33L389 29L449 47L488 41L519 45L543 34L589 28L612 32L633 25L690 47V59H0Z" opacity=".17"/>
    <g fill="none" stroke="currentColor">
      <path d="M0 54L50 49L115 41L167 28L197 34L235 25L265 29L302 9L329 27L358 33L389 29L449 47L488 41L519 45L543 34L589 28L612 32L633 25L690 47" stroke-width="1.8"/>
      <path d="M0 59H690M0 39H690M0 19H690" stroke-width=".7" opacity=".45"/>
      <path d="M167 28L302 9L589 28" stroke="#a65613" stroke-dasharray="4 4"/>
      ${repeat(35, (i) => `<path d="M${5 + i * 20} 59v${i % 5 ? 3 : 7}"/>`)}
    </g>
    <g fill="#ae5714">
      ${[
        [167, 28],
        [302, 9],
        [589, 28],
      ]
        .map(
          ([x, y]) =>
            `<path d="M${x} ${y}V59" stroke="#ae5714"/><circle cx="${x}" cy="${y}" r="4" stroke="white" stroke-width="1.5"/>`,
        )
        .join('')}
    </g>`,
  ),
  // Warren truss with two short approach spans and paired concrete piers.
  gantry: diagram(
    '690 62',
    `
    <g fill="none" stroke="#293846">
      <path d="M0 39H690" stroke-width="5"/>
      <path d="M0 32H690M0 46H690" stroke-width="1.5"/>
      ${repeat(45, (i) => `<path d="M${i * 15 + 15} 32V40"/>`)}
    </g>
    <path d="M0 32L45 21H105L135 32H0ZM690 32L645 21H585L555 32Z" opacity=".22"/>
    <g stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round">
      <path d="M135 39L165 7H525L555 39M165 7L195 39L225 7L255 39L285 7L315 39L345 7L375 39L405 7L435 39L465 7L495 39L525 7"/>
      <path d="M0 39L45 21H105L135 39M690 39L645 21H585L555 39"/>
    </g>
    ${repeat(7, (i) => `<circle cx="${165 + i * 60}" cy="7" r="3.3" fill="#e78f35"/>`)}
    ${[135, 555].map((x) => `<path transform="translate(${x} 0)" d="M-16 41H16V49L8 53V62H-8V53L-16 49Z" fill="#293846"/>`).join('')}`,
  ),
  // Two test signals plotted over a faint oscilloscope graticule.
  trace: diagram(
    '224 136',
    `
    <g stroke="currentColor" opacity=".19">
      ${repeat(9, (i) => `<path d="M${i * 24 + 16} 8V128"/>`)}
      ${repeat(6, (i) => `<path d="M16 ${i * 24 + 8}H208"/>`)}
    </g>
    <g stroke="currentColor" fill="none">
      <path d="M0 68H224M112 0V136" opacity=".7" stroke-dasharray="2 4"/>
      <path d="M0 68H27C44 68 48 14 66 14S92 122 112 122S141 14 158 14S179 68 197 68H224" stroke-width="3.5"/>
      <path d="M0 68H39C57 68 62 103 80 103S106 33 124 33S152 103 170 103S192 68 212 68H224" stroke="#d07442" stroke-width="2.5"/>
    </g>
    <circle cx="66" cy="14" r="5"/><circle cx="124" cy="33" r="5" fill="#d07442"/>
    <circle cx="112" cy="122" r="5"/>`,
  ),
  // Three folded arrows share a common axis through the corner.
  vector: diagram(
    '230 168',
    `
    <path d="M0 0H230V168L143 88Z" fill="#e1ebfc"/>
    <path d="M16 84L145 0H230L97 84Z" fill="#95bafb"/>
    <path d="M16 84H97L230 168H151Z" fill="#172657"/>
    <path d="M85 124L149 0H208L144 124Z"/>
    <path d="M144 124L208 0L230 64Z" fill="#f8aa38"/>
    <path d="M85 124L144 124L113 150Z" fill="#fcda92"/>
    <path d="M144 124L230 64V93Z" fill="#fcda92"/>`,
  ),
}
