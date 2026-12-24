import { type Kit, type M, type P3, type P2, mix, lerp } from '../tools/kit.ts'
import { blob, blooms, bulb, bulbGeo, palm, pane, rim, rod, soft, strip, win } from './london.ts'

// St. Louis Cathedral behind Jackson Square. It faces the river in the south-east; the Cabildo stands on its left, the Presbytere on its right.
export const meta = { viewFrom: 137, height: 5.0, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.5, coarse: 2 }
const CREAM: M = { color: '#d6cfbd', grain: 0.22, vary: 0.03 }, TRIM: M = { color: '#e0dac9', grain: 0.12, vary: 0.02 }, SLATE: M = { color: '#58566a', grain: 0.5 }, GOLD: M = { color: '#e0a83e', metal: 0.7, grain: 0.1 }, IRON: M = { color: '#27343a', grain: 0.1, metal: 0.2 }

function cathedral(k: Kit) {
  const cornice = (w: number, y: number, z: number, d = 0.14) => { k.add(k.box(w, 0.045, d, 0), TRIM, { y, z }); k.add(k.box(w * 0.99, 0.04, d * 0.6, 0), TRIM, { y: y - 0.04, z: z - 0.02 }) }
  // nave
  k.add(k.box(2.2, 1.55, 2.3, 0), CREAM, { z: -1.35 }); k.add(k.gable(2.42, 0.62, 2.35), SLATE, { y: 1.55, z: -1.35, ry: Math.PI / 2 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) win(k, s * 1.1, 0.5, -0.55 - i * 0.42, 0.16, 0.6, { ry: (s * Math.PI) / 2, emit: 0.4, frame: TRIM })
  // front wall in three storeys, the middle bay set forward
  k.add(k.box(1.62, 2.28, 0.4, 0), CREAM, { z: -0.12 }); k.add(k.box(0.86, 2.28, 0.14, 0), CREAM, { z: 0.14 }); k.add(k.box(2.46, 1.62, 0.3, 0), CREAM, { z: -0.16 })
  for (const s of [-1, 1]) { k.add(k.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.1], [0.08, 0.2], [0, 0.4], [-0.08, 0.2], [-0.2, 0.1]], 0.2), CREAM, { x: s * 1.0, y: 1.62, z: -0.14 }); k.add(rod([s, 2.0, -0.14], [s, 2.2, -0.14], 0.009), IRON); k.add(rod([s * 1.0 - 0.05, 2.12, -0.14], [s * 1.0 + 0.05, 2.12, -0.14], 0.009), IRON) }
  for (const [y, w] of [[0.74, 2.5], [1.44, 2.5], [2.24, 1.7]]) { cornice(w, y, 0.05, 0.16); cornice(0.96, y, 0.21, 0.14) }
  // paired columns on every storey
  for (const [y, h] of [[0.0, 0.7], [0.79, 0.6], [1.49, 0.68]]) for (const [x, z] of [[-0.39, 0.235], [-0.28, 0.235], [0.28, 0.235], [0.39, 0.235], [-0.76, 0.1], [-0.65, 0.1], [0.65, 0.1], [0.76, 0.1]]) { k.add(soft(rod([x, y, z], [x, y + h, z], 0.034, 7, 0.029)), TRIM); k.add(k.box(0.085, 0.035, 0.085, 0), TRIM, { x, z, y: y + h - 0.035 }) }
  // doors, windows, clock, pediment
  k.add(pane(k, 0.38, 0.62, 0), TRIM, { z: 0.216 }); win(k, 0, 0, 0.222, 0.28, 0.54, { emit: 0.4, color: '#FFB24A' }); k.add(strip(k, [0, 0, 0.24], [0, 0.4, 0.24], 0.016), '#6a4326'); k.add(strip(k, [-0.14, 0.4, 0.24], [0.14, 0.4, 0.24], 0.016), '#6a4326')
  for (const x of [-0.085, 0.085]) win(k, x, 0.86, 0.212, 0.12, 0.36, { emit: 0.42, frame: TRIM }); win(k, 0, 1.52, 0.212, 0.09, 0.2, { emit: 0.35 })
  for (const s of [-1, 1]) { win(k, s * 0.535, 0.84, 0.082, 0.13, 0.36, { emit: 0.34, frame: TRIM }); win(k, s * 0.535, 1.55, 0.082, 0.11, 0.34, { emit: 0.34, frame: TRIM }); win(k, s * 1.0, 0.82, -0.008, 0.16, 0.4, { emit: 0.34, frame: TRIM }); k.add(pane(k, 0.2, 0.42, 0), { color: '#7a5434', grain: 0.4 }, { x: s * 1.0, y: 0, z: 0.0 }); k.add(k.extrude([[-0.16, 0], [0.16, 0], [0, 0.07]], 0.08), TRIM, { x: s * 1.0, y: 0.48, z: 0.02 }) }
  k.add(k.cyl(0.16, 0.16, 0.03, 18), TRIM, { y: 1.93, z: 0.2, rx: Math.PI / 2 }); k.add(k.cyl(0.13, 0.13, 0.012, 18), { color: '#FFE6BE', emit: 0.3 }, { y: 1.93, z: 0.23, rx: Math.PI / 2 }); k.add(strip(k, [0, 1.93, 0.248], [0, 2.03, 0.248], 0.013), '#1f1a16'); k.add(strip(k, [0, 1.93, 0.248], [0, 1.99, 0.248], 0.018), '#1f1a16'); for (let i = 0; i < 12; i++) { const a = i * 0.5236; k.add(strip(k, [Math.sin(a) * 0.1, 1.93 + Math.cos(a) * 0.1, 0.247], [Math.sin(a) * 0.122, 1.93 + Math.cos(a) * 0.122, 0.247], 0.01), '#1f1a16') }
  k.add(k.extrude([[-0.52, 0], [0.52, 0], [0, 0.2]], 0.16), TRIM, { y: 2.27, z: 0.17 }); k.add(k.box(1.74, 0.13, 0.3, 0), CREAM, { y: 2.27, z: -0.12 })
  // the two six-sided towers with their spires
  for (const s of [-1, 1]) k.in({ x: s * 1.42, z: -0.02 }, () => {
    k.add(k.cyl(0.315, 0.32, 2.1, 6, true), CREAM, { ry: Math.PI / 6 }); for (const y of [0.0, 0.72, 1.4, 2.06]) k.add(k.at(k.cyl(0.365, 0.345, 0.065, 6), { ry: Math.PI / 6 }), TRIM, { y })
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, r = 0.278; k.in({ ry: a }, () => { win(k, 0, 0.86, r, 0.13, 0.36, { emit: 0.34, frame: TRIM }); win(k, 0, 1.54, r - 0.002, 0.12, 0.34, { emit: 0.34, frame: TRIM }) }) }
    k.add(k.cone(0.335, 1.32, 8), SLATE, { y: 2.12 }); k.add(rod([0, 3.4, 0], [0, 3.7, 0], 0.012), IRON); k.add(bulbGeo(0.035), GOLD, { y: 3.47 })
  })
  // the central tower: louvred belfry, tall spire with small gables, cross
  k.in({ z: -0.12 }, () => {
    k.add(k.box(0.86, 0.86, 0.72, 0), CREAM, { y: 2.3 }); k.add(k.box(0.98, 0.07, 0.84, 0), TRIM, { y: 3.12 }); k.add(k.box(0.94, 0.05, 0.8, 0), TRIM, { y: 2.42 }); for (const x of [-0.38, 0.38]) for (const z of [-0.33, 0.33]) k.add(k.box(0.13, 0.7, 0.1, 0), TRIM, { x, y: 2.44, z })
    for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, d = q % 2 ? 0.43 : 0.36; k.in({ ry: a, y: 2.52 }, () => { k.add(pane(k, 0.52, 0.56, 0), TRIM, { z: d + 0.004 }); for (const x of [-0.115, 0.115]) win(k, x, 0.03, d + 0.002, 0.16, 0.34, { emit: 0.42 }); for (const x of [-0.115, 0.115]) for (let i = 0; i < 4; i++) k.add(strip(k, [x - 0.08, 0.07 + i * 0.065, d + 0.02], [x + 0.08, 0.07 + i * 0.065, d + 0.02], 0.022), '#8d8672') }) }
    k.add(k.cone(0.47, 1.62, 8), SLATE, { y: 3.18, ry: Math.PI / 8 }); for (let q = 0; q < 4; q++) k.in({ ry: (q * Math.PI) / 2, y: 3.24 }, () => { k.add(k.extrude([[-0.1, 0], [0.1, 0], [0.1, 0.3], [0, 0.46], [-0.1, 0.3]], 0.12), { color: '#7f8f8a', grain: 0.3 }, { z: 0.36 }); win(k, 0, 0.05, 0.42, 0.1, 0.26, { emit: 0.35 }) })
    k.add(bulbGeo(0.045), GOLD, { y: 4.8 }); k.add(rod([0, 4.78, 0], [0, 5.15, 0], 0.017), GOLD); k.add(rod([-0.09, 5.02, 0], [0.09, 5.02, 0], 0.017), GOLD)
  })
  // light
  const L = '#ffc988'
  for (const [x, p] of [[-1.42, 1.25], [-0.82, 1.2], [-0.32, 1.35], [0.32, 1.35], [0.82, 1.2], [1.42, 1.25]]) k.lamp(x, 0.14, 0.72, { power: p, reach: 0.85, color: L })
  for (const x of [-0.6, 0.6]) k.lamp(x, 1.5, 0.62, { power: 0.75, reach: 0.62, color: L }); for (const x of [-0.3, 0.3]) k.lamp(x, 2.5, 0.72, { power: 0.75, reach: 0.6, color: L }); for (const x of [-1.42, 1.42]) k.lamp(x, 1.55, 0.58, { power: 0.5, reach: 0.55, color: L })
  for (const s of [-1, 1]) for (const z of [-0.8, -1.9]) k.lamp(s * 1.5, 0.3, z, { power: 0.9, reach: 0.8, color: L })
}

