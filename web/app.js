// Screens and flow. Riding itself is in ride.js, drawing in world.js, words in text.js.
import { World } from './world.js'
import { BRAKE, Ride } from './ride.js'
import { DECOYS, SETS, TYPES, hash, make, readCrash } from './scenes.js'
import { check, decel, facts, score, simulate } from './physics.js'
import { LANGS, about, lang, setLang, speak, t } from './text.js'
import { TWIN } from './crossings.js'
import { SIGNS, sign } from './signs.js'
import { key, strip } from './strip.js'
import { sound } from './sound.js'
import { qr } from './qr.js'

const $ = q => document.querySelector(q), app = $('#app'), hud = $('#hud'), ring = $('#ring'), hint = $('#hint'), brake = $('#brake')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const wait = ms => new Promise(r => setTimeout(r, ms))
const num = (x, d = 1) => Math.abs(x).toFixed(d), avg = L => L.reduce((a, b) => a + b, 0) / L.length
const shuffle = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const fresh = () => 100 + Math.floor(Math.random() * 9000)
const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#0f7a43"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const CROSS = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#c8251d"/><path d="M6.3 6.3l7.4 7.4m0-7.4-7.4 7.4" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'
const HORN = on => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#17171a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.500 9.500z" fill="#17171a"/>${on ? '<path d="M16.500 9a4.200 4.200 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 9.500l5 5m0-5-5 5"/>'}</svg>`

let world, ride, acts = {}, turn = 0, last = null // last: the previous test, to compare with
const sideways = matchMedia('(max-height: 520px) and (orientation: landscape)'), narrow = matchMedia('(max-width: 820px)'), upright = matchMedia('(max-width: 600px) and (orientation: portrait)')

/** Show a screen. Buttons call the function named in data-act. */
function screen(cls, html, on = {}) {
  document.body.className = cls; app.innerHTML = html; acts = on; hud.hidden = !cls.includes('ride'); brake.hidden = ring.hidden = true; ring.firstElementChild.textContent = ''; hint.textContent = ''; scrollTo(0, 0); if (world) { world.still = null; world.free?.(); world.free = null }
  if (cls.includes('page')) sound.speed(0) // no engine while reading
  const h = app.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) }
  if (cls.includes('stage')) world.resize()
}
app.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) acts[b.dataset.act](b) })
const button = (act, label, line = false, more = '') => `<button class="btn${line ? ' line' : ''}" data-act="${act}" ${more}>${label}</button>`
/** Wait for one of these buttons and give its name. */
const choose = (cls, html, names) => new Promise(done => screen(cls, html, Object.fromEntries(names.map(n => [n, () => done(n)]))))
const fade = async on => { $('#fade').classList.toggle('on', on); if (on) await wait(190) }

