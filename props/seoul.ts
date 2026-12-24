import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Seoul: a department store whose whole front becomes a Christmas film. The crowd across the street holds up its phones.
export const meta = { r: 0.9, h: 1.16, hot: [{ id: 'film', label: 'The wall that shows a Christmas film', p: [0, 0.2, -0.3] as P3, r: 0.6 }, { id: 'crowd', label: 'People filming with their phones', p: [0, 0, 0.6] as P3, r: 0.2 }, { id: 'bus', label: 'A city bus', p: [0.3, 0, 0.12] as P3, r: 0.16 }] }
const SKIN = ['#e8bd98', '#dfae88', '#e9c4a2', '#d6a27c']
type Part = [Geo, string, Xf?]
const cyl = (a: number, b: number, h: number, n = 6): Geo => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(0, h / 2, 0)
const ball = (r: number, w = 7, h = 5): Geo => new THREE.SphereGeometry(r, w, h)
const turned = (p: P2[], n = 8): Geo => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), n)
const rod = (a: P3, b: P3, r: number, n = 5, r2 = r): Geo => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return new THREE.CylinderGeometry(r2, r, d.length(), n, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
/** Many parts in many colours as one piece, so that a person moves as a whole. */
const paint = (k: Kit, parts: Part[]): Geo => {
  const g = k.merge(parts.map(([a, , t]) => (t ? k.at(a, t) : a))), c: number[] = []
  for (const [a, hex] of parts) { const q = new THREE.Color(hex), n = (a.index ?? a.getAttribute('position')).count; for (let i = 0; i < n; i++) c.push(q.r, q.g, q.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g
}
/** One person, about 0.17 tall at s = 1. sit: cross-legged on the ground. gown: own lower half comes in "more". hands: left, right. */
interface Who { x: number; z: number; y?: number; ry?: number; s?: number; top: string; low?: string; sleeve?: string; skin?: string; hair?: string; long?: boolean; sit?: boolean; gown?: boolean; hands: [P3, P3]; more?: Part[]; still?: boolean }
function person(k: Kit, o: Who) {
  const skin = o.skin ?? k.pick(SKIN), hair = o.hair ?? '#1d1613', low = o.low ?? '#3b2f2a', q: Part[] = []
  if (o.sit) for (const s of [-1, 1]) q.push([rod([s * 0.014, 0.075, 0.002], [s * 0.052, 0.074, 0.03], 0.0135, 6, 0.011), low], [rod([s * 0.052, 0.074, 0.03], [s * -0.004, 0.067, 0.048], 0.011, 6, 0.008), low], [ball(0.011, 5, 3), low, { x: s * 0.052, y: 0.074, z: 0.03 }])
  else if (!o.gown) for (const s of [-1, 1]) q.push([cyl(0.0135, 0.0115, 0.07), low, { x: s * 0.016 }], [ball(0.012, 5, 3), '#2a2220', { x: s * 0.016, y: 0.006, z: 0.005, sz: 1.5, sy: 0.6 }])
  q.push([turned([[0.026, 0.064], [0.0325, 0.08], [0.031, 0.108], [0.024, 0.12], [0.009, 0.129]], 9), o.top], [ball(0.021, 8, 6), skin, { y: 0.148 }], [new THREE.SphereGeometry(0.0226, 8, 4, 0, 6.2832, 0, 1.65), hair, { y: 0.149, z: -0.0025, rx: -0.38 }])
  if (o.long) q.push([ball(0.0165, 6, 4), hair, { y: 0.128, z: -0.014, sy: 1.5, sz: 0.7 }])
  for (const s of [-1, 1]) q.push([ball(0.003, 4, 2), '#120c0a', { x: s * 0.0078, y: 0.1475, z: 0.0195 }])
  o.hands.forEach((h, i) => { const s = i ? 1 : -1, a: P3 = [s * 0.027, 0.114, 0], e: P3 = [(a[0] + h[0]) / 2 + s * 0.007, (a[1] + h[1]) / 2 - 0.005, (a[2] + h[2]) / 2 - 0.005]; q.push([rod(a, e, 0.0095, 5, 0.0085), o.sleeve ?? o.top], [rod(e, h, 0.0085, 5, 0.007), o.sleeve ?? skin], [ball(0.0095, 5, 3), skin, { x: h[0], y: h[1], z: h[2] }]) })
  k.add(paint(k, [...q, ...(o.more ?? [])]), { color: '#ffffff', grain: 0.12, anim: o.still ? 'none' : 'people', vary: 0.04 }, { x: o.x, y: (o.y ?? 0) - (o.sit ? 0.06 * (o.s ?? 1.6) : 0), z: o.z, ry: o.ry ?? 0, s: o.s ?? 1.6 })
}
/** Winter clothes for person({ gown: true }): a long coat with boots, a scarf, a woolly hat. */
const coat = (c: string, o: { scarf?: string; hat?: string; pom?: string; boots?: string; padded?: boolean; len?: number } = {}): Part[] => {
  const y0 = o.len ?? 0.03, dark = '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString(), q: Part[] = [[turned([[0.041, y0], [0.0405, y0 + 0.012], [0.036, 0.075], [0.035, 0.1], [0.026, 0.12]], 9), c]]
  if (o.padded) for (const y of [0.05, 0.072, 0.093]) q.push([cyl(0.0385 - (y - 0.05) * 0.05, 0.0392 - (y - 0.05) * 0.05, 0.004, 9), dark, { y }]); else q.push([k0(0.004, 0.075), dark, { y: y0 + 0.004, z: 0.0405, rx: -0.07 }])
  for (const s of [-1, 1]) q.push([cyl(0.0135, 0.0125, y0 + 0.012, 6), o.boots ?? '#2a2626', { x: s * 0.0165 }], [ball(0.0135, 5, 3), o.boots ?? '#2a2626', { x: s * 0.0165, y: 0.007, z: 0.006, sz: 1.5, sy: 0.6 }])
  if (o.scarf) q.push([turned([[0.0225, 0], [0.027, 0.008], [0.021, 0.017]], 8), o.scarf, { y: 0.117 }], [k0(0.013, 0.042), o.scarf, { x: 0.012, y: 0.082, z: 0.036, rx: -0.12 }])
  if (o.hat) { q.push([turned([[0.0245, 0], [0.025, 0.007], [0.0215, 0.021], [0.011, 0.03], [0, 0.032]], 9), o.hat, { y: 0.153, z: -0.002, rx: -0.12 }]); if (o.pom) q.push([ball(0.008, 6, 4), o.pom, { y: 0.189, z: -0.006 }]) }
  return q
}
const k0 = (w: number, h: number): Geo => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)
/** A limb that gets thinner along its length, a little knobbly. */
const limb = (k: Kit, pts: P3[], r0: number, r1: number, seg = 7, steps = pts.length * 3): Geo => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, steps, 1, seg), p = g.getAttribute('position'), o = k.rnd(40)
  for (let i = 0; i <= steps; i++) { const c = cv.getPointAt(i / steps), t = i / steps; for (let j = 0; j <= seg; j++) { const n = i * (seg + 1) + j, a = (j % seg) / seg * 6.283, r = (r0 + (r1 - r0) * Math.pow(t, 0.75)) * (1 + 0.28 * k.noise(Math.cos(a) * 1.5 + o, t * 5, Math.sin(a) * 1.5)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r) } }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}
