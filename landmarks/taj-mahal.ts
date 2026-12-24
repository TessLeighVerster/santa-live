import { type Geo, type Kit, type P2, type P3, mix, smooth } from '../tools/kit.ts'

// The Taj Mahal from its garden, looking north. Plinth 95 m square, tomb 57 m square with cut corners, 73 m to the finial;
// four minarets of 41 m on the corners of the plinth, the red mosque to the west, its twin to the east, the Yamuna behind.
export const meta = { viewFrom: 180, height: 4.15, radius: 4.5, sacred: true }

const MARBLE = { color: '#d6ccbb', grain: 0.28, vary: 0.03 }, SHADE = { color: '#b9ad9b', grain: 0.35, vary: 0.04 }, INLAY = { color: '#5b4a44', grain: 0.2, vary: 0.1 }, RED = { color: '#965240', grain: 0.55, vary: 0.08 }

/** Two-centred pointed arch, as an outline for holes and frames. */
function arch(cx: number, y: number, w: number, h: number, seg = 4, q = 1.22): P2[] {
  const r = w / 2, R = r * q, top = Math.acos((R - r) / R), rise = R * Math.sin(top), s = y + h - rise, p: P2[] = [[cx - r, y], [cx + r, y]]
  for (let i = 0; i <= seg; i++) { const a = (top * i) / seg; p.push([cx + r - R + Math.cos(a) * R, s + Math.sin(a) * R]) }
  for (let i = seg - 1; i >= 0; i--) { const a = (top * i) / seg; p.push([cx - r + R - Math.cos(a) * R, s + Math.sin(a) * R]) }
  return p
}
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

