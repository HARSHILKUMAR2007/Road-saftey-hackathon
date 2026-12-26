// The walker's side. Stand at the kerb, look both ways, cross, then see the same seconds from the rider's seat.
// The rules are in crossings.js, the drawing in world.js.
import { FROM, PACE, SLOW, TO, WALKS, checkWalk, cross, makeWalk, place, told, walkerX } from './crossings.js'
import { KIND } from './physics.js'
import { join, lang, speak, t as word } from './text.js'
import { sound } from './sound.js'

// name, title of the lesson, what to do, who hides or comes
const TYPE = {
  bus: [['In front of a stopped bus', 'रुकी बस के आगे से'], ['The bus hides you', 'बस आपको छिपा देती है'], ['If you can’t see past the bus, riders can’t see you. Let it drive off first, then cross.', 'अगर आप बस के पार नहीं देख सकते, तो चालक भी आपको नहीं देख सकते। पहले बस को जाने दें, फिर सड़क पार करें।']],
  fast: [['A fast bike, far away', 'दूर से आती तेज़ बाइक'], ['Far away is not the same as safe', 'दूर है, इसका मतलब सुरक्षित नहीं'], ['At 60 km/h a bike covers 50 metres in 3 seconds. Watch how fast it comes, not how far away it is.', '60 की रफ़्तार पर बाइक 50 मीटर 3 सेकंड में तय कर लेती है। दूरी नहीं, रफ़्तार देखें।']],
  waved: [['The car stops, the bike doesn’t', 'कार रुकी, बाइक नहीं'], ['Look past the car that stopped', 'रुकी हुई कार के पार देखें'], ['The rider behind sees a stopped car, not you, and goes round it. Cross only when that side is clear too.', 'पीछे के चालक को सिर्फ़ रुकी कार दिखती है, आप नहीं, और वह बगल से निकल जाता है। जब उस तरफ़ भी रास्ता ख़ाली हो, तभी पार करें।']],
  wrongway: [['Bike on the wrong side', 'उल्टी दिशा से आती बाइक'], ['Look left for the first lane too', 'पहली लेन के लिए बाईं ओर भी देखें'], ['The lane next to you should bring traffic from the right only. Some riders come the wrong way. Look both ways before you step out.', 'आपके पास वाली लेन में गाड़ियाँ सिर्फ़ दाईं ओर से आनी चाहिए, पर कुछ लोग उल्टी दिशा से आते हैं। उतरने से पहले दोनों तरफ़ देखें।']],
  night: [['A headlight in the dark', 'अँधेरे में एक हेडलाइट'], ['You see the bike long before the rider sees you', 'आप बाइक को पहले देखते हैं, चालक आपको बहुत बाद में'], ['In dark clothes you show up only about 25 metres ahead of a headlight. Wear something light, hold up your phone’s torch, and let the bike pass.', 'गहरे कपड़ों में आप हेडलाइट से सिर्फ़ क़रीब 25 मीटर पहले दिखते हैं। हल्के रंग के कपड़े पहनें, फ़ोन की टॉर्च दिखाएँ और बाइक को निकल जाने दें।']],
  farlane: [['The far half of the road', 'सड़क का दूसरा हिस्सा'], ['You reach the far lane 5 seconds later', 'दूसरी लेन तक पहुँचने में 5 सेकंड लगते हैं'], ['Think about where that bike will be by then, not where it is now. If you’re not sure, let one more go by.', 'सोचें कि तब तक वह बाइक कहाँ होगी, यह नहीं कि अभी कहाँ है। पक्का न हो तो एक और गाड़ी निकल जाने दें।']],
}
const TX = {
  h: ['Now cross it on foot', 'अब पैदल पार करके देखें'], lead: ['You are standing at the edge of the road. Six crossings, and in each one a gap that looks safe is not.', 'आप सड़क के किनारे खड़े हैं। छह बार सड़क पार करनी है, और हर बार एक मौक़ा ऐसा है जो सुरक्षित लगता है, पर है नहीं।'],
  s1: ['Look both ways. {left} {right}', 'दोनों तरफ़ देखें। {left} {right}'], s2: ['Press {walk} when you think it is safe. Crossing takes 8 seconds.', 'जब सुरक्षित लगे तो {walk} दबाएँ। पार करने में 8 सेकंड लगते हैं।'], s3: ['Then swap places and see yourself from the rider’s seat.', 'फिर जगह बदलें और ख़ुद को चालक की सीट से देखें।'],
  n: ['Crossing {n} of {of}', 'क्रॉसिंग {n} / {of}'], left: ['Look left', 'बाएँ देखें'], right: ['Look right', 'दाएँ देखें'], walk: ['Walk', 'चलें'], tip: ['Look both ways, then press Walk', 'दोनों तरफ़ देखें, फिर “चलें” दबाएँ'],
  hit: ['{who} hit you at {k} km/h', '{k} किमी/घंटा पर {who} से टक्कर'], braked: ['{who} had to brake hard and stopped {m} m from you', '{who} को ज़ोर से ब्रेक लगाना पड़ा, बीच में सिर्फ़ {m} मीटर बचे'], missed: ['{who} braked hard and only just missed you', '{who} को ज़ोर से ब्रेक लगाना पड़ा, आप बाल-बाल बचे'], close: ['Only {x} s to spare', 'सिर्फ़ {x} सेकंड बाक़ी थे'], lucky: ['You got across, but only by luck', 'आप पार हो गए, पर सिर्फ़ क़िस्मत से'], safe: ['You crossed with {x} s to spare', 'आपने {x} सेकंड रहते पार किया'], clear: ['You crossed with the road clear', 'आपने ख़ाली सड़क पार की'],
  later: ['One second later and you would have been hit at {k} km/h.', 'चालक एक सेकंड देर करता तो {k} किमी/घंटा पर टक्कर होती।'], under: ['Keep at least one second. A stumble takes longer than that.', 'कम से कम एक सेकंड रखें। पैर फिसलने में भी इससे ज़्यादा समय लगता है।'], unseen: ['You couldn’t see past the bus when you stepped out, and nobody could see you.', 'जब आप उतरे तब बस के पार कुछ नहीं दिख रहा था, और आप भी किसी को नहीं दिख रहे थे।'],
  noleft: ['You didn’t look left before you stepped out.', 'उतरने से पहले आपने बाईं ओर नहीं देखा।'], noright: ['You didn’t look right before you stepped out.', 'उतरने से पहले आपने दाईं ओर नहीं देखा।'], old: ['An older person walking slowly would have been hit in the same gap.', 'धीरे चलने वाले बुज़ुर्ग को इसी मौक़े में टक्कर लग जाती।'],
  swap: ['See it from the {who}’s seat', 'चालक की सीट से देखें'], seat: ['The same seconds from the {who}’s seat', 'वही पल, चालक की सीट से'], you: ['You', 'आप'],
  saw: ['The {who} first saw you {a} m away. At {v} km/h it takes {b} m to stop.', 'चालक ने आपको पहली बार {a} मीटर दूर से देखा। {v} की रफ़्तार पर रुकने में {b} मीटर लगते हैं।'], stepped: ['When you stepped out, the {car} was {a} m away. At {v} km/h it takes {b} m to stop.', 'जब आपने क़दम रखा, {car} {a} मीटर दूर थी। {v} की रफ़्तार पर रुकने में {b} मीटर लगते हैं।'], beside: ['When you stepped out, the {car} was already next to you.', 'जब आपने क़दम रखा, {car} बिल्कुल आपके पास थी।'], late: ['There was no time to stop.', 'रुकने का समय नहीं था।'], moving: ['The {car} was just moving off when you stepped out.', 'जब आप उतरे, {car} चलना शुरू कर चुकी थी।'],
  c_bike: ['bike', 'बाइक'], c_auto: ['auto', 'गाड़ी'], c_car: ['car', 'कार'], c_bus: ['bus', 'बस'], c_truck: ['truck', 'गाड़ी'], ok: ['The next {who} never had to brake for you.', 'अगले चालक को आपके लिए ब्रेक नहीं लगाना पड़ा।'],
  next: ['Next crossing', 'अगली क्रॉसिंग'], again: ['Cross again', 'फिर से पार करें'], done: ['Finish', 'समाप्त'],
  k_path: ['its path', 'गाड़ी का रास्ता'], k_you: ['you, when it came', 'आप, जब वह आई'],
  end1: ['You crossed safely every time', 'आपने हर बार सुरक्षित पार किया'], end: ['You crossed safely {k} times out of {n}', '{n} में से {k} बार आपने सुरक्षित पार किया'], endp: ['Safe means at least one second to spare, with a clear view. Every road is newly made, so walk again and see if you do better.', 'सुरक्षित का मतलब है कम से कम एक सेकंड बाक़ी और सामने साफ़ रास्ता। हर सड़क नई बनती है, इसलिए फिर से चलें और देखें कि सुधार हुआ या नहीं।'], endb: ['Last time {a}, now {b} of {n}.', 'पिछली बार {a}, अब {n} में से {b}।'], more: ['Walk six more', 'छह बार और चलें'], ride: ['Now ride', 'अब बाइक चलाएँ'],
  dead: ['36,526 people on foot were killed on India’s roads in 2024. Two-wheelers hit 10,378 of them.', '2024 में भारत की सड़कों पर पैदल चलने वाले 36,526 लोग मारे गए। इनमें से 10,378 को दोपहिया ने टक्कर मारी।'],
  w_bike: ['A bike', 'बाइक'], w_auto: ['An auto', 'ऑटो'], w_car: ['A car', 'कार'], w_bus: ['A bus', 'बस'], w_truck: ['A truck', 'ट्रक'], strip: ['When it came, you were {x} m from the edge.', 'जब वह आई, आप किनारे से {x} मीटर दूर थे।'],
}
const hi = () => (lang() === 'hi' ? 1 : 0), tx = (k, fill = {}) => join(TX[k][hi()].replace(/\{(\w+)\}/g, (_, q) => fill[q]))
export const walkName = type => TYPE[type][0][hi()]
let met = false // has this visitor already walked the six crossings?
const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'] // keys for looking around
const angle = a => Math.atan2(Math.sin(a), Math.cos(a)), SIDE = 1.38
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M${d < 0 ? '15 4 7 12l8 8' : '9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const FEET = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="13" cy="4" r="2.3"/><path d="M10.200 8.300 7 10.200v4h2v-2.900l1.700-.9-1.500 6.300-3 4.300 1.700 1.200 3.200-4.700 1-3 2.200 2.500 1.200 5.200 2-.5-1.400-6-2.300-2.800.6-3 1.200 1.700 3 .8.500-1.900-2.400-.7-1.700-2.700a2 2 0 0 0-1.800-1z"/></svg>'

const LOOK = d => `<button type="button" class="plate look" data-act="${d < 0 ? 'left' : 'right'}">${d < 0 ? ARROW(-1) : ''}<span>${tx(d < 0 ? 'left' : 'right')}</span><kbd>${d < 0 ? '←' : '→'}</kbd>${d < 0 ? '' : ARROW(1)}</button>`
const goFace = () => `${FEET}<span>${tx('walk')}</span><kbd>${word('k_space')}</kbd>`

/** The road from kerb to kerb: the vehicle's path, and where the walker was when it came. */
function strip(sc, o) {
  const W = innerWidth < 600 ? 340 : 560, a = sc.actors.find(q => q.id === o.id); if (!a) return ''
  const X = x => 26 + ((x + 4.6) / 9.2) * (W - 52), p = place(a, o.came), w = KIND[a.k][0] + 0.24, me = Math.max(-4.6, Math.min(4.6, walkerX(o.came, o.t0))), good = o.kind === 'safe', n = x => X(x).toFixed(1)
  return `<svg class="strip" viewBox="0 0 ${W} 62" role="img" aria-label="${tx('strip', { x: (me + 4.6).toFixed(1) })}"><rect class="s-road" x="20" y="8" width="${W - 40}" height="30" rx="3"/><path class="s-kerb" d="M14 4V42M${W - 14} 4V42"/><path class="s-dash" d="M${n(0)} 9V37"/>
    <rect class="s-late" x="${n(p.x - w)}" y="8" width="${(X(p.x + w) - X(p.x - w)).toFixed(1)}" height="30"/><rect class="${o.kind === 'hit' || o.kind === 'braked' ? 's-bad' : good ? 's-ok' : 's-meh'}" x="22" y="19" width="${Math.max(4, X(me) - 22).toFixed(1)}" height="8" rx="4"/><g class="s-you" transform="translate(${n(me)} 50)"><path d="M0-13 7-4V10H-7V-4Z"/></g></svg>
    <ul class="key"><li><svg viewBox="0 0 22 22"><rect class="s-late" y="4" width="22" height="14" rx="2"/></svg>${tx('k_path')}</li><li><svg viewBox="-12 -14 24 26" class="s-you"><path d="M0-13 7-4V10H-7V-4Z"/></svg>${tx('k_you')}</li></ul>`
}

/** Plays crossings on the shared world. ride is only used so that leaving the page stops this too. */
export class Kerb {
  constructor(world, ride) { this.w = world; this.ride = ride; this.look = 0; this.aim = 0 }
  load(sc) {
    const k = sc.time === 'night' ? 'man' : ['man', 'woman'][sc.seed % 2], me = { id: 'me', k, tint: sc.time === 'night' ? 4 : sc.seed % 6, path: [[0, FROM, sc.S]], yaw: Math.PI / 2 }
    this.sc = sc; this.me = me; this.him = sc.actors.find(a => a.id === 'him'); this.w.load({ ...sc, actors: [...sc.actors, me] }); this.look = this.aim = 0
  }
  /** Draw the walker's own view. */
  eyes(t, o = null) {
    const { sc } = this, x = o ? walkerX(t, o.t0) : FROM, going = o && x < TO && x > FROM, b = going ? Math.sin((t - o.t0) * 10.5) : 0
    this.w.hidden = 'me'; this.w.view(t, { x, s: sc.S, yaw: Math.PI / 2 + this.look, pitch: -0.05, eye: 1.56 + Math.abs(b) * 0.022, roll: b * 0.004, beam: this.beam(t, o) }, this.at(o))
  }
  at(o) { return (a, t) => (a.id.startsWith('v') || a.id === 'him' ? place(a, t, o?.brakes) : place(a, t)) }
  beam(t, o) { const p = place(this.him, t, o?.brakes); return { x: p.x, s: p.s, dir: Math.cos(p.yaw) > 0 ? 1 : -1 } }
  /** Draw what the driver of vehicle a sees. */
  seat(t, o, a) {
    const p = place(a, t, o.brakes), b = o.brakes[a.id], dip = b && t > b.t && p.speed > 0 ? Math.min(1, (t - b.t) / 0.18) : 0
    this.w.hidden = a.id; this.w.view(t, { x: p.x, s: p.s, yaw: p.yaw, pitch: -0.045 - dip * 0.018, eye: { bus: 2.1, truck: 2.1 }[a.k] ?? 1.46, kmh: a.k === 'bike' ? p.speed * 3.6 : undefined, beam: { x: p.x, s: p.s, dir: Math.cos(p.yaw) > 0 ? 1 : -1 } }, this.at(o))
  }
  /** One loop of frames until step(t, dt) gives something. */
  run(step, from = 0) {
    this.ride.stop()
    return new Promise(done => {
      let t0 = null, prev = 0, raf = 0, steady = 0, tries = 0, first = null
      this.ride.end = v => { cancelAnimationFrame(raf); this.ride.end = null; this.off?.(); this.off = null; done(v) }
      const frame = now => {
        const gap = now - prev; prev = now
        if (t0 === null) { first ??= now; step(from, 0); steady = gap < 90 ? steady + 1 : 0; if (steady < 3 && (++tries < 8 || now - first < 2500)) { raf = requestAnimationFrame(frame); return } t0 = now; this.ready?.() }
        const r = step(from + (now - t0) / 1000, Math.min(0.1, gap / 1000)); if (r !== undefined) return this.ride.end(r); raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    })
  }
  /** Turn the head smoothly. */
  turn(dt) { this.look += (this.aim - this.look) * (1 - Math.exp(-dt * 7)) }
  /** Stand, look and cross in real time. Gives { sc, o, looked } or null if the walker left. */
  play(sc, { pad, step }) {
    let drag = null, o = null, now = 0, sawL = -99, sawR = -99; this.load(sc)
    const down = e => { if (e.isPrimary && !e.target.closest('button,a')) drag = [e.clientX, this.aim] }
    const move = e => { if (drag && e.isPrimary) this.look = this.aim = Math.max(-1.75, Math.min(1.75, drag[1] - ((e.clientX - drag[0]) / Math.max(420, this.w.w)) * 3.2)) }
    const up = () => (drag = null), go = () => { if (o || now < 0.1) return; o = cross(sc, now); o.looked = { left: now - sawL < 7, right: now - sawR < 7 }; this.me.path = [[0, FROM, sc.S], [o.t0, FROM, sc.S], [o.t0 + (TO - FROM) / PACE, TO, sc.S]]; step() }
    const key = e => { if (LEFT.includes(e.code)) this.aim = this.aim > 0.5 ? 0 : -SIDE; else if (RIGHT.includes(e.code)) this.aim = this.aim < -0.5 ? 0 : SIDE; else if (e.code === 'ArrowUp') this.aim = 0; else if (e.code === 'Space' && !e.repeat && !e.target.closest?.('button,a')) go(); else return; e.preventDefault() }
    addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key)
    pad({ left: () => (this.aim = this.aim > 0.5 ? 0 : -SIDE), right: () => (this.aim = this.aim < -0.5 ? 0 : SIDE), go })
    const p = this.run((t, dt) => {
      now = t; if (this.look > 0.75) sawR = t; if (this.look < -0.75) sawL = t
      if (o) {
        const a = o.id && sc.actors.find(q => q.id === o.id), harm = o.kind === 'hit' || o.kind === 'braked'
        if (harm && t > o.came - 1.5) { const q = place(a, Math.min(t, o.end), o.brakes); this.aim = angle(Math.atan2(q.x - walkerX(t, o.t0), q.s - sc.S) - Math.PI / 2); drag = null } else if (!harm && t > o.end - 1.4) { this.aim = (a && place(a, o.end, o.brakes).s > sc.S ? -1 : 1) * 1.95; drag = null } else if (!drag && t - o.t0 < 0.6) this.aim = 0
      }
      this.turn(o?.kind === 'hit' && t > o.came - 1.5 ? dt * 1.6 : dt); const end = o && (o.kind === 'hit' ? o.end - 0.045 : o.kind === 'braked' ? o.end + 0.7 : o.t0 + (TO - FROM) / PACE)
      this.eyes(o ? Math.min(t, end) : t, o); return o && t >= end ? { sc, o, end } : undefined
    })
    this.off = () => { removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key) }
    return p
  }
  /** The same seconds from the seat of the vehicle that mattered, then back to the moment its rider first saw the walker. each(t) is called for every picture. */
  async replay(r, each) {
    const { sc, o } = r, a = sc.actors.find(q => q.id === o.id), harm = o.kind === 'hit' || o.kind === 'braked'
    const from = harm ? Math.max(0, Math.min(o.t0 - 0.5, o.came - 3.4)) : Math.max(0, o.came - 5), show = t => { this.seat(t, o, a); each(t, a, harm); sound.speed(a.k === 'bike' ? place(a, t, o.brakes).speed : 0) }
    if (!harm) return this.run(t => { show(t); return t > from && (t >= o.came - 1.1 || Math.abs(this.w.spot('me').x / this.w.w - 0.5) > 0.27) ? { end: t, a } : undefined }, from) // while the walker is still well inside the picture
    const end = o.kind === 'hit' ? o.end - 0.05 : o.end + 0.3, q = await this.run(t => { show(Math.min(t, end)); return t >= end + 0.4 ? { end, a } : undefined }, from); if (!q) return q
    const back = o.see !== null && o.seen >= 0.5 ? o.see : Math.max(0, o.came - 1.2); return this.run(t => { const u = Math.min(1, t / 1.1); show(end - (end - back) * u * u * (3 - 2 * u)); return u === 1 ? { end: back, a } : undefined })
  }
}

