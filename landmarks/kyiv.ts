import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Saint Sophia Cathedral, Kyiv, from the south-west in the snow: white baroque walls round an eleventh-century core, a crowd of green
// domes with gold lanterns, the great one in the middle all gold. The four-tier turquoise bell tower, 76 m, stands east of it by the square.
export const meta = { viewFrom: 240, height: 5.5, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.36, coarse: 1.6 }

const WHITE = { color: '#d3d0c6', grain: 0.22, vary: 0.03 }, GREEN = { color: '#2f8061', grain: 0.22, metal: 0.18, vary: 0.05 }, GOLD = { color: '#e3ab42', grain: 0.05, metal: 0.62, vary: 0.03 }
const SNOW = { color: '#c9d8e3', grain: 0.25, vary: 0.03 }, TEAL = { color: '#58b3c4', grain: 0.25, vary: 0.03 }, WARM = ['#FFB24A', '#FFC878', '#FFBE66']
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
/** Turned shape with one shared normal per point: round and cheap. */
const soft = (k: Kit, o: P2[], seg: number): Geo => {
  const P: P3[] = [], N: P3[] = [], n = o.map((_, i): P2 => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] })
  for (let i = 0; i < seg; i++) for (let j = 0; j < o.length - 1; j++) for (const [q, m] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const a = ((q % seg) / seg) * 6.283185, s = Math.sin(a), c = Math.cos(a); P.push([s * o[m][0], o[m][1], c * o[m][0]]); N.push([s * n[m][0], n[m][1], c * n[m][0]]) }
  const g = k.soup(P), t = g.getAttribute('normal'); N.forEach((v, i) => t.setXYZ(i, ...v)); return g
}
const block = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y) => y > -0.5)
const front = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y, z) => z > -0.5 && y < 0.5 && (y > -0.5 || h < 0.1))
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

export function build(k: Kit) { k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k)) }

