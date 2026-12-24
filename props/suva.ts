import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Suva: a family around their lovo, the oven in the ground, before the food goes in. All in clothes cut from one turquoise hibiscus cloth (kalavata).
export const meta = { r: 0.9, h: 1.25, hot: [{ id: 'lovo', label: 'The lovo, an oven in the ground', p: [0, 0, 0.26] as P3, r: 0.3 }, { id: 'family', label: 'A family in matching cloth', p: [0.1, 0, -0.2] as P3, r: 0.22 }, { id: 'baskets', label: 'Taro and banana leaves', p: [0.6, 0, 0.36] as P3, r: 0.18 }] }
const SKIN = ['#7b4c30', '#855234', '#93603f', '#6b4028']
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
/** Fairy lights on a sagging wire, cheap in points. */
function lights(k: Kit, a: P3, b: P3, n: number, o: { colors: string[]; sag?: number; size?: number; power?: number; every?: number; reach?: number }) {
  const sag = o.sag ?? 0.03, f = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], r = o.size ?? 0.012
  k.add(k.merge([0, 1, 2, 3].map(i => rod(f(i / 4), f((i + 1) / 4), 0.0028, 3))), '#1a1a1f')
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), c = o.colors[i % o.colors.length]; k.add(ball(r, 5, 3), { color: c, emit: 0.85, anim: 'twinkle' }, { x: p[0], y: p[1] - r, z: p[2] }); if (o.power && i % (o.every ?? 4) === 1) k.lamp(p[0], p[1] - 0.04, p[2] + 0.02, { color: c, power: o.power, reach: o.reach ?? 0.5 }) }
}
/** A soft round patch of ground: height and colour per point, rim tucked just under the scene's own ground. */
const pad = (R: number, seg: number, rings: number, H: (x: number, z: number) => number, col: (x: number, z: number) => THREE.Color, squash = 1): Geo => {
  const p: number[] = [], c: number[] = [], ix: number[] = [], P = (x: number, z: number, rim: boolean) => { p.push(x, rim ? -0.03 : H(x, z), z); const q = col(x, z); c.push(q.r, q.g, q.b) }
  P(0, 0, false); for (let r = 1; r <= rings; r++) for (let i = 0; i < seg; i++) { const a = ((i + (r % 2) * 0.5) / seg) * 6.28319, d = (r / rings) * R * (r === rings ? 1 + 0.03 * Math.sin(a * 7) : 1); P(Math.sin(a) * d, Math.cos(a) * d * squash, r === rings) }
  const I = (r: number, i: number) => (r === 0 ? 0 : 1 + (r - 1) * seg + (i % seg))
  for (let r = 0; r < rings; r++) for (let i = 0; i < seg; i++) { const o = r % 2; if (r === 0) ix.push(0, I(1, i), I(1, i + 1)); else if (o) ix.push(I(r, i), I(r + 1, i), I(r + 1, i + 1), I(r, i), I(r + 1, i + 1), I(r, i + 1)); else ix.push(I(r, i), I(r + 1, i), I(r, i + 1), I(r, i + 1), I(r + 1, i), I(r + 1, i + 1)) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
const hex = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)))
/** A coconut palm with feathered fronds. */
function coco(k: Kit, x: number, z: number, h: number, lean: P2, s = 1, n = 11) {
  const T: P3 = [x + lean[0], h, z + lean[1]], cv = new THREE.CatmullRomCurve3([new THREE.Vector3(x, -0.02, z), new THREE.Vector3(x + lean[0] * 0.25, h * 0.4, z + lean[1] * 0.25), new THREE.Vector3(...T)]), g = new THREE.TubeGeometry(cv, 7, 0.026 * s, 6), p = g.getAttribute('position')
  for (let i = 0; i <= 7; i++) { const c = cv.getPointAt(i / 7), r = 1.35 - 0.6 * (i / 7) + (i % 2 ? 0.1 : 0); for (let j = 0; j < 7; j++) { const m = i * 7 + j; p.setXYZ(m, c.x + (p.getX(m) - c.x) * r, p.getY(m), c.z + (p.getZ(m) - c.z) * r) } }
  k.add(g, { color: '#7d6549', grain: 0.9 })
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k.rnd(0.22), L = k.rnd(0.34, 0.46) * s, up = k.rnd(0.02, 0.2) * s, m = 7, l: P3[] = [], sx = -Math.sin(a), sz = Math.cos(a), P = (t: number): P3 => [T[0] + Math.cos(a) * L * t, T[1] + up * Math.sin(t * 2.3) - 0.34 * t * t * L * 1.5, T[2] + Math.sin(a) * L * t]
    for (let j = 0; j < m; j++) { const t = (j + 0.2) / m, q = P(t), q2 = P(Math.min(1, t + 0.17)), w = 0.085 * s * Math.sin(Math.PI * (0.16 + 0.8 * t)); for (const e of [-1, 1]) { const tip: P3 = [q2[0] + Math.cos(a) * 0.02 + sx * w * e, q2[1] - w * 0.55, q2[2] + Math.sin(a) * 0.02 + sz * w * e]; e > 0 ? l.push(q, tip, q2) : l.push(q, q2, tip) } }
    const f = k.soup(l), nn = f.getAttribute('normal'); for (let v = 0; v < nn.count; v++) if (nn.getY(v) < 0) nn.setXYZ(v, -nn.getX(v), -nn.getY(v), -nn.getZ(v)); k.add(f, { color: k.pick(['#3b7d41', '#2f6b3a', '#4c8a45']), grain: 0.2, anim: 'sway', vary: 0.15 })
  }
  for (let i = 0; i < 4; i++) k.add(ball(0.026 * s, 6, 4), { color: k.pick(['#8a8a3a', '#7a5f35']), grain: 0.4 }, { x: T[0] + Math.sin(i * 1.7) * 0.036 * s, y: T[1] - 0.03 * s, z: T[2] + Math.cos(i * 1.7) * 0.036 * s })
}
const PIT: P2 = [0, 0.26], PR = 0.24

