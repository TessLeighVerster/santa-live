import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Lagos: the Third Mainland Bridge sweeping over the lagoon towards Lagos Island, seen from the north-north-east.
// The lagoon side is on the left (east); the stilt houses of Makoko stand in the water on the right (west).
export const meta = { viewFrom: 14, height: 3.5, radius: 4.5 }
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
/** A palm with few points. */
function palm(k: Kit, x: number, z: number, y: number, s: number, fronds = 9) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const bend = k.rnd(0.1, 0.3); k.add(k.tube([[0, 0, 0], [bend * 0.25, 0.7, 0], [bend, 1.5, 0]], 0.04, 5, true, 4), { color: '#6b553e', grain: 0.9 })
    for (let i = 0; i < fronds; i++) {
      const a = (i / fronds) * 6.283 + k.rnd(0.4), d = k.rnd(0.55, 0.8), l = k.rnd(0.1, 0.36), c = Math.cos(a), n = Math.sin(a)
      k.add(sheet(2, 4, (u, v) => { const w = 0.11 * Math.sin(Math.PI * (0.1 + 0.88 * v)) * (u - 0.5) * 2, r = d * v; return [bend + c * r - n * w, 1.5 + l * Math.sin(v * 2.2) - 0.55 * v * v * d - Math.abs(w) * 0.6, n * r + c * w] }), { color: k.pick(['#2f6b3a', '#3b7d41', '#285c38']), anim: 'sway', grain: 0.3 })
    }
  })
}
/** Flat sea with a narrow dipping rim; few triangles. */
function seaDisc(R = 4.4, y = 0.045, seg = 30) {
  const d = [0.0001, 0.45, 0.8, 0.94, 1], h = [y, y, y, y - 0.015, -0.07]
  return sheet(seg, 4, (u, v) => { const i = Math.round(v * 4), a = u * 6.28319; return [Math.cos(a) * d[i] * R, h[i], Math.sin(a) * d[i] * R] })
}

export function build(k: Kit) {
  // inside this space +z is north, towards the viewer, and +x is west
  k.in({ ry: Math.PI }, () => lagoon(k))
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.17) }
}

