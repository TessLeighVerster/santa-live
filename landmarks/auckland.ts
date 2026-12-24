import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Auckland from the water, looking south on a summer night: the Sky Tower (328 m) on its eight legs above the city, the old Ferry
// Building and the wharves in front, the Harbour Bridge to the west, and pohutukawa trees in red flower on the near shore.
export const meta = { viewFrom: 12, height: 6.4, radius: 4.5 }
export const bakeOptions = { fine: 0.3, coarse: 1.5 }

const WARM = ['#FFC070', '#FFD9A0', '#FFB24A', '#FFE3B8'], COOL = ['#cfe6ff', '#e8f0ff'], CONCRETE = { color: '#c3c4c0', grain: 0.3, vary: 0.03 }, STEEL = { color: '#c9d2d8', grain: 0.1, metal: 0.3, vary: 0.03 }
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const lin = (h: string): P3 => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as P3
const block = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y) => y > -0.5)
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
/** Turned shape with one shared normal per point; repeat a point to keep an edge sharp. */
const soft = (k: Kit, o: P2[], seg: number): Geo => {
  const P: P3[] = [], N: P3[] = [], same = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6
  const n = o.map((c, i): P2 => { const a = i && !same(o[i - 1], c) ? o[i - 1] : c, b = i < o.length - 1 && !same(o[i + 1], c) ? o[i + 1] : c, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] })
  for (let i = 0; i < seg; i++) for (let j = 0; j < o.length - 1; j++) for (const [q, m] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const a = ((q % seg) / seg) * 6.283185, s = Math.sin(a), c = Math.cos(a); P.push([s * o[m][0], o[m][1], c * o[m][0]]); N.push([s * n[m][0], n[m][1], c * n[m][0]]) }
  const g = k.soup(P), t = g.getAttribute('normal'); N.forEach((v, i) => t.setXYZ(i, ...v)); return g
}

export function build(k: Kit) { k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k)) }

