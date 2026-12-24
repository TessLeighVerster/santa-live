import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The Sagrada Família from the north-east, across the pond in Plaça de Gaudí: the Nativity façade with its three porches and four bell
// towers, the Passion towers behind, four Evangelists round the Tower of Jesus (172.5 m, topped out in February 2026), and Mary with her
// star over the apse on the right. Fourteen towers: the four of the Glory façade, on the left, are not built yet.
export const meta = { viewFrom: 45, height: 6.4, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.36, coarse: 1.7 }

const OLD = { color: '#b8976c', grain: 0.8, vary: 0.05 }, NEW = { color: '#cbb48c', grain: 0.45, vary: 0.04 }, WARM = ['#FFB24A', '#FFC878', '#FFD9A0']
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const block = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y) => y > -0.5)
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const point = (w: number, h: number): P2[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.55], [w * 0.3, h * 0.8], [0, h], [-w * 0.3, h * 0.8], [-w / 2, h * 0.55]]
/** Turned shape with one shared normal per point. flute > 0 pushes every other rib outwards. */
const soft = (k: Kit, o: P2[], seg: number, flute = 0): Geo => {
  const P: P3[] = [], N: P3[] = [], n = o.map((_, i): P2 => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] })
  for (let i = 0; i < seg; i++) for (let j = 0; j < o.length - 1; j++) for (const [q, m] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const e = q % seg, a = (e / seg) * 6.283185, s = Math.sin(a), c = Math.cos(a), r = o[m][0] * (1 + (e % 2 ? -flute : flute)); P.push([s * r, o[m][1], c * r]); N.push([s * n[m][0], n[m][1], c * n[m][0]]) }
  const g = k.soup(P), t = g.getAttribute('normal'); N.forEach((v, i) => t.setXYZ(i, ...v)); return g
}

export function build(k: Kit) { k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k)) }

