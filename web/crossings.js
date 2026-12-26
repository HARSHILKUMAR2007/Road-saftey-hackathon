// Crossing on foot: six situations where a gap looks safe and is not. Pure maths, no drawing.
// The walker stands on the left kerb at s = S and looks across. The near lane comes from the right, the far lane from the left.
import { KIND, actorAt, crosses, decel, extent } from './physics.js'
import { hash, rng } from './scenes.js'

export const PACE = 1.2, SLOW = 0.9 // walking speed in m/s: an adult, an older person
export const FROM = -4.9, TO = 4.9 // from one kerb to the other
export const REACT = 1 // seconds an alert rider needs before the brakes bite
export const ENOUGH = 1 // seconds to spare that count as safe. Less is a close call, as in Schwebel and others, 2014
const BODY = 0.24, DEEP = 0.2, S = 190, TALL = ['bus', 'truck', 'auto'] // TALL: an adult can't see over these

export const WALKS = {
  bus: { env: ['market', 'school'] }, fast: { env: ['highway', 'village'] }, waved: { env: ['market', 'school'] },
  wrongway: { env: ['market', 'highway'] }, night: { env: ['village', 'highway'], time: 'night' }, farlane: { env: ['market', 'highway'] },
}
/** The walker's side of a crash the rider can practise. */
export const TWIN = { busfront: 'bus', ball: 'bus', elder: 'fast' }

