import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Lalibela: seven pilgrims in white cotton shawls climb a red hillside path in single file, four of them with thin beeswax candles.
// This shows the nights around 7 January (Genna), not 24 December: the caption has to say so. No churches, priests or holy objects here.
export const meta = { r: 0.9, h: 1.1, hot: [{ id: 'pilgrims', label: 'Pilgrims with candles, on the nights around 7 January', p: [0, 0.05, 0.3] as P3, r: 0.34 }, { id: 'house', label: 'A round house of red stone', p: [-0.52, 0.1, -0.3] as P3, r: 0.24 }] }
const SKIN = ['#6b4028', '#7b4c30', '#5d3824', '#87553a']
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
/** A soft round patch of ground: height and colour per point, rim tucked just under the scene's own ground. */
const pad = (R: number, seg: number, rings: number, H: (x: number, z: number) => number, col: (x: number, z: number) => THREE.Color, squash = 1): Geo => {
  const p: number[] = [], c: number[] = [], ix: number[] = [], P = (x: number, z: number, rim: boolean) => { p.push(x, rim ? -0.03 : H(x, z), z); const q = col(x, z); c.push(q.r, q.g, q.b) }
  P(0, 0, false); for (let r = 1; r <= rings; r++) for (let i = 0; i < seg; i++) { const a = ((i + (r % 2) * 0.5) / seg) * 6.28319, d = (r / rings) * R * (r === rings ? 1 + 0.03 * Math.sin(a * 7) : 1); P(Math.sin(a) * d, Math.cos(a) * d * squash, r === rings) }
  const I = (r: number, i: number) => (r === 0 ? 0 : 1 + (r - 1) * seg + (i % seg))
  for (let r = 0; r < rings; r++) for (let i = 0; i < seg; i++) { const o = r % 2; if (r === 0) ix.push(0, I(1, i), I(1, i + 1)); else if (o) ix.push(I(r, i), I(r + 1, i), I(r + 1, i + 1), I(r, i), I(r + 1, i + 1), I(r, i + 1)); else ix.push(I(r, i), I(r + 1, i), I(r, i + 1), I(r, i + 1), I(r + 1, i), I(r + 1, i + 1)) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
const hex = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)))
/** A limb that gets thinner along its length, a little knobbly. */
const limb = (k: Kit, pts: P3[], r0: number, r1: number, seg = 7, steps = pts.length * 3): Geo => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, steps, 1, seg), p = g.getAttribute('position'), o = k.rnd(40)
  for (let i = 0; i <= steps; i++) { const c = cv.getPointAt(i / steps), t = i / steps; for (let j = 0; j <= seg; j++) { const n = i * (seg + 1) + j, a = (j % seg) / seg * 6.283, r = (r0 + (r1 - r0) * Math.pow(t, 0.75)) * (1 + 0.28 * k.noise(Math.cos(a) * 1.5 + o, t * 5, Math.sin(a) * 1.5)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r) } }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}
const smooth01 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const WAY = new THREE.CatmullRomCurve3(([[0.62, 0.74], [0.36, 0.6], [0.04, 0.53], [-0.24, 0.38], [-0.27, 0.13], [-0.04, -0.02], [0.2, -0.13], [0.24, -0.36], [0.1, -0.56]] as P2[]).map(([x, z]) => new THREE.Vector3(x, 0, z)))
const TRACK = Array.from({ length: 61 }, (_, i) => WAY.getPointAt(i / 60))
const off = (x: number, z: number) => { let d = 9; for (const q of TRACK) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); return d }

