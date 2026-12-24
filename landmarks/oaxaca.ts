import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Monte Alban, the Zapotec city on a levelled hilltop above the valley of Oaxaca. Seen from the North Platform, looking south along the plaza.
// True layout: South Platform at the far end, buildings G-H-I in the middle, arrow-shaped Building J behind them turned off the grid,
// System M, the Danzantes building and System IV along the west; ball court, Building P and the Palace along the east. The plaza is shortened here.
export const meta = { viewFrom: 14, height: 3.75, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.32, coarse: 1.3 }

const P = 1.05 // height of the plaza
export function build(k: Kit) {
  const stone = { color: '#b7a07a', grain: 0.95, moss: 0.12, vary: 0.08 }, pale = { color: '#cbb58c', grain: 0.85, moss: 0.05, vary: 0.1 }, old = { color: '#94815f', grain: 1, moss: 0.25, vary: 0.1 }
  // ---- the hill: level on top, terraced flanks
  const edge = (x: number, z: number) => { const dx = Math.max(0, Math.abs(x) - 1.95), dz = Math.max(0, Math.abs(z - 0.15) - 2.15); return Math.hypot(dx, dz) + 0.1 * k.noise(x * 1.6, z * 1.6) }
  const height = (x: number, z: number) => {
    const t = Math.max(0, Math.min(1, 1 - (edge(x, z) - 0.55) / 1.25)), s = t * 5, i = Math.floor(s), f = s - i // five habitation terraces
    return 0.05 + (P - 0.05) * (t >= 1 ? 1 : (i + smooth(0.25, 0.95, f)) / 5 * 0.75 + t * 0.25) + 0.03 * k.noise(x * 2.3, z * 2.3) * (t < 1 ? 1 : 0.12)
  }
  // the footpath that zigzags up from the valley
  const path: P2[] = [[1.15, -4.0], [0.75, -3.65], [-0.75, -3.55], [-0.95, -3.4], [-0.8, -3.25], [0.95, -3.12], [1.2, -2.98], [1.05, -2.8], [0.75, -2.45]]
  const toPath = (x: number, z: number) => { let d = 9; for (let i = 0; i + 1 < path.length; i++) { const [a, b] = path[i], [c, e] = path[i + 1], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)) } return d }
  k.island({ radius: 4.5, rings: 31, height, grain: 1, moss: 0.12, color: (x, z, y, steep) => {
    const dry = mix('#a08a4e', '#66743a', 0.5 + 0.75 * k.noise(x * 1.8, z * 1.8)), worn = smooth(0.15, 0.5, k.noise(x * 1.3 + 5, z * 1.3)) * (y > P - 0.1 ? 0.6 : 0.15)
    return mix(mix(mix(dry, '#b49a68', worn), '#86704e', smooth(0.75, 1.5, steep) * 0.8), '#b09a6a', smooth(0.13, 0.05, toPath(x, z)))
  } })

  // ---- building blocks. Each platform stands on y = 0 with its stair facing +z.
  const stair = (w: number, h: number, zFoot: number, zTop: number, n: number, rail = 0.12) => {
    const q: P3[] = [], a = w / 2
    for (let i = 0; i < n; i++) { const y0 = (i / n) * h, y1 = ((i + 1) / n) * h, z0 = lerp(zFoot, zTop, i / n), z1 = lerp(zFoot, zTop, (i + 1) / n), j = 0.008 * k.noise(i * 2.1, w * 9); q.push([-a, y0, z0 + j], [a, y0, z0 - j], [a, y1, z0 - j], [-a, y0, z0 + j], [a, y1, z0 - j], [-a, y1, z0 + j], [-a, y1, z0 + j], [a, y1, z0 - j], [a, y1, z1], [-a, y1, z0 + j], [a, y1, z1], [-a, y1, z1]) }
    k.add(k.soup(q), { ...pale, color: '#c7b087' })
    for (const s of [-1, 1]) { const u = s * (a + 0.012), v = s * (a + rail), up = 0.05; k.add(k.hull([[u, 0, zFoot + 0.02], [v, 0, zFoot + 0.02], [u, up, zFoot + 0.02], [v, up, zFoot + 0.02], [u, h + up * 0.6, zTop + 0.02], [v, h + up * 0.6, zTop + 0.02], [u, h + up * 0.6, zTop - 0.08], [v, h + up * 0.6, zTop - 0.08], [u, 0, zTop - 0.08], [v, 0, zTop - 0.08]]), stone) }
  }
  /** tiers of sloping wall, each with the overhanging double cornice of Monte Alban */
  const platform = (w: number, d: number, h: number, tiers: number, o: { in?: number; sw?: number; run?: number; steps?: number } = {}) => {
    const th = h / tiers, step = o.in ?? 0.16
    for (let t = 0; t < tiers; t++) {
      const a = w - t * step * 2, b = d - t * step * 2, y = t * th
      k.add(k.frustum(a, b, a - 0.07, b - 0.07, th * 0.66), stone, { y })
      k.add(k.box(a - 0.03, th * 0.2, b - 0.03, 0), pale, { y: y + th * 0.62 }); k.add(k.box(a + 0.005, th * 0.2, b + 0.005, 0.008), pale, { y: y + th * 0.8 })
    }
    if (o.sw) { const zTop = d / 2 - (tiers - 1) * step - 0.01; stair(o.sw, h, d / 2 + (o.run ?? 0.2), zTop, o.steps ?? Math.round(h / 0.055)) }
  }
  const ruin = (w: number, d: number, cols: number) => { // low walls and column stumps where a temple stood
    for (const s of [-1, 1]) k.add(k.box(0.07, k.rnd(0.09, 0.16), d, 0), stone, { x: s * (w / 2 - 0.035) })
    k.add(k.box(w, 0.13, 0.07, 0), stone, { z: -d / 2 + 0.035 })
    for (let i = 0; i < cols; i++) k.add(k.cyl(0.036, 0.042, k.rnd(0.09, 0.2), 7), pale, { x: (i - (cols - 1) / 2) * (w / cols) * 0.8, z: d / 2 - 0.06 })
  }
  const warm = (x: number, y: number, z: number, power = 1, reach = 0.7) => k.lamp(x, y, z, { color: '#ffb260', power, reach })
  const flame = (x: number, z: number, y = 0, p = 0.45) => { k.add(k.lathe([[0.03, 0], [0.018, 0.025], [0.042, 0.06], [0.034, 0.062]], 7), '#6e4a34', { x, y, z }); k.add(k.sphere(0.024, 6, 5), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x, y: y + 0.045, z, sy: 1.5 }); k.lamp(x, y + 0.13, z, { power: p, reach: 0.55 }) }

  k.in({ y: P }, () => {
    // South Platform, the great pyramid that closes the plaza
    k.in({ z: 2.0, ry: Math.PI }, () => {
      platform(3.5, 1.7, 1.3, 4, { in: 0.17, sw: 1.15, run: 0.42, steps: 24 })
      k.in({ y: 1.3 }, () => {
        k.in({ x: 0.35, z: -0.15 }, () => { platform(1.0, 0.72, 0.42, 3, { in: 0.1, sw: 0.36, run: 0.1, steps: 8 }); k.in({ y: 0.42 }, () => ruin(0.42, 0.3, 3)); warm(0, 0.12, 0.62, 0.9, 0.55); flame(-0.42, 0.44); flame(0.42, 0.44) })
        k.in({ x: -0.8, z: -0.1 }, () => { platform(0.55, 0.5, 0.2, 2, { in: 0.08 }); warm(0, 0.1, 0.45, 0.45, 0.4) })
      })
      for (const x of [-1.45, -0.95, 0.95, 1.45]) warm(x, 0.08, 1.22, 1.25, 0.85)
      warm(0, 0.12, 1.75, 1.3, 0.9); warm(-0.72, 0.75, 0.86, 0.5, 0.5); warm(0.72, 0.75, 0.86, 0.5, 0.5); warm(1.95, 0.08, 0.3, 1.0, 0.8); warm(-1.95, 0.08, 0.3, 1.0, 0.8)
      for (const s of [-1, 1]) flame(s * 0.78, 1.42)
    })
    // Building J: an arrowhead, turned about 45 degrees, its stair to the north-east
    k.in({ x: -0.05, z: 0.52, ry: Math.PI * 0.77 }, () => {
      const arrow = (s: number): P2[] => [[-0.42 * s, 0.26 * s], [0.42 * s, 0.26 * s], [0.42 * s, -0.12 * s], [0, -0.52 * s], [-0.42 * s, -0.12 * s]]
      const prism = (a: P2[], b: P2[], y0: number, y1: number) => { const n = a.length; return k.soup([...a.flatMap((p, i) => { const j = (i + 1) % n, A: P3 = [p[0], y0, p[1]], B: P3 = [a[j][0], y0, a[j][1]], C: P3 = [b[j][0], y1, b[j][1]], D: P3 = [b[i][0], y1, b[i][1]]; return [A, C, B, A, D, C] }), ...b.flatMap((p, i) => { const j = (i + 1) % n; return [[p[0], y1, p[1]], [0, y1, 0], [b[j][0], y1, b[j][1]]] as P3[] })]) }
      k.add(prism(arrow(1), arrow(0.94), 0, 0.2), stone); k.add(prism(arrow(0.97), arrow(0.97), 0.2, 0.27), pale); k.add(prism(arrow(0.74), arrow(0.7), 0.27, 0.4), stone); k.add(prism(arrow(0.73), arrow(0.73), 0.4, 0.45), pale)
      stair(0.42, 0.27, 0.42, 0.24, 6, 0.07); warm(0, 0.1, 0.66, 0.8, 0.55)
    })
    // Buildings G, H and I on their long shared platform, stair to the east
    k.in({ x: -0.02, z: -0.62, ry: Math.PI / 2 }, () => {
      platform(1.5, 0.72, 0.2, 1); k.in({ y: 0.2 }, () => { platform(0.62, 0.5, 0.26, 2, { in: 0.07, sw: 0.34, run: 0.18, steps: 6 }); k.in({ y: 0.26 }, () => ruin(0.38, 0.26, 4)); for (const s of [-1, 1]) k.in({ x: s * 0.53 }, () => { platform(0.36, 0.46, 0.14, 1); k.in({ y: 0.14 }, () => ruin(0.26, 0.3, 2)) }) })
      stair(0.5, 0.2, 0.54, 0.35, 5, 0.08); for (const s of [-1, 1]) { warm(s * 0.55, 0.08, 0.6, 0.75, 0.55); warm(s * 0.95, 0.08, 0.1, 0.85, 0.6) } flame(0.35, 0.62); flame(-0.35, 0.62)
    })
    // west side: System M, the Danzantes building, System IV, each with its stair to the plaza
    for (const [z, w, h, t] of [[0.78, 0.8, 0.62, 4], [-0.32, 0.92, 0.42, 2], [-1.42, 0.85, 0.66, 4]] as [number, number, number, number][]) k.in({ x: -1.78, z, ry: Math.PI / 2 }, () => {
      platform(w, 0.78, h, t, { in: 0.09, sw: w * 0.46, run: 0.2, steps: Math.round(h / 0.05) })
      k.in({ y: h, z: -0.05 }, () => ruin(w * 0.42, 0.24, 4))
      if (t === 2) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.add(k.box(0.05, 0.13, 0.012, 0), { ...pale, color: '#a8977a', vary: 0.2 }, { x: s * (0.27 + i * 0.045), y: 0.01, z: 0.4, rx: -0.05 }) // the carved slabs at its foot
      for (const s of [-1, 1]) warm(s * w * 0.42, 0.07, 0.62, 0.95, 0.6); flame(0, 0.72)
    })
    // east side: the Palace, Building P, and the ball court with its two sloping sides
    for (const [z, w, h, t] of [[0.75, 0.9, 0.3, 2], [-0.28, 0.72, 0.5, 3]] as [number, number, number, number][]) k.in({ x: 1.78, z, ry: -Math.PI / 2 }, () => {
      platform(w, 0.72, h, t, { in: 0.08, sw: w * 0.6, run: 0.18, steps: Math.round(h / 0.05) }); k.in({ y: h, z: -0.05 }, () => ruin(w * 0.55, 0.3, 4))
      for (const s of [-1, 1]) warm(s * w * 0.45, 0.07, 0.56, 0.85, 0.58); flame(0, 0.66)
    })
    k.in({ x: 1.62, z: -1.42 }, () => {
      for (const s of [-1, 1]) { k.add(k.hull([[s * 0.14, 0, -0.42], [s * 0.14, 0, 0.42], [s * 0.36, 0.24, -0.4], [s * 0.36, 0.24, 0.4], [s * 0.52, 0.24, -0.4], [s * 0.52, 0.24, 0.4], [s * 0.54, 0, -0.42], [s * 0.54, 0, 0.42]]), stone); for (let i = 1; i < 5; i++) k.add(k.box(0.03, 0.02, 0.8, 0), pale, { x: s * (0.14 + i * 0.044), y: i * 0.048 }) }
      warm(0, 0.12, -0.6, 0.8, 0.6); warm(0, 0.1, 0.6, 0.6, 0.5)
    })
    // the edge of the North Platform in front, with the thick stumps of its colonnade
    k.in({ x: -0.15, z: -2.42 }, () => {
      k.add(k.box(2.3, 0.34, 0.52, 0.015), stone, { y: -0.24 }); for (let i = 0; i < 2; i++) k.add(k.box(2.0, 0.05 * (2 - i), 0.06, 0), pale, { z: 0.28 + i * 0.055 })
      for (let i = 0; i < 6; i++) for (const r of [-1, 1]) k.add(k.cyl(0.075, 0.08, k.rnd(0.07, 0.2), 9), { ...pale, vary: 0.12 }, { x: (i - 2.5) * 0.34, y: 0.1, z: r * 0.12 })
      warm(-0.85, 0.2, 0, 0.45, 0.45); warm(0.85, 0.2, 0, 0.45, 0.45); warm(0.6, -0.02, -0.6, 0.7, 0.6); warm(-0.7, -0.02, -0.6, 0.7, 0.6)
    })
  })

  // ---- the lights of Oaxaca in the valley at the foot of the hill, colour-washed walls and flat roofs
  const homes: P2[] = []
  for (let i = 0; i < 2400 && homes.length < 112; i++) {
    const a = k.rnd(-0.95, 1.4), r = k.rnd(3.15, 4.12), x = Math.sin(a) * r, z = -Math.cos(a) * r, y = height(x, z); if (y > 0.46 || toPath(x, z) < 0.09 || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.115) || k.noise(x * 1.7 + 2, z * 1.7) < -0.12) continue
    homes.push([x, z]); const w = k.rnd(0.075, 0.115), h = k.rnd(0.04, 0.075), gy = y * smooth(4.5, 3.6, r)
    k.in({ x, y: gy - 0.03, z, ry: Math.PI - a + k.rnd(-0.3, 0.3) }, () => { k.add(k.box(w * 1.25, h + 0.03, w * 0.75, 0), { color: k.pick(['#c08058', '#cda25a', '#7f98a0', '#b8685a', '#d8c7a4', '#cdb590', '#cdb590', '#a8745e']), grain: 0.35 }); for (const s of [-1, 1]) if (k.rnd() < 0.8) k.window(s * w * 0.24, 0.03 + h * 0.3, w * 0.375 + 0.002, w * 0.26, h * 0.5, { emit: k.rnd(0.45, 0.85), color: k.pick(['#FFB24A', '#FFD08A', '#ff9a4a']) }) })
    if (homes.length % 5 === 0) k.lamp(x * 1.03, gy + 0.13, z * 1.03, { color: '#FFAA45', power: 0.5, reach: 0.38 })
  }

  // ---- dry-season plants: golden grass, scrub, white-flowering casahuate trees, a few candelabra cacti
  const plant = (r0: number, r1: number, lo: number, hi: number, cut: number, s0: number, s1: number) => (): [number, number, number, number] | null => { const a = k.rnd(6.283), r = k.rnd(r0, r1), x = Math.sin(a) * r, z = Math.cos(a) * r, y = height(x, z) * smooth(4.5, 3.6, r); return y < lo || y > hi || k.noise(x * 1.9 + 3, z * 1.9) < cut ? null : [x, z, y - 0.02, k.rnd(s0, s1)] }
  const clear = (f: () => [number, number, number, number] | null) => () => { const q = f(); return q && (toPath(q[0], q[1]) < 0.14 || (q[1] < -1.9 && q[2] > P - 0.25)) ? null : q }
  k.foliage(200, clear(plant(2.7, 4.1, 0.05, P - 0.04, -0.2, 0.1, 0.2)), { kinds: ['bush', 'tuft', 'tree', 'tuft'], leaf: ['#4e6a34', '#6b7a3c', '#3d5c33', '#80803f'] })
  k.foliage(90, clear(plant(2.6, 4.0, 0.08, P - 0.04, 0.12, 0.2, 0.34)), { kinds: ['tree', 'tree', 'bush'], leaf: ['#3f5f34', '#56713a', '#47662f'] })
  const clumps: P2[] = [[0.9, -3.3], [1.55, -3.2], [-0.45, -3.25], [-1.2, -3.1], [0.35, -3.35], [2.35, -2.75], [-1.75, -2.95], [-0.15, -3.36], [2.0, -3.0], [0.25, -2.82], [-1.55, -3.6], [1.75, -3.55], [2.75, -2.3], [-2.65, -2.3]]
  k.foliage(160, clear(() => { const [a, b] = k.pick(clumps), x = a + k.rnd(-0.3, 0.3) + k.rnd(-0.2, 0.2), z = b + k.rnd(-0.14, 0.14); return [x, z, height(x, z) * smooth(4.5, 3.6, Math.hypot(x, z)) - 0.02, k.rnd(0.1, 0.22)] }), { kinds: ['bush', 'bush', 'bush', 'tree', 'tuft'], leaf: ['#4e6a34', '#6b7a3c', '#3d5c33', '#587238'] })
  k.foliage(30, clear(plant(2.7, 3.9, 0.15, P - 0.1, -0.4, 0.2, 0.28)), { kinds: ['tree'], leaf: ['#d6d0b8', '#c9c6a8'] })
  k.foliage(80, () => { const x = k.rnd(-2.3, 2.3), z = k.rnd(-2.0, 1.0); return Math.abs(x) < 0.75 || (Math.abs(x) > 1.2 && z > -2) || k.noise(x * 3, z * 3) < 0 ? null : [x, z, P, k.rnd(0.06, 0.13)] }, { kinds: ['tuft', 'tuft', 'bush'], leaf: ['#8c8048', '#6f7a3e', '#a08c50'] })
  k.foliage(20, () => { const s = k.pick([-1, 1]); return [s * k.rnd(2.25, 2.5), k.rnd(-1.3, 2.4), P - 0.03, k.rnd(0.24, 0.36)] }, { kinds: ['tree'], leaf: ['#466534', '#587238'] })
  for (const [x, z] of [[0.95, -3.72], [0.1, -3.7], [-0.6, -3.66], [-1.1, -3.38], [-0.2, -3.05], [0.6, -3.0], [1.35, -2.92]] as P2[]) k.in({ x, y: height(x, z) - 0.01, z, s: 0.42 }, () => k.lantern(0, 0, { h: 0.22, power: 0.9 }))
  for (let i = 0; i < 5; i++) { const a = k.rnd(-0.9, 0.9), r = k.rnd(3.0, 3.3), x = Math.sin(a) * r, z = -Math.cos(a) * r, y = height(x, z); k.in({ x, y: y - 0.02, z, s: k.rnd(0.24, 0.34) }, () => { for (let j = 0; j < 5; j++) k.add(k.cyl(0.045, 0.055, k.rnd(0.6, 1.1), 5), { color: '#4a7048', grain: 0.6 }, { x: k.rnd(-0.18, 0.18), z: k.rnd(-0.18, 0.18), rz: k.rnd(-0.12, 0.12) }) }) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 8; i++) { const a = k.rnd(-0.6, 3.74); k.mist(Math.cos(a) * 3.3, k.rnd(0.35, 0.6), Math.sin(a) * 3.3, k.rnd(0.5, 0.8), 0.13) }
}
