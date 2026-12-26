// Everything on the road, built from simple shapes in code. No downloaded 3D models.
// Every model faces -Z (away from the rider) and stands on y = 0.
import * as THREE from './vendor/three.module.min.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color()
const PRIM = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.CylinderGeometry(0.02, 1, 1, 9),
  ball: new THREE.SphereGeometry(1, 16, 11), dome: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  visor: new THREE.SphereGeometry(1, 14, 5, Math.PI * 1.5 - 1.05, 2.1, 1.27, 0.62), // the front of a helmet, facing -Z
}
const LEAF = [0, 1, 2, 3].map(k => {
  const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position
  for (let i = 0; i < P.count; i++) {
    _p.fromBufferAttribute(P, i)
    const h = Math.sin(_p.x * 12.9 + _p.y * 78.2 + _p.z * 37.7 + k * 9.1) * 43758.5
    _p.multiplyScalar(0.84 + 0.3 * (h - Math.floor(h))); P.setXYZ(i, _p.x, _p.y, _p.z)
  }
  g.computeVertexNormals(); return g
})
const shapes = new Map()

/** Collects coloured shapes into one mesh, so a whole vehicle or street is a single draw call. */
export class Bag {
  constructor(ground = false) { this.v = []; this.n = []; this.c = []; this.i = []; this.u = []; this.k = 0; this.ground = ground }
  put(g, col, m, uv) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; _c.set(col); _n.getNormalMatrix(m)
    const { r, g: gg, b } = _c
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(m); this.v.push(_p.x, _p.y, _p.z)
      const f = this.ground ? 0.7 + 0.3 * Math.min(1, Math.max(0, _p.y) / 2.6) : 1
      this.c.push(r * f, gg * f, b * f)
      _p.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_p.x, _p.y, _p.z)
      if (uv) this.u.push(uv[0] + U.getX(i) * uv[2], uv[1] + U.getY(i) * uv[3])
    }
    if (g.index) for (let j = 0; j < g.index.count; j++) this.i.push(g.index.getX(j) + this.k)
    else for (let j = 0; j < P.count; j++) this.i.push(j + this.k)
    this.k += P.count; return this
  }
  at(x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { return _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz)) }
  box(c, w, h, d, x, y, z, ry, rx, rz) { return this.put(PRIM.box, c, this.at(x, y, z, w, h, d, ry, rx, rz)) }
  up(c, w, h, d, x, y, z, ry) { return this.box(c, w, h, d, x, y + h / 2, z, ry) }
  cyl(c, r, h, x, y, z, rx, rz, r2) { return this.put(PRIM.cyl, c, this.at(x, y, z, r, h, r2 ?? r, 0, rx, rz)) }
  cone(c, r, h, x, y, z, ry) { return this.put(PRIM.cone, c, this.at(x, y + h / 2, z, r, h, r, ry)) }
  ball(c, rx, ry, rz, x, y, z, ax, az) { return this.put(PRIM.ball, c, this.at(x, y, z, rx, ry, rz, 0, ax, az)) }
  dome(c, rx, ry, rz, x, y, z, ax) { return this.put(PRIM.dome, c, this.at(x, y, z, rx, ry, rz, 0, ax)) }
  leaf(c, r, x, y, z, k = 0, sy = 0.85) { return this.put(LEAF[k & 3], c, this.at(x, y, z, r, r * sy, r, k * 1.7)) }
  /** Rod between two points. */
  rod(c, r, a, b) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length()
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    return this.put(PRIM.cyl, c, _m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(r, L, r)))
  }
  /** Side outline [forward, up] stretched across a width, with soft edges. */
  side(c, pts, w, x = 0, y = 0, z = 0, bev = 0.05) {
    const key = JSON.stringify([pts, w, bev])
    let g = shapes.get(key)
    if (!g) {
      const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))
      g = new THREE.ExtrudeGeometry(sh, { depth: w - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, steps: 1 })
      g.translate(0, 0, -(w - 2 * bev) / 2); g.rotateY(Math.PI / 2); shapes.set(key, g)
    }
    return this.put(g, c, this.at(x, y, z, 1, 1, 1))
  }
  /** Flat picture facing the rider (+Z) unless turned. uv = [u, v, width, height] in the picture sheet. */
  pic(uv, w, h, x, y, z, ry = 0) { return this.put(PLANE, '#fff', this.at(x, y, z, w, h, 1, ry), uv) }
  mesh(mat, shadow = true) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2))
    g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m
  }
}
const PLANE = new THREE.PlaneGeometry(1, 1)

export const MAT = {
  matt: new THREE.MeshLambertMaterial({ vertexColors: true }),
  gloss: new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#3a3a3a' }),
}

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
let halo
export function glow(color, size) {
  halo ??= canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) })
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }))
  s.scale.setScalar(size); return s
}

/** A lamp that can be switched. */
function lamp(root, on, off, size, list, night) {
  const mat = new THREE.MeshBasicMaterial({ color: off, toneMapped: false })
  const g = list.map(p => {
    const m = new THREE.Mesh(PRIM.box, mat); m.position.set(...p); m.scale.set(...size); root.add(m)
    const h = glow(on, night ? 1.5 : 0.75); h.position.set(p[0], p[1], p[2] + Math.sign(p[2]) * 0.12); h.visible = false; root.add(h); return h
  })
  return lit => { mat.color.set(lit ? on : off); for (const h of g) h.visible = lit }
}