function scene(k: Kit) {
  const CX = -0.72, CZ = 0.5, TX = 1.55, TZ = -1.55
  const land = (x: number, z: number) => 0.13 + 0.07 * k.fbm(x * 0.9, z * 0.9 + 4, 3) + 0.05 * smooth(2.2, 3.6, Math.hypot(x, z)) * (0.6 + k.noise(x * 1.3, z * 1.3))
  const path = (x: number, z: number) => Math.min(Math.abs(x - (CX - 1.35 + (z - 2.2) * 0.35)) + (z < 1.6 ? 9 : 0), Math.abs(x - TX + 0.1 * (z - 1)) + (z < -0.7 ? 9 : 0), Math.abs(z - 2.35 - 0.15 * Math.sin(x * 1.5)) + (Math.abs(x) > 2.9 ? 9 : 0))
  k.island({ radius: 4.5, rings: 21, height: (x, z) => land(x, z) - 0.03 * smooth(0.3, 0.16, path(x, z)), grain: 0.35, moss: 0, color: (x, z) => {
    const c = mix(mix('#c6d6e2', '#aebfce', 0.5 + 0.5 * k.noise(x * 1.6, z * 1.6)), '#8d8d92', 0.8 * smooth(0.32, 0.18, path(x, z)))
    return mix(c, '#22384a', 0.85 * smooth(3.8, 4.45, Math.hypot(x, z)))
  } })
  k.in({ x: CX, y: 0.13, z: CZ, ry: -Math.PI / 6 }, () => cathedral(k))
  k.in({ x: TX, y: 0.13, z: TZ, ry: -Math.PI / 6 + Math.PI / 2 }, () => belfry(k))

  // ---------- low white monastery houses with green roofs, half under snow
  for (const [x, z, w, d, ry] of [[-3.05, -0.75, 1.0, 0.42, 0.9], [-2.0, -2.45, 1.15, 0.44, 0.45], [0.05, -3.05, 1.0, 0.42, 0.05], [3.15, 0.75, 0.95, 0.42, -1.05], [2.95, -1.95, 0.6, 0.42, -0.6]]) k.in({ x, y: land(x, z) - 0.03, z, ry }, () => {
    k.add(block(k, w, 0.36, d), WHITE); k.add(k.frustum(w + 0.1, d + 0.12, w * 0.7, 0.04, 0.24), GREEN, { y: 0.36 }); k.add(k.frustum(w + 0.12, d + 0.14, w * 0.93, d * 0.72, 0.08), SNOW, { y: 0.362 })
    k.add(block(k, 0.07, 0.2, 0.07), '#8a5a48', { x: w * 0.22, y: 0.45 }); k.mist(w * 0.22, 0.85, 0, 0.16, 0.2, '#e8eef2')
    const n = Math.round(w / 0.2); for (const s of [0, Math.PI]) k.in({ ry: s }, () => { for (let i = 0; i < n; i++) k.add(pane(k, k.archPoints(0, 0, 0.075, 0.15, 2)), { color: k.pick(WARM), emit: k.rnd(0.3, 0.6), anim: 'window' }, { x: -w / 2 + (w * (i + 0.5)) / n, y: 0.11, z: d / 2 + 0.006 }) })
    k.lamp(0, 0.16, d / 2 + 0.3, { power: 0.8, reach: 0.5 })
  })

  // ---------- spruces and bare limes with snow on them, lamps along the paths
  const spruce = (x: number, z: number, s: number, lights = false) => k.in({ x, y: land(x, z) - 0.03, z, s, ry: k.rnd(6) }, () => {
    k.add(k.cyl(0.05, 0.07, 0.25, 5), '#4a3526')
    for (let i = 0; i < 3; i++) {
      const r = 0.44 - i * 0.12, y = 0.16 + i * 0.34, ph = k.rnd(6), skirt = (ro: number, yo: number, h: number): P3[] => { const l: P3[] = []; for (let j = 0; j < 8; j++) { const q = (m: number): P3 => { const a = ph + (m * 6.283) / 8, R = ro * (m % 3 === 0 ? 0.86 : 1); return [Math.sin(a) * R, yo - (m % 2) * 0.05, Math.cos(a) * R] }; l.push(q(j), q((j + 1) % 8), [0, yo + h * (i === 2 ? 1.1 : 1), 0]) } return l }
      k.add(k.soup(skirt(r, y, 0.5)), { color: k.pick(['#28553f', '#234b39']), grain: 0.8, anim: 'sway' }); if (!lights) k.add(k.soup(skirt(r * 0.78, y + 0.125, 0.385)), { ...SNOW, anim: 'sway' })
      if (lights) for (let j = 0; j < 7 - i; j++) { const a = j * 0.95 + i, R = r * 0.93; k.add(k.hull([[0.022, 0, 0], [-0.022, 0, 0], [0, 0.03, 0], [0, -0.03, 0], [0, 0, 0.022], [0, 0, -0.022]]), { color: k.pick(['#FFC24A', '#ff7a4a', '#FFE3B8', '#7fc4ff']), emit: 0.85, anim: 'twinkle' }, { x: Math.sin(a) * R, y: y + 0.03, z: Math.cos(a) * R }) }
    }
    if (lights) { k.add(k.hull([[0.05, 1.52, 0], [-0.05, 1.52, 0], [0, 1.6, 0], [0, 1.44, 0], [0, 1.52, 0.05], [0, 1.52, -0.05]]), { color: '#FFD27A', emit: 1, anim: 'twinkle' }); k.lamp(0.3, 0.4, 0.5, { power: 0.9, reach: 0.7 }); k.lamp(-0.4, 0.5, 0.3, { power: 0.8, reach: 0.6 }) }
  })
  for (const [x, z, s] of [[-2.95, 1.35, 0.72], [-3.3, 0.75, 0.6], [-2.6, 2.25, 0.5], [2.75, 1.95, 0.62], [3.3, 1.5, 0.52], [-1.1, -2.7, 0.6], [2.35, -2.85, 0.6], [0.55, 3.35, 0.4], [-0.6, 3.5, 0.34]]) spruce(x, z, s)
  spruce(3.0, -0.72, 0.78, true)
  const lime = (x: number, z: number, s: number) => k.in({ x, y: land(x, z) - 0.02, z, s, ry: k.rnd(6) }, () => {
    const bark = { color: '#4f4038', grain: 0.7 }; k.add(k.cyl(0.03, 0.055, 0.55, 5, true), bark)
    const twig = (A: P3, B: P3, r: number) => { const l: P3[] = []; for (let q = 0; q < 3; q++) { const P = (m: number): P3 => [A[0] + Math.sin(m * 2.094) * r, A[1], A[2] + Math.cos(m * 2.094) * r]; l.push(P(q), P(q + 1), B) } k.add(k.soup(l), bark) }
    for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.38 + 0.02 * i, r = k.rnd(0.22, 0.4), y = h + k.rnd(0.3, 0.55), c = Math.cos(a), t = Math.sin(a), M: P3 = [c * r * 0.5, lerp(h, y, 0.5), t * r * 0.5]; twig([0, h, 0], [c * r, y, t * r], 0.022); twig(M, [M[0] - t * 0.15, y + 0.1, M[2] + c * 0.15], 0.012); twig(M, [M[0] + t * 0.13, y + 0.04, M[2] - c * 0.13], 0.012); k.add(k.soup([[-t * 0.014, h + 0.025, c * 0.014], [c * r, y + 0.012, t * r], [t * 0.014, h + 0.025, -c * 0.014]]), SNOW) }
  })
  for (const [x, z, s] of [[2.35, 0.85, 0.75], [-3.0, 2.0, 0.6], [1.35, 2.95, 0.6], [2.2, 2.75, 0.55], [-2.75, -1.65, 0.7]]) lime(x, z, s)
  for (const [x, z] of [[-2.35, 2.0], [-1.55, 2.62], [-0.35, 2.68], [0.75, 2.62], [1.85, 1.7], [1.75, 0.45], [2.2, 2.45]]) k.lantern(x, z, { y: land(x, z) - 0.02, h: 0.26, power: 0.85 })
  // drifts against the walls and heaps by the paths
  for (let i = 0; i < 16; i++) { const x = k.rnd(-3.4, 3.4), z = k.rnd(1.6, 3.6); if (path(x, z) < 0.35) continue; const r = k.rnd(0.12, 0.3); k.add(soft(k, [[r, 0], [r * 0.7, r * 0.2], [0, r * 0.32]], 7), SNOW, { x, y: land(x, z) - 0.03, z, sx: k.rnd(0.8, 1.5) }) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.26, '#b7d0e0') }
}