/** Keeps only the faces whose normal passes the test, so that hidden backs cost nothing. */
function cull(k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const side = (_x: number, y: number) => Math.abs(y) < 0.5
const front = (_x: number, _y: number, z: number) => z > -0.5
/** Wall with openings, without its hidden back. */
const wall = (k: Kit, outline: P2[], depth: number, holes: P2[][] = []) => cull(k, k.extrude(outline, depth, holes), front)
/** Flat pane from a convex outline, facing +z. */
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
/** Round shaft with extra rings near its ends: points hidden inside a ledge then do not darken the whole length. */
const shaft = (k: Kit, top: number, bottom: number, h: number, seg: number, e = 0.07) => { const r = (y: number) => bottom + (top - bottom) * (y / h); return k.lathe([[bottom, 0], [r(e), e], [r(h * 0.5), h * 0.5], [r(h - e), h - e], [top, h]], seg) }

export function build(k: Kit) {
  const Z = -0.55, PL = 0.34 // centre of the plinth, height of the plinth
  // ---------- ground: river to the north, garden to the south
  const height = (x: number, z: number) => (z < -3.05 ? 0.1 - 0.4 * smooth(-3.05, -3.5, z) : 0.1) + 0.012 * k.noise(x * 3, z * 3)
  k.island({ radius: 4.5, rings: 25, height, grain: 0.6, moss: 0.15, hole: (x, z) => Math.abs(x) < 2.1 && Math.abs(z + 0.55) < 2.1, color: (x, z) => {
    const r = Math.hypot(x, z), ax = Math.abs(x)
    let c = mix('#37592f', '#4d7038', 0.5 + 0.5 * k.noise(x * 2, z * 2))
    if (z < 2.15 && z > -3.1) c = mix('#8b5540', '#a06a50', 0.5 + 0.5 * k.noise(x * 5, z * 5))
    if (z >= 2.15 && ax < 0.62) c = '#a3715a'
    if (z < -3.1) c = '#6f6145'
    return mix(c, '#14252c', 0.9 * smooth(3.85, 4.45, r))
  } })
  const sea = k.sea(4.45, 0.03, 40), sp = sea.getAttribute('position'), wet: P3[] = []
  for (let i = 0; i < sp.count; i += 3) if ((sp.getZ(i) + sp.getZ(i + 1) + sp.getZ(i + 2)) / 3 < -2.7) for (let j = i; j < i + 3; j++) wet.push([sp.getX(j), sp.getY(j), sp.getZ(j)])
  k.water(k.soup(wet), { color: '#0f3a50', foam: 0.04 })

  // ---------- the long pool with its cypresses
  for (const s of [-1, 1]) k.add(k.box(0.07, 0.05, 2.0, 0), { color: '#cbb9a4', grain: 0.3 }, { x: s * 0.31, y: 0.09, z: 3.2 })
  k.add(k.box(0.69, 0.05, 0.07, 0), { color: '#cbb9a4', grain: 0.3 }, { y: 0.09, z: 2.2 })
  k.water(k.soup([[-0.28, 0.128, 2.22], [-0.28, 0.128, 4.2], [0.28, 0.128, 4.2], [-0.28, 0.128, 2.22], [0.28, 0.128, 4.2], [0.28, 0.128, 2.22]]), { color: '#164a63', foam: 0 })
  // the lit door and window, broken up on the water where the eye would find their reflection
  for (const [z0, z1, w] of [[2.3, 3.0, 0.3], [3.18, 3.95, 0.28]]) for (let z = z0; z < z1; z += 0.058) { const ww = w * k.rnd(0.45, 1), x = k.rnd(-0.03, 0.03), d = k.rnd(0.01, 0.028); k.add(k.soup([[x - ww / 2, 0.131, z], [x + ww / 2, 0.131, z + d], [x + ww / 2, 0.131, z], [x - ww / 2, 0.131, z], [x - ww / 2, 0.131, z + d], [x + ww / 2, 0.131, z + d]]), { color: '#d08a40', emit: k.rnd(0.1, 0.2), anim: 'twinkle' }) }
  // the water mirrors only the four strongest lamps: those places are taken by lamps far below the ground, so that the pool stays blue
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 10 })
  const cypress = (x: number, z: number, s: number) => k.add(k.lathe([[0.02, 0], [0.13, 0.12], [0.165, 0.5], [0.12, 1.0], [0.0, 1.5]], 7), { color: k.pick(['#2a5a38', '#24502f', '#31633a']), grain: 0.9, anim: 'sway' }, { x, y: 0.1, z, s, sx: k.rnd(0.85, 1.15), ry: k.rnd(6) })
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cypress(s * (0.62 + k.rnd(-0.01, 0.01)), 2.3 + i * 0.32, k.rnd(0.27, 0.33))
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { k.lamp(s * 0.47, 0.17, 2.45 + i * 0.5, { power: 0.4, reach: 0.45 }); k.add(k.box(0.035, 0.05, 0.035, 0), { color: '#FFC070', emit: 0.8, anim: 'flicker' }, { x: s * 0.47, y: 0.11, z: 2.45 + i * 0.5 }) }
  // round garden trees on the lawns
  const leafy = (r: number) => { const g = k.sphere(r, 7, 5), p = g.getAttribute('position'), o = k.rnd(90); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - r, z = p.getZ(i), f = 1 + 0.4 * k.noise((x / r) * 1.6 + o, (y / r) * 1.6, (z / r) * 1.6); p.setXYZ(i, x * f, y * f * 0.85 + r, z * f) } g.computeVertexNormals(); return g }
  const bush = (x: number, z: number, r: number) => { for (let i = 0; i < 3; i++) k.add(leafy(r * k.rnd(0.56, 0.78)), { color: k.pick(['#3a6a3a', '#467a40', '#2f5a34']), grain: 1, anim: 'sway' }, { x: x + Math.cos(i * 2.1) * r * 0.45, y: 0.1 + r * (0.75 + 0.28 * i), z: z + Math.sin(i * 2.1) * r * 0.45, ry: k.rnd(6) }); k.add(k.cyl(0.018, 0.028, r * 1.3, 5), '#4a3526', { x, y: 0.08, z }) }
  // flower beds along the paths and the red terrace, loose shrubs under the trees
  k.foliage(330, () => { const s = k.pick([-1, 1]), bed = k.rnd() < 0.5, x = s * (bed ? k.rnd(0.8, 1.0) : k.rnd(1.0, 3.5)), z = bed ? k.rnd(2.3, 3.95) : k.rnd(2.2, 3.95); return Math.hypot(x, z) > 4.02 || k.noise(x * 2.3 + 6, z * 2.3) < (bed ? -0.2 : z < 2.4 ? -0.15 : 0.12) ? null : [x, z, 0.09, bed ? k.rnd(0.09, 0.15) : k.rnd(0.12, 0.22)] }, { kinds: ['bush', 'flower', 'bush', 'tuft'], leaf: ['#3a6a3a', '#4f7f42', '#2f5a34', '#5f8a48'], blossom: ['#d8566a', '#efe3cc', '#e8a040'] })
  for (const s of [-1, 1]) for (const [x, z, r] of [[1.3, 2.75, 0.2], [1.75, 3.1, 0.17], [1.15, 3.45, 0.18], [2.2, 2.6, 0.21], [2.55, 2.95, 0.17], [1.7, 3.65, 0.15], [3.0, 2.45, 0.19]]) bush(s * x + k.rnd(-0.08, 0.08), z + k.rnd(-0.08, 0.08), r)

  k.in({ z: Z }, () => {
    // ---------- plinth: red terrace, then the white one with its blind arches
    k.add(cull(k, k.box(5.15, 0.06, 5.15, 0), side), RED, { y: 0.09 })
    for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2 }, () => k.add(k.soup([[-2.57, 0.15, 2.575], [2.57, 0.15, 2.575], [2.3, 0.15, 2.3], [-2.57, 0.15, 2.575], [2.3, 0.15, 2.3], [-2.3, 0.15, 2.3]]), RED))
    k.in({ y: 0.12 }, () => {
      const P = 4.7
      k.add(cull(k, k.box(P, PL, P, 0), side), MARBLE)
      k.add(cull(k, k.box(P + 0.06, 0.045, P + 0.06, 0), (_x, y) => y > -0.5), { color: '#aa9e8c', grain: 0.45 }, { y: PL - 0.02 })
      for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2 }, () => {
        const n = i === 0 ? 19 : 13, w = P / n
        for (let j = 0; j < n; j++) { const x = -P / 2 + w * (j + 0.5); if (i === 0 && Math.abs(x) < 0.3) continue; k.add(pane(k, arch(x, 0.05, w * 0.6, 0.225, 2)), { color: k.pick(['#7b6e60', '#867867', '#6f6356']), grain: 0.35 }, { z: P / 2 + 0.004 }) }
      })
      // steps up the middle
      for (let i = 0; i < 6; i++) k.add(k.box(0.5, PL * (1 - i / 6), 0.05, 0), MARBLE, { z: P / 2 + 0.03 + i * 0.05 })
    })
    k.in({ y: 0.12 + PL }, () => { tomb(k); for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 2.08, z: z * 2.08 }, () => minaret(k)) })
    // ---------- the mosque (west) and its answer (east)
    for (const s of [-1, 1]) k.in({ x: s * 3.5, y: 0.12, z: 0, ry: (-s * Math.PI) / 2 }, () => sideHall(k))
  })
  // ---------- river mist and the soft rim
  for (let i = 0; i < 12; i++) k.mist(k.rnd(-3, 3), 0.25, k.rnd(-3.9, -3.3), k.rnd(0.6, 1.0), 0.24, '#a9c6d8')
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.0), 0.22) }
}

