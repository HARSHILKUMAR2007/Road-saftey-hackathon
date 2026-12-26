// A simple engine note, made in code. Off until the rider turns it on. It never gives away a danger.
let A = null, on = false, a, b, out, wind
function build() {
  A = new AudioContext(); out = A.createGain(); out.gain.value = 0; const low = A.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 340; low.connect(out); out.connect(A.destination)
  a = A.createOscillator(); b = A.createOscillator(); a.type = b.type = 'sawtooth'; a.connect(low); b.connect(low); a.start(); b.start()
  const n = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = A.createBufferSource(), f = A.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 700; wind = A.createGain(); wind.gain.value = 0; s.connect(f); f.connect(wind); wind.connect(A.destination); s.start()
}
export const sound = {
  get on() { return on },
  toggle() { on = !on; if (on) { if (!A) build(); A.resume() } else this.speed(0); return on },
  /** v in m/s; 0 is silent. */
  speed(v) { if (!A) return; const t = A.currentTime, k = on && v > 0.3 ? 1 : 0; a.frequency.setTargetAtTime(34 + v * 4.4, t, 0.06); b.frequency.setTargetAtTime(17.4 + v * 2.2, t, 0.06); out.gain.setTargetAtTime(0.07 * k, t, 0.08); wind.gain.setTargetAtTime(k * v * 0.0032, t, 0.1) },
}
