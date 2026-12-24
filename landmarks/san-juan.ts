import { type Kit, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, block, blooms, boulder, bulb, bulbGeo, loft, onGround, palm, pane, rim, rod, soft, surf, win } from './london.ts'

// Castillo San Felipe del Morro on its headland at the harbour mouth, stepped down towards the Atlantic in the north-west.
export const meta = { viewFrom: 302, height: 3.9, radius: 4.5 }
export const bakeOptions = { fine: 0.4, coarse: 1.6 }
const WALL = { color: '#b58f5c', grain: 0.95, moss: 0.3 }, DECK = { color: '#a88b60', grain: 0.7, moss: 0.25 }, TRIM = { color: '#cbab78', grain: 0.6, moss: 0.1 }

/** Move an outline outwards by d. */
const grow = (p: P2[], d: number): P2[] => p.map((q, i) => {
  const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], n = (u: P2, v: P2): P2 => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l] }
  const m = n(a, q), o = n(q, b), s = 1 + m[0] * o[0] + m[1] * o[1]; return [q[0] + ((m[0] + o[0]) / s) * d, q[1] + ((m[1] + o[1]) / s) * d]
})

/** One terrace: battered walls, a round moulding, a parapet with gun openings. Outline runs left to right as seen from the sea. */
function terrace(k: Kit, outline: P2[], y0: number, y1: number, batter: number, skip: number[] = []) {
  const n = outline.length, low = grow(outline, batter), mid = grow(outline, 0.035)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = low[i], b = low[j], c = outline[j], d = outline[i], L = Math.hypot(c[0] - d[0], c[1] - d[1])
    k.add(k.soup([[a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [a[0], y0, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]]), { ...WALL, vary: 0.04 })
    k.add(rod([mid[i][0], y1 - 0.02, mid[i][1]], [mid[j][0], y1 - 0.02, mid[j][1]], 0.034, 5), TRIM)
    if (skip.includes(i)) continue
    const m = Math.max(1, Math.round(L / 0.36)), ang = Math.atan2(-(c[1] - d[1]), c[0] - d[0])
    for (let q = 0; q < m; q++) { const t = (q + 0.5) / m, w = (L / m) * 0.7; k.add(k.box(w, 0.15 + k.rnd(0.012), 0.11, 0), TRIM, { x: lerp(d[0], c[0], t), z: lerp(d[1], c[1], t), y: y1 - 0.01, ry: ang }) }
    k.add(k.box(L, 0.06, 0.1, 0), WALL, { x: (c[0] + d[0]) / 2, z: (c[1] + d[1]) / 2, y: y1 - 0.01, ry: ang })
  }
  const l: P3[] = [], cx = outline.reduce((s, p) => s + p[0], 0) / n, cz = outline.reduce((s, p) => s + p[1], 0) / n
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; l.push([cx, y1, cz], [outline[i][0], y1, outline[i][1]], [outline[j][0], y1, outline[j][1]]) }
  k.add(k.soup(l), DECK)
}

/** Garita: the round, domed sentry box that hangs on the corner of a bastion. s = 1 is about 1 unit tall. */
function garita(k: Kit, x: number, y: number, z: number, s: number, out = 0, light = 1) {
  k.in({ x, y, z, s, ry: out }, () => {
    const st = { color: '#c79f66', grain: 0.7, moss: 0.2 }, tr = { color: '#dcbd88', grain: 0.4 }
    k.add(k.lathe([[0.0, -0.5], [0.05, -0.46], [0.09, -0.34], [0.17, -0.2], [0.25, -0.08], [0.27, 0]], 12), st)
    k.add(band(0.31, 0.29, 0.06, 12), tr); k.add(k.cyl(0.245, 0.255, 0.5, 12, true), st, { y: 0.05 }); k.add(band(0.32, 0.28, 0.07, 12), tr, { y: 0.53 }); k.add(band(0.29, 0.31, 0.05, 12), tr, { y: 0.6 })
    k.add(soft(k.dome(0.265, 1.02, 12)), st, { y: 0.64 }); k.add(band(0.05, 0.07, 0.05, 8), tr, { y: 0.9 }); k.add(soft(k.sphere(0.055, 8, 6)), tr, { y: 0.94 })
    for (const a of [-1.3, -0.45, 0.45, 1.3]) k.in({ ry: a }, () => { k.add(pane(k, 0.115, 0.31, 0), tr, { y: 0.14, z: 0.252 }); k.add(pane(k, 0.058, 0.25, 0), { color: '#FFB24A', emit: 0.42, anim: 'flicker' }, { y: 0.17, z: 0.26 }) })
    if (light) { k.lamp(-0.3, -0.05, 0.42, { power: 0.6 * light, reach: 0.6, color: '#FFAA45' }) }
  })
}

