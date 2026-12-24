import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Auckland: an old pohutukawa in full flower on a rocky bank above the harbour, lit by the fairy lights of a white villa behind it. A warm summer night.
export const meta = { r: 0.9, h: 1.35, hot: [{ id: 'flowers', label: 'Pōhutukawa in full flower', p: [0.16, 0.6, 0] as P3, r: 0.5 }, { id: 'swing', label: 'A swing under the tree', p: [-0.3, 0.05, 0.2] as P3, r: 0.13 }] }
const SKIN = ['#c98f66', '#8d5a3a', '#e0ab84', '#a8714a']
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
/** A limb that gets thinner along its length, a little knobbly. */
const limb = (k: Kit, pts: P3[], r0: number, r1: number, seg = 7, steps = pts.length * 3): Geo => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, steps, 1, seg), p = g.getAttribute('position'), o = k.rnd(40)
  for (let i = 0; i <= steps; i++) { const c = cv.getPointAt(i / steps), t = i / steps; for (let j = 0; j <= seg; j++) { const n = i * (seg + 1) + j, a = (j % seg) / seg * 6.283, r = (r0 + (r1 - r0) * Math.pow(t, 0.75)) * (1 + 0.28 * k.noise(Math.cos(a) * 1.5 + o, t * 5, Math.sin(a) * 1.5)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r) } }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}