export function build(k: Kit) {
  const leaf = (L: number, W: number): Geo => { const l: P3[] = [], m = 5, P = (t: number, e: number): P3 => [(t - 0.5) * L, 0.012 * Math.sin(t * 3.1) + Math.abs(e) * 0.008, e * W * Math.sin(Math.PI * (0.08 + 0.86 * t))]; for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m; for (const e of [-1, 1]) e > 0 ? l.push(P(a, 0), P(a, e), P(b, e), P(a, 0), P(b, e), P(b, 0)) : l.push(P(a, 0), P(b, e), P(a, e), P(a, 0), P(b, 0), P(b, e)) } return k.soup(l) }
  // lawn, trodden earth, and the rim of dug soil around the pit
  const d = (x: number, z: number) => Math.hypot(x - PIT[0], z - PIT[1])
  k.add(pad(0.9, 34, 12, (x, z) => { const q = d(x, z) / PR; return 0.008 + (q < 0.95 ? 0.004 : 0.075 * Math.exp(-Math.pow((q - 1.18) / 0.2, 2)) * (1 + 0.5 * k.noise(x * 17, z * 17))) }, (x, z) => { const q = d(x, z) / PR; return hex('#4a7a38', '#5f8f44', 0.5 + 0.5 * k.noise(x * 6, z * 6)).lerp(new THREE.Color('#4a3022'), Math.max(0, Math.min(1, (2.3 - q) * 1.1 + 0.5 * k.noise(x * 9, z * 9)))) }), { color: '#ffffff', grain: 0.75, vary: 0 })
  k.in({ x: PIT[0], z: PIT[1] }, () => {
    k.add(turned([[0.31, 0.012], [0.285, 0.062], [0.255, 0.078], [0.232, 0.062], [0.215, 0.012]], 26), { color: '#53372a', grain: 0.95, vary: 0 }); k.add(new THREE.CircleGeometry(0.22, 20), { color: '#7a2a10', emit: 0.1, grain: 0.3 }, { y: 0.02, rx: -1.5708 })
    for (let i = 0; i < 22; i++) { const a = k.rnd(6.283), r = k.rnd(0.25, 0.36); k.add(new THREE.OctahedronGeometry(k.rnd(0.012, 0.026), 0), { color: k.pick(['#4a3022', '#5e4030', '#3d2820']), grain: 0.9 }, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: r < 0.3 ? 0.066 : 0.018, ry: k.rnd(3), rx: k.rnd(3) }) }
    // river stones, dull orange with paler edges; the hottest ones lie in the middle
    for (let i = 0; i < 46; i++) {
      const t = i / 46, a = i * 2.39996, r = 0.215 * Math.sqrt(t), hot = k.rnd() < 0.85 - 0.4 * t, s = k.rnd(0.032, 0.05), g = ball(s, 7, 5), p = g.getAttribute('position'), c: number[] = [], o = k.rnd(50)
      for (let v = 0; v < p.count; v++) { const f = 1 + 0.2 * k.noise(p.getX(v) * 30 + o, p.getY(v) * 30, p.getZ(v) * 30), q = hot ? hex('#b8330c', '#ffa040', 0.45 + 0.9 * k.noise(p.getX(v) * 34 + o, p.getZ(v) * 34, 3)) : hex('#4a4442', '#7d6a60', k.rnd()); p.setXYZ(v, p.getX(v) * f, p.getY(v) * f * 0.72, p.getZ(v) * f); c.push(q.r, q.g, q.b) }
      g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', grain: hot ? 0.3 : 0.7, emit: hot ? 0.2 : 0, anim: hot ? 'flicker' : 'none' }, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0.036 + 0.045 * (1 - t) + k.rnd(0.012), ry: k.rnd(6) })
    }
    for (const [a, l, t] of [[0.4, 0.17, 0.25], [1.7, 0.15, -0.2], [2.9, 0.18, 0.2], [4.1, 0.14, -0.25], [5.3, 0.16, 0.22]] as const) { const A: P3 = [Math.sin(a) * 0.19, 0.085, Math.cos(a) * 0.19], B: P3 = [Math.sin(a + t) * (0.19 - l), 0.105, Math.cos(a + t) * (0.19 - l)]; k.add(rod(A, B, 0.02, 7, 0.017), { color: '#3a2720', grain: 0.95 }); k.add(ball(0.0185, 7, 4), { color: '#ff7a22', emit: 0.55, anim: 'flicker' }, { x: B[0], y: B[1], z: B[2] }) }
    // low flames
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + 0.5, r = 0.16 * Math.sqrt((i + 0.6) / 15), h = k.rnd(0.045, 0.1) * (1.3 - r * 3), w = h * 0.26, b = k.rnd(-0.02, 0.02), p: number[] = [], c: number[] = [], lo = new THREE.Color('#ffd261'), mid = new THREE.Color('#ff9a2a'), hi = new THREE.Color('#f2501c')
      for (const q of [0, 1.05, 2.1]) { const x = Math.cos(q) * w, z = Math.sin(q) * w, tri = (A: P3, B: P3, C: P3, ca: THREE.Color, cb: THREE.Color, cc: THREE.Color) => { p.push(...A, ...B, ...C); for (const u of [ca, cb, cc]) c.push(u.r, u.g, u.b) }; tri([-x * 0.5, 0, -z * 0.5], [x * 0.5, 0, z * 0.5], [x, h * 0.3, z], lo, lo, mid); tri([-x * 0.5, 0, -z * 0.5], [x, h * 0.3, z], [-x, h * 0.3, -z], lo, mid, mid); tri([-x, h * 0.3, -z], [x, h * 0.3, z], [b, h, b], mid, mid, hi) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); k.add(g, { color: '#ffffff', emit: 0.5, anim: 'flicker' }, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0.08, ry: k.rnd(3) })
    }
    // fire light: strong and orange from below
    k.lamp(0, 0.25, 0, { color: '#ff8a34', power: 3.1, reach: 0.66 }); k.lamp(-0.15, 0.2, 0.1, { color: '#ff7a28', power: 1.1, reach: 0.42 }); k.lamp(0.15, 0.2, 0.08, { color: '#ff7a28', power: 1.1, reach: 0.42 }); k.lamp(0, 0.55, 0.02, { color: '#ff9444', power: 1.2, reach: 0.65 })
    for (let i = 0; i < 9; i++) k.mist(0.015 * Math.sin(i * 1.3), 0.3 + i * 0.12, -0.02 + 0.012 * Math.cos(i), 0.09 + i * 0.018, 0.17 - i * 0.012, '#b4cde2')
  })

  // the small wooden house with its tin roof
  k.in({ x: -0.3, z: -0.55, ry: 0.22 }, () => {
    const w = 0.72, dd = 0.3, H = 0.4, wall = { color: '#a9d6cf', grain: 0.4 }, trim = { color: '#f3efe2', grain: 0.25 }
    for (const x of [-0.3, 0, 0.3]) for (const z of [-0.11, 0.11]) k.add(k.box(0.035, 0.07, 0.035, 0), { color: '#6d5a48', grain: 0.8 }, { x, z })
    k.add(k.box(w, H, dd, 0), wall, { y: 0.06 }); for (let i = 1; i < 7; i++) k.add(new THREE.PlaneGeometry(w, 0.005), { color: '#7faaa6', grain: 0.2 }, { y: 0.06 + i * 0.055, z: dd / 2 + 0.0015 })
    k.add(k.gable(w, 0.13, dd), wall, { y: 0.46 })
    const tin: P3[] = [], C = 18, q = (i: number, j: number, s: number): P3 => [(i / C - 0.5) * (w + 0.12), 0.61 - j * 0.185 + (i % 2 ? 0.009 : 0), s * (0.0 + j * 0.235)]; for (let i = 0; i < C; i++) { tin.push(q(i, 0, 1), q(i, 1, 1), q(i + 1, 1, 1), q(i, 0, 1), q(i + 1, 1, 1), q(i + 1, 0, 1)); tin.push(q(i, 0, -1), q(i + 1, 1, -1), q(i, 1, -1), q(i, 0, -1), q(i + 1, 0, -1), q(i + 1, 1, -1)) }
    k.add(k.soup(tin), { color: '#a85a3c', grain: 0.55, metal: 0.35, vary: 0 }); k.add(k.box(w + 0.13, 0.014, 0.03, 0), { color: '#8d4a34', metal: 0.3, grain: 0.4 }, { y: 0.606 })
    k.add(k.box(0.15, 0.3, 0.01, 0), trim, { x: 0.13, y: 0.06, z: dd / 2 }); k.add(new THREE.PlaneGeometry(0.115, 0.275), { color: '#ffb760', emit: 0.42, anim: 'window' }, { x: 0.13, y: 0.2, z: dd / 2 + 0.0065 }); k.add(k.box(0.045, 0.275, 0.012, 0), { color: '#3f7f86', grain: 0.4 }, { x: 0.05, y: 0.062, z: dd / 2 + 0.02, ry: -0.7 })
    k.window(-0.17, 0.19, dd / 2, 0.15, 0.13, { emit: 0.6, color: '#ffc37a', frame: '#f3efe2' }); for (let i = 0; i < 4; i++) k.add(new THREE.PlaneGeometry(0.15, 0.007), trim, { x: -0.17, y: 0.215 + i * 0.03, z: dd / 2 + 0.015 })
    k.add(k.box(0.2, 0.03, 0.07, 0), { color: '#9c7650', grain: 0.7 }, { x: 0.13, y: 0.03, z: dd / 2 + 0.04 }); k.add(k.box(0.2, 0.02, 0.06, 0), { color: '#8a6846', grain: 0.7 }, { x: 0.13, y: 0, z: dd / 2 + 0.1 })
    k.lamp(0.13, 0.25, dd / 2 + 0.12, { power: 0.6, reach: 0.4 }); k.lamp(-0.17, 0.27, dd / 2 + 0.13, { power: 0.5, reach: 0.4 }); lights(k, [-0.4, 0.42, 0.235], [0.4, 0.42, 0.235], 14, { colors: ['#FF7A2F', '#FFD24A', '#19C3B2'], sag: 0.02, size: 0.012, power: 0.25 })
  })
  coco(k, 0.6, -0.42, 1.12, [0.1, 0.06], 1.05, 14); k.lamp(0.42, 0.2, -0.2, { color: '#ff9444', power: 0.5, reach: 0.45 })

  k.in({ x: -0.74, z: -0.16 }, () => { k.add(rod([0, 0, 0], [0.01, 0.34, 0.01], 0.034, 7, 0.022), { color: '#8a9a4c', grain: 0.6 }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + k.rnd(0.4), up = k.rnd(0.3, 1.0), c = Math.cos(up); k.add(k.at(k.at(leaf(0.4, 0.06), { x: 0.2 }), { rz: up, ry: a }), { color: k.pick(['#4fa04a', '#3f8f42', '#6fb84f']), grain: 0.15, metal: 0.08, anim: 'sway', vary: 0.14 }, { y: 0.32, x: 0.01 * c }) } })

  // the family: turquoise cloth with white hibiscus, cut into shirts, dresses and wrapped sulu
  const cloth = '#12a2e0', deep = '#0d8acb' /* the firelight turns this blue back to turquoise */, bloom = (skirt: boolean): Part[] => Array.from({ length: skirt ? 15 : 7 }, (_, i): Part => { const low = i >= 7, a = low ? (i - 7) * 0.79 + 0.2 : [-0.75, -0.1, 0.55, 1.4, 2.5, 3.6, 4.8][i], y = low ? [0.03, 0.055][i % 2] : [0.095, 0.078, 0.1, 0.09, 0.09, 0.085, 0.095][i], r = low ? (y < 0.04 ? 0.0415 : 0.0365) : 0.0325; return [new THREE.CircleGeometry(0.0085, 5), '#f4f1e6', { x: Math.sin(a) * r, y, z: Math.cos(a) * r, ry: a }] })
  const sulu = (len = 0.018): Part[] => [[turned([[0.041, len], [0.0355, 0.055], [0.029, 0.088]], 9), deep], ...bloom(true), ...[-1, 1].flatMap((s): Part[] => [[cyl(0.0105, 0.009, len + 0.006, 5), '#6b4028', { x: s * 0.016 }], [ball(0.011, 5, 3), '#6b4028', { x: s * 0.016, y: 0.005, z: 0.006, sz: 1.5, sy: 0.6 }]])]
  const fam = (x: number, z: number, s: number, o: Partial<Who> & { flower?: boolean }) => { const ry = o.ry ?? Math.atan2(PIT[0] - x, PIT[1] - z), more: Part[] = [...(o.sit ? bloom(false) : sulu()), ...(o.flower ? [[ball(0.008, 5, 2), '#ff5a6a', { x: 0.02, y: 0.158, z: 0.008 }] as Part] : []), ...(o.more ?? [])]; person(k, { hands: [[-0.042, 0.072, 0.01], [0.042, 0.072, 0.01]], ...o, x, z, y: 0.01, s, ry, top: cloth, low: deep, gown: !o.sit, more }) }
  fam(-0.3, -0.1, 1.72, { hands: [[-0.02, 0.1, 0.05], [0.03, 0.09, 0.056]] }); // father, holding the long stick
  k.add(rod([-0.265, 0.02, 0.04], [-0.225, 0.34, -0.03], 0.0065, 5), { color: '#8a6846', grain: 0.6 })
  fam(-0.12, -0.17, 1.6, { long: true, flower: true, hands: [[-0.026, 0.095, 0.045], [0.026, 0.095, 0.045]] }); fam(0.09, -0.19, 1.18, { hands: [[-0.04, 0.08, 0.012], [0.05, 0.17, 0.02]] }); fam(0.25, -0.14, 1.66, { hair: '#b9b4ac', long: true, flower: true }) // mother, son, grandmother
  fam(0.41, -0.02, 1.05, { long: true, flower: true, hands: [[-0.05, 0.165, 0.02], [0.05, 0.165, 0.02]] }); fam(-0.52, 0.08, 1.6, { sit: true, hair: '#8f8a84', ry: 1.15, hands: [[-0.03, 0.09, 0.05], [0.035, 0.088, 0.05]] }); fam(0.55, 0.1, 1.55, { sit: true, long: true, flower: true, ry: -0.7, hands: [[-0.02, 0.088, 0.055], [0.03, 0.088, 0.055]] })
  // the mats the elders sit on
  for (const [x, z, a] of [[-0.52, 0.08, 0.3], [0.55, 0.1, -0.3]]) { k.add(k.box(0.24, 0.006, 0.2, 0), { color: '#d1ad6c', grain: 0.6 }, { x, z, y: 0.012, ry: a }); for (const e of [-0.09, 0.09]) k.add(k.box(0.24, 0.0075, 0.012, 0), { color: '#5a3426', grain: 0.3 }, { x: x + Math.sin(a) * e, z: z + Math.cos(a) * e, y: 0.012, ry: a }) }

  // ready to go in: banana leaves, frond baskets with parcels, a heap of taro
  for (let i = 0; i < 7; i++) k.add(leaf(k.rnd(0.36, 0.44), k.rnd(0.06, 0.075)), { color: k.pick(['#4fa04a', '#3f8f42', '#66b552']), grain: 0.12, metal: 0.12, vary: 0.12 }, { x: -0.52 + k.rnd(-0.02, 0.02), z: 0.42 + k.rnd(-0.02, 0.02), y: 0.012 + i * 0.008, ry: 0.55 + k.rnd(-0.22, 0.22) })
  const basket = (x: number, z: number, ry: number, fill: () => void) => k.in({ x, z, y: 0.01, ry }, () => { k.add(turned([[0.075, 0], [0.098, 0.018], [0.108, 0.04]], 12), { color: '#6f9a45', grain: 0.6 }, { sz: 0.75 }); k.add(new THREE.CircleGeometry(0.09, 12), { color: '#587d38', grain: 0.6 }, { y: 0.02, rx: -1.5708, sy: 0.75 }); for (let i = 0; i < 16; i++) { const a = i * 0.3927; k.add(rod([Math.sin(a) * 0.1, 0.012, Math.cos(a) * 0.075], [Math.sin(a + 0.35) * 0.112, 0.05, Math.cos(a + 0.35) * 0.084], 0.005, 3), i % 2 ? '#8ab558' : '#557a36') } fill() })
  basket(0.52, 0.33, -0.4, () => { for (const [x, z] of [[-0.045, 0.015], [0.03, -0.025], [0.04, 0.035]]) { k.add(k.box(0.066, 0.034, 0.05, 0.007), { color: k.pick(['#4b8a3e', '#5c9a48']), grain: 0.4, metal: 0.08 }, { x, z, y: 0.022, ry: k.rnd(3) }); k.add(k.box(0.012, 0.036, 0.054, 0), { color: '#c9b46a', grain: 0.2 }, { x, z, y: 0.022, ry: k.rnd(3) }) } })
  basket(0.7, 0.2, 0.5, () => { for (let i = 0; i < 5; i++) k.add(ball(0.026, 6, 4), { color: k.pick(['#c9763a', '#b5623a']), grain: 0.6 }, { x: Math.sin(i * 1.3) * 0.045, z: Math.cos(i * 1.3) * 0.032, y: 0.036, sx: 1.5, ry: i }) })
  for (let i = 0; i < 9; i++) { const L = i < 5 ? 0 : i < 8 ? 1 : 2, x = 0.62 + [-0.075, -0.03, 0.02, 0.07, 0.0, -0.045, 0.005, 0.045, 0.0][i], z = 0.5 + [0, 0.045, -0.03, 0.03, 0.02, 0.015, -0.005, 0.02, 0.012][i], g = ball(0.034, 7, 5); k.add(g, { color: k.pick(['#6b4a34', '#7a553c', '#5a3d2c']), grain: 0.95, vary: 0.14 }, { x, z, y: 0.034 + L * 0.042, sz: 1.45, sy: 0.95, ry: k.rnd(-0.6, 0.6) }); const a = k.rnd(-0.4, 0.4); k.add(k.soup([[0, 0, 0], [0.008, 0, 0.004], [0.004 + a * 0.03, 0.05, 0.02], [0, 0, 0], [-0.008, 0, 0.004], [-0.012, 0.045, -0.006]]), { color: '#d58aa0', grain: 0.2 }, { x, z: z + 0.045, y: 0.036 + L * 0.042 }) }
  // spade stuck in the soil, a kettle, and garden plants
  k.add(rod([-0.36, 0.02, 0.4], [-0.41, 0.3, 0.36], 0.008, 5), { color: '#a57a4c', grain: 0.5 }); k.add(k.box(0.06, 0.075, 0.008, 0), { color: '#8f979c', metal: 0.7, grain: 0.3 }, { x: -0.357, z: 0.402, y: -0.005, rz: 0.17 }); k.add(k.box(0.05, 0.012, 0.012, 0), { color: '#a57a4c' }, { x: -0.411, z: 0.36, y: 0.298, rz: 0.17 })
  k.foliage(30, i => { const a = i % 3 ? k.rnd(1.5, 4.8) : k.rnd(-1.4, 1.4), r = k.rnd(0.7, 0.86); if (Math.cos(a) > 0.12 && Math.abs(Math.sin(a) * r) < 0.8) return null; return [Math.sin(a) * r, Math.cos(a) * r, 0, k.rnd(0.09, 0.22)] }, { kinds: ['fern', 'bush', 'flower', 'tuft', 'fern'], leaf: ['#3f8a45', '#4f9a4a', '#2f6f3c', '#77a844'], blossom: ['#ff5a6a', '#ffd24a', '#f4f1e6'] })
}