// ---------- Controls ----------
const STOPSIGN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2.500h8L21.500 8v8L16 21.500H8L2.500 16V8z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M7.500 12h9" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/></svg>'
/** What is written on the brake. lamps: how many presses are left on this road, in a test. */
const brakeFace = (lamps = '') => `${STOPSIGN}<span>${t('brake')}${lamps}</span><kbd>${t('k_space')}</kbd>`
const brakeHere = `<button type="button" class="brake" tabindex="-1"></button>`
/** Show the brake while riding. In a test it carries three lamps, one for each press. */
function brakeReady(testing) { brake.innerHTML = brakeFace(testing ? '<small><i></i><i></i><i></i></small>' : ''); brake.classList.remove('down'); brake.hidden = false; if (testing) tapsLeft(3) }
const tapsLeft = n => { brake.setAttribute('aria-label', t('brake') + ', ' + t('taps', { n })); brake.querySelectorAll('i').forEach((d, i) => d.classList.toggle('used', i >= n)) }
let up = 0
/** Light the brake up. ms: for how long; 0 = until the next road. */
function press(x, y, ms = 260, b = brake) {
  if (x !== undefined) { const m = document.createElement('i'); m.className = 'tapmark'; m.style.left = x + 'px'; m.style.top = y + 'px'; document.body.append(m); setTimeout(() => m.remove(), 600) }
  navigator.vibrate?.(25); b.classList.remove('down'); void b.offsetWidth; b.classList.add('down'); clearTimeout(up); if (ms) up = setTimeout(() => b.classList.remove('down'), ms)
}
/** Leave room under the handlebar for the brake on an upright phone. */
const rideView = () => world.shift(0, upright.matches ? -(brake.offsetHeight + 14) / innerHeight : 0)
/** The brake inside the instructions really works: the bike behind the panel stops. */
function tryBrake(live) {
  const b = app.querySelector('.brake'), say = app.querySelector('.tried'); if (!b) return
  b.innerHTML = brakeFace(); const go = e => { e.preventDefault(); press(undefined, 0, 900, b); ride.slow?.(); if (say) say.innerHTML = TICK + t('tried') }
  b.onpointerdown = go; const key = e => { if (!live() || !b.isConnected) return removeEventListener('keydown', key); if (BRAKE.includes(e.code) && !e.target.closest?.('button:not(.brake),a,input,textarea')) { e.preventDefault(); if (!e.repeat) go(e) } }; addEventListener('keydown', key)
}
let hintOff = 0
function say(text, ms = 2600) { hint.textContent = text; clearTimeout(hintOff); hintOff = setTimeout(() => (hint.textContent = ''), ms) }

// ---------- Riding a test ----------
const sparePhrase = x => (x >= 0 ? t('spare', { x: num(x) }) : t('late', { x: num(x) }))
const danger = rows => rows.filter(r => !r.s.decoy), mean = rows => avg(danger(rows).map(r => r.s.spare))

let toldOnce = false // the first press of a test is explained
/** Ride a list of [type, seed]. Gives one row per road, or null if the rider left. */
async function test(list, live, count = true) {
  screen('stage ride', ''); brakeReady(true); rideView(); toldOnce = false; const rows = []
  for (const [i, [type, seed]] of list.entries()) {
    $('#count').textContent = count ? t('road_n', { n: i + 1, of: list.length }) : ''; $('#count').hidden = !count
    for (let k = 0; ; k++) {
      await fade(true); if (!live()) return null
      brakeReady(true)
      const r = await ride.play(make(type, { seed: seed + k * 1000 })); if (!r || !live()) return null
      if (r.froze && k < 3) { say(t('froze'), 4000); continue } // an unfair road is replaced by another of the same kind
      rows.push({ type, seed: seed + k * 1000, sc: r.sc, f: r.f, taps: r.taps, s: score(r.sc, r.f, r.taps) }); break
    }
  }
  await fade(true); $('#count').hidden = false; brake.hidden = true; return rows
}

const hitSpeed = (sc, s) => t(TYPES[sc.type]?.group === 'headon' ? 'kmh2' : 'kmh', { k: Math.round(s.kmh) })
function verdict(r) {
  const s = r.s, k = hitSpeed(r.sc, s)
  if (s.decoy) return s.falseAlarm ? [false, t('calm_bad')] : [true, t('calm_ok')]
  if (s.avoided) return [true, sparePhrase(Math.max(0, s.spare))]
  return [false, s.tap === null ? t('none_hit', { k }) : t('late_hit', { x: num(s.spare), k })]
}
const roadList = rows => `${key()}<ul class="roads">${rows.map((r, i) => { const [ok, text] = verdict(r); return `<li><div class="pic" data-pic="${i}"></div><div><b>${about(r.type).name}</b><span class="verdict">${ok ? TICK : CROSS}<span>${text}</span></span></div>${r.s.decoy ? '' : strip(r.sc, r.f, r.s)}</li>` }).join('')}</ul>`
/** Draw the small pictures one at a time so the page appears at once. */
async function pictures(rows, live) {
  for (const box of app.querySelectorAll('[data-pic]')) { await wait(20); if (!live()) return; const { sc } = rows[box.dataset.pic]; box.replaceChildren(world.photo(sc, sc.clue?.show ?? 4.5)) }
}