function tomb(k: Kit) {
  const W = 2.96, cut = 0.43, H = 1.28, D = 0.17, flat = W - 2 * cut, bay = (flat - 1.04) / 2
  // the core, set back behind the front walls
  const oct = (w: number, c: number, y: number): P3[] => { const h = w / 2, e = h - c; return [[-e, y, h], [e, y, h], [h, y, e], [h, y, -e], [e, y, -h], [-e, y, -h], [-h, y, -e], [-h, y, e]] }
  k.add(cull(k, k.hull([...oct(W - 2 * D, cut - D * 0.6, 0), ...oct(W - 2 * D, cut - D * 0.6, H - 0.02)]), side), { color: '#a89a86', grain: 0.4 })
  const niche = (cx: number, y: number, w: number, h: number, z: number) => {
    k.add(pane(k, arch(cx, y + 0.02, w * 0.66, h * 0.74, 3)), { color: '#7d6c58', grain: 0.3 }, { z: z + 0.006 })
    k.add(pane(k, arch(cx, y + 0.05, w * 0.36, h * 0.46, 2)), { color: k.pick(['#c98a48', '#b97c40', '#d39a58']), emit: k.rnd(0.12, 0.2), anim: 'window' }, { z: z + 0.012 })
    k.add(pane(k, rect(cx - w * 0.2, cx + w * 0.2, y + h * 0.27, y + h * 0.27 + 0.008)), SHADE, { z: z + 0.016 }); k.add(pane(k, rect(cx - 0.004, cx + 0.004, y + 0.05, y + h * 0.5)), SHADE, { z: z + 0.016 })
  }
  for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2 }, () => {
    // side bays: two pointed niches, one above the other
    for (const s of [-1, 1]) {
      const cx = s * (0.52 + bay / 2), w = bay * 0.6
      k.add(wall(k, rect(cx - bay / 2, cx + bay / 2, 0, H), D, [arch(cx, 0.06, w, 0.52, 3), arch(cx, 0.68, w, 0.5, 3)]), MARBLE, { z: W / 2 - D / 2 })
      niche(cx, 0.05, w, 0.52, W / 2 - D); niche(cx, 0.67, w, 0.5, W / 2 - D)
      for (const y of [0.625, H - 0.05]) k.add(pane(k, rect(-bay * 0.43, bay * 0.43, 0, 0.013)), INLAY, { x: cx, y, z: W / 2 + 0.004 })
      for (const e of [-1, 1]) k.add(pane(k, rect(-0.005, 0.005, 0, H * 0.9)), INLAY, { x: cx + e * bay * 0.42, y: 0.05, z: W / 2 + 0.004 })
    }
    // the great central arch
    const PH = 1.6, PW = 1.06, z0 = W / 2 + 0.09
    k.add(cull(k, k.extrude(rect(-PW / 2, PW / 2, 0, PH), 0.27, [arch(0, 0.0001, 0.66, 1.2, 5)]), (_x, y) => y > -0.99), MARBLE, { z: z0 - 0.135 })
    k.add(k.box(PW + 0.04, 0.05, 0.31, 0), MARBLE, { y: PH, z: z0 - 0.135 })
    // dark inlaid band round the arch, and flowers in the corners
    for (const s of [-1, 1]) { k.add(pane(k, rect(-0.02, 0.02, 0, 1.4)), INLAY, { x: s * 0.42, y: 0.04, z: z0 + 0.004 }); for (const [x, y, d] of [[0.31, 1.27, 0.03], [0.24, 1.29, 0.02], [0.33, 1.19, 0.02], [0.17, 1.31, 0.014], [0.345, 1.1, 0.014]]) k.add(pane(k, Array.from({ length: 7 }, (_, i): P2 => [Math.cos(i * 0.8976) * d, Math.sin(i * 0.8976) * d])), { color: k.pick(['#a4614c', '#8a4a3c', '#56704e']), grain: 0.2 }, { x: s * x, y: y + 0.02, z: z0 + 0.005 }) }
    k.add(pane(k, rect(-0.44, 0.44, 0, 0.04)), INLAY, { y: 1.4, z: z0 + 0.004 })
    // inside: door, upper window, warm lamp
    const zi = W / 2 - D
    k.add(wall(k, rect(-0.34, 0.34, 0, 1.2), 0.03, [arch(0, 0.0001, 0.3, 0.5, 4), arch(0, 0.62, 0.3, 0.42, 4)]), SHADE, { z: zi + 0.015 })
    k.add(pane(k, arch(0, 0.0, 0.32, 0.52, 3)), { color: '#F0A04A', emit: 0.42, anim: 'window' }, { z: zi + 0.004 }); k.add(pane(k, arch(0, 0.62, 0.32, 0.43, 3)), { color: '#E8984A', emit: 0.3, anim: 'window' }, { z: zi + 0.004 })
    for (const x of [-0.05, 0.05]) for (const y of [0, 0.62]) k.add(pane(k, rect(-0.006, 0.006, 0, 0.44)), SHADE, { x, y, z: zi + 0.02 })
    for (const y of [0.16, 0.3, 0.76, 0.88]) k.add(pane(k, rect(-0.15, 0.15, 0, 0.012)), SHADE, { y, z: zi + 0.02 })
    k.lamp(0, 0.16, z0 - 0.02, { power: i === 0 ? 2.8 : 1.5, reach: 0.66, color: '#ffbd70' })
    // slender pinnacles
    for (const s of [-1, 1]) for (const [x, z, h] of [[s * (PW / 2 - 0.01), z0 - 0.02, PH + 0.22], [s * (flat / 2), W / 2 - 0.02, H + 0.24]] as P3[]) { k.add(k.cyl(0.02, 0.022, h, 5), MARBLE, { x, z }); k.add(k.lathe([[0.012, 0], [0.036, 0.03], [0.03, 0.06], [0.008, 0.1], [0.0, 0.14]], 6), MARBLE, { x, y: h, z }) }
    // cut corner: two niches as well
    const cw = cut * Math.SQRT2, cz = (W / 2 - cut / 2) * Math.SQRT2 - 0.0
    k.in({ ry: Math.PI / 4 }, () => {
      k.add(wall(k, rect(-cw / 2, cw / 2, 0, H), 0.12, [arch(0, 0.06, cw * 0.56, 0.52, 3), arch(0, 0.68, cw * 0.56, 0.5, 3)]), MARBLE, { z: cz - 0.06 })
      niche(0, 0.05, cw * 0.56, 0.52, cz - 0.115); niche(0, 0.67, cw * 0.56, 0.5, cz - 0.115)
      k.add(pane(k, rect(-cw * 0.43, cw * 0.43, 0, 0.013)), INLAY, { y: 0.625, z: cz + 0.004 })
      k.lamp(0, 0.16, cz + 0.4, { power: 2.1, reach: 0.7, color: '#ffc27a' })
    })
    // floodlights on the terrace, between the bays
    for (const s of [-1, 1]) k.lamp(s * 0.86, 0.16, W / 2 + 0.4, { power: 2.3, reach: 0.72, color: '#ffc27a' })
  })
  // parapet
  k.add(cull(k, k.hull([...oct(W + 0.05, cut, H - 0.01), ...oct(W + 0.05, cut, H + 0.05)]), (_x, y) => y > -0.5), MARBLE)
  // ---------- drum and great dome
  k.in({ y: H + 0.04 }, () => {
    k.add(shaft(k, 0.665, 0.68, 0.4, 32), MARBLE)
    k.add(k.cyl(0.7, 0.67, 0.035, 32), MARBLE, { y: 0.38 }); k.add(k.cyl(0.678, 0.678, 0.02, 32, true), INLAY, { y: 0.3 })
    k.add(k.lathe([[0.655, 0.41], [0.71, 0.5], [0.745, 0.62], [0.752, 0.75], [0.735, 0.88], [0.69, 1.02], [0.61, 1.16], [0.5, 1.29], [0.375, 1.4], [0.25, 1.49], [0.14, 1.56], [0.07, 1.62]], 36), { ...MARBLE, grain: 0.2 })
    // lotus and finial
    k.add(k.lathe([[0.2, 1.5], [0.225, 1.525], [0.15, 1.575], [0.08, 1.63], [0.05, 1.68]], 16), SHADE)
    k.add(k.lathe([[0.03, 1.64], [0.055, 1.72], [0.02, 1.77], [0.04, 1.83], [0.015, 1.88], [0.025, 1.93], [0.006, 1.98], [0.004, 2.12]], 8), { color: '#b98a3c', metal: 0.9, grain: 0.1 })
    // light on the dome from the roof, so that it glows from below and stays moonlit above
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; k.lamp(Math.sin(a) * 1.12, 0.16, Math.cos(a) * 1.12, { power: 1.5, reach: 0.75, color: '#ffc988' }) }
    // the four domed kiosks
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 0.86, z: z * 0.86 }, () => kiosk(k, 0.26, 0.33))
  })
}