/** Drum with narrow lit windows, pear-shaped dome, gold lantern and cross. r = radius of the drum, h = its height. */
function dome(k: Kit, x: number, y: number, z: number, r: number, h: number, gold = false, win = 6) {
  k.in({ x, y, z }, () => {
    const seg = gold ? 22 : 12, m = gold ? GOLD : GREEN
    k.add(soft(k, [[r, 0], [r, 0.06], [r, h - 0.07], [r * 1.03, h - 0.05], [r * 1.14, h - 0.03], [r * 1.16, h]], seg), WHITE)
    k.ring(win, r + 0.006, () => { k.add(pane(k, k.archPoints(0, 0, r * 0.34, h * 0.58, 3)), { color: k.pick(WARM), emit: gold ? 0.5 : 0.36, anim: 'window' }, { y: h * 0.17 }) }, gold ? 0 : 0.3, (gold ? 0 : 0.3) + Math.PI * 2)
    k.ring(win, r + 0.004, () => k.add(front(k, r * 0.14, h * 0.8, r * 0.1), WHITE), Math.PI / win + (gold ? 0 : 0.3), Math.PI / win + (gold ? 0 : 0.3) + Math.PI * 2)
    // pear shape: swelling, then drawn in to a neck
    const R = r * 1.14, D: P2[] = [[R * 0.98, h], [R * 1.06, h + r * 0.24], [R * 1.02, h + r * 0.55], [R * 0.86, h + r * 0.85], [R * 0.6, h + r * 1.1], [R * 0.36, h + r * 1.28], [R * 0.25, h + r * 1.45]]
    k.add(soft(k, D, seg), m)
    if (!gold) k.ring(5, 0, () => { for (let i = 0; i < 4; i++) { const [r0, y0] = D[i], [r1, y1] = D[i + 1], w = 0.05 * r * (1 - i * 0.12); k.add(k.soup([[-w, y0, r0 + 0.006], [w, y0, r0 + 0.006], [w * 0.9, y1, r1 + 0.006], [-w, y0, r0 + 0.006], [w * 0.9, y1, r1 + 0.006], [-w * 0.9, y1, r1 + 0.006]]), GOLD) } })
    // lantern, little onion, cross
    const t = h + r * 1.42
    k.add(soft(k, [[r * 0.27, t], [r * 0.2, t + r * 0.05], [r * 0.2, t + r * 0.38], [r * 0.3, t + r * 0.42], [r * 0.34, t + r * 0.56], [r * 0.27, t + r * 0.74], [r * 0.1, t + r * 0.92], [r * 0.03, t + r * 1.08], [0.004, t + r * 1.2]], gold ? 10 : 8), GOLD)
    const c = t + r * 1.18, q = Math.max(0.006, r * 0.035); k.add(cull(k, k.box(q * 1.6, r * 0.62, q * 1.6, 0), (_x, n) => Math.abs(n) < 0.5), GOLD, { y: c }); k.add(cull(k, k.box(r * 0.36, q * 1.6, q * 1.6, 0), (_x, _y, n) => Math.abs(n) > 0.5), GOLD, { y: c + r * 0.36 })
  })
}