export function build(k: Kit) {
  // the bank: grass on top, dark rocks along the front, a lick of harbour water below
  const top = (x: number, z: number) => 0.1 * (1 - Math.pow(Math.min(1, Math.hypot(x * 1.05, z * 1.2 + 0.18) / 0.95), 3)) + 0.008 * k.noise(x * 9, z * 9)
  const g: P3[] = [], N = 9, edge = (a: number) => Math.cos(a) > 0.2 ? 0.86 - 0.36 * Math.pow((Math.cos(a) - 0.2) / 0.8, 0.7) + 0.03 * Math.sin(a * 9) : 0.88
  const Pg = (i: number, r: number): P3 => { const a = (i / 30) * 6.283, d = (r / N) * edge(a), x = Math.sin(a) * d, z = Math.cos(a) * d; return [x, r === N ? -0.03 : Math.max(0.004, top(x, z)), z] }
  for (let i = 0; i < 30; i++) for (let r = 0; r < N; r++) { g.push(Pg(i, r), Pg(i, r + 1), Pg(i + 1, r + 1)); if (r) g.push(Pg(i, r), Pg(i + 1, r + 1), Pg(i + 1, r)) }
  const soil = k.soup(g); { const n = soil.getAttribute('normal'), p = soil.getAttribute('position'), e = 0.03; for (let i = 0; i < n.count; i++) { const x = p.getX(i), z = p.getZ(i), v = new THREE.Vector3(top(x - e, z) - top(x + e, z), 2 * e, top(x, z - e) - top(x, z + e)).normalize(); n.setXYZ(i, v.x, v.y, v.z) } }
  const sp = soil.getAttribute('position'), sc: number[] = []
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), red = Math.max(0, 1 - Math.hypot((x - 0.24) / 0.62, (z - 0.12) / 0.42)) * (0.75 + 0.5 * k.noise(x * 8, z * 8)), q = new THREE.Color('#4d6a34').lerp(new THREE.Color('#6b7d3c'), 0.5 + 0.5 * k.noise(x * 5, z * 5)).lerp(new THREE.Color('#a3202c'), Math.max(0, Math.min(0.8, red * 1.3))); sc.push(q.r, q.g, q.b) }
  soil.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); k.add(new THREE.BufferGeometry().copy(soil), { color: '#ffffff', grain: 0.7, vary: 0 })
  const wt: P3[] = [], W = (a: number, r: number): P3 => [Math.sin(a) * r, 0.012, 0.36 + Math.cos(a) * r * 0.66]
  for (let i = 0; i < 16; i++) { const a = -1.75 + (i / 16) * 3.5, b = -1.75 + ((i + 1) / 16) * 3.5; for (const [r, s] of [[0, 0.4], [0.4, 0.78]]) wt.push(W(a, r), W(a, s), W(b, s), W(a, r), W(b, s), W(b, r)) }
  k.add(k.soup(wt), { color: '#1f4a5a', grain: 0.45, metal: 0.4, vary: 0 }) // still, dark shallows: moving water here only mirrored the lamps as a gold patch on the lawn
  for (let i = 0; i < 15; i++) { const a = -1.5 + (i / 14) * 3 + k.rnd(-0.06, 0.06), e = edge(a) + k.rnd(-0.03, 0.05), s = k.rnd(0.12, 0.2); k.add(new THREE.IcosahedronGeometry(s / 2, 0), { color: k.pick(['#4c4a4b', '#5d5852', '#3f4146', '#6b635a']), grain: 0.95, moss: 0.35, metal: 0.12 }, { x: Math.sin(a) * e, z: Math.cos(a) * e, y: k.rnd(0.015, 0.05), rx: k.rnd(3), ry: k.rnd(3), sy: 0.75 }) }
  for (let i = 0; i < 7; i++) { const a = k.rnd(-1.2, 1.2); k.add(new THREE.OctahedronGeometry(k.rnd(0.02, 0.04), 0), { color: '#454649', grain: 0.9, metal: 0.2 }, { x: Math.sin(a) * 0.76, z: 0.38 + Math.cos(a) * k.rnd(0.3, 0.46), y: 0.012, ry: k.rnd(3) }) }

  // the villa: white weatherboards, a deep verandah with lacy trim, an iron roof
  k.in({ x: -0.23, z: -0.5, y: 0.075, ry: 0.1 }, () => {
    const w = 0.84, white = { color: '#e6e1d4', grain: 0.25 }, roof = { color: '#7d3a34', grain: 0.4, metal: 0.25 }
    k.add(k.box(w, 0.44, 0.24, 0), { color: '#d9d8cc', grain: 0.3 }, { z: -0.06 }); for (let i = 0; i < 6; i++) k.add(new THREE.PlaneGeometry(w, 0.006), { color: '#9fa5a2', grain: 0.2 }, { y: 0.07 + i * 0.06, z: 0.0615 })
    k.add(k.frustum(w + 0.08, 0.34, w - 0.3, 0.02, 0.2), roof, { y: 0.44, z: -0.06 }); k.add(k.box(0.07, 0.14, 0.06, 0), { color: '#a5563f', grain: 0.8 }, { x: -0.26, y: 0.54, z: -0.1 })
    // verandah: floor, steps, posts, curved iron roof
    k.add(k.box(w, 0.035, 0.2, 0), { color: '#a07b56', grain: 0.5 }, { z: 0.15 }); k.add(k.box(0.2, 0.02, 0.06, 0), { color: '#b9b0a0', grain: 0.5 }, { z: 0.275, x: 0.04 })
    const vr: P3[] = [], C = 14, v = (i: number, j: number): P3 => { const t = j / 3; return [((i / C) - 0.5) * (w + 0.06), 0.415 - 0.075 * t * t - (i % 2 ? 0.008 : 0), 0.05 + 0.23 * t] }
    for (let i = 0; i < C; i++) for (let j = 0; j < 3; j++) vr.push(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i, j), v(i + 1, j + 1), v(i + 1, j)); k.add(k.soup(vr), roof)
    for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * (w - 0.04); k.add(k.box(0.018, 0.29, 0.018, 0), white, { x, y: 0.035, z: 0.24 }); for (const s of [-1, 1]) { if ((i === 0 && s < 0) || (i === 4 && s > 0)) continue; k.add(k.soup([[0, 0, 0], [0, -0.075, 0], [s * 0.022, -0.03, 0], [0, 0, 0], [s * 0.022, -0.03, 0], [s * 0.07, 0, 0]]), white, { x: x + s * 0.009, y: 0.3, z: 0.24 }) } }
    k.add(k.box(w, 0.012, 0.014, 0), white, { y: 0.325, z: 0.24 }); k.add(k.box(w, 0.008, 0.012, 0), white, { y: 0.297, z: 0.24 }); for (let i = 0; i < 34; i++) k.add(new THREE.PlaneGeometry(0.008, 0.02), white, { x: (i / 33 - 0.5) * (w - 0.03), y: 0.315, z: 0.246, rz: i % 2 ? 0.6 : -0.6 })
    for (let i = 0; i < 13; i++) if (i < 6 || i > 8) k.add(new THREE.PlaneGeometry(0.01, 0.075), white, { x: (i / 12 - 0.5) * (w - 0.06), y: 0.075, z: 0.241 }); for (const s of [-1, 1]) k.add(k.box(0.33, 0.01, 0.012, 0), white, { x: s * 0.24, y: 0.112, z: 0.24 })
    // door and windows
    k.add(k.box(0.11, 0.25, 0.012, 0), white, { x: 0.04, y: 0.035, z: 0.062 }); k.add(k.box(0.08, 0.215, 0.012, 0), { color: '#2d5d63', grain: 0.3 }, { x: 0.04, y: 0.037, z: 0.067 }); k.window(0.04, 0.16, 0.064, 0.045, 0.07, { emit: 0.6, color: '#ffb45c' })
    for (const x of [-0.29, -0.13, 0.24]) { k.window(x, 0.1, 0.058, 0.095, 0.19, { emit: 0.65, color: k.pick(['#FFC070', '#ffb45c']), frame: '#e6e1d4' }); k.add(k.box(0.095, 0.007, 0.006, 0), white, { x, y: 0.192, z: 0.074 }) }
    for (const s of [-1, 1]) lights(k, [s * 0.42, 0.335, 0.262], [0, 0.34, 0.262], 11, { colors: ['#FFC25C', '#ffe2a6'], sag: 0.022, size: 0.012, power: 0.45 })
  })

  // the tree: several twisted trunks from one old root, leaning out over the bank
  const bark = { color: '#8a7462', grain: 0.95, moss: 0.12 }, base: P3 = [0.24, 0.06, -0.06], C0: P3 = [0.14, 0.88, 0.02]
  const limbs: [P3[], number, number][] = [
    [[base, [0.3, 0.24, 0.02], [0.45, 0.42, 0.1], [0.56, 0.62, 0.16], [0.66, 0.8, 0.14]], 0.075, 0.018], [[[0.2, 0.05, -0.05], [0.12, 0.27, -0.02], [-0.06, 0.46, 0.04], [-0.24, 0.62, 0.06], [-0.44, 0.76, 0.05]], 0.066, 0.016],
    [[[0.23, 0.05, -0.08], [0.24, 0.32, -0.08], [0.16, 0.58, -0.06], [0.2, 0.86, -0.02], [0.14, 1.08, 0]], 0.07, 0.016], [[[0.27, 0.05, 0.0], [0.23, 0.22, 0.12], [0.14, 0.42, 0.24], [0.16, 0.64, 0.34], [0.06, 0.8, 0.4]], 0.05, 0.014],
    [[[0.29, 0.05, -0.1], [0.42, 0.3, -0.16], [0.44, 0.58, -0.24], [0.4, 0.82, -0.3]], 0.055, 0.015], [[[0.12, 0.27, -0.02], [0.0, 0.5, -0.12], [-0.12, 0.76, -0.2]], 0.036, 0.012], [[[0.45, 0.42, 0.1], [0.44, 0.62, 0.24], [0.4, 0.8, 0.32]], 0.034, 0.012],
  ]
  for (const [p, a, b] of limbs) k.add(limb(k, p, a, b, 7, p.length * 2), bark); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; k.add(limb(k, [[0.24 + Math.sin(a) * 0.04, 0.13, -0.05 + Math.cos(a) * 0.04], [0.24 + Math.sin(a) * 0.12, 0.09, -0.05 + Math.cos(a) * 0.1], [0.24 + Math.sin(a + 0.3) * 0.22, 0.06, -0.05 + Math.cos(a + 0.3) * 0.17]], 0.028, 0.006, 5, 4), bark) }

  // the crown: a low dome of leaf clumps, most of it hidden by crimson brushes with gold tips
  const clumps: { p: P3; r: number; o: THREE.Vector3 }[] = [], A = 0.72, B = 0.4, D = 0.52
  for (let i = 0; i < 40; i++) { const t = (i + 0.5) / 40, el = Math.asin(1 - t * 1.12), a = i * 2.39996, q = Math.cos(el), o = new THREE.Vector3(Math.sin(a) * q, Math.sin(el), Math.cos(a) * q), s = k.rnd(0.86, 1.02); clumps.push({ p: [C0[0] + o.x * A * s, C0[1] - 0.12 + o.y * B * s, C0[2] + o.z * D * s], r: k.rnd(0.125, 0.18), o }) }
  const crimson = ['#d3202f', '#e02a38', '#b81a2c', '#ea3b3f']
  const rag = (r: number, bias: number): Geo => { const q = ball(r, 9, 6), p = q.getAttribute('position'), o = k.rnd(60); for (let i = 0; i < p.count; i++) { const f = 1 + 0.4 * k.noise(p.getX(i) * 13 + o, p.getY(i) * 13, p.getZ(i) * 13); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.68, p.getZ(i) * f) } q.computeVertexNormals(); const N1 = q.getAttribute('normal'), cc: number[] = [], g0 = new THREE.Color(k.pick(['#3d5a33', '#4a6a3a', '#34502f', '#56703f'])), g1 = new THREE.Color(k.pick(crimson)); for (let i = 0; i < p.count; i++) { const m = 0.62 * N1.getY(i) + 0.75 * k.noise(p.getX(i) * 19 + o, p.getY(i) * 19, p.getZ(i) * 19) + bias; const w = g0.clone().lerp(g1, Math.max(0, Math.min(0.92, m * 2.2))); cc.push(w.r, w.g, w.b) } q.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); return q }
  const tuft = (len: number, n: number, c0: string, c1: string): Geo => {
    const p: number[] = [], c: number[] = [], a0 = new THREE.Color(c0), a1 = new THREE.Color(c1); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k.rnd(0.6), up = k.rnd(0.35, 1.2), x = Math.cos(a) * len, z = Math.sin(a) * len, w = len * 0.2; p.push(-Math.sin(a) * w, 0, Math.cos(a) * w, Math.sin(a) * w, 0, -Math.cos(a) * w, x * k.rnd(0.8, 1.1), up * len, z * k.rnd(0.8, 1.1)); c.push(a0.r, a0.g, a0.b, a0.r, a0.g, a0.b, a1.r, a1.g, a1.b) }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); const nn = q.getAttribute('normal'); for (let i = 0; i < nn.count; i++) { const v = new THREE.Vector3(nn.getX(i) * 0.4, 1, nn.getZ(i) * 0.4).normalize(); nn.setXYZ(i, v.x, v.y, v.z) } q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return q
  }
  const up = new THREE.Vector3(0, 1, 0), onTo = (g0: Geo, p: P3, n: THREE.Vector3): Geo => g0.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n)).translate(...p)
  for (const [ci, c] of clumps.entries()) {
    k.add(rag(c.r, -0.06 + 0.16 * c.o.y), { color: '#ffffff', grain: 0.8, anim: 'sway', vary: 0.14 }, { x: c.p[0], y: c.p[1], z: c.p[2] })
    const n = c.o.z < -0.45 ? 3 : 10
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(k.rnd(-1, 1), k.rnd(-0.25, 1), k.rnd(-1, 1)).normalize().addScaledVector(c.o, 0.95).normalize(), f = c.r * k.rnd(0.98, 1.12), p: P3 = [c.p[0] + v.x * f, c.p[1] + v.y * f * 0.72, c.p[2] + v.z * f], s = k.rnd(0.03, 0.044)
      if (i % 5 === 4) { k.add(onTo(tuft(0.05, 3, '#4f6b3c', '#a9b79a'), p, v), { color: '#ffffff', grain: 0.2, anim: 'sway' }); continue }
      const red = k.pick(crimson); k.add(onTo(ball(s * 0.6, 5, 2), p, v), { color: red, grain: 0.35, anim: 'sway', vary: 0.14 }); if ((i + ci) % 2) k.add(onTo(tuft(s * 1.3, 5, red, '#ffcf6a'), p, v), { color: '#ffffff', grain: 0.05, anim: 'sway', vary: 0.1 })
    }
  }
  // fallen threads on the grass and floating on the water
  const fall: P3[] = [], bit = (x: number, y: number, z: number) => { const a = k.rnd(6.283), l = k.rnd(0.01, 0.022), w = 0.0035; fall.push([x + Math.sin(a) * w, y, z - Math.cos(a) * w], [x - Math.sin(a) * w, y, z + Math.cos(a) * w], [x + Math.cos(a) * l, y + 0.003, z + Math.sin(a) * l]) }
  for (let i = 0; i < 90; i++) { const a = k.rnd(6.283), d = Math.sqrt(k.rnd()), x = 0.2 + Math.sin(a) * d * 0.55, z = 0.1 + Math.cos(a) * d * 0.4; if (Math.hypot(x, z) < edge(Math.atan2(x, z)) - 0.05) bit(x, Math.max(0.004, top(x, z)) + 0.006, z) }
  for (let i = 0; i < 34; i++) { const x = k.rnd(-0.35, 0.6), z = k.rnd(0.58, 0.82); bit(x, 0.017, z) }
  k.add(k.soup(fall), { color: '#e0303c', grain: 0, vary: 0 })

  // people: a child on the swing, a pair on a picnic rug, someone on the verandah
  const sw: P3 = [-0.3, 0.17, 0.2]; for (const s of [-1, 1]) k.add(rod([sw[0] + s * 0.045, 0.17, sw[2] + 0.02], [sw[0] + 0.03 + s * 0.03, 0.68, 0.06], 0.0035, 4), '#cbb68e'); k.add(k.box(0.12, 0.012, 0.04, 0), { color: '#9a6a3f', grain: 0.5 }, { x: sw[0], y: sw[1], z: sw[2] + 0.02 })
  person(k, { x: sw[0], z: sw[2] + 0.012, y: 0.092, ry: 0.35, s: 1.25, still: true, gown: true, top: '#2fb7a6', long: true, hair: '#5a3520', skin: '#e0ab84', hands: [[-0.036, 0.152, 0.012], [0.036, 0.152, 0.012]], more: [-1, 1].flatMap((s): Part[] => [[rod([s * 0.014, 0.076, 0], [s * 0.016, 0.076, 0.036], 0.0135, 6), '#e8e0cf'], [rod([s * 0.016, 0.074, 0.036], [s * 0.016, 0.034, 0.05], 0.0105, 6), '#e0ab84']]) })
  k.in({ x: 0.02, z: 0.3, y: top(0.02, 0.3), ry: -0.25 }, () => { k.add(k.box(0.3, 0.008, 0.2, 0), { color: '#e9dcc0', grain: 0.3 }); for (const x of [-0.09, 0, 0.09]) k.add(k.box(0.03, 0.0095, 0.202, 0), { color: '#2d7f8a', grain: 0.3 }, { x }); k.add(k.box(0.07, 0.045, 0.045, 0), { color: '#b5803f', grain: 0.8 }, { x: 0.02, z: 0.05, y: 0.008, ry: 0.3 }); k.add(k.sphere(0.014, 6, 4), '#d8c04a', { x: -0.05, z: 0.06, y: 0.008 })
    person(k, { x: -0.085, z: -0.03, y: 0.01, ry: 0.35, s: 1.5, sit: true, top: '#f0b84a', low: '#345a7a', skin: '#8d5a3a', hands: [[-0.045, 0.08, 0.02], [0.03, 0.085, 0.045]] }); person(k, { x: 0.09, z: -0.035, y: 0.01, ry: -0.3, s: 1.42, sit: true, long: true, top: '#e9e4d6', low: '#7c3f5a', skin: '#c98f66', hair: '#2b1a12', hands: [[-0.035, 0.085, 0.045], [0.046, 0.08, 0.02]] }) })
  person(k, { x: -0.46, z: -0.29, y: 0.112, ry: 0.4, s: 1.4, top: '#5f86b8', low: '#d8ccb0', skin: '#e0ab84', hair: '#c9c4ba', hands: [[-0.04, 0.075, 0.012], [0.028, 0.1, 0.05]] })
  k.lamp(0.02, 0.33, 0.36, { color: '#ffb457', power: 0.32, reach: 0.4 }); k.add(k.box(0.026, 0.04, 0.026, 0), { color: '#ffc879', emit: 0.95, anim: 'flicker' }, { x: 0.0, z: 0.42, y: 0.075 }); k.lamp(0.0, 0.14, 0.46, { power: 0.35, reach: 0.4 })

  // light: warm from the villa side and from below, moonlight left to do the rest
  for (const [x, y, z, p, r] of [[-0.72, 0.62, 0.42, 1.3, 0.55], [-0.2, 0.42, 0.62, 0.8, 0.5], [0.34, 0.4, 0.5, 0.7, 0.48], [0.1, 0.3, 0.1, 0.7, 0.42], [-0.3, 1.32, 0.35, 0.9, 0.5], [0.45, 1.3, 0.6, 0.55, 0.5]] as const) k.lamp(x, y, z, { color: '#ffbe72', power: p, reach: r })
  // flax, agapanthus and grass along the bank and by the steps
  k.foliage(30, i => { const a = i % 2 ? k.rnd(-1.6, 1.6) : k.rnd(1.6, 4.7), d = edge(a) - k.rnd(0.04, 0.14), x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 0.2 && Math.abs(x - 0.03) < 0.24) return null; return [x, z, Math.max(0, top(x, z)) - 0.01, k.rnd(0.07, 0.16)] }, { kinds: ['fern', 'tuft', 'tuft', 'bush', 'flower'], leaf: ['#4d6f3a', '#5f7f45', '#3a5a38'], blossom: ['#8f9be0', '#c9cdf0', '#6f7ed0'] })
}