function wheel(b, x, z, r, w = 0.12) {
  b.cyl('#1b1b1c', r, w, x, r, z, 0, Math.PI / 2); b.cyl('#a9abad', r * 0.55, w + 0.02, x, r, z, 0, Math.PI / 2); b.cyl('#4b4d50', r * 0.2, w + 0.05, x, r, z, 0, Math.PI / 2)
}

function auto(a, night) {
  const g = new THREE.Group(), b = new Bag(), green = a.tint % 3 !== 0, body = green ? '#1f8a4c' : '#1d1d1f', top = green ? '#f6c514' : '#f2b90c'
  b.side(body, [[-1.28, 0.32], [-1.3, 0.98], [-0.62, 0.98], [-0.5, 0.5], [0.42, 0.5], [0.55, 0.95], [0.86, 0.92], [1.16, 0.62], [1.2, 0.4], [0.9, 0.3]], 1.26)
  b.side(top, [[-1.29, 0.96], [-1.27, 1.6], [-1.02, 1.75], [0.5, 1.75], [0.74, 1.62], [0.66, 1.57], [0.45, 1.66], [-0.96, 1.66], [-1.16, 1.54], [-1.18, 0.96]], 1.28)
  b.box('#151516', 1.14, 0.5, 0.03, 0, 1.31, 1.255, 0, -0.03); b.box(top, 1.2, 0.09, 0.05, 0, 1.0, 1.29)
  b.box('#2c3338', 1.08, 0.72, 0.03, 0, 1.24, -0.72, 0, 0.32); b.box('#e8e6df', 1.12, 0.05, 0.05, 0, 0.88, -0.83)
  for (const x of [-0.6, 0.6]) { b.rod('#1d1d1f', 0.022, [x, 0.95, -0.55], [x, 1.68, -0.5]); b.rod('#1d1d1f', 0.022, [x, 0.95, 0.5], [x, 1.68, 0.5]) }
  b.box('#5b3a29', 1.1, 0.16, 0.5, 0, 0.72, 0.75); b.box('#5b3a29', 1.1, 0.5, 0.1, 0, 1.0, 1.05); b.box('#3a3a3c', 0.5, 0.12, 0.35, 0, 0.72, -0.1)
  b.ball('#c9b08a', 0.17, 0.24, 0.12, 0, 1.03, -0.1); b.ball('#8a5a3c', 0.1, 0.12, 0.11, 0, 1.38, -0.12); b.dome('#1a1512', 0.107, 0.12, 0.117, 0, 1.4, -0.1)
  wheel(b, -0.56, 0.86, 0.22); wheel(b, 0.56, 0.86, 0.22); wheel(b, 0, -1.02, 0.22); b.box(body, 0.26, 0.1, 0.52, 0, 0.5, -1.04)
  b.box('#f4f4ee', 0.44, 0.13, 0.02, 0, 0.44, 1.33); b.box('#111', 0.36, 0.05, 0.022, 0, 0.44, 1.332); b.box('#2a2a2b', 1.2, 0.08, 0.06, 0, 0.33, 1.3)
  b.ball('#efeee8', 0.1, 0.1, 0.05, 0, 0.72, -1.17)
  g.add(b.mesh(MAT.gloss))
  g.userData.lamps = { brake: lamp(g, '#ff2a1a', '#7a1712', [0.16, 0.09, 0.04], [[-0.5, 0.72, 1.31], [0.5, 0.72, 1.31]], night), left: lamp(g, '#ffae00', '#8a5a10', [0.1, 0.07, 0.04], [[-0.5, 0.86, 1.31]], night), right: lamp(g, '#ffae00', '#8a5a10', [0.1, 0.07, 0.04], [[0.5, 0.86, 1.31]], night), head: lamp(g, '#fff3cf', '#d8d4c6', [0.14, 0.14, 0.03], [[0, 0.72, -1.22]], night) }
  return g
}

