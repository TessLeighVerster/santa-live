import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, block, blooms, bulb, onGround, pane, rim, rod, strip, win } from './london.ts'

// The white sanctuary on top of Monserrate, seen from the city in the west. Guadalupe hill stands to the right (south).
export const meta = { viewFrom: 270, height: 4.8, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.36, coarse: 1.5 }
const WHITE = { color: '#d9d4c6', grain: 0.25, vary: 0.03 }, TILE = { color: '#a4492f', grain: 0.7, moss: 0.12 }, RED = { color: '#8e2f24', grain: 0.2 }

/** The sanctuary, front towards +z, base on y = 0. */
function sanctuary(k: Kit) {
  const roof = (w: number, h: number, d: number, x: number, y: number, z: number) => k.add(k.gable(w, h, d), TILE, { x, y, z })
  // long nave to both sides of the tower
  k.add(k.box(2.35, 0.56, 0.72, 0), WHITE, { x: 0.1, z: -0.2 }); roof(2.5, 0.24, 0.86, 0.1, 0.56, -0.2)
  k.add(k.box(1.0, 0.72, 0.6, 0), WHITE, { x: -0.55, z: -0.22 }); roof(1.08, 0.2, 0.72, -0.55, 0.72, -0.22)
  for (let i = 0; i < 6; i++) if (Math.abs(-0.92 + i * 0.4) > 0.25) win(k, -0.92 + i * 0.4, 0.3, 0.16, 0.1, 0.17, { frame: RED, emit: 0.4 })
  // closed balcony with a red frame beside the tower
  k.add(k.box(0.56, 0.62, 0.3, 0), WHITE, { x: -0.46, z: 0.22 }); k.add(k.box(0.62, 0.05, 0.4, 0), TILE, { x: -0.46, y: 0.62, z: 0.22 }); k.add(k.box(0.5, 0.19, 0.02, 0), RED, { x: -0.46, y: 0.37, z: 0.375 }); for (const x of [-0.6, -0.46, -0.32]) win(k, x, 0.395, 0.385, 0.105, 0.14, { point: -1, emit: 0.5 })
  // arcade on the right: three open arches with a light inside
  k.in({ x: 0.82, z: 0.3 }, () => { k.add(k.arcade(0.86, 0.36, 0.07, 3, 0.2, 0.26), WHITE, { z: 0.14 }); k.add(k.box(0.86, 0.36, 0.05, 0), WHITE, { z: -0.12 }); k.add(k.box(0.92, 0.035, 0.42, 0), WHITE, { y: 0.36, z: 0.02 }); for (const x of [-0.2, 0.2]) k.lamp(x, 0.2, 0.0, { power: 0.5, reach: 0.4, color: '#ff9f45' }) })
  // round wing on the left
  k.in({ x: -1.18, z: -0.12 }, () => { k.add(k.cyl(0.46, 0.46, 0.42, 18), WHITE); k.add(band(0.5, 0.5, 0.045, 18), TILE, { y: 0.41 }); for (let i = 0; i < 6; i++) { const a = -1.35 + i * 0.42; win(k, Math.sin(a) * 0.462, 0.17, Math.cos(a) * 0.462, 0.11, 0.14, { ry: a, point: -1, emit: 0.26, frame: RED }) } })
  // the tower: a tall plain shaft, three shrinking belfry stages, a pointed cap and a small cross
  k.in({ x: 0.06, z: 0.24 }, () => {
    const st = (y: number, w: number, h: number, cap: number) => { k.add(k.box(w, h, w, 0), WHITE, { y }); k.add(k.box(w + cap, 0.045, w + cap, 0), TILE, { y: y + h }) }
    st(0, 0.46, 1.3, 0.1); st(1.34, 0.36, 0.2, 0.07); st(1.58, 0.29, 0.18, 0.06); st(1.8, 0.21, 0.13, 0.04)
    k.add(k.lathe([[0.1, 0], [0.085, 0.09], [0.045, 0.22], [0.012, 0.3]], 8), WHITE, { y: 1.97 })
    k.add(rod([0, 2.25, 0], [0, 2.47, 0], 0.011), '#5a5148'); k.add(rod([-0.05, 2.4, 0], [0.05, 2.4, 0], 0.011), '#5a5148')
    for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a); win(k, s * 0.23, 0.92, c * 0.23, 0.13, 0.24, { ry: a, frame: RED, emit: 0.5 }); win(k, s * 0.18, 1.38, c * 0.18, 0.12, 0.13, { ry: a, frame: RED, emit: 0.5 }); win(k, s * 0.145, 1.62, c * 0.145, 0.09, 0.11, { ry: a, emit: 0.4 }) }
    // doorway
    k.add(pane(k, 0.27, 0.44, 0), RED, { z: 0.234 }); win(k, 0, 0.01, 0.236, 0.19, 0.37, { emit: 0.35, color: '#FFB24A' })
  })
  // terrace and white retaining wall
  k.add(k.box(3.2, 0.08, 1.35, 0), { color: '#a99f8d', grain: 0.6 }, { x: -0.05, y: -0.08, z: 0.1 }); k.add(k.box(3.24, 0.5, 0.08, 0), WHITE, { x: -0.05, y: -0.42, z: 0.8 }); k.add(k.box(3.24, 0.05, 0.12, 0), TILE, { x: -0.05, y: 0.06, z: 0.8 })
  for (let i = 0; i < 9; i++) k.add(pane(k, 0.2, 0.3, 0), { color: '#7d776b', grain: 0.6 }, { x: -1.45 + i * 0.35, y: -0.38, z: 0.843 })
  for (let i = 0; i < 12; i++) bulb(k, -1.55 + i * 0.272, 0.15, 0.8, 0.026, '#FFD08A', 0.95)
  // light: floods on the terrace, white and warm; the belfry fades into moonlight
  const L = '#ffd59a'
  for (const [x, p] of [[-1.1, 1.1], [-0.42, 1.5], [0.34, 1.9], [1.0, 1.2]]) k.lamp(x, 0.06, 0.72, { power: p, reach: 0.72, color: L })
  k.lamp(0.06, 0.95, 0.75, { power: 0.85, reach: 0.65, color: L }); k.lamp(0.55, 0.85, 0.1, { power: 0.45, reach: 0.55, color: L }); for (const x of [-0.32, 0.44]) k.lamp(x, 1.5, 0.7, { power: 2.4, reach: 0.62, color: L })
  for (const x of [-0.8, 0.6]) k.lamp(x, 0.1, -0.95, { power: 0.9, reach: 0.7, color: L }); k.lamp(0.06, 1.0, -0.5, { power: 0.5, reach: 0.6, color: L })
}

