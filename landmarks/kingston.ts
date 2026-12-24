import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, block, blooms, boulder, bulb, leafy, onGround, palm, rim, rod, soft, surf, win } from './london.ts'

// The Blue Mountains behind Kingston Harbour, seen from the sea in the south-west. A great house with verandahs and a street market stand in front.
export const meta = { viewFrom: 205, height: 4.1, radius: 4.5 }
export const bakeOptions = { fine: 0.38, coarse: 1.4 }

/** White Jamaican great house: two storeys of verandah, double stair, hipped roof. Front +z. */
function greatHouse(k: Kit) {
  const w = { color: '#dcd8c8', grain: 0.15, vary: 0.02 }, r = { color: '#566b78', grain: 0.5 }, sh = { color: '#2f6e78', grain: 0.2 }
  k.add(k.box(1.5, 0.12, 0.8, 0), { color: '#a35a42', grain: 0.7 }); k.add(k.box(1.36, 0.58, 0.5, 0), w, { y: 0.12, z: -0.08 }); k.add(k.frustum(1.56, 0.86, 0.75, 0.12, 0.3), r, { y: 0.7 })
  k.add(k.box(1.5, 0.03, 0.8, 0), w, { y: 0.41 }); k.add(k.box(1.52, 0.035, 0.82, 0), w, { y: 0.67 })
  for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.18; k.add(rod([x, 0.12, 0.38], [x, 0.68, 0.38], 0.016, 4), w); if (i < 8) for (const y of [0.45, 0.16]) if (y > 0.3 || Math.abs(i - 3.5) > 1) k.add(k.box(0.17, 0.05, 0.008, 0), w, { x: x + 0.09, y, z: 0.385 }) }
  for (let i = 0; i < 7; i++) { const x = -0.54 + i * 0.18; for (const y of [0.16, 0.45]) { if (i === 3 && y < 0.3) { win(k, x, 0.13, 0.17, 0.12, 0.23, { point: -1, frame: sh, emit: 0.5 }); continue } win(k, x, y + 0.02, 0.17, 0.08, 0.16, { point: -1, frame: sh, emit: 0.42 }) } }
  k.in({ z: 0.44, y: 0.7 }, () => { k.add(k.box(0.5, 0.03, 0.14, 0), w, { y: -0.03 }); k.add(k.extrude([[-0.27, 0], [0.27, 0], [0, 0.17]], 0.1), w, {}); for (const x of [-0.2, 0.2]) k.add(rod([x, -0.58, 0.04], [x, 0, 0.04], 0.022, 5), w) })
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.add(k.box(0.08, 0.12 - i * 0.022, 0.12, 0), { color: '#c9bda4', grain: 0.5 }, { x: s * (0.12 + i * 0.075), z: 0.5 })
  for (const x of [-0.45, 0, 0.45]) k.lamp(x, 0.3, 0.32, { power: 0.5, reach: 0.4, color: '#ffb35e' }); for (const x of [-0.62, 0.62]) k.lamp(x, 0.1, 0.78, { power: 1.1, reach: 0.7, color: '#ffc68a' }); k.lamp(0, 0.35, 0.95, { power: 0.8, reach: 0.6, color: '#ffc68a' })
  for (let i = 0; i < 20; i++) bulb(k, -0.76 + i * 0.08, 0.665 - 0.03 * Math.abs(Math.sin(i * 1.57 * 0.5)), 0.42, 0.016, ['#FFD08A', '#FFB24A', '#ff6a4a', '#58d68d'][i % 4], 0.95)
}