function scene(k: Kit) {
  const pond = (x: number, z: number) => Math.hypot(x / 1.55, (z - 3.02) / 0.62) + 0.07 * Math.sin(x * 4)
  k.island({ radius: 4.5, rings: 21, height: (x, z) => 0.12 - 0.3 * smooth(1.08, 0.9, pond(x, z)) + 0.012 * k.noise(x * 2, z * 2), grain: 0.55, moss: 0.1, color: (x, z) => {
    const park = z > 2.0 && Math.abs(x) < 3.0, n = 0.5 + 0.5 * k.noise(x * 2, z * 2)
    const c = park ? (pond(x, z) < 1.3 ? '#a89070' : mix('#4a6238', '#5f7343', n)) : mix('#6f675f', '#857a6d', n)
    return mix(c, '#14252c', 0.9 * smooth(3.85, 4.45, Math.hypot(x, z)))
  } })
  const wet: P3[] = [], rim = (a: number, f: number): P3 => { let q = 0.2; while (q < 2 && pond(Math.sin(a) * q, 3.02 + Math.cos(a) * q) < 1.05) q += 0.02; return [Math.sin(a) * q * f, 0.05, 3.02 + Math.cos(a) * q * f] }
  for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283185, b = ((i + 1) / 32) * 6.283185; wet.push([0, 0.05, 3.02], rim(a, 0.6), rim(b, 0.6), rim(a, 0.6), rim(a, 1), rim(b, 1), rim(a, 0.6), rim(b, 1), rim(b, 0.6)) }
  k.water(k.soup(wet), { color: '#114050', foam: 0 })
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 12 }) // they hold the four mirror places in the water, so that the pond stays blue
  // the lit towers, broken up on the pond
  for (const x0 of [-0.95, -0.36, 0.36, 0.95, 0]) for (let i = 0; i < 17; i++) { const z = 2.52 + i * 0.058 + k.rnd(0.02), x = x0 * 0.92 + k.rnd(-0.03, 0.03), w = (x0 ? 0.13 : 0.2) * k.rnd(0.5, 1.2); if (pond(x, z) > 0.96) continue; k.add(pane(k, rect(-w / 2, w / 2, 0, k.rnd(0.01, 0.022))), { color: k.pick(['#e0a456', '#efbd74']), emit: k.pick([0.09, 0.135, 0.18]), vary: 0, anim: 'twinkle' }, { x, y: 0.055, z, rx: -Math.PI / 2 }) }

  k.in({ y: 0.12, z: -0.3 }, () => basilica(k))

  // ---------- blocks of the Eixample with their cut corners
  const city = (x: number, z: number, w: number, h: number) => k.in({ x, y: 0.08, z }, () => {
    const c = w * 0.17, e = w / 2, o: P2[] = [[-e + c, e], [e - c, e], [e, e - c], [e, -e + c], [e - c, -e], [-e + c, -e], [-e, -e + c], [-e, e - c]]
    k.add(cull(k, k.hull([...o.map(([a, b]): P3 => [a, 0, b]), ...o.map(([a, b]): P3 => [a, h, b])]), (_x, y) => y > -0.5), { color: k.pick(['#b99a78', '#c4a88a', '#a98a72', '#b3a18c', '#c29a80']), grain: 0.4, vary: 0.1 })
    k.add(cull(k, k.hull([...o.map(([a, b]): P3 => [a * 0.55, h, b * 0.55]), ...o.map(([a, b]): P3 => [a * 0.55, h + 0.03, b * 0.55])]), (_x, y) => y > -0.5), { color: '#5d5048', grain: 0.6 })
    o.forEach((A, i) => { const B = o[(i + 1) % 8], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(l / 0.125), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), f = Math.floor(h / 0.105), out = ((A[0] + B[0]) / 2) * x + ((A[1] + B[1]) / 2) * z > 0 && z < 0.9, p = out && z < 0 ? 0.3 : (A[1] + B[1]) / 2 > e * 0.5 ? 0.42 : 0.14
      for (let a = 0; a < n; a++) for (let b = 0; b < f; b++) if (k.rnd() < p) { const t = (a + 0.5) / n; k.add(pane(k, rect(-0.02, 0.02, 0, 0.055)), { color: k.pick(WARM), emit: k.pick([0.22, 0.41, 0.6]), vary: 0, anim: 'window' }, { x: lerp(A[0], B[0], t) * 1.012, y: 0.035 + b * 0.105, z: lerp(A[1], B[1], t) * 1.012, ry }) } })
    k.lamp(z < 0 ? Math.sign(x) * 0.1 : 0, 0.14, (z < 0 ? -1 : 1) * (e + 0.22), { power: 0.75, reach: 0.45 })
  })
  for (const [x, z, w, h] of [[-3.3, 1.0, 0.8, 0.62], [-3.45, 0.05, 0.78, 0.7], [-3.2, -0.95, 0.8, 0.6], [-2.55, -1.95, 0.82, 0.68], [-1.6, -2.85, 0.8, 0.6], [-0.6, -3.2, 0.78, 0.66], [0.45, -3.2, 0.8, 0.6], [1.45, -2.85, 0.8, 0.7], [2.45, -2.0, 0.82, 0.62], [3.2, -1.0, 0.8, 0.68], [3.45, 0.0, 0.78, 0.6], [3.3, 1.0, 0.8, 0.66]]) city(x, z, w, h)

  // ---------- the park: plane trees, palms, lanterns
  const leafy = (x: number, z: number, r: number) => { k.add(k.cyl(0.02, 0.032, 0.34, 5, true), { color: '#7d7058', grain: 0.7 }, { x, y: 0.1, z }); for (let i = 0; i < 2; i++) { const R = r * k.rnd(0.72, 0.9), g = k.sphere(R, 7, 4), p = g.getAttribute('position'), o = k.rnd(90); for (let j = 0; j < p.count; j++) { const a = p.getX(j), b = p.getY(j) - R, c = p.getZ(j), f = 1 + 0.4 * k.noise((a / R) * 1.6 + o, (b / R) * 1.6, (c / R) * 1.6); p.setXYZ(j, a * f, b * f * 0.85 + R, c * f) } g.computeVertexNormals(); k.add(g, { color: k.pick(['#5f7a3e', '#4c6b3a', '#7a7a3c', '#8a7438']), grain: 1, anim: 'sway' }, { x: x + Math.cos(i * 2.1) * r * 0.42, y: 0.32 + 0.24 * r * i, z: z + Math.sin(i * 2.1) * r * 0.42 }) } }
  for (const [x, z, r] of [[-2.05, 2.35, 0.23], [-2.45, 2.85, 0.2], [2.05, 2.35, 0.23], [2.5, 2.8, 0.2], [-1.9, 3.35, 0.19], [1.95, 3.3, 0.19], [-2.75, 1.95, 0.2], [2.8, 1.9, 0.2], [-1.05, 3.8, 0.17]]) leafy(x, z, r)
  for (const [x, z, s] of [[-1.72, 2.5, 0.36], [1.74, 2.52, 0.38]]) palm(k, x, z, s, 0.1)
  for (const [x, z] of [[-1.2, 2.14], [-0.4, 2.12], [0.4, 2.12], [1.2, 2.14], [-2.2, 1.75], [2.2, 1.75]]) k.lantern(x, z, { y: 0.1, h: 0.26, power: 0.7 })
  // oleander, myrtle and reeds round the pond, shrubs under the plane trees
  k.foliage(420, () => { const x = k.rnd(-3.1, 3.1), z = k.rnd(1.9, 3.95), p = pond(x, z); return p < 1.1 || Math.hypot(x, z) > 4.02 || (Math.abs(x) < 1.75 && z < 2.3) || k.noise(x * 2.1 + 2, z * 2.1) < (p < 1.32 ? -0.1 : 0.08) ? null : [x, z, 0.1, p < 1.32 ? k.rnd(0.09, 0.15) : k.rnd(0.12, 0.24)] }, { kinds: ['bush', 'bush', 'tuft', 'flower', 'fern'], leaf: ['#4c6b3a', '#5f7a3e', '#35593a', '#74854a'], blossom: ['#e07a9a', '#f0ece0', '#e8b04a'] })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.22) }
}

