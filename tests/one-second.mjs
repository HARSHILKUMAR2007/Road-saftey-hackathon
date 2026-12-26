// What does braking one second earlier change?   node tests/one-second.mjs
// 1,200 new roads, 100 of each danger. A pretend rider brakes at a fixed time after the danger appears.
// This is a calculation on our own roads. It says nothing about how real people ride.
import { TYPES, make } from '../web/scenes.js'
import { facts, simulate } from '../web/physics.js'
const roads = Object.keys(TYPES).flatMap(type => Array.from({ length: 100 }, (_, i) => { const sc = make(type, { seed: 20000 + i }); return { sc, seen: facts(sc).onset } })), out = []
for (let late = -0.5; late <= 3; late += 0.25) {
  const crashes = roads.map(({ sc, seen }) => simulate(sc, Math.max(0, seen + late))).filter(r => r.hit)
  out.push({ 'brakes this long after the danger appears (s)': late, 'roads that end in a crash (%)': +((crashes.length / roads.length) * 100).toFixed(1), 'average crash speed (km/h)': crashes.length ? +(crashes.reduce((a, r) => a + r.kmh, 0) / crashes.length).toFixed(1) : 0 })
}
console.log(roads.length + ' roads'); console.table(out)
