import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Pago Pago Harbour, Tutuila, looking in from its mouth in the south: a drowned volcanic crater with green walls.
// Rainmaker Mountain (Pioa) rises on the right (east), usually with its own cloud; the Mount Alava ridge closes the bay behind; the bay bends away to the left (west).
export const meta = { viewFrom: 200, height: 4.35, radius: 4.5 }
export const bakeOptions = { fine: 0.44, coarse: 1.8 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** A coconut palm for about 75 points: bent trunk, arching fronds with soft normals. */
function palm(k: Kit, x: number, z: number, y: number, s: number, lean = 0.3) {
  k.in({ x, y, z, s, ry: k.rnd(6.283) }, () => {
    const T: P3[] = [[0, 0, 0], [lean * 0.25, 0.5, 0], [lean * 0.65, 1.0, 0], [lean * 1.15, 1.45, 0]], q: P3[] = []
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const a = j * 1.5708, b = a + 1.5708, r = 0.05 - i * 0.008, u = 0.05 - (i + 1) * 0.008, P = (t: P3, g: number, w: number): P3 => [t[0] + Math.sin(g) * w, t[1], t[2] + Math.cos(g) * w]; q.push(P(T[i], a, r), P(T[i], b, r), P(T[i + 1], b, u), P(T[i], a, r), P(T[i + 1], b, u), P(T[i + 1], a, u)) }
    k.add(k.soup(q), { color: '#7a6248', grain: 0.8 })
    const p: P3[] = [], n: P3[] = [], c: number[][] = [], top = T[3], base = lin(k.pick(['#2f6b3a', '#3d7f42', '#2a6038'])), tip = lin('#7fa04a')
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + k.rnd(0.35), d = k.rnd(0.55, 0.78), lift = k.rnd(0.12, 0.36), dx = Math.cos(a), dz = Math.sin(a)
      const S = (t: number, e: number): P3 => { const w = 0.1 * Math.sin(Math.PI * (0.14 + 0.82 * t)) * e; return [top[0] + dx * d * t - dz * w, top[1] + lift * Math.sin(t * 2.3) - 0.6 * t * t * d - Math.abs(e) * 0.03, top[2] + dz * d * t + dx * w] }
      for (let j = 0; j < 3; j++) { const u = j / 3, v = (j + 1) / 3; for (const e of [[S(u, -1), S(u, 1), S(v, 1)], [S(u, -1), S(v, 1), S(v, -1)]]) p.push(...e); for (const t of [u, u, v, u, v, v]) { const m = Math.hypot(0.6 * t, 1); n.push([dx * 0.6 * t / m, 1 / m, dz * 0.6 * t / m]); c.push(base.map((b, h) => lerp(b, tip[h], t * 0.7))) } }
    }
    const g = k.soup(p), N = g.getAttribute('normal'), K = N.clone(); n.forEach((v, i) => { N.setXYZ(i, ...v); K.setXYZ(i, c[i][0], c[i][1], c[i][2]) }); g.setAttribute('color', K); k.add(g, { color: '#ffffff', grain: 0.2, anim: 'sway', vary: 0.12 })
  })
}
/** A weathered sea stack: broad foot, a notch cut by the waves, uneven sides, a sloping top. */
function stack(k: Kit, r: number, h: number) {
  const o = k.rnd(50), N = 13, prof: P2[] = [[1.12, -0.12], [1.02, 0.04], [0.9, 0.1], [0.98, h * 0.34], [0.86, h * 0.62], [0.74, h * 0.86], [0.5, h], [0.02, h * 1.04]], P = (i: number, j: number): P3 => { const a = ((j % N) / N) * 6.28319, c = Math.cos(a), s = Math.sin(a), q = r * prof[i][0] * (1 + 0.42 * k.noise(c * 1.5 + o, s * 1.5, i * 0.45) + 0.16 * k.noise(c * 4 + o, s * 4, i)); return [c * q * 1.2, prof[i][1] * (1 + 0.16 * c), s * q] }, l: P3[] = []
  for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < N; j++) l.push(P(i, j), P(i + 1, j + 1), P(i, j + 1), P(i, j), P(i + 1, j), P(i + 1, j + 1))
  return k.soup(l)
}
// design space: s = to the right of the picture, d = away from the viewer (roughly east and north)
const C = Math.cos(-20 / 57.2958), SN = Math.sin(-20 / 57.2958)
const world = (s: number, d: number): P2 => [s * C - d * SN, -s * SN - d * C]
const design = (x: number, z: number): P2 => [x * C - z * SN, -x * SN - z * C]
const RAIN: P3[][] = [
  [[0.78, 0.62, 3.55], [1.0, 0.68, 4.05], [1.32, 0.78, 4.25], [1.62, 0.74, 3.9], [1.78, 0.62, 3.45]],
  [[0.78, 0.62, 3.55], [0.42, 0.85, 2.95], [0.12, 1.25, 2.4]], [[1.78, 0.62, 3.45], [2.2, 0.35, 2.75], [2.75, 0.0, 2.05], [3.3, -0.5, 1.1]],
  [[1.32, 0.78, 4.25], [1.35, 0.1, 2.85], [1.4, -0.45, 1.75], [1.5, -0.95, 0.9]], [[1.0, 0.68, 4.05], [0.72, 0.15, 2.5], [0.45, -0.2, 1.3]], [[1.32, 0.78, 4.25], [1.4, 1.9, 2.7], [1.4, 3.1, 1.3]], [[2.2, 0.35, 2.75], [2.3, -0.4, 1.7], [2.35, -1.1, 0.8]],
]
const ALAVA: P3[][] = [
  [[0.12, 1.25, 2.4], [-0.55, 1.65, 2.3], [-1.15, 1.75, 2.75], [-1.65, 1.5, 3.0], [-2.15, 1.25, 2.6], [-2.7, 0.75, 2.75], [-3.15, 0.1, 2.0], [-3.45, -0.7, 1.35], [-3.4, -1.5, 0.8]],
  [[-0.55, 1.65, 2.3], [-0.45, 1.05, 1.35], [-0.35, 0.65, 0.7]], [[-1.65, 1.5, 3.0], [-1.45, 0.95, 1.7], [-1.35, 0.6, 0.85]], [[-2.7, 0.75, 2.75], [-2.45, 0.35, 1.6], [-2.3, 0.0, 0.8]], [[-3.15, 0.1, 2.0], [-2.75, -0.5, 1.2], [-2.45, -0.8, 0.6]],
  [[-1.65, 1.5, 3.0], [-1.8, 2.6, 1.6]], [[-2.7, 0.75, 2.75], [-3.3, 1.4, 1.3]],
]
export function build(k: Kit) {
  const bayLine: P3[] = [[0.0, -4.6, 1.75], [-0.05, -2.4, 1.35], [-0.35, -1.0, 1.02], [-0.95, -0.25, 0.62], [-1.7, 0.02, 0.28]] // s, d, half width
  const chain = (cs: P3[][], s: number, d: number, steep: number) => { let m = 0; for (const c of cs) for (let i = 0; i + 1 < c.length; i++) { const a = c[i], b = c[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((s - a[0]) * u + (d - a[1]) * v) / (u * u + v * v))); m = Math.max(m, lerp(a[2], b[2], t) - steep * Math.pow(Math.hypot(s - a[0] - u * t, d - a[1] - v * t), 0.92)) } return m }
  const bay = (s: number, d: number) => { let m = 9; for (let i = 0; i + 1 < bayLine.length; i++) { const a = bayLine[i], b = bayLine[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((s - a[0]) * u + (d - a[1]) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(s - a[0] - u * t, d - a[1] - v * t) - lerp(a[2], b[2], t)) } return m + 0.1 * k.noise(s * 1.7, d * 1.7) } // below 0 = water
  const height = (x: number, z: number) => {
    const [s, d] = design(x, z), ws = s + 0.12 * k.noise(s * 1.9, d * 1.9 + 4) + 0.06 * k.noise(s * 5, d * 5), wd = d + 0.12 * k.noise(s * 1.9 + 9, d * 1.9) + 0.06 * k.noise(s * 5 + 3, d * 5), b = bay(s, d)
    let m = Math.max(chain(RAIN, ws, wd, 2.55), chain(ALAVA, ws, wd, 2.0)); m = Math.max(m, 1.0 * Math.exp(-(((s + 2.75) / 0.55) ** 2) - ((d + 1.9) / 0.7) ** 2) + 0.75 * Math.exp(-(((s - 2.8) / 0.6) ** 2) - ((d + 1.9) / 0.7) ** 2))
    m += ((1 - Math.abs(k.noise(s * 3.3 + 5, d * 3.3))) * 0.2 + (1 - Math.abs(k.noise(s * 7.5, d * 7.5 + 2))) * 0.1 - 0.2) * smooth(0.25, 1.0, m)
    const shelf = 0.13 + 0.04 * k.noise(x * 2, z * 2), y = Math.max(shelf, m * smooth(0.12, 0.62, b))
    return lerp(-0.14, lerp(0.03, y, smooth(4.42, 3.65, Math.hypot(x, z))), smooth(-0.04, 0.12, b))
  }
  k.island({ radius: 4.5, rings: 45, height, grain: 0.9, moss: 0.16, hole: (x, z) => height(x, z) < -0.1 && Math.hypot(x, z) < 4.35, color: (x, z, y, steep) => {
    const n = k.noise(x * 4, z * 4), rock = smooth(2.6, 4.2, steep + 1.1 * n) * smooth(0.7, 1.5, y) * 0.55
    return y < 0.075 ? '#c9ae7e' : mix(mix('#36593d', '#6b8350', 0.5 + 0.5 * k.noise(x * 2.4 + 3, z * 2.4) + 0.45 * k.noise(x * 7.5, y * 5 + z * 7.5)), '#776a5a', rock)
  } })
  k.water(k.sea(4.42, 0.05), { color: '#0d4b5a', foam: 0.1 })

  const spots: P3[] = [], free = (x: number, z: number, r: number) => spots.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r)
  /** the point on the shore nearest the water, going out from the bay along a line of constant d */
  const shore = (side: number, d: number, inland: number): P2 => { let s = -0.2; for (let i = 0; i < 160; i++) { s += side * 0.03; const [x, z] = world(s, d); if (bay(s, d) > inland && height(x, z) > 0.07) return [x, z] } return world(s, d) }
  // ---- fale: open Samoan houses, thatched oval roofs on a ring of posts, light inside
  const fale = (x: number, z: number, s: number, ry: number) => { spots.push([x, z, 0.24 * s]); k.in({ x, y: height(x, z) - 0.01, z, ry, s }, () => {
    k.add(k.cyl(0.2, 0.215, 0.035, 14), { color: '#8b8378', grain: 0.9 }, { sx: 1.3 })
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.add(k.bar([Math.sin(a) * 0.17 * 1.3, 0.03, Math.cos(a) * 0.17], [Math.sin(a) * 0.17 * 1.3, 0.2, Math.cos(a) * 0.17], 0.0085, 4), '#7a5638') }
    k.add(k.lathe([[0.235, 0.165], [0.225, 0.2], [0.17, 0.29], [0.095, 0.355], [0.0, 0.375]], 14), { color: '#a07c4a', grain: 0.9, vary: 0.12 }, { sx: 1.3 })
    k.add(k.sphere(0.02, 6, 5), { color: '#FFC070', emit: 1, anim: 'flicker' }, { y: 0.14 }); k.lamp(0, 0.13, 0, { power: 0.75, reach: 0.42 }); k.lamp(0, 0.12, 0.34, { power: 0.45, reach: 0.4 })
  }) }
  for (const [side, d, inl, s] of [[-1, -1.35, 0.3, 1.0], [-1, -1.95, 0.34, 0.9], [-1, -2.6, 0.3, 1.05], [1, -1.0, 0.24, 0.95], [1, -1.75, 0.3, 1.0], [1, -2.55, 0.3, 0.9], [1, -0.35, 0.2, 0.8]] as number[][]) { const [x, z] = shore(side, d, inl); fale(x, z, s, k.rnd(6)) }
  // a white village church with its two towers, windows lit for the evening service
  { const [x, z] = shore(-1, -0.72, 0.24); spots.push([x, z, 0.32]); k.in({ x, y: height(x, z) - 0.02, z, ry: -0.35 + 0.9 }, () => {
    const w = { color: '#cfc7b6', grain: 0.3 }; k.add(k.box(0.24, 0.2, 0.42, 0), w, { z: -0.1 }); k.in({ y: 0.2, z: -0.1, ry: Math.PI / 2 }, () => k.add(k.gable(0.44, 0.13, 0.28), { color: '#8c3f36', grain: 0.4 }))
    for (const s of [-1, 1]) { k.add(k.box(0.1, 0.36, 0.1, 0), w, { x: s * 0.11, z: 0.13 }); k.add(k.cone(0.075, 0.13, 4), { color: '#8c3f36', grain: 0.4 }, { x: s * 0.11, y: 0.36, z: 0.13, ry: Math.PI / 4 }); k.window(s * 0.11, 0.24, 0.17, 0.035, 0.07, { emit: 0.8 }); for (let i = 0; i < 3; i++) k.window(s * 0.111, 0.07, 0.0 - i * 0.11, 0.04, 0.09, { emit: 0.8, ry: s * Math.PI / 2 }) }
    k.add(k.box(0.07, 0.11, 0.012, 0), { color: '#FFB65C', emit: 0.8 }, { z: 0.115 }); k.lamp(0, 0.12, 0.36, { power: 0.9, reach: 0.55 }); k.lamp(-0.32, 0.1, 0, { power: 0.5, reach: 0.45 })
  }) }
  // houses with bright iron roofs along the shore road
  for (let i = 0, made = 0; i < 900 && made < 62; i++) {
    const s = k.rnd(-3.4, 3.4), d = k.rnd(-3.0, 0.9), [x, z] = world(s, d), b = bay(s, d), y = height(x, z); if (b < 0.2 || b > 0.75 || y > 0.55 || y < 0.09 || Math.hypot(x, z) > 3.95 || !free(x, z, 0.1)) continue
    made++; spots.push([x, z, 0.11]); const w = k.rnd(0.15, 0.2), dd = k.rnd(0.11, 0.14), h = k.rnd(0.075, 0.1)
    k.in({ x, y: y - 0.02, z, ry: k.rnd(-0.4, 0.4) + (s > 0 ? -0.5 : 0.7) }, () => { k.add(k.box(w, h, dd, 0), { color: k.pick(['#d8b48a', '#9cb8b0', '#d99a72', '#c9c2a6', '#8fa8bd']), grain: 0.25 }); k.in({ y: h }, () => k.add(k.gable(w * 1.16, dd * 0.42, dd * 1.3), { color: k.pick(['#a5483c', '#3f7a86', '#4c7a52', '#b8763a']), grain: 0.3 })); for (const f of [-1, 1]) if (k.rnd() < 0.85) k.window(f * w * 0.24, h * 0.3, dd / 2, w * 0.24, h * 0.46, { emit: k.rnd(0.55, 0.9), color: k.pick(['#FFB24A', '#FFC878', '#ff9f4a']) }) })
    if (made % 2) { const [lx, lz] = world(s - Math.sign(s) * 0.12, d - 0.1); k.lamp(lx, y + 0.12, lz, { color: '#FFAA45', power: 0.55, reach: 0.45 }) }
  }

  // ---- palms leaning over the beach, breadfruit and hibiscus in the gardens, forest up every wall
  let made = 0
  for (let i = 0; i < 6000 && made < 36; i++) { const s = k.rnd(-3.4, 3.5), d = k.rnd(-3.7, 0.4), [x, z] = world(s, d), b = bay(s, d); if (b < 0.07 || b > 0.42 || Math.hypot(x, z) > 4.05 || !free(x, z, 0.02) || k.noise(s * 2.2, d * 2.2) < -0.25) continue; made++; spots.push([x, z, 0.04]); palm(k, x, z, height(x, z) - 0.02, k.rnd(0.26, 0.42), k.rnd(0.1, 0.5)) }
  const forest = (n: number, y0: number, y1: number, s0: number, s1: number, cut: number, steep: number, o: Parameters<Kit['foliage']>[2]) => k.foliage(n, () => { const x = k.rnd(-4, 4), z = k.rnd(-4, 4), y = height(x, z), [s, d] = design(x, z), e = 0.05, st = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); return y < y0 || y > y1 || Math.hypot(x, z) > 4.1 || d > 1.6 || st > steep || !free(x, z, 0.04) || k.noise(s * 2 + 7, d * 2) < cut ? null : [x, z, y - 0.02 - 0.02 * st, k.rnd(s0, s1)] }, o)
  forest(150, 0.6, 1.4, 0.13, 0.25, -0.05, 2.7, { kinds: ['bush', 'bush', 'bush', 'tree'], leaf: ['#37613c', '#4b7a45', '#2f5640', '#6b8a4a'] })
  forest(330, 0.1, 0.42, 0.1, 0.21, -0.2, 2, { kinds: ['bush', 'bush', 'fern', 'flower'], leaf: ['#41723f', '#5a8447', '#37613c'], blossom: ['#e0483e', '#f0b04a', '#f0a0a8'] })
  // the thick green belt between the houses and the cliffs
  let belt = 0
  k.foliage(4000, () => { if (belt >= 175) return null; const s = k.rnd(-3.2, 2.9), d = k.rnd(-2.9, 1.1), b = bay(s, d); if (b < 0.24 || b > 1.0 || k.noise(s * 2.6 + 1, d * 2.6) < -0.08) return null; const [x, z] = world(s, d), y = height(x, z); if (y > 1.5 || !free(x, z, 0.05)) return null; belt++; return [x, z, y - 0.05, k.rnd(0.16, 0.3) * (b > 0.6 ? 0.85 : 1)] }, { kinds: ['bush', 'bush', 'bush', 'tree', 'fern'], leaf: ['#37613c', '#4b7a45', '#2f5640', '#6b8a4a'] })
  forest(700, 1.3, 3.6, 0.09, 0.16, -0.3, 1.5, { kinds: ['bush'], leaf: ['#37613c', '#4b7a45', '#2f5640'] })

  // ---- the Flower Pot rocks near the harbour mouth, a yacht, and a long village rowing boat drawn up on the sand
  for (const [s, d, r, h] of [[-1.05, -3.5, 0.27, 0.46], [-0.68, -3.72, 0.19, 0.3]] as number[][]) { const [x, z] = world(s, d); k.add(stack(k, r, h), { color: '#7d705e', grain: 1, moss: 0.7 }, { x, z }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + k.rnd(0.5), q = r * k.rnd(0.95, 1.4); const b = k.rnd(0.05, 0.1); k.add(k.hull(Array.from({ length: 8 }, (_, j): P3 => [Math.cos(j * 2.4) * b * k.rnd(0.6, 1.1), (j % 3) * b * 0.6, Math.sin(j * 2.4) * b * k.rnd(0.6, 1.1)])), { color: '#6f6455', grain: 1, moss: 0.4 }, { x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, y: 0.02 }) } for (let i = 0; i < 3; i++) palm(k, x + k.rnd(-0.14, 0.14), z + k.rnd(-0.1, 0.1), h * 0.98, k.rnd(0.2, 0.28), k.rnd(0.1, 0.4)); k.foliage(9, () => { const a = k.rnd(6.283), q = k.rnd(r * 0.75); return [x + Math.sin(a) * q, z + Math.cos(a) * q, h * 0.93, k.rnd(0.12, 0.2)] }, { kinds: ['bush', 'fern'], leaf: ['#3a7a3c', '#4f8a3f'] }) }
  { const [x, z] = world(-0.55, -3.2); k.lamp(x, 0.14, z, { color: '#ffb765', power: 0.6, reach: 0.6 }) }
  { const [x, z] = world(0.55, -1.55); k.in({ x, y: 0.035, z, ry: 0.75, s: 1.15 }, () => { k.add(k.hull([[-0.2, 0, -0.03], [0.12, 0, -0.03], [-0.2, 0, 0.03], [0.12, 0, 0.03], [-0.22, 0.07, -0.06], [0.14, 0.07, -0.06], [-0.22, 0.07, 0.06], [0.14, 0.07, 0.06], [0.3, 0.085, 0]]), '#d5ccba'); k.add(k.box(0.17, 0.045, 0.07, 0.005), '#b99a70', { x: -0.03, y: 0.07 }); k.add(k.bar([0.03, 0.07, 0], [0.03, 0.72, 0], 0.006, 4), '#d8cdb8'); k.add(k.bar([0.03, 0.17, 0], [-0.2, 0.15, 0], 0.012, 4), '#c9bda6'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k.window(-0.07 + i * 0.07, 0.08, s * 0.024, 0.04, 0.022, { emit: 0.9, ry: s > 0 ? 0 : Math.PI }); k.string([0.29, 0.1, 0], [0.03, 0.72, 0], 6, { sag: 0.02, size: 0.013, power: 0.25 }); k.string([0.03, 0.72, 0], [-0.22, 0.09, 0], 6, { sag: 0.02, size: 0.013, power: 0.25 }); k.lamp(0, 0.16, 0.2, { power: 0.45, reach: 0.4 }) }) }
  { const [x, z] = world(0.05, -2.75); k.in({ x, y: 0.045, z, ry: 0.55, s: 1.15 }, () => { k.add(k.hull([[-0.42, 0, -0.012], [0.42, 0, -0.012], [-0.42, 0, 0.012], [0.42, 0, 0.012], [-0.5, 0.05, 0], [0.5, 0.06, 0], [-0.36, 0.035, -0.04], [0.36, 0.035, -0.04], [-0.36, 0.035, 0.04], [0.36, 0.035, 0.04]]), '#3f7a86'); k.add(k.box(0.7, 0.006, 0.05, 0), '#5c4030', { y: 0.036 }); for (let i = 0; i < 7; i++) { k.figure(-0.3 + i * 0.1, 0, { y: 0.02, ry: -Math.PI / 2, s: 0.62, arms: 'forward', coat: k.pick(['#d9a04a', '#c8553a', '#d8cdb8']) }); for (const s of [-1, 1]) if ((i + (s > 0 ? 1 : 0)) % 2) k.add(k.bar([-0.3 + i * 0.1, 0.06, s * 0.03], [-0.24 + i * 0.1, 0.0, s * 0.22], 0.005, 3), '#b98f5a') } k.add(k.box(0.025, 0.03, 0.025, 0), { color: '#FFC070', emit: 1, anim: 'flicker' }, { x: 0.43, y: 0.06 }); k.lamp(0.44, 0.13, 0.05, { power: 0.5, reach: 0.4 }) }) }

  // ---- lanterns on the sea wall, a warm wash on the foot of the mountains
  for (let i = 0; i < 9; i++) for (const side of [-1, 1]) { const [x, z] = shore(side, lerp(-3.1, -0.2, i / 8), 0.08); if (Math.hypot(x, z) < 4 && free(x, z, 0.01)) k.lantern(x, z, { y: height(x, z) - 0.02, h: 0.16, power: 0.5 }) }
  for (const [s, d, p] of [[0.85, -0.6, 0.72], [1.75, -1.05, 0.7], [0.1, 0.25, 0.66], [-1.05, 0.4, 0.66], [-2.1, -0.35, 0.66], [2.5, -1.35, 0.55], [-1.7, 0.45, 0.5]] as P3[]) { const [x, z] = world(s, d); k.lamp(x, height(x, z) + 0.34, z, { color: '#ffb765', power: p, reach: 1.2 }) }
  // the cloud that gives Rainmaker its name, and mist in the high valleys
  for (let i = 0; i < 13; i++) { const [x, z] = world(1.45 + k.rnd(-0.95, 0.95), 1.15 + k.rnd(-0.2, 0.4)); k.mist(x, 3.95 + k.rnd(-0.2, 0.28), z, k.rnd(0.45, 0.85), 0.26, '#c9dcea') }
  for (let i = 0; i < 13; i++) { const [x, z] = world(k.rnd(-2.6, 0.6), k.rnd(0.5, 1.2)); k.mist(x, k.rnd(1.0, 2.0), z, k.rnd(0.4, 0.75), 0.15) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
}