export function build(k: Kit) {
  // the hill: red earth, a dusty path worn into it, dry grass
  const raw = (x: number, z: number) => 0.44 * (1 - smooth01(0.12, 0.92, Math.hypot((x - 0.06) * 0.92, z + 0.3))) + 0.02
  const H = (x: number, z: number) => { const r = Math.hypot(x, z), d = off(x, z), n = 0.022 * k.noise(x * 5, z * 5) + 0.01 * k.noise(x * 13, z * 13), shelf = (cx: number, cz: number, R: number, h: number, y: number) => y + (h - y) * smooth01(R + 0.12, R, Math.hypot(x - cx, z - cz)); let y = raw(x, z) + n * smooth01(0.05, 0.14, d) - 0.014 * smooth01(0.1, 0.04, d); y = shelf(-0.54, -0.3, 0.2, 0.17, y); y = shelf(0.58, -0.02, 0.17, 0.13, y); return Math.max(0.002, y * smooth01(0.9, 0.72, r)) }
  k.add(pad(0.9, 46, 17, H, (x, z) => hex('#9a4f35', '#b5654a', 0.5 + 0.6 * k.noise(x * 6, z * 6)).lerp(new THREE.Color('#7f7440'), Math.max(0, Math.min(0.75, 0.9 * k.noise(x * 4 + 9, z * 4) + 0.12)) * smooth01(0.07, 0.16, off(x, z))).lerp(new THREE.Color('#d39a72'), smooth01(0.11, 0.045, off(x, z)) * 0.85)), { color: '#ffffff', grain: 0.75, vary: 0 })
  // stones along the path, steps cut where it is steep
  for (let i = 0; i < 40; i++) { const q = TRACK[Math.floor(k.rnd(60))], t = TRACK[Math.min(60, TRACK.indexOf(q) + 1)], a = Math.atan2(t.x - q.x, t.z - q.z), s = k.pick([-1, 1]), x = q.x + Math.cos(a) * s * k.rnd(0.085, 0.115), z = q.z - Math.sin(a) * s * k.rnd(0.085, 0.115); if (off(x, z) < 0.075) continue; k.add(new THREE.OctahedronGeometry(k.rnd(0.014, 0.034), 0), { color: k.pick(['#a5604a', '#8c5a45', '#b9805f', '#7a4c3c']), grain: 0.85 }, { x, z, y: H(x, z) + 0.006, rx: k.rnd(3), ry: k.rnd(3), sy: 0.75 }) }
  for (let i = 0; i < 9; i++) { const t = 0.56 + i * 0.045, q = WAY.getPointAt(t), d = WAY.getTangentAt(t); k.add(k.box(0.15, 0.022, 0.028, 0), { color: '#a8694e', grain: 0.85, vary: 0.12 }, { x: q.x, z: q.z, y: H(q.x, q.z) - 0.008, ry: Math.atan2(d.x, d.z) + k.rnd(-0.1, 0.1) }) }

  // round two-storey houses of red stone under thatch
  const house = (x: number, z: number, R: number, h: number, ry: number, stair: boolean) => k.in({ x, z, y: H(x, z) - 0.02, ry }, () => {
    const p: number[] = [], c: number[] = [], nn: number[] = [], rows = 11, sg = 17, A0 = -2.1, A1 = 2.1, tones = ['#b5654a', '#a3583f', '#c47b5a', '#8c5a45', '#b9735a']
    for (let j = 0; j < rows; j++) for (let i = -1; i < sg; i++) { const sh = (j % 2) * 0.5, a = A0 + ((Math.max(0, i + sh)) / sg) * (A1 - A0), b = A0 + (Math.min(sg, i + 1 + sh) / sg) * (A1 - A0); if (b - a < 0.02) continue; const y0 = (j / rows) * h, y1 = ((j + 1) / rows) * h, q = new THREE.Color(k.pick(tones)).multiplyScalar(k.rnd(0.88, 1.1)), r = R * (1 + k.rnd(-0.012, 0.012)), P = (u: number, y: number): P3 => [Math.sin(u) * r * (1 - 0.05 * y / h), y, Math.cos(u) * r * (1 - 0.05 * y / h)]; for (const [u, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) { p.push(...P(u, y)); nn.push(Math.sin(u), 0.05, Math.cos(u)); c.push(q.r, q.g, q.b) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', grain: 0.8, vary: 0 }); k.add(new THREE.CylinderGeometry(R * 0.94, R * 0.98, h, 12, 1, true, 2.05, 2.2).translate(0, h / 2, 0), { color: '#9a5640', grain: 0.8 })
    k.add(new THREE.TorusGeometry(R * 0.985, 0.008, 4, 22), { color: '#7a4a38', grain: 0.7 }, { y: h * 0.5, rx: 1.5708 })
    // doors and small windows
    const open = (a: number, y: number, w: number, hh: number, lit: number) => k.in({ x: Math.sin(a) * R * 0.985, z: Math.cos(a) * R * 0.985, y, ry: a }, () => { k.add(k.box(w + 0.026, hh + 0.02, 0.014, 0), { color: '#5a3a28', grain: 0.6 }); k.add(new THREE.PlaneGeometry(w, hh), { color: '#ffae52', emit: lit, anim: 'flicker' }, { y: hh / 2 + 0.002, z: 0.0085 }) })
    open(0.1, 0.012, 0.075, 0.145, 0.42); open(-0.75, h * 0.62, 0.042, 0.06, 0.55); open(0.72, h * 0.62, 0.042, 0.06, 0.5); if (stair) open(0.02, h * 0.55, 0.062, 0.12, 0.34)
    if (stair) for (let i = 0; i < 8; i++) { const a = 1.25 - i * 0.155, y = ((i + 1) / 8) * h * 0.53; k.add(k.box(0.07, y, 0.042, 0), { color: k.pick(['#a3583f', '#8c5a45', '#b5654a']), grain: 0.85, vary: 0.1 }, { x: Math.sin(a) * (R + 0.03), z: Math.cos(a) * (R + 0.03), ry: a + 1.5708 }) }
    // thatch in ragged rings, tied at the top
    const T = h * 0.98, RH = R * 1.12; for (let j = 0; j < 5; j++) { const u0 = j / 5, u1 = Math.min(1, (j + 1.35) / 5), rr = (u: number) => R * 1.34 * (1 - u) + 0.012, g2 = new THREE.CylinderGeometry(rr(u1), rr(u0) + 0.012, (u1 - u0) * RH, 22, 1, true), v = g2.getAttribute('position'); for (let i = 0; i < v.count; i++) if (v.getY(i) < 0) { const f = 1 + 0.03 * Math.sin(i * 2.7) + k.rnd(-0.02, 0.02); v.setXYZ(i, v.getX(i) * f, v.getY(i) - 0.012 - 0.012 * Math.cos(i * 1.9), v.getZ(i) * f) } g2.computeVertexNormals(); k.add(g2, { color: ['#8a6d44', '#9c7c50', '#87693f', '#a38556', '#927448'][j], grain: 0.9, vary: 0.05 }, { y: T - 0.03 + ((u0 + u1) / 2) * RH }) }
    k.add(turned([[0.02, 0], [0.026, 0.02], [0.014, 0.04], [0.02, 0.055], [0.0, 0.075]], 8), { color: '#6b4f30', grain: 0.8 }, { y: T + RH - 0.05 }); k.add(new THREE.CircleGeometry(R * 1.3, 18), { color: '#4a3524', grain: 0.8 }, { y: T - 0.022, rx: 1.5708 })
    k.lamp(0.03, 0.11, R + 0.1, { color: '#ffa648', power: 0.75, reach: 0.32 }); k.lamp(-Math.sin(0.75) * (R + 0.1), h * 0.68, Math.cos(0.75) * (R + 0.1), { color: '#ffa648', power: 0.4, reach: 0.24 })
  })
  house(-0.54, -0.3, 0.19, 0.38, 0.55, true); house(0.58, -0.02, 0.155, 0.32, -0.6, false)

  // dark spreading trees
  const tree = (x: number, z: number, s: number, lean: number) => { const y = H(x, z) - 0.02, bark = { color: '#4f3c2e', grain: 0.9 }; k.add(limb(k, [[x, y, z], [x + lean * 0.3, y + 0.22 * s, z], [x + lean, y + 0.42 * s, z + 0.02]], 0.03 * s, 0.015 * s, 6, 6), bark); for (const a of [0.4, 2.5, 4.4]) k.add(limb(k, [[x + lean * 0.8, y + 0.34 * s, z], [x + lean + Math.sin(a) * 0.12 * s, y + 0.5 * s, z + Math.cos(a) * 0.1 * s], [x + lean + Math.sin(a) * 0.24 * s, y + 0.58 * s, z + Math.cos(a) * 0.2 * s]], 0.013 * s, 0.004, 5, 4), bark)
    for (let i = 0; i < 17; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.4) / 17) * 0.3 * s, g = ball(k.rnd(0.075, 0.11) * s, 7, 4), p = g.getAttribute('position'), o = k.rnd(60); for (let v = 0; v < p.count; v++) { const f = 1 + 0.45 * k.noise(p.getX(v) * 16 + o, p.getY(v) * 16, p.getZ(v) * 16); p.setXYZ(v, p.getX(v) * f, p.getY(v) * f * 0.5, p.getZ(v) * f) } g.computeVertexNormals(); k.add(g, { color: k.pick(['#2f4a34', '#3a5a3a', '#28402f', '#4a6640']), grain: 0.8, anim: 'sway', vary: 0.14 }, { x: x + lean + Math.sin(a) * r, y: y + (0.63 - 0.2 * Math.pow(r / 0.3 / s, 2)) * s + k.rnd(-0.02, 0.02), z: z + Math.cos(a) * r * 0.85 }) } }
  tree(-0.2, -0.55, 1.1, -0.03); tree(0.52, -0.46, 1.15, 0.05); tree(0.74, 0.24, 0.72, 0.0)

  // the pilgrims. A shawl is a loose cone of folds with a narrow woven border; it lies over the shoulders, so every face and head of hair can be seen
  const prof = (y: number, hem: number) => { const t = Math.max(0, Math.min(1, (y - hem) / (0.126 - hem))); return 0.0455 - 0.0055 * t - 0.0205 * Math.pow(t, 4.5) }
  const shawl = (hem: number, seed: number): Geo => {
    const p: number[] = [], c: number[] = [], N = 18, put = (y0: number, y1: number, a: string, b = a) => { const A = new THREE.Color(a), B = new THREE.Color(b), P = (i: number, y: number): P3 => { const u = (i / N) * 6.28319, d = 1 - (y - hem) / (0.126 - hem), r = prof(y, hem) * (1 + 0.085 * d * Math.cos(u * 6 + seed) + 0.04 * d * Math.cos(u * 9 + seed * 2)); return [Math.sin(u) * r, y + 0.006 * d * Math.sin(u + seed), Math.cos(u) * r] }; for (let i = 0; i < N; i++) for (const [q, w] of [[P(i, y0), A], [P(i + 1, y0), A], [P(i + 1, y1), B], [P(i, y0), A], [P(i + 1, y1), B], [P(i, y1), B]] as const) { p.push(...q); c.push(w.r, w.g, w.b) } }
    put(hem, hem + 0.0045, '#e8b23a'); put(hem + 0.0045, hem + 0.0105, '#c8323a'); put(hem + 0.0105, hem + 0.0145, '#2f8a52'); const y = hem + 0.0145; put(y, 0.088, '#e4d8bf', '#f0e6d0'); put(0.088, 0.108, '#f0e6d0'); put(0.108, 0.118, '#f0e6d0'); put(0.118, 0.126, '#f0e6d0', '#dccfb4')
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const w = g.clone(); w.computeVertexNormals(); const n = w.getAttribute('normal'), m = new Map<string, THREE.Vector3>(), key = (i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]].map(v => Math.round(v * 1e5)).join(); for (let i = 0; i < n.count; i++) { const K = key(i), v = m.get(K) ?? new THREE.Vector3(); v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))); m.set(K, v) } const out: number[] = []; for (let i = 0; i < n.count; i++) { const v = m.get(key(i))!.clone().normalize(); out.push(v.x, v.y, v.z) } g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); return g
  }
  /** The end of the shawl, thrown over the left shoulder: its woven edge runs slantwise down the back. */
  const thrown = (hem: number): Geo => {
    const p: number[] = [], c: number[] = [], nn: number[] = [], n = 12, bands: [number, number, string][] = [[-0.012, -0.0045, '#f6eddb'], [-0.0045, -0.002, '#e8b23a'], [-0.002, 0.002, '#c8323a'], [0.002, 0.0045, '#2f8a52']]
    const P = (i: number, o: number): P3 => { const f = i / n, u = 0.75 + f * 3.3, y = 0.112 - Math.pow(f, 1.15) * (0.112 - hem - 0.02) - o, r = prof(y, hem) * 1.06 + 0.0025; return [Math.sin(u) * r, y, Math.cos(u) * r] }
    for (const [a, b, col] of bands) { const q = new THREE.Color(col); for (let i = 0; i < n; i++) for (const v of [P(i, b), P(i + 1, b), P(i + 1, a), P(i, b), P(i + 1, a), P(i, a)]) { p.push(...v); const l = Math.hypot(v[0], v[2]); nn.push(v[0] / l, 0.22, v[2] / l); c.push(q.r, q.g, q.b) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g
  }
  const pilgrim = (t: number, s: number, o: { candle?: boolean; stick?: boolean; dress?: boolean; bare?: boolean; look?: number; side?: number; skin: string; hem?: number }) => {
    const q = WAY.getPointAt(t), d = WAY.getTangentAt(t), ry = Math.atan2(d.x, d.z) + (o.look ?? 0), side = o.side ?? 0, x = q.x + Math.cos(ry) * side, z = q.z - Math.sin(ry) * side, y = H(x, z), hem = o.hem ?? 0.05, cloth = '#e9e2d2', parts: Part[] = []
    if (o.dress) parts.push([turned([[0.041, 0.01], [0.0385, 0.03], [0.036, 0.06]], 10), cloth], [turned([[0.0418, 0.01], [0.0414, 0.016]], 10), '#c8323a']); else for (const e of [-1, 1]) parts.push([cyl(0.0145, 0.0135, 0.062, 7), '#b9a888', { x: e * 0.016, y: 0.012, z: e * 0.008 }])
    for (const e of [-1, 1]) parts.push([k.at(ball(0.0105, 6, 3), { sx: 0.85, sy: 0.5, sz: 1.6 }), o.skin, { x: e * 0.016, y: 0.0065, z: 0.006 + e * 0.008 }], [k.box(0.019, 0.003, 0.036, 0), '#5a3a24', { x: e * 0.016, y: 0, z: 0.006 + e * 0.008 }])
    parts.push([ball(0.0205, 9, 7), o.skin, { y: 0.1465, z: 0.003 }], [new THREE.SphereGeometry(0.0215, 9, 4, 0, 6.2832, 0, 1.35), '#17100d', { y: 0.148, z: 0.0015, rx: -0.25 }], ...(o.bare ? [[turned([[0.031, 0.112], [0.0285, 0.121], [0.021, 0.126]], 10), '#f0e6d0']] as Part[] : [[new THREE.SphereGeometry(0.0247, 11, 6, 0, 6.2832, 0, 1.72), '#f0e6d0', { y: 0.1475, z: -0.0045, rx: -1.0 }], [new THREE.LatheGeometry([[0.03, 0.111], [0.0225, 0.1225], [0.0222, 0.131], [0.0245, 0.146]].map(([r, h]) => new THREE.Vector2(r, h)), 10, 1.15, 3.98), '#eadfc8', { z: -0.0035 }]] as Part[])); for (const e of [-1, 1]) parts.push([ball(0.0028, 4, 2), '#0f0a08', { x: e * 0.0076, y: 0.1475, z: 0.0225 }])
    const arm = (h: P3, e: number) => parts.push([rod([e * 0.03, 0.1, 0.008], h, 0.0125, 6, 0.0095), '#ece5d5'], [ball(0.0092, 6, 4), o.skin, { x: h[0], y: h[1], z: h[2] }])
    if (o.candle) { arm([0.012, 0.096, 0.058], 1); arm([-0.012, 0.113, 0.062], -1) } else if (o.stick) { arm([0.05, 0.105, 0.045], 1); arm([-0.03, 0.082, 0.032], -1) } else { arm([0.026, 0.086, 0.04], 1); arm([-0.026, 0.086, 0.04], -1) }
    k.in({ x, y, z, ry, s }, () => k.in({ rx: 0.07 }, () => { k.add(paint(k, parts), { color: '#ffffff', grain: 0.16, vary: 0.03 }); k.add(shawl(hem, t * 40), { color: '#ffffff', grain: 0.2, vary: 0.03 }); k.add(thrown(hem), { color: '#ffffff', grain: 0.12, vary: 0 }); if (o.stick) k.add(rod([0.056, 0, 0.056], [0.049, 0.185, 0.04], 0.0045, 5), { color: '#7a5434', grain: 0.6 })
      if (o.candle) { k.add(cyl(0.0032, 0.0036, 0.036, 5), { color: '#e2ab4e', grain: 0, vary: 0 }, { x: 0.011, y: 0.092, z: 0.062 }); k.add(turned([[0.0008, 0], [0.0046, 0.006], [0.0004, 0.0195]], 6), { color: '#ffcf70', emit: 1, anim: 'flicker', vary: 0 }, { x: 0.011, y: 0.128, z: 0.062 }); k.lamp(0.012, 0.15, 0.085, { color: '#ffa940', power: 0.85, reach: 0.19 }); k.lamp(0.09, 0.14, 0.05, { color: '#ffa940', power: 0.3, reach: 0.14 }) } }))
  }
  pilgrim(0.13, 1.72, { bare: true, skin: '#6b4028', candle: true, dress: true }); pilgrim(0.245, 1.2, { skin: '#7b4c30', dress: true, bare: true, hem: 0.056, look: 0.25 }); pilgrim(0.33, 1.78, { bare: true, skin: '#5d3824', stick: true, hem: 0.046 }); pilgrim(0.45, 1.7, { bare: true, skin: '#7b4c30', candle: true, dress: true }); pilgrim(0.555, 1.25, { bare: true, skin: '#6b4028', candle: true, hem: 0.056 }); pilgrim(0.65, 1.76, { bare: true, skin: '#87553a', dress: true }); pilgrim(0.775, 1.74, { bare: true, skin: '#5d3824', candle: true })

  // tin lanterns on stones, clay jars by the door, firewood, highland plants
  for (const [x, z] of [[0.4, 0.42], [-0.42, 0.5], [0.05, 0.16]]) { const y = H(x, z); k.add(k.box(0.07, 0.04, 0.06, 0), { color: '#9a5a44', grain: 0.9 }, { x, z, y: y - 0.01, ry: x * 5 }); k.add(k.box(0.026, 0.036, 0.026, 0), { color: '#ffb84d', emit: 0.8, anim: 'flicker' }, { x, z, y: y + 0.036 }); for (const e of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(rod([x + e[0] * 0.015, y + 0.03, z + e[1] * 0.015], [x + e[0] * 0.015, y + 0.076, z + e[1] * 0.015], 0.0025, 3), '#3a342e'); k.add(new THREE.ConeGeometry(0.025, 0.02, 4), { color: '#3a342e', metal: 0.4 }, { x, z, y: y + 0.084, ry: 0.785 }); k.lamp(x, y + 0.1, z + 0.05, { color: '#ffae4a', power: 0.55, reach: 0.3 }) }
  for (const [x, z, s] of [[-0.3, -0.12, 1], [-0.36, -0.07, 0.75], [0.42, 0.13, 0.85]]) k.add(turned([[0.02, 0], [0.036, 0.02], [0.038, 0.04], [0.022, 0.062], [0.018, 0.074], [0.024, 0.082]], 10), { color: '#7a4630', grain: 0.5 }, { x, z, y: H(x, z) - 0.004, s }); for (let i = 0; i < 6; i++) k.add(rod([0.72, 0, 0], [0.86, 0, 0], 0.011, 5), { color: '#7d5f42', grain: 0.8, vary: 0.15 }, { x: -1.42 + (i % 3) * 0.004, z: 0.02 + (i % 3) * 0.024 + (i > 2 ? 0.012 : 0), y: H(-0.63, 0.04) + 0.01 + (i > 2 ? 0.019 : 0) })
  k.foliage(90, () => { const a = k.rnd(6.283), r = Math.sqrt(k.rnd()) * 0.84, x = Math.sin(a) * r, z = Math.cos(a) * r; if (off(x, z) < 0.12 || Math.hypot(x + 0.54, z + 0.3) < 0.26 || Math.hypot(x - 0.58, z + 0.02) < 0.22) return null; return [x, z, H(x, z) - 0.006, k.rnd(0.05, 0.11)] }, { kinds: ['tuft', 'tuft', 'tuft', 'bush'], leaf: ['#7f8444', '#5f7040', '#9a8f4c', '#4a6640'] })
}