/** Bell tower of a façade: tall, swelling, pierced by slots, with a coloured pinnacle. */
function bell(k: Kit, x: number, z: number, H: number, R: number, m: typeof OLD, y0 = 0) {
  k.in({ x, z }, () => {
    const B = H * 0.86, r = (y: number) => R * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (y - H * 0.2) / (B * 1.03 - H * 0.2)), 2.3)), 0.62) + 0.012, ys = [y0, y0 + 0.1, H * 0.36, H * 0.52, H * 0.64, H * 0.73, H * 0.8, B]
    k.add(soft(k, ys.map((y): P2 => [r(y), y]), 14, 0.05), m)
    for (let c = 0; c < 8; c++) { const a = ((c + 0.5) / 8) * 6.283185, S = Math.sin(a), C = Math.cos(a)
      for (let y = H * 0.4 + (c % 4) * 0.035; y < B - 0.16; y += z < 0 ? 0.24 : 0.175) { const q0 = r(y) * 0.985 + 0.006, q1 = r(y + 0.115) * 0.985 + 0.006, w = Math.min(0.03, q0 * 0.2); k.add(k.soup([[S * q0 + C * w, y, C * q0 - S * w], [S * q1 + C * w, y + 0.115, C * q1 - S * w], [S * q1 - C * w, y + 0.115, C * q1 + S * w], [S * q0 + C * w, y, C * q0 - S * w], [S * q1 - C * w, y + 0.115, C * q1 + S * w], [S * q0 - C * w, y, C * q0 + S * w]]), k.rnd() < 0.72 ? { color: '#e79a42', emit: k.pick([0.12, 0.21, 0.3]), vary: 0, anim: 'window' } : { color: '#4a3522' }) } }
    // pinnacle: gold stem, red and gold knot, a pale rosette with small spheres
    k.add(soft(k, [[0.05, B - 0.03], [0.042, B + 0.06], [0.03, B + 0.16], [0.05, B + 0.19], [0.052, B + 0.23], [0.022, B + 0.27], [0.016, B + 0.31]], 8), { color: '#d9a240', grain: 0.2, metal: 0.25 })
    k.add(k.hull([[0.085, H - 0.12, 0], [-0.085, H - 0.12, 0], [0, H - 0.02, 0], [0, H - 0.22, 0], [0, H - 0.12, 0.035], [0, H - 0.12, -0.035]]), { color: '#c4432f', grain: 0.2 }); k.add(k.hull([[0.06, H - 0.06, 0.012], [-0.06, H - 0.06, 0.012], [0.06, H - 0.18, 0.012], [-0.06, H - 0.18, 0.012], [0, H - 0.12, 0.045], [0, H - 0.12, -0.045]]), { color: '#e8d6a4', grain: 0.2 })
    for (const [a, b] of [[0.085, -0.12], [-0.085, -0.12], [0, -0.02]]) k.add(k.hull([[a + 0.018, H + b, 0], [a - 0.018, H + b, 0], [a, H + b + 0.018, 0], [a, H + b - 0.018, 0], [a, H + b, 0.018], [a, H + b, -0.018]]), { color: '#f0e6cf', emit: 0.14 })
    k.lamp(0.0, H * 0.8, R + 0.2, { power: 0.6, reach: 0.36, color: '#ffc27a' })
  })
}

