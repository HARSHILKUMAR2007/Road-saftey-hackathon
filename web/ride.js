// Plays a road in real time and records exactly when the rider taps.
import { TAPS, decel, facts, simulate } from './physics.js'
import { TYPES } from './scenes.js'

/** The moment of a tap. A few browsers give odd event times, so then the clock is used. */
const when = e => (Math.abs(e.timeStamp - performance.now()) < 2000 ? e.timeStamp : performance.now())

/** Keys that brake. */
export const BRAKE = ['Space', 'ArrowDown', 'KeyS', 'KeyB']
/** Was the big Brake button pressed, the open road, or some other button? */
const place = e => (e.target.closest('.brake') ? 'brake' : e.isPrimary && !e.target.closest('button,a') ? 'road' : null)
const typing = e => e.target.closest?.('button:not(.brake),a,input,textarea')

export class Ride {
  /** on: { start, tap, early, brake } are called with the place of the tap, or without one for the button and the keys. */
  constructor(world, on) { this.w = world; this.on = on; this.end = null }
  stop() { this.end?.(null) }

  /** brake: false = test (taps are only recorded), true = practice (the bike really slows). Gives null if stopped. */
  play(sc, { brake = false } = {}) {
    this.stop()
    const w = this.w, f = facts(sc), taps = []
    w.load(sc)
    return new Promise(done => {
      let t0 = null, prev = 0, raf = 0, steady = 0, tries = 0, first = null, tr = Infinity, out = null, froze = false, end = sc.decoy ? sc.T + 0.5 : f.crash - 0.06
      const press = (at, x, y) => {
        const t = (at - t0) / 1000
        if (t0 === null || t < 0 || t > end || taps.length >= (brake ? 60 : TAPS)) return
        taps.push(Math.round(t * 1000) / 1000)
        if (!brake) return this.on.tap(x, y, TAPS - taps.length)
        if (tr < Infinity) return
        if (sc.decoy || t < sc.clue.t) return this.on.early(x, y)
        tr = t; out = simulate(sc, tr); this.on.brake(x, y)
        end = out.hit ? out.t - 0.05 : Math.max(tr + sc.v / decel(sc) + 0.6, TYPES[sc.type].group === 'headon' ? sc.T + 1.1 : 0)
      }
      const down = e => { const q = place(e); if (q === 'brake') { e.preventDefault(); press(when(e)) } else if (q) press(when(e), e.clientX, e.clientY) }
      const key = e => { if (BRAKE.includes(e.code) && !typing(e)) { e.preventDefault(); if (!e.repeat) press(when(e)) } }
      this.end = v => { cancelAnimationFrame(raf); removeEventListener('pointerdown', down); removeEventListener('keydown', key); this.end = null; done(v) }
      addEventListener('pointerdown', down); addEventListener('keydown', key)
      const step = now => {
        const gap = now - prev; prev = now
        if (t0 === null) { // hold still, screen covered, until frames come evenly (on a slow computer about 2.5 s at most); then start the clock
          first ??= now; w.draw(0.02); steady = gap < 90 ? steady + 1 : 0
          if (steady < 4 && (++tries < 8 || now - first < 2500)) { raf = requestAnimationFrame(step); return }
          t0 = now; this.on.start()
        } else if (gap > 250) froze = true
        const t = (now - t0) / 1000
        w.draw(Math.min(t, end), tr)
        if (t >= end) return this.end({ sc, f, taps, tr, froze, end })
        raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
  }

  /** Run the picture backwards (or forwards) to another moment. */
  glide(from, to, tr, ms = 900) {
    this.stop()
    return new Promise(done => {
      let t0 = null, raf = 0
      this.end = v => { cancelAnimationFrame(raf); this.end = null; done(v) }
      const step = now => {
        t0 ??= now; const u = Math.min(1, (now - t0) / ms), k = u * u * (3 - 2 * u)
        this.w.draw(from + (to - from) * k, tr); if (u >= 1) return this.end(true); raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
  }

  /** Quiet riding behind a panel. next() gives the following road. slow() brakes, so people can try it. */
  cruise(next) {
    this.stop(); let sc = next(), t0 = null, raf = 0, t = 0, tr = Infinity
    this.w.load(sc)
    this.slow = () => { if (tr === Infinity) tr = t }
    this.end = () => { cancelAnimationFrame(raf); this.end = this.slow = null }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = now => {
      t0 ??= now; t = (now - t0) / 1000
      if (t > sc.T + 1.5 || t > tr + sc.v / decel(sc) + 1.6) { sc = next(); this.w.load(sc); t0 = now; t = 0; tr = Infinity; this.on.start() }
      this.w.draw(t, tr); if (!still) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }
}
