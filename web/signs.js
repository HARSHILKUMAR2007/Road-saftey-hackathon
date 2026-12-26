// Twelve Indian road signs, drawn here, for the quiz the comparison group gets.
const RED = '#c8251d', INK = '#17171a', BLUE = '#0b5cab'
const tri = s => `<path d="M60 12 111 102H9Z" fill="#fff" stroke="${RED}" stroke-width="10" stroke-linejoin="round"/>${s}`
const ring = (s, cut) => `<circle cx="60" cy="60" r="48" fill="#fff" stroke="${RED}" stroke-width="10"/>${s}${cut ? `<path d="M27 27 93 93" stroke="${RED}" stroke-width="9"/>` : ''}`
const blue = s => `<circle cx="60" cy="60" r="53" fill="${BLUE}"/>${s}`
const P = (d, w = 8, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const kid = (x, k) => `<circle cx="${x}" cy="${88 - 38 * k}" r="${6 * k}"/><path d="M${x - 7 * k} ${88 - 30 * k}h${14 * k}l${2 * k} ${17 * k}h${-4 * k}l${-1 * k} ${13 * k}h${-8 * k}l${-1 * k} ${-13 * k}h${-4 * k}z"/>`
export const SIGNS = [
  ['Stop', 'रुकें', `<path d="M40 8h40l32 32v40l-32 32H40L8 80V40Z" fill="${RED}" stroke="#fff" stroke-width="4"/><text x="60" y="72" text-anchor="middle" font-size="32" font-weight="800" fill="#fff">STOP</text>`],
  ['Give way', 'रास्ता दें', `<path d="M60 108 9 18H111Z" fill="#fff" stroke="${RED}" stroke-width="10" stroke-linejoin="round"/>`],
  ['No entry', 'प्रवेश निषेध', `<circle cx="60" cy="60" r="53" fill="${RED}"/><path d="M26 50h68v20H26z" fill="#fff"/>`],
  ['Speed limit 50 km/h', 'अधिकतम गति 50', ring(`<text x="60" y="76" text-anchor="middle" font-size="46" font-weight="800" fill="${INK}">50</text>`)],
  ['No U-turn', 'यू-टर्न मना है', ring(P('M74 88V50a14 14 0 0 0-28 0V74M34 62l12 14 12-14'), true)],
  ['No horn', 'हॉर्न बजाना मना है', ring(`<path d="M34 54h18l30-16v44L52 66H34z" fill="${INK}"/>${P('M40 68v8a7 7 0 0 0 14 0v-8', 5)}`, true)],
  ['Keep left', 'बाएँ रहें', blue(P('M80 38 44 74M42 48V76H70', 11, '#fff'))],
  ['Go straight only', 'केवल सीधे जाएँ', blue(P('M60 92V32M38 54 60 30 82 54', 11, '#fff'))],
  ['Speed breaker ahead', 'आगे गति अवरोधक', tri(`<path d="M30 88c14 0 16-20 30-20s16 20 30 20z" fill="${INK}"/>`)],
  ['School ahead', 'आगे स्कूल', tri(`<g fill="${INK}">${kid(50, 1)}${kid(71, 0.82)}</g>`)],
  ['Narrow road ahead', 'आगे सड़क संकरी है', tri(P('M44 90V74l8-12V46M76 90V74l-8-12V46', 7))],
  ['Side road on the left', 'बाएँ ओर बगल की सड़क', tri(P('M64 90V46M62 68H40', 9))],
]
export const sign = i => `<svg viewBox="0 0 120 120" class="signpic" role="img" aria-label="Road sign">${SIGNS[i][2]}</svg>`
