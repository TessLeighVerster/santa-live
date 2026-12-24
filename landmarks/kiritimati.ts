import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, blob, blooms, boulder, bulb, onGround, rim, rod, soft, surf } from './london.ts'

// Kiritimati, the widest coral atoll on Earth: a ring of coconut palms round a turquoise lagoon that opens to the north-west.
// On the far shore stands a maneaba, the big thatched meeting house of a Kiribati village.
export const meta = { viewFrom: 306, height: 3.3, radius: 4.5 }
export const bakeOptions = { fine: 0.38, coarse: 1.6 }

/** Tall coconut palm with feathered leaves, about 700 points. (x, z) is the foot; it leans towards dir. */
export function coconut(k: Kit, x: number, z: number, y: number, H: number, lean: number, dir: number, o: { n?: number; lights?: boolean; leaflets?: number } = {}) {
  k.in({ x, y, z, ry: dir }, () => {
    const p = (t: number): P3 => [lean * Math.pow(t, 1.7), H * t, 0.05 * Math.sin(t * 3)], n = o.n ?? 11, m = o.leaflets ?? 8, top = p(1)
    k.add(soft(k.tube([[0, -0.08, 0], p(0.25), p(0.5), p(0.75), top], 0.055, 6, true, 8)), { color: '#8a7252', grain: 0.85 }); k.add(band(0.06, 0.11, 0.16, 7), { color: '#7a6448', grain: 0.9 }, { y: -0.04 })
    for (let i = 0; i < 4; i++) k.add(blob(k, 0.055, 0, 0.2), { color: k.pick(['#7a8a3a', '#8a6a32']), grain: 0.3 }, { x: top[0] + Math.cos(i * 1.6) * 0.075, y: H - 0.09, z: top[2] + Math.sin(i * 1.6) * 0.075 })
    const green = ['#2f7f42', '#3f9450', '#267038']
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k.rnd(0.35), d = k.rnd(0.85, 1.12), up = k.rnd(0.05, 0.55), c = Math.cos(a), s = Math.sin(a), l: P3[] = [], q = (t: number): P3 => [top[0] + c * d * t * (1 - 0.18 * t), H + up * Math.sin(t * 2.1) - 0.85 * t * t * d, top[2] + s * d * t * (1 - 0.18 * t)]
      for (let j = 0; j < m; j++) { const t = 0.1 + (0.9 * j) / m, A = q(t), B = q(Math.min(1, t + 1.15 / m)), L = 0.3 * Math.sin(Math.PI * (0.16 + 0.78 * t)), T = q(Math.min(1, t + 0.16)); for (const e of [-1, 1]) { const tip: P3 = [T[0] - s * L * e, T[1] - L * 0.62, T[2] + c * L * e]; if (e > 0) l.push(A, tip, B); else l.push(A, B, tip) } }
      k.add(k.soup(l), { color: k.pick(green), grain: 0.2, anim: 'sway' })
    }
    if (o.lights) for (let i = 0; i < 16; i++) { const t = 0.12 + i * 0.05, a = i * 1.25, c = p(t); bulb(k, c[0] + Math.cos(a) * 0.07, c[1], c[2] + Math.sin(a) * 0.07, 0.021, ['#FFD08A', '#FFB24A', '#6fe8d8'][i % 3], 0.95) }
  })
}