function arched(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { emit?: number; hood?: boolean; flat?: boolean } = {}) {
  k.add(o.flat ? k.at(pane(k, rect(-w * 0.77, w * 0.77, 0, h * 1.12)), { z: 0.012 }) : front(k, w * 1.55, h * 1.12, 0.03), WHITE, { x, y: y - h * 0.05, z: z + 0.014 })
  k.add(pane(k, k.archPoints(0, 0, w, h, 3)), { color: k.pick(WARM), emit: o.emit ?? k.rnd(0.3, 0.52), anim: 'window' }, { x, y, z: z + 0.034 })
  k.add(pane(k, rect(-0.006, 0.006, 0, h)), WHITE, { x, y, z: z + 0.037 }); k.add(pane(k, rect(-w / 2, w / 2, h * 0.5, h * 0.5 + 0.01)), WHITE, { x, y, z: z + 0.037 })
  if (o.hood !== false) k.add(cull(k, k.extrude([[-w * 0.95, 0], [w * 0.95, 0], [0, w * 0.62]], 0.05), (_a, _b, c) => c > -0.5), WHITE, { x, y: y + h * 1.09, z: z + 0.02 })
}

/** Curved baroque gable standing on a wall. */
const gable = (k: Kit, w: number, h: number, x: number, y: number, z: number) => {
  const s: P2[] = [[0.5, 0], [0.5, 0.16], [0.42, 0.2], [0.37, 0.34], [0.33, 0.52], [0.24, 0.6], [0.23, 0.76], [0.15, 0.92], [0, 1]], o = [...s, ...s.slice(0, -1).reverse().map(([a, b]): P2 => [-a, b])].map(([a, b]): P2 => [a * w, b * h])
  k.add(k.extrude(o, 0.09), WHITE, { x, y, z }); k.add(pane(k, o.map(([a, b]): P2 => [a * 0.72, b * 0.76 + h * 0.06])), TEAL, { x, y, z: z + 0.048 })
  k.add(pane(k, Array.from({ length: 10 }, (_, i): P2 => [Math.cos(i * 0.6283) * w * 0.1, h * 0.38 + Math.sin(i * 0.6283) * w * 0.1])), { color: '#FFC060', emit: 0.5, anim: 'window' }, { x, y, z: z + 0.053 })
  k.add(k.box(0.016, 0.13, 0.016, 0), GOLD, { x, y: y + h - 0.01, z }); k.add(k.box(0.07, 0.014, 0.014, 0), GOLD, { x, y: y + h + 0.07, z })
}