/** Domed pavilion on eight posts. */
function kiosk(k: Kit, r: number, h: number) {
  k.add(k.cyl(r, r * 1.05, 0.03, 8), MARBLE)
  k.ring(8, r * 0.86, () => k.add(k.cyl(r * 0.1, r * 0.12, h, 4, true), MARBLE))
  k.add(k.cyl(r * 1.02, r * 0.98, h * 0.2, 8), MARBLE, { y: h * 0.82 }); k.add(k.cyl(r * 1.0, r * 1.3, 0.025, 12), MARBLE, { y: h })
  k.add(k.lathe([[r * 0.92, h + 0.02], [r * 1.02, h + r * 0.3], [r * 0.98, h + r * 0.6], [r * 0.72, h + r * 0.98], [r * 0.32, h + r * 1.25], [r * 0.06, h + r * 1.42], [0.006, h + r * 1.75], [0.003, h + r * 2.0]], 16), MARBLE)
  k.add(k.cyl(r * 0.3, r * 0.3, 0.02, 6), { color: '#FFC27A', emit: 0.5 }, { y: 0.03 }); k.lamp(0, h * 0.45, 0, { power: 0.75, reach: 0.42, color: '#ffbd70' })
}

function minaret(k: Kit) {
  k.add(k.cyl(0.2, 0.215, 0.1, 8), SHADE)
  const H = 2.0, r = (t: number) => 0.142 - 0.046 * t
  for (let i = 0; i < 3; i++) {
    const a = i / 3, b = (i + 1) / 3
    k.add(shaft(k, r(b), r(a), H / 3 - 0.02, 12, 0.08), MARBLE, { y: 0.08 + a * H })
    k.add(k.cyl(r(b) + 0.062, r(b) + 0.01, 0.055, 12), SHADE, { y: 0.08 + b * H - 0.055 }); k.add(k.cyl(r(b) + 0.066, r(b) + 0.066, 0.035, 12), MARBLE, { y: 0.08 + b * H })
  }
  k.in({ y: 0.08 + H + 0.03 }, () => {
    k.ring(8, 0.085, () => k.add(k.cyl(0.011, 0.012, 0.16, 4, true), MARBLE)); k.add(k.cyl(0.1, 0.135, 0.022, 10), MARBLE, { y: 0.16 })
    k.add(k.lathe([[0.09, 0.18], [0.1, 0.22], [0.085, 0.27], [0.04, 0.32], [0.008, 0.36], [0.003, 0.44]], 10), MARBLE)
    k.lamp(0, 0.09, 0, { power: 0.5, reach: 0.3, color: '#ffbd70' })
  })
  // light at the foot, on the side facing the garden
  k.lamp(0, 0.14, 0.34, { power: 1.7, reach: 0.68, color: '#ffc27a' })
}

