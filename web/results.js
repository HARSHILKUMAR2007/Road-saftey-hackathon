// Study results: one main answer, two charts and the numbers behind them.
import { about, join, lang } from './text.js'

const TX = {
  h0: ['No one has finished the study yet', 'अभी तक किसी ने अध्ययन पूरा नहीं किया'], p0: ['Results show up here as soon as the first person finishes.', 'जैसे ही पहला व्यक्ति पूरा करेगा, नतीजे यहाँ दिखेंगे।'], join: ['Take part', 'हिस्सा लें'],
  yes: ['Practice gave riders {x} s more than the quiz did', 'अभ्यास से क्विज़ के मुक़ाबले {x} सेकंड ज़्यादा मिले'], no: ['Practice did not beat the quiz', 'अभ्यास क्विज़ से बेहतर नहीं रहा'], few: ['Not enough people yet to compare', 'तुलना के लिए अभी लोग कम हैं'],
  range: ['Likely range: {lo} to {hi} s. Chance of a gap this big by luck alone: {p}. {n} people finished, {s} started.', 'संभावित दायरा: {lo} से {hi} सेकंड। सिर्फ़ संयोग से इतना अंतर आने की संभावना: {p}। {n} लोगों ने पूरा किया, {s} ने शुरू किया।'],
  unsure: ['The range includes zero, so this study can’t say yet that practice helps.', 'दायरे में शून्य भी आता है, इसलिए यह अध्ययन अभी नहीं कह सकता कि अभ्यास से फ़ायदा होता है।'], clear: ['The whole range is above zero. This shows people got better at this test, not that they crash less on real roads.', 'पूरा दायरा शून्य से ऊपर है। इससे पता चलता है कि लोग इस टेस्ट में बेहतर हुए, यह नहीं कि असली सड़क पर दुर्घटनाएँ घटेंगी।'],
  need: ['{n} finished so far. The comparison needs at least 2 people in each group, and 8 or more in total to mean much.', 'अब तक {n} लोगों ने पूरा किया। तुलना के लिए हर समूह में कम से कम 2 लोग चाहिए, और कुल 8 या ज़्यादा हों तो ही नतीजा मायने रखता है।'],
  c1: ['How much earlier each person braked in the last test', 'आख़िरी टेस्ट में हर व्यक्ति ने कितना पहले ब्रेक लगाया'], c1s: ['Seconds gained compared with their own first test. One dot is one person, the bar is the group average.', 'अपने पहले टेस्ट के मुक़ाबले सेकंड में बढ़त। एक बिंदु एक व्यक्ति है, खड़ी रेखा समूह का औसत।'], train: ['Practice', 'अभ्यास'], quiz: ['Sign quiz', 'चिह्न क्विज़'],
  c2: ['Which dangers people miss before any practice', 'अभ्यास से पहले लोग कौन से ख़तरे चूकते हैं'], c2s: ['Share of people who would have crashed, first test only.', 'जिन लोगों की टक्कर हो जाती उनका हिस्सा, सिर्फ़ पहला टेस्ट।'],
  tb: ['All the numbers', 'सारे आँकड़े'], people: ['People', 'लोग'], bef: ['Time to spare, first test', 'बचा समय, पहला टेस्ट'], aft: ['Time to spare, last test', 'बचा समय, आख़िरी टेस्ट'], avo: ['Crashes avoided, first → last', 'टली टक्करें, पहला → आख़िरी'], unt: ['Dangers never practised (cow, wrong side), first → last', 'जिनका अभ्यास नहीं हुआ (गाय, उल्टी दिशा), पहला → आख़िरी'], fal: ['Braked on a safe road, first → last', 'सुरक्षित सड़क पर ब्रेक, पहला → आख़िरी'],
  fake: ['Example data, not real people', 'उदाहरण के आँकड़े, असली लोग नहीं'], who: ['{g}: {d} s ({a} to {b})', '{g}: {d} सेकंड ({a} से {b})'],
}
const x = (k, fill = {}) => join(TX[k][lang() === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, q) => fill[q]))
const sec = v => (v <= -0.005 ? '−' : '') + Math.abs(v).toFixed(2), signed = v => (v <= -0.005 ? '−' : v >= 0.005 ? '+' : '') + Math.abs(v).toFixed(2), pc = v => Math.round(v * 100) + '%'
const COLOR = { train: '#0b5cab', quiz: '#c2590a' }

