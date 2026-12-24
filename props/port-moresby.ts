import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Port Moresby: neighbours singing carols by candlelight on the beach. Behind them the dark sea, and a village of tin-roofed houses on stilts.
export const meta = { r: 0.9, h: 1.27, hot: [{ id: 'choir', label: 'The choir', p: [0, 0, -0.16] as P3, r: 0.24 }, { id: 'candles', label: 'Candles in paper collars', p: [0.02, 0, 0.42] as P3, r: 0.2 }, { id: 'stilts', label: 'Houses on stilts over the sea', p: [0.36, 0, -0.68] as P3, r: 0.2 }] }
const SKIN = ['#7b4c30', '#6e4129', '#8a5636', '#5f3924', '#7a4a2e']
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
export function build(k: Kit) {
  // pale sand running down to the sea
  const H = (x: number, z: number) => 0.022 * Math.min(1, Math.max(-1.2, (z + 0.36) * 5)) + 0.006 * k.noise(x * 7, z * 7) + 0.004
  k.add(pad(0.9, 32, 11, H, (x, z) => hex('#c9b78f', '#ddcda6', 0.5 + 0.6 * k.noise(x * 6, z * 6)).lerp(new THREE.Color('#7d6d54'), Math.max(0, Math.min(1, (-0.36 - z) * 9)))), { color: '#ffffff', grain: 0.6, vary: 0 })
  const sea: P3[] = [], S = (a: number, r: number): P3 => [Math.sin(a) * r * 0.9, 0.004, -0.42 - (1 - Math.abs(Math.sin(a))) * 0.02 + Math.cos(a) * r * 0.5]
  for (let i = 0; i < 18; i++) { const a = 1.5 + (i / 18) * 3.28, b = 1.5 + ((i + 1) / 18) * 3.28; for (const [r, s] of [[0, 0.5], [0.5, 1]]) sea.push(S(a, r), S(b, s), S(a, s), S(a, r), S(b, r), S(b, s)) }
  const wg = k.soup(sea); { const n = wg.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0) } k.water(wg, { color: '#0d3a4e', foam: 0.16 })

  // the village over the water: tin roofs, plank walls, thin wooden stilts, walkways between
  const wood = { color: '#7a604a', grain: 0.8 }, homes: [number, number, number, string, string, number][] = [[-0.3, -0.74, 0.12, '#7FA8A3', '#8d5a45', 0.95], [0.04, -0.8, -0.05, '#D98E5F', '#9aa3a8', 0.9], [0.38, -0.72, -0.14, '#E8E0CB', '#a4553f', 1.05]]
  for (const [x, z, ry, wall, tin, s] of homes) k.in({ x, z, ry, s }, () => {
    for (const a of [-0.11, 0, 0.11]) for (const b of [-0.07, 0.09]) k.add(rod([a, -0.02, b], [a + k.rnd(-0.008, 0.008), 0.17, b], 0.0055, 4), wood)
    k.add(k.box(0.3, 0.012, 0.24, 0), wood, { y: 0.16, z: 0.01 }); k.add(k.box(0.24, 0.13, 0.15, 0), { color: wall, grain: 0.5 }, { y: 0.172, z: -0.02 }); k.add(k.gable(0.24, 0.05, 0.15), { color: wall, grain: 0.5 }, { y: 0.302, z: -0.02 })
    const r: P3[] = [], C = 10, q = (i: number, j: number, e: number): P3 => [(i / C - 0.5) * 0.3, 0.362 - j * 0.075 + (i % 2 ? 0.005 : 0), -0.02 + e * j * 0.12]; for (let i = 0; i < C; i++) for (const e of [-1, 1]) e > 0 ? r.push(q(i, 0, e), q(i, 1, e), q(i + 1, 1, e), q(i, 0, e), q(i + 1, 1, e), q(i + 1, 0, e)) : r.push(q(i, 0, e), q(i + 1, 1, e), q(i, 1, e), q(i, 0, e), q(i + 1, 0, e), q(i + 1, 1, e)); k.add(k.soup(r), { color: tin, metal: 0.4, grain: 0.5, vary: 0 })
    k.add(new THREE.PlaneGeometry(0.05, 0.1), { color: '#ffb35a', emit: 0.55, anim: 'window' }, { x: 0.06, y: 0.225, z: 0.0565 }); k.add(new THREE.PlaneGeometry(0.06, 0.05), { color: '#ffc278', emit: 0.6, anim: 'window' }, { x: -0.05, y: 0.245, z: 0.0565 }); k.lamp(0.02, 0.24, 0.14, { power: 0.55, reach: 0.28 }); for (const a of [-0.13, -0.05, 0.13]) k.add(rod([a, 0.17, 0.125], [a, 0.23, 0.125], 0.003, 3), wood); k.add(rod([-0.14, 0.222, 0.125], [-0.03, 0.222, 0.125], 0.003, 3), wood)
  })
  for (const [a, b] of [[[-0.17, 0.155, -0.72], [-0.09, 0.15, -0.76]], [[0.17, 0.15, -0.76], [0.23, 0.165, -0.71]], [[0.45, 0.165, -0.6], [0.5, 0.03, -0.36]]] as [P3, P3][]) { const n = 7, dx = b[2] - a[2], dz = -(b[0] - a[0]), l = Math.hypot(dx, dz); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.add(k.box(0.05, 0.007, Math.hypot(b[0] - a[0], b[2] - a[2]) / n * 0.85, 0), { ...wood, vary: 0.15 }, { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, ry: Math.atan2(b[0] - a[0], b[2] - a[2]) }) } for (const s of [-1, 1]) k.add(rod([(a[0] + b[0]) / 2 + s * dx / l * 0.02, -0.02, (a[2] + b[2]) / 2 + s * dz / l * 0.02], [(a[0] + b[0]) / 2 + s * dx / l * 0.02, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + s * dz / l * 0.02], 0.005, 4), wood) }

  // palms; the taller one is wound with coloured fairy lights
  const px = -0.68, pz = -0.3, lx = 0.16, lz = 0.05, ph = 1.12; coco(k, px, pz, ph, [lx, lz], 1.02, 13); coco(k, 0.74, -0.28, 0.86, [0.03, 0.05], 0.86, 11)
  for (let i = 0; i < 34; i++) { const t = 0.05 + (i / 34) * 0.86, a = i * 0.86, u = t < 0.4 ? t * 0.62 : 0.25 + (t - 0.4) * 1.25, x = px + lx * Math.min(1, u) + Math.sin(a) * 0.035, z = pz + lz * Math.min(1, u) + Math.cos(a) * 0.035, c = ['#FFB13D', '#FF4F5E', '#23C4A8', '#ffe0a0'][i % 4]; k.add(ball(0.0125, 5, 3), { color: c, emit: 0.8, anim: 'twinkle' }, { x, y: t * ph, z }); if (i % 11 === 5) k.lamp(x + 0.06, t * ph, z + 0.07, { color: c, power: 0.35, reach: 0.35 }) }

  // the singers
  const HAIR = '#1b1310', full = (r = 0.0245): Part => [ball(r, 8, 5), HAIR, { y: 0.1555, z: -0.0065, sy: 0.92 }]
  const blouse = (c: string, trim: string): Part[] => [[turned([[0.043, 0.048], [0.034, 0.085], [0.026, 0.118]], 9), c], [turned([[0.0442, 0.048], [0.0425, 0.056]], 9), trim], [turned([[0.036, 0.014], [0.034, 0.05]], 8), k.pick(['#2f3f5a', '#5a2f45', '#2f5a4c', '#7a5a2f'])], ...[-1, 1].map((s): Part => [ball(0.0115, 5, 3), '#5d3824', { x: s * 0.015, y: 0.006, z: 0.005, sz: 1.5, sy: 0.6 }])]
  const bilum = (c1: string, c2: string): Part[] => [[turned([[0.004, 0], [0.018, 0.008], [0.02, 0.022], [0.016, 0.034]], 8), c1, { x: 0.044, y: 0.05, z: 0.004, sz: 0.7 }], [cyl(0.0203, 0.0203, 0.006, 8), c2, { x: 0.044, y: 0.066, z: 0.004, sz: 0.7 }], [rod([0.044, 0.084, 0.004], [-0.014, 0.123, 0.004], 0.0028, 3), c1]]
  const candle = (x: number, y: number, z: number, ry: number, s: number, at: P3) => k.in({ x, y, z, ry, s }, () => k.in({ x: at[0], y: at[1], z: at[2] }, () => {
    k.add(cyl(0.0032, 0.0032, 0.034, 5), { color: '#f0e6cf', grain: 0, vary: 0 }, { y: -0.008 }); k.add(turned([[0.006, 0], [0.0165, 0.011]], 7), { color: '#ffcf86', emit: 0.34, anim: 'flicker', vary: 0.05 }, { y: 0.004 }); k.add(turned([[0.0008, 0], [0.0042, 0.005], [0.0004, 0.017]], 5), { color: '#ffd780', emit: 1, anim: 'flicker', vary: 0 }, { y: 0.027 })
  }))
  const sing = (x: number, z: number, ry: number, s: number, o: Partial<Who> & { woman?: boolean; bag?: boolean; dark?: boolean }) => {
    const y = H(x, z), c = o.top ?? k.pick(['#c8453a', '#e0a03a', '#2f8f7c', '#3f78b0', '#d9668a', '#e6ddc6', '#8a5aa0']), w = !!o.woman && !o.sit, more: Part[] = [full(w ? 0.0262 : 0.0238), ...(w ? blouse(c, k.pick(['#f2e4c0', '#ffcf5a', '#f0f0ea'])) : []), ...(o.bag ? bilum(k.pick(['#c8453a', '#e0a03a', '#7a4b8c']), k.pick(['#23C4A8', '#f0e6cf'])) : [])], h: P3 = [0.004, 0.1, 0.052]
    person(k, { hands: o.dark ? [[-0.042, 0.072, 0.01], [0.042, 0.072, 0.01]] : [[-0.012, 0.094, 0.05], [0.014, 0.096, 0.05]], ...o, x, z, y, ry, s, top: c, hair: HAIR, gown: w, more }); if (!o.dark) candle(x, y - (o.sit ? 0.06 * s : 0), z, ry, s, h)
  }
  // choir: two rows in matching red, yellow and green shirts, facing us
  const shirt = ['#d8343a', '#f2b52e', '#219a62']; for (let i = 0; i < 4; i++) sing(-0.225 + i * 0.15, -0.13 + 0.02 * Math.abs(i - 1.5), (1.5 - i) * 0.1, k.rnd(1.55, 1.68), { top: shirt[i % 3], low: '#23303f', long: false }); for (let i = 0; i < 5; i++) sing(-0.3 + i * 0.15, -0.265, (2 - i) * 0.1, k.rnd(1.76, 1.86), { top: shirt[(i + 1) % 3], low: '#23303f' })
  // families in loose half-circles on either side, turned to the choir
  const face = (x: number, z: number) => Math.atan2(-x * 0.9, -0.05 - z) * 0.72
  const arc: [number, number, number, object][] = [[-0.44, 0.02, 1.7, { woman: true, bag: true }], [-0.53, 0.17, 1.76, {}], [-0.47, 0.3, 1.14, {}], [-0.64, 0.05, 1.72, { woman: true }], [-0.7, 0.22, 1.66, { woman: true, bag: true }], [-0.6, 0.35, 1.7, {}], [0.45, 0.02, 1.74, {}], [0.52, 0.16, 1.66, { woman: true }], [0.46, 0.29, 1.08, {}], [0.65, 0.06, 1.62, { woman: true, bag: true }], [0.71, 0.21, 1.78, {}], [0.6, 0.34, 1.64, { woman: true, bag: true }]]
  for (const [x, z, s, o] of arc) sing(x, z, Math.sign(-x) * (0.75 + 0.5 * Math.min(1, z * 2)) + k.rnd(-0.12, 0.12), s, o); void face
  // children in front, on mats and string bags
  for (const [x, z, a, c] of [[-0.2, 0.43, 0.12, '#c9a45e'], [0.21, 0.45, -0.15, '#b98f58']] as const) { k.add(k.box(0.36, 0.005, 0.2, 0), { color: c, grain: 0.7 }, { x, z, y: H(x, z) + 0.004, ry: a }); for (const e of [-0.085, 0, 0.085]) k.add(k.box(0.36, 0.0062, 0.01, 0), { color: k.pick(['#a83a3a', '#2f7f74', '#7a4b8c']), grain: 0.4 }, { x: x + Math.sin(a) * e, z: z + Math.cos(a) * e, y: H(x, z) + 0.004, ry: a }) }
  for (const [x, z, ry, s, t] of [[-0.3, 0.42, 2.5, 1.3, '#f2b52e'], [-0.16, 0.45, 2.95, 1.18, '#3f9fd0'], [0.13, 0.45, 3.3, 1.22, '#e8607a'], [0.29, 0.43, 3.75, 1.34, '#e6ddc6']] as const) sing(x, z, ry, s, { sit: true, top: t, low: k.pick(['#35506e', '#6a3a4a']) })
  k.in({ x: 0.0, z: 0.36, y: H(0, 0.36) }, () => { k.add(turned([[0.01, 0], [0.045, 0.01], [0.05, 0.035], [0.034, 0.06]], 10), { color: '#b03a48', grain: 0.8 }, { sz: 0.7 }); for (const [y, c] of [[0.016, '#e0a03a'], [0.034, '#23a08c']] as const) k.add(cyl(0.0505, 0.0505, 0.007, 10), { color: c, grain: 0.8 }, { y, sz: 0.7 }); k.add(k.tube([[-0.03, 0.055, 0], [-0.01, 0.1, 0.01], [0.03, 0.055, 0]], 0.004, 4, true, 6), '#b03a48') })
  // a few candles stood in the sand
  for (let i = 0; i < 8; i++) { const a = -0.92 + i * 0.263, x = Math.sin(a) * 0.62, z = 0.08 + Math.cos(a) * 0.52; candle(x, H(x, z) + 0.012, z, 0, 1.5, [0, 0.004, 0]) }

  // candlelight on faces and sand, from chest height
  for (const [x, z, p] of [[-0.15, 0.03, 0.95], [0.15, 0.03, 0.95], [-0.34, 0.12, 0.9], [0.34, 0.12, 0.9], [-0.56, 0.3, 0.7], [0.56, 0.3, 0.7], [-0.22, 0.33, 0.45], [0.22, 0.33, 0.45], [0, 0.2, 0.5]]) k.lamp(x, 0.17, z, { color: '#ffb050', power: p, reach: 0.3 }); for (const s of [-1, 1]) { k.lamp(s * 0.1, 0.3, -0.13, { color: '#ffb458', power: 0.7, reach: 0.26 }); k.lamp(s * 0.38, 0.1, 0.6, { color: '#ffb050', power: 0.35, reach: 0.3 }) }
  for (let i = 0; i < 7; i++) k.add(ball(k.rnd(0.008, 0.014), 5, 3), { color: k.pick(['#efe2cc', '#d8b0a0']), grain: 0.2 }, { x: k.rnd(-0.6, 0.6), z: k.rnd(0.5, 0.66), y: 0.03, sy: 0.6 })
  k.foliage(16, i => { const s = i % 2 ? 1 : -1; return [s * k.rnd(0.72, 0.86), k.rnd(-0.34, 0.12), 0.0, k.rnd(0.09, 0.2)] }, { kinds: ['fern', 'bush', 'tuft', 'flower'], leaf: ['#3f8a45', '#4f8f42', '#2f6f3c'], blossom: ['#ff6a7a', '#ffd24a'] })
  k.mist(-0.4, 0.05, -0.85, 0.3, 0.12); k.mist(0.45, 0.05, -0.85, 0.3, 0.12)
}