const PAINT = ['#d9d9d6', '#b3202c', '#f4f3ee', '#2f6f9f', '#7d8387', '#c65a1e']
function car(a, night) {
  const g = new THREE.Group(), b = new Bag(), c = PAINT[a.tint % 6]
  b.side(c, [[-1.88, 0.3], [-1.94, 0.62], [-1.86, 0.92], [-1.5, 0.98], [0.95, 0.96], [1.62, 0.83], [1.9, 0.62], [1.9, 0.36], [1.75, 0.27]], 1.64, 0, 0, 0, 0.09)
  b.side('#20272c', [[-1.72, 0.93], [-1.5, 1.38], [-1.3, 1.44], [0.12, 1.44], [0.92, 0.93]], 1.42, 0, 0, 0, 0.07)
  b.side(c, [[-1.56, 1.4], [-1.34, 1.5], [0.02, 1.5], [0.26, 1.42], [0.05, 1.42], [-1.3, 1.42]], 1.4, 0, 0, 0, 0.03)
  for (const x of [-0.7, 0.7]) { b.rod(c, 0.035, [x, 0.96, 0.42], [x, 1.44, 0.42]); b.rod(c, 0.04, [x, 0.95, 1.6], [x * 0.96, 1.44, 1.36]); b.rod(c, 0.035, [x, 0.95, -0.9], [x * 0.94, 1.44, -0.12]) }
  for (const z of [-1.18, 1.18]) for (const x of [-0.74, 0.74]) { b.cyl('#141415', 0.36, 0.1, x, 0.33, z, 0, Math.PI / 2); wheel(b, x * 1.04, z, 0.3, 0.16) }
  for (const x of [-0.92, 0.92]) b.ball(c, 0.09, 0.07, 0.06, x, 1.02, -0.55)
  b.box('#f4f4ee', 0.5, 0.12, 0.02, 0, 0.6, 1.95); b.box('#111', 0.4, 0.045, 0.022, 0, 0.6, 1.952); b.box('#f4f4ee', 0.5, 0.12, 0.02, 0, 0.45, -1.92)
  b.box('#2a2a2c', 1.5, 0.12, 0.06, 0, 0.36, 1.9); b.box('#222', 1.0, 0.14, 0.03, 0, 0.62, -1.9); b.box('#d8dadb', 1.0, 0.02, 0.03, 0, 0.72, 1.92)
  if (a.driver) { b.ball('#7a4b30', 0.1, 0.13, 0.11, 0.36, 1.22, 0.1); b.dome('#17120f', 0.108, 0.13, 0.12, 0.36, 1.24, 0.12) }
  g.add(b.mesh(MAT.gloss))
  g.userData.lamps = { brake: lamp(g, '#ff2a1a', '#8c1a14', [0.24, 0.13, 0.04], [[-0.62, 0.8, 1.9], [0.62, 0.8, 1.9]], night), left: lamp(g, '#ffae00', '#94661c', [0.1, 0.12, 0.04], [[-0.77, 0.8, 1.86]], night), right: lamp(g, '#ffae00', '#94661c', [0.1, 0.12, 0.04], [[0.77, 0.8, 1.86]], night), head: lamp(g, '#fff6dc', '#e4e6e4', [0.3, 0.12, 0.04], [[-0.6, 0.66, -1.88], [0.6, 0.66, -1.88]], night) }
  return g
}

function bus(a, night) {
  const g = new THREE.Group(), b = new Bag(), [c, d] = [['#c62f2b', '#f2e6cf'], ['#1f6fae', '#eef1ee'], ['#e58a1f', '#f6ecd6']][a.tint % 3]
  b.side(c, [[-4.95, 0.42], [-4.98, 1.45], [4.9, 1.45], [4.98, 0.9], [4.9, 0.42]], 2.44, 0, 0, 0, 0.08)
  b.side(d, [[-4.98, 1.42], [-4.92, 2.86], [-4.7, 3.02], [4.55, 3.02], [4.86, 2.8], [4.94, 1.42]], 2.44, 0, 0, 0, 0.1)
  b.box(c, 2.46, 0.14, 9.7, 0, 2.72, 0)
  for (let z = -3.9; z < 4.6; z += 1.12) for (const x of [-1.215, 1.215]) b.box('#1f2a31', 0.03, 0.78, 0.92, x, 2.12, z)
  b.box('#1f2a31', 2.1, 1.12, 0.04, 0, 2.06, -4.93, 0, 0.04); b.box('#1f2a31', 1.7, 0.72, 0.04, 0, 2.14, 4.99); b.box(d, 0.06, 0.74, 0.05, 0, 2.14, 5.0)
  b.box('#26231f', 0.04, 1.9, 0.95, -1.225, 1.45, -3.9); b.box('#e9e4d4', 1.5, 0.24, 0.03, 0, 2.86, 4.96); b.box('#f5c518', 1.9, 0.2, 0.03, 0, 1.2, 5.0)
  b.box('#f4f4ee', 0.55, 0.16, 0.02, 0, 0.8, 5.01); b.box('#111', 0.44, 0.06, 0.022, 0, 0.8, 5.012); b.box('#2b2b2c', 2.42, 0.18, 0.12, 0, 0.45, 5.0); b.box('#2b2b2c', 2.42, 0.18, 0.12, 0, 0.45, -5.0)
  b.box('#8a8d8f', 1.6, 0.1, 3.4, 0, 3.08, 1.2)
  for (const z of [-3.1, 2.9]) for (const x of [-1.04, 1.04]) wheel(b, x, z, 0.48, 0.3)
  g.add(b.mesh(MAT.gloss))
  g.userData.lamps = { brake: lamp(g, '#ff2a1a', '#8c1a14', [0.2, 0.3, 0.04], [[-1.05, 1.0, 5.0], [1.05, 1.0, 5.0]], night), left: lamp(g, '#ffae00', '#94661c', [0.2, 0.16, 0.04], [[-1.05, 1.28, 5.0]], night), right: lamp(g, '#ffae00', '#94661c', [0.2, 0.16, 0.04], [[1.05, 1.28, 5.0]], night), head: lamp(g, '#fff6dc', '#e4e6e4', [0.3, 0.2, 0.04], [[-0.9, 0.85, -4.99], [0.9, 0.85, -4.99]], night) }
  return g
}