/** Cabildo and Presbytere: arcade below, tall windows above, mansard roof with dormers. */
function townHall(k: Kit) {
  const st: M = { color: '#cdb78f', grain: 0.35 }
  k.add(k.arcade(1.5, 0.5, 0.1, 7, 0.14, 0.38), st, { z: 0.36 }); k.add(k.box(1.46, 0.48, 0.5, 0), { color: '#8d7752', grain: 0.4 }, { z: -0.12 }); k.add(k.box(1.5, 0.52, 0.8, 0), st, { y: 0.5 }); for (const y of [0.49, 1.0]) k.add(k.box(1.58, 0.045, 0.9, 0), TRIM, { y })
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.214; win(k, x, 0.58, 0.4, 0.1, 0.32, { emit: 0.42, frame: TRIM }); if (i < 6) k.add(k.box(0.03, 0.46, 0.03, 0), TRIM, { x: x + 0.107, y: 0.52, z: 0.41 }) }
  k.add(k.extrude([[-0.3, 0], [0.3, 0], [0, 0.15]], 0.1), TRIM, { y: 1.04, z: 0.4 }); k.add(k.frustum(1.54, 0.84, 1.3, 0.56, 0.32), SLATE, { y: 1.04 }); for (const x of [-0.5, 0, 0.5]) k.in({ x, y: 1.1, z: 0.34 }, () => { k.add(k.extrude([[-0.075, 0], [0.075, 0], [0.075, 0.15], [0, 0.22], [-0.075, 0.15]], 0.12), TRIM); win(k, 0, 0.02, 0.062, 0.08, 0.13, { emit: 0.4 }) })
  k.add(k.cyl(0.09, 0.1, 0.18, 8), TRIM, { y: 1.34 }); k.add(k.dome(0.1, 1.2, 8), SLATE, { y: 1.52 }); k.lamp(-0.4, 0.2, 0.2, { power: 0.55, reach: 0.45, color: '#ff9f45' }); k.lamp(0.4, 0.2, 0.2, { power: 0.55, reach: 0.45, color: '#ff9f45' }); k.lamp(0, 0.5, 0.85, { power: 0.95, reach: 0.75, color: '#ffc27a' })
}

