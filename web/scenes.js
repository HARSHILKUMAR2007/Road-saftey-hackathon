// Twelve crash types, each a recipe that can produce any number of different scenes.
// Times are worked back from T, the moment of impact if the rider does nothing.
import { decel, KIND } from './physics.js'

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function hash(str) {
  let h = 2166136261
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

const PARK = -3.75, KERB = -4.6, ONCOMING = 2

// group: crash type in the MoRTH 2024 table (see MORTH below)
export const TYPES = {
  ball: { group: 'person', env: ['school', 'market'] },
  elder: { group: 'person', env: ['market', 'village'] },
  busfront: { group: 'person', env: ['market', 'highway'] },
  door: { group: 'side', env: ['market'] },
  uturn: { group: 'side', env: ['market', 'highway'] },
  sidecar: { group: 'side', env: ['market', 'village'] },
  wrongside: { group: 'headon', env: ['highway', 'market'] },
  overtake: { group: 'headon', env: ['highway', 'hill'] },
  leadbrake: { group: 'back', env: ['market', 'highway'] },
  swerve: { group: 'back', env: ['village', 'highway'] },
  darktruck: { group: 'parked', env: ['highway'], time: 'night' },
  cow: { group: 'animal', env: ['village', 'highway'] },
}
export const DECOYS = ['calm_elder', 'calm_cow', 'calm_car', 'calm_auto']

// Persons killed in India, 2024: MoRTH, Road Accidents in India 2024, Table 1.5 (all road users)
// and para 4.20 (pedestrians). Groups overlap: a pedestrian may also be counted under a collision type.
export const MORTH = { back: 37404, person: 36526, headon: 28400, side: 21716, parked: 4486 }

/**
 * Build a scene. Options: seed, kmh, time (day|gold|dusk|night), weather (clear|rain|fog), env, window (seconds to react).
 */
export function make(type, opt = {}) {
  const seed = opt.seed ?? 1, r = rng(hash(type) ^ Math.imul(seed + 1, 2654435761))
  const pick = L => L[Math.floor(r() * L.length)]
  const calm = type.startsWith('calm_'), spec = TYPES[type] ?? { env: ['market', 'village'] }
  const env = opt.env ?? pick(spec.env)
  const time = opt.time ?? spec.time ?? pick(['day', 'gold', 'gold', 'day'])
  const weather = opt.weather ?? 'clear'
  const kmh = opt.kmh ?? pick(env === 'highway' && type !== 'ball' ? [45, 48] : [38, 40, 42])
  const v = kmh / 3.6, wet = weather === 'rain'
  const sc = { type, seed, env, time, weather, wet, kmh, v, x: -1.7, actors: [], decoy: calm, r0: r() }
  const T = (sc.T = 8.2 + r() * 2), S = v * T
  const last = T - (v / (2 * decel(sc)) + 1 / v) // about the last useful braking moment
  const on = last - (opt.window ?? 1.35), cl = on - (1.6 + r() * 0.5)
  const add = (id, k, path, more = {}) => { sc.actors.push({ id, k, path, tint: Math.floor(r() * 6), ...more }) }
  const still = (id, k, x, s, more) => add(id, k, [[0, x, s]], more)
  // A vehicle coming the other way, level with the rider at time tm if nobody brakes.
  const meet = (tm, k, w) => add('bg' + sc.actors.length, k, [[0, ONCOMING, v * tm + w * tm, Math.PI], [40, ONCOMING, v * tm + w * (tm - 40), Math.PI]], { solid: false })
  const parked = (ds, k) => still('pk' + sc.actors.length, k, PARK - 0.15, S + ds, { solid: false })
  const clue = (id, t, y = 1, show = 0.35) => { sc.clue = { id, t, y, show: t + show } }
  const hazard = (id, from) => { sc.hazard = { id, from } }

  if (type === 'ball') {
    const k = pick(['auto', 'car', 'auto']), hl = KIND[k][1]
    still('occ', k, PARK, S - hl - 0.7)
    add('ball', 'ball', [[0, -4.8, S + 0.1], [cl - 0.55, -4.8, S + 0.1], [cl + 0.95, -1, S + 0.4], [cl + 2.8, 1.8, S + 0.7], [T + 6, 3.9, S + 1]], { solid: false })
    add('kid', 'child', [[0, -4.9, S], [on - 0.5, -4.9, S], [on + 0.45, -1.85, S], [T + 3.5, -1.85, S], [T + 5, -4.7, S]])
    clue('ball', cl, 0.2, 0.5); hazard('kid', on - 0.5)
    parked(-26, pick(['bike', 'auto'])); parked(12, 'car')
    meet(2.4, 'bike', 9); meet(cl - 0.6, pick(['auto', 'car']), 8)
  } else if (type === 'elder') {
    const u = (4.35 - 1.75) / (T - on)
    add('man', pick(['elder', 'elder', 'woman']), [[0, KERB - 0.25, S], [cl, KERB - 0.25, S], [cl + 0.6, -4.35, S], [on, -4.35, S], [T, -1.75, S], [T + 6 / u, 4.25, S]], { yaw: Math.PI / 2 })
    clue('man', cl, 1.1); hazard('man', on)
    parked(16, 'auto'); meet(2.2, 'auto', 8); meet(cl - 0.8, 'bike', 9)
  } else if (type === 'busfront') {
    sc.x = -1.1
    still('bus', 'bus', -3.4, S - 5.9, { blink: [[0, 99, 'left']], brake: [[0, 99]] })
    add('her', pick(['woman', 'man', 'woman']), [[0, -4.4, S], [on - 0.8, -4.4, S], [on + 0.75, -1.2, S], [T + 3, -1.2, S], [T + 6, 3.6, S]])
    clue('bus', cl, 1.6, 0.2); hazard('her', on - 0.8)
    parked(20, 'auto'); meet(2.2, 'car', 9); meet(T + 0.9, pick(['bus', 'auto']), 8)
  } else if (type === 'door') {
    sc.x = -2.05
    still('car', 'car', -3.55, S - 0.45, { brake: [[0, cl]], driver: true })
    still('door', 'door', -2.27, S, { open: on, solidFrom: on + 0.25 })
    clue('car', cl, 1.1, 0.25); hazard('door', on)
    sc.actors.find(a => a.id === 'door').carTint = sc.actors.find(a => a.id === 'car').tint
    parked(-9, 'bike'); parked(9, 'car'); meet(2.4, 'bike', 9); meet(T + 0.4, 'bus', 8)
  } else if (type === 'uturn') {
    const at = u => on + (T - on) * u, s1 = S - 2.2, s0 = s1 - 3.5 * (on - cl)
    add('auto', 'auto', [[0, -3.3, s0 - 6.5 * cl, 0], [cl, -3.3, s0, 0], [on, -3.3, s1, 0], [at(0.28), -3, S - 0.8, 0.35], [at(0.6), -2.3, S + 0.3, 0.95],
      [T, -1.25, S + 0.8, 1.45], [T + 1.1, 0.2, S + 0.9, 1.8], [T + 2.1, 1.4, S + 0.2, 2.5], [T + 3.3, 1.9, S - 2.5, 3.1], [T + 9, 1.9, S - 34, Math.PI]], { brake: [[cl, on]] })
    clue('auto', cl, 1, 0.4); hazard('auto', on)
    meet(2, 'bike', 9)
  } else if (type === 'sidecar') {
    sc.gap = S
    add('car', 'car', [[0, -8.8, S, Math.PI / 2], [cl - 0.6, -8.8, S, Math.PI / 2], [cl + 0.3, -6.6, S, Math.PI / 2], [on, -6.6, S, Math.PI / 2], [on + 1, -3, S, Math.PI / 2],
      [T + 2.4, -3, S, Math.PI / 2], [T + 4.4, 1.6, S + 1.5, 1.1], [T + 5.6, 2.4, S + 6, 0.1], [T + 12, 2.4, S + 40, 0]])
    clue('car', cl, 1, 0.35); hazard('car', on)
    parked(18, 'auto'); meet(2.2, 'auto', 8); meet(cl - 0.7, 'bike', 9)
  } else if (type === 'wrongside') {
    const w = 6.5, at = t => S + w * (T - t)
    still('cart', 'cart', -3.9, at(on + 1.1))
    add('him', 'bike', [[0, -3.7, at(0), Math.PI], [on, -3.7, at(on), Math.PI], [on + 0.9, -1.9, at(on + 0.9), Math.PI], [T - 0.15, -1.9, at(T - 0.15), Math.PI],
      [T + 0.95, -3.7, at(T + 0.95), Math.PI], [T + 12, -3.7, at(T + 12), Math.PI]], { lamp: true })
    clue('him', cl, 1.2, 0.3); hazard('him', on)
    meet(2.4, 'car', 10); meet(cl - 0.6, 'bike', 9)
  } else if (type === 'overtake') {
    const w = 13, at = t => S + w * (T - t), b0 = at(on) - 5.9, B = t => b0 - 8 * (t - on)
    add('bus', pick(['bus', 'truck']), [[0, 2.1, B(0), Math.PI], [T + 14, 2.1, B(T + 14), Math.PI]], { solid: false })
    add('car', 'car', [[0, 2.1, B(0) + 10, Math.PI], [cl - 0.3, 2.1, B(cl - 0.3) + 10, Math.PI], [cl + 0.3, 0.9, B(cl + 0.3) + 9.6, Math.PI], [cl + 1, 1.9, B(cl + 1) + 9, Math.PI],
      [on - 0.55, 2, at(on - 0.55), Math.PI], [on + 0.35, -1.6, at(on + 0.35), Math.PI], [T - 0.15, -1.6, at(T - 0.15), Math.PI], [T + 0.7, 2, at(T + 0.7), Math.PI], [T + 14, 2, at(T + 14), Math.PI]], { lamp: true })
    clue('car', cl, 1, 0.3); hazard('car', on)
    meet(1.8, 'bike', 9)
  } else if (type === 'leadbrake') {
    const k = pick(['car', 'auto', 'car']), hl = KIND[k][1], a = 6.5, stop = (v * v) / (2 * a)
    const G = v * (T - on) + 1 + hl - stop, path = [[0, -1.8, G, 0], [on, -1.8, v * on + G, 0]]
    for (let d = 0.1; d < v / a; d += 0.1) path.push([on + d, -1.8, v * on + G + v * d - (a * d * d) / 2, 0])
    path.push([on + v / a, -1.8, v * on + G + stop, 0], [T + 3, -1.8, v * on + G + stop, 0], [T + 9, -1.8, v * on + G + stop + 30, 0])
    add('lead', k, path, { brake: [[on, T + 3]] })
    const c = v * on + G + stop + hl + 2.6
    add('goer', pick(['cow', 'man', 'woman']), [[0, 4.9, c], [cl - 0.4, 4.9, c], [T, -1.2, c], [T + 3, -4.9, c]], { solid: false, yaw: -Math.PI / 2 })
    clue('goer', cl, 1.1, 0.7); hazard('lead', on)
    parked(26, 'auto'); meet(2.2, 'bike', 9)
  } else if (type === 'swerve') {
    const d = T - on - 0.7, s0 = S + 2 - (3.5 + 2.5 * d)
    sc.x = -2
    still('barrier', 'barrier', -0.45, s0 + 7, { solid: false }); still('pit', 'puddle', -0.4, s0 + 8.6, { solid: false })
    add('him', 'bike', [[0, -0.15, s0 - 7.5 * on, 0], [on, -0.15, s0, 0], [on + 0.7, -1.95, s0 + 3.5, -0.3], [T + 1.2, -1.95, S + 2 + 3, 0], [T + 9, -1.95, S + 5 + 60, 0]], { brake: [[on, T + 1.2]] })
    clue('barrier', cl, 0.7, 0.4); hazard('him', on)
    parked(24, 'auto'); meet(2, 'auto', 8)
  } else if (type === 'darktruck') {
    sc.sight = v * (T - on) + 0.5
    still('truck', 'truck', -2.75, S + 5, { dark: true })
    clue('truck', cl, 1.6, 0.9); hazard('truck', 0)
    meet(2.6, 'car', 11); meet(cl - 0.2, 'bike', 10)
  } else if (type === 'cow') {
    add('cow', 'cow', [[0, -5.6, S], [cl, -5.6, S], [cl + 0.7, -5, S], [on, -4.9, S], [T, -1.95, S], [T + 6, 4.8, S]], { yaw: Math.PI / 2 })
    still('cow2', 'cow', 5.1, S + 1.6, { solid: false, yaw: 0.6 })
    clue('cow', cl, 1.2, 0.4); hazard('cow', on)
    meet(2.2, 'bike', 9)
  } else if (type === 'calm_elder') {
    still('man', pick(['elder', 'woman']), KERB - 0.9, S, { yaw: Math.PI * 0.75, solid: false })
    parked(14, 'auto'); meet(2.2, 'auto', 8); meet(6, 'bike', 9)
  } else if (type === 'calm_cow') {
    still('cow', 'cow', -5.7, S, { yaw: Math.PI, solid: false }); meet(3, 'bike', 9); meet(6.4, 'car', 9)
  } else if (type === 'calm_car') {
    sc.gap = S
    still('car', 'car', -8.2, S, { yaw: Math.PI / 2, solid: false }); meet(2.5, 'auto', 8); meet(6, 'bike', 9)
  } else if (type === 'calm_auto') {
    parked(-1, 'auto'); parked(-7, 'bike'); parked(9, 'car'); meet(3, 'bus', 8); meet(6.6, 'bike', 9)
  } else throw new Error('Unknown scene type: ' + type)
  return sc
}

// Fixed sets, so everyone in a study sees the same scenes. A and B hold the same crash types.
// The last two hazards in each test are never shown in training, to see if the skill carries over.
export const SETS = {
  A: [['ball', 11], ['calm_elder', 12], ['leadbrake', 13], ['uturn', 14], ['cow', 15], ['calm_car', 16], ['busfront', 17], ['wrongside', 18]],
  B: [['uturn', 21], ['busfront', 22], ['calm_cow', 23], ['wrongside', 24], ['ball', 25], ['calm_auto', 26], ['cow', 27], ['leadbrake', 28]],
  train: [['ball', 31], ['busfront', 32], ['uturn', 33], ['leadbrake', 34], ['elder', 35], ['sidecar', 36]],
}
export const UNTRAINED = ['cow', 'wrongside']

// Words that give a crash away, in English and Hindi. First match wins, so the most telling words come first.
const HINTS = {
  type: [
    ['darktruck', /(parked|stationary|broken.?down|standing).{0,30}(truck|lorry|trailer|tractor|container|dumper|tipper|tanker|trolley|tempo|canter|bus)|(truck|lorry|trailer|tractor|container|dumper|tipper|tanker|trolley|tempo|canter|bus).{0,30}(parked|stationary|broken.?down|without.{0,20}(light|indicator|signal|reflector|warning)|no light)|(unmarked|unlit).{0,20}(truck|lorry|trailer|tractor|container|dumper|tipper|tanker|trolley|tempo|canter|bus)/, 'खड़[ेीा].{0,20}(ट्रक|ट्रैक्टर|ट्रॉली|कंटेनर|डंपर|ट्रेलर|ट्रेलर|टैंकर)|(ट्रक|ट्रॉली|डंपर|ट्रेलर|कंटेनर|टैंकर).{0,20}खड़'],
    ['door', /\bdoor\b/, 'दरवाज'], ['overtake', /overtak/, 'ओवरटेक'], ['wrongside', /wrong.?(side|way|direction|lane)|head.?on|opposite direction/, 'उल्टी दिशा|गलत दिशा|रॉन्ग साइड|आमने.?सामने|विपरीत दिशा'],
    ['uturn', /u.?turn|suddenly turned|took a turn|turned right/, 'यू.?टर्न|अचानक मुड़'],
    ['cow', /\b(cow|cows|cattle|bull|buffalo|dog|dogs|animal|nilgai)\b/, 'गाय|बैल|सांड|साँड|भैंस|मवेशी|कुत्त|जानवर'], ['swerve', /pot.?hole|puddle|swerv|water.?log|barricade/, 'गड्ढ|बैरिकेड|जलभराव'],
    ['busfront', /(front of|behind|alight|got (down|off)|getting (down|off)).{0,30}\bbus\b|\bbus.?stop\b/, 'बस (से|के).{0,30}(उतर|आगे|पीछे)|बस स्टॉप'], ['ball', /\b(ball|child|children|kid|kids|toddler)\b|\b(boy|girl|student)s?\b.{0,60}\b(cross|play|ran|running|walk|chas)|\b(crossing|playing|running|walking|chasing).{0,50}\b(boy|girl|student)|\b(boy|girl|(two|three|four|five|six|seven|eight|nine|ten|[2-9]|1[0-2]).?year.?old)\b.{0,40}\b(hit|knocked down|killed) by.{0,20}\b(bike|motorbike|motorcycle|scooter|scooty|two.?wheeler|biker|bullet)\b|\b(bike|motorbike|motorcycle|scooter|scooty|two.?wheeler|biker|bullet)\b.{0,20}\b(hits?|kills?|knocks?)\b.{0,20}\b(boy|girl|([2-9]|1[0-2]).?year.?old)/, 'बच्च|गेंद|(लड़क|छात्र).{0,40}(खेल|दौड़|पार कर|पैदल)'],
    ['sidecar', /side (road|lane|street)|lane.{0,20}(came|emerged)|junction|t.?point|came out/, 'गली|बगल की सड़क|चौराह|तिराह'],
    ['leadbrake', /sudden(ly)? (brak|stop)|braked|applied brake|rammed|(?<!from )rear.?end|dashed.{0,20}(behind|back)|vehicle ahead/, 'अचानक ब्रेक|पीछे से टक'],
    ['elder', /\b(pedestrians?|crossing|(?<!year.)old (man|woman)|elderly|walking|walkers?|foot|passer.?by)\b|\b(hit|knocked down|killed|run over|mowed down) by.{0,20}\b(bike|motorbike|motorcycle|scooter|scooty|two.?wheeler|biker|bullet)\b|\b(bike|motorbike|motorcycle|scooter|scooty|two.?wheeler|biker|bullet)\b((?!lorry|truck|\bbus\b|\bcar\b|tanker|suv|\bvan\b|train|tractor).){0,30}\b(hits?|kills?|knock(s|ed)|mow(s|ed)|r[au]ns? over)\b.{0,20}\b(him|her|man|woman|labourer|worker)\b/, 'पैदल|राहगीर|सड़क पार|(बाइक|मोटरसाइकिल|स्कूट[री]) की टक्कर से|(बाइक|मोटरसाइकिल|स्कूट[री]).{0,12} ने .{0,30}(बुजुर्ग|वृद्ध|महिला|युवक|व्यक्ति|मजदूर).{0,8}को|(बुजुर्ग|वृद्ध).{0,30}(सामने|आ गय|आ गए)'],
  ],
  time: [['night', /\b(night|midnight|dark|unlit)\b|\b(8|9|10|11)([:.]\d\d)?\s?p\.?m/, 'रात|अंधेर|अँधेर'], ['dusk', /\b(evening|dusk|sunset)\b|\b(5|6|7)([:.]\d\d)?\s?p\.?m/, 'शाम'], ['day', /\b(morning|afternoon|noon|day)\b|\d\s?a\.?m\b/, 'सुबह|दोपहर|दिन में']],
  weather: [['rain', /\b(rain|raining|rainy|wet|monsoon)\b/, 'बारिश|वर्षा|बरसात'], ['fog', /\b(fog|foggy|mist|smog)\b/, 'कोहर|धुंध']],
  env: [['school', /\b(school|college)\b/, 'स्कूल|विद्यालय|कॉलेज'], ['highway', /\bnh.?\d*\b|highway|expressway/, 'हाईवे|राजमार्ग|एनएच'], ['hill', /\b(ghat|hill|hilly|mountain|manali|shimla)\b/, 'पहाड|घाट|मनाली'], ['village', /\b(village|rural)\b/, 'गाँव|गांव|ग्रामीण'], ['market', /\b(market|bazaar|bazar|city|shop|shops)\b/, 'बाजार|दुकान|शहर']],
}
// Hindi is often typed with or without the dot under a letter, so compare without it.
const plain = s => s.normalize('NFC').replace(/\u093c/g, '')

/** Read a crash report in plain English or Hindi. Simple word rules, so every choice can be explained. */
export function readCrash(text) {
  const q = plain(text.toLowerCase()), out = { found: [] }
  for (const [field, rules] of Object.entries(HINTS)) for (const [value, en, hi] of rules) {
    const m = q.match(en) ?? q.match(new RegExp(plain(hi)))
    if (m) { out[field] = value; out.found.push([field, value, m[0].trim()]); break }
  }
  const sp = q.match(/(\d{2,3})\s?(?:km|kmph|kph|किमी|किलोमीटर)/)
  if (sp) { out.kmh = Math.min(60, Math.max(25, +sp[1])); out.found.push(['kmh', out.kmh, sp[0]]) }
  out.matched = !!out.type; out.type ??= 'elder'; return out
}