/** Front (+z) is the west side, +x is the south side. */
function cathedral(k: Kit) {
  const W = 3.3, D = 2.5, h1 = 0.78, h2 = 1.2
  const storey = (w: number, d: number, y: number, h: number) => { k.add(block(k, w, h, d), WHITE, { y }); k.add(block(k, w + 0.05, 0.04, d + 0.05), WHITE, { y: y + h * 0.52 }); k.add(block(k, w + 0.09, 0.05, d + 0.09), WHITE, { y: y + h - 0.04 }) }
  storey(W, D, 0, h1); k.add(k.frustum(W + 0.12, D + 0.12, 2.35, 1.9, 0.2), GREEN, { y: h1 }); k.add(k.frustum(W + 0.13, D + 0.13, W - 0.12, D - 0.1, 0.06), SNOW, { y: h1 + 0.005 })
  storey(2.3, 1.85, h1 - 0.02, h2 - h1 + 0.02); k.add(k.frustum(2.42, 1.97, 1.1, 0.9, 0.26), GREEN, { y: h2 }); k.add(k.frustum(2.43, 1.98, 2.2, 1.78, 0.05), SNOW, { y: h2 + 0.004 })
  k.add(block(k, 0.95, 1.42, D + 0.1), WHITE); k.add(k.gable(D + 0.12, 0.2, 1.0), GREEN, { y: 1.42, ry: Math.PI / 2 }); k.add(block(k, 2.75, 1.36, 0.8), WHITE); k.add(k.gable(2.8, 0.18, 0.85), GREEN, { y: 1.36 })
  gable(k, 1.05, 0.56, 0, 1.38, D / 2 + 0.05); k.in({ ry: Math.PI / 2 }, () => gable(k, 0.88, 0.5, 0, 1.32, 1.38)); k.in({ ry: -Math.PI / 2 }, () => gable(k, 0.88, 0.5, 0, 1.32, 1.38))
  // rows of windows and flat pillars, two storeys, on every side
  for (let s = 0; s < 4; s++) k.in({ ry: (s * Math.PI) / 2 }, () => {
    const w = s % 2 ? D : W, z = (s % 2 ? W : D) / 2, n = s % 2 ? 6 : 8
    for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n, mid = s % 2 === 0 && Math.abs(x) < 0.5; if (mid) continue; arched(k, x, 0.09, z, 0.13, 0.24, { hood: s < 2, flat: s > 1 }); arched(k, x, 0.5, z, 0.11, 0.16, { hood: false, flat: true }) }
    for (let i = 0; i <= n; i++) k.add(s < 2 ? front(k, 0.05, h1, 0.05) : k.at(pane(k, rect(-0.025, 0.025, 0, h1)), { z: 0.02 }), WHITE, { x: -w / 2 + (w * i) / n, z: z + 0.02 })
  })
  for (const x of [-0.29, 0.29]) { arched(k, x, 0.62, D / 2 + 0.05, 0.14, 0.32); arched(k, x, 0.1, D / 2 + 0.05, 0.13, 0.26, { hood: false }) }
  arched(k, 0, 0.72, D / 2 + 0.05, 0.17, 0.42)
  // the west door
  k.add(front(k, 0.34, 0.52, 0.07), WHITE, { z: D / 2 + 0.08 }); k.add(pane(k, k.archPoints(0, 0, 0.22, 0.42, 5)), { color: '#FFB24A', emit: 0.5, anim: 'window' }, { z: D / 2 + 0.12 }); k.add(k.gable(0.42, 0.12, 0.1), GREEN, { y: 0.52, z: D / 2 + 0.1 })
  for (let i = 0; i < 3; i++) k.add(block(k, 0.7 - i * 0.1, 0.035, 0.32 - i * 0.09), { color: '#9d9a94', grain: 0.4 }, { y: i * 0.035 - 0.02, z: D / 2 + 0.22 - i * 0.045 })
  // the rounded apses on the east side
  for (const [x, r, h] of [[0, 0.44, 1.3], [-0.95, 0.3, 0.98], [0.95, 0.3, 0.98]] as P3[]) {
    k.add(cull(k, soft(k, [[r, 0], [r, 0.4], [r, h - 0.06], [r * 1.08, h - 0.03], [r * 1.08, h]], 14), (_x, _y, z) => z < 0.05), WHITE, { x, z: -D / 2 }); k.add(k.lathe([[r * 1.12, h], [0.01, h + r * 0.62]], 14), GREEN, { x, z: -D / 2 })
    for (const q of [-0.7, 0, 0.7]) k.add(pane(k, k.archPoints(0, 0, r * 0.3, 0.3, 3)), { color: k.pick(WARM), emit: 0.4, anim: 'window' }, { x: x + Math.sin(q) * (r + 0.006), y: h * 0.5, z: -D / 2 - Math.cos(q) * (r + 0.006), ry: Math.PI - q })
  }
  // the domes: gold in the middle, four around it, then the smaller ones and the two stair towers of the west front
  dome(k, 0, 1.42, -0.1, 0.4, 0.62, true, 10)
  for (const x of [-1, 1]) for (const z of [-1, 1]) dome(k, x * 0.72, h2 + 0.08, z * 0.52 - 0.1, 0.235, 0.52)
  for (const x of [-1, 1]) { dome(k, x * 1.12, 1.36, -0.02, 0.17, 0.34); dome(k, x * 1.42, h1 + 0.03, -0.92, 0.2, 0.46); dome(k, x * 1.38, h1 - 0.02, 0.96, 0.25, 0.56); dome(k, x * 0.55, h1 + 0.2, -1.02, 0.17, 0.4) }
  dome(k, 0, 1.52, 0.82, 0.16, 0.24)
  // floodlights: pools on the walls, small ones on the roof so that gold and green wake up
  for (const [x, z, p] of [[-1.35, 1.72, 1.3], [-0.55, 1.78, 1.25], [0.5, 1.78, 1.25], [1.4, 1.72, 1.3], [2.12, 0.85, 1.3], [2.12, -0.1, 1.2], [2.12, -0.95, 1.2], [-2.1, 0.7, 1.1], [-2.1, -0.6, 1.0], [-0.9, -1.75, 0.9], [0.9, -1.75, 0.9]]) k.lamp(x, 0.07, z, { power: p, reach: 0.78, color: '#ffd3a0' })
  for (const [x, y, z, p] of [[0.5, 1.62, 0.42, 1.5], [-0.5, 1.62, 0.42, 1.5], [0.62, 1.6, -0.62, 1.1], [1.02, 1.22, 0.9, 1.0], [-1.02, 1.22, 0.9, 1.0], [1.72, 1.0, 0.35, 0.9], [1.1, 1.42, 0.42, 0.9], [-1.1, 1.42, 0.42, 0.9]]) k.lamp(x, y, z, { power: p, reach: 0.55, color: '#ffcf8c' })
}

