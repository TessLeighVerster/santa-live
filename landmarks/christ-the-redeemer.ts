import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, blob, block, blooms, bulb, loft, palm, rim, rod, soft } from './london.ts'

// The statue stands on Corcovado and faces east, towards Guanabara Bay and Sugarloaf. Seen from the east, over the bay.
export const meta = { viewFrom: 90, height: 5.5, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.3, coarse: 1.4 }

/** 3.2 tall, base on y = 0, facing +z. Real proportions: 30 m high, 28 m from hand to hand. */
function statue(k: Kit) {
  const stone = { color: '#cdc6b4', grain: 0.22, vary: 0 }, H = 3.2
  // robe: a slim column with long vertical folds; the mantle crosses the front from the left shoulder to the right hip
  const N = 60, rows = 26, ring = (v: number): P3[] => {
    const y = v * 2.72, w = lerp(0.4, 0.33, smooth(0, 0.35, v)) + 0.045 * smooth(0.5, 0.9, v) - 0.21 * smooth(0.93, 1, v), d = lerp(0.36, 0.27, smooth(0, 0.4, v)) - 0.1 * smooth(0.9, 1, v)
    return Array.from({ length: N }, (_, j) => {
      const a = (j / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), front = smooth(0.05, 0.7, s), m = front * smooth(0.36, 0.5, v) * smooth(0.97, 0.82, v)
      const vert = Math.sin(a * 15 + 0.8 * Math.sin(v * 5)) * 0.028 * smooth(1, 0.5, v) + Math.sin(a * 7 + 1 + v * 1.5) * 0.02 * smooth(0.95, 0.4, v)
      const diag = Math.sin((y * 0.85 - c * 0.42) * 21) * 0.017, hem = 0.035 * front * smooth(0.02, -0.02, y - 1.0 - c * 0.42) * smooth(0.6, 0.9, y - c * 0.3)
      const f = 1 + (lerp(vert, diag, m) + hem) / 0.34, q = Math.pow(Math.abs(c), 0.86) * Math.sign(c), t = Math.pow(Math.abs(s), 0.86) * Math.sign(s)
      return [q * w * f, y, t * d * f + 0.03 * v] as P3
    })
  }
  k.add(loft(Array.from({ length: rows }, (_, i) => ring(1 - i / (rows - 1)))), stone)
  // outstretched arms in wide hanging sleeves
  for (const s of [-1, 1]) {
    const n = 15, M = 18, secs: P3[][] = []
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = lerp(0.1, 1.27, t), top = 2.7 - 0.05 * t - 0.03 * Math.sin(t * 3), drop = lerp(0.62, 0.2, Math.pow(t, 0.62)), r = lerp(0.155, 0.078, t)
      secs.push(Array.from({ length: M }, (_, j) => { const a = (j / M) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), low = Math.max(0, -q), fold = 0.022 * Math.sin(t * 27 + low * 2.4) * smooth(0, 0.8, low + 0.25); return [s * (x + low * 0.05 * (1 - t)), q > 0 ? top - r + q * r : top - r + q * (drop - r), c * (r * (1 - 0.45 * low) + fold) + 0.045] as P3 }))
    }
    k.add(loft(s > 0 ? secs : secs.map(q => [...q].reverse())), stone)
    // open hand, thumb up
    k.in({ x: s * 1.26, y: 2.545, z: 0.045 }, () => {
      k.add(soft(k.hull([[0, 0.045, 0.022], [0, -0.045, 0.022], [0, 0.045, -0.022], [0, -0.045, -0.022], [s * 0.12, 0.06, 0.016], [s * 0.12, -0.05, 0.016], [s * 0.12, 0.06, -0.016], [s * 0.12, -0.05, -0.016]])), stone)
      for (let f = 0; f < 4; f++) k.add(soft(rod([s * 0.1, 0.045 - f * 0.029, 0], [s * (0.235 - Math.abs(f - 1.3) * 0.016), 0.048 - f * 0.03, 0.012], 0.0155, 5, 0.01)), stone)
      k.add(soft(rod([s * 0.03, 0.04, 0.005], [s * 0.095, 0.105, 0.02], 0.017, 5, 0.011)), stone)
    })
  }
  // head, a little bowed: face, long hair to the shoulders, beard
  k.in({ y: 2.66, z: 0.05, rx: 0.16 }, () => {
    k.add(band(0.085, 0.12, 0.2, 10), stone)
    const oval = (w: number, h: number, d: number, n = 12, m = 9) => loft(Array.from({ length: m }, (_, i) => { const b = Math.PI * (1 - i / (m - 1)) * 0.96 + 0.06; return Array.from({ length: n }, (_, j) => { const a = -(j / n) * Math.PI * 2; return [Math.cos(a) * Math.sin(b) * w, -Math.cos(b) * h, Math.sin(a) * Math.sin(b) * d] as P3 }) }).reverse())
    k.add(oval(0.108, 0.17, 0.125), stone, { y: 0.29, z: 0.03 })                                   // face
    k.add(oval(0.075, 0.095, 0.06), stone, { y: 0.17, z: 0.105, rx: -0.2 })                         // beard
    k.add(soft(k.hull([[0, 0.05, 0], [-0.016, 0, 0.0], [0.016, 0, 0.0], [0, 0, 0.032], [0, 0.055, -0.02]])), stone, { y: 0.275, z: 0.146 })   // nose
    k.add(soft(k.hull([[-0.075, 0, 0], [0.075, 0, 0], [-0.06, 0.03, 0.016], [0.06, 0.03, 0.016], [0, 0.024, 0.03], [0, -0.004, 0.024]])), stone, { y: 0.325, z: 0.125 })   // brow
    k.add(oval(0.135, 0.17, 0.14, 14), stone, { y: 0.33, z: -0.025 })                                 // hair
    for (const s of [-1, 1]) k.add(soft(k.tube([[s * 0.1, 0.38, 0.05], [s * 0.128, 0.26, 0.05], [s * 0.125, 0.12, 0.04], [s * 0.15, 0.0, 0.05]], 0.042, 7, true, 7)), stone)
    k.add(oval(0.14, 0.2, 0.08, 12, 7), stone, { y: 0.14, z: -0.07 })
  })
  return H
}