let hornOk
function truck(a, night) {
  const g = new THREE.Group(), b = new Bag(), c = ['#e07a1f', '#2a6db0', '#d9a514'][a.tint % 3], dim = a.dark ? 0.55 : 1, k = h => '#' + new THREE.Color(h).multiplyScalar(dim).getHexString()
  b.side(k(c), [[2.35, 0.6], [2.35, 2.55], [2.6, 2.72], [3.75, 2.72], [3.95, 1.7], [4, 0.6]], 2.3, 0, 0, 0, 0.08)
  b.box('#1b2429', 2.0, 0.82, 0.04, 0, 2.12, -3.9, 0, 0.12); for (const x of [-1.15, 1.15]) b.box('#1b2429', 0.03, 0.7, 0.9, x, 2.05, -3.25)
  b.up(k('#7a4a2a'), 2.44, 0.18, 6.4, 0, 0.98, 0.85)
  for (const x of [-1.19, 1.19]) { b.up(k('#a8632f'), 0.07, 1.6, 6.3, x, 1.14, 0.85); for (let z = -2.1; z < 4; z += 1) b.up(k('#f0c22b'), 0.1, 1.62, 0.1, x, 1.14, z + 0.35) }
  b.up(k('#a8632f'), 2.44, 1.6, 0.07, 0, 1.14, -2.28); b.up(k('#a8632f'), 2.44, 1.6, 0.07, 0, 1.14, 3.98)
  b.side(k('#6d6a52'), [[-3.95, 2.7], [-3.6, 3.12], [1.9, 3.12], [2.25, 2.7]], 2.36, 0, 0, 0, 0.1)
  b.box('#29292a', 2.3, 0.14, 0.14, 0, 0.62, 4.0); b.box('#3b3b3d', 0.8, 0.22, 7.4, 0, 0.78, 0.2)
  for (const z of [-3.05, 2.0, 3.05]) for (const x of [-1.0, 1.0]) wheel(b, x, z, 0.48, 0.28)
  g.add(b.mesh(MAT.matt))
  hornOk ??= canvas(512, 330, (q, w, h) => {
    q.fillStyle = '#b5451f'; q.fillRect(0, 0, w, h); q.fillStyle = '#f0c22b'; q.fillRect(0, 0, w, 14); q.fillRect(0, h - 14, w, 14); q.fillRect(0, h * 0.62, w, 8)
    q.textAlign = 'center'; q.font = '800 62px Overpass, Arial'; q.fillStyle = '#fff6d8'; q.fillText('HORN OK', w / 2, 92); q.fillText('PLEASE', w / 2, 160)
    q.fillStyle = '#1f7a49'; for (const x of [62, 450]) { for (let i = 0; i < 8; i++) { q.beginPath(); q.ellipse(x + 26 * Math.cos(i * 0.785), 100 + 26 * Math.sin(i * 0.785), 15, 9, i * 0.785, 0, 7); q.fillStyle = i % 2 ? '#f0c22b' : '#e9e1cf'; q.fill() } q.beginPath(); q.arc(x, 100, 13, 0, 7); q.fillStyle = '#17684a'; q.fill() }
    q.fillStyle = '#fff6d8'; q.font = '700 44px "Nirmala UI", "Noto Sans Devanagari", sans-serif'; q.fillText('फिर मिलेंगे', w / 2, 275)
  })
  const back = new THREE.Mesh(PLANE, new THREE.MeshLambertMaterial({ map: hornOk, color: a.dark ? '#777' : '#fff' })); back.scale.set(2.36, 1.52, 1); back.position.set(0, 1.94, 4.03); g.add(back)
  g.userData.lamps = { brake: lamp(g, '#ff2a1a', a.dark ? '#2a0b09' : '#7a1712', [0.18, 0.12, 0.04], [[-0.95, 0.85, 4.03], [0.95, 0.85, 4.03]], night), head: lamp(g, '#fff6dc', '#d8d4c6', [0.26, 0.2, 0.04], [[-0.8, 1.0, -4.02], [0.8, 1.0, -4.02]], night) }
  return g
}