/** Many-sided central tower with rows of three-cornered windows. */
function great(k: Kit, x: number, z: number, y0: number, H: number, R: number, seg: number, rows: number) {
  k.in({ x, z }, () => {
    const h = H - y0, r = (y: number) => R * Math.pow(Math.max(0, 1 - Math.pow((y - y0) / (h * 1.02), 1.75)), 0.72) + 0.02
    k.add(soft(k, Array.from({ length: 9 }, (_, i): P2 => { const y = y0 + (h * i) / 8; return [r(y), y] }), Math.max(12, seg * 2 - 4), 0.035), NEW)
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const y = y0 + 0.12 + (h * 0.86 * j) / rows, a = ((i + 0.5 * (j % 2)) / seg) * 6.283185, q = r(y) + 0.012, t = r(y + 0.15) + 0.012, w = q * 0.17, S = Math.sin(a), C = Math.cos(a); k.add(k.soup([[S * q - C * w, y, C * q + S * w], [S * q + C * w, y, C * q - S * w], [S * t, y + 0.17, C * t]]), { color: k.pick(['#FFC070', '#ffd9a0', '#f0a050']), emit: k.pick([0.16, 0.28, 0.4]), vary: 0, anim: 'window' }) }
  })
}

function basilica(k: Kit) {
  // ---------- nave to the left, apse to the right, crossing in the middle
  k.add(block(k, 4.0, 0.06, 2.9), { color: '#9a8a74', grain: 0.6 }, { x: -0.3, y: -0.03 })
  k.add(block(k, 1.9, 1.05, 1.75), NEW, { x: -1.4, z: -0.15 }); k.add(block(k, 1.9, 1.75, 0.95), NEW, { x: -1.4, z: -0.15 })
  k.add(block(k, 1.5, 1.95, 2.0), NEW, { z: -0.15 })
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = -2.12 + i * 0.46
    k.add(k.frustum(0.44, 0.42, 0.02, 0.02, 0.34), { color: '#c9b48e', grain: 0.45 }, { x, y: 1.05, z: -0.15 + s * 0.66 }); k.add(k.frustum(0.44, 0.46, 0.03, 0.03, 0.3), { color: '#bda67e', grain: 0.45 }, { x, y: 1.75, z: -0.15 + s * 0.24 })
    // stained glass: cool blue and green on this side, warm red and orange on the other
    const glass = s > 0 ? ['#3fa7b5', '#4fb58a', '#3f7fc4', '#7cc49a'] : ['#e0713a', '#d84f3a', '#f0a040', '#e88a4a']
    k.in({ x, z: -0.15 + s * 0.875, ry: s > 0 ? 0 : Math.PI }, () => { k.add(pane(k, point(0.2, 0.62)), { color: k.pick(glass), emit: 0.34, anim: 'window' }, { y: 0.24, z: 0.008 }); for (const q of [-0.034, 0.034]) k.add(pane(k, rect(-0.006, 0.006, 0, 0.5)), NEW, { x: q, y: 0.24, z: 0.014 }); k.add(k.frustum(0.09, 0.14, 0.03, 0.03, 1.2), NEW, { x: 0.23, z: 0.03 }) })
    k.in({ x, z: -0.15 + s * 0.475, ry: s > 0 ? 0 : Math.PI }, () => { k.add(pane(k, point(0.2, 0.42)), { color: k.pick(glass), emit: 0.3, anim: 'window' }, { y: 1.18, z: 0.008 }); k.add(k.frustum(0.05, 0.05, 0.01, 0.01, 0.32), { color: '#d0b98f' }, { x: 0.23, y: 1.75 }) })
    // fruit baskets in bright mosaic on the gables
    k.add(soft(k, [[0.0, 0], [0.04, 0.03], [0.042, 0.06], [0, 0.1]], 6), { color: k.pick(['#c4432f', '#d99a2f', '#5f9a4a', '#a8c04a']), grain: 0.2 }, { x, y: 1.37, z: -0.15 + s * 0.66 })
  }
  // apse
  k.in({ x: 1.0, z: -0.15 }, () => {
    k.add(soft(k, [[0.86, 0], [0.86, 0.3], [0.85, 0.72], [0.84, 0.86]], 18), OLD); k.add(soft(k, [[0.86, 0.86], [0.5, 1.12], [0.48, 1.6], [0.4, 1.7]], 18), NEW); k.add(k.cyl(0.02, 0.44, 0.3, 14), NEW, { y: 1.66 })
    for (let i = 0; i < 7; i++) { const a = -0.35 + (i / 6) * 3.85, S = Math.sin(a), C = Math.cos(a); k.in({ x: S * 0.868, z: C * 0.868, ry: a }, () => { k.add(pane(k, point(0.19, 0.5)), { color: k.pick(['#FFC070', '#e8a050', '#7cc49a']), emit: 0.32, anim: 'window' }, { y: 0.2 }) }); const b = a + 0.32, X = Math.sin(b) * 0.87, Z = Math.cos(b) * 0.87; k.add(k.cyl(0.05, 0.075, 0.95, 6, true), OLD, { x: X, z: Z }); k.add(k.cone(0.065, 0.42, 6), OLD, { x: X, y: 0.95, z: Z }); k.add(k.hull([[0.024, 1.39, 0], [-0.024, 1.39, 0], [0, 1.44, 0], [0, 1.34, 0], [0, 1.39, 0.024], [0, 1.39, -0.024]].map(([p, q, w]): P3 => [X + p, q, Z + w])), { color: '#7da04a' }) }
  })

  // ---------- the six middle towers
  const CZ = -0.15
  great(k, 0, CZ, 1.75, 5.5, 0.47, 12, 13)
  for (const x of [-0.56, 0.56]) for (const z of [-0.5, 0.5]) {
    great(k, x, CZ + z, 1.55, 4.55, 0.25, 8, 7)
    // each Evangelist carries a white winged figure that is lit at night
    k.in({ x, y: 4.42, z: CZ + z }, () => { k.add(soft(k, [[0.05, 0], [0.085, 0.07], [0.06, 0.13], [0.03, 0.2], [0, 0.3]], 7), { color: '#dcd6c6', emit: 0.12 }); for (const s of [-1, 1]) for (const f of [-1, 1]) k.add(k.soup([[s * 0.02, 0.05, f * 0.02], [s * 0.17, 0.2, f * 0.05], [s * 0.05, 0.22, f * 0.02]]), { color: '#e2dccb', emit: 0.13 }) })
    k.lamp(x * 1.0, 1.85, CZ + z * 1.75, { power: 1.5, reach: 0.75, color: '#ffc985' }); k.lamp(x * 1.75, 3.35, CZ + z * 1.2, { power: 0.8, reach: 0.5, color: '#ffd9a8' })
  }
  great(k, 1.08, CZ, 1.6, 4.72, 0.3, 10, 9)
  // Mary: a crown of bronze stars and the great twelve-pointed star of glass
  k.in({ x: 1.08, y: 4.98, z: CZ }, () => {
    k.add(k.cyl(0.02, 0.05, 0.32, 6), NEW, { y: -0.34 })
    for (let i = 0; i < 12; i++) { const g = i * 2.399963, u = 1 - (2 * (i + 0.5)) / 12, q = Math.sqrt(1 - u * u), D: P3 = [q * Math.cos(g), u, q * Math.sin(g)], A: P3 = Math.abs(D[1]) < 0.9 ? [D[2], 0, -D[0]] : [1, 0, 0], l = Math.hypot(...A), a = A.map(v => (v / l) * 0.05) as P3, b: P3 = [D[1] * a[2] - D[2] * a[1], D[2] * a[0] - D[0] * a[2], D[0] * a[1] - D[1] * a[0]], T = D.map(v => v * 0.235) as P3, P = (m: number): P3 => { const t = m * 2.0944; return [0, 1, 2].map(j => D[j] * 0.05 + a[j] * Math.cos(t) + b[j] * Math.sin(t)) as P3 }; k.add(k.soup([P(0), P(1), T, P(1), P(2), T, P(2), P(0), T]), { color: '#ffe9c4', emit: 0.62, anim: 'twinkle' }) }
    k.lamp(0.1, -0.1, 0.3, { power: 0.9, reach: 0.5, color: '#ffe6c0' })
  })
  // Jesus: the four-armed cross in white ceramic and glass
  k.in({ y: 5.42, z: CZ }, () => {
    const w = { color: '#f2ead8', emit: 0.17, vary: 0.02 }, g = { color: '#cfe4ea', emit: 0.42, anim: 'twinkle' as const }
    k.add(k.frustum(0.13, 0.13, 0.17, 0.17, 0.3), w); k.add(k.frustum(0.17, 0.17, 0.13, 0.13, 0.06), w, { y: 0.3 }); k.add(k.frustum(0.13, 0.13, 0.19, 0.19, 0.4), w, { y: 0.5 })
    for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2, y: 0.45 }, () => { k.add(k.hull([[-0.06, -0.06, 0.03], [0.06, -0.06, 0.03], [0.06, 0.06, 0.03], [-0.06, 0.06, 0.03], [-0.085, -0.085, 0.28], [0.085, -0.085, 0.28], [0.085, 0.085, 0.28], [-0.085, 0.085, 0.28]]), w); k.add(pane(k, rect(-0.045, 0.045, -0.045, 0.045)), g, { z: 0.283 }) })
    for (const [a, b] of [[0.3, 0.3], [-0.3, 0.3]]) k.lamp(a, -0.12, b, { power: 1.1, reach: 0.55, color: '#fff0d8' })
  })
  // light on the central towers from the roofs
  for (const [x, y, z, p] of [[0, 2.05, 0.62, 2.4], [-0.75, 2.0, 0.0, 1.8], [0, 2.05, -1.0, 1.6], [1.0, 1.95, 0.38, 2.0], [1.62, 1.75, -0.1, 1.5], [0, 3.55, 0.42, 1.4], [0.42, 3.6, -0.35, 1.0], [-0.42, 3.6, -0.35, 1.0]]) k.lamp(x, y, z, { power: p, reach: 0.95, color: '#ffc985' })

  // ---------- the Passion side at the back: bare, straight lines
  for (const [x, h] of [[-1.0, 3.55], [-0.38, 3.9], [0.38, 3.9], [1.0, 3.55]]) bell(k, x, -1.42, h, 0.215, NEW)
  k.add(block(k, 2.2, 1.35, 0.3), NEW, { z: -1.4 }); k.add(k.extrude([[-1.15, 1.0], [1.15, 1.0], [0, 1.75]], 0.4), NEW, { z: -1.68 })
  for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38; k.add(k.bar([x * 1.12, 0, -1.98], [x * 0.92, 1.05, -1.72], 0.045, 5), NEW) }
  k.add(pane(k, point(0.4, 0.8)), { color: '#FFB24A', emit: 0.4, anim: 'window' }, { z: -1.556, ry: Math.PI }); for (const x of [-0.7, 0, 0.7]) k.lamp(x, 0.15, -2.1, { power: 1.5, reach: 0.8, color: '#ffbd70' })

  // ---------- the Nativity façade
  const F = 1.02
  for (const [x, h] of [[-1.05, 3.6], [-0.4, 3.95], [0.4, 3.95], [1.05, 3.6]]) { bell(k, x, F - 0.05, h, 0.225, OLD); k.add(block(k, 0.44, 1.15, 0.44), OLD, { x, z: F - 0.05 }) }
  k.add(block(k, 2.3, 1.75, 0.3), OLD, { z: F - 0.2 })
  // three porches: steep gables that seem to drip
  const porch = (x: number, w: number, h: number, oh: number, depth: number) => k.in({ x, z: F }, () => {
    const o: P2[] = [[w / 2, 0], [w / 2, h * 0.42], [w * 0.42, h * 0.55], [w * 0.36, h * 0.66], [w * 0.24, h * 0.8], [w * 0.13, h * 0.9], [0, h]], full = [...o.map(([a, b]): P2 => [-a, b]).slice(0, -1), ...o.slice().reverse()]
    for (let i = 0; i < 3; i++) { const t = 1 - i * 0.17, d = depth * (1 - i * 0.28); k.add(cull(k, k.extrude(full.map(([a, b]): P2 => [a * (1 - i * 0.05), b * (1 - i * 0.06)]), d, [point(w * 0.68 * t, oh * (1.06 - i * 0.12)).map(([a, b]): P2 => [a, b + 0.0001])]), (_x, y, z) => z > -0.5 && y > -0.9), { ...OLD, color: ['#a88153', '#ba9464', '#c7a474'][i] }, { z: d / 2 }) }
    k.add(pane(k, point(w * 0.46, oh * 0.8)), { color: '#d98f3e', emit: 0.34, anim: 'flicker' }, { z: 0.02 }); k.add(pane(k, rect(-0.012, 0.012, 0, oh * 0.62)), { color: '#4c6b4a' }, { z: 0.028 }); k.add(pane(k, rect(-w * 0.23, w * 0.23, 0, oh * 0.3)), { color: '#4f7358', grain: 0.6 }, { z: 0.024 })
    // carved crust: many small stones along the gable and the arch
    for (let i = 0; i < w * 60; i++) { const t = k.rnd(), e = k.pick([-1, 1]), j = Math.min(5, Math.floor(t * 6)), f = t * 6 - j, A = o[j], B = o[j + 1], a = lerp(A[0], B[0], f) * e * k.rnd(0.72, 1.02), b = lerp(A[1], B[1], f) * k.rnd(0.94, 1.02), q = k.rnd(0.025, 0.055), Z = depth + 0.005; if (b < oh * 0.9 && Math.abs(a) < w * 0.36) continue; k.add(k.soup([[a - q, b, Z], [a, b - q * 1.4, Z], [a, b, Z + q], [a, b - q * 1.4, Z], [a + q, b, Z], [a, b, Z + q], [a + q, b, Z], [a, b + q, Z], [a, b, Z + q], [a, b + q, Z], [a - q, b, Z], [a, b, Z + q]]), { color: k.pick(['#c7a474', '#a88153', '#d2b48a', '#96724a']), grain: 0.5, vary: 0.12 }) }
    k.lamp(0, 0.16, depth + 0.02, { power: 1.3, reach: 0.5, color: '#ffcf98' }); k.lamp(-w * 0.5, 0.1, depth + 0.4, { power: 1.5, reach: 0.7, color: '#ffd09a' }); if (x >= 0) k.lamp(w * 0.5, 0.1, depth + 0.4, { power: 1.5, reach: 0.7, color: '#ffd09a' })
  })
  porch(-0.74, 0.6, 1.55, 0.72, 0.34); porch(0.74, 0.6, 1.55, 0.72, 0.34); porch(0, 0.74, 2.3, 0.98, 0.46)
  // the star over the middle door
  k.in({ y: 1.22, z: F + 0.5 }, () => { for (let i = 0; i < 8; i++) { const a = i * 0.7854, l = i % 2 ? 0.05 : 0.1, S = Math.sin(a), C = Math.cos(a); k.add(k.soup([[C * 0.016, -S * 0.016, 0], [S * l, C * l, 0.01], [-C * 0.016, S * 0.016, 0]]), { color: '#ffdf9a', emit: 0.8, anim: 'twinkle' }) } k.lamp(0, 0, 0.12, { power: 0.5, reach: 0.35, color: '#ffe0a8' }) })
  // the cypress on top, green, full of white doves
  k.in({ y: 2.22, z: F + 0.2 }, () => {
    k.add(k.cyl(0.05, 0.09, 0.12, 7), OLD); k.add(soft(k, [[0.03, 0.08], [0.115, 0.16], [0.125, 0.3], [0.095, 0.5], [0.05, 0.68], [0, 0.8]], 9, 0.09), { color: '#3f7f4a', grain: 0.7 })
    for (let i = 0; i < 13; i++) { const y = 0.16 + i * 0.042, a = i * 2.4, r = 0.125 - Math.max(0, y - 0.3) * 0.19, S = Math.sin(a) * r, C = Math.cos(a) * r; k.add(k.soup([[S - 0.022, y + 0.018, C + 0.012], [S, y, C + 0.02], [S + 0.024, y + 0.02, C + 0.012]]), { color: '#efe9da', emit: 0.2 }) }
    k.add(k.box(0.014, 0.12, 0.014, 0), { color: '#c4432f' }, { y: 0.78 }); k.add(k.box(0.07, 0.014, 0.014, 0), { color: '#c4432f' }, { y: 0.84 }); k.lamp(0.12, 0.16, 0.3, { power: 0.9, reach: 0.4, color: '#ffe0b0' })
  })
  // bridge between the two middle towers, steps in front
  k.add(block(k, 0.5, 0.05, 0.1), OLD, { y: 2.62, z: F - 0.05 }); for (let i = 0; i < 3; i++) k.add(block(k, 2.5 - i * 0.12, 0.035, 0.5 - i * 0.12), { color: '#a3937c', grain: 0.5 }, { y: i * 0.035 - 0.02, z: F + 0.6 - i * 0.06 })
  // light at the foot of the outer towers, and along the nave
  for (const [x, z, p] of [[-1.42, F + 0.32, 1.9], [1.42, F + 0.32, 1.9], [-0.4, F + 0.62, 1.4], [0.4, F + 0.62, 1.4], [-1.75, 1.2, 1.5], [-2.35, 1.1, 1.3], [1.75, 0.95, 1.4], [2.1, 0.1, 1.2], [1.6, -1.1, 1.0], [-1.6, -1.45, 1.1], [-2.65, -0.15, 1.2]]) k.lamp(x, 0.1, z, { power: p, reach: 0.8, color: '#ffd09a' })
  for (const x of [-1.05, -0.4, 0.4, 1.05]) k.lamp(x * 1.08, 1.75, F + 0.38, { power: 1.35, reach: 0.72, color: '#ffcf98' })
  // unfinished end wall of the Glory side
  k.add(k.extrude([[-0.5, 0], [0.5, 0], [0.5, 1.6], [0, 2.05], [-0.5, 1.6]], 0.14), NEW, { x: -2.38, z: -0.15, ry: Math.PI / 2 }); k.in({ x: -2.46, z: -0.15, ry: -Math.PI / 2 }, () => { k.add(pane(k, point(0.42, 1.1)), { color: '#e8a050', emit: 0.28, anim: 'window' }, { y: 0.35 }) })
}

