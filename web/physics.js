// Pure maths, no drawing. Metres and seconds.
// s = distance along the road, x = position across it (left is negative; India drives on the left).
// yaw: 0 faces the way the rider is going, PI faces the rider, +PI/2 faces right.

export const DECEL = { dry: 5.0, wet: 3.5 } // m/s2, assumed firm braking by an ordinary rider
export const EGO = { half: 0.4, front: 1.0, back: 1.0 }

// [half width, half length, height]
export const KIND = {
  auto: [0.65, 1.35, 1.75], car: [0.83, 1.95, 1.5], bus: [1.23, 5, 3], truck: [1.23, 4, 3.1],
  bike: [0.38, 1, 1.7], man: [0.24, 0.2, 1.7], woman: [0.24, 0.2, 1.6], elder: [0.24, 0.2, 1.6],
  child: [0.2, 0.18, 1.2], cow: [0.35, 1.1, 1.5], cart: [0.5, 0.9, 1.1], ball: [0.15, 0.15, 0.3],
  door: [0.45, 0.25, 1.1], puddle: [0.75, 0.9, 0], barrier: [0.7, 0.15, 1.05],
}

export const decel = sc => (sc.wet ? DECEL.wet : DECEL.dry)

/** Rider's distance and speed at time t if the brake is applied at tr. */
export function ego(sc, t, tr = Infinity) {
  if (t <= tr) return { s: sc.v * t, v: sc.v }
  const a = decel(sc), d = t - tr
  if (d >= sc.v / a) return { s: sc.v * tr + (sc.v * sc.v) / (2 * a), v: 0 }
  return { s: sc.v * tr + sc.v * d - (a * d * d) / 2, v: sc.v - a * d }
}

/** Position of an actor from its keyframes [t, x, s, yaw?]. */
export function actorAt(a, t) {
  const P = a.path, n = P.length
  let i = 0
  while (i < n - 1 && P[i + 1][0] <= t) i++
  const A = P[i], B = P[Math.min(i + 1, n - 1)]
  const len = B[0] - A[0], u = len > 0 ? Math.min(1, Math.max(0, (t - A[0]) / len)) : 0
  const moving = len > 0 && t >= A[0]
  const vx = moving ? (B[1] - A[1]) / len : 0, vs = moving ? (B[2] - A[2]) / len : 0
  let yaw
  if (A[3] !== undefined) yaw = A[3] + ((B[3] ?? A[3]) - A[3]) * u
  else if (Math.hypot(vx, vs) > 0.05) yaw = Math.atan2(vx, vs)
  else {
    yaw = a.yaw ?? 0
    for (let j = i; j > 0; j--) {
      const dx = P[j][1] - P[j - 1][1], ds = P[j][2] - P[j - 1][2]
      if (Math.hypot(dx, ds) > 0.05) { yaw = Math.atan2(dx, ds); break }
    }
  }
  return { x: A[1] + (B[1] - A[1]) * u, s: A[2] + (B[2] - A[2]) * u, yaw, vx, vs, speed: Math.hypot(vx, vs) }
}

/** Half size across and along the road once the actor is turned. */
export function extent(a, p) {
  const [w, l] = KIND[a.k], c = Math.abs(Math.cos(p.yaw)), q = Math.abs(Math.sin(p.yaw))
  return a.k === 'door' ? [w, l] : [w * c + l * q, l * c + w * q]
}

/** What happens if the rider brakes at tr (Infinity = never). */
export function simulate(sc, tr = Infinity) {
  const end = sc.T + 6, dt = 0.02, solids = sc.actors.filter(a => a.solid !== false)
  let gap = Infinity
  for (let t = 0; t <= end; t += dt) {
    const e = ego(sc, t, tr)
    for (const a of solids) {
      if (t < (a.solidFrom ?? 0)) continue
      const p = actorAt(a, t), [hx, hs] = extent(a, p)
      if (Math.abs(p.x - sc.x) >= hx + EGO.half) continue
      const ahead = p.s - hs - (e.s + EGO.front)
      if (ahead > 0) { gap = Math.min(gap, ahead); continue }
      if (e.s - EGO.back < p.s + hs) return { hit: true, t, id: a.id, kmh: Math.max(0, e.v - p.vs) * 3.6, stopped: e.v === 0 }
    }
  }
  return { hit: false, gap }
}

/** Latest moment braking still avoids the crash. null if it cannot be avoided. */
export function lastChance(sc) {
  // Braking earlier is always at least as safe (the tests check this), so halve the search each time.
  let ok = sc.clue.t, bad = sc.T
  if (simulate(sc, ok).hit) return null
  while (bad - ok > 0.005) { const m = (ok + bad) / 2; if (simulate(sc, m).hit) bad = m; else ok = m }
  return ok
}

