// Run: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { ONE, actorAt, check, ego, ending, facts, lastChance, ridden, score, simulate } from '../web/physics.js'
import { DECOYS, SETS, TYPES, make, readCrash } from '../web/scenes.js'

const N = +(process.env.SCENES ?? 60) // different scenes per crash type

test('braking distance matches v squared over 2a', () => {
  const sc = { v: 40 / 3.6, wet: false }
  assert.ok(Math.abs(ego(sc, 99, 3).s - (sc.v * 3 + sc.v ** 2 / 10)) < 1e-9)
  assert.equal(ego(sc, 99, 3).v, 0)
  assert.ok(Math.abs(ego(sc, 1).s - 11.11) < 0.01) // one second at 40 km/h is 11 metres
})

test('one second decides: braking after 1 s stops 54 cm short, after 2 s it is a crash at 37 km/h', () => {
  const [a, b] = ONE.wait.map(ending)
  assert.equal(Math.round(a.spare * 100), 54); assert.equal(a.kmh, undefined); assert.equal(Math.round(b.kmh), 37); assert.equal(b.spare, undefined)
  assert.ok(Math.abs(ridden(1, 99) - (a.before + a.after)) < 1e-9); assert.ok(ridden(2, 99) > ONE.ahead)
  const sc = { v: ONE.v, wet: false }; for (const t of [0.5, 1.7, 2.9, 5]) assert.ok(Math.abs(ridden(1, t) - ego(sc, t, 1).s) < 1e-9, `the same as a ride in the app at ${t} s`)
})
test('keyframes are followed and held at the end', () => {
  const a = { k: 'man', path: [[1, 0, 0], [3, 4, 0]] }
  assert.equal(actorAt(a, 0).x, 0); assert.equal(actorAt(a, 2).x, 2); assert.equal(actorAt(a, 9).x, 4)
  assert.ok(Math.abs(actorAt(a, 2).yaw - Math.PI / 2) < 1e-9)
})

const fair = (sc, label) => assert.deepEqual(check(sc), [], label)

for (const type of Object.keys(TYPES)) {
  test(`${type}: ${N} different scenes are all fair`, () => {
    for (let seed = 0; seed < N; seed++) fair(make(type, { seed }), `${type} #${seed}`)
  })
}

test('scenes stay fair in rain, fog, night and at other speeds', () => {
  for (const type of Object.keys(TYPES)) for (const kmh of [30, 40, 50, 60]) for (const weather of ['clear', 'rain', 'fog'])
    fair(make(type, { seed: 3, kmh, weather, time: 'night' }), `${type} ${kmh} km/h ${weather}`)
})

test('calm scenes contain no crash', () => {
  for (const type of DECOYS) for (let seed = 0; seed < N; seed++) fair(make(type, { seed }), `${type} #${seed}`)
})

test('test sets A and B hold the same crash types', () => {
  const kinds = s => s.map(x => x[0]).filter(x => !x.startsWith('calm')).sort()
  assert.deepEqual(kinds(SETS.A), kinds(SETS.B))
})

test('the check catches unfair scenes', () => {
  const sc = make('ball', { seed: 11 })
  assert.ok(check({ ...sc, actors: [] }).length) // nobody to hit
  assert.ok(check({ ...sc, clue: { ...sc.clue, t: facts(sc).onset } }).length) // no early clue
  assert.ok(check(make('ball', { seed: 11, window: 0.3 })).length) // no time to react
})

test('scoring', () => {
  const sc = make('ball', { seed: 11 }), f = facts(sc)
  const good = score(sc, f, [f.onset + 0.4]), late = score(sc, f, [f.last + 0.3]), none = score(sc, f, [])
  assert.ok(good.avoided && good.spare > 0 && good.gap > 0)
  assert.ok(!late.avoided && late.spare < 0 && late.kmh > 0 && late.kmh < none.kmh)
  assert.ok(!none.avoided && Math.abs(none.kmh - sc.kmh) < 0.5)
  assert.equal(score(sc, f, [0.5]).tap, null) // a tap before any clue does not count
  assert.equal(score(sc, f, [1, 1.5, 2, f.onset]).tap, null) // three taps a road: these were used up too early
  assert.equal(score(sc, f, []).spare, f.last - f.crash) // a miss counts as braking at the moment of the crash
  assert.equal(lastChance(sc), f.last)
})

test('plain crash reports are understood, in English and Hindi', () => {
  const same = (text, want) => { const q = readCrash(text); for (const k in want) assert.equal(q[k], want[k], text + ' -> ' + k) }
  same('At about 9 pm on NH-16 a motorcycle rammed into a parked truck without lights', { type: 'darktruck', time: 'night', env: 'highway' })
  same('A boy ran out from behind an auto near a school in the morning', { type: 'ball', env: 'school', time: 'day' })
  same('Car coming from the wrong side hit the scooter in heavy rain at 50 kmph', { type: 'wrongside', weather: 'rain', kmh: 50 })
  same('Woman crossing in front of a bus was hit by a bike in the market', { type: 'busfront', env: 'market' })
  same('Motorcyclist hit a cow on a village road at dusk', { type: 'cow', env: 'village', time: 'dusk' })
  same('रात में हाईवे पर खड़े ट्रक से बाइक टकरा गई', { type: 'darktruck', time: 'night', env: 'highway' })
  same('बारिश में बाज़ार के पास पैदल सड़क पार कर रहे व्यक्ति को बाइक ने टक्कर मारी', { type: 'elder', weather: 'rain', env: 'market' })
  same('गाँव के पास अचानक गाय सामने आ गई', { type: 'cow', env: 'village' })
  assert.equal(readCrash('xyz').matched, false)
  assert.equal(readCrash('').matched, false)
})

test('every road built from a crash report is fair too', () => {
  for (const type of Object.keys(TYPES)) for (const time of ['day', 'dusk', 'night']) for (const env of ['market', 'school', 'village', 'highway', 'hill']) fair(make(type, { seed: 7, time, env }), type + ' ' + time + ' ' + env)
})