export function build(k: Kit) {
  k.in({ ry: Math.PI / 2 }, () => {   // here +z looks east over the bay, +x is north
    const TOP = 1.98, cx = 0, cz = -0.75, flat = 0.62
    const coastZ = (x: number) => 1.75 + 0.42 * Math.sin(x * 1.25 + 0.5) + 0.12 * Math.sin(x * 3.1)
    const g = (x: number, z: number, a: number, b: number, r: number, p = 2) => Math.exp(-Math.pow(Math.hypot(x - a, z - b) / r, p))
    const height = (x: number, z: number) => {
      const wob = k.fbm(x * 1.4 + 5, z * 1.4, 4), dx = x - cx, dz = z - cz, r = Math.hypot(dx * (dx > 0 ? 0.82 : 1), dz * (dz > 0 ? 1.12 : 0.8)), rib = 0.1 * Math.abs(k.noise(Math.atan2(dz, dx) * 3.4, 3, r)) * smooth(0.5, 1, r)
      let y = TOP * Math.exp(-Math.pow(Math.max(0, r - flat + 0.16 + rib) / 0.92, 1.45)) + 0.16 * wob * smooth(0.6, 1.3, r) * smooth(2.9, 1.6, r)
      y = Math.max(y, 0.95 * g(x, z, 2.5, -1.8, 1.25) * (1 + 0.5 * wob), 1.15 * g(x, z, -2.4, -1.9, 1.3) * (1 + 0.5 * wob), 0.5 * g(x, z, -2.7, 0.6, 0.7) * (1 + 0.4 * wob))
      const land = smooth(0.12, -0.2, z - coastZ(x)) * smooth(4.4, 3.8, Math.hypot(x, z))
      y = lerp(-0.14, y + 0.075, land)
      // Sugarloaf and Morro da Urca, standing in the water
      return Math.max(y, 1.16 * g(x, z, 2.02, 2.42, 0.44, 3.2) * (1 + 0.12 * wob) - 0.05, 0.5 * g(x, z, 1.3, 2.28, 0.42, 2.8) - 0.05, 0.16 * g(x, z, 1.75, 2.3, 0.8, 4) - 0.04)
    }
    k.island({ rings: 38, height, grain: 0.85, moss: 0.5, color: (x, z, y, steep) => {
      const rock = mix('#6d6358', '#9c8f7e', 0.5 + 0.5 * k.noise(Math.atan2(z - cz, x - cx) * 9, y * 0.8)), green = mix('#2f5c33', '#4a7a38', 0.5 + 0.5 * k.noise(x * 2.5, z * 2.5)), beach = z > 0.9 && y < 0.09
      return beach ? '#b59f74' : mix(green, rock, smooth(1.0, 2.0, steep) * (z > cz - 0.4 ? 1 : 0.5))
    } })
    k.water(k.sea(4.4, 0.045, 40), { color: '#0d3f58', foam: 0.1 })

    // terrace, steps and dark granite pedestal
    k.in({ x: cx, y: TOP + 0.03, z: cz }, () => {
      k.add(k.cyl(0.66, 0.72, 0.1, 16), { color: '#8d8272', grain: 0.6 }); k.add(k.cyl(0.52, 0.56, 0.07, 16), { color: '#a2967f', grain: 0.5 }, { y: 0.1 })
      for (let i = 0; i < 4; i++) k.add(k.box(0.42, 0.05, 0.12, 0), { color: '#a2967f', grain: 0.5 }, { z: 0.62 + i * 0.09, y: 0.05 - i * 0.05 })
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + 0.196; if (Math.abs(Math.sin(a) - 1) > 0.1) k.add(k.box(0.24, 0.07, 0.03, 0), { color: '#a2967f', grain: 0.5 }, { x: Math.cos(a) * 0.65, z: Math.sin(a) * 0.65, y: 0.1, ry: -a + Math.PI / 2 }) }
      k.add(k.box(0.92, 0.24, 0.84, 0.04), { color: '#4d463f', grain: 0.4, metal: 0.12 }, { y: 0.16 }); k.add(k.box(0.86, 0.05, 0.78, 0.012), { color: '#6a6157', grain: 0.4 }, { y: 0.4 })
      k.in({ y: 0.43 }, () => { statue(k) })
      // soft light from the terrace: warm at the hem, fading so that the head and hands stay moonlit
      const L = '#ffd09a'
      for (const x of [-0.62, 0.62]) { k.lamp(x, 0.62, 0.85, { power: 1.5, reach: 1.15, color: L }); k.lamp(x * 0.9, 0.55, -0.85, { power: 1.1, reach: 1.0, color: L }) }
      for (const x of [-1.25, 1.25]) k.lamp(x, 1.75, 0.75, { power: 0.75, reach: 0.95, color: '#ffdcb0' })
      k.lamp(0, 2.55, 0.95, { power: 0.8, reach: 0.85, color: '#ffe2bd' }); k.lamp(0, 2.5, -0.9, { power: 0.5, reach: 0.8, color: '#ffe2bd' })
    })

    // Rio at its feet: blocks along the shore, small houses up the slopes
    const free = (x: number, z: number) => Math.hypot(x - 1.65, z - 2.35) > 0.85
    for (let i = 0; i < 420; i++) {
      const x = k.rnd(-3.4, 3.5), z = k.rnd(0.15, 2.05), y = height(x, z), shore = coastZ(x) - z
      if (shore < 0.22 || y < 0.05 || y > 0.42 || !free(x, z) || Math.hypot(x, z) > 3.9 || k.noise(x * 2.2 + 9, z * 2.2) < -0.22) continue
      const tall = shore < 0.62 && k.rnd() < 0.6, h = tall ? k.rnd(0.18, 0.4) : k.rnd(0.06, 0.12)
      block(k, x, z, y, k.rnd(0.08, 0.13), h, { ry: k.rnd(-0.3, 0.3), rows: Math.max(1, Math.round(h / 0.07)), wall: k.pick(['#cfc3b0', '#b9a58c', '#d8b48a', '#a56b57', '#c98d6a']) })
      if (i % 4 === 0) k.lamp(x, y + 0.14, z + 0.1, { power: 0.42, reach: 0.42, color: '#FFAA45' })
    }
    // the shore promenade with its row of lamps, and palms
    for (let i = 0; i < 30; i++) { const x = -3.2 + i * 0.215, z = coastZ(x) - 0.14; if (!free(x, z) || Math.hypot(x, z) > 3.9) continue; bulb(k, x, 0.2, z, 0.022, '#FFC070', 1, 'flicker'); k.add(rod([x, 0.03, z], [x, 0.19, z], 0.006, 3), '#23262c'); if (i % 2) k.lamp(x, 0.2, z, { power: 0.4, reach: 0.4 }); else if (i % 4 === 0) palm(k, x + 0.08, z - 0.04, 0.05, 0.17, { n: 7 }) }
    // floodlights on the rock face, a softer pair on Sugarloaf
    for (const [x, z, p] of [[-1.0, 0.62, 1.15], [0, 0.8, 1.35], [1.05, 0.62, 1.15]]) k.lamp(x, height(x, z) + 0.35, z, { power: p, reach: 0.95, color: '#ffb765' })
    k.lamp(1.75, 0.35, 3.0, { power: 0.95, reach: 0.75, color: '#ffb765' }); k.lamp(2.6, 0.35, 2.7, { power: 0.7, reach: 0.7, color: '#ffb765' })
    // cable car
    const A: P3 = [1.3, 0.52, 2.28], B: P3 = [2.02, 1.18, 2.42]
    for (const p of [A, B]) { k.add(k.box(0.12, 0.06, 0.1, 0), '#d8cbb0', { x: p[0], y: p[1] - 0.05, z: p[2] }); bulb(k, p[0], p[1] + 0.035, p[2], 0.022, '#FFD08A', 1) }
    k.add(k.tube([A, [1.66, 0.8, 2.35], B], 0.004, 3, true, 5), '#1a1a1f'); k.add(k.box(0.06, 0.045, 0.04, 0), { color: '#FFD08A', emit: 0.7 }, { x: 1.62, y: 0.735, z: 2.342 })
    // boats at anchor
    for (const [x, z, a] of [[-0.6, 2.75, 0.4], [0.35, 3.1, -0.5], [-1.7, 2.95, 1.1], [0.15, 2.45, 0.9], [-2.4, 2.6, 0.2]]) k.in({ x, z, y: 0.035, ry: a, s: 0.62 }, () => { k.add(soft(k.hull([[-0.05, 0, -0.14], [0.05, 0, -0.14], [-0.07, 0.06, -0.15], [0.07, 0.06, -0.15], [0, 0.07, 0.2], [0, 0, 0.14]])), '#c9d2d6'); k.add(rod([0, 0.05, 0], [0, 0.4, 0], 0.006, 3), '#c9d2d6'); bulb(k, 0, 0.42, 0, 0.022, '#FFD08A'); k.add(k.box(0.06, 0.05, 0.1, 0), { color: '#FFC070', emit: 0.5 }, { y: 0.06, z: -0.03 }); k.lamp(0, 0.2, 0.1, { power: 0.45, reach: 0.6 }) })

    // Atlantic forest: thick on the flanks, in clumps on ledges of the rock
    const grow = (x: number, z: number, lo: number, hi: number, s: number, thin: number): [number, number, number, number] | null => {
      const y = height(x, z), r = Math.hypot(x - cx, z - cz); if (y < lo || y > hi || r < 0.8 || Math.hypot(x, z) > 4.1 || k.noise(x * 2.1 + 4, z * 2.1) < thin) return null
      const e = 0.06, st = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); return st > 2.3 || (st > 1.4 && z > cz && k.rnd() < 0.6) ? null : [x, z, y - 0.02, s]
    }
    k.foliage(430, () => grow(k.rnd(-3.7, 3.7), k.rnd(-3.6, 0.9), 0.22, 1.9, k.rnd(0.13, 0.26), -0.25), { kinds: ['bush', 'bush', 'tree', 'fern'], leaf: ['#2c6136', '#3b7a3f', '#235233', '#548a3c'] })
    k.foliage(170, () => { const x = k.rnd(-3.4, 3.4), z = k.rnd(0.1, 1.9); return free(x, z) && coastZ(x) - z > 0.2 ? grow(x, z, 0.06, 0.6, k.rnd(0.08, 0.15), -0.15) : null }, { kinds: ['tree', 'bush', 'bush'], leaf: ['#2c6136', '#3b7a3f', '#548a3c'] })
    k.foliage(60, () => { const a = k.rnd(6.283), q = k.rnd(0.1, 0.52), o = k.pick([[2.02, 2.42], [1.3, 2.28], [1.7, 2.32]]), x = o[0] + Math.cos(a) * q, z = o[1] + Math.sin(a) * q, y = height(x, z); return y < 0.07 || (y > 0.4 && y < 0.95) ? null : [x, z, y - 0.02, k.rnd(0.08, 0.15)] }, { kinds: ['bush', 'bush', 'tree'], leaf: ['#2c6136', '#3b7a3f', '#235233'] })
    blooms(k, 34, () => grow(k.rnd(-2.8, 2.8), k.rnd(-0.6, 1.2), 0.15, 1.5, k.rnd(0.12, 0.2), -0.1), ['#b75fc4', '#e8c04a', '#d8568a'], ['#2c6136', '#3b7a3f'])

    // thin cloud drifting round the summit, below the statue
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283 + k.rnd(0.3), r = k.rnd(0.95, 1.5); k.mist(cx + Math.cos(a) * r * 1.25, TOP - k.rnd(0.12, 0.5), cz + Math.sin(a) * r * 0.8, k.rnd(0.38, 0.62), 0.2, '#c9dcea') }
    for (let i = 0; i < 6; i++) k.mist(k.rnd(-2.6, 2.6), k.rnd(0.8, 1.2), k.rnd(-2.6, -1.8), k.rnd(0.6, 0.9), 0.2, '#b9d0e2')
    rim(k, 24, 0.22)
  })
}