async function takeTest(live, types) {
  const ready = choose('stage', `<section class="sign hero"><h1>${t('ready_h')}</h1><ol class="steps"><li>${t('ready_1')}</li><li>${t('ready_2', { brake: brakeHere })} <span class="tried" role="status">${t('try_brake')}</span></li><li>${t('ready_3')}</li><li>${t('ready_4')}</li></ol><div class="row">${button('go', t('ready_go'))}</div><p class="small">${t('sit')}${matchMedia('(pointer: coarse) and (orientation: portrait)').matches ? ' ' + t('turn') : ''}</p></section>`, ['go'])
  place(); ride.cruise(calmRoads()); tryBrake(live); await ready; if (!live()) return
  types ??= shuffle(Object.keys(TYPES)).slice(0, 6)
  const calm = shuffle(DECOYS).slice(0, 2), list = shuffle([...types, ...calm]).map(x => [x, fresh()])
  const rows = await test(list, live); if (rows) report(rows, live)
}

function report(rows, live) {
  const D = danger(rows), a = mean(rows), k = D.filter(r => !r.s.avoided).length, metres = avg(D.map(r => r.sc.v)), types = D.map(r => r.type), before = last
  const line = !before ? t(a >= 0 ? 'rep_early' : 'rep_late', { x: num(a), m: Math.round(Math.abs(a) * metres) })
    : t(a - before.a >= 0.05 ? 'rep_gain' : 'rep_nogain', { a: sparePhrase(before.a), b: sparePhrase(a), d: num(a - before.a), m: Math.round((a - before.a) * metres) })
  last = { a, types }
  const worst = [...D].sort((p, q) => p.s.spare - q.s.spare).map(r => r.type), rest = shuffle(Object.keys(TYPES).filter(x => !types.includes(x)))
  const list = [...worst.slice(0, Math.max(3, k)), ...rest, ...worst.slice(Math.max(3, k))].slice(0, 6)
  screen('page', `<h1>${k === 0 ? t('rep_none') : k === 1 ? t('rep_one') : t('rep_some', { k })}</h1><p class="lead">${line}</p>
    <div class="row">${button('train', t('rep_train'))}${button('again', before ? t('rep_again') : t('rep_retest'), true)}</div><h2></h2>${roadList(rows)}`,
  { train: () => go('practise', { list, then: types }), again: () => go('test', { types }) })
  fade(false); pictures(rows, live)
}

// ---------- Practice: the brake works, then the clue is shown ----------
function lesson(r) {
  const { sc, f, tr } = r, s = score(sc, f, tr < Infinity ? [tr] : []), a = about(sc.type), g = TYPES[sc.type].group, k = hitSpeed(sc, s), notes = []
  const head = tr === Infinity ? t('tr_none', { who: a.who, k }) : !s.avoided ? t('tr_hit', { who: a.who, k }) : g === 'headon' ? t('tr_clear') : t('tr_stop', { m: s.gap < 1 ? num(s.gap) : Math.round(s.gap) })
  if (s.avoided) notes.push(tr < f.onset ? t('tr_early') : t('tr_ok', { x: num(s.spare) }))
  else if (tr === Infinity) notes.push(t('tr_sooner2', { x: num(f.crash - sc.clue.t) }))
  else if (!simulate(sc, Math.max(sc.clue.t, tr - 1)).hit) notes.push(t('tr_sooner'))
  if (tr < Infinity && (g === 'person' || g === 'side' || g === 'parked' || g === 'animal')) { // what the same brake would do at another speed
    const room = sc.v * (f.crash - tr), hits = v => (v / 3.6) ** 2 - 2 * decel(sc) * room
    if (!s.avoided && hits(30) <= 0) notes.push(t('tr_slow'))
    const fast = Math.round(sc.kmh / 10) * 10 + 10; if (s.avoided && hits(fast) > 0) notes.push(t('tr_fast', { v: fast, k: Math.round(Math.sqrt(hits(fast)) * 3.6) }))
  }
  return { ok: s.avoided, html: `<h1>${head}</h1><p>${notes.join(' ')}</p>${strip(sc, f, s)}${key(tr < Infinity)}` }
}