const TX = 0, TZ = -0.75 // the tower
function scene(k: Kit) {
  const shore = (x: number) => 0.92 + 0.1 * Math.sin(x * 1.9) - 0.35 * smooth(2.0, 3.8, Math.abs(x))
  const near = (x: number, z: number) => Math.min(Math.hypot((x + 2.35) / 1.5, (z - 3.15) / 0.78), Math.hypot((x - 2.55) / 1.05, (z - 3.2) / 0.62)) + 0.1 * k.noise(x * 2.2, z * 2.2)
  const land = (x: number, z: number) => {
    const n = k.fbm(x * 1.3, z * 1.3, 3), cone = 0.75 * Math.exp(-(((x + 1.9) / 0.75) ** 2) - ((z + 3.0) / 0.6) ** 2) + 0.4 * Math.exp(-(((x - 2.4) / 0.8) ** 2) - ((z + 2.9) / 0.6) ** 2)
    return Math.max(lerp(-0.2, 0.15 + cone + 0.03 * n, smooth(0.06, -0.06, z - shore(x))), lerp(-0.2, 0.42 + 0.1 * n, smooth(1.04, 0.66, near(x, z))))
  }
  const G = (x: number, z: number) => { const r = Math.hypot(x, z) / 4.5; return land(x, z) * smooth(1, 0.8, r) - 0.16 * smooth(0.8, 1, r) }
  k.island({ radius: 4.5, rings: 30, height: land, grain: 0.7, moss: 0.25, color: (x, z, y, steep) => {
    const n = 0.5 + 0.5 * k.noise(x * 2.2, z * 2.2), green = mix('#4a6a3c', '#66803f', n)
    let c = z > 1.8 ? mix(green, '#a5835a', smooth(0.7, 1.4, steep)) : z < -2.3 || y > 0.3 ? green : mix('#6b6a68', '#807a70', n)
    if (z > 1.8 && Math.hypot(x + 2.15, z - 2.95) < 0.8) c = mix(c, '#a8303a', 0.6 * smooth(0, 0.35, k.noise(x * 9, z * 9) + 0.15)) // fallen red stamens under the tree
    return mix(c, '#14252c', 0.9 * smooth(3.9, 4.45, Math.hypot(x, z)))
  } })
  const sea = k.sea(4.42, 0.05, 40), sp = sea.getAttribute('position'), wet: P3[] = []
  for (let i = 0; i < sp.count; i += 3) { const t = [i, i + 1, i + 2].map((j): P3 => [sp.getX(j), sp.getY(j), sp.getZ(j)]); if (t.some(p => p[2] > 0.4 && G(p[0], p[2]) < 0.08)) wet.push(...t) }
  k.water(k.soup(wet), { color: '#0c4760', foam: 0.03 })
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 12 }) // they hold the four mirror places in the water, so that the harbour stays blue
  const glint = (x: number, z: number, w: number, c: string, e: number) => { if (G(x, z) > 0.03 || Math.hypot(x, z) > 4.1) return; const d = k.rnd(0.01, 0.022); k.add(k.soup([[x - w / 2, 0.057, z], [x - w / 2, 0.057, z + d], [x + w / 2, 0.057, z + d], [x - w / 2, 0.057, z], [x + w / 2, 0.057, z + d], [x + w / 2, 0.057, z]]), { color: c, emit: e, anim: 'twinkle', vary: 0 }) }
  for (let i = 0; i < 26; i++) { const z = 1.35 + i * 0.105; glint(TX + k.rnd(-0.05, 0.05), z, 0.3 * k.rnd(0.5, 1.2), i > 15 ? '#5fd0c8' : '#f0c07a', k.pick([0.1, 0.14, 0.2])) }
  for (let i = 0; i < 110; i++) { const x = k.rnd(-3.2, 3.2); glint(x, shore(x) + 0.12 + k.rnd() ** 1.7 * 1.6, k.rnd(0.05, 0.16), k.pick(['#e09a4c', '#f0b56a', '#9fc6de']), k.pick([0.08, 0.13, 0.18])) }

  tower(k)

  // ---------- the city round it, lower towards the water
  const glow = (c: string, e: number) => ({ color: c, emit: e, anim: 'window' as const, vary: 0 })
  const block2 = (x: number, z: number, w: number, d: number, h: number, kind: number) => k.in({ x, y: 0.1, z, ry: k.rnd(-0.22, 0.22) }, () => {
    const col = k.pick(['#74869a', '#8f8a84', '#5f7a8c', '#a3937e', '#7f8f98']), m = { color: col, grain: 0.15, metal: 0.25, vary: 0.08 }
    if (kind === 1) k.add(k.cyl(w * 0.5, w * 0.5, h, 10), m); else k.add(block(k, w, h, d), m)
    if (kind === 2) k.add(k.frustum(w, d, w * 0.15, d * 0.15, 0.2), m, { y: h }); if (kind === 3) { k.add(block(k, w * 0.6, h * 0.16, d * 0.6), m, { y: h }); k.add(k.cyl(0.004, 0.01, 0.28, 4, true), STEEL, { y: h * 1.16 }) }
    if (kind === 4) { k.add(cull(k, k.at(k.torus(w * 0.62, 0.022, 18), { rx: Math.PI / 2 }), () => true), { color: '#e8e2d2', emit: 0.2 }, { y: h + 0.13, rx: 0.12 }); for (const s of [-1, 1]) k.add(k.box(0.02, 0.16, 0.02, 0), STEEL, { x: s * w * 0.4, y: h }) } // the halo of the Vero Centre
    const f = Math.floor((h - 0.05) / 0.09)
    for (let s = 0; s < 4; s++) for (let i = 0; i < f; i++) for (let j = 0; j < 3; j++) if (k.rnd() < (s === 0 ? 0.42 : 0.2)) { const a = kind === 1 ? (s + (j - 1) / 3) * 1.5708 : s * 1.5708, D = kind === 1 ? w * 0.49 : (s % 2 ? w : d) / 2, W = s % 2 ? d : w, u = kind === 1 ? 0 : (j - 1) * W * 0.3, q = W * 0.11; k.in({ ry: a }, () => k.add(pane(k, rect(u - q, u + q, 0, 0.036)), glow(k.pick(k.rnd() < 0.7 ? WARM : COOL), k.pick([0.22, 0.36, 0.55])), { y: 0.05 + i * 0.09, z: D + 0.01 })) }
  })
  const list: [number, number, number, number, number, number][] = [
    [-0.85, -0.35, 0.4, 0.36, 1.25, 3], [-1.45, -0.6, 0.42, 0.38, 1.75, 0], [-2.05, -0.3, 0.4, 0.4, 2.05, 4], [-2.6, -0.65, 0.38, 0.36, 1.2, 2], [-3.1, -0.2, 0.36, 0.34, 0.8, 0], [-1.1, -1.4, 0.4, 0.36, 1.5, 1], [-1.8, -1.45, 0.42, 0.36, 1.3, 0], [-2.55, -1.6, 0.4, 0.36, 0.85, 3],
    [0.85, -0.3, 0.4, 0.38, 1.05, 0], [1.4, -0.7, 0.38, 0.38, 1.6, 1], [1.95, -0.35, 0.4, 0.36, 1.3, 2], [2.5, -0.75, 0.38, 0.36, 1.0, 0], [3.05, -0.3, 0.36, 0.34, 0.65, 3], [1.0, -1.5, 0.4, 0.38, 1.25, 3], [1.75, -1.6, 0.38, 0.36, 0.95, 0], [0.1, -1.95, 0.42, 0.36, 1.1, 0], [-0.75, -2.35, 0.4, 0.34, 0.7, 2], [0.95, -2.45, 0.38, 0.34, 0.65, 0],
    [-0.5, 0.2, 0.34, 0.28, 0.6, 0], [-1.15, 0.22, 0.36, 0.3, 0.75, 0], [-1.75, 0.3, 0.32, 0.28, 0.5, 2], [-2.4, 0.2, 0.36, 0.28, 0.6, 0], [1.75, 0.25, 0.34, 0.28, 0.55, 0], [2.3, 0.2, 0.32, 0.26, 0.65, 1]]
  for (const [x, z, w, d, h, t] of list) block2(x, z, w, d, h, t)
  for (const [x, z] of [[-2.3, 0.62], [-1.45, 0.66], [-0.75, 0.66], [2.05, 0.66], [-1.75, -0.98], [1.6, -1.1], [-0.4, -2.0], [2.75, 0.2], [-2.9, 0.35]]) k.lamp(x, 0.28, z, { power: 0.95, reach: 0.6, color: '#ffc27a' })

  // ---------- the Ferry Building: warm brick, arches, clock tower
  k.in({ x: 0.92, y: 0.12, z: 0.66, ry: -0.05 }, () => {
    const brick = { color: '#b5673f', grain: 0.45, vary: 0.04 }, stone = { color: '#cbb795', grain: 0.4, vary: 0.03 }
    k.add(block(k, 1.12, 0.42, 0.3), brick); k.add(block(k, 1.15, 0.03, 0.33), stone, { y: 0.14 }); k.add(block(k, 1.16, 0.035, 0.34), stone, { y: 0.4 }); for (const x of [-0.5, 0.5]) { k.add(block(k, 0.17, 0.5, 0.33), brick, { x }); k.add(k.frustum(0.19, 0.35, 0.02, 0.12, 0.1), { color: '#7d4a3a' }, { x, y: 0.5 }) }
    for (let i = 0; i < 9; i++) { const x = -0.44 + i * 0.11; k.add(pane(k, k.archPoints(0, 0, 0.066, 0.12, 3)), glow('#FFB24A', 0.5), { x, y: 0.01, z: 0.153 }); if (k.rnd() < 0.85) k.add(pane(k, k.archPoints(0, 0, 0.05, 0.17, 3)), glow(k.pick(WARM), k.pick([0.28, 0.42])), { x, y: 0.19, z: 0.153 }) }
    k.add(block(k, 0.2, 0.78, 0.2), brick, { z: 0.02 }); k.add(block(k, 0.23, 0.03, 0.23), stone, { y: 0.74, z: 0.02 }); k.add(soft(k, [[0.09, 0], [0.095, 0.05], [0.08, 0.1], [0.045, 0.14], [0.02, 0.16], [0.018, 0.22], [0, 0.26]], 10), { color: '#6f8f80', grain: 0.2, metal: 0.2 }, { y: 0.77, z: 0.02 })
    for (const a of [0, 1.5708, -1.5708]) k.in({ z: 0.02, ry: a }, () => { k.add(pane(k, Array.from({ length: 10 }, (_, i): P2 => [Math.cos(i * 0.6283) * 0.062, Math.sin(i * 0.6283) * 0.062])), { color: '#ffe9c0', emit: 0.42 }, { y: 0.64, z: 0.103 }); k.add(pane(k, rect(-0.004, 0.004, 0, 0.045)), '#2a221c', { y: 0.64, z: 0.106 }); k.add(pane(k, rect(0, 0.034, -0.004, 0.004)), '#2a221c', { y: 0.64, z: 0.106 }) })
    for (const x of [-0.42, -0.14, 0.14, 0.42]) k.lamp(x, 0.05, 0.42, { power: 1.25, reach: 0.5, color: '#ffc27a' }); k.lamp(0.15, 0.5, 0.25, { power: 0.6, reach: 0.35, color: '#ffc27a' })
  })
  // wharves on piles, with lanterns
  for (const [x, l, w] of [[0.92, 0.72, 0.2], [-0.35, 0.95, 0.24], [-1.55, 0.85, 0.22]]) { const z = 0.95 + l / 2; k.add(k.box(w, 0.045, l, 0), { color: '#8a7358', grain: 0.6 }, { x, y: 0.13, z }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add(k.cyl(0.014, 0.014, 0.16, 4, true), '#5c4a38', { x: x + s * w * 0.42, y: -0.02, z: z - l / 2 + 0.12 + (i * (l - 0.2)) / 3 }); k.lantern(x + w * 0.35, z + l * 0.42, { y: 0.17, h: 0.17, power: 0.55 }); k.lantern(x - w * 0.35, z - l * 0.1, { y: 0.17, h: 0.17, power: 0.55 }) }

  // ---------- yachts at their moorings, and a lit ferry
  const yacht = (x: number, z: number, s: number, a: number, sail: boolean) => k.in({ x, y: 0.04, z, s, ry: a }, () => {
    const bob = 'bobbing' as const
    k.add(cull(k, k.hull([1, -1].flatMap((q): P3[] => [[-0.24, 0.07, 0.05 * q], [-0.05, 0.065, 0.075 * q], [0.12, 0.075, 0.05 * q], [0.3, 0.095, 0], [-0.2, 0, 0.03 * q], [0.18, 0, 0]])), (_x, y) => y > -0.9), { color: '#d5d8d6', grain: 0.1, anim: bob }); k.add(k.frustum(0.2, 0.08, 0.13, 0.05, 0.045), { color: '#b9a27c', anim: bob }, { x: -0.02, y: 0.07 })
    k.add(k.cyl(0.004, 0.007, 0.82, 4, true), { color: '#dfe3e4', anim: bob }, { x: 0.04, y: 0.07 }); k.add(k.bar([0.04, 0.17, 0], [-0.24, 0.165, 0], 0.006, 4), { color: '#dfe3e4', anim: bob })
    if (sail) { k.add(k.soup([[0.03, 0.18, 0], [-0.24, 0.18, 0.03], [0.035, 0.86, 0], [0.05, 0.12, 0], [0.29, 0.11, 0.01], [0.045, 0.8, 0]]), { color: '#d9dfe0', grain: 0.1, anim: bob }) }
    k.add(k.hull([[0.04, 0.92, 0.014], [0.04, 0.92, -0.014], [0.054, 0.92, 0], [0.026, 0.92, 0], [0.04, 0.94, 0], [0.04, 0.9, 0]]), { color: '#FFE3B8', emit: 0.9, anim: bob }); k.add(pane(k, rect(-0.07, 0.04, 0, 0.02)), { color: '#FFC070', emit: 0.55, anim: bob }, { y: 0.082, z: 0.045 }); k.lamp(-0.02, 0.2, 0.16, { power: 0.45, reach: 0.4 })
  })
  for (const [x, z, s, a, t] of [[-0.75, 1.5, 0.8, 0.3, 0], [-1.05, 1.75, 0.85, 0.15, 0], [-2.05, 1.45, 0.75, -0.2, 0], [0.45, 2.55, 1.15, 0.5, 1], [-0.75, 2.75, 0.95, -2.7, 1], [1.6, 2.15, 0.85, 2.9, 1]]) yacht(x, z, s, a, t > 0)
  k.in({ x: 1.42, y: 0.04, z: 1.5, ry: -0.25 }, () => { const bob = 'bobbing' as const; for (const s of [-1, 1]) k.add(k.box(0.56, 0.07, 0.07, 0), { color: '#33586e', anim: bob }, { z: s * 0.09 }); k.add(k.box(0.52, 0.09, 0.22, 0), { color: '#d9dcdb', anim: bob }, { y: 0.07 }); k.add(k.box(0.3, 0.07, 0.18, 0), { color: '#d9dcdb', anim: bob }, { x: -0.05, y: 0.16 }); for (let i = 0; i < 6; i++) k.add(pane(k, rect(-0.028, 0.028, 0, 0.04)), { color: '#FFD9A0', emit: 0.6, anim: bob }, { x: -0.2 + i * 0.08, y: 0.095, z: 0.112 }); for (let i = 0; i < 3; i++) k.add(pane(k, rect(-0.028, 0.028, 0, 0.034)), { color: '#FFD9A0', emit: 0.5, anim: bob }, { x: -0.14 + i * 0.09, y: 0.18, z: 0.092 }); k.lamp(0, 0.14, 0.32, { power: 0.6, reach: 0.4 }) })

  bridge(k, [2.3, 0.78], [4.1, 1.72])

  // ---------- the near shore: pohutukawa in flower, a bench, lanterns
  pohutukawa(k, -2.2, G(-2.2, 3.0) - 0.04, 2.95, 1.0, true); pohutukawa(k, -3.0, G(-3.0, 2.72) - 0.03, 2.72, 0.5); pohutukawa(k, 2.3, G(2.3, 3.25) - 0.03, 3.25, 0.5); pohutukawa(k, -1.25, G(-1.25, 3.4) - 0.03, 3.4, 0.4)
  for (const [x, s] of [[-2.75, 0.34], [-0.05, 0.3], [1.72, 0.32]]) pohutukawa(k, x, 0.12, shore(x) - 0.16, s)
  k.in({ x: -1.42, y: G(-1.42, 2.95) - 0.01, z: 2.95, ry: Math.PI + 0.3 }, () => { k.add(block(k, 0.26, 0.018, 0.08), '#8a5f3a', { y: 0.075 }); k.add(block(k, 0.26, 0.07, 0.014), '#8a5f3a', { y: 0.105, z: -0.045 }); for (const s of [-1, 1]) k.add(block(k, 0.016, 0.08, 0.07), '#33383c', { x: s * 0.1 }) })
  k.lantern(-1.68, 3.12, { y: G(-1.68, 3.12) - 0.02, h: 0.42, power: 1.2 }); k.lantern(2.0, 3.12, { y: Math.max(0.1, G(2.0, 3.12)) - 0.02, h: 0.34, power: 0.9 }); k.lantern(-2.62, 3.25, { y: G(-2.62, 3.25) - 0.02, h: 0.4, power: 1.0 })
  // flax, tree ferns and grass on the headlands, small trees along the waterfront, bush on the old cones
  const fern = ['#3f7040', '#5a8040', '#2f5f38', '#7a8a48'], at = (x: number, z: number, s: number): [number, number, number, number] | null => { const y = G(x, z); return y < 0.09 || Math.hypot(x, z) > 4.05 ? null : [x, z, y - 0.03, s] }
  k.foliage(150, () => { const w = k.rnd() < 0.62, x = w ? k.rnd(-3.5, -1.0) : k.rnd(1.7, 3.4), z = k.rnd(2.5, 3.8); return k.noise(x * 2.6, z * 2.6) < -0.3 ? null : at(x, z, k.rnd(0.1, 0.22)) }, { kinds: ['tuft', 'fern', 'bush', 'flower'], leaf: fern, blossom: ['#d8303a', '#e8b04a', '#e9e2d4'] })
  k.foliage(70, () => { const x = k.rnd(-3.3, 3.3); return Math.abs(x - 0.95) < 0.62 ? null : at(x, shore(x) - k.rnd(0.12, 0.34), k.rnd(0.12, 0.2)) }, { kinds: ['tree', 'bush', 'bush'], leaf: fern })
  k.foliage(80, () => at(k.rnd(-3.2, 3.2), k.rnd(-3.7, -2.4), k.rnd(0.15, 0.3)), { kinds: ['tree', 'bush', 'fern'], leaf: fern })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.22) }
}