function lagoon(k: Kit) {
  const TAU = 6.28319
  const island = (x: number, z: number) => smooth(-1.05, -1.4, z + 0.16 * Math.sin(x * 2.1) + 0.12 * k.noise(x * 2, z * 2)), west = (x: number, z: number) => smooth(2.75, 3.05, x + 0.18 * k.noise(z * 2, 4) + 0.12 * z) * smooth(2.4, 1.9, z)
  const height = (x: number, z: number) => lerp(-0.12, 0.13 + 0.03 * k.noise(x * 2, z * 2), Math.max(island(x, z), west(x, z)))
  k.island({ rings: 20, height, grain: 0.8, moss: 0.2, color: (x, z) => mix('#6f6248', '#47603a', 0.5 + 0.7 * k.noise(x * 2.2, z * 2.2)) })
  k.water(seaDisc(), { color: '#0c3a48', foam: 0.05 })

  const quad = (l: P3[], a: P3, b: P3, c: P3, d: P3) => { l.push(a, b, c, a, c, d) }
  const GLOW = ['#FFB24A', '#FFD08A', '#FFE3B8', '#FF9A4A', '#BFE0FF']
  const panes = (list: P3[][], emit = 0.5) => { const g: P3[][] = [[], [], [], [], [], []]; list.forEach(q => { quad(k.pick(g), q[0], q[1], q[2], q[3]) }); g.forEach((l, i) => { if (l.length) k.add(k.soup(l), { color: GLOW[i % 5], emit: emit * k.rnd(0.7, 1.25), anim: 'window' }) }) }
  const slab = (x: number, z: number, w: number, d: number, h: number, color: string, o: { ry?: number; row?: number; col?: number; lit?: number; bands?: boolean; metal?: number } = {}) => k.in({ x, z, ry: o.ry ?? 0, y: 0.08 }, () => {
    k.add(k.box(w, h, d, 0), { color, grain: 0.3, metal: o.metal ?? 0 }); const row = o.row ?? 0.11, list: P3[][] = [], n = Math.floor((h - 0.12) / row)
    for (let r = 0; r < n; r++) for (const side of [0, 1, 2, 3]) { const L = side % 3 === 0 ? w : d, m = Math.max(2, Math.round(L / (o.col ?? 0.13))); for (let i = 0; i < m; i++) { if (k.rnd() > (o.lit ?? 0.55) * (side === 3 ? 0.55 : 1)) continue; const a = -L / 2 + (L / m) * (i + 0.18), b = a + (L / m) * (o.bands ? 0.9 : 0.62), y = 0.1 + r * row, t = y + row * 0.5, P = (u: number, v: number): P3 => side === 3 ? [-u, v, -d / 2 - 0.008] : side === 0 ? [u, v, d / 2 + 0.008] : side === 1 ? [w / 2 + 0.008, v, -u] : [-w / 2 - 0.008, v, u]; list.push([P(a, y), P(b, y), P(b, t), P(a, t)]) } }
    panes(list)
  })

  // ---------- the bridge
  const line = new THREE.CatmullRomCurve3(([[-3.7, 0.42, 2.05], [-2.5, 0.62, 2.5], [-0.95, 0.8, 2.6], [0.6, 0.93, 2.15], [1.35, 0.98, 1.2], [0.95, 0.95, 0.2], [0.05, 0.85, -0.45], [-0.6, 0.68, -1.1], [-0.7, 0.4, -1.95], [-0.6, 0.2, -2.6]] as P3[]).map(p => new THREE.Vector3(...p)))
  const at = (t: number, off = 0, up = 0): P3 => { const p = line.getPointAt(Math.min(1, Math.max(0, t))), d = line.getTangentAt(Math.min(1, Math.max(0, t))), m = Math.hypot(d.x, d.z); return [p.x + (d.z / m) * off, p.y + up, p.z - (d.x / m) * off] }
  const W = 0.25, conc = { color: '#a39a8c', grain: 0.55, moss: 0.08 }, len = line.getLength()
  k.add(sheet(56, 1, (u, v) => at(u, (0.5 - v) * 2 * W, 0)), { color: '#5d5b5a', grain: 0.35 })
  const side: P2[] = [[W, 0], [W, 0.05], [W + 0.025, 0.05], [W + 0.025, -0.06], [0.13, -0.15], [0, -0.15]]
  for (const s of [-1, 1]) k.add(sheet(56, 5, (u, v) => { const [o, y] = side[Math.round(v * 5)]; return at(s > 0 ? u : 1 - u, s * o, y) }), conc)
  k.add(sheet(56, 1, (u, v) => at(u, (v - 0.5) * 0.02, 0.022)), conc)
  const face = (t: number) => { const a = at(t), b = at(t + 0.004); return Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } // turn so that local +x runs along the road
  for (let i = 0; i < 21; i++) { const t = (i + 0.6) / 22, p = at(t); if (p[1] < 0.42) continue; k.in({ x: p[0], z: p[2], ry: face(t) }, () => { for (const z of [-0.13, 0.13]) k.add(k.cyl(0.042, 0.05, p[1] - 0.12, 6, true), conc, { z, y: -0.02 }); k.add(k.hull([[-0.045, p[1] - 0.2, -0.17], [0.045, p[1] - 0.2, -0.17], [-0.045, p[1] - 0.2, 0.17], [0.045, p[1] - 0.2, 0.17], [-0.05, p[1] - 0.1, -0.24], [0.05, p[1] - 0.1, -0.24], [-0.05, p[1] - 0.1, 0.24], [0.05, p[1] - 0.1, 0.24]]), conc); k.add(k.cyl(0.11, 0.12, 0.1, 6), { color: '#7d7568', grain: 0.9, moss: 0.4 }, { y: -0.01 }) }); if (i % 2 === 0) k.lamp(p[0], 0.28, p[2] + 0.3, { power: 0.85, reach: 0.5, color: '#FFA550' }) }
  // street lights: twin arms down the middle, the curve drawn in light
  for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 24, p = at(t, 0, 0); k.in({ x: p[0], y: p[1], z: p[2], ry: face(t) }, () => { k.add(k.bar([0, 0, 0], [0, 0.34, 0], 0.008, 3), '#6b6e72'); k.add(k.bar([0, 0.34, -0.1], [0, 0.34, 0.1], 0.006, 3), '#6b6e72'); for (const z of [-0.1, 0.1]) k.add(k.box(0.045, 0.018, 0.045, 0), { color: '#FFC47A', emit: 1 }, { y: 0.325, z }) }); k.lamp(p[0], p[1] + 0.27, p[2], { power: 0.95, reach: 0.5, color: '#FFB25a' }) }
  // Christmas-week traffic: yellow danfo buses with two dark stripes, and cars
  const car = (t: number, lane: number, bus: boolean) => { const p = at(t, lane, 0.004), out = lane > 0 ? 0 : Math.PI; k.in({ x: p[0], y: p[1], z: p[2], ry: face(t) + out }, () => {
    if (bus) { k.add(k.hull([[-0.11, 0.02, -0.045], [0.12, 0.02, -0.045], [-0.11, 0.02, 0.045], [0.12, 0.02, 0.045], [-0.11, 0.125, -0.04], [0.075, 0.125, -0.04], [-0.11, 0.125, 0.04], [0.075, 0.125, 0.04], [0.12, 0.07, -0.043], [0.12, 0.07, 0.043]]), { color: '#f2b01e', grain: 0.12 }); for (const z of [-0.047, 0.047]) { k.add(k.box(0.215, 0.007, 0.002, 0), '#1c1a18', { y: 0.045, z }); k.add(k.box(0.215, 0.007, 0.002, 0), '#1c1a18', { y: 0.06, z }); k.window(0, 0.078, z > 0 ? 0.036 : -0.036, 0.15, 0.028, { ry: z > 0 ? 0 : Math.PI, emit: 0.35 }) } for (const x of [-0.07, 0.07]) k.add(k.box(0.035, 0.03, 0.1, 0), '#1c1a18', { x }) }
    else { k.add(k.hull([[-0.075, 0.015, -0.035], [0.075, 0.015, -0.035], [-0.075, 0.015, 0.035], [0.075, 0.015, 0.035], [-0.075, 0.045, -0.034], [0.075, 0.04, -0.034], [-0.075, 0.045, 0.034], [0.075, 0.04, 0.034], [-0.045, 0.07, -0.028], [0.025, 0.07, -0.028], [-0.045, 0.07, 0.028], [0.025, 0.07, 0.028]]), { color: k.pick(['#8d2f2a', '#c8c6bf', '#2c4a63', '#40444a', '#3c6b52']), metal: 0.3, grain: 0.1 }) }
    const L = bus ? 0.121 : 0.076; for (const z of [-0.026, 0.026]) { const G = (x: number, f: number): P3[] => [[x, 0.024, z - 0.01], [x, 0.024, z + 0.01], [x, 0.044, z + 0.01], [x, 0.024, z - 0.01], [x, 0.044, z + 0.01], [x, 0.044, z - 0.01], [x, 0.044, z - 0.01], [x, 0.044, z + 0.01], [x + f * 0.02, 0.03, z]]; k.add(k.soup(G(L, 1)), { color: '#FFF0CC', emit: 1 }); k.add(k.soup(G(-L, -1)), { color: '#FF3A28', emit: 1 }) }
  }) }
  for (let i = 0; i < 36; i++) { const lane = [0.075, 0.18, -0.075, -0.18][i % 4]; car(0.03 + (Math.floor(i / 4) + k.rnd(0.12, 0.88)) / 10.6, lane, i % 5 === 0 || i === 13 || i === 22 || i === 7) }

  // ---------- Lagos Island: offices, banks and a tall tower with a stepped crown
  slab(-1.45, -2.0, 0.56, 0.5, 2.55, '#b0a48f', { row: 0.12, lit: 0.6 }); k.in({ x: -1.45, z: -2.0, y: 2.63 }, () => { k.add(k.box(0.4, 0.22, 0.36, 0), '#b0a48f'); k.add(k.box(0.22, 0.2, 0.2, 0), '#9c917f', { y: 0.22 }); k.add(k.bar([0, 0.4, 0], [0, 0.95, 0], 0.014, 4), { color: '#c9ccd0', metal: 0.4 }); k.add(k.sphere(0.026, 6, 4), { color: '#ff3a2a', emit: 1, anim: 'beacon' }, { y: 0.93 }); k.lamp(0, 0.1, 0.36, { power: 1.0, reach: 0.45 }) })
  slab(0.35, -1.95, 0.52, 0.44, 2.0, '#7f93a3', { bands: true, metal: 0.4, lit: 0.6 }); slab(1.05, -2.2, 0.44, 0.44, 2.35, '#a48a70', { lit: 0.55 }); slab(1.65, -1.75, 0.5, 0.4, 1.45, '#c0ab8b', { lit: 0.6 }); slab(-0.35, -2.75, 0.6, 0.4, 1.85, '#8d9aa2', { bands: true, metal: 0.4, lit: 0.55 }); slab(-2.2, -1.75, 0.46, 0.42, 1.55, '#b9785a', { lit: 0.6 }); slab(2.2, -2.3, 0.5, 0.42, 1.75, '#8c98a4', { bands: true, metal: 0.3, lit: 0.5 }); slab(-2.75, -2.1, 0.42, 0.4, 1.1, '#c2ac88', { lit: 0.6 }); slab(2.7, -1.6, 0.42, 0.36, 0.85, '#b79c7c', { lit: 0.6 }); slab(0.9, -1.5, 0.36, 0.3, 0.95, '#c4a680', { lit: 0.65 }); slab(-1.0, -1.45, 0.34, 0.28, 0.7, '#a87f62', { lit: 0.65 })
  // a round-fronted glass tower
  k.in({ x: -0.3, z: -1.75, y: 0.08 }, () => { const H = 1.45; k.add(sheet(16, 4, (u, v) => [Math.sin(u * TAU) * 0.24, v * H, Math.cos(u * TAU) * 0.24]), { color: '#5c7f92', metal: 0.5, grain: 0.1 }); k.add(k.cyl(0.26, 0.26, 0.05, 16), '#c9c2b2', { y: H }); const list: P3[][] = []; for (let i = 0; i < 16; i++) for (let r = 0; r < 11; r++) if (k.rnd() < 0.65) { const P = (t: number, y: number): P3 => { const a = ((i + t) / 16) * TAU; return [Math.sin(a) * 0.246, y, Math.cos(a) * 0.246] }, y = 0.1 + r * 0.12; list.push([P(0.08, y), P(0.92, y), P(0.92, y + 0.065), P(0.08, y + 0.065)]) } panes(list, 0.55) })
  for (const [x, z, p, c] of [[-1.45, -1.35, 2.0, '#FFA550'], [0.35, -1.4, 1.8, '#FFB060'], [1.1, -1.25, 1.4, '#FFA550'], [1.7, -1.3, 1.5, '#FFA550'], [-2.2, -1.25, 1.6, '#FF9C48'], [-0.35, -1.3, 1.6, '#FFC27a'], [2.35, -1.7, 1.2, '#FFA550']] as [number, number, number, string][]) k.lamp(x, 0.35, z, { power: p, reach: 0.75, color: c })
  for (let i = 0; i < 18; i++) { const x = k.rnd(-3.3, 3.2), z = k.rnd(-3.0, -1.3), h = k.rnd(0.14, 0.38), w = k.rnd(0.17, 0.28); if (Math.hypot(x, z) > 3.65 || island(x, z) < 0.9 || Math.abs(x + 0.68) < 0.36) continue; k.in({ x, z, y: 0.09 }, () => { k.add(k.box(w, h, w, 0), { color: k.pick(['#b8906a', '#c4a57a', '#9d8570', '#ad6f50']), grain: 0.3 }); const list: P3[][] = []; for (let r = 0; r < Math.floor(h / 0.1); r++) for (const a of [-0.36, 0.06]) list.push([[a * w, 0.03 + r * 0.1, w / 2 + 0.006], [(a + 0.3) * w, 0.03 + r * 0.1, w / 2 + 0.006], [(a + 0.3) * w, 0.085 + r * 0.1, w / 2 + 0.006], [a * w, 0.085 + r * 0.1, w / 2 + 0.006]]); panes(list, 0.6) }) }
  for (const [x, z, s] of [[-2.6, -1.35, 0.5], [2.15, -1.3, 0.48], [-1.75, -1.3, 0.4], [1.3, -1.28, 0.42], [3.1, -0.9, 0.55], [3.25, 0.3, 0.6], [3.2, 1.35, 0.5]] as P3[]) palm(k, x, z, Math.max(0.05, height(x, z) - 0.02), s, 8)

  // green edges: mangrove, almond trees and flowering shrubs along the shore, reeds by the stilt houses
  const verge = (x: number, z: number, s: number): [number, number, number, number] | null => { const y = height(x, z); return y < 0.05 || Math.hypot(x, z) > 4 || k.noise(x * 2.2 + 3, z * 2.2) < -0.25 ? null : [x, z, y - 0.03, s] }
  k.foliage(230, () => verge(k.rnd(-3.7, 3.6), k.rnd(-1.62, -1.08), k.rnd(0.12, 0.25)), { kinds: ['bush', 'tree', 'fern', 'flower', 'tuft'], leaf: ['#2f6b3a', '#3f7d3c', '#4f8640', '#5d8a42'], blossom: ['#e8468a', '#f0c03e', '#e8603e'] })
  k.foliage(110, () => verge(k.rnd(2.7, 3.9), k.rnd(-1.0, 2.2), k.rnd(0.14, 0.28)), { kinds: ['bush', 'fern', 'tuft', 'tree'], leaf: ['#2f6b3a', '#3f7d3c', '#4f8640'] })

  // ---------- fireworks over the island
  const burst = (x: number, y: number, z: number, R: number, cols: string[], n: number) => { for (let c = 0; c < cols.length; c++) { const l: P3[] = []; for (let i = c; i < n; i += cols.length) { const e = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963, q = Math.sqrt(1 - e * e), D: P3 = [q * Math.cos(a), e, q * Math.sin(a)], r = R * k.rnd(0.8, 1.05), P = (f: number, w: number): P3 => [D[0] * r * f - Math.sin(a) * w, D[1] * r * f - 0.12 * f * f * R, D[2] * r * f + Math.cos(a) * w]; quad(l, P(0.42, 0), P(0.8, 0.008), P(1, 0), P(0.8, -0.008)); const T = P(1.04, 0), g = 0.017; quad(l, [T[0] - g, T[1], T[2]], [T[0], T[1] - g, T[2]], [T[0] + g, T[1], T[2]], [T[0], T[1] + g, T[2]]) } k.add(k.soup(l), { color: cols[c], emit: 0.9, anim: 'twinkle' }, { x, y, z }) } }
  burst(0.75, 3.2, -1.9, 0.62, ['#FFC45A', '#FF7AA8'], 60); burst(-0.45, 2.85, -2.2, 0.42, ['#7FE0C8', '#FFE3B8'], 44); burst(1.75, 2.65, -2.1, 0.36, ['#FF8A4A', '#FFD98A'], 48)
  k.lamp(0.75, 2.75, -1.75, { power: 0.9, reach: 0.7, color: '#FF9A9A' })

  // ---------- Makoko: timber houses on stilts, joined by plank walks
  const wood = () => ({ color: k.pick(['#7d6146', '#8f6f4e', '#6b553f', '#94785a']), grain: 0.8, moss: 0.05 })
  for (const [x, z, w, d, ry] of [[2.0, 1.75, 0.46, 0.34, 0.25], [1.85, 0.3, 0.4, 0.32, -0.2], [2.35, 0.95, 0.42, 0.34, 0.1], [2.3, -0.35, 0.44, 0.34, 0.15], [2.75, 1.65, 0.36, 0.3, -0.25], [1.6, -0.55, 0.34, 0.28, 0.3], [2.95, 0.3, 0.36, 0.3, 0.2], [2.5, 2.3, 0.36, 0.28, 0.35]] as number[][]) k.in({ x, z, ry }, () => {
    const h = k.rnd(0.24, 0.3); for (const a of [-1, 0, 1]) for (const b of [-1, 1]) k.add(k.bar([a * w * 0.46, -0.1, b * d * 0.52], [a * w * 0.46, 0.24, b * d * 0.52], 0.014, 4), wood()); k.add(k.box(w * 1.3, 0.025, d * 1.5, 0), wood(), { y: 0.22, z: 0.05 }); k.add(k.box(w, h, d, 0), wood(), { y: 0.24 })
    k.add(k.hull([[-w * 0.6, 0.24 + h, -d * 0.65], [w * 0.6, 0.24 + h, -d * 0.65], [-w * 0.6, 0.235 + h, d * 0.72], [w * 0.6, 0.235 + h, d * 0.72], [-w * 0.6, 0.36 + h, 0], [w * 0.6, 0.36 + h, 0]]), { color: k.pick(['#8a8d8c', '#9a5a3c', '#7f7a72', '#5f7f8a']), grain: 0.7, metal: 0.25 })
    k.window(-w * 0.22, 0.27, d / 2, w * 0.2, h * 0.7, { emit: 0.6 }); k.window(w * 0.2, 0.33, d / 2, w * 0.24, h * 0.36, { emit: 0.7 }); k.lamp(0, 0.4, d / 2 + 0.22, { power: 1.0, reach: 0.5, color: '#FFB050' })
  })

  // ---------- wooden boats
  const boat = (x: number, z: number, ry: number, s: number, c: string, crew = 1, sail = '') => k.in({ x, z, ry, s, y: 0.02 }, () => {
    const hull = (u: number, v: number): P3 => { const t = 1 - u * 2, w = 0.12 * (1 - Math.abs(t) ** 2.4), a = (v - 0.5) * 2; return [t * 0.62, 0.02 + 0.11 * Math.abs(a) ** 1.6 + 0.12 * Math.abs(t) ** 4, a * w] }
    k.add(sheet(12, 4, hull), { color: '#8a6a48', grain: 0.6 }); for (const q of [-1, 1]) k.add(sheet(12, 1, (u, v) => { const p = hull(q > 0 ? u : 1 - u, q > 0 ? 1 : 0); return [p[0], p[1] - (1 - v) * 0.05 + 0.006, p[2] + q * 0.006] }), { color: c, grain: 0.3 })
    for (const t of [-0.3, 0.05, 0.32]) k.add(k.box(0.05, 0.014, 0.2, 0), '#94785a', { x: t, y: 0.09 })
    if (crew) k.figure(-0.4, 0, { y: 0.05, s: 1.45, ry: 1.57, arms: 'forward', coat: k.pick(['#e09f3e', '#3a7d5c', '#b23a48', '#d8d2c4']) }); if (crew > 1) k.figure(0.18, 0, { y: 0.03, s: 1.3, ry: 1.57, skirt: true, coat: '#c0407a' })
    k.add(k.bar([0.44, 0.08, 0], [0.44, 0.33, 0], 0.009, 3), '#6b4d32'); k.add(k.box(0.05, 0.065, 0.05, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x: 0.44, y: 0.3 }); k.lamp(0.36, 0.34, 0.02, { power: 1.1, reach: 0.6 })
    if (sail) { k.lamp(0.1, 0.4, 0.45, { power: 1.1, reach: 0.55 }); k.add(k.bar([0.12, 0.05, 0], [0.12, 0.85, 0], 0.012, 4), '#6b4d32'); k.add(k.bar([-0.22, 0.86, 0.02], [0.42, 0.78, 0.02], 0.009, 3), '#6b4d32'); const C = [sail, '#d9c49a', '#c98a5a', '#e8dcc4', '#5f8f8a'], F = (u: number, v: number): P3 => { const X = lerp(-0.22, 0.42, u); return [X, lerp(0.24, 0.85 - 0.08 * u, v), 0.02 + 0.09 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.9)] }
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) k.add(sheet(2, 2, (u, v) => F((a + u) / 3, (b + v) / 3)), { color: C[(a * 2 + b * 3) % 5], grain: 0.5 }) }
  })
  boat(1.12, 3.2, 0.25, 0.95, '#2f6f8a', 1, '#b8503a'); boat(-1.0, 3.4, 0.1, 1.0, '#d08a2a', 1); boat(-0.55, 1.35, -0.25, 1.0, '#b23a48', 2); boat(-2.3, 0.75, 0.2, 0.95, '#3a7d5c', 1); boat(1.75, -0.05, 0.3, 0.7, '#2f6f8a', 0); boat(-1.55, -0.1, -0.15, 0.75, '#b0603a', 1)
  for (let i = 0; i < 14; i++) { const c = k.pick([[-2.3, 1.7], [0.9, 0.9], [2.1, 2.75], [-0.4, 0.7]] as P2[]), x = c[0] + k.rnd(-0.35, 0.35), z = c[1] + k.rnd(-0.18, 0.18); k.add(k.at(new THREE.CircleGeometry(k.rnd(0.035, 0.07), 6), { rx: -Math.PI / 2 }), { color: k.pick(['#3f7a3a', '#4f8a42', '#6a9a4a']), grain: 0.4, anim: 'bobbing' }, { x, z, y: 0.056 }) }
  // the four lights the water mirrors, hidden below the floor under the skyline, the bridge and the stilt houses
  for (const [x, z, c] of [[-1.45, -1.9, '#80501e'], [0.75, -1.9, '#7a3c46'], [2.1, 1.0, '#6a4420'], [-0.4, -0.6, '#20140a']] as [number, number, string][]) k.lamp(x, -1.8, z, { power: 3.6, reach: 1.4, color: c })
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-3, 3), k.rnd(0.12, 0.3), k.rnd(-0.9, 2.2), k.rnd(0.4, 0.7), 0.1, '#a9c0c8')
  for (let i = 0; i < 9; i++) k.mist(-3.2 + i * 0.8, k.rnd(0.4, 0.9), -2.5, k.rnd(0.8, 1.1), 0.24, '#d89a70'); k.mist(0.75, 3.05, -2.0, 0.7, 0.2, '#d08a80'); k.mist(-0.45, 2.75, -2.3, 0.5, 0.18, '#9ac8c0')
}