export function build(k: Kit) {
  k.in({ ry: -Math.PI / 2 }, () => {   // here +z looks west over the city, +x is south
    const TOP = 2.2, hz = -0.95
    const height = (x: number, z: number) => {
      const wob = k.fbm(x * 1.5 + 2, z * 1.5, 4), ang = Math.atan2(z - hz, x), gul = 0.16 * Math.abs(k.noise(ang * 3.1, 1.3)) + 0.05 * Math.sin(ang * 13 + 2 * wob)
      const r = Math.hypot(Math.max(0, Math.abs(x + 0.05) - 1.45) / 1.35, Math.max(0, Math.abs(z - hz - 0.1) - 0.62) / (z > hz ? 1.35 : 1.0)), t = Math.max(0, r + gul * smooth(0, 0.4, r))
      let y = TOP * Math.exp(-Math.pow(t / 0.78, 1.55)) + 0.22 * wob * smooth(0.15, 0.6, t) * smooth(2.2, 1.0, t)
      const g = Math.hypot((x - 3.0) / 0.95, (z + 1.9) / 1.1); y = Math.max(y, 1.55 * Math.exp(-Math.pow(g, 1.7)) * (1 + 0.4 * wob)); const g2 = Math.hypot((x + 3.1) / 0.9, (z + 1.7) / 1.0); y = Math.max(y, 1.15 * Math.exp(-Math.pow(g2, 1.7)) * (1 + 0.4 * wob))
      return y + 0.05
    }
    k.island({ rings: 34, height, grain: 0.85, moss: 0.5, color: (x, z, y, steep) => { const green = mix('#2c5231', '#4b7538', 0.5 + 0.5 * k.noise(x * 2.3, z * 2.3)); return y < 0.16 && z > 0.6 ? mix('#5d5348', '#6f6250', 0.5 + 0.5 * k.noise(x * 6, z * 6)) : mix(green, '#7a6a55', smooth(1.5, 2.4, steep) * 0.75) } })
    k.in({ y: TOP + 0.12, z: hz + 0.02 }, () => sanctuary(k))

    // the pilgrims' path zigzags up the hill, marked by festive lights
    const path: P2[] = [[0.9, 1.75], [-0.75, 1.42], [0.95, 1.08], [-0.85, 0.76], [0.85, 0.46], [-0.3, 0.16], [0.1, -0.02]]
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.17), P = (t: number): P3 => { const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return [x, height(x, z), z] }
      for (let j = 0; j < n; j++) { const p = P(j / n), q = P((j + 1) / n); k.add(strip(k, [p[0], p[1] + 0.022, p[2]], [q[0], q[1] + 0.022, q[2]], 0.085, [0, 1, 0.5]), { color: '#a08e72', grain: 0.6 }); bulb(k, p[0], p[1] + 0.09, p[2] + 0.05, 0.02, ['#FFB24A', '#FFD08A', '#ff7a5c', '#7fd6ff'][(i * 3 + j) % 4], 0.95); if (j % 4 === 1) k.lamp(p[0], p[1] + 0.16, p[2] + 0.12, { power: 0.62, reach: 0.5, color: '#ffb765' }) }
    }
    // cable car from the foot of the hill to the terrace
    const low: P3 = [1.75, 0.28, 1.65], high: P3 = [1.42, TOP + 0.28, -0.3], rope = (t: number): P3 => [lerp(low[0], high[0], t), lerp(low[1], high[1], t) - 0.3 * t * (1 - t), lerp(low[2], high[2], t)]
    for (const d of [-0.045, 0.045]) k.add(k.tube([0, 0.25, 0.5, 0.75, 1].map(t => { const p = rope(t); return [p[0] + d, p[1], p[2]] as P3 }), 0.005, 3, true, 8), '#20242a')
    for (const [t, d] of [[0.36, -0.045], [0.7, 0.045]]) { const p = rope(t); k.add(k.box(0.13, 0.11, 0.1, 0), { color: '#a8322a', grain: 0.1 }, { x: p[0] + d, y: p[1] - 0.17, z: p[2] }); for (const s of [-1, 1]) k.add(k.box(0.1, 0.055, 0.004, 0), { color: '#FFE3B8', emit: 0.7 }, { x: p[0] + d, y: p[1] - 0.13, z: p[2] + s * 0.053 }); k.lamp(p[0] + d, p[1] - 0.1, p[2] + 0.12, { power: 0.35, reach: 0.4 }) }
    k.add(k.box(0.4, 0.24, 0.3, 0), WHITE, { x: low[0], y: 0.08, z: low[2] + 0.1 }); k.add(k.gable(0.46, 0.12, 0.38), TILE, { x: low[0], y: 0.32, z: low[2] + 0.1 }); win(k, low[0], 0.13, low[2] + 0.255, 0.26, 0.1, { point: -1, emit: 0.6 })
    k.add(k.box(0.28, 0.24, 0.24, 0), WHITE, { x: high[0], y: TOP + 0.1, z: high[2] - 0.05 }); k.add(k.gable(0.34, 0.1, 0.3), TILE, { x: high[0], y: TOP + 0.34, z: high[2] - 0.05 })

    // the city: tiled colonial houses at the foot, brick towers further out
    const brick = ['#9c5238', '#b0633f', '#84452f', '#c07a4e', '#a65b46'], old = ['#d8c9a8', '#c96f4a', '#d9a04e', '#7d9fae', '#b9a58c']
    const spire: P2[] = [[-2.75, 1.75], [-2.3, 2.15], [-1.95, 2.75], [2.55, 2.3], [2.95, 1.6], [2.2, 2.85], [-3.0, 1.15], [0.95, 3.35], [-0.9, 3.4]]
    spire.forEach(([x, z], i) => { const w = k.rnd(0.24, 0.32), h = i === 0 ? 1.35 : k.rnd(0.55, 1.0); block(k, x, z, 0.05, w, h, { rows: Math.round(h / 0.085), wall: i === 0 ? '#8d939a' : k.pick(brick), lit: 0.72, ry: k.rnd(-0.25, 0.25) }); k.lamp(x, 0.12, z + w * 0.9, { power: 0.75, reach: 0.6, color: '#ffb35e' }); if (i === 0) for (let q = 0; q < 4; q++) bulb(k, x + (q % 2 ? 1 : -1) * w * 0.45, h + 0.07, z + (q > 1 ? 1 : -1) * w * 0.45, 0.03, ['#ffd23f', '#4f8fff', '#ff5a4a', '#ffd23f'][q], 1) })
    const homes: P2[] = []
    for (let i = 0; i < 620; i++) {
      const x = k.rnd(-3.6, 3.6), z = k.rnd(0.95, 3.75), y = onGround(height, x, z); if (y > 0.34 || Math.hypot(x, z) > 3.95 || k.noise(x * 1.9 + 5, z * 1.9) < -0.62 || Math.abs(((x + 9) % 0.62) - 0.31) > 0.25 || Math.abs(((z + 9) % 0.5) - 0.25) > 0.2 || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.145) || spire.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.3) || Math.hypot(x - low[0], z - low[2]) < 0.35 || (z < 1.95 && Math.abs(x) < 1.1)) continue
      homes.push([x, z]); const colonial = z < 2.5, h = colonial ? k.rnd(0.09, 0.15) : k.rnd(0.12, 0.34); block(k, x, z, y, k.rnd(0.11, 0.16), h, { rows: Math.max(1, Math.round(h / 0.085)), wall: k.pick(colonial ? old : brick), roof: colonial ? '#a4492f' : undefined, ry: k.rnd(-0.08, 0.08) })
      if (homes.length % 3 === 0 && k.lamps.length < 112) k.lamp(x + 0.1, y + 0.14, z + 0.14, { power: 0.5, reach: 0.46, color: '#FFAA45' })
    }
    for (let i = 0; i < 40; i++) { const x = -3.4 + (i % 10) * 0.75 + k.rnd(-0.1, 0.1), z = 2.0 + Math.floor(i / 10) * 0.48; if (Math.hypot(x, z) > 3.85 || k.lamps.length > 112) continue; bulb(k, x, 0.24, z, 0.026, '#FFC070', 1, 'flicker'); k.add(rod([x, 0.04, z], [x, 0.23, z], 0.007, 3), '#23262c'); k.lamp(x, 0.24, z, { power: 0.5, reach: 0.5, color: '#FFAA45' }) }
    // floodlights low on the forest
    for (const [x, z, p] of [[-1.5, 1.05, 1.0], [0, 1.3, 1.0], [1.35, 1.1, 0.9], [-2.4, 0.2, 0.7], [-0.9, 0.3, 0.7], [0.9, 0.2, 0.7]]) k.lamp(x, height(x, z) + 0.4, z, { power: p * 1.35, reach: 0.95, color: '#ffb765' })

    // Andean forest: thick on the slopes, gaps along the path
    const onPath = (x: number, z: number) => { for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 0.12) return true } return false }
    const grow = (x: number, z: number, lo: number, hi: number, s: number, thin: number): [number, number, number, number] | null => { const y = onGround(height, x, z); return y < lo || y > hi || Math.hypot(x, z) > 4.1 || onPath(x, z) || k.noise(x * 2.2 + 8, z * 2.2) < thin ? null : [x, z, y - 0.03, s] }
    k.foliage(430, () => grow(k.rnd(-3.0, 3.0), k.rnd(-0.4, 1.6), 0.25, TOP - 0.06, k.rnd(0.17, 0.33), -0.5), { kinds: ['tree', 'tree', 'bush', 'bush'], leaf: ['#2b5c36', '#3b7440', '#224d33', '#4f7f3a'] })
    k.foliage(170, () => grow(k.rnd(-3.8, 3.8), k.rnd(-3.3, 0.2), 0.3, TOP - 0.05, k.rnd(0.2, 0.34), -0.05), { kinds: ['tree', 'bush'], leaf: ['#2b5c36', '#3b7440', '#224d33'] })
    k.foliage(70, () => grow(k.rnd(-3.4, 3.4), k.rnd(1.2, 3.6), 0.0, 0.4, k.rnd(0.1, 0.18), -0.1), { kinds: ['tree', 'bush'], leaf: ['#3b7440', '#4f7f3a'] })
    blooms(k, 30, () => grow(k.rnd(-1.8, 1.8), k.rnd(-0.1, 1.6), 0.3, TOP, k.rnd(0.14, 0.2), -0.2), ['#c65fb0', '#e8c04a', '#e06a5a'], ['#2f6438', '#3f7d42'])
    // cloud resting on the shoulders of the hill
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; k.mist(s * k.rnd(1.9, 3.3), k.rnd(1.0, 1.9), k.rnd(-1.9, -0.3), k.rnd(0.5, 0.85), 0.24, '#c9dcea') }
    rim(k, 24, 0.2)
  })
}
