import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Angkor Wat, which faces west. Seen from the west-north-west across the north pond, the angle at which all five lotus-bud towers stand clear.
// Three galleries, each higher and smaller; the steep upper level (Bakan) carries four corner towers and the central one.
export const meta = { viewFrom: 288, height: 4.4, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.34, coarse: 1.5 }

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

const STONE = ['#8d7c62', '#978569', '#82735c', '#a08c6c'], ROOF = '#6f675a'
function temple(k: Kit) {
  const stone = (g = 0.95, moss = 0.4) => ({ color: k.pick(STONE), grain: g, moss, vary: 0.08 }), roofM = { color: ROOF, grain: 1, moss: 0.55 }
  const plan: P2[] = [], q: P2[] = [[1, -0.45], [1, 0.45], [0.8, 0.45], [0.8, 0.8], [0.45, 0.8]]
  for (let i = 0; i < 4; i++) for (const [x, y] of q) { const c = [1, 0, -1, 0][i], s = [0, 1, 0, -1][i]; plan.push([x * c - y * s, x * s + y * c]) }
  /** a notched square block, radius r0 below and r1 above */
  const block = (r0: number, r1: number, y0: number, y1: number, cap = true) => {
    const l: P3[] = []
    plan.forEach(([x, z], i) => { const [u, w] = plan[(i + 1) % plan.length], a: P3 = [x * r0, y0, -z * r0], b: P3 = [u * r0, y0, -w * r0], c: P3 = [u * r1, y1, -w * r1], d: P3 = [x * r1, y1, -z * r1]; l.push(a, b, c, a, c, d); if (cap) l.push(d, c, [0, y1, 0]) })
    return k.soup(l)
  }
  const leaf = (x: number, y: number, z: number, w: number, h: number): P3[] => { const d = Math.hypot(x, z) || 1, nx = x / d, nz = z / d, A: P3 = [x - nz * w, y, z + nx * w], B: P3 = [x + nz * w, y, z - nx * w], C: P3 = [x - nx * w, y, z - nz * w], T: P3 = [x + nx * w * 0.25, y + h, z + nz * w * 0.25]; return [A, B, T, B, C, T, C, A, T] }
  /** corbelled vault along x, base at y 0 */
  const vault = (len: number, w: number, h: number) => k.at(k.extrude([[-w / 2, 0], [w / 2, 0], [w * 0.47, h * 0.36], [w * 0.31, h * 0.76], [0, h], [-w * 0.31, h * 0.76], [-w * 0.47, h * 0.36]], len), { ry: Math.PI / 2 })
  /** flame-shaped gable end facing +z */
  const fronton = (w: number, h: number) => k.extrude([[-w / 2, 0], [w / 2, 0], [w * 0.52, h * 0.2], [w * 0.36, h * 0.5], [w * 0.17, h * 0.78], [0, h * 1.12], [-w * 0.17, h * 0.78], [-w * 0.36, h * 0.5], [-w * 0.52, h * 0.2]], 0.035)
  /** a doorway porch reaching out along +z */
  const porch = (w: number, h: number, d: number, lit = 0) => {
    k.add(k.box(w, h, d, 0), stone(), { z: d / 2 }); k.add(k.at(vault(d, w * 1.12, w * 0.62), { ry: Math.PI / 2 }), roofM, { y: h, z: d / 2 }); k.add(fronton(w * 1.12, w * 0.74), stone(1, 0.3), { y: h * 0.98, z: d + 0.01 })
    for (const s of [-1, 1]) k.add(k.box(w * 0.13, h, w * 0.13, 0), stone(), { x: s * w * 0.4, z: d + w * 0.12 })
    k.add(k.box(w * 0.48, h * 0.8, 0.012, 0), lit ? { color: '#FFB25a', emit: lit, anim: 'flicker' } : '#2a231c', { z: d + 0.004 })
  }
  /** a lotus-bud tower */
  const tower = (R: number, H: number, lit = 0.5) => {
    k.add(block(R * 1.12, R * 1.08, 0, H * 0.05), stone()); k.add(block(R * 0.94, R * 0.94, H * 0.05, H * 0.24, false), stone())
    for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => { k.in({ z: R * 0.86 }, () => porch(R * 0.78, H * 0.17, R * 0.34, lit)) })
    const n = 8, prof = [1.06, 1.05, 1.0, 0.92, 0.81, 0.67, 0.5, 0.32]; let y = H * 0.24
    const points: P3[] = []
    for (let i = 0; i < n; i++) {
      const r = R * prof[i], h = H * (0.105 - i * 0.0045)
      k.add(block(r * 0.88, r, y, y + h * 0.62), stone(1)); k.add(block(r, r * 0.86, y + h * 0.62, y + h), stone(1))
      for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.28319, corner = j % 3 === 0 ? 0.95 : 1.0; points.push(...leaf(Math.sin(a) * r * corner, y + h * 0.7, Math.cos(a) * r * corner, r * (j % 3 === 0 ? 0.17 : 0.11), h * (j % 3 === 0 ? 1.0 : 0.8))) }
      y += h
    }
    k.add(k.soup(points), { color: '#94836a', grain: 0.8, moss: 0.25 })
    k.add(k.lathe([[R * 0.2, 0], [R * 0.26, H * 0.02], [R * 0.13, H * 0.045], [R * 0.17, H * 0.065], [R * 0.05, H * 0.1], [0, H * 0.15]], 8), stone(), { y: y - 0.01 })
  }
  /** a pillared gallery along x, open side towards +z */
  const gallery = (len: number, h: number, w: number, n: number, aisle = true) => {
    k.add(k.box(len, h, 0.04, 0), { color: '#5d5140', grain: 0.9, moss: 0.2 }, { z: -w * 0.1 }); k.add(vault(len, w, w * 0.62), roofM, { y: h })
    for (let i = 0; i < n; i++) k.add(k.cyl(0.022, 0.022, h * (aisle ? 0.74 : 1), 4, true), stone(0.7, 0.1), { x: (i + 0.5) / n * len - len / 2, z: aisle ? w * 0.92 : w * 0.42, ry: Math.PI / 4 })
    if (aisle) k.add(sheet(1, 3, (u, v) => { const a = v * 1.35; return [(u - 0.5) * len, h * 0.74 + Math.sin(a) * w * 0.36, w * 1.08 - (1 - Math.cos(a)) * w * 0.82] }), roofM)
    k.add(k.box(len, 0.03, 0.02, 0), stone(), { y: h + w * 0.6 })
  }
  /** stepped, moulded base */
  const base = (w: number, d: number, y0: number, y1: number, n: number, lean: number) => {
    for (let i = 0; i < n; i++) { const t = i / n, h = (y1 - y0) / n, g = lean * (1 - t), out = i % 2 ? 0 : 0.045; k.add(k.box(w + g + out, h, d + g + out, 0), stone(1, 0.45), { y: y0 + i * h }) }
  }
  const stairs = (w: number, y0: number, y1: number, run: number, n: number) => {
    for (let i = 0; i < n; i++) { const h = (y1 - y0) / n; k.add(k.box(w, h, run * (1 - i / n), 0), stone(0.8, 0.15), { y: y0 + i * h, z: run * (1 - i / n) / 2 }) }
    for (const s of [-1, 1]) k.add(k.hull([[s * w * 0.5, y0, 0], [s * w * 0.66, y0, 0], [s * w * 0.5, y0, run * 0.92], [s * w * 0.66, y0, run * 0.92], [s * w * 0.5, y1 + 0.03, 0], [s * w * 0.66, y1 + 0.03, 0]]), stone())
  }
  const glow = (x: number, y: number, z: number, power = 1.5, reach = 0.75, color = '#FFAE58') => k.lamp(x, y, z, { power, reach, color })

  k.in({ z: -0.75 }, () => {
    // first level: the long outer gallery with its carved wall, corner pavilions and triple west entrance
    const W = 5.3, D = 4.5, h1 = 0.4
    base(W + 0.3, D + 0.3, 0, 0.24, 3, 0.18)
    k.in({ y: 0.24 }, () => {
      for (const [ry, len, off] of [[0, W, D / 2], [Math.PI, W, D / 2], [Math.PI / 2, D, W / 2], [-Math.PI / 2, D, W / 2]] as P3[]) k.in({ ry }, () => k.in({ z: off - 0.28 }, () => {
        const back = ry === Math.PI || ry === Math.PI / 2; gallery(len - 0.55, h1, 0.26, back ? 8 : Math.round(len * 5), true)
        for (const s of ry === 0 ? [-0.72, 0, 0.72] : [0]) k.in({ x: s }, () => { k.in({ z: 0.02 }, () => porch(s ? 0.3 : 0.42, s ? 0.5 : 0.6, 0.34, back ? 0 : 0.55)); k.add(vault(0.5, 0.36, 0.3), roofM, { y: s ? 0.5 : 0.62 }); if (!back) { k.in({ z: 0.4, y: -0.24 }, () => stairs(0.2, 0, 0.24, 0.3, 4)) } })
      }))
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * (W / 2 - 0.26), z: z * (D / 2 - 0.26) }, () => { k.in({ rx: 0 }, () => { for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => porch(0.36, 0.44, 0.3, 0)) ; k.add(block(0.2, 0.2, 0.44, 0.6), stone()); k.add(block(0.22, 0.12, 0.6, 0.74), stone()) }) })
    })
    // second level
    k.in({ z: -0.12 }, () => {
      base(3.55, 3.05, 0.2, 0.86, 5, 0.3)
      k.in({ y: 0.86 }, () => {
        for (const [ry, len, off] of [[0, 3.4, 1.45], [Math.PI, 3.4, 1.45], [Math.PI / 2, 2.9, 1.7], [-Math.PI / 2, 2.9, 1.7]] as P3[]) k.in({ ry }, () => k.in({ z: off - 0.16 }, () => {
          const back = ry === Math.PI || ry === Math.PI / 2; gallery(len - 0.3, 0.3, 0.22, back ? 6 : Math.round(len * 5), false)
          k.in({ z: 0.02 }, () => porch(0.32, 0.38, 0.2, back ? 0 : 0.5)); if (!back) k.in({ y: -0.66, z: 0.2 }, () => stairs(0.24, 0, 0.66, 0.42, 7))
        }))
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 1.58, z: z * 1.33 }, () => { k.add(block(0.24, 0.24, 0, 0.42), stone()); let y = 0.42; for (const r of [0.27, 0.23, 0.17]) { k.add(block(r * 0.9, r, y, y + 0.09), stone()); k.add(block(r, r * 0.8, y + 0.09, y + 0.13), stone()); y += 0.13 } })
      })
      // third level, the Bakan: a very steep base, stairs up each side, and the five towers
      base(2.12, 2.12, 0.86, 1.72, 7, 0.42)
      for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => { for (const x of i % 3 === 0 ? [-0.8, 0, 0.8] : [0]) k.in({ x, z: 1.05 }, () => stairs(0.2, 0.86, 1.72, 0.44, 9)) })
      k.in({ y: 1.72 }, () => {
        for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => k.in({ z: 0.93 }, () => { gallery(1.7, 0.27, 0.2, 9, false); k.in({ z: 0 }, () => porch(0.26, 0.33, 0.17, 0.5)) }))
        for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 0.93, z: z * 0.93 }, () => tower(0.27, 1.62))
        k.in({ y: 0.12 }, () => { k.add(block(0.55, 0.5, -0.12, 0.12), stone()); tower(0.4, 2.62, 0.7) })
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

  // ground: lawns, the raised causeway with its naga rail, two libraries, two ponds
  const inPond = (x: number, z: number) => Math.abs(Math.abs(x) - 1.62) < 0.98 && Math.abs(z - 2.95) < 0.52
  k.island({ rings: 26, height: (x, z) => 0.02 * k.noise(x * 2, z * 2), grain: 0.9, moss: 0.5, hole: (x, z) => inPond(x, z), color: (x, z) => mix(mix('#3c5a2c', '#62703a', 0.5 + 0.5 * k.noise(x * 2, z * 2)), '#8c7350', smooth(0.62, 0.3, Math.abs(x)) * smooth(1.4, 1.8, z) + 0.6 * smooth(0.35, 0, Math.abs(Math.hypot(x, z + 0.75) - 3.2))) })
  for (const s of [-1, 1]) k.in({ x: s * 1.62, z: 2.95 }, () => {
    k.water(sheet(6, 4, (u, v) => [(u - 0.5) * 2.2, -0.02, (0.5 - v) * 1.3]), { color: '#0e3d4e', foam: 0 })
    for (const z of [-1, 1]) k.add(k.box(2.24, 0.07, 0.09, 0), stone(1, 0.5), { z: z * 0.56, y: -0.03 }); for (const x of [-1, 1]) k.add(k.box(0.09, 0.07, 1.2, 0), stone(1, 0.5), { x: x * 1.08, y: -0.03 })
    for (let i = 0; i < 16; i++) { const a = k.rnd(6.28), x = k.rnd(-0.95, 0.95), z = k.rnd(-0.45, 0.45); k.add(k.at(new THREE.CircleGeometry(k.rnd(0.04, 0.075), 7, 0.3, 5.7), { rx: -Math.PI / 2 }), { color: k.pick(['#3f7a45', '#4f8a4a', '#356b42']), grain: 0.3, anim: 'bobbing' }, { x, z, y: -0.008, ry: a }); if (i % 3 === 0) { k.add(k.cone(0.026, 0.06, 5), { color: '#d9749a', grain: 0.1, anim: 'bobbing' }, { x: x + 0.03, z, y: 0.0 }) } }
  })
  k.in({ z: 1.72 }, () => {
    k.add(k.box(0.5, 0.09, 2.5, 0), stone(1, 0.15), { z: 1.2 })
    for (const s of [-1, 1]) { k.add(k.bar([s * 0.27, 0.17, 0.05], [s * 0.27, 0.17, 2.4], 0.022, 5), stone()); for (let i = 0; i < 9; i++) k.add(k.box(0.03, 0.09, 0.03, 0), stone(), { x: s * 0.27, z: 0.1 + i * 0.28, y: 0.08 }); k.add(k.extrude([[-0.05, 0], [0.05, 0], [0.11, 0.12], [0.08, 0.21], [0, 0.26], [-0.08, 0.21], [-0.11, 0.12]], 0.03), stone(), { x: s * 0.27, y: 0.12, z: 2.42 }) }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.lantern(s * 0.42, 0.3 + i * 0.62, { h: 0.16, power: 0.55 })
  })
  for (const s of [-1, 1]) k.in({ x: s * 1.55, z: 2.12, ry: 0 }, () => { k.add(k.box(0.62, 0.1, 0.36, 0), stone()); k.in({ y: 0.1 }, () => { k.add(k.box(0.5, 0.18, 0.18, 0), stone()); k.add(vault(0.52, 0.24, 0.16), roofM, { y: 0.18 }); for (const r of [0, Math.PI]) k.in({ ry: r }, () => porch(0.16, 0.18, 0.13, 0.5)) }); glow(0, 0.1, 0.42, 0.7, 0.4) })

  // sugar palms, the tree of this plain, and forest behind
  const sugarPalm = (x: number, z: number, h: number) => {
    k.add(k.tube([[x, 0, z], [x + k.rnd(-0.04, 0.04), h * 0.5, z], [x + k.rnd(-0.06, 0.06), h, z]], 0.028, 5, true, 3), { color: '#5b4a3a', grain: 0.8 })
    for (let i = 0; i < 13; i++) { const a = i * 2.4, t = -0.5 + (i / 12) * 1.45, c = Math.cos(t), r = k.rnd(0.24, 0.3), D: P3 = [Math.cos(a) * c, Math.sin(t), Math.sin(a) * c], S: P3 = [-Math.sin(a), 0, Math.cos(a)]; const P = (d: number, w: number, y = 0): P3 => [x + D[0] * d + S[0] * w, h + D[1] * d + y, z + D[2] * d + S[2] * w]; const pts: P3[] = []; for (let j = 0; j < 4; j++) { const f = (n: number): P3 => { const b = (n / 4 - 0.5) * 2.5; return P(r * (0.4 + 0.6 * Math.cos(b * 0.8)), r * 0.62 * Math.sin(b), n % 2 ? 0.015 : -0.015) }; pts.push(P(0.05, 0), f(j), f(j + 1)) } k.add(k.soup(pts), { color: k.pick(['#3a6b3a', '#2f5c36', '#4a7a40']), grain: 0.3, anim: 'sway' }) }
  }
  for (const [x, z, h] of [[-3.05, 2.0, 1.5], [-3.35, 1.3, 1.15], [2.95, 2.1, 1.35], [3.3, 1.5, 1.7], [-3.55, -0.2, 1.4], [2.75, 2.75, 1.0], [-2.95, 2.55, 0.95], [3.6, -0.4, 1.45], [1.0, 3.75, 0.8], [-1.9, 3.75, 0.72]] as P3[]) sugarPalm(x, z, h)
  for (let i = 0; i < 40; i++) { const a = k.rnd(0.12, Math.PI - 0.12), r = k.rnd(3.55, 3.95), x = Math.cos(a) * r, z = -Math.sin(a) * r, s = k.rnd(0.5, 0.95); if (z > -0.3) continue; k.add(k.cyl(0.02, 0.04, 0.5 * s, 3, true), '#4a3828', { x, z }); for (let j = 0; j < 2; j++) k.add(lump(k, s * k.rnd(0.26, 0.38), 0.85, 0.45, 6, 4), { color: k.pick(['#254f30', '#2e5f38', '#1f4530']), grain: 0.9, anim: 'sway' }, { x: x + k.rnd(-0.14, 0.14), y: s * k.rnd(0.45, 0.85), z: z + k.rnd(-0.14, 0.14) }) }
  // ground mist lying in the courts
  for (let i = 0; i < 14; i++) k.mist(k.rnd(-2.6, 2.6), k.rnd(0.1, 0.3), k.rnd(1.7, 3.6), k.rnd(0.35, 0.6), 0.16, '#c8d4d8')
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-2.4, 2.4), k.rnd(0.7, 1.1), -2.9, k.rnd(0.6, 0.9), 0.22, '#9fc4dc')
}
