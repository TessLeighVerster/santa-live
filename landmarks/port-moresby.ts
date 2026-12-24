import { type Geo, type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, cottage, facing, flatSea, grid, leafy, palmy, post, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Port Moresby harbour from the south-west: the stilt village of Hanuabada over the water, the towers of the town to the right,
// dry grassy hills behind and the Owen Stanley Range beyond them. In front a lakatoi, the Motu trading canoe with crab-claw sails.
export const meta = { viewFrom: 222, height: 2.6, radius: 4.5 }
export const bakeOptions = { fine: 0.27, coarse: 1.2 }

type Q = [P3, P3, P3, P3]
const SEA = 0.05

export function build(k: Kit) {
  k.in({ ry: facing(meta.viewFrom) }, () => scene(k)) // +z towards the viewer
  rim(k, 24)
}

function scene(k: Kit) {
  const ease = (x: number, z: number) => smooth(4.45, 3.5, Math.hypot(x, z)), shore = (x: number) => -0.55 + 0.28 * Math.sin(x * 1.1 + 0.6) + 0.12 * k.noise(x * 1.9, 4) + 0.55 * smooth(1.5, 2.3, x) + 0.25 * smooth(-2.2, -3.3, x)
  // ---------- hills: near ones with golden grass, the blue range behind
  const near = (x: number, z: number) => { const t = Math.abs(z + 1.7) / (z > -1.7 ? 1.2 : 0.9), spur = 1 - Math.abs(k.noise(x * 1.7 + 0.5 * k.noise(z * 2, 3), z * 0.7 + 6)) * 2; return t > 1 ? 0 : (0.98 + 0.55 * k.noise(x * 0.95 + 0.35, 2.5) + 0.12 * k.noise(x * 3, 7)) * Math.pow(1 - t, 0.9) + 0.26 * spur * Math.sin(Math.PI * Math.pow(1 - t, 0.8)) + 0.05 * k.noise(x * 5, z * 5) }
  const crest = (x: number) => 2.36 + 0.62 * k.noise(x * 0.85 + 5.2, 1.5) + 0.3 * k.noise(x * 2.1, 8.5) + 0.12 * k.noise(x * 5, 3.5) - 0.09 * x * x
  const far = (x: number, z: number) => { const t = Math.abs(z + 2.75 + 0.15 * k.noise(x * 1.6, 4)) / (z > -2.75 ? 1.35 : 1.15), spur = 1 - Math.abs(k.noise(x * 1.9 + 9 + 0.4 * k.noise(z * 2, x), z * 0.6)) * 2.1; return t > 1 ? 0 : crest(x) * Math.pow(1 - t, 1.15) + 0.34 * spur * Math.pow(Math.sin(Math.PI * Math.pow(1 - t, 0.75)), 0.9) + 0.05 * k.noise(x * 6, z * 6) }
  const land = (x: number, z: number) => Math.max(near(x, z), far(x, z)) + 0.11
  const height = (x: number, z: number) => lerp(-0.16, land(x, z), smooth(0.1, -0.16, z - shore(x)))
  k.add(grid(104, 23, (u, v) => { const x = lerp(-4.15, 4.15, u), z = lerp(-Math.min(4.0, Math.sqrt(19.6 - x * x)), shore(x) + 0.14, Math.pow(v, 0.9)); return [x, height(x, z) * ease(x, z) - 0.12 * smooth(3.8, 4.5, Math.hypot(x, z)), z] }, { flip: true, col: ([x, y, z]) => {
    const n = 0.5 + 0.5 * k.noise(x * 2.6, z * 2.6), back = far(x, z) > near(x, z); if (z > shore(x) - 0.12) return '#b49a6c'
    return back ? mix(mix('#2f5a4a', '#48705a', n), '#5f7078', smooth(1.5, 2.8, y)) : mix(mix('#8c8446', '#587a3c', smooth(-0.15, 0.3, k.noise(x * 1.8, z * 1.8, 2))), '#3f6b38', smooth(0.6, 0.12, y) * 0.8)
  } }), { color: '#ffffff', grain: 0.9, moss: 0.25, vary: 0 })
  k.water(flatSea(k, 4.42, SEA), { color: '#0f4658', foam: 0.1 })

  // ---------- the stilt village: houses along four plank walks that run out over the water
  const deck = 0.27, WALL = ['#c98a5a', '#7fa8a0', '#d9b46a', '#b86a54', '#8fa6bc', '#c9b79a', '#6f9a78', '#d08a7a'], ROOF = ['#7d8a90', '#8c5040', '#6a7478', '#9a6a48', '#58707a']
  const plank = (a: P3, b: P3, w: number) => {
    k.add(sheets(k, [strip(a, b, w, [0, 1, 0])]), { color: '#8d7152', grain: 0.8 }); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 0.34)), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, q: Q[] = []
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const t = i / n, x = lerp(a[0], b[0], t) - dz * w * 0.45 * s, z = lerp(a[2], b[2], t) + dx * w * 0.45 * s, y = lerp(a[1], b[1], t); q.push(strip([x, -0.05, z], [x, y, z], 0.016, [0, 0, 1])) } k.add(sheets(k, q), { color: '#54402e', grain: 0.5 })
  }
  let n = 0; const lampAt: P3[] = []
  for (const [px, z1, lean] of [[-2.55, 1.55, -0.1], [-1.4, 2.0, -0.04], [-0.2, 1.75, 0.03], [0.95, 1.95, 0.08]] as [number, number, number][]) {
    const z0 = shore(px) - 0.12, at = (z: number) => px + lean * (z - z0); plank([at(z0), 0.2, z0], [at(z0 + 0.4), deck, z0 + 0.4], 0.12); plank([at(z0 + 0.4), deck, z0 + 0.4], [at(z1), deck, z1], 0.12)
    for (let z = z0 + 0.42; z < z1 + 0.05; z += 0.44) for (const s of [-1, 1]) {
      if (k.rnd() < 0.06) continue; n++; const w = k.rnd(0.3, 0.37), d = k.rnd(0.24, 0.3), x = at(z) + s * (0.09 + w / 2), Z = z + k.rnd(-0.05, 0.05), ry = k.rnd(-0.07, 0.07)
      cottage(k, x, Z, 0.0, { w, d, h: k.rnd(0.15, 0.2), ry, stilts: deck + k.rnd(-0.01, 0.03), wall: k.pick(WALL), roof: k.pick(ROOF), rise: k.rnd(0.1, 0.15), eave: 0.035, sides: s > 0 ? [0, 1, 3] : [0, 1, 3], lit: 0.85 })
      k.add(k.box(w + 0.1, 0.018, d + 0.12, 0), { color: '#7d6247', grain: 0.7 }, { x, y: deck - 0.016, z: Z + 0.03, ry })
      if (n % 2) k.lamp(x, deck + 0.1, Z + d / 2 + 0.13, { power: 0.8, reach: 0.4, color: '#ffae52' }); if (n % 4 === 0) k.lamp(x, 0.12, Z, { power: 0.7, reach: 0.35, color: '#ff9f45' })
    }
    // the lamp at the end of each walk is one of the four that shine on the water
    post(k, at(z1), z1 - 0.02, deck, 0.24, 0, '#FFB24A', false); k.lamp(at(z1), deck + 0.3, z1 + 0.1, { power: 2.1, reach: 1.1, color: '#d9963f' }); lampAt.push([at(z1), deck + 0.27, z1 - 0.02])
  }
  // small coloured lights strung from walk to walk for the holidays
  for (let j = 0; j < 3; j++) { const a = lampAt[j], b = lampAt[j + 1], m = 13; for (let i = 1; i < m; i++) { const t = i / m; k.add(spark(0.019), { color: k.pick(['#ffc23a', '#ff5a4a', '#5ad08a', '#6ab8ff', '#fff0c8']), emit: 0.95, anim: 'twinkle' }, { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t) - 0.4 * t * (1 - t), z: lerp(a[2], b[2], t) }) } }

  // ---------- the town on its point to the right, with the wharf
  const shell = (w: number, h: number, d: number): Geo => { const x = w / 2, z = d / 2, f = (a: P3, b: P3): Q => [a, b, [b[0], h, b[2]], [a[0], h, a[2]]]; return sheets(k, [f([-x, 0, z], [x, 0, z]), f([x, 0, z], [x, 0, -z]), f([x, 0, -z], [-x, 0, -z]), f([-x, 0, -z], [-x, 0, z]), [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]]]) }
  for (const [x, z, w, h] of [[2.0, -0.42, 0.26, 0.62], [2.38, -0.3, 0.24, 0.95], [2.72, -0.42, 0.27, 0.7], [2.2, -0.05, 0.24, 0.42], [2.58, -0.02, 0.26, 0.55], [2.95, -0.1, 0.24, 0.4], [3.2, -0.45, 0.24, 0.5], [1.68, -0.3, 0.22, 0.32]]) k.in({ x, y: 0.09, z, ry: k.rnd(-0.15, 0.15) }, () => {
    k.add(shell(w, h, w * 0.85), { color: k.pick(['#9fb0b8', '#c4b8a2', '#8795a0', '#b8a890']), grain: 0.15, vary: 0.1 }); for (const s of [0, 1, 3]) { const D = (s % 2 ? w : w * 0.85) / 2 + 0.004, L = s % 2 ? w * 0.85 : w, c = Math.cos(s * Math.PI / 2), t = Math.sin(s * Math.PI / 2), P = (a: number, y: number): P3 => [a * c + D * t, y, -a * t + D * c], q: Q[] = []; for (let y = 0.05; y < h - 0.04; y += 0.068) for (let i = 0; i < 4; i++) if (k.rnd() < 0.6) { const a = (i - 1.5) * L * 0.23; q.push([P(a - 0.017, y), P(a + 0.017, y), P(a + 0.017, y + 0.034), P(a - 0.017, y + 0.034)]) } if (q.length) k.add(sheets(k, q), { color: k.pick(['#FFD08A', '#FFE3B8', '#FFB860']), emit: k.rnd(0.35, 0.6), anim: 'window' }) }
    k.lamp(0.02, 0.12, w * 0.43 + 0.18, { power: 0.8, reach: 0.42 })
  })
  plank([1.95, 0.17, 0.12], [1.95, 0.17, 0.95], 0.2)
  k.in({ x: 2.42, y: 0.03, z: 0.82, ry: 0.12 }, () => { // a coaster alongside
    const hullOf = (y0: number, y1: number, w0: number, w1: number) => k.hull([[-w0, y0, -0.42], [w0, y0, -0.42], [w0, y0, 0.28], [-w0, y0, 0.28], [0, y0, 0.5], [-w1, y1, -0.46], [w1, y1, -0.46], [w1, y1, 0.3], [-w1, y1, 0.3], [0, y1, 0.62]])
    k.add(hullOf(0, 0.06, 0.12, 0.14), { color: '#8c3f34', grain: 0.4 }); k.add(hullOf(0.06, 0.2, 0.14, 0.17), { color: '#31556b', grain: 0.4 }); k.add(k.box(0.24, 0.17, 0.2, 0), { color: '#d2ccbd', grain: 0.2 }, { y: 0.2, z: -0.31 }); k.add(k.box(0.28, 0.07, 0.14, 0), { color: '#d2ccbd', grain: 0.2 }, { y: 0.37, z: -0.3 })
    for (const y of [0.25, 0.385]) k.add(sheets(k, [[[-0.1, y, -0.205], [0.1, y, -0.205], [0.1, y + 0.038, -0.205], [-0.1, y + 0.038, -0.205]]]), { color: '#FFE3B8', emit: 0.6 }); for (const [x, z, c] of [[-0.07, 0.0, '#c8653a'], [0.07, 0.0, '#3f7f8a'], [-0.07, 0.17, '#d0a03c'], [0.07, 0.17, '#8a4a5a']] as [number, number, string][]) k.add(k.box(0.12, 0.1, 0.15, 0), { color: c, grain: 0.3 }, { x, y: 0.2, z: z - 0.05 })
    k.add(beam(k, [0, 0.42, -0.3], [0, 0.72, -0.3], 0.02), '#8a8d90'); k.add(spark(0.022), { color: '#ff4a3a', emit: 1, anim: 'beacon' }, { y: 0.74, z: -0.3 }); k.lamp(0, 0.4, 0.05, { power: 1, reach: 0.5 })
  })

  // ---------- the lakatoi: lashed hulls, two crab-claw sails with streamers, lanterns on deck
  k.in({ x: 0.05, y: 0.02, z: 2.98, ry: 0.32, s: 1.12 }, () => {
    for (const s of [-1, 0, 1]) k.add(k.hull([[0.62, 0.07, s * 0.15], [-0.62, 0.07, s * 0.15], [0.42, 0, s * 0.15], [-0.42, 0, s * 0.15], [0.45, 0.1, s * 0.15 + 0.055], [0.45, 0.1, s * 0.15 - 0.055], [-0.45, 0.1, s * 0.15 + 0.055], [-0.45, 0.1, s * 0.15 - 0.055], [0.7, 0.15, s * 0.15], [-0.7, 0.15, s * 0.15]]), { color: '#6b4630', grain: 0.8 })
    k.add(k.box(0.86, 0.03, 0.46, 0), { color: '#a07c50', grain: 0.8 }, { y: 0.115 }); for (const x of [-0.4, 0.4]) k.add(k.box(0.05, 0.08, 0.42, 0), { color: '#8a6a42', grain: 0.9 }, { x, y: 0.14 }); k.add(k.gable(0.24, 0.12, 0.26), { color: '#a88a54', grain: 0.95 }, { y: 0.17, x: 0 }); k.add(k.box(0.2, 0.06, 0.2, 0), { color: '#8a6a42', grain: 0.9 }, { y: 0.13 })
    for (const [mx, h] of [[-0.24, 1.0], [0.24, 1.12]]) {
      k.add(beam(k, [mx, 0.12, 0], [mx, 0.62, 0], 0.03), { color: '#6b4c32', grain: 0.6 })
      // two curved spars rising from the foot; the sail between them ends in a deep notch like an open claw
      const m = 10, spar = (s: number, t: number): P3 => [mx + s * (0.36 * Math.sin(t * 2.15) - 0.05 * t * t), 0.2 + h * t, 0.03 * Math.sin(t * 3)], cloth: Q[] = []
      const inner = (s: number, t: number): P3 => { const p = spar(s, t), c = 0.62, g = t < c ? 0 : Math.pow((t - c) / (1 - c), 0.7) * 0.93; return [lerp(mx, p[0], g), p[1], p[2] + 0.07 * Math.sin(Math.min(1, t / c) * 1.6) * (1 - g)] }
      for (const s of [-1, 1]) { for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m; k.add(beam(k, spar(s, a), spar(s, b), 0.022), { color: '#7a5636', grain: 0.4 }); cloth.push(s > 0 ? [inner(s, a), spar(s, a), spar(s, b), inner(s, b)] : [spar(s, a), inner(s, a), inner(s, b), spar(s, b)]) } k.add(sheets(k, [strip(spar(s, 1), [spar(s, 1)[0] - 0.17, spar(s, 1)[1] + 0.05, 0.03], 0.03, [0, 0, 1], 0.004)]), { color: s > 0 ? '#d9643a' : '#e0b04a', anim: 'cloth', grain: 0.1 }) }
      k.add(sheets(k, cloth), { color: '#d0a468', grain: 0.35, vary: 0.02 })
    }
    for (const x of [-0.36, 0, 0.36]) { k.add(spark(0.028), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x, y: 0.29, z: 0.2 }); k.lamp(x, 0.27, 0.28, { power: 1.15, reach: 0.5, color: '#ffb050' }) }
    for (const x of [-0.12, 0.13, 0.33]) k.figure(x, 0.13, { y: 0.145, ry: k.rnd(-0.5, 0.5), s: 0.9 })
  })
  // small outrigger canoes
  for (const [x, z, a] of [[-1.95, 2.55, 0.7], [1.6, 2.6, -0.6], [-0.85, 2.45, 1.3], [2.75, 1.85, 0.3]]) k.in({ x, y: SEA - 0.012, z, ry: a }, () => { k.add(k.hull([[0.26, 0.05, 0], [-0.26, 0.05, 0], [0.16, 0, 0], [-0.16, 0, 0], [0.12, 0.045, 0.035], [0.12, 0.045, -0.035], [-0.12, 0.045, 0.035], [-0.12, 0.045, -0.035]]), { color: k.pick(['#7a4a30', '#3f7f8a', '#b8574a']), grain: 0.6 }); k.add(beam(k, [-0.15, 0.015, 0.15], [0.17, 0.015, 0.15], 0.022), { color: '#8a6a48', grain: 0.6 }); for (const q of [-0.08, 0.09]) k.add(beam(k, [q, 0.045, 0], [q, 0.02, 0.15], 0.01), '#8a6a48'); k.add(spark(0.02), { color: '#FFC46A', emit: 1, anim: 'flicker' }, { y: 0.1 }); k.figure(-0.06, 0, { y: 0.02, ry: 1.57, s: 0.75 }) })

  // ---------- palms along the beach, trees and a few lit houses on the hills
  for (let i = 0; i < 22; i++) { const x = -3.5 + i * 0.32 + k.rnd(-0.08, 0.08); if (Math.hypot(x, shore(x)) < 3.75) palmy(k, x, shore(x) - k.rnd(0.02, 0.2), k.rnd(0.32, 0.5), 0.08, { n: 7 }) }
  for (let i = 0, c = 0; i < 700 && c < 64; i++) { const x = k.rnd(-3.7, 3.7), z = k.rnd(-2.4, -0.4), y = land(x, z); if (z > shore(x) - 0.12 || Math.hypot(x, z) > 3.8 || y > 1.35 || near(x, z) < far(x, z) - 0.1 || k.noise(x * 1.8, z * 1.8, 2) < -0.12) continue; c++; k.add(blob(k, k.rnd(0.06, 0.12), 0, 0.8, 0.55), { color: k.pick(['#3a6b3c', '#4d7a40', '#2f5a38', '#6a8446']), grain: 1, vary: 0.2, anim: 'sway' }, { x, y: y * ease(x, z) + 0.03, z, ry: k.rnd(6) }) }
  for (let i = 0, c = 0; i < 400 && c < 26; i++) { const x = k.rnd(-3.2, 3.2), z = k.rnd(-1.6, -0.6), y = land(x, z) * ease(x, z); if (z > shore(x) - 0.25 || y > 0.95 || Math.hypot(x, z) > 3.6) continue; c++; cottage(k, x, z, y - 0.02, { w: 0.18, d: 0.14, h: 0.1, wall: k.pick(WALL), roof: k.pick(ROOF), ry: k.rnd(-0.3, 0.3), rise: 0.07 }); if (c % 2) k.lamp(x, y + 0.12, z + 0.2, { power: 0.8, reach: 0.42, color: '#ffae52' }) }
  for (const x of [-2.6, -1.4, 0.3, 1.5]) k.lamp(x, 0.5, shore(x) - 0.15, { power: 1.2, reach: 0.85, color: '#ffab58' })
  // greener folds in the hills, mangrove and hibiscus where the walks leave the beach
  const wild = (x: number, z: number, s: number, cut: number): [number, number, number, number] | null => { const y = land(x, z) * ease(x, z); return z > shore(x) - 0.06 || Math.hypot(x, z) > 3.95 || y > 1.45 || near(x, z) < far(x, z) - 0.1 || k.noise(x * 1.8, z * 1.8, 2) < cut ? null : [x, z, y - 0.03, s * lerp(1, 0.75, smooth(0.5, 1.3, y))] }
  k.foliage(250, () => wild(k.rnd(-3.8, 3.8), k.rnd(-2.2, -0.35), k.rnd(0.14, 0.28), -0.08), { kinds: ['bush', 'tree', 'tuft', 'bush'], leaf: ['#3a6b3c', '#4d7a40', '#2f5a38', '#6a8446'] })
  k.foliage(90, () => { const x = k.rnd(-3.8, 3.8); return wild(x, shore(x) - k.rnd(0.08, 0.4), k.rnd(0.12, 0.23), -0.6) }, { kinds: ['fern', 'bush', 'fern'], leaf: ['#2f6b3a', '#3f7d3c', '#4f8640'], blossom: ['#e8468a', '#f0c03e', '#e8603e'] })
  // cloud on the range, thin mist in the valleys
  for (let i = 0; i < 14; i++) k.mist(k.rnd(-2.6, 2.6), k.rnd(1.7, 2.5), k.rnd(-2.7, -1.9), k.rnd(0.4, 0.75), 0.24, '#c6dae8')
  for (let i = 0; i < 9; i++) k.mist(k.rnd(-2.8, 2.8), k.rnd(0.9, 1.3), -2.0, k.rnd(0.4, 0.65), 0.18, '#b9d2e2')
  for (let i = 0; i < 5; i++) k.mist(k.rnd(-2.5, 2.5), 0.12, k.rnd(1.9, 3.2), k.rnd(0.4, 0.7), 0.08)
}