/** Bell tower: four tiers, turquoise between white pillars, arches with bells, gold pear dome. */
function belfry(k: Kit) {
  const T = [[1.24, 1.22], [1.06, 1.06], [0.9, 0.96], [0.72, 0.84]]; let y = 0
  k.add(block(k, 1.42, 0.12, 1.42), { color: '#a9a6a0', grain: 0.4 })
  T.forEach(([w, h], i) => {
    k.in({ y: y + (i ? 0 : 0.1) }, () => {
      k.add(block(k, w * 0.9, h, w * 0.9), TEAL)
      for (let s = 0; s < 4; s++) k.in({ ry: (s * Math.PI) / 2 }, () => {
        const z = w * 0.45, aw = w * (i ? 0.27 : 0.3), ah = h * (i ? 0.6 : 0.62)
        for (const e of [-1, 1]) { k.add(front(k, w * 0.055, h * 0.9, 0.05), WHITE, { x: e * w * 0.415, z: z + 0.025 }); k.add(pane(k, rect(-w * 0.0275, w * 0.0275, 0, h * 0.9)), WHITE, { x: e * w * 0.29, z: z + 0.03 }); for (const q of [0.415, 0.29]) k.add(pane(k, rect(-w * 0.04, w * 0.04, 0, h * 0.06)), WHITE, { x: e * w * q, y: h * 0.8, z: z + 0.06 });  k.add(pane(k, rect(-w * 0.012, w * 0.012, h * 0.2, h * 0.7)), WHITE, { x: e * w * 0.352, z: z + 0.006 }) }
        k.add(front(k, aw * 1.2, ah * 1.08, 0.04), WHITE, { y: h * 0.06, z: z + 0.018 })
        k.add(pane(k, k.archPoints(0, 0, aw, ah, 5)), { color: i === 0 ? '#c9843c' : '#FFB55A', emit: i === 0 ? 0.3 : 0.42, anim: 'window' }, { y: h * 0.08, z: z + 0.042 })
        if (i) { k.add(soft(k, [[aw * 0.3, 0], [aw * 0.24, 0.03], [aw * 0.17, aw * 0.4], [0.0, aw * 0.5]], 6), { color: '#7a5a2c', metal: 0.6 }, { y: h * 0.08 + ah * 0.42, z: z + 0.03 }); k.add(front(k, aw, h * 0.03, 0.03), WHITE, { y: h * 0.16, z: z + 0.045 }) }
        // stucco: small rosettes and a curl above the arch
        for (const [a, b] of [[-0.12, 0.76], [0, 0.8], [0.12, 0.76]]) k.add(pane(k, Array.from({ length: 6 }, (_, j): P2 => [Math.cos(j * 1.047) * w * 0.032, Math.sin(j * 1.047) * w * 0.032])), WHITE, { x: a * w, y: b * h, z: z + 0.008 })
        k.add(cull(k, k.extrude([[-w * 0.2, 0], [w * 0.2, 0], [w * 0.1, w * 0.07], [0, w * 0.12], [-w * 0.1, w * 0.07]], 0.05), (_a, _b, c) => c > -0.5), WHITE, { y: h, z: z + 0.045 })
      })
      k.add(block(k, w * 1.0, 0.05, w * 1.0), WHITE, { y: h * 0.9 }); k.add(block(k, w * 1.1, 0.05, w * 1.1), WHITE, { y: h * 0.94 }); k.add(k.frustum(w * 1.12, w * 1.12, w * 0.92, w * 0.92, 0.06), i % 2 ? GREEN : SNOW, { y: h * 0.985 })
      // lamps stand on the ledge of the tier below
      for (let s = 0; s < 4; s++) { const a = (s * Math.PI) / 2, r = w * 0.45 + (i ? 0.2 : 0.42); k.lamp(Math.sin(a) * r, i ? 0.05 : -0.02, Math.cos(a) * r, { power: i ? 1.15 : 1.5, reach: i ? 0.55 : 0.8, color: '#ffdcb0' }); if (i && s < 2) k.lamp(Math.sin(a + 0.785) * r * 1.25, 0.05, Math.cos(a + 0.785) * r * 1.25, { power: 0.8, reach: 0.5, color: '#ffdcb0' }) }
    })
    y += h + (i ? 0 : 0.1)
  })
  k.in({ y: y + 0.03 }, () => {
    const R = 0.36
    k.add(soft(k, [[R * 0.95, 0], [R * 1.08, 0.1], [R * 1.1, 0.22], [R * 1.0, 0.36], [R * 0.78, 0.48], [R * 0.5, 0.57], [R * 0.32, 0.64], [R * 0.25, 0.72]], 24), GOLD)
    k.add(soft(k, [[R * 0.28, 0.7], [R * 0.24, 0.74], [R * 0.24, 0.88], [R * 0.36, 0.9], [R * 0.4, 0.97], [R * 0.3, 1.05], [R * 0.1, 1.12], [0.01, 1.2]], 12), GOLD)
    k.add(k.box(0.016, 0.24, 0.016, 0), GOLD, { y: 1.18 }); k.add(k.box(0.12, 0.016, 0.016, 0), GOLD, { y: 1.32 })
    for (let i = 0; i < 4; i++) k.lamp(Math.sin(i * 1.571 + 0.78) * 0.52, 0.03, Math.cos(i * 1.571 + 0.78) * 0.52, { power: 1.1, reach: 0.5, color: '#ffcf8c' })
  })
}