function tower(k: Kit) {
  k.in({ x: TX, y: 0.12, z: TZ }, () => {
    // the hall it stands in
    k.add(block(k, 1.15, 0.34, 0.95), { color: '#a89880', grain: 0.4 }); k.add(block(k, 0.95, 0.12, 0.78), { color: '#b8a88e', grain: 0.4 }, { y: 0.34 })
    for (let i = 0; i < 7; i++) k.add(pane(k, rect(-0.05, 0.05, 0, 0.13)), { color: k.pick(WARM), emit: 0.45, anim: 'window', vary: 0 }, { x: -0.45 + i * 0.15, y: 0.1, z: 0.482 })
    // eight legs and the collar
    k.ring(8, 0, () => k.add(k.bar([0, 0.4, 0.44], [0, 1.1, 0.19], 0.036, 5), CONCRETE)); k.add(soft(k, [[0.19, 1.0], [0.25, 1.05], [0.25, 1.05], [0.25, 1.16], [0.25, 1.16], [0.19, 1.2]], 20), CONCRETE)
    // shaft, with the dark glass of the lifts running up it
    const r = (y: number) => 0.205 - 0.035 * smooth(0.4, 3.5, y)
    k.add(soft(k, [0.4, 0.95, 1.3, 1.65, 2.0, 2.35, 2.7, 3.05, 3.3, 3.5].map((y): P2 => [r(y), y]), 20), CONCRETE)
    k.ring(3, 0, () => { for (let i = 0; i < 6; i++) { const a = 1.25 + i * 0.36, b = a + 0.33; k.add(k.soup([[-0.032, a, r(a) + 0.006], [0.032, a, r(a) + 0.006], [0.032, b, r(b) + 0.006], [-0.032, a, r(a) + 0.006], [0.032, b, r(b) + 0.006], [-0.032, b, r(b) + 0.006]]), { color: '#4d6d7d', metal: 0.5, grain: 0.05 }); k.add(k.soup([[-0.006, a, r(a) + 0.009], [0.006, a, r(a) + 0.009], [0.006, b, r(b) + 0.009], [-0.006, a, r(a) + 0.009], [0.006, b, r(b) + 0.009], [-0.006, b, r(b) + 0.009]]), { color: '#bfe9e2', emit: 0.3 }) } }, 0.35, 0.35 + Math.PI * 2)
    // the pod: flares out, stacked rings of glass, then steps in again
    const ring = (r0: number, r1: number, y: number, h: number, m: object) => k.add(soft(k, [[r0, y], [r1, y + h]], 28), { ...STEEL, ...m })
    k.add(soft(k, [[r(3.4), 3.3], [0.24, 3.42], [0.38, 3.58], [0.5, 3.66], [0.5, 3.66], [0.56, 3.7]], 28), CONCRETE)
    const lit = (e: number, c = '#FFC878') => ({ color: c, emit: e, anim: 'none', vary: 0, metal: 0 })
    ring(0.555, 0.585, 3.7, 0.085, lit(0.4)); ring(0.6, 0.6, 3.785, 0.035, {}); ring(0.585, 0.57, 3.82, 0.085, lit(0.32, '#FFD9A0')); k.add(soft(k, [[0.6, 3.905], [0.6, 3.94], [0.6, 3.94], [0.47, 3.97]], 28), STEEL)
    ring(0.46, 0.45, 3.96, 0.08, lit(0.36)); k.add(soft(k, [[0.485, 4.04], [0.485, 4.07], [0.485, 4.07], [0.33, 4.12], [0.24, 4.2], [0.21, 4.36]], 28), STEEL)
    k.ring(14, 0.586, () => k.add(pane(k, rect(-0.006, 0.006, 0, 0.205)), STEEL, { y: 3.7, z: 0.008 }))
    // the Sky Pod above, then the mast in steps
    k.add(soft(k, [[0.2, 4.36], [0.31, 4.44], [0.31, 4.44]], 24), STEEL); ring(0.305, 0.3, 4.44, 0.07, lit(0.42)); k.add(soft(k, [[0.32, 4.51], [0.32, 4.535], [0.32, 4.535], [0.15, 4.6], [0.13, 4.7]], 24), STEEL)
    k.add(soft(k, [[0.13, 4.68], [0.12, 5.0], [0.12, 5.08], [0.12, 5.08], [0.085, 5.1], [0.08, 5.35], [0.08, 5.5], [0.08, 5.5], [0.052, 5.52], [0.046, 5.72], [0.044, 5.86], [0.044, 5.86], [0.024, 5.88], [0.02, 6.1], [0.006, 6.3]], 12), { color: '#d2d6d6', grain: 0.1, metal: 0.15 })
    for (const [y, q] of [[4.84, 0.17], [5.08, 0.15], [5.5, 0.11], [5.86, 0.07]]) k.add(k.cyl(q, q, 0.022, 14), STEEL, { y })
    k.add(k.sphere(0.022, 6, 5), { color: '#ff5a48', emit: 0.9, anim: 'beacon' }, { y: 6.28 })
    // light: gold at the foot, turquoise of the harbour higher up and under the pod, gold again on the mast
    for (let i = 0; i < 4; i++) {
      const a = 0.4 + i * 1.5708, S = Math.sin(a), C = Math.cos(a)
      k.lamp(S * 0.55, 0.62, C * 0.55, { power: 2.0, reach: 0.7, color: '#ffcf90' }); k.lamp(S * 0.42, 1.32, C * 0.42, { power: 1.7, reach: 0.6, color: '#ffd9a4' })
      k.lamp(S * 0.42, 2.35, C * 0.42, { power: 1.5, reach: 0.62, color: '#58d8cc' }); k.lamp(S * 0.5, 3.2, C * 0.5, { power: 1.9, reach: 0.55, color: '#4fd6cf' })
      k.lamp(S * 0.5, 4.22, C * 0.5, { power: 1.1, reach: 0.42, color: '#ffd9a4' }); if (i % 2 === 0) { k.lamp(S * 0.32, 4.62, C * 0.32, { power: 1.2, reach: 0.45, color: '#ffd9a4' }); k.lamp(-S * 0.24, 5.14, -C * 0.24, { power: 0.9, reach: 0.4, color: '#58d8cc' }) }
    }
    for (const [x, y, z, c] of [[0.17, 5.56, 0.12, '#ffd9a4'], [-0.17, 5.56, 0.1, '#ffd9a4'], [0.12, 5.93, 0.1, '#58d8cc'], [-0.12, 5.93, 0.08, '#58d8cc']] as [number, number, number, string][]) k.lamp(x, y, z, { power: 1.0, reach: 0.34, color: c })
    k.lamp(0.0, 0.14, 0.78, { power: 1.2, reach: 0.55 })
  })
}

