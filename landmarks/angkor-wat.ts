import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth } from '../tools/kit.ts'

// Angkor Wat, which faces west. Seen from the west-north-west across the north pond, the angle at which all five lotus-bud towers stand clear.
// Three galleries, each higher and smaller; the steep upper level (Bakan) carries four corner towers and the central one.
export const meta = { viewFrom: 288, height: 4.4, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.42, coarse: 1.6 }

/** Smooth grid surface from a function of u and v, both 0 to 1. */
function sheet(nu: number, nv: number, f: (u: number, v: number) => P3, col?: (p: P3, u: number, v: number) => string, uv?: (u: number, v: number, p: P3) => [number, number]) {
  const p: number[] = [], c: number[] = [], t: number[] = [], ix: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = f(u, v); p.push(...q)
    if (col) { const w = new THREE.Color(col(q, u, v)); c.push(w.r, w.g, w.b) }
    t.push(...(uv ? uv(u, v, q) : [u, v]))
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; ix.push(a, b, d + 1, a, d + 1, d) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2))
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.setIndex(ix); g.computeVertexNormals(); return g
}
/** A lumpy round thing with few points: leaf crowns and boulders. */
function lump(k: Kit, r: number, squash = 0.8, rough = 0.28, seg = 8, rows = 5) {
  const o = k.rnd(90)
  return sheet(seg, rows, (u, v) => { const a = (u % 1) * 6.28319, b = v * Math.PI, f = r * (1 + rough * k.noise(Math.sin(b) * Math.cos(a) * 1.7 + o, Math.cos(b) * 1.7, Math.sin(b) * Math.sin(a) * 1.7 + o)); return [Math.sin(b) * Math.cos(a) * f, -Math.cos(b) * f * squash, -Math.sin(b) * Math.sin(a) * f] })
}

export function build(k: Kit) {
  // inside this space +z is west (the front), -x is north
  k.in({ ry: -Math.PI / 2 }, () => temple(k))
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.18) }
}