const SKIN = ['#8d5a3b', '#a36a45', '#74472e', '#b27a52', '#8d5a3b', '#9a6240'], SHIRT = ['#d8e2ea', '#b8452f', '#2f6b8f', '#e0b44a', '#5f7f4c', '#8a4a74'], HELMET = ['#1b1b1d', '#c9281f', '#f2f1ec', '#1b1b1d', '#2f5f9e', '#e3a51a']
function bike(a, night) {
  const g = new THREE.Group(), b = new Bag(), t = a.tint, c = ['#b3202c', '#1c1c1f', '#2456a4', '#1c1c1f', '#6b6f73', '#c65a1e'][t % 6], rider = a.rider !== false
  wheel(b, 0, 0.66, 0.3, 0.1); wheel(b, 0, -0.68, 0.3, 0.09)
  b.side(c, [[-0.05, 0.72], [0.05, 0.92], [0.42, 0.93], [0.52, 0.78], [0.3, 0.68]], 0.27, 0, 0, 0, 0.06); b.side('#19191a', [[-0.85, 0.82], [-0.78, 0.9], [0.05, 0.86], [0.05, 0.77], [-0.75, 0.74]], 0.25, 0, 0, 0, 0.04)
  b.side(c, [[-0.95, 0.72], [-0.88, 0.84], [-0.35, 0.78], [-0.4, 0.58]], 0.2, 0, 0, 0, 0.04); b.box('#55585b', 0.24, 0.32, 0.36, 0, 0.45, -0.05); b.rod('#8f9396', 0.04, [0.14, 0.33, -0.05], [0.16, 0.38, 0.85])
  b.rod('#a4a8ab', 0.025, [-0.08, 0.3, -0.68], [-0.08, 0.95, -0.47]); b.rod('#a4a8ab', 0.025, [0.08, 0.3, -0.68], [0.08, 0.95, -0.47]); b.rod('#202021', 0.02, [-0.34, 1.02, -0.38], [0.34, 1.02, -0.38])
  b.box('#19191a', 0.16, 0.05, 0.5, 0, 0.64, 0.72, 0, -0.2); b.box('#f4f4ee', 0.22, 0.13, 0.02, 0, 0.55, 0.98); b.box('#111', 0.17, 0.045, 0.022, 0, 0.55, 0.982)
  b.ball(c, 0.11, 0.12, 0.09, 0, 0.9, -0.56); for (const x of [-0.36, 0.36]) { b.rod('#202021', 0.012, [x * 0.8, 1.02, -0.38], [x, 1.2, -0.4]); b.ball('#202021', 0.07, 0.05, 0.02, x, 1.22, -0.4) }
  if (rider) {
    const s = SHIRT[t % 6], k = SKIN[t % 6], p = '#33383f'
    for (const x of [-0.14, 0.14]) { b.rod(p, 0.075, [x * 0.8, 0.88, 0.2], [x * 1.25, 0.78, -0.22]); b.rod(p, 0.058, [x * 1.25, 0.78, -0.22], [x * 1.2, 0.36, -0.02]); b.box('#1d1a18', 0.1, 0.08, 0.26, x * 1.2, 0.33, -0.08) }
    b.ball(s, 0.2, 0.3, 0.14, 0, 1.15, 0.13, 0.16); b.ball(s, 0.23, 0.11, 0.12, 0, 1.35, 0.08)
    for (const x of [-0.22, 0.22]) { b.rod(s, 0.052, [x, 1.36, 0.08], [x * 1.4, 1.14, -0.12]); b.rod(k, 0.042, [x * 1.4, 1.14, -0.12], [x * 1.35, 1.03, -0.36]) }
    b.ball(HELMET[t % 6], 0.145, 0.155, 0.165, 0, 1.6, 0.03); b.put(PRIM.visor, '#101418', b.at(0, 1.6, 0.03, 0.15, 0.16, 0.171)); b.cyl(k, 0.05, 0.12, 0, 1.45, 0.04)
  }
  g.add(b.mesh(MAT.gloss))
  g.userData.lamps = { brake: lamp(g, '#ff2a1a', '#8c1a14', [0.13, 0.07, 0.04], [[0, 0.77, 0.96]], night), head: lamp(g, '#fff3cf', '#e2dfd2', [0.13, 0.13, 0.03], [[0, 0.9, -0.65]], night) }
  return g
}