function point(sc) {
  const p = world.spot(sc.clue.id, sc.clue.y); if (!p?.front) return
  ring.hidden = false; Object.assign(ring.style, { left: p.x + 'px', top: p.y + 'px', width: p.r * 2 + 'px', height: p.r * 2 + 'px' })
}

/** Slide the picture up when the panel covers the ring. On an upright phone, always bring the ring, or else the road ahead, to the middle of the space above the panel. draw() draws the picture and places the ring. */
function above(draw) {
  draw(); const p = app.querySelector('.lesson')?.getBoundingClientRect(); if (!p || sideways.matches) return
  const H = innerHeight, from = world.off?.[1] ?? 0, b = ring.getBoundingClientRect(), R = ring.hidden ? 0 : parseFloat(ring.style.width) / 2, x = b.left + b.width / 2, c = ring.hidden ? H * (0.5 + from) + 30 : b.top + b.height / 2, label = ring.textContent ? 38 : 0
  let y = 0; if (narrow.matches) y = (62 + p.top) / 2 + label / 2 - c; else if (R && x + R > p.left && x - R < p.right) y = Math.max(p.top - 14 - c - R, 14 + label + R - c)
  if (y > -6) return; const mine = world.still, t0 = performance.now()
  const step = now => { if (world.still !== mine) return; const u = Math.min(1, Math.max(0, now - t0) / 280); world.shift(0, from + (y / H) * u * (2 - u)); draw(); if (u < 1) requestAnimationFrame(step) }; requestAnimationFrame(step)
}

/** One practice road. Gives true if the rider stopped in time, null if they left. */
async function practiceRoad(sc, live, { again = true, finish = false } = {}) {
  for (let first = null; ;) {
    await fade(true); if (!live()) return null
    screen('stage ride', ''); brakeReady(false); rideView()
    const r = await ride.play(sc, { brake: true }); if (!r || !live()) return null
    brake.hidden = true
    sound.speed(0); const L = lesson(r), a = about(sc.type); first ??= L.ok
    const aim = () => { if (sideways.matches) world.shift(-0.2, 0); else if (narrow.matches) world.shift(0, -0.14); else world.shift() }; world.keep(() => { aim(); world.draw(r.end, r.tr) }); hint.textContent = ''
    app.innerHTML = `<section class="sign lesson ${L.ok ? 'ok' : 'bad'}">${L.html}<div class="row">${button('show', t('tr_show'))}</div></section>`
    await new Promise(done => (acts = { show: done })); if (!live()) return null
    app.innerHTML = ''; world.still = null; if (!(await ride.glide(r.end, sc.clue.show, r.tr)) || !live()) return null
    const g = TYPES[sc.type].group, why = g === 'animal' ? '' : `<p class="why">${t('dead_' + g)}</p>`
    app.innerHTML = `<section class="sign lesson"><h1>${a.clue}</h1><p>${a.why}</p>${why}<div class="row">${button('next', finish ? t('tr_done') : t('tr_next'))}${again ? button('again', t('tr_again'), true) : ''}${'speechSynthesis' in window ? button('hear', t('listen'), true) : ''}</div></section>`; world.keep(() => { aim(); above(() => { world.draw(sc.clue.show, r.tr); point(sc) }) })
    const pick = await new Promise(done => (acts = { next: () => done('next'), again: () => done('again'), hear: () => speak(a.clue + '. ' + a.why) })); if (!live()) return null
    window.speechSynthesis?.cancel(); ring.hidden = true
    if (pick === 'next') return first
  }
}

async function practiceRound(list, live, opts = {}) {
  let ok = 0
  for (const [i, [type, seed]] of list.entries()) {
    $('#count').textContent = t('road_n', { n: i + 1, of: list.length }); if (i === 0) setTimeout(() => live() && say(t('tr_tap'), 3200), 700)
    const r = await practiceRoad(typeof type === 'string' ? make(type, { seed }) : type, live, { ...opts, finish: i === list.length - 1 }); if (r === null) return null
    ok += r
  }
  return ok
}