export function build(k: Kit) {
  // the road between the shop and the crowd
  k.add(new THREE.CircleGeometry(0.9, 28), { color: '#4a4e58', grain: 0.4, metal: 0.3 }, { rx: -1.5708, y: 0.003 }); k.add(k.box(1.62, 0.012, 0.36, 0), { color: '#2c3038', grain: 0.45, metal: 0.42 }, { z: 0.16, y: -0.002 })
  for (let i = 0; i < 8; i++) k.add(new THREE.PlaneGeometry(0.1, 0.012), { color: '#d9d4c4', grain: 0.3 }, { x: -0.7 + i * 0.2, z: 0.165, y: 0.0125, rx: -1.5708 }); for (const z of [-0.03, 0.35]) k.add(k.box(1.58, 0.022, 0.02, 0), { color: '#8b8f96', grain: 0.5 }, { z })

  // the building: six storeys, front bowed gently towards us
  const W = 1.5, TOP = 1.06, S0 = 0.24, S1 = 1.0, Z = (x: number) => -0.2 - 0.32 * x * x, NX = 24
  const strip = (y0: number, y1: number, off: number, xs = W / 2, n = NX): Geo => { const l: P3[] = []; for (let i = 0; i < n; i++) { const a = -xs + (2 * xs * i) / n, b = -xs + (2 * xs * (i + 1)) / n; l.push([a, y0, Z(a) + off], [b, y0, Z(b) + off], [b, y1, Z(b) + off], [a, y0, Z(a) + off], [b, y1, Z(b) + off], [a, y1, Z(a) + off]) } const g = k.soup(l), nn = g.getAttribute('normal'), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(0.64 * p.getX(i), 0, 1).normalize(); nn.setXYZ(i, v.x, v.y, v.z) } return g }
  const plan: P2[] = [[-W / 2, -0.62], [W / 2, -0.62], ...Array.from({ length: 13 }, (_, i): P2 => { const x = W / 2 - (W * i) / 12; return [x, Z(x)] })]
  const body = new THREE.ExtrudeGeometry(new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: TOP, bevelEnabled: false }).rotateX(-Math.PI / 2); body.deleteAttribute('uv'); k.add(body, { color: '#c4b7a6', grain: 0.45, vary: 0 })
  k.add(strip(TOP - 0.035, TOP + 0.02, 0.018), { color: '#d8cdb8', grain: 0.3 }); k.add(strip(TOP + 0.02, TOP + 0.021, 0.018), '#d8cdb8')
  for (const s of [-1, 1]) for (let f = 0; f < 5; f++) for (let j = 0; j < 2; j++) k.window(s * (W / 2 + 0.001), 0.27 + f * 0.155, -0.56 + j * 0.09, 0.045, 0.09, { ry: s * 1.5708, emit: k.rnd() < 0.7 ? 0.5 : 0.08, color: '#ffc985' })
  // rooftop: plant boxes, a water tank, a small tree of lights
  k.add(k.box(0.3, 0.08, 0.14, 0), { color: '#8f949b', grain: 0.4 }, { x: 0.4, y: TOP, z: -0.45 }); k.add(cyl(0.05, 0.05, 0.08, 10), { color: '#8f949b', grain: 0.4 }, { x: -0.45, y: TOP, z: -0.45 })

  // the film: our own simple picture, painted cell by cell. Night forest, falling snow, one great golden tree
  const X = 0.7, ny = 14, nx = 26, px: number[] = [], pc: number[] = [], night = new THREE.Color('#1b1f6a'), rose = new THREE.Color('#c23a9a'), sky2 = new THREE.Color('#2f8fd8')
  const cell = (u: number, v: number): THREE.Color => { // u -1..1, v 0..1
    const c = night.clone().lerp(rose, Math.max(0, 0.72 - 1.25 * v + 0.16 * k.noise(u * 2.2, v * 2))).lerp(sky2, Math.max(0, Math.min(1, (v - 0.45) * 0.9 + 0.35 * k.noise(u * 1.6 + 5, v * 2.4))))
    const glow = Math.exp(-(u * u * 5.5 + (v - 0.45) * (v - 0.45) * 4)); c.lerp(new THREE.Color('#ff8f4a'), 0.62 * glow)
    const hill = 0.13 + 0.05 * Math.sin(u * 3.1 + 0.6); if (v < hill) c.set('#a9cdf5').lerp(new THREE.Color('#ff9ed0'), 0.35 + 0.35 * Math.sin(u * 4)).multiplyScalar(0.62 + 1.6 * v)
    return c
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v0 = j / ny, v1 = (j + 1) / ny, u0 = -1 + (2 * i) / nx, u1 = -1 + (2 * (i + 1)) / nx, q = (u: number, v: number) => { const x = u * X, c = cell(u, v); px.push(x, S0 + v * (S1 - S0), Z(x) + 0.012); pc.push(c.r, c.g, c.b) }
    q(u0, v0); q(u1, v0); q(u1, v1); q(u0, v0); q(u1, v1); q(u0, v1)
  }
  const film = new THREE.BufferGeometry(); film.setAttribute('position', new THREE.Float32BufferAttribute(px, 3)); film.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); film.computeVertexNormals(); { const n = film.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1) } k.add(film, { color: '#ffffff', emit: 0.26, grain: 0, vary: 0 })
  const on = (u: number, v: number, lift: number): Xf => ({ x: u * X, y: S0 + v * (S1 - S0), z: Z(u * X) + 0.012 + lift, ry: Math.atan(-0.64 * u * X) * -1 })
  // the forest and the golden tree, as crisp paper shapes
  const paper = (u: number, v: number, w: number, h: number, tiers: number, top: string, low: string, lift: number, snow?: string) => {
    const p: number[] = [], c: number[] = [], T = new THREE.Color(top), B = new THREE.Color(low), put = (du: number, y: number, q: THREE.Color, dz: number) => { const x = u * X + du; p.push(x, S0 + (S1 - S0) * v + y, Z(x) + 0.012 + lift + dz); c.push(q.r, q.g, q.b) }
    for (let i = 0; i < tiers; i++) { const y0 = h * (0.1 + 0.9 * (i / tiers) * 0.86), y1 = Math.min(h, y0 + (h * 0.9) / tiers * 1.75), hw = (w / 2) * (1 - (0.78 * i) / tiers); put(-hw, y0, B, i * 0.0006); put(0, y0 - 0.006, B, i * 0.0006); put(0, y1, T, i * 0.0006); put(0, y0 - 0.006, B, i * 0.0006); put(hw, y0, B, i * 0.0006); put(0, y1, T, i * 0.0006); if (snow) { const s = new THREE.Color(snow); put(-hw * 0.34, y1 - (y1 - y0) * 0.34, s, i * 0.0006 + 0.0004); put(hw * 0.34, y1 - (y1 - y0) * 0.34, s, i * 0.0006 + 0.0004); put(0, y1, s, i * 0.0006 + 0.0004) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1); k.add(g, { color: '#ffffff', emit: 0.27, grain: 0, vary: 0.1 })
  }
  for (let i = 0; i < 15; i++) { const u = -0.93 + i * 0.133; if (Math.abs(u) < 0.96) paper(u, 0.1, k.rnd(0.09, 0.12), k.rnd(0.24, 0.36), 4, '#5f86d8', '#3049a0', 0.0015) }
  for (const [u, h] of [[-0.9, 0.36], [-0.74, 0.27], [-0.56, 0.33], [0.57, 0.3], [0.75, 0.37], [0.91, 0.28]]) paper(u, 0.04, h * 0.5, h, 4, '#2f6fb0', '#153a6e', 0.004, '#dcefff')
  paper(0, 0.05, 0.44, 0.6, 6, '#fff0b0', '#f08a24', 0.006)
  // drifting ornaments, soft sparkles, snow and the star: these twinkle slowly
  for (const [u, v, r, c] of [[-0.78, 0.66, 0.05, '#ff4fa3'], [-0.5, 0.8, 0.036, '#ffd166'], [0.55, 0.78, 0.046, '#4fd8ff'], [0.82, 0.58, 0.055, '#ff4fa3'], [-0.9, 0.38, 0.032, '#ffd166'], [0.38, 0.62, 0.028, '#ff7ac0'], [-0.34, 0.6, 0.028, '#4fd8ff'], [0.92, 0.84, 0.03, '#ffd166']] as const) { k.add(new THREE.CircleGeometry(r, 14), { color: c, emit: 0.42, vary: 0 }, on(u, v, 0.009)); k.add(new THREE.CircleGeometry(r * 0.36, 8), { color: '#fff2f8', emit: 0.5, vary: 0 }, { ...on(u, v, 0.0115), x: u * X - r * 0.3, y: S0 + v * (S1 - S0) + r * 0.34 }); k.add(k.box(r * 0.34, r * 0.3, 0.003, 0), { color: '#ffe0a0', emit: 0.45 }, { ...on(u, v, 0.009), y: S0 + v * (S1 - S0) + r * 0.95 }); k.add(rod([u * X, S0 + v * (S1 - S0) + r * 1.2, Z(u * X) + 0.02], [u * X, S1, Z(u * X) + 0.02], 0.0016, 3), { color: '#ffe0a0', emit: 0.35 }) }
  const spark = (r: number): Geo => { const l: P3[] = []; for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = 0.24; l.push([Math.sin(a - 0.785) * r * b, Math.cos(a - 0.785) * r * b, 0], [Math.sin(a + 0.785) * r * b, Math.cos(a + 0.785) * r * b, 0], [Math.sin(a) * r, Math.cos(a) * r, 0]) } return k.soup(l) }
  for (let i = 0; i < 46; i++) { const u = k.rnd(-0.96, 0.96), v = k.rnd(0.12, 0.95); k.add(spark(k.rnd(0.009, 0.02)), { color: k.pick(['#fff4d8', '#ffd98a', '#dff2ff']), emit: 0.8, anim: 'twinkle' }, on(u, v, 0.011)) }
  for (let i = 0; i < 26; i++) { const t = k.rnd(0.05, 0.92), w = 0.24 * (1 - t); k.add(new THREE.CircleGeometry(0.0075, 6), { color: k.pick(['#ff4fa3', '#fff6da', '#4fd8ff', '#ff5a4a']), emit: 0.75, anim: 'twinkle' }, on(k.rnd(-w, w), 0.1 + t * 0.7, 0.0125)) }
  { const l: P3[] = []; for (let i = 0; i < 10; i++) { const a = i * 0.6283, b = a + 0.6283, r = (j: number) => (j % 2 ? 0.024 : 0.056); l.push([0, 0, 0.004], [Math.sin(b) * r(i + 1), Math.cos(b) * r(i + 1), 0], [Math.sin(a) * r(i), Math.cos(a) * r(i), 0]) } k.add(k.soup(l), { color: '#fff0b0', emit: 0.9, vary: 0 }, on(0, 0.85, 0.012)) }

  // the frame of warm gold bulbs, garlands and red bows along the bottom edge
  const edge: P3[] = []; for (let i = 0; i <= 44; i++) { const x = -X - 0.022 + ((2 * X + 0.044) * i) / 44; edge.push([x, S0 - 0.014, Z(x) + 0.02], [x, S1 + 0.014, Z(x) + 0.02]) } for (let i = 1; i < 17; i++) for (const s of [-1, 1]) edge.push([s * (X + 0.022), S0 - 0.014 + ((S1 - S0 + 0.028) * i) / 17, Z(X) + 0.018])
  edge.forEach((p, i) => k.add(ball(0.0078, 4, 2), { color: '#FFD166', emit: 0.95, anim: i % 3 ? 'none' : 'twinkle' }, { x: p[0], y: p[1], z: p[2] }))
  for (let i = 0; i < 40; i++) { const x = -0.72 + i * 0.0369, y = S0 - 0.035 - 0.026 * Math.abs(Math.sin((i / 40) * Math.PI * 6)); k.add(ball(0.019, 5, 3), { color: k.pick(['#2f7a48', '#27663c', '#3a8c52']), grain: 0.6, vary: 0.15 }, { x, y, z: Z(x) + 0.026, ry: k.rnd(3) }) }
  for (let i = 0; i < 7; i++) { const x = -0.72 + i * 0.24, z = Z(x) + 0.045, y = S0 - 0.034; k.add(paint(k, [...[-1, 1].flatMap((s): Part[] => [[ball(0.017, 6, 4), '#e02c40', { x: s * 0.018, y: 0.002, sx: 1.25, sy: 0.85, sz: 0.5, rz: s * 0.35 }], [k.soup(s > 0 ? [[0, 0, 0], [0.008, -0.045, 0.002], [0.022, -0.04, 0.002]] : [[0, 0, 0], [-0.022, -0.04, 0.002], [-0.008, -0.045, 0.002]]), '#c42236']]), [ball(0.0085, 6, 4), '#f04a58']]), { color: '#ffffff', grain: 0.1 }, { x, y, z }) }
  // ground floor: shop windows with small warm displays, an entrance in the middle
  for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.2, z = Z(x) + 0.006, ry = Math.atan(0.64 * x), door = i === 3; k.in({ x, z, ry }, () => { k.add(new THREE.PlaneGeometry(0.165, 0.135), { color: door ? '#ffdca0' : k.pick(['#ffc67e', '#ffb9a0', '#ffd79a']), emit: door ? 0.62 : 0.42, vary: 0.04 }, { y: 0.088 }); k.add(k.box(0.178, 0.01, 0.012, 0), { color: '#6b5a48', metal: 0.4 }, { y: 0.155 }); if (door) k.add(k.box(0.006, 0.135, 0.008, 0), '#6b5a48', { y: 0.02 }); else { k.add(k.cone(0.026, 0.075, 6), { color: k.pick(['#2f7a48', '#c23a5a', '#3a78a8']), grain: 0.2 }, { x: k.rnd(-0.04, 0.0), y: 0.022, z: 0.008 }); k.add(k.box(0.032, 0.028, 0.02, 0), k.pick(['#e02c40', '#4f8fd0', '#f2c14a']), { x: 0.042, y: 0.022, z: 0.008 }) } }) }

  // light thrown by the film: pink, blue and gold on the street and on every face
  for (const [x, y, z, c, p, r] of [[-0.5, 0.5, 0.14, '#ff62b0', 1.9, 0.6], [0.5, 0.52, 0.14, '#58c4ff', 1.9, 0.6], [0, 0.5, 0.16, '#ffb35a', 1.9, 0.6], [-0.28, 0.32, 0.36, '#ff7ac0', 1.1, 0.46], [0.28, 0.32, 0.36, '#74d0ff', 1.1, 0.46], [0, 0.3, 0.4, '#ffc06a', 1.0, 0.44]] as const) k.lamp(x, y, z, { color: c, power: p, reach: r }); for (const x of [-0.55, 0, 0.55]) k.lamp(x, 0.1, Z(x) + 0.12, { color: '#ffc684', power: 0.5, reach: 0.28 })

  // a blue city bus, a taxi and their tail-lights
  const wheel = (x: number, z: number) => k.add(k.at(k.cyl(0.02, 0.02, 0.012, 9), { rx: 1.5708 }), { color: '#17181c', grain: 0.2 }, { x, y: 0.03, z })
  k.in({ x: 0.33, z: 0.08, y: 0.01 }, () => { k.add(k.box(0.36, 0.115, 0.095, 0.01), { color: '#2a63c0', grain: 0.12, metal: 0.15 }, { y: 0.02 }); k.add(k.box(0.35, 0.012, 0.088, 0), { color: '#e6e8ea', grain: 0.1 }, { y: 0.134 }); for (let i = 0; i < 6; i++) k.add(new THREE.PlaneGeometry(0.048, 0.045), { color: '#ffe2ae', emit: 0.4, vary: 0.12 }, { x: -0.14 + i * 0.055, y: 0.098, z: 0.0485 }); k.add(new THREE.PlaneGeometry(0.34, 0.008), { color: '#e6e8ea', grain: 0 }, { y: 0.058, z: 0.0485 }); for (const x of [-0.11, 0.11]) { wheel(x, 0.044); } for (const z of [-0.035, 0.035]) { k.add(k.box(0.006, 0.016, 0.016, 0), { color: '#ff2f2f', emit: 0.85 }, { x: 0.182, y: 0.04, z }); k.add(k.box(0.006, 0.014, 0.018, 0), { color: '#fff2cf', emit: 0.9 }, { x: -0.183, y: 0.04, z }) } k.add(k.box(0.006, 0.045, 0.075, 0), { color: '#ffe2ae', emit: 0.35 }, { x: -0.181, y: 0.075 }) })
  for (const [x, z, c, a] of [[-0.18, 0.09, '#e27a2c', 0], [-0.52, 0.255, '#c9ced4', Math.PI], [0.16, 0.26, '#3a3f4c', Math.PI]] as const) k.in({ x, z, y: 0.01, ry: a }, () => { k.add(k.box(0.17, 0.034, 0.072, 0.006), { color: c, grain: 0.05, metal: 0.4 }, { y: 0.016 }); k.add(k.frustum(0.11, 0.066, 0.07, 0.056, 0.03), { color: '#1d2530', metal: 0.5, grain: 0.05 }, { x: 0.006, y: 0.05 }); k.add(k.box(0.066, 0.004, 0.054, 0), { color: c, metal: 0.4, grain: 0.05 }, { x: 0.006, y: 0.079 }); for (const x2 of [-0.052, 0.052]) for (const z2 of [-0.032, 0.032]) wheel(x2, z2); for (const z2 of [-0.024, 0.024]) { k.add(k.box(0.005, 0.01, 0.016, 0), { color: '#ff2f2f', emit: 0.85 }, { x: 0.086, y: 0.034, z: z2 }); k.add(k.box(0.005, 0.01, 0.016, 0), { color: '#fff2cf', emit: 0.9 }, { x: -0.086, y: 0.034, z: z2 }) } })
  k.lamp(0.56, 0.06, 0.1, { color: '#ff3a30', power: 0.28, reach: 0.2 }); k.lamp(-0.32, 0.05, 0.1, { color: '#ffe0b0', power: 0.28, reach: 0.22 })

  // street trees wrapped in white lights at both ends of the kerb
  for (const s of [-1, 1]) { const x = s * 0.79, z = 0.0, bark = { color: '#5c4a3e', grain: 0.8 }, br: P3[][] = [[[x, 0, z], [x, 0.22, z], [x - s * 0.01, 0.42, z]], [[x, 0.2, z], [x + s * 0.06, 0.34, z + 0.03], [x + s * 0.08, 0.52, z + 0.02]], [[x, 0.23, z], [x - s * 0.06, 0.36, z + 0.03], [x - s * 0.075, 0.5, z + 0.03]], [[x, 0.3, z], [x + s * 0.03, 0.44, z - 0.03], [x + s * 0.03, 0.58, z - 0.03]]]; br.forEach((p, i) => { k.add(limb(k, p, i ? 0.009 : 0.017, 0.003, 5, 4), bark); const cv = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))); for (let j = 0; j < 12; j++) { const q = cv.getPointAt((j + 0.6) / 12), a = j * 2.2, r = i ? 0.011 : 0.021; k.add(ball(0.0068, 4, 2), { color: '#fff2dc', emit: 0.9, anim: 'twinkle' }, { x: q.x + Math.sin(a) * r, y: q.y, z: q.z + Math.cos(a) * r }) } }); k.lamp(x - s * 0.03, 0.3, z + 0.12, { color: '#ffeccc', power: 0.5, reach: 0.3 }) }

  // the crowd behind a low railing, seen from the back, many phones up; smaller than the usual people so that the building reads as big
  for (const y of [0.05, 0.075]) k.add(rod([-0.62, y, 0.415], [0.62, y, 0.415], 0.0035, 4), { color: '#aab0b8', metal: 0.7 }); for (let i = 0; i < 9; i++) k.add(rod([-0.6 + i * 0.15, 0, 0.415], [-0.6 + i * 0.15, 0.078, 0.415], 0.004, 4), { color: '#aab0b8', metal: 0.7 })
  const wool = ['#2f3440', '#e9e4d8', '#c8a26a', '#7a3f58', '#3a5a84', '#58606e', '#d9707a', '#4f7a6a'], spots: [number, number][] = [[-0.52, 0.49], [-0.4, 0.475], [-0.29, 0.5], [-0.17, 0.48], [-0.05, 0.5], [0.07, 0.48], [0.18, 0.505], [0.3, 0.48], [0.42, 0.495], [0.53, 0.48], [-0.45, 0.6], [-0.32, 0.625], [-0.18, 0.61], [0.13, 0.615], [0.28, 0.63], [0.42, 0.6]]
  spots.forEach(([x, z], i) => { const film1 = i % 5 < 3, c = wool[i % 8], small = i === 2 || i === 14, s = small ? 0.78 : k.rnd(1.08, 1.22), ry = Math.PI + x * 0.25 + (i === 12 ? 0.9 : i === 13 ? -0.9 : 0), box = i === 12 || i === 9
    person(k, { x, z, ry, s, top: c, gown: true, long: i % 3 === 1, hair: k.pick(['#1a1412', '#2c1d16', '#3a241a']), hands: film1 && !box ? [[-0.014, 0.168, 0.05], [0.016, 0.168, 0.05]] : box ? [[-0.028, 0.085, 0.05], [0.028, 0.085, 0.05]] : [[-0.042, 0.075, 0.01], [0.042, 0.075, 0.01]], more: [...coat(c, { len: 0.022, scarf: i % 4 === 0 ? k.pick(['#c23a4a', '#e9e4d8', '#4f8fd0']) : undefined, hat: i % 4 === 2 ? k.pick(['#c23a4a', '#f2c14a', '#e9e4d8']) : undefined, padded: i % 2 === 0 }), ...(film1 && !box ? [[k.box(0.021, 0.037, 0.004, 0), '#15171d', { y: 0.158, z: 0.054 }] as Part] : box ? [[k.box(0.058, 0.034, 0.058, 0), '#f1ece2', { y: 0.088, z: 0.066 }] as Part, [k.box(0.01, 0.0355, 0.06, 0), '#d8283a', { y: 0.088, z: 0.066 }] as Part] : [])] })
    if (film1 && !box) k.in({ x, z, ry, s }, () => k.add(new THREE.PlaneGeometry(0.018, 0.032), { color: k.pick(['#ff9ed0', '#ffd68a', '#a8dcff']), emit: 0.7 }, { y: 0.177, z: 0.0515, ry: Math.PI })) })
}
