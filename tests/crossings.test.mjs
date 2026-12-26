// Crossing on foot: are the crossings fair, and is the result right?   Run: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { FROM, PACE, SLOW, TO, TWIN, WALKS, blind, checkWalk, cross, makeWalk, place, told, walkerX } from '../web/crossings.js'
import { actorAt, decel, extent } from '../web/physics.js'
import { TYPES } from '../web/scenes.js'

const N = +(process.env.SCENES ?? 60), fair = (sc, label) => assert.deepEqual(checkWalk(sc), [], label), him = sc => sc.actors.find(a => a.id === 'him')
/** Times to step off that end in one of these ways, near the main danger. */
const when = (sc, ...kinds) => { const L = []; for (let t = 0.5; t < 20; t += 0.1) { const o = cross(sc, t); if (o.id === 'him' && kinds.includes(o.kind)) L.push(t) } return L }

for (const type of Object.keys(WALKS)) test(`${type}: ${N} different crossings are all fair`, () => { for (let seed = 0; seed < N; seed++) fair(makeWalk(type, { seed }), `${type} #${seed}`) })

test('crossings stay fair in rain, fog, at night and in every kind of place', () => {
  for (const type of Object.keys(WALKS)) for (const weather of ['clear', 'rain', 'fog']) for (const time of ['day', 'night']) for (const env of ['market', 'school', 'village', 'highway', 'hill']) fair(makeWalk(type, { seed: 5, weather, time, env }), [type, weather, time, env].join(' '))
})

test('walking takes 8 seconds and time to spare is measured from when you are out of the way', () => {
  assert.ok(Math.abs((TO - FROM) / PACE - 8.17) < 0.01); assert.equal(walkerX(0, 1), FROM); assert.equal(walkerX(99, 1), TO)
  const sc = { type: 'x', S: 100, wet: false, actors: [{ id: 'him', k: 'bike', path: [[0, -1.5, 0, 0], [80, -1.5, 800, 0]] }] } // 36 km/h, its front arrives at 9.88 s
  const out = (-1.5 + 0.38 + 0.24 - FROM) / PACE, o = cross(sc, 5); assert.ok(Math.abs(o.spare - (9.88 - 5 - out)) < 0.03); assert.equal(o.kind, 'safe')
  assert.equal(cross(sc, 6).kind, 'close') // under one second
})

test('the hit in the result is the hit in the picture', () => {
  for (const type of Object.keys(WALKS)) for (let seed = 0; seed < 12; seed++) {
    const sc = makeWalk(type, { seed })
    for (const t0 of when(sc, 'hit').filter((_, i) => i % 3 === 0)) {
      const o = cross(sc, t0), a = him(sc), touch = t => { const p = place(a, t, o.brakes), [hx, hs] = extent(a, p); return Math.abs(p.s - sc.S) < hs + 0.21 && Math.abs(p.x - walkerX(t, t0)) < hx + 0.25 }
      assert.ok(touch(o.end), `${type} #${seed}: they meet`); assert.ok(!touch(o.end - 0.1), `${type} #${seed}: not before`); assert.ok(o.kmh > 0 && o.kmh <= actorAt(a, 1).speed * 3.6 + 0.01)
    }
  }
})

test('a rider who brakes in time never reaches the walker, and one second later is never better', () => {
  for (const type of Object.keys(WALKS)) for (let seed = 0; seed < 12; seed++) {
    const sc = makeWalk(type, { seed }), a = him(sc)
    for (const t0 of when(sc, 'braked')) {
      const o = cross(sc, t0), b = o.brakes.him, v = actorAt(a, b.t).speed; assert.ok(o.gap >= 0 && b.a <= decel(sc) + 1e-9); assert.ok(b.t >= o.see + 1 - 1e-9, 'one second to react')
      const end = b.t + v / b.a + 3, p = place(a, end, o.brakes); assert.ok(p.speed < 1e-9); assert.ok(o.later === 0 || o.later > 1)
      if (!o.missed) assert.ok(Math.abs(p.s - sc.S) > extent(a, p)[1], 'stops before the walker')
      for (let t = t0; t < end; t += 0.02) { const q = place(a, t, o.brakes), [hx, hs] = extent(a, q); assert.ok(Math.abs(q.s - sc.S) > hs || Math.abs(q.x - walkerX(t, t0)) > hx, `${type} #${seed}: they never touch`) }
    }
  }
})

test('the bus hides both, at night the rider sees the walker late, and the sentence on the screen is true', () => {
  for (const type of Object.keys(WALKS)) for (let seed = 0; seed < 12; seed++) { // step off at any moment, not only at the bad ones
    const sc = makeWalk(type, { seed }); for (let t = 0.3; t < 20; t += 0.11) {
      const o = cross(sc, t), q = told(sc, o); if (o.kind !== 'hit' && o.kind !== 'braked') { assert.equal(q.say, 'ok'); continue }
      if (q.say === 'saw' || q.say === 'stepped') assert.ok(o.kind === 'braked' || q.b > q.a, `${type} #${seed} at ${t}: never says that a vehicle which hit could have stopped`)
      else assert.ok(o.came - t < (q.say === 'beside' ? 1 : 6), `${type} #${seed} at ${t}: ${q.say}`); if (q.say === 'saw') assert.ok(o.see >= t + 0.3)
    }
  }
  for (let seed = 0; seed < 12; seed++) { const bus = makeWalk('bus', { seed, time: 'day', weather: 'clear' }), L = when(bus, 'hit'); for (const t of L) { const o = cross(bus, t); assert.ok(blind(bus, t)); assert.ok(o.seen < o.need, 'seen too late to stop') } const mid = cross(bus, L[L.length >> 1]); assert.ok(mid.seen < mid.need / 2, 'in the middle of the bad moments, not even half of it') }
  const night = makeWalk('night', { seed: 3 }); for (const t0 of when(night, 'hit')) assert.ok(cross(night, t0).seen <= 25)
  const day = makeWalk('fast', { seed: 3, time: 'day', weather: 'clear' }); assert.ok(when(day, 'hit', 'braked').some(t0 => cross(day, t0).seen > 40))
})

test('slower walkers need a bigger gap', () => {
  let worse = 0, better = 0
  for (let seed = 0; seed < N; seed++) { const sc = makeWalk('fast', { seed }); for (const t of when(sc, 'close')) { const k = cross(sc, t, SLOW).kind; if (k === 'hit' || k === 'braked') worse++; else better++ } }
  assert.ok(worse > better * 5)
})

test('the check catches unfair crossings', () => {
  const sc = makeWalk('fast', { seed: 11 }), without = f => { const c = makeWalk('fast', { seed: 11 }); f(c); return checkWalk(c) }
  assert.ok(without(c => (him(c).path = [[0, -1.3, 900, 0], [80, -1.3, 2000, 0]])).length) // nothing comes
  assert.ok(without(c => c.actors.push({ id: 'x', k: 'bus', path: [[0, -3, sc.S - 40, 0], [80, -3, sc.S + 40, 0]] })).length) // no safe gap
})

test('every danger with a person on foot has a walker’s side', () => {
  for (const [type, { group }] of Object.entries(TYPES)) assert.equal(group === 'person', type in TWIN, type)
  for (const w of Object.values(TWIN)) assert.ok(w in WALKS)
})