function limb(root, c, r, len, x, y, foot) {
  const p = new THREE.Group(), b = new Bag(); b.cyl(c, r, len, 0, -len / 2, 0, 0, 0); b.ball(c, r, r, r, 0, 0, 0)
  if (foot) b.box(foot, r * 1.5, 0.06, 0.2, 0, -len + 0.02, -0.05); else b.ball(root.userData.skin, r * 1.05, r * 1.4, r * 1.05, 0, -len - 0.02, 0)
  p.add(b.mesh(MAT.matt)); p.position.set(x, y, 0); root.add(p); return p
}
function person(a) {
  const g = new THREE.Group(), t = a.tint, k = a.k, skin = SKIN[t % 6], b = new Bag(), body = new THREE.Group(); g.userData.skin = skin; body.userData.skin = skin
  const child = k === 'child', old = k === 'elder', her = k === 'woman'
  const shirt = child ? '#f3f3ef' : old ? '#efe9dc' : her ? ['#c2272d', '#d9762b', '#8a2f6b', '#1f7a6d', '#d4a017', '#3c5aa6'][t % 6] : SHIRT[t % 6], leg = child ? '#2d4a7c' : old ? '#e6dfcf' : '#3a3f47'
  b.ball(shirt, 0.19, 0.31, 0.125, 0, 1.13, 0); b.ball(shirt, 0.225, 0.1, 0.12, 0, 1.36, 0); b.ball(leg, 0.165, 0.13, 0.12, 0, 0.87, 0)
  b.cyl(skin, 0.05, 0.12, 0, 1.46, 0); b.ball(skin, 0.1, 0.13, 0.112, 0, 1.6, 0)
  b.dome(old ? '#e4e2dd' : '#17120f', 0.11, 0.135, 0.123, 0, 1.612, 0.012, 0.22); if (her) b.ball('#17120f', 0.06, 0.06, 0.06, 0, 1.58, 0.13)
  b.ball(skin, 0.018, 0.022, 0.03, 0, 1.59, -0.112)
  if (her) { b.put(PRIM.cyl, shirt, b.at(0, 0.5, 0, 0.23, 0.84, 0.21)); b.cone(shirt, 0.31, 0.95, 0, 0.06, 0); b.box('#f0c75a', 0.5, 0.04, 0.44, 0, 0.1, 0); b.box('#f0c75a', 0.09, 0.62, 0.02, 0.02, 1.16, -0.128, 0, 0, 0.62) }
  if (old) { b.cyl(shirt, 0.2, 0.5, 0, 0.78, 0, 0, 0, 0.16); b.box('#f4f1e9', 0.3, 0.05, 0.3, 0, 1.44, 0) }
  if (child) { b.box('#c9281f', 0.05, 0.26, 0.02, 0, 1.2, -0.128); b.box(['#d9762b', '#3b7f4a', '#7a3f8f'][t % 3], 0.3, 0.38, 0.16, 0, 1.16, 0.17); b.box('#222', 0.26, 0.05, 0.02, 0, 1.1, 0.255) }
  const torso = b.mesh(MAT.matt); body.add(torso); g.add(body)
  const L = limb(g, leg, 0.065, 0.8, -0.085, 0.85, '#2a211b'), R = limb(g, leg, 0.065, 0.8, 0.085, 0.85, '#2a211b')
  const la = limb(body, shirt, 0.045, 0.52, -0.235, 1.37), ra = limb(body, shirt, 0.045, 0.52, 0.235, 1.37)
  if (old) { body.rotation.x = -0.16; const s = new Bag(); s.rod('#6b4527', 0.016, [0, -0.5, -0.06], [0, -1.2, -0.3]); ra.add(s.mesh(MAT.matt)); ra.rotation.x = 0.35 }
  const h = { child: 0.72, elder: 0.96, woman: 0.95, man: 1.02 }[k]; g.scale.setScalar(h)
  g.userData.anim = (time, p) => {
    const w = p.speed > 0.05 ? time * (5 + p.speed * 1.5) + t : 0, A = p.speed > 0.05 ? Math.min(0.75, 0.3 + p.speed * 0.17) * (her ? 0.6 : 1) : 0
    L.rotation.x = Math.sin(w) * A; R.rotation.x = -Math.sin(w) * A; la.rotation.x = -Math.sin(w) * A * 0.8; if (!old) ra.rotation.x = Math.sin(w) * A * 0.8
    la.rotation.z = -0.1; ra.rotation.z = 0.1; body.position.y = Math.abs(Math.cos(w)) * 0.03 * (A ? 1 : 0); if (!old) body.rotation.x = -Math.min(0.22, p.speed * 0.06)
  }
  return g
}

function cow(a) {
  const g = new THREE.Group(), b = new Bag(), c = ['#efe8da', '#b98a5e', '#e9dfcc', '#5b4436', '#d8c3a0', '#8d6a4b'][a.tint % 6], d = '#3a2d25'
  b.ball(c, 0.33, 0.36, 0.78, 0, 1.02, 0.08); b.ball(c, 0.27, 0.32, 0.34, 0, 1.14, -0.52); b.ball(c, 0.2, 0.17, 0.2, 0, 1.4, -0.42)
  b.rod(c, 0.14, [0, 1.16, -0.68], [0, 1.4, -1.0]); b.ball(c, 0.12, 0.14, 0.22, 0, 1.42, -1.14, -0.4); b.ball(d, 0.08, 0.075, 0.06, 0, 1.31, -1.34)
  for (const x of [-1, 1]) { b.ball(c, 0.13, 0.05, 0.05, x * 0.19, 1.47, -1.0); b.rod('#cfc6b2', 0.024, [x * 0.07, 1.54, -1.05], [x * 0.17, 1.72, -1.0]); b.rod('#cfc6b2', 0.017, [x * 0.17, 1.72, -1.0], [x * 0.13, 1.85, -1.06]) }
  b.rod(d, 0.018, [0, 1.2, 0.84], [0.03, 0.62, 0.94]); b.ball(d, 0.045, 0.1, 0.045, 0.03, 0.56, 0.94); g.add(b.mesh(MAT.matt)); g.userData.skin = d
  const legs = [[-0.17, -0.52], [0.17, -0.52], [-0.17, 0.62], [0.17, 0.62]].map(([x, z]) => { const l = limb(g, c, 0.07, 0.82, x, 0.86, d); l.position.z = z; return l })
  g.userData.anim = (t, p) => { const A = p.speed > 0.05 ? 0.35 : 0; legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 4.4 + (i === 0 || i === 3 ? 0 : Math.PI)) * A }) }
  return g
}

