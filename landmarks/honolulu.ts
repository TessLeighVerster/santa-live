import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, block, blooms, boulder, bulb, leafy, onGround, rim, rod, soft, surf, win } from './london.ts'
import { coconut } from './kiritimati.ts'

// Diamond Head (Le'ahi) seen along Waikiki Beach from the north-west: the high seaward point is on the right, the rim slopes down to the left.
export const meta = { viewFrom: 295, height: 3.4, radius: 4.5 }
export const bakeOptions = { fine: 0.42, coarse: 1.7 }

export function build(k: Kit) {
  k.in({ ry: Math.PI - (296 * Math.PI) / 180 }, () => {   // here +z looks back along the beach, +x is the open sea (south-west)
    const coast = (z: number) => lerp(-1.35, 3.5, Math.pow(smooth(3.6, -2.6, z), 0.85)) + 0.1 * Math.sin(z * 2.6) + 0.05 * Math.sin(z * 6 + 1)
    const C = { x: 0.3, z: -1.45, a: 1.72, b: 1.1 }
    const height = (x: number, z: number) => {
      const dx = (x - C.x) / C.a, dz = (z - C.z) / C.b, r = Math.hypot(dx, dz), t = Math.atan2(dz, dx), wob = k.fbm(x * 1.7 + 4, z * 1.7, 4)
      // rim: 1 at the seaward point (right, a little to the front), long fall to the left
      const d = Math.abs(Math.atan2(Math.sin(t - 0.35), Math.cos(t - 0.35))), top = lerp(2.85, 1.45, Math.pow(smooth(0.1, 2.7, d), 0.8)) * (1 + 0.05 * k.noise(t * 5, 2)) + 0.1 * Math.exp(-(((t - 0.35) / 0.3) ** 2))
      const gully = (0.5 + 0.5 * Math.cos(t * 21 + 2.2 * k.noise(t * 3, r * 1.2))) * 0.24 + 0.12 * Math.abs(k.noise(t * 5.3, 6)), out = Math.max(0, r - 1), inn = Math.max(0, 1 - r)
      const wall = Math.pow(Math.max(0, 1 - out / 0.82 - gully * smooth(0, 0.16, out) * smooth(1.0, 0.45, out)), 1.35)
      const y = r > 1 ? top * wall : lerp(top, 0.7, smooth(0, 0.4, inn))
      const shore = smooth(0.0, 0.34, coast(z) - x) * smooth(4.5, 4.3, Math.hypot(x, z)); return lerp(-0.14, Math.max(0, y) * (1 + 0.08 * wob) + 0.1 + 0.03 * wob, shore)
    }
    k.island({ rings: 33, height, grain: 0.85, moss: 0.4, color: (x, z, y, steep) => {
      const n = 0.5 + 0.5 * k.noise(x * 2.6, z * 2.6), sand = smooth(0.62, 0.42, coast(z) - x) * smooth(-0.9, -0.3, z), green = mix('#3f7440', '#6f8f48', n), tuff = mix('#8f7452', '#b59a70', 0.5 + 0.5 * k.noise(y * 7, Math.atan2(z - C.z, x - C.x) * 3))
      return mix(mix(green, tuff, smooth(0.35, 1.3, y + 0.35 * n) * 0.85 * smooth(0.4, 1.0, steep)), '#dcc794', sand)
    } })
    // sea: turquoise over the reef, dark further out
    const R = 4.42, skin = (x: number, z: number) => 0.055 - 0.115 * smooth(0.84, 1, Math.hypot(x, z) / R), O = [-0.35, -0.05, 0.1, 0.25, 0.42, 0.62, 0.86, 1.15, 1.5, 2.0, 2.7, 3.6, 6], M = 36, Z = (i: number) => R * Math.cos((i / M) * Math.PI)
    const S = (i: number, o: number): P3 => { const z = Z(i), e = Math.sqrt(Math.max(0, R * R - z * z)), x = Math.max(-e, Math.min(e, coast(z) + o)); return [x, skin(x, z), z] }
    for (let i = 0; i < M; i++) for (let j = 0; j < O.length - 1; j++) { const a = S(i, O[j]), b = S(i, O[j + 1]), c = S(i + 1, O[j + 1]), d = S(i + 1, O[j]); if (b[0] - a[0] + (c[0] - d[0]) < 1e-3) continue; k.water(k.soup([a, b, c, a, c, d]), { color: mix('#a6fff0', '#0d4f6c', smooth(-0.1, 2.3, (O[j] + Math.min(4, O[j + 1])) / 2)), foam: 0.05 }) }
    // three long swells rolling in, and the wash on the sand
    const wash = (o: number, j: number): P2[] => Array.from({ length: 34 }, (_, i) => { const z = 3.3 - i * 0.165; return [coast(z) + o + k.rnd(-j, j), z] }); surf(k, wash(-0.1, 0).reverse(), wash(0.08, 0.035).reverse(), 0.064, 0.9, false)
    for (const [o, z0, z1, h] of [[0.42, 3.0, 1.0, 0.05], [0.85, 2.75, 0.1, 0.075], [1.4, 2.3, -0.1, 0.085], [2.0, 1.5, 0.15, 0.07]]) {
      const n = 26, X = (i: number) => { const z = lerp(z0, z1, i / n); return [coast(z) + o + 0.07 * Math.sin(i * 0.55 + o * 5), z] as P2 }, rings: P3[][] = [], lo: P2[] = [], hi: P2[] = []
      for (let i = 0; i <= n; i++) { const [x, z] = X(i), e = Math.pow(Math.sin((Math.PI * (i + 0.15)) / (n + 0.3)), 0.7), q = h * e * k.rnd(0.7, 1.25), w = 0.05 + h * e * 1.3; rings.push([[x - w * 0.5, 0.045, z], [x - w * 0.42, 0.05 + q * 0.75, z], [x - w * 0.1, 0.05 + q, z], [x + w, 0.045, z]]); lo.push([x - w * 0.4, z]); hi.push([x - w * 0.4 - (0.05 + k.rnd(0.12)) * e, z]) }
      const l: P3[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) l.push(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i][j], rings[i + 1][j + 1], rings[i + 1][j]); k.add(soft(k.soup(l)), { color: '#a9d6dc', grain: 0.55, metal: 0.15, vary: 0 }); surf(k, lo, hi, 0.066, 0.95, false)
    }

    // Waikiki: a wall of lit hotels behind the beach, lower towards the crater
    const T: [number, number, number, number][] = [[-2.3, 0.3, 0.42, 1.3], [-1.82, 0.62, 0.38, 1.05], [-2.55, 0.92, 0.42, 1.55], [-1.42, 0.12, 0.36, 0.86], [-2.08, 1.3, 0.38, 1.18], [-1.18, 0.55, 0.34, 0.66], [-2.75, 1.6, 0.4, 1.3], [-0.85, 0.1, 0.3, 0.52], [-2.95, 0.3, 0.4, 1.0], [-3.25, 1.05, 0.4, 1.15], [-2.2, -0.4, 0.34, 0.8], [-2.45, 2.15, 0.36, 0.85]]
    for (const [x, z, w, h] of T) {
      k.in({ x, z, y: 0.1, ry: k.rnd(-0.12, 0.3) }, () => { const n = Math.round(h / 0.1), wall = k.pick(['#d8d2c2', '#c9b99a', '#d9c4a4', '#b9c4c8', '#cfa98a']); k.add(k.box(w, h, w * 0.62, 0), { color: wall, grain: 0.12 }); k.add(k.box(w * 0.4, 0.07, w * 0.3, 0), { color: '#8d8f90' }, { y: h })
        for (let i = 0; i < n; i++) { const y = (i + 0.3) * (h / n); k.add(k.box(w * 1.03, 0.018, 0.05, 0), { color: '#e0dccf', grain: 0.1 }, { y: y - 0.022, z: w * 0.31 }); for (let q = 0; q < 3; q++) if (k.rnd() < 0.72) win(k, ((q + 0.5) / 3 - 0.5) * w * 0.92, y, w * 0.312, w * 0.22, (h / n) * 0.52, { point: -1, emit: k.rnd(0.25, 0.6), color: k.pick(['#FFC070', '#FFB24A', '#FFD08A', '#FFE3B8']) }); if (k.rnd() < 0.6) win(k, w * 0.502, y, 0, w * 0.34, (h / n) * 0.45, { ry: Math.PI / 2, point: -1, emit: k.rnd(0.25, 0.5) }) }
        k.lamp(0, 0.12, w * 0.31 + 0.26, { power: 0.95, reach: 0.6, color: '#ffb35e' }) })
    }
    // the old pink hotel by the sand, with its arches and little bell turret
    k.in({ x: -0.78, y: 0.1, z: 1.42, ry: 0.42 }, () => { const p = { color: '#d98a94', grain: 0.25 }, r = { color: '#a35a4a', grain: 0.5 }
      k.add(k.box(1.0, 0.46, 0.34, 0), p); k.add(k.gable(1.04, 0.1, 0.4), r, { y: 0.46 }); for (const x of [-0.42, 0.42]) { k.add(k.box(0.24, 0.62, 0.44, 0), p, { x }); k.add(k.frustum(0.28, 0.48, 0.1, 0.26, 0.1), r, { x, y: 0.62 }) } k.add(k.box(0.2, 0.78, 0.38, 0), p); k.add(k.cyl(0.08, 0.09, 0.14, 8), p, { y: 0.78 }); k.add(k.dome(0.09, 1.1, 8), r, { y: 0.92 })
      k.add(k.arcade(0.62, 0.2, 0.05, 5, 0.09, 0.16), p, { z: 0.24 }); k.add(k.box(0.64, 0.02, 0.12, 0), r, { y: 0.2, z: 0.22 }); for (let i = 0; i < 5; i++) if (i !== 2) win(k, -0.25 + i * 0.125, 0.28, 0.17, 0.06, 0.11, { emit: 0.5 }); for (const x of [-0.42, 0.42]) for (const y of [0.08, 0.26, 0.44]) for (const q of [-0.05, 0.05]) win(k, x + q, y, 0.22, 0.05, 0.1, { emit: 0.45 }); for (const y of [0.3, 0.52]) win(k, 0, y, 0.19, 0.08, 0.14, { emit: 0.45 })
      for (const x of [-0.42, 0, 0.42]) k.lamp(x, 0.06, 0.48, { power: 0.85, reach: 0.55, color: '#ffc07a' }) })
    // homes and gardens on the lower slope
    const homes: P2[] = []
    for (let i = 0; i < 260; i++) { const x = k.rnd(-3.7, 2.2), z = k.rnd(-1.4, 2.9), y = onGround(height, x, z); if (y < 0.08 || y > 0.42 || coast(z) - x < 1.1 || Math.hypot(x, z) > 3.9 || T.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.36) || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.2) || k.noise(x * 2, z * 2 + 4) < -0.2) continue; homes.push([x, z]); block(k, x, z, y - 0.01, k.rnd(0.1, 0.15), k.rnd(0.07, 0.11), { roof: k.pick(['#5c6f78', '#8a5a44', '#4f6a58']), wall: k.pick(['#d8d2c2', '#c9b99a', '#9fb8b0', '#d9a97a']), ry: k.rnd(-0.5, 0.5) }); if (homes.length % 3 === 0) k.lamp(x, y + 0.14, z + 0.14, { power: 0.45, reach: 0.45, color: '#FFAA45' }) }

    // light on the crater: warm along its foot, the rim stays blue with the moon
    for (const [x, z, p] of [[-1.35, -0.15, 1.2], [-0.5, 0.12, 1.4], [0.45, 0.25, 1.6], [1.3, 0.2, 1.9], [2.05, -0.3, 1.8], [2.75, -1.3, 1.0]]) k.lamp(x, Math.max(0.1, height(x, z)) + 0.38, z, { power: p, reach: 1.0, color: '#ffb765' })
    // lighthouse on the seaward foot
    { const x = 2.55, z = -0.85; k.in({ x, z, y: onGround(height, x, z) - 0.03 }, () => { k.add(k.box(0.3, 0.13, 0.2, 0), '#dcd8c8', { x: -0.2 }); k.add(k.gable(0.34, 0.08, 0.25), '#a8402f', { x: -0.2, y: 0.13 }); k.add(k.lathe([[0.075, 0], [0.055, 0.46]], 9), '#dcd8c8'); k.add(band(0.08, 0.07, 0.03, 9), '#a8402f', { y: 0.46 }); k.add(k.cyl(0.042, 0.042, 0.08, 8, true), { color: '#FFE3B0', emit: 1, anim: 'beacon' }, { y: 0.49 }); k.add(k.dome(0.055, 1.1, 8), { color: '#a8402f' }, { y: 0.57 }); k.lamp(0.12, 0.12, 0.26, { power: 0.75, reach: 0.5 }); k.lamp(0, 0.55, 0.18, { power: 0.5, reach: 0.7, color: '#ffe0a8' }) }) }

    // the beach: palms, torches, surfboards in the sand, a canoe
    const palms: [number, number, number, number, boolean][] = [[0.5, 3.05, 2.5, 0.8, true], [0.95, 2.75, 2.2, 0.5, false], [0.42, 2.5, 2.1, 0.7, false], [0.5, 1.95, 2.0, 0.6, true], [0.45, 0.95, 2.2, 0.8, true], [0.72, 0.68, 1.9, 0.5, false], [0.48, 0.3, 2.0, 0.7, false], [2.3, 2.35, 2.2, 0.6, false], [1.75, 2.7, 1.9, 0.5, false], [2.6, 1.75, 2.1, 0.5, false], [0.62, 1.5, 1.7, 0.5, false]]
    for (const [off, z, h, l, li] of palms) { const x = coast(z) - off; k.in({ x, z, y: onGround(height, x, z) - 0.03, s: 0.56 }, () => coconut(k, 0, 0, 0, h, l, k.rnd(-0.5, 0.25), { n: 9, leaflets: 6, lights: li })); k.lamp(x + 0.1, 0.24, z + 0.18, { power: 0.6, reach: 0.6, color: '#ffb765' }) }
    for (let i = 0; i < 9; i++) { const z = 3.0 - i * 0.36, x = coast(z) - 0.34; if (Math.hypot(x, z) > 3.9) continue; const y = onGround(height, x, z); if (y > 0.24) continue; k.add(rod([x, y - 0.02, z], [x, y + 0.27, z], 0.012, 4), '#6a5236'); k.add(soft(k.cone(0.032, 0.1, 5)), { color: '#ff9a35', emit: 0.85, anim: 'flicker' }, { x, y: y + 0.26, z }); if (i % 2 === 0) k.lamp(x, y + 0.34, z + 0.04, { power: 0.6, reach: 0.55, color: '#ffa040' }) }
    const boards = ['#e0a83e', '#c9503a', '#3f9aa8', '#d9d0b8', '#5f9f5a', '#d87a4a']; for (let i = 0; i < 6; i++) { const z = 3.0 - i * 0.12, x = coast(z) - 0.72; k.in({ x, z, y: onGround(height, x, z) - 0.04, ry: 0.6 + k.rnd(-0.12, 0.12), rx: -0.1, rz: k.rnd(-0.1, 0.1), sz: 0.22 }, () => k.add(soft(k.lathe([[0.02, 0], [0.05, 0.08], [0.062, 0.25], [0.048, 0.42], [0, 0.52]], 9)), { color: boards[i], grain: 0.05 })) }
    k.in({ x: coast(1.75) + 0.95, z: 2.3, y: 0.06, ry: 2.5, s: 0.95 }, () => { k.add(soft(k.hull([[0, 0.03, -0.46], [0, 0.15, -0.56], [-0.055, 0.12, -0.15], [0.055, 0.12, -0.15], [-0.04, -0.02, -0.15], [0.04, -0.02, -0.15], [-0.055, 0.12, 0.2], [0.055, 0.12, 0.2], [-0.04, -0.02, 0.2], [0.04, -0.02, 0.2], [0, 0.03, 0.46], [0, 0.16, 0.56]])), { color: '#a8442f', grain: 0.4 }); k.add(soft(rod([0.36, 0.03, -0.26], [0.36, 0.03, 0.26], 0.026, 6)), '#d8b07a'); for (const z of [-0.14, 0.14]) k.add(rod([-0.04, 0.13, z], [0.36, 0.05, z], 0.011), '#d8b07a'); for (const z of [-0.45, 0.45]) { k.add(k.box(0.045, 0.06, 0.045, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { y: 0.15, z }) } k.lamp(0, 0.3, 0.3, { power: 0.75, reach: 0.9, color: '#ffb14e' }) })
    k.in({ x: 1.95, z: 1.5, y: 0.05, ry: 0.5, s: 0.95 }, () => { for (const s of [-0.09, 0.09]) k.add(soft(k.hull([[s, 0, -0.32], [s, 0.08, -0.36], [s - 0.035, 0.07, 0], [s + 0.035, 0.07, 0], [s, -0.02, 0], [s, 0, 0.34], [s, 0.09, 0.42]])), '#d9d5c8'); k.add(k.box(0.2, 0.02, 0.4, 0), '#8a6a48', { y: 0.075 }); k.add(rod([0, 0.08, 0.08], [0, 0.98, 0.08], 0.011), '#c9c4b4'); k.add(k.soup([[0, 0.14, 0.06], [0, 0.95, 0.07], [0.05, 0.16, -0.38]]), { color: '#e58a4a', grain: 0.1, anim: 'cloth' }); k.add(k.soup([[0, 0.12, 0.42], [0, 0.8, 0.09], [0.04, 0.14, 0.1]]), { color: '#e8d9b0', grain: 0.1, anim: 'cloth' }); for (let i = 0; i < 5; i++) bulb(k, 0, lerp(0.98, 0.12, i / 4), lerp(0.08, 0.42, i / 4), 0.02, '#FFD08A'); k.lamp(0.12, 0.3, 0.1, { power: 1.0, reach: 0.9 }) })

    // park trees, naupaka on the shore, dry scrub on the ridge, hibiscus and plumeria
    const grow = (x: number, z: number, lo: number, hi: number, s: number, thin: number): [number, number, number, number] | null => { const y = onGround(height, x, z); return y < lo || y > hi || coast(z) - x < 0.5 || Math.hypot(x, z) > 4.05 || k.noise(x * 2.3 + 8, z * 2.3) < thin || T.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.3) || homes.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.12) || Math.hypot(x + 0.78, z - 1.42) < 0.62 ? null : [x, z, y - 0.02, s] }
    k.foliage(420, () => { const z = k.rnd(-0.7, 3.5), x = coast(z) - k.rnd(0.5, 3.3); return grow(x, z, 0.05, 0.75, k.rnd(0.13, 0.27), -0.28) }, { kinds: ['bush', 'tree', 'bush', 'fern'], leaf: ['#2f7340', '#4a8f48', '#276040', '#6f9a4a'] })
    k.foliage(260, () => grow(k.rnd(-1.7, 2.5), k.rnd(-0.75, 0.25), 0.35, 2.1, k.rnd(0.08, 0.17), -0.15), { kinds: ['bush', 'tuft', 'bush'], leaf: ['#5f7f48', '#7f8f50', '#3f6b42'] })
    k.foliage(110, () => { const x = k.rnd(-3.4, -1.3), z = k.rnd(1.9, 3.4); return coast(z) - x < 0.45 || Math.hypot(x, z) > 4.05 || T.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.3) || k.noise(x * 2.6, z * 2.6) < -0.15 ? null : [x, z, onGround(height, x, z) - 0.02, k.rnd(0.14, 0.27)] }, { kinds: ['bush', 'bush', 'tree', 'fern'], leaf: ['#2f7340', '#4a8f48', '#276040'] })
    blooms(k, 80, () => { const z = k.rnd(-0.4, 3.4), x = coast(z) - k.rnd(0.5, 3.0); return grow(x, z, 0.05, 0.6, k.rnd(0.14, 0.23), -0.2) }, ['#e8468a', '#f0c03e', '#f2e6d0', '#e8603e'], ['#2f7340', '#4a8f48'])
    for (const [x, z, s] of [[-0.3, 0.62, 0.6], [0.15, 0.3, 0.55], [-1.55, 1.75, 0.55]]) leafy(k, x, z, onGround(height, x, z), s, { flat: 0.6, n: 4, leaf: ['#2f7340', '#3c8045'], lights: '#FFD08A' })
    for (let i = 0; i < 18; i++) { const z = k.rnd(-2.2, -0.75), x = coast(z) + k.rnd(-0.12, 0.06); boulder(k, x, 0.05, z, k.rnd(0.06, 0.13), '#6f6250', 0.3) }
    for (let i = 0; i < 9; i++) k.mist(k.rnd(-2.4, 2.4), k.rnd(1.6, 2.4), k.rnd(-3.2, -2.6), k.rnd(0.6, 0.95), 0.16, '#a5cbe8')
    rim(k, 24, 0.18)
  })
}