/** Meeting house: deep layered thatch almost down to the ground, coral-stone posts, lamplight inside. Ridge along x. */
function maneaba(k: Kit) {
  const th = ['#a98c55', '#b3965c', '#9c8150']
  for (let i = 0; i < 6; i++) { const t = i / 6, u = (i + 1) / 6, e = 0.05; k.add(k.frustum(lerp(2.35, 1.55, t) + e, lerp(1.65, 0.0, t) + e + 0.06, lerp(2.35, 1.55, u), lerp(1.65, 0.0, u) + 0.05, 1.32 / 6 + 0.012), { color: th[i % 3], grain: 0.9, vary: 0.08 }, { y: 0.4 + t * 1.32 }) }
  k.add(k.box(1.66, 0.06, 0.1, 0), { color: '#7d6236', grain: 0.8 }, { y: 1.7 }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.add(rod([s * 0.8, 1.62, 0], [s * 0.9, 1.9, e * 0.09], 0.02), '#7d6236')
  // ragged eaves
  for (let i = 0; i < 46; i++) { const f = i % 2 ? 1 : -1, x = -1.14 + (i / 45) * 2.28; k.add(k.soup([[x - 0.05, 0.43, f * 0.85], [x + 0.05, 0.43, f * 0.85], [x + k.rnd(-0.02, 0.02), 0.43 - k.rnd(0.05, 0.1), f * 0.88]]), { color: th[i % 3], grain: 0.8 }) }
  k.add(k.box(2.3, 0.08, 1.6, 0), { color: '#c9bb98', grain: 0.8 }, { y: -0.02 }); k.add(k.box(2.0, 0.02, 1.3, 0), { color: '#b59a62', grain: 0.6 }, { y: 0.06 })
  for (const z of [-0.7, 0.7]) for (let i = 0; i < 7; i++) k.add(k.box(0.1, 0.42, 0.09, 0), { color: '#cfc3a6', grain: 0.9 }, { x: -1.02 + i * 0.34, z, y: 0.02, ry: k.rnd(-0.15, 0.15) }); for (const x of [-1.05, 1.05]) for (const z of [-0.35, 0, 0.35]) k.add(k.box(0.09, 0.42, 0.1, 0), { color: '#cfc3a6', grain: 0.9 }, { x, z, y: 0.02 })
  for (const x of [-0.6, 0, 0.6]) { k.add(k.box(0.07, 0.09, 0.07, 0), { color: '#FFB24A', emit: 0.9, anim: 'flicker' }, { x, y: 0.42, z: 0.1 }); k.lamp(x, 0.36, 0.12, { power: 1.0, reach: 0.65, color: '#ffa844' }) }
  for (let i = 0; i < 22; i++) bulb(k, -1.13 + i * 0.1076, 0.37 - 0.03 * Math.abs(Math.sin(i * 0.8)), 0.9, 0.022, ['#FFD08A', '#ff7a5c', '#6fe8d8', '#FFB24A'][i % 4], 0.95)
  for (const x of [-0.75, 0.75]) k.lamp(x, 0.3, 1.25, { power: 0.95, reach: 0.8, color: '#ffb765' })
}

export function build(k: Kit) {
  k.in({ ry: Math.PI - (315 * Math.PI) / 180 }, () => {   // here +z looks out through the lagoon pass (north-west)
    const ringAt = (a: number) => 2.75 + 0.14 * Math.sin(a * 3 + 0.6) + 0.08 * Math.sin(a * 7), wide = (a: number) => { const b = Math.abs(a); return lerp(0.62, 1.05, smooth(1.7, 3.0, b)) * smooth(0.42, 0.95, b) + 0.05 * Math.sin(a * 11) * smooth(0.6, 1, b) }
    const height = (x: number, z: number) => { const a = Math.atan2(x, z), r = Math.hypot(x, z), w = wide(a), q = (r - ringAt(a) + 0.15 * smooth(1.7, 3, Math.abs(a))) / Math.max(0.01, w); return w < 0.03 ? -0.14 : lerp(-0.14, 0.27 + 0.03 * k.noise(x * 3, z * 3), smooth(1.05, 0.45, Math.abs(q))) }
    k.island({ rings: 33, height: (x, z) => { const r = Math.hypot(x, z) / 4.5; return height(x, z) + 0.06 * smooth(0.8, 0.86, r) * (height(x, z) > 0 ? 1 : 0) }, grain: 0.45, moss: 0, color: (x, z, y) => mix('#d9c795', mix('#4f7f42', '#7f9a55', 0.5 + 0.5 * k.noise(x * 3, z * 3)), smooth(0.15, 0.24, y + 0.03 * k.noise(x * 5, z * 5))) })
    // sea and lagoon in one skin: pale over the sand, turquoise in the lagoon, deep blue outside the reef
    const tint = (a: number, r: number) => {
      const R = ringAt(a), W = Math.max(0.12, wide(a)), off = Math.max(0, Math.abs(r - R) - W * 0.7), open = smooth(0.75, 0.3, Math.abs(a)) * smooth(1.9, 3.0, r)
      return mix(r < R ? mix('#b4ffe8', '#14c4a6', smooth(0.0, 0.9, off)) : mix('#4fe0c4', '#0d4a66', smooth(0.05, 0.75, off)), '#0f8f92', open * 0.75)
    }
    const RR = [0, 0.7, 1.2, 1.5, 1.75, 1.95, 2.15, 2.4, 2.8, 3.1, 3.35, 3.55, 3.75, 4.0, 4.42], skin = (q: number) => 0.06 - 0.12 * smooth(0.84, 1, q / 4.42)
    for (let i = 0; i < 48; i++) for (let j = 0; j < RR.length - 1; j++) {
      const a = (i / 48) * 6.28319 - 3.14159, b = a + 6.28319 / 48, p = RR[j], q = RR[j + 1], P = (d: number, t: number): P3 => [Math.sin(t) * d, skin(d), Math.cos(t) * d]
      if (p > 0) k.water(k.soup([P(p, a), P(q, a), P(q, b), P(p, a), P(q, b), P(p, b)]), { color: tint((a + b) / 2, (p + q) / 2), foam: 0.05 }); else k.water(k.soup([P(0, a), P(q, a), P(q, b)]), { color: tint((a + b) / 2, q / 2), foam: 0.05 })
    }
    // surf breaking on the outer reef, and a thin wash inside
    const line = (f: (a: number) => number, j: number): P2[] => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * 6.283 - 3.1416, r = f(a) + k.rnd(-j, j); return [Math.sin(a) * r, Math.cos(a) * r] })
    const reef = (a: number) => Math.min(4.0, ringAt(a) + 0.78 + 0.16 * smooth(1.7, 3, Math.abs(a)) + 0.06 * Math.sin(a * 9)); surf(k, line(a => reef(a), 0.02), line(a => reef(a) + 0.16, 0.05), 0.066, 0.95); surf(k, line(a => reef(a) - 0.22, 0.02), line(a => reef(a) - 0.17, 0.02), 0.066, 0.6)
    for (let i = 0; i < 34; i++) { const a = k.rnd(-3.14, 3.14), r = reef(a) - 0.05 + k.rnd(-0.07, 0.07); boulder(k, Math.sin(a) * r, 0.02, Math.cos(a) * r, k.rnd(0.05, 0.1), k.pick(['#b98a78', '#a39a86', '#c4a07a', '#8f7f8a']), 0) }

    const y0 = 0.25
    k.in({ x: 0.05, y: y0, z: -2.32 }, () => maneaba(k))
    // the hero palms frame the meeting house; more follow the ring and grow smaller towards the pass
    const P = (a: number, dr: number): P2 => { const r = ringAt(a) + dr; return [Math.sin(a) * r, Math.cos(a) * r] }
    for (const [x, z, h, l, d, li] of [[-1.55, -1.75, 2.75, 0.55, 2.7, 1], [1.62, -1.7, 2.95, 0.6, 0.45, 1], [-2.1, -1.45, 2.3, 0.45, 3.5, 0], [2.2, -1.3, 2.35, 0.5, -0.4, 0], [0.95, -3.1, 2.7, 0.35, 1.2, 0], [-0.95, -3.15, 2.6, 0.4, 2.0, 0]]) { coconut(k, x, z, y0, h, l, d, { lights: li > 0 }); k.lamp(x + Math.cos(d) * l * 0.7, h - 0.55, z - Math.sin(d) * l * 0.7 + 0.3, { power: 0.75, reach: 0.8, color: '#ffb765' }) }
    for (const [a, dr, s] of [[1.95, 0.1, 1.15], [1.7, -0.12, 0.98], [1.45, 0.12, 1.08], [1.22, -0.05, 0.9], [1.02, 0.08, 0.84], [-1.95, 0.1, 1.15], [-1.72, -0.12, 1.0], [-1.48, 0.1, 1.1], [-1.25, -0.06, 0.92], [-1.03, 0.08, 0.86], [2.15, 0.25, 1.3], [-2.2, 0.25, 1.3], [2.75, 0.4, 1.4], [-2.75, 0.4, 1.42]] as P3[]) { const [x, z] = P(a, dr); k.in({ x, z, y: onGround(height, x, z) - 0.02, s: s * 0.82 }, () => coconut(k, 0, 0, 0, k.rnd(1.5, 1.95), k.rnd(0.25, 0.6), k.rnd(-0.6, 0.6) + (a > 0 ? 0.2 : 2.9), { n: 9, leaflets: 6 })) }

    // small raised sleeping houses with thatched roofs, lanterns, a beach fire
    for (const [a, dr, s] of [[1.85, -0.18, 1], [1.33, 0.0, 0.85], [-1.85, -0.2, 1], [-1.36, 0.0, 0.88], [2.35, -0.35, 0.95], [-2.35, -0.38, 0.95]] as P3[]) { const [x, z] = P(a, dr); k.in({ x, z, y: onGround(height, x, z) - 0.02, ry: a + Math.PI + k.rnd(-0.3, 0.3), s }, () => {
      for (const p of [-0.17, 0.17]) for (const q of [-0.13, 0.13]) k.add(rod([p, 0, q], [p, 0.46, q], 0.016), '#7a5f3e'); k.add(k.box(0.42, 0.035, 0.34, 0), { color: '#a5814f', grain: 0.7 }, { y: 0.17 }); k.add(k.frustum(0.6, 0.5, 0.36, 0.03, 0.3), { color: '#a98c55', grain: 0.9 }, { y: 0.4 }); k.add(k.frustum(0.5, 0.36, 0.4, 0.05, 0.22), { color: '#b3965c', grain: 0.9 }, { y: 0.51 })
      k.add(k.box(0.05, 0.07, 0.05, 0), { color: '#FFB24A', emit: 0.9, anim: 'flicker' }, { y: 0.24 }); k.lamp(0, 0.3, 0.02, { power: 0.75, reach: 0.55, color: '#ffa844' }) }) }
    { const [x, z] = P(2.62, -0.95); k.in({ x: x * 0.85, y: 0.19, z: z * 0.92 }, () => { for (let i = 0; i < 5; i++) k.add(rod([Math.cos(i * 1.26) * 0.13, 0, Math.sin(i * 1.26) * 0.13], [0, 0.15, 0], 0.018), '#5a4030'); k.add(soft(k.cone(0.06, 0.24, 6)), { color: '#ffa53a', emit: 0.8, anim: 'flicker' }, { y: 0.06 }); k.add(soft(k.cone(0.045, 0.15, 5)), { color: '#ff7426', emit: 0.7, anim: 'flicker' }, { x: 0.05, y: 0.05 }); k.lamp(0, 0.26, 0.05, { power: 1.3, reach: 0.95, color: '#ff9a40' }) }) }

    // sailing canoe with one outrigger, its sail lit by a lantern
    k.in({ x: -0.55, y: 0.06, z: 1.0, ry: 1.05, s: 1.15 }, () => {
      k.add(soft(k.hull([[0, 0.02, -0.5], [0, 0.15, -0.62], [-0.06, 0.12, -0.2], [0.06, 0.12, -0.2], [-0.045, -0.02, -0.2], [0.045, -0.02, -0.2], [-0.06, 0.12, 0.2], [0.06, 0.12, 0.2], [-0.045, -0.02, 0.2], [0.045, -0.02, 0.2], [0, 0.02, 0.5], [0, 0.15, 0.62]])), { color: '#9c5f36', grain: 0.6 })
      k.add(soft(k.hull([[0.42, 0, -0.3], [0.42, 0.05, -0.34], [0.39, 0.03, 0], [0.45, 0.03, 0], [0.42, 0, 0.3], [0.42, 0.05, 0.34]])), { color: '#b07a48', grain: 0.6 }); for (const z of [-0.14, 0.14]) k.add(rod([-0.05, 0.13, z], [0.42, 0.06, z], 0.011), '#7a5f3e')
      k.add(rod([0, 0.1, 0.08], [0.0, 1.05, -0.12], 0.015), '#7a5f3e'); k.add(rod([0, 0.16, 0.56], [0, 1.22, -0.3], 0.013), '#7a5f3e'); k.add(rod([0, 0.16, 0.56], [0, 0.42, -0.62], 0.013), '#7a5f3e')
      k.add(k.soup([[0.012, 0.18, 0.53], [0.012, 1.18, -0.28], [0.09, 0.72, -0.4], [0.012, 0.18, 0.53], [0.09, 0.72, -0.4], [0.02, 0.43, -0.58]]), { color: '#e2cf9f', grain: 0.35, anim: 'cloth' }); k.add(k.box(0.05, 0.07, 0.05, 0), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { y: 0.15, z: 0.3 })
      k.lamp(0.22, 0.32, 0.12, { power: 1.6, reach: 1.1, color: '#ffb14e' }); k.lamp(-0.25, 0.32, 0.12, { power: 1.2, reach: 0.9, color: '#ffb14e' })
    })
    k.in({ x: 1.15, y: 0.05, z: -0.35, ry: -0.5, s: 0.8 }, () => { k.add(soft(k.hull([[0, 0.02, -0.4], [0, 0.12, -0.5], [-0.055, 0.1, 0], [0.055, 0.1, 0], [-0.04, -0.02, 0], [0.04, -0.02, 0], [0, 0.02, 0.4], [0, 0.12, 0.5]])), { color: '#3f8f9a', grain: 0.5 }); k.add(rod([0.33, 0.03, -0.25], [0.33, 0.03, 0.25], 0.02), '#b07a48'); for (const z of [-0.12, 0.12]) k.add(rod([0, 0.1, z], [0.33, 0.04, z], 0.01), '#7a5f3e'); bulb(k, 0, 0.2, 0, 0.03, '#FFB24A', 1, 'flicker'); k.lamp(0, 0.28, 0, { power: 0.8, reach: 0.8 }) })
    // lanterns along the beach, a string of bulbs between two palms
    for (const [a, dr] of [[1.62, -0.42], [2.05, -0.5], [-1.62, -0.42], [-2.05, -0.52], [1.12, -0.32], [-1.14, -0.32], [2.5, -0.72], [-2.5, -0.74]]) { const [x, z] = P(a, dr); k.add(rod([x, 0.05, z], [x, 0.42, z], 0.012, 4), '#6a5236'); k.add(k.box(0.05, 0.07, 0.05, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x, y: 0.42, z }); k.lamp(x, 0.44, z, { power: 0.7, reach: 0.75 }) }
    { const A: P3 = [-1.35, 1.75, -1.5], C: P3 = [1.75, 1.8, -1.45]; for (let i = 0; i <= 22; i++) { const t = i / 22, y = lerp(A[1], C[1], t) - 0.42 * 4 * t * (1 - t) * 0.5; bulb(k, lerp(A[0], C[0], t), y, lerp(A[2], C[2], t) + 0.35 * Math.sin(t * 3.14), 0.024, ['#FFD08A', '#ff7a5c', '#6fe8d8', '#ffe08a'][i % 4], 0.95) } }

    // shore scrub, beach vines, hibiscus
    const plant = (s: number, thin: number, lo = -0.75, hi = 0.75) => (): [number, number, number, number] | null => { const a = k.rnd(-3.14, 3.14), [x, z] = P(a, wide(a) * k.rnd(lo, hi) - 0.1 * smooth(1.7, 3, Math.abs(a))), y = onGround(height, x, z); return y < 0.17 || Math.abs(a) < 0.84 || k.noise(x * 2.4 + 3, z * 2.4) < thin || (Math.abs(x) < 1.35 && z < -1.35) ? null : [x, z, y - 0.02, s * k.rnd(0.7, 1.3)] }
    k.foliage(300, plant(0.2, -0.3), { kinds: ['bush', 'bush', 'tuft', 'fern', 'bush'], leaf: ['#2f7340', '#4a8f48', '#276040', '#74a050'] }); k.foliage(60, plant(0.3, -0.1, 0.1, 0.7), { kinds: ['bush', 'tree'], leaf: ['#2f7340', '#276040'] })
    blooms(k, 46, plant(0.2, -0.1), ['#f0c03e', '#e8568f', '#f2e6d0'], ['#2f7340', '#4a8f48'])
    rim(k, 24, 0.17)
  })
}