/** Red sandstone hall with three white domes; its front faces the tomb. */
function sideHall(k: Kit) {
  const L = 2.0, D = 0.62, H = 0.62
  k.add(cull(k, k.box(L, H, D - 0.08, 0), side), RED, { z: -0.04 })
  k.add(wall(k, rect(-L / 2, L / 2, 0, H), 0.08, [arch(-0.66, 0.0001, 0.3, 0.46, 3), arch(0.66, 0.0001, 0.3, 0.46, 3)]), RED, { z: D / 2 - 0.04 })
  k.add(k.extrude(rect(-0.33, 0.33, 0, H + 0.16), 0.14, [arch(0, 0.0001, 0.42, 0.6, 3)]), RED, { z: D / 2 + 0.01 })
  k.add(k.box(0.68, 0.025, 0.18, 0), MARBLE, { y: H + 0.16, z: D / 2 + 0.01 }); k.add(k.box(L + 0.04, 0.025, D + 0.04, 0), MARBLE, { y: H })
  for (const x of [-0.66, 0, 0.66]) k.add(k.lathe([[0.2, 0], [0.2, 0.06], [0.235, 0.14], [0.225, 0.24], [0.15, 0.35], [0.05, 0.42], [0.008, 0.46], [0.004, 0.54]].map(([r, y]) => [r * (x ? 0.85 : 1.1), y * (x ? 0.9 : 1.1)] as P2), 14), MARBLE, { x, y: H + 0.02 })
  for (const x of [-0.97, 0.97]) for (const z of [-0.27, 0.27]) { k.add(k.cyl(0.05, 0.06, H + 0.1, 8), RED, { x, z }); k.add(k.lathe([[0.05, 0], [0.062, 0.04], [0.04, 0.09], [0.004, 0.13]], 8), MARBLE, { x, y: H + 0.1, z }) }
  for (const x of [-0.66, 0, 0.66]) k.lamp(x, 0.1, D / 2 + (x ? 0.1 : 0.16), { power: 0.9, reach: 0.5, color: '#ffad5a' })
}
