import { type Kit, type P2, type P3, mix, smooth } from '../tools/kit.ts'

// The Taj Mahal from its garden, looking north. Plinth 95 m square, tomb 57 m square with cut corners, 73 m to the finial;
// four minarets of 41 m on the corners of the plinth, the red mosque to the west, its twin to the east, the Yamuna behind.
export const meta = { viewFrom: 180, height: 3.95, radius: 4.5, sacred: true }

const MARBLE = { color: '#d6ccbb', grain: 0.28, vary: 0.03 }, SHADE = { color: '#b9ad9b', grain: 0.35, vary: 0.04 }, INLAY = { color: '#5b4a44', grain: 0.2, vary: 0.1 }, RED = { color: '#9a4d38', grain: 0.55, vary: 0.08 }

/** Two-centred pointed arch, as an outline for holes and frames. */
function arch(cx: number, y: number, w: number, h: number, seg = 4, q = 1.22): P2[] {
  const r = w / 2, R = r * q, top = Math.acos((R - r) / R), rise = R * Math.sin(top), s = y + h - rise, p: P2[] = [[cx - r, y], [cx + r, y]]
  for (let i = 0; i <= seg; i++) { const a = (top * i) / seg; p.push([cx + r - R + Math.cos(a) * R, s + Math.sin(a) * R]) }
  for (let i = seg - 1; i >= 0; i--) { const a = (top * i) / seg; p.push([cx - r + R - Math.cos(a) * R, s + Math.sin(a) * R]) }
  return p
}
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

export function build(k: Kit) {
  const Z = -0.55, PL = 0.34 // centre of the plinth, height of the plinth
  // ---------- ground: river to the north, garden to the south
  const height = (x: number, z: number) => (z < -3.05 ? 0.1 - 0.4 * smooth(-3.05, -3.5, z) : 0.1) + 0.012 * k.noise(x * 3, z * 3)
  k.island({ radius: 4.5, rings: 30, height, grain: 0.6, moss: 0.15, color: (x, z) => {
    const r = Math.hypot(x, z), ax = Math.abs(x)
    let c = mix('#37592f', '#4d7038', 0.5 + 0.5 * k.noise(x * 2, z * 2))
    if (z < 2.15 && z > -3.1) c = mix('#8b5540', '#a06a50', 0.5 + 0.5 * k.noise(x * 5, z * 5))
    if (z >= 2.15 && ax < 0.62) c = '#a3715a'
    if (z < -3.1) c = '#6f6145'
    return mix(c, '#14252c', 0.9 * smooth(3.85, 4.45, r))
  } })
  k.water(k.sea(4.45, 0.03, 40), { color: '#0f3a50', foam: 0.04 })

  // ---------- the long pool with its cypresses
  for (const s of [-1, 1]) k.add(k.box(0.07, 0.05, 2.0, 0), { color: '#cbb9a4', grain: 0.3 }, { x: s * 0.31, y: 0.09, z: 3.2 })
  k.add(k.box(0.69, 0.05, 0.07, 0), { color: '#cbb9a4', grain: 0.3 }, { y: 0.09, z: 2.2 })
  k.water(k.soup([[-0.28, 0.128, 2.22], [-0.28, 0.128, 4.2], [0.28, 0.128, 4.2], [-0.28, 0.128, 2.22], [0.28, 0.128, 4.2], [0.28, 0.128, 2.22]]), { color: '#164a63', foam: 0 })
  const cypress = (x: number, z: number, s: number) => k.add(k.lathe([[0.02, 0], [0.13, 0.12], [0.165, 0.5], [0.12, 1.0], [0.0, 1.5]], 7), { color: k.pick(['#2a5a38', '#24502f', '#31633a']), grain: 0.9, anim: 'sway' }, { x, y: 0.1, z, s, sx: k.rnd(0.85, 1.15), ry: k.rnd(6) })
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cypress(s * (0.62 + k.rnd(-0.01, 0.01)), 2.3 + i * 0.32, k.rnd(0.27, 0.33))
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { k.lamp(s * 0.47, 0.17, 2.45 + i * 0.5, { power: 0.4, reach: 0.45 }); k.add(k.box(0.035, 0.05, 0.035, 0), { color: '#FFC070', emit: 0.8, anim: 'flicker' }, { x: s * 0.47, y: 0.11, z: 2.45 + i * 0.5 }) }
  // round garden trees on the lawns
  const bush = (x: number, z: number, r: number) => { for (let i = 0; i < 3; i++) k.add(k.at(k.sphere(r * k.rnd(0.75, 1), 7, 5), { sy: 0.9 }), { color: k.pick(['#2f5d34', '#3a6c3a', '#28522f']), grain: 0.95, anim: 'sway' }, { x: x + k.rnd(-0.6, 0.6) * r, y: 0.1 + r * (0.5 + i * 0.35), z: z + k.rnd(-0.6, 0.6) * r }); k.add(k.cyl(0.02, 0.03, r, 5), '#4a3526', { x, y: 0.08, z }) }
  for (const s of [-1, 1]) for (const [x, z, r] of [[1.3, 2.75, 0.2], [1.75, 3.1, 0.17], [1.15, 3.45, 0.18], [2.2, 2.6, 0.21], [2.55, 2.95, 0.17], [1.7, 3.65, 0.15], [3.0, 2.45, 0.19]]) bush(s * x + k.rnd(-0.08, 0.08), z + k.rnd(-0.08, 0.08), r)

  k.in({ z: Z }, () => {
    // ---------- plinth: red terrace, then the white one with its blind arches
    k.add(k.box(5.35, 0.06, 5.35, 0), RED, { y: 0.09 })
    k.in({ y: 0.12 }, () => {
      const P = 4.9
      k.add(k.box(P - 0.08, PL, P - 0.08, 0), SHADE)
      k.add(k.box(P + 0.06, 0.045, P + 0.06, 0), MARBLE, { y: PL - 0.02 })
      for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2 }, () => {
        const n = i === 0 ? 19 : 9, hs: P2[][] = []
        for (let j = 0; j < n; j++) hs.push(arch(-P / 2 + (P / n) * (j + 0.5), 0.05, (P / n) * 0.62, 0.23, 2))
        k.add(k.extrude(rect(-P / 2, P / 2, 0, PL - 0.02), 0.045, hs), MARBLE, { z: P / 2 - 0.02 })
      })
      // steps up the middle
      for (let i = 0; i < 6; i++) k.add(k.box(0.5, PL * (1 - i / 6), 0.05, 0), MARBLE, { z: P / 2 + 0.03 + i * 0.05 })
    })
    k.in({ y: 0.12 + PL }, () => { tomb(k); for (const x of [-1, 1]) for (const z of [-1, 1]) k.in({ x: x * 2.18, z: z * 2.18 }, () => minaret(k)) })
    // ---------- the mosque (west) and its answer (east)
    for (const s of [-1, 1]) k.in({ x: s * 3.55, y: 0.12, z: 0, ry: (-s * Math.PI) / 2 }, () => sideHall(k))
  })
  // ---------- river mist and the soft rim
  for (let i = 0; i < 12; i++) k.mist(k.rnd(-3, 3), 0.25, k.rnd(-3.9, -3.3), k.rnd(0.6, 1.0), 0.24, '#a9c6d8')
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.0), 0.22) }
}