async function practise(live, { list, then } = {}) {
  if (!list) return screen('page', `<h1>${t('pr_h')}</h1><p class="lead">${t('pr_p')}</p><div class="row">${button('mix', t('pr_mix'))}</div><h2>${t('pr_pick')}</h2>
    <div class="cards">${Object.keys(TYPES).map(k => `<button class="card" data-act="one" data-type="${k}"><span class="pic" style="display:block"><img src="img/${k}.jpg" alt="" loading="lazy"></span>${about(k).name}</button>`).join('')}</div>`,
  { mix: () => go('practise', { list: shuffle(Object.keys(TYPES)).slice(0, 6) }), one: b => go('practise', { list: [b.dataset.type, b.dataset.type, b.dataset.type] }) })
  const roads = list.map(x => (typeof x === 'string' ? [x, fresh()] : [x])), k = await practiceRound(roads, live); if (k === null) return
  screen('page between', `<h1>${t('pr_end')}</h1><p class="lead">${t('pr_end_p', { k, n: roads.length })}</p><div class="row">${button('test', then ? t('rep_retest') : t('start'))}${button('more', t('menu_practise'), true)}</div>`, { test: () => go('test', { types: then }), more: () => go('practise') })
}

// ---------- Make a road from a crash report ----------
const EXAMPLES = [
  ['At 9 pm on NH-16 a motorcycle rammed into a parked truck that had no lights', 'रात 9 बजे एनएच-16 पर बाइक बिना लाइट खड़े ट्रक से टकरा गई'],
  ['Woman crossing in front of a bus in the market was hit by a scooter', 'बाज़ार में बस के आगे से सड़क पार कर रही महिला को स्कूटर ने टक्कर मारी'],
  ['Car overtaking a bus on a hill road hit a bike coming the other way in rain', 'पहाड़ी सड़क पर बारिश में बस को ओवरटेक करती कार ने सामने से आती बाइक को टक्कर मारी'],
  ['Morning fog, boy ran after a ball near the village school', 'सुबह कोहरे में गाँव के स्कूल के पास बच्चा गेंद के पीछे दौड़ा'],
]
function build(line) {
  const q = readCrash(line); if (!q.matched) return { line, q }
  const { type, time, weather, env, kmh } = q, opt = Object.fromEntries(Object.entries({ time, weather, env, kmh }).filter(([, v]) => v))
  let sc, bad; for (let k = 0; k < 8; k++) { sc = make(type, { ...opt, seed: (hash(line) % 5000) + k }); bad = check(sc); if (!bad.length) break }
  return { line, q, sc, bad }
}
function maker(live, { text = '', built = null } = {}) {
  const good = built?.filter(b => b.sc && !b.bad.length) ?? [], hi = lang() === 'hi' ? 1 : 0
  const value = (f, v) => (f === 'type' ? about(v).name : f === 'kmh' ? v + ' km/h' : t('v_' + v))
  const out = !built ? '' : `<div class="built">${built.map(b => !b.sc ? `<p class="warn">${built.length > 1 ? esc(b.line) + '<br>' : ''}${t('mk_none')}</p>` : b.bad.length ? `<p class="warn">${t('mk_unfair', { why: b.bad.join(', ') })}</p>`
    : `<h2>${about(b.q.type).name}</h2><ul class="chips">${b.q.found.map(([f, v, w]) => `<li>${t('f_' + f)}: <b>${value(f, v)}</b> “${esc(w)}”</li>`).join('')}</ul><p class="small" style="color:#3b3517">${t('mk_checked', { x: num(facts(b.sc).last - facts(b.sc).onset) })}</p><div class="row">${button('ride', t('mk_ride'), false, `data-i="${built.indexOf(b)}"`)}${TWIN[b.q.type] ? button('foot', t('mk_walk'), true, `data-i="${built.indexOf(b)}"`) : ''}</div>`).join('<br>')}${good.length > 1 ? `<div class="row">${button('all', t('mk_rideall', { n: good.length }), true)}</div>` : ''}</div>`
  screen('stage', `<section class="sign maker"><div class="inner"><h1>${t('mk_h')}</h1><p>${t('mk_p')}</p><label for="crash">${t('mk_label')}</label><textarea id="crash" maxlength="4000">${esc(text)}</textarea><div class="row">${button('build', t('mk_go'))}<button class="linkish" data-act="try">${t('mk_try')}</button></div>${out}</div></section>`, {
    try: () => { const n = (maker.n = ((maker.n ?? -1) + 1) % EXAMPLES.length); go('make', { text: EXAMPLES[n][hi], built: [build(EXAMPLES[n][hi])] }) },
    build: () => { const text = $('#crash').value, lines = text.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12); if (!lines.length) { $('#crash').focus(); return } go('make', { text, built: lines.map(build) }) },
    foot: b => { const { type, time, weather = 'clear', env, kmh } = built[b.dataset.i].q; go('walk', { from: [TWIN[type], JSON.parse(JSON.stringify({ time, weather, env, kmh }))], back: { text, built } }) },
    ride: b => go('practise', { list: [built[b.dataset.i].sc] }), all: () => go('practise', { list: good.map(b => b.sc) }),
  })
  place(); if (built) app.querySelector('.built')?.scrollIntoView({ block: 'nearest' })
  const show = good.at(-1)?.sc; ride.cruise(show ? () => show : calmRoads())
}