export function build(k: Kit) {
  k.in({ ry: Math.PI - (318 * Math.PI) / 180 }, () => {   // here +z looks out to sea (north-west), the town lies behind
    const T1: P2[] = [[-2.0, -0.7], [-1.85, 0.35], [-1.05, 1.2], [0.1, 2.05], [1.2, 1.3], [2.0, 0.4], [2.1, -0.7]]
    const T2: P2[] = [[-1.72, -1.0], [-1.55, -0.15], [-0.8, 0.45], [0.2, 0.95], [1.1, 0.5], [1.72, -0.1], [1.8, -1.0]]
    const T3: P2[] = [[-1.95, -2.0], [-1.9, -1.15], [-1.15, -0.62], [-0.85, -0.85], [0.85, -0.85], [1.15, -0.62], [1.95, -1.15], [2.0, -2.0]]
    const cape = (x: number, z: number) => { const a = Math.atan2(x - 0.05, z + 0.9); return lerp(3.55, 2.85, Math.min(1, Math.abs(a) / 1.5)) + 0.14 * Math.sin(a * 9) + 0.1 * Math.sin(a * 17 + 1) + (Math.abs(a) > 1.35 ? (Math.abs(a) - 1.35) * 1.75 : 0) }
    const height = (x: number, z: number) => {
      const r = Math.hypot(x - 0.05, z + 0.9), d = cape(x, z) - r, wob = k.fbm(x * 2.2 + 3, z * 2.2, 3)
      const back = smooth(-0.7, -2.1, z), crag = 0.34 * smooth(0, 0.35, d) * (1 + 0.7 * wob) + 0.3 * smooth(0.4, 1.1, d)
      return lerp(-0.14, Math.max(crag, (1.0 + 0.3 * smooth(-2.2, -3.6, z)) * back * smooth(0.05, 0.75, d) + 0.04 * wob), smooth(-0.02, 0.12, d))
    }
    k.island({ rings: 29, height, grain: 0.9, moss: 0.55, color: (x, z, y, steep) => { const lawn = mix('#3f7038', '#5c8a40', 0.5 + 0.5 * k.noise(x * 2, z * 2)); return y < 0.06 ? '#6a6250' : mix(lawn, mix('#6a5f50', '#94836a', 0.5 + 0.5 * k.noise(x * 5, z * 5)), Math.max(smooth(0.7, 1.4, steep), smooth(-0.5, 0.1, z) * 0.7)) } })
    k.water(k.sea(4.4, 0.045, 40), { color: '#0d4a60', foam: 0.16 })
    // surf on the rocks
    const shore = (o: number, j: number): P2[] => Array.from({ length: 46 }, (_, i) => { const a = -2.0 + (i / 45) * 4.0, x = Math.sin(a), z = Math.cos(a), r = cape(0.05 + x, z - 0.9) + o + j * k.rnd(-1, 1); return [0.05 + x * r, z * r - 0.9] as P2 }).filter(p => Math.hypot(...p) < 4.25)
    { const a = shore(-0.08, 0), b = shore(0.2, 0.09), n = Math.min(a.length, b.length); surf(k, a.slice(0, n), b.slice(0, n), 0.066, 0.95, false) }
    for (let i = 0; i < 46; i++) { const a = -1.7 + (i / 45) * 3.4 + k.rnd(-0.04, 0.04), r = cape(0.05 + Math.sin(a), Math.cos(a) - 0.9) + k.rnd(-0.22, 0.12); boulder(k, 0.05 + Math.sin(a) * r, k.rnd(0.02, 0.12), Math.cos(a) * r - 0.9, k.rnd(0.08, 0.24), k.pick(['#6f6250', '#85745c', '#5b5348'])) }

    terrace(k, T1, 0.15, 1.08, 0.16, [6]); terrace(k, T2, 1.0, 1.82, 0.12, [6]); terrace(k, T3, 1.0, 2.52, 0.12)
    // the great garita at the point, smaller ones on the other corners
    garita(k, 0.1, 1.12, 2.06, 0.98, 0.0, 1.5)
    garita(k, -1.88, 1.08, 0.37, 0.72, -0.9); garita(k, 2.04, 1.08, 0.42, 0.72, 0.9); garita(k, 0.2, 1.84, 0.97, 0.56, 0); garita(k, -1.93, 2.54, -1.12, 0.66, -0.7); garita(k, 1.98, 2.54, -1.12, 0.66, 0.7); garita(k, -1.57, 1.84, -0.12, 0.5, -0.8, 0); garita(k, 1.75, 1.84, -0.07, 0.5, 0.8, 0)
    // vaulted gun rooms and doors in the upper walls, lit from inside
    for (let i = 0; i < 5; i++) win(k, -0.6 + i * 0.3, 1.9, -0.755, 0.12, 0.25, { frame: TRIM, emit: 0.26, color: '#FFB24A' })
    const along = (p: P2[], i: number, t: number, y: number, w: number, h: number, inset: number) => { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; win(k, lerp(a[0], b[0], t) + nx * inset, y, lerp(a[1], b[1], t) + nz * inset, w, h, { ry: Math.atan2(nx, nz), frame: TRIM, emit: 0.28, color: '#FFB24A' }) }
    for (const [i, t] of [[1, 0.35], [1, 0.7], [2, 0.3], [2, 0.65], [3, 0.35], [3, 0.7], [4, 0.3], [4, 0.65]]) along(T2, i, t, 1.32, 0.13, 0.2, 0.075)
    // stone ramp from the lower to the middle battery
    k.add(k.hull([[-1.3, 1.08, 0.15], [-1.3, 1.08, -0.05], [-0.55, 1.5, 0.62], [-0.55, 1.08, 0.62], [-0.4, 1.08, 0.72], [-0.62, 1.08, 0.86], [-1.36, 1.08, 0.32]]), DECK)
    // old iron cannon behind the parapets
    for (const [x, z, y, a] of [[-1.35, 0.62, 1.1, -0.75], [-0.55, 1.28, 1.1, -0.65], [0.75, 1.32, 1.1, 0.6], [1.5, 0.66, 1.1, 0.8], [-0.35, 0.5, 1.84, -0.4], [0.72, 0.5, 1.84, 0.5]]) k.in({ x, y, z, ry: a }, () => { k.add(soft(rod([0, 0.1, -0.16], [0, 0.13, 0.2], 0.042, 7, 0.028)), { color: '#343a3e', metal: 0.5, grain: 0.4 }); k.add(k.box(0.09, 0.08, 0.2, 0), { color: '#5a4030', grain: 0.6 }, { z: -0.05 }) })
    // the lighthouse on the top terrace
    k.in({ x: 0.55, y: 2.52, z: -1.4 }, () => {
      const g = { color: '#a9a493', grain: 0.6 }, r = { color: '#8d5a45', grain: 0.5 }
      k.add(k.box(0.86, 0.3, 0.7, 0), { color: '#c9a877', grain: 0.6 }); k.add(k.box(0.92, 0.05, 0.76, 0), TRIM, { y: 0.3 }); for (const x of [-0.26, 0, 0.26]) win(k, x, 0.06, 0.35, 0.1, 0.18, { emit: 0.45 })
      k.add(k.frustum(0.36, 0.36, 0.3, 0.3, 0.78), g, { y: 0.33 }); k.add(k.box(0.4, 0.06, 0.4, 0), r, { y: 1.08 }); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) k.add(k.cone(0.035, 0.1, 4), r, { x, z, y: 1.14 })
      win(k, 0, 0.5, 0.175, 0.09, 0.2, { emit: 0.35 }); win(k, 0, 0.82, 0.163, 0.07, 0.14, { emit: 0.35 })
      k.add(k.cyl(0.09, 0.09, 0.15, 8, true), { color: '#FFE3B0', emit: 0.95, anim: 'beacon' }, { y: 1.13 }); k.add(k.cone(0.13, 0.12, 8), { color: '#3d4a4f', metal: 0.5 }, { y: 1.28 }); k.add(bulbGeo(0.025), { color: '#e0a83e', metal: 0.6 }, { y: 1.42 })
      k.lamp(0, 1.24, 0.3, { power: 0.9, reach: 1.0, color: '#ffdca0' }); k.lamp(-0.1, 0.4, 0.62, { power: 0.75, reach: 0.65, color: '#ffb765' })
    })
    // floodlights: strongest at the foot of the point, fading upwards
    const F = '#ffb765'
    for (const [x, z, y, p] of [[-0.75, 2.05, 0.5, 1.9], [0.95, 2.05, 0.5, 1.9], [-1.9, 1.15, 0.5, 1.5], [2.05, 1.2, 0.5, 1.5], [-2.55, -0.1, 0.55, 1.1], [2.65, -0.1, 0.55, 1.1]]) k.lamp(x, y, z, { power: p, reach: 0.95, color: F })
    for (const [x, z] of [[-0.55, 1.08], [0.85, 1.08], [-1.5, 0.35], [1.68, 0.35]]) k.lamp(x, 1.22, z, { power: 0.95, reach: 0.65, color: F })
    for (const x of [-1.4, 0.0, 1.4]) k.lamp(x, 1.96, x ? -0.5 : -0.42, { power: 0.85, reach: 0.65, color: F }); for (const s of [-1, 1]) k.lamp(s * 2.35, 1.35, -1.7, { power: 0.9, reach: 0.8, color: F })
    // Old San Juan behind the lawn: narrow painted houses
    const paint = ['#4f8fb0', '#d9795f', '#e0b04e', '#7fae7a', '#c96a86', '#d8c9a8', '#5fa39a']
    for (let i = 0; i < 130; i++) { const x = (i % 2 ? 1 : -1) * k.rnd(0.3, 3.3), z = k.rnd(-3.4, -1.75), y = onGround(height, x, z); if (Math.hypot(x, z) > 3.95 || y < 0.72 || (z > -2.35 && Math.abs(x) < 2.35)) continue; const h = k.rnd(0.26, 0.5); block(k, x, z, y, k.rnd(0.17, 0.23), h, { rows: 2, wall: k.pick(paint), ry: k.pick([0, 0, 0.4, -0.4]), roof: k.rnd() < 0.3 ? '#a8563c' : undefined }); if (i % 6 === 0) k.lamp(x, y + 0.3, z + 0.22, { power: 0.5, reach: 0.5, color: '#FFAA45' }) }
    // town wall on both flanks
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -2.15 - i * 0.42, x = s * (3.05 + 0.08 * i); k.add(k.box(0.16, 0.75, 0.46, 0), WALL, { x, y: height(s * 2.8, z) - 0.66, z, rz: s * 0.08 }) }
    garita(k, -3.12, 1.1, -2.05, 0.5, -1.2); garita(k, 3.12, 1.1, -2.05, 0.5, 1.2)
    // lawns, sea grape, palms, bougainvillea on the walls
    for (const [x, z, s] of [[-2.35, -2.35, 0.62], [2.3, -2.4, 0.66], [-1.3, -2.5, 0.7], [1.25, -2.55, 0.62], [-2.5, -0.9, 0.5], [2.55, -0.85, 0.52], [0.1, -2.45, 0.7], [-1.9, -2.9, 0.6], [1.9, -3.0, 0.62], [-0.6, -2.7, 0.6]]) palm(k, x, z, onGround(height, x, z) - 0.02, s, { h: k.rnd(1.6, 2.0) })
    const ok = (x: number, z: number, s: number, thin: number): [number, number, number, number] | null => { const y = onGround(height, x, z); return y < 0.14 || Math.hypot(x, z) > 4.1 || k.noise(x * 2.4 + 2, z * 2.4) < thin || (z > -2.05 && z < 2.3 && Math.abs(x) < 2.2 - Math.max(0, z) * 0.95) ? null : [x, z, y - 0.02, s] }
    k.foliage(390, () => ok(k.rnd(-3.4, 3.4), k.rnd(-3.6, 2.6), k.rnd(0.11, 0.24), -0.18), { kinds: ['bush', 'bush', 'tuft', 'tree', 'bush'], leaf: ['#2f6b38', '#437f3f', '#26573a', '#64903f'] })
    blooms(k, 60, () => ok(k.rnd(-3.2, 3.2), k.rnd(-3.0, 1.4), k.rnd(0.14, 0.24), 0), ['#d84a8e', '#e86f4a', '#e8c04a'], ['#2f6b38', '#437f3f'])
    k.foliage(230, () => { const a = k.rnd(-1.45, 1.45), q = k.rnd(2.45, 2.95), x = 0.05 + Math.sin(a) * q, z = Math.cos(a) * q - 0.9, y = onGround(height, x, z); return y < 0.12 || k.noise(x * 2.1 + 6, z * 2.1) < -0.05 || (z > 0 && Math.abs(x) < 2.1 - z * 0.92) ? null : [x, z, y - 0.02, k.rnd(0.1, 0.2)] }, { kinds: ['bush', 'bush', 'tuft', 'fern'], leaf: ['#2f6b38', '#437f3f', '#26573a', '#64903f'] })
    k.foliage(46, i => { const s = i % 2 ? 1 : -1, t = k.rnd(); const x = s * lerp(1.95, 0.3, t), z = lerp(0.5, 2.12, t); return k.noise(t * 9, s * 5) < 0 ? null : [x, z, 0.2 + k.rnd(0.22), k.rnd(0.12, 0.2)] }, { kinds: ['bush', 'fern', 'tuft'], leaf: ['#3d7a3c', '#64903f', '#2f6b38'] })
    for (let i = 0; i < 9; i++) { const a = -1.5 + (i / 8) * 3; k.mist(0.05 + Math.sin(a) * 3.0, 0.14, Math.cos(a) * 3.0 - 0.9, k.rnd(0.3, 0.5), 0.16, '#c9dcea') }
    rim(k, 24, 0.2)
  })
}