export const crosses = (ax, as, bx, bs, a, p) => {
  const [hx, hs] = extent(a, p)
  let lo = 0, hi = 1
  for (const [d, q0, q1] of [[bx - ax, p.x - hx - ax, p.x + hx - ax], [bs - as, p.s - hs - as, p.s + hs - as]]) {
    if (Math.abs(d) < 1e-9) { if (q0 > 0 || q1 < 0) return false; continue }
    const u = q0 / d, w = q1 / d
    lo = Math.max(lo, Math.min(u, w)); hi = Math.min(hi, Math.max(u, w))
  }
  return lo < hi
}

/** Can the rider see this actor at time t? Checks vehicles in the way, and headlight reach at night. */
export function visible(sc, id, t) {
  const e = ego(sc, t), a = sc.actors.find(q => q.id === id), p = actorAt(a, t), [hx, hs] = extent(a, p)
  if (sc.sight && p.s - hs - e.s > sc.sight) return false
  let clear = 0
  for (const x of [p.x - hx * 0.9, p.x, p.x + hx * 0.9]) {
    const blocked = sc.actors.some(o => o !== a && KIND[o.k][2] > 1.3 && crosses(sc.x, e.s, x, p.s, o, actorAt(o, t)))
    if (!blocked) clear++
  }
  return clear >= 2
}

/** How big an actor looks to the rider, in degrees (a thumb at arm's length is about 2). */
export function looks(sc, id, t) {
  const a = sc.actors.find(q => q.id === id), p = actorAt(a, t), [hx] = extent(a, p), e = ego(sc, t)
  return (Math.sqrt(2 * hx * KIND[a.k][2]) / Math.hypot(p.s - e.s, p.x - sc.x) * 180) / Math.PI
}

/** Moment the danger itself starts and can be seen. */
export function onset(sc) {
  for (let t = sc.hazard.from; t < sc.T; t += 0.02) if (visible(sc, sc.hazard.id, t)) return t
  return null
}

/** Everything needed to score one scene. */
export function facts(sc) {
  if (sc.decoy) return { decoy: true }
  const crash = simulate(sc)
  return { onset: onset(sc), last: lastChance(sc), crash: crash.t, crashKmh: crash.kmh }
}

/** Reasons a generated scene would be unfair. An empty list means it can be used. */
export function check(sc) {
  const bad = []
  if (sc.decoy) { if (simulate(sc).hit) bad.push('a calm road must not end in a crash'); return bad }
  if (!simulate(sc).hit) return ['doing nothing must end in a crash']
  const last = lastChance(sc), on = onset(sc)
  if (last === null) return ['the crash must be avoidable']
  if (on === null) return ['the danger must be visible']
  const room = last - on
  if (room < 0.85 || room > 2.1) bad.push(`${room.toFixed(2)} s to react is not fair`)
  if (on - sc.clue.t < 0.8) bad.push('the clue must come well before the danger')
  if (!sc.sight && !visible(sc, sc.clue.id, sc.clue.show)) bad.push('the clue must be in plain view')
  if (sc.kmh <= 48 && looks(sc, sc.clue.id, sc.clue.show) < 0.35) bad.push('the clue is too small to spot')
  for (let t = sc.clue.t; t <= last; t += 0.1) if (simulate(sc, t).hit) { bad.push(`braking at ${t.toFixed(2)} s should be safe`); break }
  return bad
}

/** Taps allowed on one road, so tapping all the time does not help. */
/** One second, worked out: at 40 km/h someone steps out 24 metres ahead, and the rider brakes after `wait` seconds. */
export const ONE = { v: 40 / 3.6, ahead: 24, wait: [1, 2] }
export const ridden = (wait, t) => { const u = Math.min(Math.max(0, t - wait), ONE.v / DECEL.dry); return ONE.v * Math.min(t, wait) + ONE.v * u - (DECEL.dry * u * u) / 2 }
/** How that ends: the metres before braking and after, and then the metres to spare or the speed of the crash in km/h. */
export const ending = wait => { const before = ONE.v * wait, left = ONE.ahead - before, need = (ONE.v * ONE.v) / (2 * DECEL.dry); return left >= need ? { before, after: need, spare: left - need } : { before, after: left, kmh: Math.sqrt(ONE.v ** 2 - 2 * DECEL.dry * left) * 3.6 } }

export const TAPS = 3

/** Score a list of tap times. Valid taps start when the first clue shows. */
export function score(sc, f, taps) {
  if (sc.decoy) return { decoy: true, falseAlarm: taps.length > 0 }
  const tap = taps.slice(0, TAPS).find(t => t >= sc.clue.t && t <= f.crash)
  const at = tap ?? f.crash
  const r = simulate(sc, tap ?? Infinity)
  return {
    decoy: false, tap: tap ?? null,
    spare: f.last - at, // seconds left before it was too late; negative = too late
    react: at - f.onset, avoided: !r.hit, kmh: r.hit ? r.kmh : 0, gap: r.hit ? 0 : r.gap,
  }
}