export function build(k: Kit) {
  k.in({ ry: Math.PI - (195 * Math.PI) / 180 }, () => {   // here +z looks out over the harbour (south)
    const ridge = (x: number, z: number, at: number, h: number, back: number, front: number, seed: number, pk: P2[]) => {
      const line = at + 0.3 * k.noise(x * 0.7 + seed, 1.7) + 0.12 * k.noise(x * 2.1, seed), crest = Math.pow(pk.reduce((s, [p, q]) => s + Math.pow(q * Math.exp(-(((x - p) / 1.12) ** 2)), 4), 0), 0.25) * (0.97 + 0.1 * k.noise(x * 2.2 + seed, 5.1)) + 0.022 * k.noise(x * 6 + seed, 2)
      const d = z - line, spur = 0.26 * (Math.abs(k.noise(x * 2.9 + seed, 8 + z * 0.35)) * 1.7 - 0.45) + 0.07 * k.noise(x * 7.5 + seed, z * 2), t = d < 0 ? -d / back : Math.max(0, d / front + spur * smooth(0, 0.35, d / front))
      return h * crest * Math.pow(Math.max(0, 1 - t), 1.12) * (1 - 0.05 * smooth(0.12, 0, t))
    }
    const coast = (x: number) => 1.72 + 0.16 * Math.sin(x * 1.5 + 0.7) + 0.06 * Math.sin(x * 5)
    const height = (x: number, z: number) => {
      const a = ridge(x, z, -1.85, 4.1, 1.95, 2.55, 3.3, [[0.25, 1], [-1.3, 0.8], [1.75, 0.84], [2.9, 0.62], [-2.7, 0.6]])
      const b = ridge(x, z, -0.85, 2.15, 1.7, 1.75, 11.2, [[-1.75, 0.95], [-0.5, 0.62], [1.0, 0.8], [2.45, 0.92], [-3.0, 0.7]])
      const c = ridge(x, z, 0.05, 1.05, 1.1, 1.05, 21.7, [[-2.45, 0.95], [-1.0, 0.7], [0.4, 0.5], [1.75, 0.9], [3.0, 0.8]])
      const land = smooth(0.1, -0.1, z - coast(x)); return lerp(-0.14, Math.max(a, b, c) + 0.09, land * smooth(4.45, 4.1, Math.hypot(x, z)))
    }
    k.island({ rings: 36, height, grain: 0.75, moss: 0.35, color: (x, z, y) => {
      const n = 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4), low = mix('#3d7038', '#5f8f42', n), mid = mix('#2b6350', '#3a7a5c', n), top = mix('#33658c', '#4f86ad', n)
      return y < 0.12 && z > 0.8 ? mix('#5f6a48', '#75694f', n) : mix(mix(low, mid, smooth(0.6, 1.5, y)), top, smooth(1.35, 3.0, y + 0.3 * n))
    } })
    k.water(k.sea(4.4, 0.045, 40), { color: '#0d4a62', foam: 0.08 })
    const shore = (o: number, j: number): P2[] => Array.from({ length: 30 }, (_, i) => { const x = -3.75 + i * 0.26; return [x, coast(x) + o + j * k.rnd(-1, 1)] as P2 }); surf(k, shore(-0.06, 0), shore(0.09, 0.03), 0.06, 0.7, false)

    // foothill villages and the city by the water
    const homes: P2[] = [], clear = (x: number, z: number) => Math.abs(x - 0.35) > 1.0 || z < 0.55
    for (let i = 0; i < 900; i++) {
      const x = k.rnd(-3.5, 3.5), z = k.rnd(-0.4, 1.6), y = onGround(height, x, z); if (coast(x) - z < 0.16 || y > 1.15 || Math.hypot(x, z) > 3.95 || !clear(x, z) || k.noise(x * 2 + 3, z * 2) < -0.2 || k.rnd() > 1.25 - y * 0.85 || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.15)) continue
      if (y < 0.4 || k.rnd() < 0.55) { homes.push([x, z]); const tall = y < 0.2 && k.rnd() < 0.22, h = tall ? k.rnd(0.28, 0.55) : k.rnd(0.07, 0.12); block(k, x, z, y - (y > 0.2 ? 0.04 : 0), k.rnd(0.09, 0.15), h, { rows: Math.max(1, Math.round(h / 0.08)), wall: k.pick(['#d8c9a8', '#7fb0a8', '#d98a5f', '#e0b85e', '#c96f6a', '#9fb6c4']), roof: tall ? undefined : k.pick(['#8d4a38', '#56707a', '#9c5a3c']), ry: k.rnd(-0.35, 0.35) }); if (homes.length % 3 === 0 && k.lamps.length < 62) k.lamp(x, y + 0.15, z + 0.14, { power: 0.48, reach: 0.46, color: '#FFAA45' }) }
    }
    k.in({ x: 0.35, y: 0.08, z: 0.78, ry: 0.04 }, () => greatHouse(k))
    // Christmas Eve street market on the shore road: awnings and coloured bulbs
    for (let i = 0; i < 8; i++) { const x = -0.62 + i * 0.29, z = coast(x) - 0.17; k.in({ x, z, y: 0.08, ry: k.rnd(-0.12, 0.12) }, () => { k.add(k.box(0.2, 0.08, 0.1, 0), { color: '#8a5f3c', grain: 0.6 }); for (const s of [-1, 1]) k.add(rod([s * 0.1, 0, 0.05], [s * 0.1, 0.2, 0.05], 0.007, 3), '#5a4636'); k.add(k.hull([[-0.13, 0.19, 0.1], [0.13, 0.19, 0.1], [-0.13, 0.26, -0.07], [0.13, 0.26, -0.07], [-0.13, 0.25, -0.07], [0.13, 0.25, -0.07]]), { color: k.pick(['#c94f3a', '#e0a83e', '#2f8a6a', '#3f7fa8']), grain: 0.2 }); for (let q = 0; q < 3; q++) bulb(k, -0.07 + q * 0.07, 0.095, 0.02, 0.026, k.pick(['#ff9a3c', '#ffd23f', '#e8563a']), 0.35, 'none'); bulb(k, 0, 0.18, 0.05, 0.022, '#FFD08A', 1, 'flicker'); if (i % 2 === 0) k.lamp(0.1, 0.16, 0.14, { power: 0.75, reach: 0.55, color: '#ffae4e' }) }) }
    for (let i = 0; i < 3; i++) { const a = -0.8 + i * 0.86; for (const x of [a, ...(i === 2 ? [a + 0.86] : [])]) k.add(rod([x, 0.06, coast(x) - 0.05], [x, 0.47, coast(x) - 0.05], 0.01, 4), '#4a3c30'); for (let q = 0; q <= 9; q++) { const t = q / 9, x = a + t * 0.86; bulb(k, x, 0.46 - 0.36 * t * (1 - t), lerp(coast(a), coast(a + 0.86), t) - 0.05, 0.02, ['#ffd23f', '#ff5a4a', '#58d68d', '#ffb24a', '#5ab8ff'][q % 5], 0.95) } }

    // harbour: a wooden pier, fishing canoes, a lit ferry; the long sand spit with its white lighthouse
    k.add(k.box(0.16, 0.03, 0.85, 0), { color: '#7a5a3e', grain: 0.8 }, { x: -1.35, y: 0.13, z: 2.0 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add(rod([-1.35 + s * 0.07, 0, 1.75 + i * 0.22], [-1.35 + s * 0.07, 0.15, 1.75 + i * 0.22], 0.012, 4), '#4d3a2a'); for (const z of [1.8, 2.38]) { bulb(k, -1.29, 0.36, z, 0.026, '#FFC070', 1, 'flicker'); k.add(rod([-1.29, 0.14, z], [-1.29, 0.35, z], 0.008, 3), '#3a2e24'); k.lamp(-1.29, 0.36, z, { power: 0.6, reach: 0.55 }) }
    for (const [x, z, a, c] of [[-0.75, 2.35, 0.5, '#c94f3a'], [-1.75, 2.45, -0.4, '#2f8a9a'], [2.0, 2.2, 1.2, '#e0a83e']] as [number, number, number, string][]) k.in({ x, z, y: 0.03, ry: a }, () => { k.add(soft(k.hull([[-0.05, 0, -0.14], [0.05, 0, -0.14], [-0.075, 0.07, -0.17], [0.075, 0.07, -0.17], [-0.05, 0, 0.12], [0.05, 0, 0.12], [-0.07, 0.07, 0.14], [0.07, 0.07, 0.14], [0, 0.1, 0.28], [0, 0.03, 0.2]])), { color: c, grain: 0.4 }); bulb(k, 0, 0.15, -0.08, 0.028, '#FFB24A', 1, 'flicker'); k.lamp(0, 0.2, -0.05, { power: 0.45, reach: 0.5 }) })
    k.in({ x: 0.75, z: 2.45, y: 0.03, ry: 1.25, s: 1.05 }, () => { k.add(k.hull([[-0.12, 0, -0.34], [0.12, 0, -0.34], [-0.14, 0.12, -0.36], [0.14, 0.12, -0.36], [-0.12, 0, 0.26], [0.12, 0, 0.26], [-0.14, 0.12, 0.28], [0.14, 0.12, 0.28], [0, 0.15, 0.5], [0, 0.02, 0.4]]), { color: '#2f6f86', grain: 0.3 }); k.add(k.box(0.22, 0.13, 0.46, 0), '#dcd8c8', { y: 0.12, z: -0.06 }); k.add(k.box(0.25, 0.02, 0.5, 0), '#c94f3a', { y: 0.25, z: -0.06 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) win(k, s * 0.11, 0.155, -0.22 + i * 0.11, 0.06, 0.06, { ry: (s * Math.PI) / 2, point: -1, emit: 0.55 }); k.lamp(0, 0.35, 0.45, { power: 0.9, reach: 1.2 }) })
    const spit = (t: number): P2 => { const a = lerp(-0.95, 0.72, t); return [Math.sin(a) * 3.55, Math.cos(a) * 3.35 + 0.12] }
    { const l: P3[][] = []; for (let i = 0; i <= 22; i++) { const [x, z] = spit(i / 22), w = 0.14 + 0.05 * Math.sin(i * 1.3), e = Math.sin((i / 22) * Math.PI) ** 0.4 * w, q = Math.hypot(x, z), nx = x / q, nz = z / q; l.push([[x - nx * e, 0.03, z - nz * e], [x - nx * e * 0.4, 0.085, z - nz * e * 0.4], [x + nx * e * 0.4, 0.085, z + nz * e * 0.4], [x + nx * e, 0.03, z + nz * e]]) }
      for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) { const a = l[i][j], b = l[i][j + 1], c = l[i + 1][j + 1], d = l[i + 1][j]; k.add(k.soup([a, b, c, a, c, d]), { color: j === 1 ? '#7d8a50' : '#b8a273', grain: 0.6, vary: 0.02 }) } }
    const [lx, lz] = spit(0.16); k.in({ x: lx, z: lz, y: 0.07 }, () => { k.add(k.lathe([[0.11, 0], [0.085, 0.45], [0.07, 0.72]], 10), '#dcd8c8'); for (const y of [0.18, 0.46]) k.add(band(0.103 - y * 0.05, 0.108 - y * 0.05, 0.1, 10), { color: '#b8402f' }, { y }); k.add(band(0.1, 0.09, 0.03, 10), '#3a4248', { y: 0.72 }); k.add(k.cyl(0.05, 0.05, 0.09, 8, true), { color: '#FFE3B0', emit: 1, anim: 'beacon' }, { y: 0.75 }); k.add(k.cone(0.075, 0.08, 8), { color: '#b8402f' }, { y: 0.84 }); k.lamp(0.1, 0.1, 0.32, { power: 0.7, reach: 0.5 }); k.lamp(0, 0.8, 0.2, { power: 0.6, reach: 0.8, color: '#ffe0a8' }) })
    for (const t of [0.28, 0.36, 0.5, 0.62, 0.74, 0.86]) { const [x, z] = spit(t + k.rnd(-0.02, 0.02)); palm(k, x, z, 0.07, k.rnd(0.34, 0.44)) }
    k.foliage(46, () => { const [x, z] = spit(k.rnd(0.05, 0.95)); return [x + k.rnd(-0.06, 0.06), z, 0.07, k.rnd(0.09, 0.16)] }, { kinds: ['bush', 'tuft', 'bush'], leaf: ['#3f7d42', '#5c8a3f', '#2f6438'] })

    // warm floods at the foot of the hills: the crests keep their blue
    for (const [x, z, p] of [[-2.3, 0.95, 1.2], [-1.15, 0.75, 1.1], [0.35, 0.25, 1.0], [1.65, 0.85, 1.2], [2.7, 0.8, 1.0], [-1.6, -0.35, 0.9], [1.1, -0.45, 0.9], [-0.2, -0.75, 0.9]]) k.lamp(x, height(x, z) + 0.4, z, { power: p, reach: 0.95, color: '#ffb765' })

    // coffee slopes, cloud forest, gardens
    const grow = (x: number, z: number, lo: number, hi: number, s: number, thin: number): [number, number, number, number] | null => { const y = onGround(height, x, z); return y < lo || y > hi || Math.hypot(x, z) > 4.1 || !clear(x, z) || k.noise(x * 2.2 + 8, z * 2.2) < thin || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.1) ? null : [x, z, y - 0.025, s] }
    k.foliage(150, () => grow(k.rnd(-3.6, 3.6), k.rnd(-0.6, 1.4), 0.12, 0.75, k.rnd(0.13, 0.24), -0.1), { kinds: ['tree', 'bush', 'bush', 'fern'], leaf: ['#2f6b38', '#437f3f', '#2a6250', '#64903f'] })
    k.foliage(560, () => { const p = grow(k.rnd(-3.6, 3.6), k.rnd(-2.0, 0.9), 0.6, 2.1, k.rnd(0.12, 0.24), 0.02); return p && [p[0], p[1], p[2] - 0.045, p[3]] }, { kinds: ['bush'], leaf: ['#2f6b38', '#437f3f', '#2a6250', '#64903f'] })
    k.foliage(150, () => { const p = grow(k.rnd(-2.5, 2.5), k.rnd(-2.0, -0.6), 1.9, 2.9, k.rnd(0.09, 0.15), 0.08); return p && [p[0], p[1], p[2] - 0.035, p[3]] }, { kinds: ['bush'], leaf: ['#2f6a6a', '#3a7a78', '#2a5f70'] })
    blooms(k, 50, () => { const a = k.rnd(-0.75, 1.45), z = k.rnd(0.45, 1.45); return Math.abs(a - 0.35) < 0.8 && z > 0.45 && z < 1.3 ? null : [a, z, 0.07, k.rnd(0.13, 0.2)] }, ['#e0483e', '#e8568f', '#f0c03e'], ['#2f6b38', '#437f3f'])
    blooms(k, 26, () => grow(k.rnd(-3.2, 3.2), k.rnd(0.2, 1.5), 0.05, 0.6, k.rnd(0.13, 0.2), -0.1), ['#e0483e', '#e8568f', '#f0c03e'])
    for (const [x, z, s] of [[-0.72, 1.1, 0.62], [1.42, 1.12, 0.62], [-0.62, 0.62, 0.7], [1.36, 0.6, 0.72], [-2.1, 1.5, 0.46], [2.45, 1.4, 0.48], [-1.05, 1.52, 0.44], [2.05, 1.55, 0.42]]) palm(k, x, z, onGround(height, x, z) - 0.02, s, { h: k.rnd(1.5, 1.9) })
    leafy(k, -0.35, 0.42, 0.1, 0.52, { leaf: ['#2f6b38', '#437f3f'], flat: 0.8 }); leafy(k, 1.05, 0.4, 0.1, 0.5, { leaf: ['#2f6b38', '#437f3f'], flat: 0.8 })
    for (let i = 0; i < 16; i++) { const x = k.pick([-2.9, -2.2, 1.95, 2.75, -1.6, 3.1]) + k.rnd(-0.2, 0.2); boulder(k, x, 0.05, coast(x) + 0.02, k.rnd(0.06, 0.13), '#7a705c', 0.4) }

    // blue mist lying in the valleys between the ridges
    for (let i = 0; i < 15; i++) k.mist(k.rnd(-2.7, 2.7), k.rnd(1.05, 1.5), k.rnd(-0.75, -0.35), k.rnd(0.5, 0.85), 0.19, '#8fbce0'); for (let i = 0; i < 9; i++) k.mist(k.rnd(-2.5, 2.7), k.rnd(2.2, 2.9), k.rnd(-1.2, -0.9), k.rnd(0.5, 0.8), 0.2, '#a5cbe8')
    rim(k, 24, 0.2)
  })
}