function cart(a) {
  const g = new THREE.Group(), b = new Bag(), f = [['#f08a24', '#f6c33b'], ['#c9281f', '#7fae3c'], ['#f2d24a', '#9bbf4a']][a.tint % 3]
  b.up('#8b5a33', 1.0, 0.08, 1.8, 0, 0.78, 0); for (const x of [-0.5, 0.5]) b.up('#2f7f8c', 0.05, 0.16, 1.8, x, 0.82, 0); for (const z of [-0.9, 0.9]) b.up('#2f7f8c', 1.04, 0.16, 0.05, 0, 0.82, z)
  for (const z of [-0.55, 0.55]) for (const x of [-0.48, 0.48]) b.cyl('#262626', 0.36, 0.05, x, 0.36, z, 0, Math.PI / 2)
  for (let i = 0; i < 40; i++) b.ball(f[i % 9 < 5 ? 0 : 1], 0.085, 0.085, 0.085, -0.36 + (i % 5) * 0.18, 0.95 + ((i * 7) % 3) * 0.05, -0.74 + Math.floor(i / 5) * 0.21)
  for (const [x, z] of [[-0.46, -0.85], [0.46, -0.85], [-0.46, 0.85], [0.46, 0.85]]) b.rod('#6d5a3f', 0.02, [x, 0.8, z], [x, 2.05, z])
  for (let i = 0; i < 6; i++) b.box(i % 2 ? '#f4efe2' : '#d2452f', 1.2, 0.03, 0.36, 0, 2.08, -0.9 + i * 0.36); g.add(b.mesh(MAT.matt)); return g
}

function ball() {
  const g = new THREE.Group(), b = new Bag(), m = new THREE.Group(); b.ball('#ee2f22', 0.15, 0.15, 0.15, 0, 0, 0); b.ball('#fff', 0.1515, 0.05, 0.1515, 0, 0, 0); m.add(b.mesh(MAT.gloss)); m.position.y = 0.15; g.add(m)
  g.userData.anim = (t, p) => { m.rotation.x = -p.s / 0.15; m.rotation.z = -p.x / 0.15; m.position.y = 0.15 + (p.speed > 0.3 ? Math.abs(Math.sin(t * 6)) * 0.16 : 0) }; return g
}
function door(a) {
  const g = new THREE.Group(), h = new THREE.Group(), b = new Bag()
  b.side(PAINT[a.carTint ?? 0], [[-0.98, 0.34], [-1.0, 0.95], [-0.02, 0.96], [0, 0.34]], 0.07, 0, 0, 0, 0.02); b.side('#26323a', [[-0.95, 0.96], [-0.85, 1.4], [-0.35, 1.42], [-0.05, 0.96]], 0.04, 0, 0, 0, 0.01)
  h.add(b.mesh(MAT.gloss)); h.position.set(-0.46, 0, -0.1); g.add(h)
  g.userData.anim = t => { h.rotation.y = Math.min(1, Math.max(0, (t - a.open) / 0.35)) * 1.15 }; return g
}
function puddle() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshPhongMaterial({ color: '#4a3d30', specular: '#cfd8dd', shininess: 90 }))
  m.rotation.x = -Math.PI / 2; m.scale.set(0.78, 0.95, 1); m.position.y = 0.022; const e = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.22, 24), new THREE.MeshLambertMaterial({ color: '#3b3a38' })); e.rotation.x = -Math.PI / 2; e.scale.set(0.8, 0.97, 1); e.position.y = 0.021; g.add(e, m); return g
}

let stripes
function barrier() {
  const g = new THREE.Group(), b = new Bag(), k = '#f2c10f'
  for (const x of [-0.68, 0.68]) { b.up('#d9dad6', 0.05, 1.05, 0.05, x, 0, 0); b.up('#3a3a3a', 0.07, 0.06, 0.62, x, 0, 0) }
  b.up('#d9dad6', 1.4, 0.05, 0.05, 0, 1.0, 0); b.up('#d9dad6', 1.4, 0.05, 0.05, 0, 0.32, 0); b.up(k, 1.32, 0.6, 0.03, 0, 0.38, 0); g.add(b.mesh(MAT.matt))
  stripes ??= canvas(256, 120, (q, w, h) => { q.fillStyle = '#ffcb05'; q.fillRect(0, 0, w, h); q.fillStyle = '#17171a'; for (let i = -2; i < 9; i++) { q.beginPath(); q.moveTo(i * 44, h); q.lineTo(i * 44 + 22, h); q.lineTo(i * 44 + 72, 0); q.lineTo(i * 44 + 50, 0); q.fill() } })
  const f = new THREE.Mesh(PLANE, new THREE.MeshLambertMaterial({ map: stripes })); f.scale.set(1.32, 0.6, 1); f.position.set(0, 0.68, 0.02); g.add(f); return g
}

export function build(a, night) {
  const g = { auto, car, bus, truck, bike, man: person, woman: person, elder: person, child: person, cow, cart, ball, door, puddle, barrier }[a.k](a, night)
  return g
}