/** A light palm: soft shared normals, so that it costs few points. */
function palm(k: Kit, x: number, z: number, s: number, y: number) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const L = k.rnd(0.05, 0.2), h = k.rnd(1.35, 1.65), N = 9
    k.add(k.tube([[0, 0, 0], [L * 0.25, h * 0.5, 0], [L, h, 0]], 0.05, 4, true, 3), { color: '#6b553e', grain: 0.9 })
    const p: P3[] = [], n: P3[] = []
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + k.rnd(0.35), d = k.rnd(0.55, 0.78), up = i % 2 ? 0.42 : 0.12, c = Math.cos(a), t = Math.sin(a)
      const mid = (u: number): P3 => [L + c * d * u, h + up * Math.sin(u * 2.3) - 0.6 * u * u * d, t * d * u], side = (u: number, e: number): P3 => { const m = mid(u), w = 0.1 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.86 * u)); return [m[0] - t * w * e, m[1] - w * 0.55, m[2] + c * w * e] }
      for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { const u = j / 3, v = (j + 1) / 3; p.push(mid(u), mid(v), side(v, e), mid(u), side(v, e), side(u, e)); for (let q = 0; q < 6; q++) n.push([c * 0.35 - t * e * 0.4, 0.8, t * 0.35 + c * e * 0.4]) }
    }
    const g = k.soup(p), q = g.getAttribute('normal'); n.forEach((v, i) => q.setXYZ(i, ...v))
    k.add(g, { color: k.pick(['#3f7a3e', '#34692f', '#4a8244']), grain: 0.2, anim: 'sway' })
  })
}