/** Build a crossing. Options: seed, kmh (of the main danger), time, weather, env. */
export function makeWalk(type, opt = {}) {
  const spec = WALKS[type]; if (!spec) throw new Error('Unknown crossing: ' + type)
  const seed = opt.seed ?? 1, r = rng(hash('walk ' + type) ^ Math.imul(seed + 1, 2654435761)), pick = L => L[Math.floor(r() * L.length)], R = (a, b) => a + r() * (b - a)
  const env = opt.env ?? pick(spec.env), time = spec.time ?? opt.time ?? pick(['day', 'gold', 'gold', 'day']), weather = opt.weather ?? (r() < 0.12 ? 'rain' : 'clear')
  // sight: how far ahead a rider can make out a person, in metres. At night in dark clothes, or in fog.
  const sc = { type, walk: true, seed, env, time, weather, wet: weather === 'rain', S, v: 10, T: S / 10, x: 0, actors: [], sight: time === 'night' ? 25 : weather === 'fog' ? 40 : undefined }
  let n = 0
  const add = (k, path, more = {}) => sc.actors.push({ id: 'v' + n++, k, path, tint: Math.floor(r() * 6), ...more })
  // A vehicle that passes the walker at time ta. near = from the right, far = from the left.
  const near = (ta, k, kmh, x = -1.9, more) => { const v = kmh / 3.6; add(k, [[0, x, S - v * ta, 0], [80, x, S + v * (80 - ta), 0]], more) }
  const far = (ta, k, kmh, x = 1.9, more) => { const v = kmh / 3.6; add(k, [[0, x, S + v * ta, Math.PI], [80, x, S - v * (80 - ta), Math.PI]], more) }
  const him = { id: 'him', lamp: true }, slow = () => R(22, 25), quick = () => R(33, 37)
  /** Speeding up from standstill at time t0 and place s0, drifting to x1. */
  const leave = (t0, s0, x0, x1, a, top) => { const L = []; for (let d = 0.4; d < top / a; d += 0.4) L.push([t0 + d, x0 + (x1 - x0) * Math.min(1, d / 4), s0 + (a * d * d) / 2, 0]); const q = top / a; L.push([t0 + q, x1, s0 + (a * q * q) / 2, 0], [80, x1, s0 + (a * q * q) / 2 + top * (80 - t0 - q), 0]); return L }

  if (type === 'bus') { // a bus stands to the right and hides the bikes coming past it
    const t1 = R(5.2, 6), t2 = t1 + R(2, 2.3), go = t2 - 0.1, s0 = S - 6.1
    add('bus', [[0, -3.3, s0, 0], [go, -3.3, s0, 0], ...leave(go, s0, -3.3, -2.6, 1.2, 8.5)], { brake: [[0, go]], blink: [[go - 2, go + 3, 'right']] })
    near(t1, 'bike', opt.kmh ?? R(37, 42), -1.2, him); near(t2, 'bike', R(36, 40), -1.1)
    far(1.6, 'auto', slow()); far(go + R(17, 18), 'car', quick()); near(go + R(19, 20), 'auto', slow())
  } else if (type === 'fast') { // two slow autos, then a bike nearly three times as fast
    const a = R(5.6, 6.4), T = a + R(3.3, 3.7)
    near(2.2, 'auto', slow(), -2.7); near(a, 'auto', R(21, 23), -2.7); far(2.7, 'bike', quick()); near(T, 'bike', Math.max(50, opt.kmh ?? R(58, 63)), -1.3, him)
    far(T + R(13, 14), 'auto', slow()); near(T + R(15, 16), 'car', quick())
  } else if (type === 'waved') { // a car stops for the walker, the bike behind it goes round
    const ts = R(5.2, 6), T = ts + R(3.6, 4), k1 = opt.kmh ?? R(38, 43), v = 7.8, D = 3.4, s0 = S - 4.3, L = [[0, -3.4, s0 - (v * D) / 2 - v * (ts - D), 0]]
    for (let t = ts - D; t < ts; t += 0.34) L.push([t, -3.4, s0 - (v * (ts - t) ** 2) / (2 * D), 0])
    add('car', [...L, [ts, -3.4, s0, 0], [T + 9.5, -3.4, s0, 0], ...leave(T + 9.5, s0, -3.4, -2.2, 1.6, 9)], { brake: [[ts - D, T + 9.5]], driver: true })
    near(1.7, 'auto', slow(), -2.7); near(ts - 0.9, 'bike', quick(), -1.4); near(T, 'bike', k1, -1.3, him); near(T + R(1.5, 1.8), 'bike', k1 - 2, -1.2); far(2.8, 'bike', quick()); far(T + R(16, 17), 'auto', slow())
  } else if (type === 'wrongway') { // the near lane is clear on the right, but a bike comes from the left
    const a = R(4.2, 4.8), T = a + R(1.5, 1.8), v = (opt.kmh ? Math.min(35, opt.kmh) : R(26, 30)) / 3.6
    near(1.8, 'bike', R(38, 40), -2); near(a, 'car', quick(), -1.8); far(2.6, 'bike', quick())
    add('bike', [[0, -3.7, S + v * T, Math.PI], [80, -3.7, S - v * (80 - T), Math.PI]], him); far(T + R(13, 14), 'auto', slow()); near(T + R(15, 16), 'bike', quick())
  } else if (type === 'night') { // the headlight is seen from far away, the walker is not
    const a = R(2.8, 3.4), T = a + R(4.6, 5)
    far(2, 'bike', quick()); near(a, pick(['truck', 'car']), R(28, 31), -2.9); near(T, 'bike', opt.kmh ?? R(46, 50), -1, him); far(T + R(13, 14), 'car', quick()); near(T + R(15, 16), 'auto', slow())
  } else { // farlane: the near half is clear, but by the time the walker reaches the other half a bike is there
    const a = R(4, 4.6), T = a + R(5.5, 6)
    near(1.7, 'bike', R(38, 40), -2.4); near(a, 'bike', quick(), -1.5); far(2.2, 'auto', slow(), 2.9); far(T, 'bike', opt.kmh ?? R(46, 50), 1.3, him); far(T + R(13, 14), 'auto', slow()); near(T + R(14, 15), 'car', quick())
  }
  return sc
}

/** Where a vehicle is at time t, given who braked for the walker: brakes = { id: { t, a } }. */
export function place(a, t, brakes) {
  const b = brakes?.[a.id]; if (!b || t <= b.t) return actorAt(a, t)
  const p = actorAt(a, b.t), v = p.speed, d = Math.min(t - b.t, v / b.a), k = v ? (v * d - (b.a * d * d) / 2) / v : 0, left = v ? 1 - (b.a * d) / v : 0
  return { ...p, x: p.x + p.vx * k, s: p.s + p.vs * k, vx: p.vx * left, vs: p.vs * left, speed: v * left }
}
export const walkerX = (t, t0, pace = PACE) => Math.min(TO, FROM + pace * Math.max(0, t - t0))
const front = (sc, a, p) => Math.abs(p.s - sc.S) - extent(a, p)[1] - DEEP // metres left before a vehicle reaches the walker's line