const STONE = ['#9a8767', '#a69072', '#8f7e63', '#ad966f'], ROOF = '#8b8472'
function temple(k: Kit) {
  const stone = (g = 0.95, moss = 0.22) => ({ color: k.pick(STONE), grain: g, moss, vary: 0.08 }), roofM = { color: ROOF, grain: 1, moss: 0.28 }
  const plan: P2[] = []
  for (let i = 0; i < 4; i++) for (const [x, y] of [[1, -0.5], [1, 0.5], [0.83, 0.83]] as P2[]) { const c = [1, 0, -1, 0][i], s = [0, 1, 0, -1][i]; plan.push([x * c - y * s, x * s + y * c]) }
  const quad = (l: P3[], a: P3, b: P3, c: P3, d: P3) => { l.push(a, b, c, a, c, d) }
  /** a notched round-square block, radius r0 below and r1 above */
  const block = (l: P3[], r0: number, r1: number, y0: number, y1: number, cap = true) => plan.forEach(([x, z], i) => { const [u, w] = plan[(i + 1) % plan.length], c: P3 = [u * r1, y1, -w * r1], d: P3 = [x * r1, y1, -z * r1]; quad(l, [x * r0, y0, -z * r0], [u * r0, y0, -w * r0], c, d); if (cap) l.push(d, c, [0, y1, 0]) })
  /** corbelled vault along x, base at y 0 */
  const vault = (len: number, w: number, h: number) => sheet(1, 6, (u, v) => { const [z, y] = ([[1, 0], [0.94, 0.36], [0.62, 0.76], [0, 1], [-0.62, 0.76], [-0.94, 0.36], [-1, 0]] as P2[])[Math.round(v * 6)]; return [(u - 0.5) * len, y * h, z * w / 2] })
  /** a doorway porch reaching out along +z, with a vaulted roof and a flame-shaped gable */
  const porch = (w: number, h: number, d: number, lit = 0, pillars = false) => {
    const l: P3[] = [], x = w / 2, g: P2[] = [[-0.56, -0.02], [0.56, -0.02], [0.58, 0.16], [0.4, 0.42], [0.19, 0.64], [0, 0.9], [-0.19, 0.64], [-0.4, 0.42], [-0.58, 0.16]], F = d + 0.02
    quad(l, [x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]); quad(l, [-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); quad(l, [-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d])
    g.forEach(([a, b], i) => { const [c, e] = g[(i + 1) % 9]; l.push([0, h + 0.25 * w, F], [a * w, h + b * w, F], [c * w, h + e * w, F]) })
    k.add(k.soup(l), stone()); k.add(k.at(vault(d, w * 1.1, w * 0.62), { ry: Math.PI / 2 }), roofM, { y: h, z: d / 2 })
    if (pillars) for (const s of [-1, 1]) k.add(k.box(w * 0.12, h, w * 0.12, 0), stone(), { x: s * w * 0.42, z: d + w * 0.1 })
    const D = (m: number, z: number, y: number): P3[] => { const q: P3[] = []; quad(q, [-w * m, 0, z], [w * m, 0, z], [w * m, h * y, z], [-w * m, h * y, z]); return q }
    k.add(k.soup(D(0.27, d + 0.004, 0.84)), '#30271e'); if (lit) k.add(k.soup(D(0.17, d + 0.008, 0.7)), { color: '#F08A35', emit: lit, anim: 'flicker' })
  }
  /** a lotus-bud tower */
  const tower = (R: number, H: number, n: number, lit = 0.3) => {
    const body: P3[] = [], leaves: P3[] = []
    block(body, R * 0.96, R * 0.96, 0, H * 0.16, false)
    const prof = (t: number) => 1.08 * Math.pow(1 - Math.pow(t, 2.3) * 0.8, 1.15); let y = H * 0.16
    for (let i = 0; i < n; i++) {
      const t = i / n, r = R * prof(t), h = (H * 0.73 / n) * (1.18 - 0.36 * t); block(body, r * 0.9, r, y, y + h)
      for (let j = 0; j < 12; j++) { const a = ((j + 0.5) / 12) * 6.28319, w = r * 0.2, C = Math.cos(a), N = Math.sin(a), q = r * 1.03; leaves.push([N * q - C * w, y + h * 0.88, C * q + N * w], [N * q + C * w, y + h * 0.88, C * q - N * w], [N * q * 0.97, y + h * 1.62, C * q * 0.97]) }
      y += h
    }
    k.add(k.soup(body), stone(1)); k.add(k.soup(leaves), { color: '#b39c78', grain: 0.8, moss: 0.1 })
    const f: P2[] = [[0.24, 0], [0.3, 0.03], [0.15, 0.05], [0.2, 0.075], [0.05, 0.11], [0.0, 0.17]]
    k.add(sheet(7, 5, (u, v) => { const [r, e] = f[Math.round(v * 5)], a = u * 6.28319; return [Math.sin(a) * r * R, y + e * H, Math.cos(a) * r * R] }), stone())
    for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => k.in({ z: R * 0.86 }, () => porch(R * 0.84, H * 0.16, R * 0.38, i % 3 === 0 ? lit : 0)))
  }
  const pillar = (h: number, r = 0.024) => sheet(2, 1, (u, v) => [(u - 0.5) * 2 * r, v * h, u === 0.5 ? r : -r * 0.3])
  /** a pillared gallery along x, open side towards +z */
  const gallery = (len: number, h: number, w: number, n: number, aisle = true) => {
    k.add(sheet(1, 1, (u, v) => [(u - 0.5) * len, v * h, -w * 0.12]), { color: '#7a6a50', grain: 0.9 }); k.add(sheet(1, 1, (u, v) => [(0.5 - u) * len, v * h, -w * 0.4]), stone()); k.add(vault(len, w, w * 0.62), roofM, { y: h })
    for (let i = 0; i < n; i++) k.add(pillar(h * (aisle ? 0.74 : 1)), stone(0.7, 0.1), { x: (i + 0.5) / n * len - len / 2, z: aisle ? w * 0.95 : w * 0.42 })
    if (aisle) k.add(sheet(1, 2, (u, v) => [(u - 0.5) * len, h * (0.72 + [0, 0.17, 0.26][Math.round(v * 2)]), w * (1.1 - [0, 0.28, 0.66][Math.round(v * 2)])]), roofM)
  }
  /** stepped, moulded base swept round a rectangle */
  const base = (w: number, d: number, y0: number, y1: number, n: number, lean: number) => {
    const pr: P2[] = []; for (let i = 0; i < n; i++) { const g = lean * (1 - i / n) / 2, a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n; pr.push([g + 0.03, a], [g, a + (b - a) * 0.3], [g + 0.03, b]) } pr.push([-0.35, y1])
    const l: P3[] = []
    for (let i = 0; i < pr.length - 1; i++) { const [a, y] = pr[i], [b, v] = pr[i + 1], X = w / 2, Z = d / 2; quad(l, [-X - a, y, Z + a], [X + a, y, Z + a], [X + b, v, Z + b], [-X - b, v, Z + b]); quad(l, [X + a, y, -Z - a], [-X - a, y, -Z - a], [-X - b, v, -Z - b], [X + b, v, -Z - b]); quad(l, [X + a, y, Z + a], [X + a, y, -Z - a], [X + b, v, -Z - b], [X + b, v, Z + b]); quad(l, [-X - a, y, -Z - a], [-X - a, y, Z + a], [-X - b, v, Z + b], [-X - b, v, -Z - b]) }
    k.add(k.soup(l), stone(1, 0.3))
  }
  const stairs = (w: number, y0: number, y1: number, run: number, n: number) => {
    const l: P3[] = [], x = w / 2, h = (y1 - y0) / n, r = run / n
    for (let i = 0; i < n; i++) { const y = y0 + i * h, z = run - i * r; quad(l, [-x, y, z], [x, y, z], [x, y + h, z], [-x, y + h, z]); quad(l, [-x, y + h, z], [x, y + h, z], [x, y + h, z - r], [-x, y + h, z - r]) }
    for (const s of [-1, 1]) { const a = s * x, b = s * (x + w * 0.18), t = 0.05; quad(l, [a, y0 + t, run], [b, y0 + t, run], [b, y1 + t, 0], [a, y1 + t, 0]); l.push([b, y0, run], [b, y0, 0], [b, y1 + t, 0], [a, y0, run], [b, y0, run], [b, y0 + t, run]) }
    k.add(k.soup(l), stone(0.8, 0.1))
  }
  const glow = (x: number, y: number, z: number, power = 1.5, reach = 0.75, color = '#FFAE58') => k.lamp(x, y, z, { power, reach, color })

  k.in({ z: -0.75 }, () => {
    // first level: the long outer gallery with its carved wall, corner pavilions and triple west entrance
    const W = 5.3, D = 4.5, h1 = 0.4
    base(W + 0.3, D + 0.3, 0, 0.24, 3, 0.18)
    k.in({ y: 0.24 }, () => {
      for (const [ry, len, off] of [[0, W, D / 2], [Math.PI, W, D / 2], [Math.PI / 2, D, W / 2], [-Math.PI / 2, D, W / 2]] as P3[]) k.in({ ry }, () => k.in({ z: off - 0.28 }, () => {
        const back = ry === Math.PI || ry === Math.PI / 2; gallery(len - 0.55, h1, 0.26, back ? 7 : Math.round(len * 4.2), true)
        for (const s of ry === 0 ? [-0.72, 0, 0.72] : [0]) k.in({ x: s }, () => { k.in({ z: 0.02 }, () => porch(s ? 0.3 : 0.42, s ? 0.46 : 0.58, 0.34, back ? 0 : 0.34, !back)); k.add(vault(0.5, 0.36, 0.3), roofM, { y: s ? 0.46 : 0.6 }); if (!back) { k.in({ z: 0.4, y: -0.24 }, () => stairs(0.2, 0, 0.24, 0.3, 4)) } })
      }))
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * (W / 2 - 0.26), z: z * (D / 2 - 0.26) }, () => { for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => porch(0.36, 0.44, 0.3, 0)); const l: P3[] = []; block(l, 0.2, 0.22, 0.44, 0.62); block(l, 0.17, 0.12, 0.62, 0.78); k.add(k.soup(l), stone()) })
    })
    // second level
    k.in({ z: -0.12 }, () => {
      base(3.55, 3.05, 0.2, 0.86, 3, 0.3)
      k.in({ y: 0.86 }, () => {
        for (const [ry, len, off] of [[0, 3.4, 1.45], [Math.PI, 3.4, 1.45], [Math.PI / 2, 2.9, 1.7], [-Math.PI / 2, 2.9, 1.7]] as P3[]) k.in({ ry }, () => k.in({ z: off - 0.16 }, () => {
          const back = ry === Math.PI || ry === Math.PI / 2; gallery(len - 0.3, 0.3, 0.22, back ? 5 : Math.round(len * 4), false)
          k.in({ z: 0.02 }, () => porch(0.32, 0.38, 0.2, back ? 0 : 0.32)); if (!back) k.in({ y: -0.66, z: 0.2 }, () => stairs(0.24, 0, 0.66, 0.42, 7))
        }))
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 1.58, z: z * 1.33 }, () => { const l: P3[] = []; block(l, 0.23, 0.23, 0, 0.42, false); let y = 0.42; for (const r of [0.27, 0.23, 0.17]) { block(l, r * 0.88, r, y, y + 0.13); y += 0.13 } k.add(k.soup(l), stone()) })
      })
      // third level, the Bakan: a very steep base, stairs up each side, and the five towers
      base(2.12, 2.12, 0.86, 1.72, 4, 0.42)
      for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => { for (const x of i % 3 === 0 ? [-0.8, 0, 0.8] : [0]) k.in({ x, z: 1.05 }, () => stairs(0.2, 0.86, 1.72, 0.44, i % 3 === 0 ? 8 : 5)) })
      k.in({ y: 1.72 }, () => {
        for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => k.in({ z: 0.93 }, () => { gallery(1.7, 0.27, 0.2, i % 3 === 0 ? 8 : 4, false); porch(0.26, 0.33, 0.17, i % 3 === 0 ? 0.32 : 0) }))
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 0.93, z: z * 0.93 }, () => tower(0.28, 1.62, 7))
        k.in({ y: 0.12 }, () => { const l: P3[] = []; block(l, 0.56, 0.5, -0.12, 0.02); k.add(k.soup(l), stone()); tower(0.42, 2.7, 9, 0.4) })
        for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => k.add(vault(0.5, 0.22, 0.14), roofM, { y: 0.26, z: 0.62, ry: Math.PI / 2 }))
        // light on the towers, from their feet
        for (const x of [-1, 1]) for (const z of [-1, 1]) { glow(x * 0.93 - 0.2, 0.42, z * 0.93 + 0.52, 1.5, 0.62); glow(x * 0.93 - 0.5, 0.42, z * 0.93 + 0.1, 1.1, 0.55, '#FF9A48') }
        glow(-0.35, 0.55, 0.62, 2.0, 0.85); glow(0.4, 0.55, 0.62, 1.8, 0.8); glow(-0.68, 0.55, -0.25, 1.4, 0.75, '#FF9A48')
      })
      for (const x of [-0.75, -0.25, 0.3, 0.8]) glow(x, 0.98, 1.38, 1.0, 0.5); for (const z of [-0.6, 0, 0.6]) glow(-1.38, 0.98, z, 0.9, 0.5, '#FF9A48')
      for (const x of [-1.35, -0.8, -0.28, 0.28, 0.8, 1.35]) glow(x, 0.34, 1.86, 0.9, 0.5); for (const z of [-1, -0.35, 0.35, 1]) glow(-2.08, 0.34, z, 0.8, 0.5, '#FF9A48')
    })
    for (const x of [-2.3, -1.65, -1.05, -0.36, 0.36, 1.05, 1.65, 2.3]) glow(x, 0.16, 2.62, 1.05, 0.5); for (const z of [-1.7, -1.0, -0.3, 0.4, 1.1, 1.8]) glow(-3.02, 0.16, z, 0.95, 0.5, '#FF9A48')
  })

  // what the ponds mirror: the water shader reflects the four strongest lamps, so four dim ones sit under the floor, right below the towers
  for (const [x, z, c] of [[-0.93, 0.1, '#6b431c'], [0, -0.87, '#7a4c20'], [0.93, 0.1, '#6b431c'], [0, 1.6, '#54340f']] as [number, number, string][]) k.lamp(x, -1.6, z, { power: 3, reach: 1.4, color: c })
  // ground: lawns, the raised causeway with its naga rail, two libraries, two ponds
  const inPond = (x: number, z: number) => Math.abs(Math.abs(x) - 1.62) < 0.98 && Math.abs(z - 2.95) < 0.52
  k.island({ rings: 20, height: (x, z) => 0.02 * k.noise(x * 2, z * 2), grain: 0.9, moss: 0.5, hole: (x, z) => inPond(x, z), color: (x, z) => mix(mix('#3c5a2c', '#62703a', 0.5 + 0.5 * k.noise(x * 2, z * 2)), '#8c7350', smooth(0.62, 0.3, Math.abs(x)) * smooth(1.4, 1.8, z) + 0.6 * smooth(0.35, 0, Math.abs(Math.hypot(x, z + 0.75) - 3.2))) })
  for (const s of [-1, 1]) k.in({ x: s * 1.62, z: 2.95 }, () => {
    k.water(sheet(6, 4, (u, v) => [(u - 0.5) * 2.2, -0.02, (0.5 - v) * 1.3]), { color: '#0e3d4e', foam: 0 })
    for (const z of [-1, 1]) k.add(k.box(2.24, 0.07, 0.09, 0), stone(1, 0.5), { z: z * 0.56, y: -0.03 }); for (const x of [-1, 1]) k.add(k.box(0.09, 0.07, 1.2, 0), stone(1, 0.5), { x: x * 1.08, y: -0.03 })
    for (let i = 0; i < 16; i++) { const a = k.rnd(6.28), x = k.rnd(-0.95, 0.95), z = k.rnd(-0.45, 0.45); k.add(k.at(new THREE.CircleGeometry(k.rnd(0.04, 0.075), 7, 0.3, 5.7), { rx: -Math.PI / 2 }), { color: k.pick(['#3f7a45', '#4f8a4a', '#356b42']), grain: 0.3, anim: 'bobbing' }, { x, z, y: -0.008, ry: a }); if (i % 3 === 0) { k.add(k.cone(0.026, 0.06, 5), { color: '#d9749a', grain: 0.1, anim: 'bobbing' }, { x: x + 0.03, z, y: 0.0 }) } }
  })
  k.in({ z: 1.72 }, () => {
    k.add(k.box(0.5, 0.09, 2.5, 0), stone(1, 0.15), { z: 1.2 })
    for (const s of [-1, 1]) { k.add(k.bar([s * 0.27, 0.17, 0.05], [s * 0.27, 0.17, 2.4], 0.022, 5), stone()); for (let i = 0; i < 7; i++) k.add(k.box(0.03, 0.09, 0.03, 0), stone(), { x: s * 0.27, z: 0.1 + i * 0.37, y: 0.08 }); k.add(k.extrude([[-0.03, 0], [0.03, 0], [0.085, 0.1], [0.075, 0.17], [0.03, 0.2], [0, 0.23], [-0.03, 0.2], [-0.075, 0.17], [-0.085, 0.1]], 0.025), stone(), { x: s * 0.27, y: 0.12, z: 2.42 }); glow(s * 0.27, 0.12, 2.68, 0.5, 0.3) }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.lantern(s * 0.42, 0.3 + i * 0.62, { h: 0.16, power: 0.55 })
  })
  for (const s of [-1, 1]) k.in({ x: s * 1.55, z: 2.12, ry: 0 }, () => { k.add(k.box(0.62, 0.1, 0.36, 0), stone()); k.in({ y: 0.1 }, () => { k.add(k.box(0.5, 0.18, 0.18, 0), stone()); k.add(vault(0.52, 0.24, 0.16), roofM, { y: 0.18 }); for (const r of [0, Math.PI]) k.in({ ry: r }, () => porch(0.16, 0.18, 0.13, 0.5)) }); glow(0, 0.1, 0.42, 0.7, 0.4) })

  // sugar palms, the tree of this plain, and forest behind
  const sugarPalm = (x: number, z: number, h: number) => {
    k.add(k.tube([[x, 0, z], [x + k.rnd(-0.04, 0.04), h * 0.5, z], [x + k.rnd(-0.06, 0.06), h, z]], 0.028, 5, true, 3), { color: '#5b4a3a', grain: 0.8 })
    for (let i = 0; i < 17; i++) { const a = i * 2.4, t = -0.95 + (i / 16) * 2.2, c = Math.cos(t), r = k.rnd(0.24, 0.3), D: P3 = [Math.cos(a) * c, Math.sin(t), Math.sin(a) * c], S: P3 = [-Math.sin(a), 0, Math.cos(a)]; const P = (d: number, w: number, y = 0): P3 => [x + D[0] * d + S[0] * w, h + D[1] * d + y, z + D[2] * d + S[2] * w]; const pts: P3[] = []; for (let j = 0; j < 4; j++) { const f = (n: number): P3 => { const b = (n / 4 - 0.5) * 2.5; return P(r * (0.4 + 0.6 * Math.cos(b * 0.8)), r * 0.62 * Math.sin(b), n % 2 ? 0.015 : -0.015) }; pts.push(P(0.05, 0), f(j), f(j + 1)) } k.add(k.soup(pts), { color: k.pick(['#3a6b3a', '#2f5c36', '#4a7a40']), grain: 0.3, anim: 'sway' }) }
  }
  for (const [x, z, h] of [[-3.05, 2.0, 1.5], [-3.35, 1.3, 1.15], [2.95, 2.1, 1.35], [3.3, 1.5, 1.7], [-3.55, -0.2, 1.4], [2.75, 2.75, 1.0], [-2.95, 2.55, 0.95], [3.6, -0.4, 1.45], [1.0, 3.75, 0.8], [-1.9, 3.75, 0.72]] as P3[]) sugarPalm(x, z, h)
  for (let i = 0; i < 20; i++) { const a = k.rnd(0.12, Math.PI - 0.12), r = k.rnd(3.55, 3.95), x = Math.cos(a) * r, z = -Math.sin(a) * r, s = k.rnd(0.5, 0.95); if (z > -0.3) continue; k.add(k.cyl(0.02, 0.04, 0.5 * s, 3, true), '#4a3828', { x, z }); for (let j = 0; j < 2; j++) k.add(lump(k, s * k.rnd(0.3, 0.44), 0.85, 0.5, 6, 4), { color: k.pick(['#254f30', '#2e5f38', '#1f4530']), grain: 0.9, anim: 'sway' }, { x: x + k.rnd(-0.14, 0.14), y: s * k.rnd(0.45, 0.85), z: z + k.rnd(-0.14, 0.14) }) }
  // frangipani, ferns by the ponds and undergrowth along the foot of the outer gallery
  const lawn = (x: number, z: number) => { const ax = Math.abs(x), pond = ax > 0.45 && ax < 2.8 && Math.abs(z - 2.95) < 0.68; return !pond && ax > 0.62 && Math.hypot(x, z) < 4.0 && !(ax > 1.1 && ax < 2.0 && z < 2.42) && (z > 1.85 || ax > 3.02) }
  k.foliage(420, () => { const x = k.rnd(-3.9, 3.9), z = k.rnd(-2.6, 3.95); return lawn(x, z) && k.noise(x * 1.9 + 3, z * 1.9) > -0.22 ? [x, z, -0.01, k.rnd(0.13, 0.27)] : null }, { kinds: ['bush', 'bush', 'fern', 'tuft', 'flower'], leaf: ['#3a6a34', '#4d7d3c', '#2c5832', '#6a8a42'], blossom: ['#efe3cc', '#e9b7c0', '#f0c860'] })
  k.foliage(170, () => { const s = k.pick([-1, 1]), side = k.rnd() < 0.7, u = k.rnd(-1.12, 1.12), x = s * 1.62 + (side ? u : Math.sign(u) * k.rnd(1.16, 1.26)), z = 2.95 + (side ? k.pick([-1, 1, 1]) * k.rnd(0.63, 0.72) : k.rnd(-0.55, 0.55)); return Math.abs(x) < 0.56 || Math.hypot(x, z) > 4.05 || k.noise(x * 3, z * 3 + 7) < -0.2 ? null : [x, z, -0.01, k.rnd(0.11, 0.21)] }, { kinds: ['fern', 'tuft', 'bush'], leaf: ['#4d7d3c', '#5f8f45', '#35653a'] })

  // ground mist lying in the courts
  for (let i = 0; i < 14; i++) k.mist(k.rnd(-2.6, 2.6), k.rnd(0.1, 0.3), k.rnd(1.7, 3.6), k.rnd(0.35, 0.6), 0.16, '#c8d4d8')
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-2.4, 2.4), k.rnd(0.7, 1.1), -2.9, k.rnd(0.6, 0.9), 0.22, '#9fc4dc')
}