let before = null
export default async function walk(live, tools, more = {}) {
  const { app, screen, button, world, ride, fade, go, place: shift, above, narrow, sideways } = tools, kerb = new Kerb(world, ride), $ = q => document.querySelector(q), ring = $('#ring'), hint = $('#hint')
  const rows = []
  const say = (s, ms) => { hint.textContent = s; clearTimeout(say.off); if (ms) say.off = setTimeout(() => hint.textContent === s && (hint.textContent = ''), ms) }
  if (!more.from && !more.now) {
    // The buttons in these instructions are the real ones: they turn your head
    let to = null, back = 0; const turn = d => { to = 1.25 * d; back = performance.now() + 1700 }, key = e => { if (e.target.closest?.('button,a')) return; if (LEFT.includes(e.code)) turn(-1); else if (RIGHT.includes(e.code)) turn(1) }; addEventListener('keydown', key)
    const ready = new Promise(done => screen('stage', `<section class="sign hero"><h1>${tx('h')}</h1><p>${tx('lead')}</p><ol class="steps"><li>${tx('s1', { left: LOOK(-1), right: LOOK(1) })}</li><li>${tx('s2', { walk: `<span class="go">${goFace()}</span>` })}</li><li>${tx('s3')}</li></ol><div class="row">${button('go', word('ready_go'))}</div><p class="small">${word('sit')}</p></section>`, { go: done, left: b => { turn(-1); b.blur() }, right: b => { turn(1); b.blur() } }))
    shift(); const calm = makeWalk('farlane', { seed: 5, time: 'gold', env: 'market', weather: 'clear' }); kerb.load(calm); kerb.look = kerb.aim = 0.95; kerb.run(t => { if (performance.now() > back) to = null; kerb.aim = to ?? 0.95 + Math.sin(t * 0.35) * 0.12; kerb.turn(0.02); kerb.eyes(t % 38) }).then(() => removeEventListener('keydown', key)); await ready; if (!live()) return
  }
  // The stopped bus comes first on a visit, because it shows best why you swap places. The others come in any order.
  const list = more.from ? [fresh(...more.from)] : Object.keys(WALKS).map(k => [k, Math.random() - (k === 'bus' && !met)]).sort((p, q) => p[1] - q[1]).map(([k]) => fresh(k)); if (!more.from) met = true
  for (let i = 0; i < list.length; i++) {
    let first = null
    for (;;) { // again and again until the walker moves on
      await fade(true); if (!live()) return
      const sc = list[i]; screen('stage ride foot', `<div class="pad">${LOOK(-1)}<button class="go" data-act="go">${goFace()}</button>${LOOK(1)}</div>`)
      world.shift(); $('#count').hidden = false; $('#count').textContent = tx('n', { n: i + 1, of: list.length }); kerb.ready = () => fade(false); if (i === 0 && !first) say(tx('tip'), 4200)
      const r = await kerb.play(sc, { pad: acts => app.querySelectorAll('[data-act]').forEach(b => (b.onclick = () => { acts[b.dataset.act](); b.blur() })), step: () => { app.querySelector('.go').classList.add('off'); say('') } }); if (!r || !live()) return
      const o = r.o, what = told(sc, o), by = { who: what.k === 'bike' ? 'rider' : 'driver', car: tx('c_' + what.k) }; r.pic = snap(world); first ??= r; sound.speed(0); if (o.kind === 'hit') navigator.vibrate?.(120)
      // What happened, from the kerb
      const good = o.kind === 'safe', panel = (cls, html) => { app.innerHTML = `<section class="sign lesson ${cls}">${html}</section>` }, frame = draw => world.keep(() => { if (sideways.matches) world.shift(-0.2, 0); else if (narrow.matches) world.shift(0, -0.14); else world.shift(0, -0.1); above(draw) })
      frame(() => kerb.eyes(r.end, o)); panel(good ? 'ok' : o.kind === 'hit' ? 'bad' : 'meh', `<h1>${head(sc, o)}</h1><p>${notes(sc, o)}</p>${strip(sc, o)}<div class="row">${o.id && o.came - o.t0 < 16 ? button('swap', tx('swap', by)) : button('tip', word('cont'))}</div>`)
      const act = await pick(app); if (!live()) return
      // The same seconds from the rider's seat
      app.innerHTML = ''; world.still = null; let seen = ''
      if (act === 'swap') {
        await fade(true); if (!live()) return; world.shift(); say(tx('seat', by)); ring.firstElementChild.textContent = tx('you'); kerb.ready = () => fade(false)
        const show = (t, a, harm, last) => { const on = last || (t >= o.t0 && (!harm || (o.see !== null && t >= o.see - 0.01))), p = world.spot('me', 1), s = Math.max(24, Math.min(innerHeight * 0.3, (1.35 * innerHeight) / 2 / Math.tan((world.cam.fov * Math.PI) / 360) / (p?.far ?? 1))); ring.hidden = !on || !p?.front; if (!ring.hidden) Object.assign(ring.style, { left: p.x + 'px', top: p.y + 'px', width: s * 2 + 'px', height: s * 2 + 'px' }) }
        const q = await kerb.replay(r, show); if (!q || !live()) return
        sound.speed(0); frame(() => { kerb.seat(q.end, o, q.a); show(q.end, q.a, o.kind === 'hit' || o.kind === 'braked', true) })
        seen = tx(what.say, { ...what, ...by }) + (what.say === 'beside' && o.kind === 'hit' ? ' ' + tx('late') : ''); say('')
      }
      const T = TYPE[sc.type]; panel('', `<h1>${T[1][hi()]}</h1><p>${seen ? `<b>${seen}</b> ` : ''}${T[2][hi()]}</p><p class="why">${tx('dead')}</p><div class="row">${button('next', i === list.length - 1 ? tx('done') : tx('next'))}${button('again', tx('again'), true)}${'speechSynthesis' in window ? button('hear', word('listen'), true) : ''}</div>`); world.still?.()
      const then = await pick(app, { hear: () => speak(T[1][hi()] + '. ' + T[2][hi()]) }); if (!live()) return
      window.speechSynthesis?.cancel(); ring.hidden = true; ring.firstElementChild.textContent = ''; if (then === 'next') break
    }
    rows.push(first)
  }
  world.hidden = null; if (more.back) return go('make', more.back)
  const k = rows.filter(r => r.o.kind === 'safe').length, n = rows.length, was = before; if (n === 6) before = k
  screen('page', `<h1>${k === n ? tx('end1') : tx('end', { k, n })}</h1><p class="lead">${was !== null && n === 6 ? tx('endb', { a: was, b: k, n }) + ' ' : ''}${tx('endp')}</p><div class="row">${button('more', tx('more'))}${button('ride', tx('ride'), true)}</div><h2></h2>
    <ul class="roads walks">${rows.map((r, i) => `<li><div class="pic" data-pic="${i}"></div><div><b>${walkName(r.sc.type)}</b><span class="verdict">${tools.mark(r.o.kind === 'safe')}<span>${head(r.sc, r.o)}</span></span></div>${strip(r.sc, r.o).replace(/<ul[\s\S]*$/, '')}</li>`).join('')}</ul>`, { more: () => go('walk', { now: true }), ride: () => go('test') })
  app.querySelectorAll('[data-pic]').forEach(b => b.replaceChildren(rows[b.dataset.pic].pic)); fade(false)
}

