// What one second changes: the same bike brakes after one second and after two, seen from the side of the road.
import * as THREE from './vendor/three.module.min.js'
import { DECEL, ONE, actorAt, ridden } from './physics.js'
import { make } from './scenes.js'

const { v: V, ahead: AHEAD, wait: WAIT } = ONE, STOP = V / DECEL.dry, START = 30, WIDE = 36.5, END = WAIT[0] + STOP + 0.4 // seconds to brake, the bike's first place on the road, metres across the picture, seconds to show
const band = c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.97, depthWrite: false, toneMapped: false, fog: false })); m.rotation.x = -Math.PI / 2; return m }
const lay = (m, a, b) => { m.visible = b - a > 0.02; m.scale.set(1, Math.max(0.001, b - a), 1); m.position.set(-2, 0.035, -(START + (a + b) / 2)) }

/** Draws both rides into two canvases with the app's own 3D road. Returns play(). */
export function second(world, canvases, live) {
  const far = (i, t) => Math.min(ridden(WAIT[i], t), AHEAD), bike = path => ({ id: 'bike', k: 'bike', tint: 2, yaw: 0, path }), rides = WAIT.map((_, i) => bike(Array.from({ length: 301 }, (_, k) => [k / 60, -2, START - 1 + far(i, k / 60)])))
  world.load({ ...make('calm_car', { seed: 3, time: 'day', env: 'market', weather: 'clear' }), actors: [{ ...bike([[0, -2, START - 1], [20, -2, START - 0.99]]), id: 'before' }, rides[0], { id: 'person', k: 'woman', tint: 3, yaw: Math.PI / 2, path: [[0, -2, START + AHEAD + 0.35], [20, -1.99, START + AHEAD + 0.35]] }] })
  world.items.find(x => x.a.id === 'before').g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.castShadow = false } })
  const wait = band('#ffcb05'), slow = ['#1f9a57', '#e0322a'].map(band), cam = new THREE.OrthographicCamera(-WIDE / 2, WIDE / 2, 1, -1.27, 0.1, 400), tilt = 0.36, mid = -(START + 15.6)
  world.scene.add(wait, ...slow); cam.position.set(60 * Math.cos(tilt), 60 * Math.sin(tilt), mid); cam.lookAt(0, 0, mid)
  world.rig.visible = false; for (const o of [world.rig, world.sky, world.back]) o.position.set(0, 0, -START)
  world.light(-START - 15); world.gl.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 3.6)] // take away the houses on the near side
  let mine = true, t0 = null, now = 0
  const fit = () => { const c = canvases[0], k = Math.min(devicePixelRatio, 2), W = Math.round(c.clientWidth * k), H = Math.round(c.clientHeight * k); if (!W || (world.w === W && world.h === H && world.fixed)) return; for (const x of canvases) { x.width = W; x.height = H } world.fixed = [W, H]; world.resize(); cam.top = -1.27 + (WIDE * H) / W; cam.updateProjectionMatrix() }
  const draw = t => { now = t; fit(); canvases.forEach((c, i) => {
    const x = far(i, t), r = V * WAIT[i]; world.pose(t, -60, 900, (a, q) => actorAt(a.id === 'bike' ? rides[i] : a, q)); lay(wait, 0, Math.min(x, r)); slow.forEach((m, k) => { lay(m, r, Math.max(r, x)); m.visible &&= k === i })
    world.gl.render(world.scene, cam); c.getContext('2d').drawImage(world.el, 0, 0); c.parentNode.classList.toggle('over', x > AHEAD - 0.01 || t >= WAIT[i] + STOP)
  }) }
  const step = n => { if (!mine || !live() || t0 === null) return; t0 ||= n; const t = (n - t0) / 1000; draw(Math.min(t, END)); if (t < END) requestAnimationFrame(step); else t0 = null }
  const size = new ResizeObserver(() => mine && t0 === null && draw(now)); size.observe(canvases[0])
  world.free = () => { mine = false; size.disconnect(); world.rig.visible = true; world.gl.clippingPlanes = []; world.fixed = null } // hand the road back to the next page
  draw(0)
  return { play() { if (!mine) return; const idle = t0 === null; t0 = 0; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { t0 = null; draw(END) } else if (idle) requestAnimationFrame(step) } }
}
