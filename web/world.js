// The road, the street around it, light, weather and the rider's view.
import * as THREE from './vendor/three.module.min.js'
import { Bag, MAT, PLANE, build, canvas, cockpit, glow } from './models.js'
import { actorAt, ego } from './physics.js'
import { hash, rng } from './scenes.js'

const HALF = 4.6, FRONT = 7.4
const LOOK = {
  day: { top: '#3f8fd6', hor: '#dcecef', sun: [-0.42, 0.85, 0.45], sc: '#fff1d6', si: 2.5, sky: '#eef4f7', gr: '#cbb394', hi: 2.35, far: 330 },
  gold: { top: '#5b9bd0', hor: '#ffe6bf', sun: [-0.5, 0.56, 0.62], sc: '#ffd29a', si: 3.0, sky: '#f1ece2', gr: '#d3a878', hi: 2.05, far: 300 },
  dusk: { top: '#4a5a8f', hor: '#f3ab7c', sun: [0.35, 0.22, 0.75], sc: '#ff9f6b', si: 1.6, sky: '#b9bcd8', gr: '#94766b', hi: 1.7, far: 240 },
  night: { top: '#0a1230', hor: '#27304d', sun: [0.4, 0.8, 0.3], sc: '#9db4ff', si: 0.28, sky: '#6f7ba0', gr: '#3a3438', hi: 0.6, far: 170 },
}
const WALL = ['#e9c46a', '#e8a87c', '#8fc1b5', '#f1e3c6', '#d98f7a', '#a9c7d8', '#e6b8a2', '#cfd8a8', '#f0d9a0', '#c98b5e', '#dcd3c4', '#9fb8a0']
const SIGNS = [['शर्मा किराना', '#c62828', '#fff'], ['CHAI POINT', '#1f6f43', '#ffe9a8'], ['MOBILE REPAIR', '#1a4f9c', '#fff'], ['मेडिकल स्टोर', '#ffffff', '#1d7a3e'], ['SAI TAILORS', '#f4c20d', '#1c1c1c'], ['BHARAT SWEETS', '#d8431f', '#ffe9a8'],
  ['PUNCTURE SHOP', '#1f1f1f', '#ffcb05'], ['बुक डिपो', '#7a2f8a', '#fff'], ['ROYAL SALON', '#0f7c86', '#fff'], ['KRISHNA ELECTRICALS', '#f4c20d', '#b3202c'], ['FRESH JUICE', '#ee7b1c', '#fff'], ['राजू ढाबा', '#b3202c', '#ffe45c'],
  ['LAXMI JEWELLERS', '#6b1420', '#f0c75a'], ['PHOTO STUDIO', '#24508f', '#ffe45c'], ['BALAJI HARDWARE', '#2f6b3a', '#fff'], ['CYCLE STORE', '#e9e4d8', '#1a4f9c'], ['FASHION POINT', '#c2316f', '#fff'], ['कपड़ा भंडार', '#f0e2c0', '#8a1f2a'],
  ['DENTAL CLINIC', '#e8f3f5', '#0f6f8c'], ['XEROX & PRINT', '#1f1f1f', '#fff'], ['TYRE HOUSE', '#ffcb05', '#1c1c1c'], ['पान पैलेस', '#1c7a46', '#ffe45c'], ['BOMBAY BAKERY', '#7a4423', '#ffe9c8'], ['STATIONERY', '#2a6db0', '#fff']]
let sheet
const signSheet = () => (sheet ??= canvas(2048, 1024, g => {
  SIGNS.forEach(([t, bg, fg], i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.globalAlpha = 0.65; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.globalAlpha = 1
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 74; do { g.font = `800 ${z}px Overpass, "Nirmala UI", "Noto Sans Devanagari", sans-serif`; z -= 3 } while (g.measureText(t).width > 450); g.fillText(t, x + 256, y + 70)
  })
  // School warning sign, bottom row
  g.fillStyle = '#f4f3ee'; g.fillRect(0, 768, 1024, 256); g.fillStyle = '#d21f26'; g.beginPath(); g.moveTo(128, 782); g.lineTo(248, 1000); g.lineTo(8, 1000); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 826); g.lineTo(212, 980); g.lineTo(44, 980); g.fill(); g.fillStyle = '#111'
  for (const [x, k] of [[104, 1], [150, 0.82]]) { g.beginPath(); g.arc(x, 980 - 92 * k, 11 * k, 0, 7); g.fill(); g.fillRect(x - 11 * k, 980 - 80 * k, 22 * k, 40 * k); g.fillRect(x - 13 * k, 980 - 42 * k, 9 * k, 40 * k); g.fillRect(x + 5 * k, 980 - 42 * k, 9 * k, 40 * k) }
  // School wall mural
  g.fillStyle = '#f3dfae'; g.fillRect(1024, 768, 1024, 256); const C = ['#d8431f', '#1a6f8c', '#2f8a4a', '#e29a1c', '#8a2f6b']
  for (let i = 0; i < 9; i++) { const x = 1080 + i * 112; g.fillStyle = C[i % 5]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + 26 * Math.cos(k * 1.047), 958 + 26 * Math.sin(k * 1.047), 17, 10, k * 1.047, 0, 7); g.fill() } g.fillStyle = '#ffcb05'; g.beginPath(); g.arc(x, 958, 12, 0, 7); g.fill() }
  g.fillStyle = '#7a1f2a'; g.textAlign = 'center'; g.font = '800 72px Overpass, "Nirmala UI", sans-serif'; g.fillText('GOVT PRIMARY SCHOOL', 1536, 852)
}))
const signUV = i => [(i % 4) / 4, 1 - (Math.floor(i / 4) + 1) / 8, 0.25, 0.125]