/** Harbour Bridge: a steel arch over the shipping channel, with strings of light. */
function bridge(k: Kit, A: P2, B: P2) {
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), S = { color: '#93a3ac', grain: 0.2, metal: 0.3, vary: 0.04 }, D = 0.44
  k.in({ x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, ry: -Math.atan2(B[1] - A[1], B[0] - A[0]) }, () => {
    k.add(k.box(len + 0.5, 0.035, 0.16, 0), { color: '#6f7a80', grain: 0.4 }, { y: D })
    for (const x of [-0.5, -0.29, 0.29, 0.5]) k.add(k.box(0.06, D + 0.1, 0.16, 0), { color: '#a9a398', grain: 0.5 }, { x: x * len, y: -0.1 })
    const n = 8, L = len * 0.58, top = (t: number) => D + 0.4 * (1 - (2 * t - 1) ** 2) * 1.0, bot = (t: number) => D - 0.12 + 0.28 * (1 - (2 * t - 1) ** 2)
    for (const z of [-0.08, 0.08]) for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, x = (t - 0.5) * L, X = (u - 0.5) * L; k.add(k.bar([x, top(t), z], [X, top(u), z], 0.012, 3), S); k.add(k.bar([x, bot(t), z], [X, bot(u), z], 0.012, 3), S); k.add(k.bar([x, i % 2 ? top(t) : bot(t), z], [X, i % 2 ? bot(u) : top(u), z], 0.007, 3), S) }
    const bead = (x: number, y: number, z: number, c: string) => k.add(k.soup([[x - 0.016, y - 0.012, z], [x + 0.016, y - 0.012, z], [x, y + 0.02, z]]), { color: c, emit: 0.85, anim: 'twinkle', vary: 0 })
    for (const z of [-0.1, 0.1]) { for (let i = 0; i <= 16; i++) bead((i / 16 - 0.5) * L, top(i / 16) + 0.02, z, i % 2 ? '#7fe0d4' : '#FFE3B8'); for (let i = 0; i < 18; i++) bead((i / 17 - 0.5) * (len + 0.4), D + 0.045, z, '#FFC070') }
    for (const x of [-0.25, 0, 0.25]) k.lamp(x * len, D + 0.1, -0.25, { power: 0.9, reach: 0.55, color: '#ffd9a4' }); for (const x of [-0.29, 0.29]) k.lamp(x * len, 0.14, -0.24, { power: 0.8, reach: 0.45, color: '#7fe0d4' })
  })
}