function tomb(k: Kit) {
  const W = 2.96, cut = 0.43, H = 1.28, D = 0.17, flat = W - 2 * cut, bay = (flat - 1.04) / 2
  // the core, set back behind the front walls
  const oct = (w: number, c: number, y: number): P3[] => { const h = w / 2, e = h - c; return [[-e, y, h], [e, y, h], [h, y, e], [h, y, -e], [e, y, -h], [-e, y, -h], [-h, y, -e], [-h, y, e]] }
  k.add(k.hull([...oct(W - 2 * D, cut - D * 0.6, 0), ...oct(W - 2 * D, cut - D * 0.6, H - 0.02)]), { color: '#a89a86', grain: 0.4 })
  const niche = (cx: number, y: number, w: number, h: number, z: number) => {
    k.add(k.extrude(arch(cx, y + 0.02, w * 0.62, h * 0.72, 2), 0.02), { color: '#8d7c66', grain: 0.3 }, { z: z + 0.005 })
    k.add(k.extrude(arch(cx, y + 0.03, w * 0.4, h * 0.52, 2), 0.02), { color: '#E8A050', emit: k.rnd(0.16, 0.26), anim: 'window' }, { z: z + 0.012 })
  }
  for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2 }, () => {
    // side bays: two pointed niches, one above the other
    for (const s of [-1, 1]) {
      const cx = s * (0.52 + bay / 2), w = bay * 0.6
      k.add(k.extrude(rect(cx - bay / 2, cx + bay / 2, 0, H), D, [arch(cx, 0.06, w, 0.52, 4), arch(cx, 0.68, w, 0.5, 4)]), MARBLE, { z: W / 2 - D / 2 })
      niche(cx, 0.05, w, 0.52, W / 2 - D); niche(cx, 0.67, w, 0.5, W / 2 - D)
      for (const y of [0.625, H - 0.05]) k.add(k.box(bay * 0.86, 0.012, 0.012, 0), INLAY, { x: cx, y, z: W / 2 + 0.002 })
      for (const e of [-1, 1]) k.add(k.box(0.01, H * 0.9, 0.01, 0), INLAY, { x: cx + e * bay * 0.42, y: 0.05, z: W / 2 + 0.002 })
    }
    // the great central arch
    const PH = 1.6, PW = 1.06, z0 = W / 2 + 0.09
    k.add(k.extrude(rect(-PW / 2, PW / 2, 0, PH), 0.27, [arch(0, 0.0001, 0.66, 1.2, 6)]), MARBLE, { z: z0 - 0.135 })
    k.add(k.box(PW + 0.04, 0.05, 0.31, 0), MARBLE, { y: PH, z: z0 - 0.135 })
    // dark inlaid band round the arch, and flowers in the corners
    for (const s of [-1, 1]) { k.add(k.box(0.045, 1.4, 0.01, 0), INLAY, { x: s * 0.42, y: 0.04, z: z0 + 0.002 }); k.add(k.extrude([[s * 0.36, 1.32], [s * 0.36, 0.98], [s * 0.3, 1.1], [s * 0.14, 1.24], [s * 0.06, 1.32]], 0.008), { color: '#8a4a3c', grain: 0.3 }, { z: z0 + 0.003 }) }
    k.add(k.box(0.885, 0.045, 0.01, 0), INLAY, { y: 1.4, z: z0 + 0.002 })
    // inside: door, upper window, warm lamp
    const zi = W / 2 - D
    k.add(k.extrude(rect(-0.34, 0.34, 0, 1.2), 0.03, [arch(0, 0.0001, 0.3, 0.5, 4), arch(0, 0.62, 0.3, 0.42, 4)]), SHADE, { z: zi + 0.015 })
    k.add(k.extrude(arch(0, 0.0, 0.32, 0.52, 3), 0.004), { color: '#F0A04A', emit: 0.42, anim: 'window' }, { z: zi + 0.004 }); k.add(k.extrude(arch(0, 0.62, 0.32, 0.43, 3), 0.004), { color: '#E8984A', emit: 0.3, anim: 'window' }, { z: zi + 0.004 })
    for (const x of [-0.05, 0.05]) for (const y of [0, 0.62]) k.add(k.box(0.012, 0.44, 0.012, 0), SHADE, { x, y, z: zi + 0.02 })
    for (const y of [0.16, 0.3, 0.76, 0.88]) k.add(k.box(0.3, 0.012, 0.012, 0), SHADE, { y, z: zi + 0.02 })
    k.lamp(0, 0.16, z0 - 0.02, { power: i === 0 ? 2.6 : 1.4, reach: 0.62, color: '#ffbd70' })
    // slender pinnacles
    for (const s of [-1, 1]) for (const [x, z, h] of [[s * (PW / 2 - 0.01), z0 - 0.02, PH + 0.22], [s * (flat / 2), W / 2 - 0.02, H + 0.24]] as P3[]) { k.add(k.cyl(0.02, 0.022, h, 5), MARBLE, { x, z }); k.add(k.lathe([[0.012, 0], [0.036, 0.03], [0.03, 0.06], [0.008, 0.1], [0.0, 0.14]], 6), MARBLE, { x, y: h, z }) }
    // cut corner: two niches as well
    const cw = cut * Math.SQRT2, cz = (W / 2 - cut / 2) * Math.SQRT2 - 0.0
    k.in({ ry: Math.PI / 4 }, () => {
      k.add(k.extrude(rect(-cw / 2, cw / 2, 0, H), 0.12, [arch(0, 0.06, cw * 0.56, 0.52, 4), arch(0, 0.68, cw * 0.56, 0.5, 4)]), MARBLE, { z: cz - 0.06 })
      niche(0, 0.05, cw * 0.56, 0.52, cz - 0.115); niche(0, 0.67, cw * 0.56, 0.5, cz - 0.115)
      k.add(k.box(cw * 0.86, 0.012, 0.012, 0), INLAY, { y: 0.625, z: cz + 0.002 })
      k.lamp(0, 0.05, cz + 0.42, { power: 1.35, reach: 0.72, color: '#ffc27a' })
    })
    // floodlights on the terrace, between the bays
    for (const s of [-1, 1]) k.lamp(s * 0.86, 0.05, W / 2 + 0.44, { power: 1.35, reach: 0.72, color: '#ffc27a' })
  })
  // parapet
  k.add(k.hull([...oct(W + 0.05, cut, H - 0.01), ...oct(W + 0.05, cut, H + 0.05)]), MARBLE)
  // ---------- drum and great dome
  k.in({ y: H + 0.04 }, () => {
    k.add(k.cyl(0.665, 0.68, 0.4, 32), MARBLE)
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
  k.ring(8, r * 0.86, () => k.add(k.box(r * 0.17, h, r * 0.17, 0), MARBLE))
  k.add(k.cyl(r * 1.02, r * 0.98, h * 0.2, 8), MARBLE, { y: h * 0.82 }); k.add(k.cyl(r * 1.0, r * 1.3, 0.025, 12), MARBLE, { y: h })
  k.add(k.lathe([[r * 0.92, h + 0.02], [r * 1.02, h + r * 0.3], [r * 0.98, h + r * 0.6], [r * 0.72, h + r * 0.98], [r * 0.32, h + r * 1.25], [r * 0.06, h + r * 1.42], [0.006, h + r * 1.75], [0.003, h + r * 2.0]], 16), MARBLE)
  k.add(k.cyl(r * 0.3, r * 0.3, 0.02, 6), { color: '#FFC27A', emit: 0.5 }, { y: 0.03 }); k.lamp(0, h * 0.45, 0, { power: 0.75, reach: 0.42, color: '#ffbd70' })
}

function minaret(k: Kit) {
  k.add(k.cyl(0.2, 0.215, 0.1, 8), SHADE)
  const H = 2.0, r = (t: number) => 0.142 - 0.046 * t
  for (let i = 0; i < 3; i++) {
    const a = i / 3, b = (i + 1) / 3
    k.add(k.cyl(r(b), r(a), H / 3 - 0.02, 12), MARBLE, { y: 0.08 + a * H })
    k.add(k.cyl(r(b) + 0.062, r(b) + 0.01, 0.055, 12), SHADE, { y: 0.08 + b * H - 0.055 }); k.add(k.cyl(r(b) + 0.066, r(b) + 0.066, 0.035, 12), MARBLE, { y: 0.08 + b * H })
  }
  k.in({ y: 0.08 + H + 0.03 }, () => {
    k.ring(8, 0.085, () => k.add(k.box(0.018, 0.16, 0.018, 0), MARBLE)); k.add(k.cyl(0.1, 0.135, 0.022, 10), MARBLE, { y: 0.16 })
    k.add(k.lathe([[0.09, 0.18], [0.1, 0.22], [0.085, 0.27], [0.04, 0.32], [0.008, 0.36], [0.003, 0.44]], 10), MARBLE)
    k.lamp(0, 0.09, 0, { power: 0.5, reach: 0.3, color: '#ffbd70' })
  })
  // light at the foot, on the side facing the garden
  k.lamp(0, 0.06, 0.36, { power: 1.05, reach: 0.6, color: '#ffc27a' })
}

/** Red sandstone hall with three white domes; its front faces the tomb. */
function sideHall(k: Kit) {
  const L = 2.0, D = 0.62, H = 0.62
  k.add(k.box(L, H, D - 0.08, 0), RED, { z: -0.04 })
  k.add(k.extrude(rect(-L / 2, L / 2, 0, H), 0.08, [arch(-0.66, 0.0001, 0.3, 0.46), arch(0.66, 0.0001, 0.3, 0.46)]), RED, { z: D / 2 - 0.04 })
  k.add(k.extrude(rect(-0.33, 0.33, 0, H + 0.16), 0.14, [arch(0, 0.0001, 0.42, 0.6)]), RED, { z: D / 2 + 0.01 })
  k.add(k.box(0.68, 0.025, 0.18, 0), MARBLE, { y: H + 0.16, z: D / 2 + 0.01 }); k.add(k.box(L + 0.04, 0.025, D + 0.04, 0), MARBLE, { y: H })
  for (const x of [-0.66, 0, 0.66]) k.add(k.lathe([[0.2, 0], [0.2, 0.06], [0.235, 0.14], [0.225, 0.24], [0.15, 0.35], [0.05, 0.42], [0.008, 0.46], [0.004, 0.54]].map(([r, y]) => [r * (x ? 0.85 : 1.1), y * (x ? 0.9 : 1.1)] as P2), 14), MARBLE, { x, y: H + 0.02 })
  for (const x of [-0.97, 0.97]) for (const z of [-0.27, 0.27]) { k.add(k.cyl(0.05, 0.06, H + 0.1, 8), RED, { x, z }); k.add(k.lathe([[0.05, 0], [0.062, 0.04], [0.04, 0.09], [0.004, 0.13]], 8), MARBLE, { x, y: H + 0.1, z }) }
  for (const x of [-0.66, 0, 0.66]) k.lamp(x, 0.1, D / 2 + (x ? 0.1 : 0.16), { power: 0.9, reach: 0.5, color: '#ffad5a' })
}