const roads = {}
function roadMap(kind) {
  return (roads[kind] ??= (() => {
    const t = canvas(1024, 2048, (g, w, h) => {
      const r = rng(kind.length * 77), px = w / (HALF * 2), pz = h / 24
      g.fillStyle = kind === 'village' ? '#6d6a66' : '#5b5d61'; g.fillRect(0, 0, w, h)
      for (let i = 0; i < 26000; i++) { const v = 60 + r() * 75; g.fillStyle = `rgba(${v},${v},${v + 3},.35)`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
      for (const x of [1.5, 3.2, 6, 7.7]) { const q = g.createLinearGradient((x - 0.45) * px, 0, (x + 0.45) * px, 0); q.addColorStop(0, 'rgba(38,38,40,0)'); q.addColorStop(0.5, 'rgba(38,38,40,.28)'); q.addColorStop(1, 'rgba(38,38,40,0)'); g.fillStyle = q; g.fillRect((x - 0.45) * px, 0, 0.9 * px, h) }
      for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(62,63,66,${0.25 + r() * 0.25})`; const X = r() * w, Y = r() * h, W = 50 + r() * 130, Q = 60 + r() * 170; g.beginPath(); g.moveTo(X, Y + 8); g.lineTo(X + W * 0.6, Y); g.lineTo(X + W, Y + 14); g.lineTo(X + W - 6, Y + Q); g.lineTo(X + W * 0.3, Y + Q - 10); g.lineTo(X + 7, Y + Q); g.fill() }
      g.strokeStyle = 'rgba(35,35,37,.6)'; g.lineWidth = 2.5; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.5) * 70), (y += r() * 55)); g.stroke() }
      for (const f of [0, 1]) { const q = g.createLinearGradient(f * w, 0, f ? w - 1.15 * px : 1.15 * px, 0); q.addColorStop(0, 'rgba(186,158,116,.95)'); q.addColorStop(0.45, 'rgba(176,150,112,.5)'); q.addColorStop(1, 'rgba(170,146,110,0)'); g.fillStyle = q; g.fillRect(f ? w - 1.15 * px : 0, 0, 1.15 * px, h) }
      g.fillStyle = 'rgba(240,238,228,.9)'; for (let y = 0; y < 24; y += 6) g.fillRect(w / 2 - 0.07 * px, y * pz, 0.14 * px, 3 * pz)
      if (kind !== 'village') { g.fillStyle = 'rgba(240,238,228,.75)'; for (const x of [0.98, 8.12]) g.fillRect(x * px, 0, 0.1 * px, h) }
      g.globalCompositeOperation = 'destination-out'; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(91,93,97,.55)'; for (let i = 0; i < 260; i++) g.fillRect(r() * w, r() * h, 4 + r() * 16, 3 + r() * 9)
    })
    t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t
  })())
}

function tree(b, x, z, h, r, kind = 'neem') {
  const k = Math.floor(r() * 9)
  if (kind === 'pine') { b.cyl('#5a4030', 0.2, h * 0.3, x, h * 0.15, z); for (let i = 0; i < 5; i++) b.cone(i % 2 ? '#2f5a41' : '#274d38', h * (0.21 - i * 0.034), h * 0.3, x, h * (0.16 + i * 0.165), z, i); return }
  const C = kind === 'gulmohar' ? ['#d8452a', '#e2602f', '#5f8f3c', '#c93a26'] : [['#4f8a3c', '#5f9a45', '#447a36', '#6ea64c'], ['#5b8f3f', '#79a94b', '#4c7f38', '#86b356']][k & 1]
  b.cyl('#6a4b35', 0.17, h * 0.55, x, h * 0.27, z, 0, 0, 0.17); b.rod('#6a4b35', 0.08, [x, h * 0.45, z], [x + 0.9, h * 0.68, z + 0.2]); b.rod('#6a4b35', 0.08, [x, h * 0.45, z], [x - 0.8, h * 0.7, z - 0.3])
  const R = h * 0.17; for (const [a, y, d, q, c] of [[0, 0.74, 0, 1.3, 2], [1.35, 0.69, 0.5, 1, 0], [-1.35, 0.71, -0.2, 1.05, 1], [0.55, 0.83, -0.8, 1, 1], [-0.6, 0.86, 0.5, 1.05, 0], [0.15, 0.67, 1.1, 0.95, 0], [0.85, 0.92, 0.3, 0.85, 3], [-0.25, 1, -0.1, 0.8, 3], [-1.0, 0.63, 0.9, 0.7, 2]]) b.leaf(C[c], R * q, x + a * R, h * y, z + d * R, k + c + Math.round(q * 9), 0.8)
}

function shop(b, signs, lit, side, s, w, r, night, low) {
  const col = WALL[Math.floor(r() * WALL.length)], trim = r() < 0.5 ? '#f3ead8' : '#8a5a3f', fl = low ? Math.floor(r() * 1.5) : 1 + Math.floor(r() * 2.7), H = 3.7 + fl * 3, D = 8 + r() * 3, back = r() < 0.25 ? 0.7 : 0
  const fx = side * (FRONT + back), out = d => fx - side * d, ry = -side * Math.PI / 2, z = -s
  b.up(col, D, H, w - 0.08, fx + side * D / 2, 0, z); b.up('#8c7a66', 0.05, 0.55, w - 0.1, out(0.03), 0, z); b.up('#b7aa94', 0.8, 0.3, w - 0.4, out(0.4), 0, z)
  const n = w > 6.6 ? 2 : 1, ow = (w - 0.7) / n - 0.25
  for (let i = 0; i < n; i++) {
    const cz = z + (i - (n - 1) / 2) * (ow + 0.35), shut = r() < 0.22
    b.box(shut ? '#8f989c' : '#33271f', 0.05, 2.35, ow, out(0.03), 1.5, cz)
    if (shut) for (let y = 0.5; y < 2.6; y += 0.22) b.box('#79838a', 0.03, 0.03, ow, out(0.07), y, cz)
    else {
      lit.box('#ffd694', 0.02, 0.5, ow * 0.8, out(0.065), 2.35, cz)
      for (let k = 0; k < 7; k++) b.up(['#c9281f', '#f0b429', '#3b8f5a', '#2f6fae', '#efe7d6', '#d9762b'][Math.floor(r() * 6)], 0.32 + r() * 0.2, 0.25 + r() * 0.65, 0.34 + r() * 0.3, out(0.35 + r() * 0.25), 0.3, cz + (r() - 0.5) * (ow - 0.6))
    }
    const A = [['#c9281f', '#f4efe2'], ['#1f7a53', '#f4efe2'], ['#e29a1c', '#f7efd9'], ['#2a6db0', '#eef2f2']][Math.floor(r() * 4)], m = Math.max(4, Math.round(ow / 0.55))
    for (let k = 0; k < m; k++) b.box(A[k % 2], 1.45, 0.05, ow / m, out(0.7), 2.86, cz + (k - (m - 1) / 2) * ow / m, 0, 0, side * 0.24)
    signs.pic(signUV(Math.floor(r() * 24)), ow, ow > 3.4 ? 0.85 : 0.7, out(0.1), 3.5, cz, ry)
  }
  if (r() < 0.6) { const y = 4.6 + r() * 1.4, u = signUV(Math.floor(r() * 24)); signs.pic(u, 1.5, 0.62, out(0.95), y, z + w * 0.3); b.box('#3b3b3c', 1.56, 0.68, 0.06, out(0.95), y, z + w * 0.3 - 0.045) }
  for (let f = 0; f < fl; f++) {
    const y = 5.4 + f * 3, k = Math.max(1, Math.floor(w / 2.3)), balc = r() < 0.4
    for (let i = 0; i < k; i++) {
      const cz = z + (i - (k - 1) / 2) * (w / k), on = night && r() < 0.45
      b.box(trim, 0.07, 1.55, 1.2, out(0.03), y, cz); b.box('#35454e', 0.09, 1.32, 0.98, out(0.03), y, cz); b.box(trim, 0.1, 1.32, 0.05, out(0.035), y, cz); b.box(trim, 0.55, 0.08, 1.4, out(0.27), y + 0.86, cz)
      if (on) lit.box('#ffcf87', 0.02, 1.3, 0.94, out(0.085), y, cz)
      if (!balc && r() < 0.22) b.box('#e9e9e4', 0.34, 0.5, 0.75, out(0.22), y - 1.05, cz)
    }
    if (balc) {
      b.box('#e8dcc6', 1.0, 0.13, w * 0.86, out(0.5), y - 0.95, z); for (let q = 0; q < w * 0.86; q += 0.42) b.box('#4d5a5f', 0.03, 0.85, 0.03, out(0.96), y - 0.48, z - w * 0.43 + q); b.box('#4d5a5f', 0.05, 0.05, w * 0.86, out(0.96), y - 0.05, z)
      if (r() < 0.6) for (let q = 0; q < 4; q++) b.box(['#d8452a', '#f2f0ea', '#2f6fae', '#e2b33c'][q], 0.03, 0.62, 0.42, out(0.99), y - 0.36, z - w * 0.28 + q * 0.6)
    }
  }
  b.up(trim, D + 0.1, 0.16, w, fx + side * D / 2, H, z); b.up(col, 0.14, 0.75, w - 0.1, out(-0.1), H + 0.1, z)
  if (r() < 0.65) { const tx = fx + side * 1.9, tz = z + (r() - 0.5) * w * 0.4; b.up('#8f8a80', 1.3, 0.7, 1.3, tx, H, tz); b.cyl('#19191b', 0.58, 1.15, tx, H + 1.28, tz); b.dome('#19191b', 0.58, 0.25, 0.58, tx, H + 1.85, tz) }
}

function pole(b, lamps, side, s, night, wires, arm = true) {
  const x = side * 5.05, z = -s; b.cyl('#a7a49c', 0.1, 8.2, x, 4.1, z, 0, 0, 0.1); b.box('#6f6a62', 1.5, 0.09, 0.09, x, 7.7, z); b.box('#6f6a62', 1.1, 0.08, 0.08, x, 7.2, z); b.up('#51606a', 0.34, 0.5, 0.26, x, 1.3, z)
  if (arm) { b.rod('#8a8d8f', 0.035, [x, 6.4, z], [x - side * 1.7, 6.9, z]); b.box('#d8d9d6', 0.6, 0.1, 0.24, x - side * 1.9, 6.9, z); lamps.push([x - side * 1.9, 6.82, z]) }
  for (const d of [-0.7, -0.35, 0.35, 0.7]) wires.push([x + d, 7.76, z]); wires.push([x - 0.5, 7.25, z], [x + 0.5, 7.25, z])
}

/** Hills or skyline far away, as a painted strip around the rider. */
function ridge(color, snow, R, base, amp, seed) {
  const r = rng(seed), F = [1, 2.3, 4.7, 9.1, 19].map((f, i) => [f * (3 + r()), r() * 7, 1 / (i + 1.2)]), h = a => base + amp * Math.abs(F.reduce((q, [f, p, w]) => q + w * Math.sin(a * f + p), 0)) * 0.62
  const make = (lo, hi, c) => {
    const v = [], ix = [], N = 220
    for (let i = 0; i <= N; i++) { const a = -Math.PI * 0.62 + (i / N) * Math.PI * 1.24, x = Math.sin(a) * R, z = -Math.cos(a) * R; v.push(x, lo(a), z, x, hi(a), z); if (i < N) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix)
    return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide, depthWrite: false }))
  }
  const g = new THREE.Group(); g.add(make(() => -8, h, color)); if (snow) g.add(make(a => Math.min(h(a), base + amp * 0.52 + Math.sin(a * 61) * 3 + Math.sin(a * 23) * 5), h, snow)); return g
}

export class World {
  constructor(el) {
    this.el = el; const phone = matchMedia('(pointer:coarse)').matches
    this.gl = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' })
    this.ratio = Math.min(devicePixelRatio, phone ? 1.6 : 2); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap; this.gl.toneMapping = THREE.NeutralToneMapping
    this.shadow = phone ? 1024 : 2048; this.cam = new THREE.PerspectiveCamera(42, 1, 0.08, 900); this.rig = new THREE.Group(); this.cam.position.y = 1.46; this.rig.add(this.cam)
    this.bars = cockpit(); this.bars.position.y = 1.46; this.rig.add(this.bars); this.key = new THREE.PointLight('#fff', 0.9, 2.2, 1.2); this.key.position.set(-0.3, 1.95, 0.25); this.rig.add(this.key)
    this.resize()
  }
  resize() {
    const [w, h] = this.fixed ?? [this.el.clientWidth || 1, this.el.clientHeight || 1], a = w / h; this.gl.setPixelRatio(this.fixed ? 1 : this.ratio); this.gl.setSize(w, h, false); this.cam.aspect = a
    this.cam.fov = Math.min(68, Math.max(38, (2 * Math.atan((this.wide ?? 0.68) / a) * 180) / Math.PI)); this.cam.updateProjectionMatrix(); this.w = w; this.h = h
    const k = Math.tan((this.cam.fov * Math.PI) / 360) / 0.5, u = Math.min(k, Math.max(0.62, k * a * 0.62)); this.bars.scale.set(u, u, 1); this.bars.position.y = 1.46 - 0.35 * (k - u); if (this.off) this.shift(...this.off)
  }
  /** Draw a still picture now, and again whenever the screen changes size. */
  keep(draw) { this.still = draw; draw() }
  load(sc) {
    this.rig.rotation.set(0, 0, 0); this.cam.position.y = 1.46; this.bars.visible = true; this.hidden = null; this.wide = sc.walk ? 0.82 : 0.68
    this.scene?.traverse(o => { if (o.geometry && o.geometry !== PLANE && !this.bars.getObjectById(o.id)) o.geometry.dispose() })
    const S = (this.scene = new THREE.Scene()), L = LOOK[sc.time] ?? LOOK.day, night = sc.time === 'night', dim = night || sc.time === 'dusk', r = rng(hash(sc.type + sc.seed)), wet = sc.wet, fog = sc.weather === 'fog'
    this.sc = sc; this.night = night
    const hor = new THREE.Color(fog ? (night ? '#30364a' : '#d3d6d3') : wet ? (night ? '#1f2638' : '#aeb8bc') : L.hor), top = new THREE.Color(fog ? hor : wet ? (night ? '#0c1222' : '#77868f') : L.top), grey = fog || wet
    S.background = hor; S.fog = new THREE.Fog(hor, fog ? 6 : 45, fog ? 78 : wet ? 190 : L.far)
    const dir = new THREE.Vector3(...L.sun).normalize()
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 18), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: top }, h: { value: hor }, s: { value: dir }, k: { value: grey ? 0 : night ? 0.15 : 1 }, c: { value: night ? 0.05 : 0.55 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 t,h,s;uniform float k,c;
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=fract(sin(vec4(0,1,57,58)+dot(i,vec2(1.,57.)))*43758.5);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 o=mix(h,t,pow(clamp(y*1.7,0.,1.),.62));vec2 p=v.xz/(y+.12)*1.4;float m=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15;
        o=mix(o,mix(vec3(1.),h,.35),smoothstep(.52,.8,m)*c*smoothstep(.02,.2,y));o+=k*vec3(1.,.85,.6)*pow(max(dot(v,s),0.),220.);gl_FragColor=vec4(o,1.);
        #include <colorspace_fragment>
        }` })); this.sky.renderOrder = -10; S.add(this.sky)
    S.add(new THREE.HemisphereLight(grey ? '#e6ecee' : L.sky, L.gr, L.hi * (grey && !night ? 1.55 : 1)))
    const sun = (this.sun = new THREE.DirectionalLight(L.sc, L.si * (grey ? 0.25 : 1))); this.dir = dir; sun.castShadow = !night; sun.shadow.mapSize.setScalar(this.shadow); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 44, bottom: -30, near: 1, far: 160 }); S.add(sun, sun.target)
    this.back = new THREE.Group(); const E = sc.env, end = sc.v * sc.T + 170, mix = (c, a) => new THREE.Color(c).lerp(hor, a).getStyle()
    if (!fog) {
      if (E === 'hill') this.back.add(ridge(mix('#6f86a3', 0.35), night ? null : mix('#ffffff', 0.12), 640, 60, 150, 5), ridge(mix('#57738a', 0.25), null, 560, 28, 80, 9), ridge(mix('#3f6353', 0.15), null, 470, 10, 46, 12))
      else if (E === 'highway' || E === 'village') this.back.add(ridge(mix('#8ba0a8', 0.55), null, 640, 6, 30, 5), ridge(mix('#6c8f5e', 0.3), null, 480, 4, 8, 44))
      else this.back.add(ridge(mix('#a3a9ad', 0.5), null, 560, 10, 26, 15))
    }
    if (sc.walk) this.back.add(...this.back.children.map(o => { const c = o.clone(); c.rotation.y = Math.PI; return c }))
    S.add(this.back)
    // Road and ground
    const map = roadMap(E === 'village' ? 'village' : 'city').clone(); map.needsUpdate = true; map.repeat.set(1, (end + 40) / 24)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, end + 40), wet ? new THREE.MeshPhongMaterial({ map, color: '#8b9095', specular: '#aab4ba', shininess: 45 }) : new THREE.MeshLambertMaterial({ map })); road.rotation.x = -Math.PI / 2; road.position.z = -(end - 40) / 2 - 0; road.receiveShadow = true; S.add(road)
    const b = new Bag(true), flat = new Bag(), signs = new Bag(), lit = new Bag(), lamps = [], wires = [[], []], city = E === 'market' || E === 'school', H = sc.v * sc.T, gap = sc.gap
    const open = (side, s, w) => !(side < 0 && gap !== undefined && Math.abs(s - gap) < 3.1 + w), quiet = s => s > H - 34 && s < H + 4
    const land = E === 'hill' ? '#7d8a5a' : E === 'highway' ? '#9fa65c' : '#b59b74'
    flat.box(land, 700, 0.1, end + 500, 0, -0.09, -end / 2 - 100)
    for (const side of [-1, 1]) {
      if (city) {
        for (let s = -14; s < end; s += 0.9) if (open(side, s, 0)) b.up(Math.round(s / 0.9) % 2 ? '#f0bf18' : '#212122', 0.2, 0.2, 0.9, side * (HALF + 0.1), 0, -s)
        for (let s = -14; s < end; s += 2.4) if (open(side, s, 0.6)) b.up(['#c9bca5', '#c2b49b', '#cec2ac'][Math.floor(r() * 3)], FRONT + 0.8 - HALF - 0.2, 0.17, 2.38, side * (HALF + 0.2 + (FRONT + 0.6 - HALF) / 2), 0, -s)
        for (let s = -12; s < end;) { const w = 5 + r() * 3.6, c = s + w / 2; if (open(side, c, w / 2)) { if (E === 'school' && side < 0 && c > H - 46 && c < H - 2) { s += w; continue } shop(b, signs, lit, side, c, w, r, night) } s += w + (r() < 0.12 ? 1.5 : 0.05) }
        for (let s = -4 + (side > 0 ? 13 : 0); s < end; s += 26) if (open(side, s, 1) && !(side < 0 && Math.abs(s - H) < 3)) pole(b, lamps, side, s, night, wires[side > 0 ? 1 : 0])
        for (let s = 5 + r() * 8; s < end; s += 17 + r() * 15) if (open(side, s, 2) && !(side < 0 && quiet(s))) tree(b, side * 5.8, -s, 5.5 + r() * 2.4, r, r() < 0.3 ? 'gulmohar' : 'neem')
      } else {
        const c1 = E === 'hill' ? '#8d8468' : '#b99b70'; for (let s = -14; s < end; s += 3) flat.box(['#b3966c', c1, '#bda177'][Math.floor(r() * 3)], 3.2, 0.08, 3.02, side * (HALF + 1.55), -0.045, -s)
      }
    }
    if (gap !== undefined) { flat.box('#77736d', 17, 0.06, 5.8, -HALF - 8.4, -0.025, -gap); if (city) for (const d of [-3.05, 3.05]) b.up('#d8cbb2', 8, 2.1, 0.16, -FRONT - 4, 0, -gap + d) }
    if (E === 'school') {
      const a = H - 45, n = 42; b.up('#f3dfae', 0.25, 2.3, n, -FRONT - 0.13, 0, -a - n / 2); b.up('#b3452c', 0.45, 0.14, n + 0.2, -FRONT - 0.1, 2.3, -a - n / 2); for (let i = 0; i < 4; i++) signs.pic([0.5, 0, 0.5, 0.25], 9.6, 2.1, -FRONT + 0.02, 1.2, -a - 5.5 - i * 10.4, Math.PI / 2)
      b.up('#e8d2a0', 9, 7.4, 26, -FRONT - 11, 0, -a - n / 2); for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) b.box('#3b5560', 0.08, 1.5, 1.7, -FRONT - 6.46, 2.4 + f * 3.4, -a - 10 - i * 3.1); b.up('#b3452c', 9.6, 0.25, 26.6, -FRONT - 11, 7.4, -a - n / 2)
      for (let i = 0; i < 4; i++) tree(b, -FRONT - 3.2, -a - 4 - i * 11, 6.5, r); const z = -a + 5; b.cyl('#8f9396', 0.045, 2.9, -5.1, 1.45, z); signs.pic([0, 0, 0.125, 0.25], 0.95, 0.95, -5.1, 2.6, z + 0.03)
    }
    if (E === 'highway' || E === 'village') {
      for (const side of [-1, 1]) {
        for (let k = 0; k < 16; k++) flat.box(['#8fae4c', '#a7bb57', '#7d9f45', '#c2b45a'][(k + (side > 0 ? 1 : 0)) % 4], 6.8, 0.1, end + 60, side * (HALF + 7 + k * 7), -0.035 - k * 0.001, -end / 2)
        for (let s = 2 + r() * 8; s < end; s += 9 + r() * 9) { if (!open(side, s, 2) || (side < 0 && quiet(s))) continue; const x = side * (8.4 + r() * 1.6), h = 6.5 + r() * 3; tree(b, x, -s, h, r); b.cyl('#f4f1e8', 0.185, 0.5, x, 0.35, -s); b.cyl('#b3262a', 0.186, 0.3, x, 0.72, -s); b.cyl('#f4f1e8', 0.185, 0.2, x, 0.95, -s) }
        for (let s = 10; s < end; s += 34) if (open(side, s, 1) && side > 0) pole(b, lamps, side, s, night, wires[1], E === 'village')
        for (let i = 0; i < 14; i++) tree(b, side * (28 + r() * 50), -r() * end, 7 + r() * 5, r)
      }
      for (const s of [16, 66, 116, 166]) if (!quiet(s)) { b.up('#f4f1e8', 0.16, 0.6, 0.42, -5.6, 0, -s); b.dome('#f0bf18', 0.09, 0.26, 0.21, -5.6, 0.6, -s) }
      if (E === 'highway') { for (let s = -10; s < end; s += 4) { b.up('#9ea3a5', 0.12, 0.75, 0.12, 5.5, 0, -s); b.box('#c3c8ca', 0.06, 0.3, 4, 5.42, 0.62, -s - 2) } for (let s = 4; s < end; s += 12) { b.up('#f4f1e8', 0.09, 0.85, 0.09, -5.1, 0, -s); lit.box(night ? '#ff5a3c' : '#c9281f', 0.1, 0.09, 0.02, -5.1, 0.75, -s + 0.05) } }
      else for (let s = 0; s < end; s += 13 + r() * 9) for (const side of [-1, 1]) if (open(side, s, 4) && !(side < 0 && quiet(s) && gap === undefined)) { if (r() < 0.45) shop(b, signs, lit, side, s, 5.5, r, night, true); else { const x = side * (11 + r() * 2), c = ['#d9b48a', '#c98f6a', '#e6d3ae'][Math.floor(r() * 3)]; b.up(c, 5, 2.7, 6, x, 0, -s); b.side('#a8492f', [[-3.4, 2.6], [3.4, 2.6], [0, 4.4]], 5.8, x, 0, -s, 0.02); b.box('#4a3426', 0.05, 1.9, 0.95, x - side * 2.52, 0.95, -s); b.box('#35454e', 0.05, 0.8, 0.8, x - side * 2.52, 1.6, -s + 1.8) } }
      const hs = H + 60; b.rod('#6f6a62', 0.12, [-14, 0, -hs], [-14, 5, -hs]); b.rod('#6f6a62', 0.12, [-9, 0, -hs], [-9, 5, -hs]); b.box('#e9e4d8', 7.6, 3.4, 0.16, -11.5, 6.2, -hs); signs.pic(signUV(1), 7.3, 3.1, -11.5, 6.2, -hs + 0.1)
    }
    if (E === 'hill') {
      for (let s = -14; s < end; s += 3.2) for (let k = 0; k < 4; k++) b.leaf(['#8d7f6a', '#7b6f5c', '#988a72', '#6f7a52'][(k + Math.floor(r() * 3)) % 4], 2.1 + k * 1.0 + r(), -8.6 - k * 2.6, k * 2.5 + r(), -s - r() * 2, Math.floor(r() * 4), 1)
      for (let s = -8; s < end; s += 5.5) { tree(b, -13 - r() * 9, -s, 11 + r() * 6, r, 'pine'); if (r() < 0.7) tree(b, 11 + r() * 16, -s, 9 + r() * 6, r, 'pine') }
      for (let s = -14; s < end; s += 2.6) { b.up('#f0ece0', 0.4, 0.75, 1.7, 5.5, 0, -s); b.box('#1f1f20', 0.42, 0.22, 1.71, 5.5, 0.36, -s); b.box('#f0bf18', 0.42, 0.16, 1.71, 5.5, 0.62, -s) }
    }
    S.add(b.mesh(MAT.matt), flat.mesh(MAT.matt)); const sm = signs.v.length ? signs.mesh(new THREE.MeshLambertMaterial({ map: signSheet(), emissive: night ? '#8a8a8a' : '#000', emissiveMap: night ? signSheet() : null })) : null; if (sm) { sm.castShadow = false; S.add(sm) }
    if (lit.v.length) S.add(lit.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, color: dim ? '#fff' : '#b9a88c' }), false))
    const wv = []; for (const row of wires) for (let i = 0; i + 6 < row.length; i++) { const A = row[i], B = row[i + 6]; for (let k = 0; k < 7; k++) { const q = u => [A[0], A[1] - 0.9 * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u]; wv.push(...q(k / 7), ...q((k + 1) / 7)) } }
    if (wv.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3)); S.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2c2a28' }))) }
    if (dim) for (const p of lamps) if (p[2] > -end) { const h = glow('#ffca7a', 2.6); h.position.set(...p); S.add(h); if (night) { const q = glow('#ffb45e', 1), pool = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: q.material.map, color: '#8a5a26', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.scale.set(13, 15, 1); pool.position.set(p[0] * 0.85, 0.04, p[2]); S.add(pool) } }
    if (dim) { const f = (this.beam = new THREE.SpotLight('#fff1d2', night ? 260 : 60, (sc.sight ?? 38) + 16, 0.42, 0.75, 1.25)); f.position.set(0, 0.95, -0.6); f.target.position.set(0, 0.35, -18); this.rig.add(f, f.target) } else this.beam = null
    this.rain = null
    if (wet) { const N = 1100, v = new Float32Array(N * 6); this.drops = Array.from({ length: N }, () => [(r() - 0.5) * 16, r() * 8, -r() * 20]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dfe8ee', transparent: true, opacity: 0.45 })); this.rain.frustumCulled = false; this.rig.add(this.rain) }
    // Everything that moves
    this.items = sc.actors.map(a => { const g = build(a, dim); S.add(g); return { a, g } })
    if (E !== 'highway' && E !== 'hill') for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1, s = 14 + r() * (H + 40), w = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.5); if (side < 0 && (quiet(s) || !open(side, s, 3))) continue
      const a = { id: 'fp' + i, k: ['man', 'woman', 'elder', 'man', 'child'][Math.floor(r() * 5)], tint: Math.floor(r() * 6), path: [[0, side * (5.6 + r() * 1.1), s], [30, side * 6.2, s + w * 30]] }; const g = build(a, dim); S.add(g); this.items.push({ a, g, lift: city ? 0.17 : 0 })
    }
    if (city) for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, s = 10 + r() * (H + 50); if (side < 0 && (quiet(s) || !open(side, s, 2))) continue; const g = build({ k: 'bike', tint: Math.floor(r() * 6), rider: false }, false); g.position.set(side * 5.35, 0.17, -s); g.rotation.set(0, side * 1.1, 0.1); S.add(g) }
    if (sc.walk && this.beam) S.add(this.beam, this.beam.target)
    for (const o of [...this.rig.children]) if (o.isSpotLight && o !== this.beam) { this.rig.remove(o.target, o) }
    for (const o of [...this.rig.children]) if (o.isLineSegments && o !== this.rain) this.rig.remove(o)
    this.key.intensity = night ? 0.6 : 0; this.bars.userData.mirror.color.set(night ? '#2b3040' : sc.time === 'dusk' ? '#b9a9a6' : '#fff'); S.add(this.rig); this.resize()
  }
  draw(t, tr = Infinity) {
    const sc = this.sc, e = ego(sc, t, tr), k = e.v / 11, dip = t > tr && e.v > 0 ? Math.min(1, (t - tr) / 0.18) : 0
    this.rig.position.set(sc.x + Math.sin(t * 0.9) * 0.05 * k, Math.sin(t * 23) * 0.004 * k + Math.sin(t * 9.3) * 0.006 * k, -e.s); this.rig.rotation.z = Math.sin(t * 0.9 + 1.5) * 0.008 * k
    this.cam.rotation.x = -0.045 - dip * 0.018; this.bars.rotation.x = this.cam.rotation.x + dip * 0.012; this.bars.userData.speed(e.v * 3.6); this.bars.userData.brake(t > tr ? Math.min(1, (t - tr) / 0.12) : 0)
    this.sky.position.copy(this.rig.position); this.back.position.set(this.rig.position.x, 0, this.rig.position.z)
    this.light(-e.s - 16)
    this.pose(t, e.s - 14, e.s + 260); this.shower(t, e.s, k); this.gl.render(this.scene, this.cam)
  }
  /** Sunlight and shadows around one part of the road. */
  light(z) { const g = 104 / this.shadow; z = Math.round(z / g) * g; this.sun.target.position.set(0, 0, z); this.sun.position.set(this.dir.x * 70, this.dir.y * 70, z + this.dir.z * 70) }
  /** Put everything that moves in its place, and show only what is between from and to. */
  pose(t, from, to, at = actorAt) {
    for (const { a, g, lift } of this.items) {
      const p = at(a, t); g.position.set(p.x, lift ?? 0, -p.s); g.rotation.y = -p.yaw; g.visible = p.s > from && p.s < to && a.id !== this.hidden; g.userData.anim?.(t, p)
      const l = g.userData.lamps; if (l) { l.brake(!!a.brake?.some(([x, y]) => t >= x && t < y)); const f = a.blink?.find(([x, y]) => t >= x && t < y); if (l.left) { l.left(f?.[2] === 'left' && t % 0.8 < 0.45); l.right(f?.[2] === 'right' && t % 0.8 < 0.45) } l.head?.(!a.dark && (a.lamp || (this.night && a.path.length > 1))) }
    }
  }
  shower(t, s, k) {
    if (this.rain) { const v = this.rain.geometry.attributes.position; this.drops.forEach(([x, y, q], i) => { const h = (((y - t * 9) % 8) + 8) % 8, w = -(((-q + s) % 20) + 20) % 20; v.setXYZ(i * 2, x, h, w); v.setXYZ(i * 2 + 1, x + 0.02, h + 0.32, w - 0.05 * k) }); v.needsUpdate = true }
  }
  /** Look from any place. c: x across, s along the road, yaw (0 = the way the rider goes, PI/2 = right), pitch, roll, eye height, and the handlebar with its speed if riding. */
  view(t, c, at = actorAt) {
    this.rig.position.set(c.x, (c.eye ?? 1.56) - 1.46, -c.s); this.rig.rotation.set(0, -c.yaw, c.roll ?? 0); this.cam.rotation.x = c.pitch ?? 0; this.bars.visible = c.kmh !== undefined
    if (this.bars.visible) { this.bars.rotation.x = this.cam.rotation.x; this.bars.userData.speed(c.kmh) }
    if (this.beam && c.beam) { const { x, s, dir } = c.beam; this.beam.position.set(x, 0.95, -s - dir * 0.7); this.beam.target.position.set(x, 0.35, -s - dir * 18) }
    this.sky.position.copy(this.rig.position); this.back.position.set(this.rig.position.x, 0, this.rig.position.z); this.light(-c.s); this.pose(t, -36, this.sc.S + 172, at); this.shower(t, c.s, 0); this.gl.render(this.scene, this.cam)
  }
  /** Move the vanishing point, as a share of the screen, to leave room for a panel. */
  shift(x = 0, y = 0) { this.off = [x, y]; if (x || y) this.cam.setViewOffset(this.w, this.h, -x * this.w, -y * this.h, this.w, this.h); else this.cam.clearViewOffset() }
  /** A small still picture of one moment, with the clue circled. */
  photo(sc, t, W = 480, H = 270) {
    const old = this.off; this.fixed = [W, H]; this.load(sc); this.shift(); this.bars.visible = false; this.cam.zoom = 1.6; this.cam.updateProjectionMatrix(); this.draw(t); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(this.el, 0, 0, W, H)
    const p = sc.clue && this.spot(sc.clue.id, sc.clue.y); if (p?.front) { g.lineWidth = 5; g.strokeStyle = '#ffcb05'; g.beginPath(); g.arc(p.x, p.y, Math.max(24, p.r * 0.75), 0, 7); g.stroke() }
    this.fixed = null; this.bars.visible = true; this.cam.zoom = 1; this.resize(); if (old) this.shift(...old); return c
  }
  /** Where an actor is on the screen, for pointing at it. */
  spot(id, y = 1) {
    const it = this.items.find(i => i.a.id === id); if (!it) return null
    const p = it.g.position.clone(); p.y += y; const far = p.distanceTo(this.rig.position); p.project(this.cam); return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h, r: Math.max(26, Math.min(130, (1.5 / far) * this.h * 1.1)), front: p.z < 1, far }
  }
}