const pick = (app, extra = {}) => new Promise(done => app.querySelectorAll('[data-act]').forEach(b => (b.onclick = e => { e.stopPropagation(); extra[b.dataset.act] ? extra[b.dataset.act]() : done(b.dataset.act) })))
const who = (sc, o) => tx('w_' + sc.actors.find(a => a.id === o.id).k)
function head(sc, o) {
  if (o.kind === 'hit') return tx('hit', { who: who(sc, o), k: Math.max(1, Math.round(o.kmh)) })
  if (o.kind === 'braked') return tx(o.missed ? 'missed' : 'braked', { who: who(sc, o), m: o.gap < 1 ? o.gap.toFixed(1) : Math.round(o.gap) })
  return o.kind === 'close' ? tx('close', { x: o.spare.toFixed(1) }) : o.kind === 'lucky' ? tx('lucky') : o.spare < 15 ? tx('safe', { x: o.spare.toFixed(1) }) : tx('clear')
}
function notes(sc, o) {
  const L = [], slow = cross(sc, o.t0, SLOW).kind
  if (o.kind === 'braked' && o.later > 3) L.push(tx('later', { k: Math.round(o.later) })); if (o.kind === 'close') L.push(tx('under')); if (o.kind === 'lucky') L.push(tx('unseen'))
  if (!o.looked.right) L.push(tx('noright')); else if (!o.looked.left) L.push(tx('noleft')); if ((o.kind === 'safe' || o.kind === 'close') && slow === 'hit') L.push(tx('old')); return L.slice(0, 2).join(' ')
}
/** A new crossing that passed every check. */
export function fresh(type, opt = {}) { let sc; for (let k = 0; k < 9; k++) { sc = makeWalk(type, { ...opt, seed: (opt.seed ?? 100 + Math.floor(Math.random() * 9000)) + k }); if (!checkWalk(sc).length) break } return sc }
/** A small copy of what is on the screen now. */
function snap(world) { const c = document.createElement('canvas'); c.width = 352; c.height = 198; const s = world.el, k = Math.max(352 / s.width, 198 / s.height), w = 352 / k, h = 198 / k; world.gl.render(world.scene, world.cam); c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, 352, 198); return c }