/** Red-brick row with two storeys of cast-iron lace galleries. Front +z, n bays of 0.24. */
function lacework(k: Kit, n: number) {
  const W = n * 0.24, bay = 0.24, z1 = 0.52
  k.add(k.box(W, 1.12, 0.56, 0), { color: '#9a4f38', grain: 0.5 }); k.add(k.gable(W + 0.04, 0.24, 0.64), SLATE, { y: 1.12 }); k.add(k.box(W + 0.04, 0.04, 0.6, 0), TRIM, { y: 1.1 })
  for (const y of [0.4, 0.78]) { k.add(k.box(W, 0.025, 0.28, 0), { color: '#5d5148', grain: 0.4 }, { y, z: 0.4 }); k.add(strip(k, [-W / 2, y + 0.04, z1 + 0.012], [W / 2, y + 0.04, z1 + 0.012], 0.018), IRON); k.add(strip(k, [-W / 2, y + 0.15, z1 + 0.012], [W / 2, y + 0.15, z1 + 0.012], 0.02), IRON) }
  k.add(k.box(W, 0.02, 0.3, 0), SLATE, { y: 1.13, z: 0.41, rx: 0.12 })
  for (let i = 0; i <= n; i++) { const x = -W / 2 + i * bay; k.add(strip(k, [x, 0, z1], [x, 1.12, z1], 0.02), IRON); if (i === n) break
    const c = x + bay / 2; k.add(k.box(0.1, 0.3, 0.02, 0), { color: k.pick(['#2f5f52', '#3a5a6a', '#6a4430']), grain: 0.3 }, { x: c, y: 0.02, z: 0.275 }); win(k, c, 0.05, 0.28, 0.07, 0.22, { point: -1, emit: 0.42 })
    for (const y of [0.4, 0.78]) {
      win(k, c, y + 0.03, 0.28, 0.1, 0.25, { point: -1, emit: k.rnd(0.25, 0.5), frame: '#2f5f52' }); const t = y + (y < 0.5 ? 0.38 : 0.34)
      for (let q = 0; q < 2; q++) { const a = x + q * 0.12; k.add(strip(k, [a, y + 0.045, z1 + 0.012], [a + 0.12, y + 0.145, z1 + 0.012], 0.013), IRON); k.add(strip(k, [a + 0.12, y + 0.045, z1 + 0.012], [a, y + 0.145, z1 + 0.012], 0.013), IRON) }
      for (const s of [-1, 1]) { k.add(strip(k, [c + s * 0.12, t - 0.12, z1 + 0.012], [c + s * 0.04, t - 0.025, z1 + 0.012], 0.016), IRON); k.add(strip(k, [c + s * 0.12, t - 0.055, z1 + 0.012], [c, t - 0.045, z1 + 0.012], 0.014), IRON) }
      if ((i + (y > 0.5 ? 1 : 0)) % 2 === 0) k.add(blob(k, 0.055, 0, 0.5), { color: k.pick(['#3d7d42', '#4f8f3f']), grain: 0.6, anim: 'sway' }, { x: c, y: t - 0.1, z: z1 + 0.02 })
      bulb(k, x + 0.03, y + 0.165, z1 + 0.02, 0.014, ['#FFD08A', '#b77bff', '#5fdc8a'][i % 3], 0.95); bulb(k, c + 0.03, y + 0.165, z1 + 0.02, 0.014, ['#5fdc8a', '#FFD08A', '#b77bff'][i % 3], 0.95)
    }
  }
  for (const s of [-1, 1]) { for (const y of [0.08, 0.46, 0.84]) for (const q of [-0.13, 0.13]) win(k, (s * W) / 2, y, q, 0.09, 0.22, { ry: (s * Math.PI) / 2, point: -1, emit: 0.42, frame: '#2f5f52' }); k.lamp(s * (W / 2 + 0.28), 0.2, 0.1, { power: 0.7, reach: 0.6, color: '#ffae4e' }) }
  for (let i = 0; i < 3; i++) { const x = (i - 1) * W * 0.32; k.lamp(x, 0.22, 0.44, { power: 0.6, reach: 0.5, color: '#ffae4e' }); k.lamp(x + 0.1, 0.66, 0.42, { power: 0.42, reach: 0.42, color: '#ffae4e' }) }
}