// ---------- Study ----------
async function api(path, data) {
  const r = await fetch('/api/' + path, data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j
}
async function study(live) {
  let info; try { info = await api('info') } catch { return screen('page', `<h1>${t('st_h')}</h1><p class="warn">${t('st_off')}</p>`) }
  if (!live()) return
  const opts = (name, L) => `<div class="opts">${L.map(([v, x]) => `<label><input type="radio" name="${name}" value="${esc(v)}"><span>${x}</span></label>`).join('')}</div>`
  const me = await new Promise(done => screen('page', `<h1>${t('st_h')}</h1><p class="lead">${t('st_p')}</p><ul class="dots"><li>${t('st_1')}</li><li>${t('st_2')}</li><li>${t('st_3')}</li><li>${t('sit')}</li></ul>
    ${info.address ? `<div class="scan">${qr(info.address + '/#study')}<p>${t('st_phone', { url: `<b>${esc(info.address)}</b>` })}</p></div>` : ''}
    <form class="form"><fieldset><legend>${t('st_age')}</legend>${opts('age', [['18-24', '18–24'], ['25-34', '25–34'], ['35-49', '35–49'], ['50+', '50+']])}</fieldset>
    <fieldset><legend>${t('st_rides')}</legend>${opts('rides', [['no', t('st_no')], ['<1', t('st_lt1')], ['1-5', t('st_15')], ['5+', t('st_5')]])}</fieldset>
    <fieldset><label class="tick"><input type="checkbox" name="adult">${t('st_adult')}</label><label class="tick"><input type="checkbox" name="agree">${t('st_agree')}</label></fieldset>
    <p class="warn" hidden>${t('st_fill')}</p><div class="row">${button('go', t('st_go'), false, 'type="button"')}</div></form>`, {
    go: () => { const d = new FormData(app.querySelector('form')), me = { age: d.get('age'), rides: d.get('rides'), adult: d.has('adult'), agree: d.has('agree') }; if (me.age && me.rides && me.adult && me.agree) done(me); else app.querySelector('.warn').hidden = false },
  }))
  let who; try { who = await api('join', me) } catch (e) { return screen('page', `<h1>${t('st_h')}</h1><p class="warn">${t('error', { why: esc(e.message) })}</p>`) }
  const pause = (n, title, more = '') => choose('page between', `<p class="lead">${n ? t('st_part', { n }) : ''}</p><h1>${title}</h1>${more}<div class="row">${button('go', t('ready_go'))}</div>`, ['go'])
  const rules = `<ol class="steps form" style="margin-inline:auto;text-align:left"><li>${t('ready_1')}</li><li>${t('ready_2', { brake: `<span class="brake">${brakeFace()}</span>` })}</li><li>${t('ready_3')}</li><li>${t('ready_4')}</li></ol>`
  const plain = r => ({ type: r.type, seed: r.seed, taps: r.taps, ...(r.s.decoy ? { falseAlarm: r.s.falseAlarm } : { spare: r.s.spare, kmh: r.s.kmh, avoided: r.s.avoided }) })
  await pause(0, t('ready_h'), rules + `<p class="lead">${t('st_warm')}</p>`); if (!live()) return
  if (!(await test([['door', 90]], live, false))) return
  await pause(1, t('st_t1')); if (!live()) return
  const a = await test(SETS[who.order[0]], live); if (!a) return; fade(false)
  await pause(2, t(who.group === 'train' ? 'st_mid_train' : 'st_mid_quiz')); if (!live()) return
  if ((who.group === 'train' ? await practiceRound(SETS.train, live, { again: false }) : await quiz(live)) === null) return
  await pause(3, t('st_t2'), rules); if (!live()) return
  const b = await test(SETS[who.order[1]], live); if (!b) return; fade(false)
  for (;;) {
    try { await api('save', { id: who.id, tests: [a.map(plain), b.map(plain)] }); break } catch { await choose('page between', `<h1>${t('st_fail')}</h1><div class="row">${button('go', t('st_retry'))}</div>`, ['go']) }
  }
  screen('page', `<h1>${t('st_done')}</h1><p class="lead">${t('st_done_p', { a: sparePhrase(mean(a)), b: sparePhrase(mean(b)) })}</p>${who.group === 'quiz' ? `<p class="lead">${t('st_offer')}</p>` : ''}
    <div class="row">${button('next', t('st_next'))}${who.group === 'quiz' ? button('train', t('menu_practise'), true) : ''}</div><h2></h2>${roadList(b)}`, { next: () => go('study'), train: () => go('practise', { list: SETS.train.map(x => x[0]) }) })
  pictures(b, live)
}
async function quiz(live) {
  const hi = lang() === 'hi' ? 1 : 0, order = shuffle(SIGNS.keys())
  for (const [n, i] of order.entries()) {
    const opts = shuffle([i, ...shuffle([...SIGNS.keys()].filter(x => x !== i)).slice(0, 2)])
    await new Promise(done => screen('page', `<div class="quiz"><p>${t('qz_n', { n: n + 1, of: order.length })}</p>${sign(i)}<div class="opts">${opts.map(o => `<button data-act="pick" data-o="${o}">${SIGNS[o][hi]}</button>`).join('')}</div><p class="say" role="status"></p><div class="row" style="justify-content:center;visibility:hidden">${button('next', t('cont'))}</div></div>`, {
      pick: b => { const ok = +b.dataset.o === i; app.querySelectorAll('.opts button').forEach(x => { x.disabled = true; if (+x.dataset.o === i) x.classList.add('right') }); if (!ok) b.classList.add('wrong'); app.querySelector('.say').textContent = ok ? t('qz_right') : t('qz_wrong', { x: SIGNS[i][hi] }); const r = app.querySelector('.row'); r.style.visibility = 'visible'; r.firstChild.focus({ preventScroll: true }) }, next: done,
    })); if (!live()) return null
  }
  return true
}

// ---------- Home, menu and routes ----------
const CALM = [['calm_elder', 'gold', 'market'], ['calm_car', 'day', 'village'], ['calm_auto', 'gold', 'hill'], ['calm_auto', 'dusk', 'market'], ['calm_cow', 'gold', 'highway']]
function calmRoads() { let i = -1; return () => { const [type, time, env] = CALM[++i % CALM.length]; return make(type, { seed: 4 + i, time, env, kmh: 32 }) } }
/** Keep the road clear of the panel. */
function place() { (world.still = () => { if (narrow.matches && !sideways.matches) world.shift(0, -0.25); else world.shift(sideways.matches ? -0.25 : 0.2, 0) })() }
function home() {
  screen('stage', `<section class="sign hero"><h1>${t('h1')}</h1><p>${t('lead')}</p><div class="row"><a class="btn" href="#test">${t('home_ride')}</a><a class="btn line" href="#walk">${t('home_walk')}</a></div><p class="small">${t('home_note')}</p></section>`)
  place(); ride.cruise(calmRoads())
}
const page = name => async live => { screen('page', ''); const m = await import(`./${name}.js`); if (live()) m.default({ app, screen, api, live, world, num, esc }) }
const foot = async (live, o) => { const m = await import('./walk.js'); if (live()) return m.default(live, { app, screen, button, world, ride, fade, go, place, above, narrow, sideways, mark: ok => (ok ? TICK : CROSS) }, o) }
const ROUTES = { home, test: (live, o) => takeTest(live, o?.types), practise, walk: foot, make: maker, study, results: page('results'), about: page('about') }
let extra = null
function go(name, more = null) { extra = more; if (location.hash === '#' + name) route(); else location.hash = name }
function route() {
  const name = location.hash.slice(1), key = ROUTES[name] ? name : 'home', mine = ++turn, more = extra ?? undefined; extra = null
  ride.stop(); window.speechSynthesis?.cancel(); fade(false); menu(key); Promise.resolve(ROUTES[key](() => mine === turn, more)).catch(fail)
}
function menu(at) {
  $('#nav').innerHTML = ['test', 'practise', 'walk', 'make', 'study', 'results', 'about'].map(k => `<a href="#${k}"${k === at ? ' aria-current="page"' : ''}>${t('menu_' + k)}</a>`).join('')
  document.body.classList.remove('open'); $('#menu').textContent = t('menu'); $('#menu').setAttribute('aria-expanded', false)
  $('#lang').textContent = LANGS[lang() === 'en' ? 'hi' : 'en']; $('#quit').textContent = t('quit'); $('#mute').innerHTML = HORN(sound.on); $('#mute').setAttribute('aria-label', t('sound'))
}
const fail = e => { console.error(e); if (world) screen('page', `<p class="warn">${t('error', { why: esc(e.message) })}</p>`); else { document.body.className = 'page'; app.innerHTML = `<p class="warn">${t('error', { why: esc(e.message) })}</p>` } }

setLang(lang())
Promise.all([document.fonts.load('800 40px Overpass'), document.fonts.load('800 40px Mukta', 'अ')]).catch(() => {}).then(() => {
  world = new World($('#road')); ride = new Ride(world, {
    start: () => fade(false), early: (x, y) => { press(x, y); say(t('tr_wait'), 1600) },
    tap: (x, y, left) => { press(x, y); tapsLeft(left); if (!toldOnce) { toldOnce = true; say(t('noted', { n: left }), 2600) } },
    brake: (x, y) => { press(x, y, 0); brake.querySelector('span').textContent = t('braking') },
  })
  const draw = world.draw.bind(world); let was = 0, wt = 0; world.draw = (a, b) => { draw(a, b); if (sound.on && !document.body.classList.contains('page')) { const s = world.rig.position.z, now = performance.now(); if (now > wt) sound.speed(Math.min(20, (Math.abs(s - was) / (now - wt)) * 1000)); was = s; wt = now } }
  addEventListener('hashchange', route); addEventListener('resize', () => { if (document.body.classList.contains('stage')) { world.resize(); world.still?.() } })
  $('#lang').onclick = () => { setLang(lang() === 'en' ? 'hi' : 'en'); route() }
  $('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', document.body.classList.toggle('open'))
  // On a laptop Enter presses the main button of a panel and Esc stops
  addEventListener('keydown', e => {
    if (e.repeat || e.target.closest?.('button,a,input,textarea,select')) return
    if (e.key === 'Enter') { const b = [...app.querySelectorAll('.row > .btn')].find(b => b.offsetParent && getComputedStyle(b.parentNode).visibility !== 'hidden'); if (b) { e.preventDefault(); b.click() } }
    else if (e.key === 'Escape' && !hud.hidden) go('home')
  })
  $('#quit').onclick = () => go('home'); $('#mute').onclick = b => { const on = sound.toggle(); $('#mute').innerHTML = HORN(on); $('#mute').setAttribute('aria-pressed', on) }
  route()
}).catch(fail)