/** When each vehicle covers the walker's line, and how wide. Worked out once per crossing. */
function passes(sc) {
  return (sc.passes ??= sc.actors.map(a => {
    const q = { a, t0: Infinity, t1: -Infinity, x0: Infinity, x1: -Infinity }
    for (let t = 0; t < 80; t += 0.02) { const p = actorAt(a, t); if (front(sc, a, p) < 0) { const w = extent(a, p)[0] + BODY; q.t0 = Math.min(q.t0, t); q.t1 = t; q.x0 = Math.min(q.x0, p.x - w); q.x1 = Math.max(q.x1, p.x + w) } else if (q.t1 > 0) break }
    return q
  }))
}

/** Can the driver of a see a walker at x? Checks vehicles in between, and darkness or fog. */
function seenBy(sc, a, t, x) {
  const p = actorAt(a, t); if (sc.sight && Math.abs(p.s - sc.S) > sc.sight) return false
  let clear = 0; for (const d of [-0.2, 0, 0.2]) if (!sc.actors.some(o => o !== a && KIND[o.k][2] > 1.3 && crosses(p.x, p.s, x + d, sc.S, o, actorAt(o, t)))) clear++
  return clear >= 2
}

/** The driver sees the walker, needs a moment to react, and brakes. Gives null if the walker was never in view. */
function react(sc, a, t0, pace, hit) {
  let see = null; for (let t = t0 + 0.25; t < hit; t += 0.02) if (seenBy(sc, a, t, walkerX(t, t0, pace))) { see = t; break }
  if (see === null) return null
  const v = t => actorAt(a, t).speed, left = t => front(sc, a, actorAt(a, t)), full = decel(sc), easy = full * 0.8
  let t = see + REACT; const early = left(t) > v(t) ** 2 / (2 * easy) + 2
  if (early) while (left(t) > v(t) ** 2 / (2 * easy) + 2 && t < hit) t += 0.02 // seen in good time: brakes only when it is needed
  return { t, a: early ? easy : full, seen: Math.max(0, left(see)), see, need: v(see) * REACT + v(see) ** 2 / (2 * full) }
}

/** Does this vehicle still hit the walker if it brakes at b.t? */
function braked(sc, a, t0, pace, b) {
  const B = { [a.id]: b }
  for (let t = t0; t < b.t + 12; t += 0.02) {
    const p = place(a, t, B), x = walkerX(t, t0, pace); if (front(sc, a, p) < 0 && Math.abs(x - p.x) < extent(a, p)[0] + BODY) return { hit: true, t, kmh: p.speed * 3.6 }
    if (t > b.t && p.speed < 0.01) return { hit: false, t, gap: front(sc, a, p) } // below zero: it passed behind the walker, who had just got out of the way
  }
  return { hit: false, t: b.t + 12, gap: 0 }
}

/** Is the walker's view of the near lane blocked by something standing still or crawling? Then nobody can see the walker either. */
export function blind(sc, t) {
  let hidden = 0; for (const d of [12, 20, 30]) if (sc.actors.some(o => TALL.includes(o.k) && actorAt(o, t).speed < 4 && crosses(FROM, sc.S, -1.2, sc.S - d, o, actorAt(o, t)))) hidden++
  return hidden >= 2
}

/**
 * What happens if the walker steps off at time t0 and keeps walking.
 * kind: hit | braked (safe only because the rider braked) | lucky (nobody came, but the view was blocked) | close (under a second) | safe
 */
export function cross(sc, t0, pace = PACE) {
  const brakes = {}, out = { t0, pace, kind: 'safe', spare: Infinity, brakes, end: t0 + (TO - FROM) / pace }, hits = []
  for (const q of passes(sc)) {
    const t1 = t0 + (q.x0 - FROM) / pace, t2 = t0 + (q.x1 - FROM) / pace // the walker is in its way from t1 to t2. A driver who is still standing then sees the walker and waits
    if (q.t0 > t2) { if (q.t0 - t2 < out.spare && actorAt(q.a, t2).speed >= 1) Object.assign(out, { spare: q.t0 - t2, id: q.a.id, came: q.t0 }) } else if (q.t1 >= t1) hits.push({ a: q.a, t: Math.max(q.t0, t1) })
  }
  let saved = null
  for (const h of hits.sort((p, q) => p.t - q.t)) {
    const b = react(sc, h.a, t0, pace, h.t), m = b ? braked(sc, h.a, t0, pace, b) : { hit: true, t: h.t, kmh: actorAt(h.a, h.t).speed * 3.6 }
    if (b) brakes[h.a.id] = b
    if (b && actorAt(h.a, b.t).speed < 1) continue // still standing: the driver sees the walker and waits
    const info = { id: h.a.id, came: h.t, seen: b?.seen ?? 0, see: b?.see ?? null, need: b?.need ?? 0, spare: 0 }
    if (m.hit) return { ...out, ...info, kind: 'hit', kmh: m.kmh, end: m.t }
    const later = braked(sc, h.a, t0, pace, { t: b.t + 1, a: decel(sc) }) // the same rider, one second slower
    saved ??= { ...info, kind: 'braked', gap: Math.max(0, m.gap), missed: m.gap <= 0, later: later.hit ? later.kmh : 0, end: m.t }
  }
  if (saved) return { ...out, ...saved }
  if (blind(sc, t0)) out.kind = 'lucky'; else if (out.spare < ENOUGH) out.kind = 'close'
  return out
}

