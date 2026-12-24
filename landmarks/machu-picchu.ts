import { type Geo, type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, facing, grid, leafy, post, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Machu Picchu as everyone knows it: from the terraces by the Guardhouse at the south end, looking a little west of north
// over the roofless stone town to Huayna Picchu, with the small Huchuy Picchu to its left and the Urubamba far below.
export const meta = { viewFrom: 158, height: 4.4, radius: 4.5 }
export const bakeOptions = { fine: 0.26, coarse: 1.2 }

const STONE = ['#a59c8a', '#948b7a', '#b3aa98', '#8a8273']

export function build(k: Kit) {
  k.in({ ry: facing(meta.viewFrom) }, () => scene(k)) // +z towards the viewer, -x to the left (west)
  rim(k, 24, 0.22)
}

const T = 0.125 // height of one terrace
const LEVELS = 15

function scene(k: Kit) {
  const axis = (z: number) => 0.14 * Math.sin(z * 1.2)
  // the hill the town stands on: high at the back, falling to the viewer in steps
  const F = (x: number, z: number) => {
    const w = 0.09 * k.noise(x * 1.1 + 3, z * 1.1) + 0.03 * k.noise(x * 3.3, z * 3.3, 2), d = Math.abs(x - axis(z)) + w
    const along = z < 1.35 ? lerp(1.86, 1.16, (z + 1.6) / 2.95) : lerp(1.16, 0.02, Math.min(1, (z - 1.35 + w) / 2.35))
    return along - 1.5 * Math.pow(Math.max(0, d - 1.28 - 0.1 * smooth(0, 2, z)) / 1.25, 1.12)
  }
  const floor = (x: number, z: number) => Math.max(0.05, T * Math.floor(F(x, z) / T))
  // terraces: a stone wall and a grass strip for every level
  const reach = (a: number, y: number) => { let lo = 0, hi = 6; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (F(Math.sin(a) * m, -1.6 + Math.cos(a) * m) > y) lo = m; else hi = m } return lo }
  const A = 2.0, nu = 66, at = (u: number, y: number, y1: number, out = 0): P3 => { const a = (u * 2 - 1) * A, r = reach(a, y) + out; return [Math.sin(a) * r, y1, -1.6 + Math.cos(a) * r] }
  for (let l = 1; l < LEVELS; l++) {
    const y = l * T
    k.add(grid(nu, 1, (u, v) => at(u, y, y - T * (1 - v) + (v ? 0.012 * k.noise(u * 60, l) : -0.02), 0.03 * (1 - v)), { col: (_, u, v) => mix(mix('#8f8674', '#b8ae9a', 0.5 + 0.5 * k.noise(u * 47, l * 3)), '#6a6454', v ? 0 : 0.4) }), { color: '#ffffff', grain: 1, moss: 0.3, vary: 0.1 })
    if (l < LEVELS - 1) k.add(grid(nu, 1, (u, v) => { const p = at(u, y + v * T, y + 0.004, v ? 0.04 : 0); return p }, { col: (p, u, v) => mix(mix('#4f7d38', '#7fa04c', 0.5 + 0.5 * k.noise(p[0] * 2.2, p[2] * 2.2, l)), '#8d8466', v ? 0.12 : 0) }), { color: '#ffffff', grain: 0.7, moss: 0.1, vary: 0.05 })
  }
  k.add(grid(nu, 1, (u, v) => (v ? [0, (LEVELS - 1) * T + 0.004, -1.6] : at(u, (LEVELS - 1) * T, (LEVELS - 1) * T + 0.004)), {}), { color: '#6d9543', grain: 0.7 })
  // the valley floor and the feet of the mountains
  k.island({ rings: 24, height: (x, z) => 0.06 + 0.3 * smooth(0.9, 2.6, 2.6 - Math.abs(Math.hypot(x, z) - 1.6)) * (0.5 + 0.5 * k.fbm(x, z, 2)), grain: 0.95, moss: 0.6, color: (x, z) => mix('#24502f', '#3f6f38', 0.5 + 0.5 * k.noise(x * 3, z * 3)) })

  // Huayna Picchu, steep and blunt like a horn, and little Huchuy Picchu at its foot on the left
  const horn = (cx: number, cz: number, H: number, R: (a: number) => number, prof: [number, number][], n: number, m: number, seed: number, lean: number) => {
    const P = (t: number) => { let i = 1; while (i < prof.length - 1 && prof[i][0] < t) i++; const [a, p] = prof[i - 1], [b, q] = prof[i]; return lerp(p, q, (t - a) / (b - a)) }
    k.add(grid(n, m, (u, v) => {
      const a = -(u % 1) * 6.28319, t = Math.pow(v, 1.15), c = Math.cos(a), d = Math.sin(a), y = P(t) * H
      const rib = 0.3 * k.noise(c * 1.6 + seed, d * 1.6, y * 0.55) + 0.24 * k.noise(c * 4.5 + seed, d * 4.5, y * 0.9) + 0.07 * k.noise(c * 11, d * 11 + seed, y * 2.2), r = R(a) * t * (1 + rib)
      return [cx + d * r + lean * Math.pow(y / H, 2), Math.max(-0.05, y + 0.12 * k.noise(d * r * 3 + seed, c * r * 3) * smooth(0, 0.2, t)), cz + c * r]
    }, { col: ([x, y, z]) => { const g = k.noise(x * 3.4, y * 1.8, z * 3.4) + 0.5 * k.noise(x * 8, y * 5, z * 8); return mix(mix('#2f5c34', '#527f3e', 0.5 + 0.5 * k.noise(x * 2, z * 2, y)), mix('#6f6a60', '#9b9486', 0.5 + 0.5 * k.noise(x * 6, y * 2)), smooth(-0.12, 0.3, g + 0.1)) } }), { color: '#ffffff', grain: 1, moss: 0.4, vary: 0 })
  }
  horn(0.62, -2.3, 4.4, a => 1.75 + 0.34 * Math.sin(a) + 0.1 * Math.cos(a), [[0, 1], [0.08, 0.985], [0.17, 0.92], [0.27, 0.77], [0.36, 0.62], [0.46, 0.53], [0.6, 0.4], [0.8, 0.18], [1, 0]], 60, 24, 3, -0.2)
  horn(-1.12, -2.25, 2.72, () => 1.25, [[0, 1], [0.12, 0.95], [0.3, 0.72], [0.55, 0.42], [1, 0]], 34, 12, 21, 0.06)

  // ---------- the town
  // a roofless house: four rough walls, two of them pointed gables, doorways and small windows
  const house = (x: number, z: number, w: number, d: number, h: number, ry: number, o: { gable?: number; lit?: boolean; thatch?: boolean } = {}) => {
    const y = Math.min(floor(x - w / 2, z + d / 2), floor(x + w / 2, z + d / 2), floor(x, z)) - 0.02, t = 0.045, m = { color: k.pick(STONE), grain: 1, moss: 0.25, vary: 0.12 }, g = o.gable ?? 0.14, top = h + Math.max(0, floor(x, z) - y - 0.02)
    k.in({ x, y, z, ry }, () => {
      k.add(k.box(w, top, t, 0), m, { z: d / 2 }); k.add(k.box(w, top, t, 0), m, { z: -d / 2 })
      for (const s of [-1, 1]) { const X = s * (w / 2 - t / 2), a = X - t / 2, b = X + t / 2, D = d / 2; k.add(k.hull([a, b].flatMap(q => [[q, 0, -D], [q, 0, D], [q, top, D], [q, top + g, 0.01], [q, top + g, -0.01], [q, top, -D]] as P3[])), m) }
      const hole = (cx: number, b: number, q: number, hh: number): [P3, P3, P3, P3] => [[cx - q, b, d / 2 + t / 2 + 0.004], [cx + q, b, d / 2 + t / 2 + 0.004], [cx + q * 0.75, b + hh, d / 2 + t / 2 + 0.004], [cx - q * 0.75, b + hh, d / 2 + t / 2 + 0.004]]
      k.add(sheets(k, w > 0.27 ? [hole(-w * 0.22, top - h + 0.01, 0.026, 0.105), hole(w * 0.22, top - h + 0.01, 0.026, 0.105)] : [hole(0, top - h + 0.01, 0.03, 0.11)]), o.lit ? { color: '#ff9c3e', emit: 0.3, anim: 'flicker' } : { color: '#2a2622' })
      if (o.thatch) k.add(k.gable(w + 0.09, g + 0.07, d + 0.13), { color: '#94794a', grain: 0.95 }, { y: top - 0.01 })
      if (o.lit) k.lamp(0, top - h + 0.08, 0.0, { power: 0.8, reach: 0.32, color: '#ffa948' })
    })
  }
  // the west side: temples and the Intihuatana mound. The east side: rows of houses. Between them the long green plaza.
  let n = 0
  for (let row = 0; row < 8; row++) for (const s of [-1, 1]) for (let c = 0; c < 3; c++) {
    const z = -1.15 + row * 0.345 + k.rnd(-0.03, 0.03), x = axis(z) + (s > 0 ? 0.4 + c * 0.33 : -0.36 - c * 0.34) + k.rnd(-0.02, 0.02)
    if (s < 0 && row < 3 && c > 0 || s < 0 && row > 5 && c === 1 || k.rnd() < 0.07) continue
    house(x, z, k.rnd(0.25, 0.3), k.rnd(0.19, 0.24), k.rnd(0.13, 0.18), k.rnd(-0.08, 0.08), { gable: k.rnd(0.09, 0.15), lit: n++ % 2 === 0, thatch: n % 14 === 0 })
  }
  // the Temple of the Sun, the only curved wall
  k.in({ x: -0.72, y: floor(-0.72, 1.12) - 0.02, z: 1.0 }, () => { const w: Geo[] = []; for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.42; w.push(k.at(k.box(0.11, 0.24, 0.05, 0), { x: Math.sin(a) * 0.21, z: Math.cos(a) * 0.21, ry: a })) } w.forEach(g => k.add(g, { color: '#b3aa98', grain: 0.8, moss: 0.15, vary: 0.12 })); k.lamp(0, 0.1, 0, { power: 0.8, reach: 0.34, color: '#ffae52' }) })
  // the Intihuatana: a stepped mound with its carved stone
  k.in({ x: -0.92, y: floor(-0.92, -0.7), z: -0.72 }, () => { for (let i = 0; i < 4; i++) k.add(k.frustum(0.72 - i * 0.15, 0.62 - i * 0.13, 0.69 - i * 0.15, 0.59 - i * 0.13, 0.12), { color: STONE[i], grain: 0.95, moss: 0.35 }, { y: -0.12 + i * 0.1, ry: 0.06 * i }); k.add(k.frustum(0.14, 0.1, 0.1, 0.08, 0.05), { color: '#c0b7a4', grain: 0.6 }, { y: 0.29 }); k.add(k.frustum(0.05, 0.045, 0.035, 0.03, 0.11), { color: '#c0b7a4', grain: 0.6 }, { y: 0.33 }); k.lamp(0.42, 0.12, 0.42, { power: 1.1, reach: 0.4, color: '#ffae52' }) })
  // the great stair, from the lowest terrace up to the plaza
  for (let i = 0; i < 34; i++) { const z = 3.45 - i * 0.075, x = 0.2 + axis(z), y = Math.max(0.1, F(x, z)); k.add(k.box(0.19, 0.06, 0.08, 0), { color: k.pick(STONE), grain: 0.9 }, { x, y: y - 0.05, z }) }
  // the Guardhouse with its thatch, on the left above the terraces, and a few llamas
  k.in({ x: -1.05, y: floor(-1.05, 1.98), z: 1.86, ry: 0.3, s: 1.15 }, () => { k.add(k.box(0.42, 0.18, 0.22, 0), { color: '#a59c8a', grain: 0.95, moss: 0.2 }); for (const x of [-0.12, 0, 0.12]) k.add(sheets(k, [[[x - 0.03, 0.02, 0.113], [x + 0.03, 0.02, 0.113], [x + 0.024, 0.13, 0.113], [x - 0.024, 0.13, 0.113]]]), { color: '#ffb04e', emit: 0.4, anim: 'flicker' }); k.add(k.gable(0.52, 0.27, 0.36), { color: '#93794a', grain: 0.95 }, { y: 0.16 }); k.lamp(0, 0.1, 0.32, { power: 1.2, reach: 0.5, color: '#ffae52' }) })
  const llama = (x: number, y: number, z: number, ry: number, c: string) => k.in({ x, y, z, ry, s: 0.9 }, () => {
    const m = { color: c, grain: 0.5, vary: 0.05 }; k.add(k.at(blob(k, 0.055, 1, 0.8, 0.12), { sz: 1.45 }), m, { y: 0.115 }); k.add(beam(k, [0, 0.12, 0.06], [0, 0.235, 0.1], 0.036, 0.028), m); k.add(k.at(blob(k, 0.024, 0, 0.85, 0.1), { sz: 1.5 }), m, { y: 0.245, z: 0.112 })
    for (const s of [-1, 1]) { k.add(beam(k, [s * 0.01, 0.255, 0.1], [s * 0.014, 0.29, 0.096], 0.011, 0.004), m); for (const q of [-0.05, 0.05]) k.add(beam(k, [s * 0.026, 0.1, q], [s * 0.026, 0, q], 0.02, 0.014), m) }
  })
  for (const [x, z, a, c] of [[0.62, 1.78, 0.9, '#d8cbb4'], [1.0, 2.3, -1.2, '#8a6244'], [-0.42, 2.55, 1.9, '#c9b494']] as [number, number, number, string][]) llama(x, floor(x, z) + 0.01, z, a, c)
  // the single tree of the great plaza, and cloud forest on every slope
  leafy(k, axis(0) + 0.02, 0.0, 0.3, floor(0, 0), { n: 4, detail: 1 })
  for (let i = 0; i < 460; i++) {
    const x = k.rnd(-3.9, 3.9), z = k.rnd(-3.9, 3.8), y = floor(x, z), r = Math.hypot(x, z); if (r > 3.95 || Math.abs(x - 0.2 - axis(z)) < 0.24 && z > 1 || y > 0.45 || y > 0.2 && k.rnd() < 0.5) continue
    k.add(blob(k, k.rnd(0.07, 0.16), 0, 0.85, 0.5), { color: k.pick(['#28542f', '#356a38', '#1f4a34', '#4a7a3a']), grain: 1, vary: 0.2, moss: 0.3, anim: 'sway' }, { x, y: (y + 0.04 + 0.2 * smooth(3.6, 2, r)) * smooth(1, 0.8, r / 4.5), z, ry: k.rnd(6) })
  }
  // grasses, ferns and orchids that have crept along the terraces, in clumps
  k.foliage(760, () => { const x = k.rnd(-3.0, 3.0), z = k.rnd(-0.8, 3.7), y = floor(x, z), town = Math.abs(x - axis(z)) < 1.42 && z < 1.75, e = F(x, z) / T; return y < 0.12 || town || Math.abs(x - 0.2 - axis(z)) < 0.2 || Math.hypot(x + 1.05, z - 1.95) < 0.42 || e - Math.floor(e) < 0.2 || k.noise(x * 1.8 + 4, z * 1.8) < -0.08 ? null : [x, z, y - 0.015, k.rnd(0.08, 0.17)] }, { kinds: ['tuft', 'bush', 'fern', 'bush', 'flower'], leaf: ['#4a7a3a', '#6f9a48', '#356a38', '#8a9a50'], blossom: ['#c86ab0', '#f0c03e', '#e0603a'] })
  // lights: lanterns down the stair, floodlights along the terraces and at the foot of the peak
  for (let i = 0; i < 8; i++) { const z = 3.1 - i * 0.52, x = 0.36 + axis(z); post(k, x, z, floor(x, z), 0.1, 0.7) }
  for (const s of [-1, 1]) for (const z of [-0.6, 0.5, 1.5]) k.lamp(s * 2.0, F(s * 2, z) + 0.25, z, { power: 1.2, reach: 0.6, color: '#ffae52' })
  for (const x of [-1.2, -0.25, 0.9]) k.lamp(x, 2.0, -1.38, { power: 1.4, reach: 0.8, color: '#ffb765' })
  for (const [x, z] of [[-1.25, 2.65], [-0.5, 3.35], [0.95, 3.3], [1.5, 2.55], [-0.4, 2.05]]) k.lamp(x, F(x, z) + 0.24, z, { power: 1.1, reach: 0.55, color: '#ffae52' })
  // the river far below, a glint on either side (four dim lamps under the ground hold the mirror places, so that it stays blue)
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 10 })
  for (const s of [-1, 1]) k.water(grid(1, 10, (u, v) => { const z = lerp(-2.9, 2.9, v), x = s * (3.35 + 0.14 * Math.sin(z * 2) + (u - 0.5) * 0.36 - 0.1 * z * z * 0.32); return [x, 0.14, z] }, { flip: true }), { color: '#1b5266', foam: 0.5 })
  // cloud drifting round the peak and up out of the gorge
  for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.75; k.mist(0.5 + Math.cos(a) * 1.05, 2.25 + k.rnd(-0.3, 0.5), -2.1 + Math.sin(a) * 1.0, k.rnd(0.4, 0.7), 0.24, '#c9dcea') }
  for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1; k.mist(s * k.rnd(2.2, 3.4), k.rnd(0.35, 0.95), k.rnd(-2.4, 2.8), k.rnd(0.5, 0.9), 0.24, '#b9d2e2') }
}