/** Live oak: short thick trunk, long level limbs, wide flat crown, hanging grey moss. */
function oak(k: Kit, x: number, z: number, s: number, fine = 1) {
  k.in({ x, z, y: 0.05, s, ry: k.rnd(6.28) }, () => {
    const bark = { color: '#5b4735', grain: 0.9, moss: 0.35 }; k.add(soft(rod([0, -0.05, 0], [0.04, 0.4, 0], 0.13, 7, 0.095)), bark)
    const leaf = ['#2f5f38', '#3d7040', '#28523a', '#4a7d3f']
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + k.rnd(0.35), r = k.rnd(0.62, 0.9), c = Math.cos(a), q = Math.sin(a), h = k.rnd(0.56, 0.74); k.add(soft(k.tube([[0.04, 0.32, 0], [c * r * 0.45, 0.47, q * r * 0.45], [c * r, h, q * r]], 0.045, 5, true, 4)), bark)
      for (const [e, w, u] of [[1.0, 0.27, 0.1], [0.62, 0.29, 0.24], [0.9, 0.2, 0.26]]) { const b = a + (e === 0.9 ? 0.5 : k.rnd(-0.15, 0.15)); if (fine || e !== 0.9) k.add(blob(k, w * k.rnd(0.9, 1.15) * (fine ? 1 : 1.2), fine, 0.7), { color: k.pick(leaf), grain: 1, anim: 'sway', vary: 0.14 }, { x: Math.cos(b) * r * e, y: h + u + k.rnd(-0.03, 0.05), z: Math.sin(b) * r * e, sy: 0.78, ry: k.rnd(6) }) }
      for (let m = 0; m < 5; m++) { const b = a + k.rnd(-0.5, 0.5), e = r * k.rnd(0.85, 1.28), L = k.rnd(0.2, 0.36), mx = Math.cos(b) * e, mz = Math.sin(b) * e, w = 0.04, tx = -Math.sin(b) * w, tz = Math.cos(b) * w; k.add(k.soup([[mx - tx, h + 0.05, mz - tz], [mx + tx, h + 0.05, mz + tz], [mx + tx * 0.2, h - L, mz]]), { color: '#93a084', grain: 0.5, anim: 'sway' }) }
      for (const [d, e, u] of [[0, 1.3, 0.12], [0.35, 1.22, 0.02], [0.2, 0.85, 0.4]]) bulb(k, Math.cos(a + d) * r * e, h + u, Math.sin(a + d) * r * e, 0.026, k.pick(['#FFD08A', '#FFB24A', '#FFE0A8']))
    }
    k.add(blob(k, 0.36, 1, 0.6), { color: '#356a3c', grain: 1, anim: 'sway' }, { y: 0.95, sy: 0.7 }); k.lamp(0.3, 0.26, 0.35, { power: 1.0, reach: 0.9, color: '#ffbe6a' })
  })
}

