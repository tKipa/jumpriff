
/* Schematic demonstrations, independent of the actual game engines. */
const ticks = Array.from({ length: 37 }, (_, i) =>
  `<path transform="rotate(${(i-18)*4} 180 151)" d="M180 22v${i%6 ? 7 : 15}" stroke-width="${i%6 ? 1 : 3}" opacity="${i%6 ? .55 : 1}"/>`
).join('')
const grid = Array.from({ length: 6 }, (_, i) =>
  `<path d="M30 ${22+26*i}h300" opacity=".13"/>`
).join('')
const ring = (y, opacity) => `<g opacity="${opacity}" transform="translate(180,${y})">
  <path fill="currentColor" fill-opacity=".12" d="M-98 0a98 12 0 0 0 196 0v5a98 12 0 0 1-196 0Z"/>
  <ellipse rx="98" ry="12" fill="currentColor" fill-opacity=".08"/>
</g>`
const diagrams = {
  smasher: `${ring(157,.35)}${ring(122,.68)}
    <g class="disc">${ring(85,1)}</g>
    <g class="burst" stroke-width="2"><path d="M116 73l-23-19 12 20zM218 76l17-29-2 21zM256 80l11-22 2 12zM132 86l-7 13 22-10zM208 90l16 11-4-14z"/></g>
    <g class="ball"><circle cx="180" cy="30" r="18" fill="currentColor"/>
      <path d="M168 29q2-10 12-11" stroke="white" stroke-width="3"/></g>`,
  pump: `${grid}<path stroke-dasharray="3 6" d="M30 88h300" opacity=".5"/>
    <g stroke-width="3" class="market">
      <path pathLength="1" d="M30 88l30-19 23 12 38-35 36 12 31-21 39 20 27-10 33 12 43-37"/>
      <path pathLength="1" stroke="#ff739c" d="M30 88l30 19 23-12 38 35 36-12 31 21 39-20 27 10 33-12 43 37"/>
    </g>`,
  drive: `<path d="M57 111a129 129 0 0 1 246 0" opacity=".3" stroke-width="2"/>
    ${ticks}<path d="M180 41a110 110 0 0 1 104.62 76" stroke-width="4"/>
    <g class="needle"><path d="M180 32l4 121h-8Z" fill="currentColor"/></g>
    <circle cx="180" cy="151" r="10" fill="#181425" stroke-width="3"/>
    <g fill="currentColor" stroke="none" font-family="monospace" font-size="12" letter-spacing="2"><text x="52" y="148">REVERSE</text><text x="308" text-anchor="end" y="148">DRIVE</text></g>`
}
export const diagram = id => `<svg class="diagram" viewBox="0 0 360 180" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${diagrams[id]}</svg>`