function dots(R) {
  const W = 760, L = 112, all = R.people.map(p => p.after - p.before), lo = Math.floor(Math.min(-0.5, ...all) * 2) / 2, hi = Math.ceil(Math.max(1, ...all) * 2) / 2, X = v => L + ((v - lo) / (hi - lo)) * (W - L - 24)
  const ticks = []; for (let v = lo; v <= hi + 1e-9; v += 0.5) ticks.push(v)
  const row = (g, y) => {
    const P = R.people.filter(p => p.group === g).map(p => ({ ...p, d: p.after - p.before })).sort((a, b) => a.d - b.d); if (!P.length) return ''
    const m = P.reduce((a, p) => a + p.d, 0) / P.length, used = []
    const marks = P.map(p => { const cx = X(p.d); let k = 0; while (used.some(u => u.k === k && Math.abs(u.cx - cx) < 14)) k = k <= 0 ? 1 - k : -k; used.push({ cx, k }); const tip = x('who', { g: x(g), d: signed(p.d), a: sec(p.before), b: sec(p.after) }); return `<g class="dot" tabindex="0" data-tip="${tip}"><circle cx="${cx}" cy="${y + k * 14}" r="13" fill="transparent"/><circle cx="${cx}" cy="${y + k * 14}" r="6" fill="${COLOR[g]}" stroke="#fff" stroke-width="2"/></g>` }).join('')
    return `<text x="0" y="${y + 5}" class="rowname">${x(g)}</text><line x1="${X(m)}" x2="${X(m)}" y1="${y - 34}" y2="${y + 34}" stroke="${COLOR[g]}" stroke-width="4" stroke-linecap="round"/><text x="${X(m)}" y="${y - 41}" text-anchor="middle" class="val">${signed(m)} s</text>${marks}`
  }
  return `<svg class="chart" viewBox="0 0 ${W} 262" role="img" aria-label="${x('c1')}">${ticks.map(v => `<line x1="${X(v)}" x2="${X(v)}" y1="18" y2="228" class="${Math.abs(v) < 1e-9 ? 'zero' : 'grid'}"/><text x="${X(v)}" y="250" text-anchor="middle" class="tick2">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</text>`).join('')}${row('train', 74)}${row('quiz', 180)}</svg>`
}
function bars(T) {
  const S = [...T].sort((a, b) => b.crashed - a.crashed || a.spare - b.spare)
  return `<div class="bars">${S.map(r => `<div class="bar dot" tabindex="0" data-tip="${about(r.type).name}: ${pc(r.crashed)}, n = ${r.n}, ${sec(r.spare)} s"><span>${about(r.type).name}</span><span class="track"><i style="width:${r.crashed * 100}%"></i><b>${pc(r.crashed)}</b></span></div>`).join('')}</div>`
}
function table(R) {
  const g = R.groups, row = (name, f) => `<tr><th scope="row">${name}</th>${['train', 'quiz'].map(k => `<td>${g[k] ? f(g[k]) : '–'}</td>`).join('')}</tr>`
  return `<div class="scroll"><table><thead><tr><td></td><th scope="col">${x('train')}</th><th scope="col">${x('quiz')}</th></tr></thead><tbody>${row(x('people'), q => q.n)}${row(x('bef'), q => sec(q.before) + ' s')}${row(x('aft'), q => sec(q.after) + ' s')}${row(x('avo'), q => pc(q.avoidedBefore) + ' → ' + pc(q.avoidedAfter))}${row(x('unt'), q => sec(q.newBefore) + ' → ' + sec(q.newAfter) + ' s')}${row(x('fal'), q => pc(q.alarmsBefore) + ' → ' + pc(q.alarmsAfter))}</tbody></table></div>`
}

export default async function results({ app, screen, api, live }) {
  const R = await api('results'); if (!live()) return
  const flag = R.example ? `<p class="warn">${x('fake')}</p>` : ''
  if (!R.n) return screen('page', `${flag}<h1>${x('h0')}</h1><p class="lead">${x('p0')}</p><div class="row"><a class="btn" href="#study">${x('join')}</a></div>`)
  const e = R.effect, p = e && (e.p < 0.001 ? '< 0.1%' : (e.p * 100).toFixed(e.p < 0.1 ? 1 : 0) + '%')
  const top = !e ? `<h1>${x('few')}</h1><p class="lead">${x('need', { n: R.n })}</p>`
    : `<h1>${e.diff > 0.005 ? x('yes', { x: e.diff.toFixed(2) }) : x('no')}</h1><p class="lead">${x('range', { lo: sec(e.lo), hi: sec(e.hi), p, n: R.n, s: R.started })}</p><p class="lead">${x(e.lo > 0 ? 'clear' : 'unsure')}</p>`
  screen('page', `${flag}${top}<h2>${x('c1')}</h2><p class="small">${x('c1s')}</p>${dots(R)}<h2>${x('c2')}</h2><p class="small">${x('c2s')}</p>${bars(R.types)}<h2>${x('tb')}</h2>${table(R)}<div id="tip" role="status" hidden></div>`)
  const tip = app.querySelector('#tip')
  const show = el => { const r = el.getBoundingClientRect(); tip.textContent = el.dataset.tip; tip.hidden = false; tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, r.x + r.width / 2 - tip.offsetWidth / 2)) + 'px'; tip.style.top = r.y - tip.offsetHeight - 8 + 'px' }
  for (const el of app.querySelectorAll('.dot')) { el.onpointerenter = el.onfocus = () => show(el); el.onpointerleave = el.onblur = () => (tip.hidden = true) }
}