/** The rider's own handlebar, seen from the saddle. Drawn for a view 53 degrees high; world.js scales it. */
export function cockpit() {
  const g = new THREE.Group(), b = new Bag(), k = '#1c1c1d', steel = '#8f9396'
  b.rod('#2c2c2d', 0.013, [-0.36, -0.285, -0.62], [-0.1, -0.33, -0.71]); b.rod('#2c2c2d', 0.013, [0.36, -0.285, -0.62], [0.1, -0.33, -0.71]); b.rod('#2c2c2d', 0.013, [-0.1, -0.33, -0.71], [0.1, -0.33, -0.71])
  b.cyl(k, 0.083, 0.05, 0, -0.268, -0.735, Math.PI / 2 - 0.55, 0); b.cyl(steel, 0.079, 0.056, 0, -0.268, -0.733, Math.PI / 2 - 0.55, 0); b.box('#b3202c', 0.3, 0.12, 0.1, 0, -0.39, -0.76, 0, -0.5)
  for (const x of [-1, 1]) {
    b.rod(k, 0.021, [x * 0.33, -0.29, -0.63], [x * 0.52, -0.268, -0.55]); if (x < 0) b.rod(steel, 0.007, [x * 0.27, -0.283, -0.68], [x * 0.47, -0.262, -0.61]); b.box(k, 0.05, 0.05, 0.05, x * 0.31, -0.285, -0.635)
    b.ball('#26262a', 0.05, 0.03, 0.045, x * 0.43, -0.262, -0.585, 0, x * -0.1); for (let i = 0; i < 4; i++) { b.ball('#26262a', 0.0135, 0.015, 0.03, x * (0.392 + i * 0.025), -0.253, -0.628 + i * 0.01) }
    b.box('#6d6d70', 0.082, 0.006, 0.014, x * 0.43, -0.2335, -0.598, x * -0.32, 0.3)
    b.ball('#26262a', 0.03, 0.012, 0.014, x * 0.37, -0.272, -0.6, 0, x * 0.3); b.rod('#1a1a1c', 0.037, [x * 0.45, -0.275, -0.555], [x * 0.48, -0.31, -0.48]); b.rod('#5f7488', 0.043, [x * 0.475, -0.305, -0.49], [x * 0.58, -0.5, -0.2])
    b.rod(k, 0.0065, [x * 0.3, -0.275, -0.65], [x * 0.38, -0.165, -0.69]); b.ball(k, 0.07, 0.047, 0.018, x * 0.415, -0.14, -0.7)
  }
  g.add(b.mesh(MAT.gloss, false))
  const lever = new THREE.Group(), l = new Bag(); l.rod(steel, 0.008, [0, 0, 0], [0.2, 0.021, 0.07]); lever.add(l.mesh(MAT.gloss, false)); lever.position.set(0.27, -0.283, -0.68); g.add(lever); g.userData.brake = k => { lever.rotation.y = -0.2 * k } // the right hand pulls the front brake
  const mir = canvas(64, 48, (q, w, h) => { const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#c5d8e2'); s.addColorStop(0.5, '#e4dccb'); s.addColorStop(0.52, '#77746d'); s.addColorStop(1, '#5a5955'); q.fillStyle = s; q.fillRect(0, 0, w, h); q.fillStyle = '#4c4b49'; q.beginPath(); q.moveTo(30, 25); q.lineTo(34, 25); q.lineTo(58, 48); q.lineTo(8, 48); q.fill(); q.fillStyle = '#6f8a5a'; q.beginPath(); q.arc(12, 24, 8, 3.2, 6.3); q.arc(52, 24, 9, 3.2, 6.3); q.fill() })
  g.userData.mirror = new THREE.MeshBasicMaterial({ map: mir })
  for (const x of [-1, 1]) { const q = new THREE.Mesh(new THREE.CircleGeometry(1, 28), g.userData.mirror); q.scale.set(0.062, 0.04, 1); q.position.set(x * 0.415, -0.14, -0.681); g.add(q) }
  const c = document.createElement('canvas'); c.width = c.height = 256; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.0735, 40), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.set(0, -0.2525, -0.7075); face.rotation.x = -0.55; g.add(face)
  let shown = -1
  g.userData.speed = v => {
    const n = Math.round(v); if (n === shown) return; shown = n; const q = c.getContext('2d'), at = k => Math.PI * (0.8 + (k / 100) * 1.4); q.fillStyle = '#f1efe4'; q.fillRect(0, 0, 256, 256); q.textAlign = 'center'; q.textBaseline = 'middle'
    for (let k = 0; k <= 100; k += 10) { const a = at(k), big = k % 20 === 0; q.strokeStyle = k >= 60 ? '#d5281f' : '#17171a'; q.lineWidth = big ? 6 : 3; q.beginPath(); q.moveTo(128 + 118 * Math.cos(a), 128 + 118 * Math.sin(a)); q.lineTo(128 + (big ? 100 : 106) * Math.cos(a), 128 + (big ? 100 : 106) * Math.sin(a)); q.stroke(); if (big) { q.fillStyle = q.strokeStyle; q.font = '700 22px Overpass, Arial'; q.fillText(k, 128 + 82 * Math.cos(a), 130 + 82 * Math.sin(a)) } }
    const a = at(Math.min(100, v)); q.strokeStyle = '#d5281f'; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); q.moveTo(128 + 46 * Math.cos(a), 128 + 46 * Math.sin(a)); q.lineTo(128 + 104 * Math.cos(a), 128 + 104 * Math.sin(a)); q.stroke()
    q.fillStyle = '#17171a'; q.font = '800 82px Overpass, Arial'; q.fillText(n, 128, 142); q.font = '700 24px Overpass, Arial'; q.fillStyle = '#6a6a62'; q.fillText('km/h', 128, 194); tex.needsUpdate = true
  }
  g.userData.speed(0); g.traverse(o => { o.renderOrder = 5; o.frustumCulled = false }); return g
}
export { canvas, PLANE }