/** Pohutukawa: several leaning trunks, a wide dome of grey-green leaves, brushes of red flowers on the outside. */
function pohutukawa(k: Kit, x: number, y: number, z: number, s: number, big = false) {
  k.in({ x, y, z, s, ry: big ? 0 : k.rnd(6) }, () => {
    const bark = { color: '#6e5a4a', grain: 0.9, vary: 0.05 }, T = big ? 5 : 3
    for (let i = 0; i < T; i++) { const a = i * (6.283 / T) + 0.4, q = k.rnd(0.35, 0.55); k.add(k.tube([[Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05], [Math.sin(a) * q * 0.45, 0.32, Math.cos(a) * q * 0.45], [Math.sin(a + 0.3) * q, 0.78, Math.cos(a + 0.3) * q]], 0.045, 4, true, big ? 5 : 3), bark) }
    const puffs: [number, number, number, number][] = big ? [[0, 1.12, 0, 0.42], [0.5, 0.88, 0.12, 0.34], [-0.52, 0.86, 0.08, 0.34], [0.1, 0.86, 0.5, 0.34], [-0.1, 0.88, -0.5, 0.33], [0.4, 0.92, -0.36, 0.3], [-0.4, 0.94, 0.42, 0.3], [0.44, 0.84, 0.44, 0.26], [-0.42, 0.9, -0.36, 0.28]] : [[0, 1.0, 0, 0.44], [0.4, 0.82, 0.16, 0.36], [-0.36, 0.8, 0.22, 0.36], [0.02, 0.82, -0.4, 0.36]]
    for (const [a, b, c, R] of puffs) {
      const g = k.sphere(1, big ? 11 : 8, big ? 8 : 5), p = g.getAttribute('position'), o = k.rnd(90)
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) - 1, w = p.getZ(i), f = 1 + 0.36 * k.noise(u * 1.9 + o, v * 1.9, w * 1.9); p.setXYZ(i, u * f * R, v * f * R * 0.8, w * f * R) }
      g.computeVertexNormals()
      // paint: red where the flowers crowd, on the sunny outside and top, leaves showing between
      const paint = p.clone(), green = lin(k.pick(['#4f6b4a', '#43603f', '#5a7450'])), red = lin(k.pick(['#c22a32', '#b32430', '#cc3438']))
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / R, v = p.getY(i) / R, w = p.getZ(i) / R, m = smooth(-0.08, 0.16, 0.4 * v + 0.62 * k.noise(u * 3.6 + o, v * 3.6, w * 3.6) - 0.03); paint.setXYZ(i, lerp(green[0], red[0], m), lerp(green[1], red[1], m), lerp(green[2], red[2], m)) }
      g.setAttribute('color', paint); k.add(g, { color: '#ffffff', grain: 1, anim: 'sway', vary: 0.08 }, { x: a, y: b, z: c })
      // flowers: little open brushes of three crossed petals, more of them on top
      const n = big ? 12 : 4, l: P3[] = []
      for (let i = 0; i < n; i++) { const h = 1 - 1.25 * ((i + 0.5) / n), t = i * 2.4 + o, q = Math.sqrt(Math.max(0, 1 - h * h)), nx = Math.cos(t) * q, nz = Math.sin(t) * q, e = 1.04 + k.rnd(0.1), C: P3 = [nx * R * e, h * R * 0.8 * e, nz * R * e], d = (big ? 0.062 : 0.095) * k.rnd(0.75, 1.25); for (let j = 0; j < 3; j++) { const w = t + j * 2.0944, X = Math.cos(w) * d, Z = Math.sin(w) * d; l.push([C[0] - Z * 0.55, C[1] + d * 0.25, C[2] + X * 0.55], [C[0] + X, C[1] + d * 0.55, C[2] + Z], [C[0] + Z * 0.55 + X * 0.2, C[1] + d * 0.1, C[2] - X * 0.55]) } }
      k.add(k.soup(l), { color: k.pick(['#d02a34', '#c4242f', '#dc3a3c']), grain: 0.15, anim: 'sway' }, { x: a, y: b, z: c })
    }
    if (big) { k.lamp(0.25, 0.35, 0.5, { power: 1.3, reach: 0.75, color: '#ffc27a' }); k.lamp(-0.5, 0.35, 0.55, { power: 1.0, reach: 0.7, color: '#ffc27a' }); k.lamp(0.85, 0.95, 0.75, { power: 0.9, reach: 0.7, color: '#ffc27a' }) } else k.lamp(0.3, 0.3, 0.75, { power: 0.9 / Math.max(0.5, s) * 0.7, reach: 0.8, color: '#ffc27a' })
  })
}