/** Which sentence is true about what the driver could see, and its numbers: { say, k: kind of vehicle, a: metres away, b: metres needed, v: km/h }. */
export function told(sc, o) {
  const a = sc.actors.find(q => q.id === o.id), k = a?.k ?? 'bike', hit = o.kind === 'hit'; if (!hit && o.kind !== 'braked') return { say: 'ok', k }
  const kmh = t => place(a, t).speed * 3.6, open = o.see === null || o.see < o.t0 + 0.3 // open: nothing hid the walker when they stepped out
  if (open && kmh(o.t0) < 10 && kmh(o.t0 + 0.6) > kmh(o.t0)) return { say: 'moving', k }
  if (o.see === null || o.seen < 0.5) return { say: 'beside', k }
  const tight = hit && Math.round(o.need) <= Math.round(o.seen) // rounding must never say that it could have stopped
  return { say: open ? 'stepped' : 'saw', k, a: tight ? Math.floor(o.seen) : Math.round(o.seen), b: tight ? Math.ceil(o.need) : Math.round(o.need), v: Math.round(kmh(o.see)) }
}

/** The whole crossing as stretches of time: step off here and this happens. */
export function windows(sc, step = 0.1, until = 40) {
  const L = []; for (let i = 0; i * step <= until; i++) { const t = i * step, { kind } = cross(sc, t), last = L.at(-1); if (last?.kind === kind) last.to = t + step; else L.push({ kind, from: t, to: t + step }) } return L
}

/** Reasons a crossing would be unfair. An empty list means it can be used. */
export function checkWalk(sc) {
  const bad = [], him = sc.actors.find(a => a.id === 'him'), came = passes(sc).find(q => q.a === him).t0, harm = []
  for (let t = Math.max(0.5, came - 7); t < came; t += 0.1) { const o = cross(sc, t); if (o.id === 'him' && (o.kind === 'hit' || o.kind === 'braked')) harm.push(t) }
  if (harm.length < 8) bad.push('stepping out at the wrong moment must end badly')
  const good = windows(sc).find(w => w.kind === 'safe' && w.to - w.from >= 3 && w.to > came + 2); if (!good || good.from > 16) bad.push('a safe gap of 3 seconds must come soon')
  if (harm.length) {
    const t = harm[harm.length >> 1]; let see = 0 // seconds the bike could be seen from the kerb, of the last three
    for (let u = t - 3; u < t; u += 0.1) { const p = actorAt(him, u); if (!sc.actors.some(o => o !== him && TALL.includes(o.k) && crosses(FROM, sc.S, p.x, p.s, o, actorAt(o, u)))) see += 0.1 }
    if (sc.type === 'bus' ? see > 0.3 || !blind(sc, t) : see < 1.5) bad.push(sc.type === 'bus' ? 'the bus must hide the bike' : 'the danger must be in view from the kerb')
  }
  if (passes(sc).some(q => q.x0 < FROM + 0.1)) bad.push('waiting at the kerb must be safe')
  for (let t = 0; t < 30; t += 0.25) {
    const L = sc.actors.map(a => { const p = actorAt(a, t); return [p, extent(a, p)] })
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) if (Math.abs(L[i][0].x - L[j][0].x) < L[i][1][0] + L[j][1][0] && Math.abs(L[i][0].s - L[j][0].s) < L[i][1][1] + L[j][1][1] && Math.abs(L[i][0].s - sc.S) < 120) { bad.push(`${sc.actors[i].k} and ${sc.actors[j].k} drive through each other at ${t} s`); return bad }
  }
  return bad
}