export function build(k: Kit) {
  k.in({ ry: Math.PI - (142 * Math.PI) / 180 }, () => {   // here +z looks towards the river
    const cz = 2.05, path = (x: number, z: number) => { const r = Math.hypot(x, (z - cz) * 1.05); return (Math.abs(x) < 0.17 && z > 0.9) || Math.abs(r - 0.62) < 0.13 || (r < 1.9 && r > 0.6 && Math.abs(Math.abs(x) - Math.abs(z - cz) * 1.2) < 0.1) || z < 0.98 || Math.abs(x) > 2.02 }
    k.island({ rings: 25, height: () => 0.05, grain: 0.7, moss: 0.25, color: (x, z) => (path(x, z) ? mix('#8a7d69', '#a3947a', 0.5 + 0.5 * k.noise(x * 6, z * 6)) : mix('#3f7a38', '#5c9142', 0.5 + 0.5 * k.noise(x * 3, z * 3))) })
    k.in({ y: 0.05, z: -0.55 }, () => cathedral(k)); for (const s of [-1, 1]) k.in({ x: s * 2.62, y: 0.05, z: -0.72 }, () => townHall(k))
    for (const s of [-1, 1]) k.in({ x: s * 3.12, y: 0.05, z: 1.5, ry: -s * 1.2 }, () => lacework(k, 8))
    // the square: fountain, hedges, iron fence, lamps, oaks
    k.in({ y: 0.05, z: cz }, () => {
      k.add(k.lathe([[0.4, 0], [0.42, 0.1], [0.36, 0.11], [0.34, 0.05]], 20), { color: '#b8ab92', grain: 0.6 }); k.add(k.lathe([[0.08, 0], [0.05, 0.12], [0.05, 0.24], [0.19, 0.3], [0.2, 0.33], [0.04, 0.32], [0.035, 0.44], [0.09, 0.47], [0.09, 0.49], [0.0, 0.5]], 12), { color: '#7f8f8a', grain: 0.4, metal: 0.3 })
      k.water(k.at(k.cyl(0.36, 0.36, 0.01, 20), { y: 0.07 }), { color: '#1b5a72', foam: 0.3 }); for (let i = 0; i < 8; i++) { const a = i * 0.785, c = Math.cos(a), q = Math.sin(a), g = k.soup([[c * 0.18 - q * 0.025, 0.32, q * 0.18 + c * 0.025], [c * 0.18 + q * 0.025, 0.32, q * 0.18 - c * 0.025], [c * 0.25 + q * 0.035, 0.08, q * 0.25 - c * 0.035], [c * 0.18 - q * 0.025, 0.32, q * 0.18 + c * 0.025], [c * 0.25 + q * 0.035, 0.08, q * 0.25 - c * 0.035], [c * 0.25 - q * 0.035, 0.08, q * 0.25 + c * 0.035]], [[0, 0], [0.2, 0], [0.2, 0.6], [0, 0], [0.2, 0.6], [0, 0.6]]); k.water(g, { color: '#5a9ab5', foam: 0.5, fall: 1 }) }
      k.lamp(0, 0.2, 0.3, { power: 0.9, reach: 0.7, color: '#ffd59a' })
    })
    oak(k, -1.5, 2.72, 0.85); oak(k, 1.48, 2.6, 0.88); oak(k, -1.52, 1.35, 0.66, 0); oak(k, 1.55, 1.3, 0.66, 0)
    for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-1.05, 0.62], [1.05, 0.62], [-0.3, 3.2], [0.3, 3.2], [-0.85, 2.05], [0.85, 2.05], [-2.18, 2.2], [2.18, 2.2]]) { k.add(rod([x, 0.05, z], [x, 0.5, z], 0.017, 5, 0.011), IRON); k.add(k.box(0.06, 0.09, 0.06, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x, y: 0.5, z }); k.add(k.cone(0.055, 0.05, 4), IRON, { x, y: 0.59, z, ry: 0.785 }); k.lamp(x, 0.5, z + 0.08, { power: 0.6, reach: 0.6 }) }
    const fence = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.075), f: P3 = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L]; for (const y of [0.1, 0.24]) k.add(strip(k, [a[0], y, a[1]], [b[0], y, b[1]], 0.014, f), IRON); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); k.add(k.soup([[x - f[2] * 0.008, 0.05, z + f[0] * 0.008], [x + f[2] * 0.008, 0.05, z - f[0] * 0.008], [x, 0.3, z]]), IRON) } }
    fence([-2.0, 0.98], [-0.25, 0.98]); fence([0.25, 0.98], [2.0, 0.98]); fence([-1.75, 3.42], [-0.25, 3.42]); fence([0.25, 3.42], [1.75, 3.42])
    for (const x of [-0.25, 0.25]) for (const z of [0.98, 3.42]) { k.add(k.box(0.08, 0.34, 0.08, 0), { color: '#b8ab92', grain: 0.5 }, { x, y: 0.05, z }); k.add(bulbGeo(0.045), { color: '#b8ab92' }, { x, y: 0.42, z }) }
    // clipped hedges round the beds, banana and palm clumps, camellias
    for (let i = 0; i < 32; i++) { const a = (i / 32) * 6.283, x = Math.sin(a) * 0.84, z = cz + Math.cos(a) * 0.8; if (path(x, z)) continue; k.add(blob(k, 0.085, 0, 0.35), { color: k.pick(['#2f6438', '#3d7a3c']), grain: 0.7 }, { x, y: 0.1, z }) }
    const bed = (x: number, z: number, s: number, thin = -0.1): [number, number, number, number] | null => (path(x, z) || Math.hypot(x, z - cz) < 0.8 || z > 3.35 || k.noise(x * 2.6 + 4, z * 2.6) < thin ? null : [x, z, 0.04, s])
    k.foliage(200, () => bed(k.rnd(-2, 2), k.rnd(1.05, 3.4), k.rnd(0.1, 0.2)), { kinds: ['bush', 'bush', 'fern', 'tuft'], leaf: ['#2f6b38', '#437f3f', '#26573a', '#64903f'] })
    blooms(k, 70, () => bed(k.rnd(-2, 2), k.rnd(1.05, 3.4), k.rnd(0.12, 0.19), -0.25), ['#e8568f', '#e9e2d4', '#d8382f', '#e8a0c0'], ['#2f6438', '#3d7a3c'])
    for (const [x, z, s] of [[-0.62, 3.1, 0.34], [0.66, 3.05, 0.36], [-1.95, 1.95, 0.4], [1.96, 1.9, 0.4]]) palm(k, x, z, 0.04, s, { h: 0.7, n: 11 })
    k.foliage(60, () => { const s = k.pick([-1, 1]), x = s * k.rnd(1.95, 3.5), z = k.rnd(-2.6, -1.4); return [x, z, 0.04, k.rnd(0.16, 0.32)] }, { kinds: ['tree', 'bush'], leaf: ['#2f6b38', '#26573a'] })
    // creole cottages behind
    for (const [x, z, a, c] of [[-2.2, -2.25, 0.2, '#c9803f'], [-1.5, -2.95, 0.1, '#5f93a0'], [2.25, -2.2, -0.2, '#d9a04e'], [1.55, -2.95, -0.1, '#b0584a'], [-3.0, -1.9, 0.4, '#7f9f6a'], [3.0, -1.9, -0.4, '#c98d6a']] as [number, number, number, string][]) k.in({ x, z, y: 0.05, ry: a }, () => { k.add(k.box(0.6, 0.36, 0.5, 0), { color: c, grain: 0.3 }); k.add(k.gable(0.7, 0.24, 0.62), SLATE, { y: 0.36 }); for (const s of [0, Math.PI]) k.in({ ry: s }, () => { for (const q of [-0.18, 0, 0.18]) win(k, q, 0.04, 0.25, 0.09, 0.22, { point: -1, frame: '#2f5f52', emit: 0.45 }) }); k.lamp(0, 0.2, -0.45, { power: 0.5, reach: 0.5 }) })
    rim(k, 24, 0.2)
  })
}
