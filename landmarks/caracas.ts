import { type Geo, type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, grid, leafy, palmy, post, rim, sheets, spark, strip } from './eiffel-tower.ts'

// El Avila (Waraira Repano) above Caracas, seen from the south side of the valley. The saddle of the Silla is right of the middle,
// Pico Naiguata further east, the round tower of the Hotel Humboldt on the lower ridge to the west with its cable car.
// Every December a cross of lights, the Cruz del Avila, shines on the slope over the city.
export const meta = { viewFrom: 180, height: 3.5, radius: 4.5 }
export const bakeOptions = { fine: 0.27, coarse: 1.2 }

const WIN = ['#FFB24A', '#FFD08A', '#FFE3B8', '#ff9a4a', '#ffc46a']

export function build(k: Kit) {
  const ease = (x: number, z: number) => smooth(4.45, 3.5, Math.hypot(x, z))
  // ---------- the mountain
  const PEAKS: [number, number][] = [[-4.4, 1.2], [-3.4, 1.75], [-2.6, 2.02], [-1.75, 2.2], [-1.2, 2.12], [-0.6, 2.35], [0.0, 2.75], [0.32, 3.12], [0.62, 2.88], [0.92, 2.9], [1.25, 3.34], [1.7, 2.95], [2.15, 2.8], [2.7, 3.1], [3.2, 2.5], [4.4, 1.3]]
  const crest = (x: number) => { let i = 1; while (i < PEAKS.length - 1 && PEAKS[i][0] < x) i++; const [a, p] = PEAKS[i - 1], [b, q] = PEAKS[i]; return lerp(p, q, smooth(0, 1, (x - a) / (b - a)) * 0.6 + 0.4 * (x - a) / (b - a)) + 0.05 * k.noise(x * 4, 2) }
  const zr = (x: number) => -1.45 + 0.16 * Math.sin(x * 1.4 + 1) + 0.12 * k.noise(x * 1.7, 5), foot = (x: number) => 0.42 + 0.22 * k.noise(x * 1.3, 9) + 0.1 * Math.abs(x)
  const mount = (x: number, z: number) => {
    const a = zr(x), t = z > a ? (z - a) / (foot(x) - a) : (a - z) / 2.0; if (t >= 1) return 0.12
    const front = z > a ? 1 : 0.6, wind = x + 0.32 * k.noise(x * 0.9, z * 1.4, 3) * t, spur = 1 - Math.abs(k.noise(wind * 1.55 + 4, 0.5)) * 2.1, fine = 1 - Math.abs(k.noise(wind * 4.2, 7.5 + t)) * 2.2
    const body = crest(x) * Math.pow(1 - t, 1.12), swell = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9)
    return Math.max(0.12, body + front * swell * (0.4 * spur + 0.17 * fine - 0.08) + 0.04 * k.noise(x * 7, z * 7))
  }
  k.add(grid(110, 23, (u, v) => { const x = lerp(-4.05, 4.05, u), a = zr(x), z = v < 0.3 ? lerp(-Math.min(3.9, Math.sqrt(19.6 - x * x)), a, v / 0.3) : lerp(a, foot(x) + 0.05, Math.pow((v - 0.3) / 0.7, 0.92)); return [x, mount(x, z) * ease(x, z) - 0.12 * smooth(3.7, 4.4, Math.hypot(x, z)), z] }, { flip: true, col: ([x, y, z]) => {
    const n = 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4), m = smooth(-0.1, 0.4, k.noise(x * 5, z * 5, 3)); return mix(mix(mix('#3c5e3c', '#74804a', n), '#2a4a3a', m * 0.7), y > 2.2 ? '#99917a' : '#8a7454', smooth(0.05, 0.5, k.noise(x * 3.6, y * 3, z * 3)) * 0.7 + smooth(2.1, 3.2, y) * 0.5)
  } }), { color: '#ffffff', grain: 0.95, moss: 0.12, vary: 0 })
  // ---------- the valley, with low hills at both ends and on the near side
  const hillE = (x: number, z: number) => 0.75 * Math.exp(-(((x - 3.0) / 0.75) ** 2) - ((z - 1.35) / 0.75) ** 2) + 0.6 * Math.exp(-(((x + 2.95) / 0.7) ** 2) - ((z - 1.6) / 0.8) ** 2)
  const height = (x: number, z: number) => 0.09 + hillE(x, z) * (1 + 0.2 * k.noise(x * 3, z * 3)) + 0.03 * k.noise(x * 1.5, z * 1.5)
  const roadZ = (x: number) => 2.42 + 0.16 * Math.sin(x * 1.1 + 0.5)
  k.island({ rings: 27, height, grain: 0.7, moss: 0.25, color: (x, z) => { const n = 0.5 + 0.5 * k.noise(x * 3, z * 3); return hillE(x, z) > 0.14 ? mix('#5d6a40', '#8a6a4a', n) : z > 0.5 && z < 3.4 ? mix('#4a4c50', '#5a5850', n) : mix('#33603a', '#4f7a40', n) } })
  // ---------- buildings: five faces each, windows as panes or bands of light
  const shell = (w: number, h: number, d: number): Geo => { const x = w / 2, z = d / 2, f = (a: P3, b: P3): [P3, P3, P3, P3] => [a, b, [b[0], h, b[2]], [a[0], h, a[2]]]; return sheets(k, [f([-x, 0, z], [x, 0, z]), f([x, 0, z], [x, 0, -z]), f([x, 0, -z], [-x, 0, -z]), f([-x, 0, -z], [-x, 0, z]), [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]]]) }
  const panes = (w: number, h: number, d: number, side: number, gap: number, y0: number, band: boolean, lit: number) => {
    const L = side % 2 ? d : w, D = (side % 2 ? w : d) / 2 + 0.004, q: [P3, P3, P3, P3][] = [], c = Math.cos(side * Math.PI / 2), s = Math.sin(side * Math.PI / 2), P = (a: number, y: number): P3 => [a * c + D * s, y, -a * s + D * c]
    const n = Math.max(1, Math.round(L / 0.06)); for (let y = y0; y < h - gap * 0.5; y += gap) if (band) { if (k.rnd() < lit) { const a = -L * k.rnd(0.2, 0.44), b = L * k.rnd(0.2, 0.44); q.push([P(a, y), P(b, y), P(b, y + gap * 0.42), P(a, y + gap * 0.42)]) } } else for (let i = 0; i < n; i++) if (k.rnd() < lit * 0.62) { const a = (i - (n - 1) / 2) * (L / n); q.push([P(a - 0.011, y), P(a + 0.011, y), P(a + 0.011, y + gap * 0.5), P(a - 0.011, y + gap * 0.5)]) }
    for (const part of [0, 1]) { const l = q.filter((_, i) => i % 2 === part); if (l.length) k.add(sheets(k, l), { color: k.pick(WIN), emit: k.rnd(0.32, 0.65), anim: 'window' }) }
  }
  const block = (x: number, z: number, w: number, h: number, d: number, ry: number, o: { wall?: string; band?: boolean; sides?: number[] } = {}) => k.in({ x, y: height(x, z) - 0.02, z, ry }, () => {
    k.add(shell(w, h, d), { color: o.wall ?? k.pick(['#b9ad98', '#9aa3ab', '#c4a98a', '#8b8f96', '#a98d74', '#c9bca4']), grain: 0.2, vary: 0.12 }); for (const s of o.sides ?? [0, 1, 3]) panes(w, h, d, s, 0.06, 0.045, o.band ?? k.rnd() < 0.4, 0.75)
  })
  const taken: [number, number, number][] = [[-0.55, 1.42, 0.3], [-0.12, 1.36, 0.3], [0.95, 1.35, 0.2], [0.35, 1.95, 0.24]], free = (x: number, z: number, r: number) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > r + t[2])
  // Parque Central: the twin towers, and beside them the long residential slabs
  for (const x of [-0.55, -0.12]) k.in({ x, y: 0.08, z: 1.4 }, () => {
    k.add(shell(0.24, 1.28, 0.24), { color: '#7e8890', grain: 0.15, metal: 0.25 }); k.add(k.box(0.2, 0.09, 0.2, 0), { color: '#5f6870', grain: 0.2 }, { y: 1.28 }); for (const s of [-1, 1]) for (const q of [-1, 1]) k.add(beam(k, [s * 0.12, 0, q * 0.12], [s * 0.12, 1.32, q * 0.12], 0.028), { color: '#a59c8c', grain: 0.2 })
    for (const s of [0, 1, 3]) panes(0.22, 1.24, 0.24, s, 0.058, 0.05, false, 1); k.add(spark(0.022), { color: '#ff4a3a', emit: 1, anim: 'beacon' }, { y: 1.42 }); k.lamp(0, 0.16, 0.3, { power: 1.2, reach: 0.5 })
  })
  // a slender office tower with a slanted lit crown
  k.in({ x: 0.95, y: 0.08, z: 1.35 }, () => { k.add(k.hull([[-0.12, 0, 0.1], [0.12, 0, 0.1], [0, 0, -0.12], [-0.12, 0.86, 0.1], [0.12, 0.86, 0.1], [0, 1.08, -0.12]]), { color: '#8a9098', metal: 0.3, grain: 0.15 }); panes(0.22, 0.84, 0.2, 0, 0.055, 0.04, true, 0.9); k.add(sheets(k, [strip([-0.12, 0.87, 0.104], [0.12, 0.87, 0.104], 0.03, [0, 0, 1])]), { color: '#ffd98a', emit: 0.9 }); k.lamp(0, 0.14, 0.26, { power: 0.9, reach: 0.45 }) })
  let made = 0
  for (let i = 0; i < 1500 && made < 98; i++) {
    const x = k.rnd(-2.75, 2.75), z = k.rnd(0.62, 3.6), c = Math.exp(-((x / 1.7) ** 2)), r = k.rnd(0.09, 0.13)
    if (Math.abs(z - roadZ(x)) < 0.27 || hillE(x, z) > 0.22 || !free(x, z, r * 0.95) || Math.hypot(x, z) > 3.8) continue
    taken.push([x, z, r]); made++; const h = z > 2.55 ? k.rnd(0.1, 0.24) : k.rnd() < 0.55 * c ? k.rnd(0.4, 0.85) : k.rnd(0.14, 0.36); block(x, z, r * k.rnd(1.3, 1.65), h, r * k.rnd(1.2, 1.6), k.rnd(-0.12, 0.12))
    if (made % 3 === 0) k.lamp(x + r, 0.16, z + r * 1.4, { power: 0.75, reach: 0.4, color: k.pick(['#FFAA45', '#ffb860']) })
  }
  // the barrios: small bright houses climbing the hills at both ends of the valley
  for (let i = 0, n = 0; i < 1400 && n < 80; i++) {
    const s = k.rnd() < 0.55 ? 1 : -1, x = s > 0 ? k.rnd(2.1, 3.85) : k.rnd(-3.75, -2.1), z = k.rnd(0.5, 2.7), q = hillE(x, z); if (q < 0.16 || Math.hypot(x, z) > 3.85 || !free(x, z, 0.055)) continue
    taken.push([x, z, 0.05]); n++; const w = k.rnd(0.11, 0.15), h = k.rnd(0.09, 0.17); k.in({ x, y: height(x, z) * ease(x, z) - 0.03, z, ry: k.rnd(-0.3, 0.3) }, () => { k.add(shell(w, h, w), { color: k.pick(['#c46a48', '#d99a4a', '#6f9a9a', '#b8574a', '#c9b08a', '#7f8fb0', '#b0704e']), grain: 0.4, vary: 0.14 }); k.add(sheets(k, [[[-w * 0.24, 0.05, w / 2 + 0.004], [w * 0.2, 0.05, w / 2 + 0.004], [w * 0.2, 0.05 + h * 0.36, w / 2 + 0.004], [-w * 0.24, 0.05 + h * 0.36, w / 2 + 0.004]]]), { color: k.pick(WIN), emit: k.rnd(0.35, 0.7), anim: 'window' }) })
    if (n % 5 === 0) k.lamp(x, height(x, z) + 0.13, z + 0.13, { power: 0.7, reach: 0.38, color: '#ffa648' })
  }
  // the motorway along the valley with its two streams of light
  k.add(grid(40, 1, (u, v) => { const x = lerp(-3.55, 3.55, u); return [x, height(x, roadZ(x)) * ease(x, 2.4) + 0.035, roadZ(x) + (0.5 - v) * -0.34] }, { flip: true }), { color: '#3a3c42', grain: 0.4 })
  for (let i = 0; i < 74; i++) { const x = lerp(-3.4, 3.4, (i + k.rnd(0.8)) / 74), s = i % 2 ? 1 : -1; k.add(spark(0.019), { color: s > 0 ? '#ff4430' : '#fff0cc', emit: 1 }, { x, y: height(x, roadZ(x)) * ease(x, 2.4) + 0.06, z: roadZ(x) + s * 0.08 + k.rnd(-0.02, 0.02), sx: 1.5 }) }
  for (let i = 0; i < 9; i++) { const x = -2.6 + i * 0.65; post(k, x, roadZ(x) + 0.2, 0.1, 0.17, 0.7, '#ffb45a') }
  // ---------- on the mountain: the hotel, the cable car, the cross of lights
  const hx = -1.72, hz = zr(hx) + 0.05, hy = mount(hx, hz) - 0.03
  k.in({ x: hx, y: hy, z: hz, s: 1.25 }, () => { k.add(k.cyl(0.1, 0.12, 0.05, 12), { color: '#a59a88', grain: 0.4 }); k.add(k.cyl(0.066, 0.066, 0.42, 12), { color: '#9fb0ba', metal: 0.25, grain: 0.1 }, { y: 0.05 }); for (let i = 0; i < 6; i++) k.add(k.cyl(0.0685, 0.0685, 0.022, 12, true), { color: '#ffd592', emit: k.rnd(0.35, 0.6), anim: 'window' }, { y: 0.085 + i * 0.06 }); k.add(k.cyl(0.05, 0.05, 0.04, 10), { color: '#7f8a92', grain: 0.2 }, { y: 0.47 }); k.add(spark(0.022), { color: '#ff4a3a', emit: 1, anim: 'beacon' }, { y: 0.54 }); k.lamp(0.02, 0.14, 0.22, { power: 1.2, reach: 0.5, color: '#ffc27a' }) })
  const A: P3 = [-1.05, 0.34, 0.6], B: P3 = [hx + 0.1, hy + 0.12, hz + 0.08], line = (t: number): P3 => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) + 0.62 * Math.sin(Math.PI * t) * 0.75, lerp(A[2], B[2], t)]
  k.add(sheets(k, Array.from({ length: 10 }, (_, i) => strip(line(i / 10), line((i + 1) / 10), 0.009, [0, 0, 1]))), { color: '#6b7078', grain: 0 }); block(-1.05, 0.64, 0.2, 0.22, 0.14, 0, { band: true, sides: [0] })
  for (let i = 0; i < 6; i++) { const p = line((i + 0.6) / 6.4); k.add(k.box(0.05, 0.045, 0.035, 0), { color: '#ffcf86', emit: 0.55 }, { x: p[0], y: p[1] - 0.065, z: p[2] }) }
  const cx = 0.02, cz = -0.42, cy = mount(cx, cz) + 0.42
  k.in({ x: cx, y: cy, z: cz }, () => { k.add(beam(k, [0, -0.45, 0], [0, 0.34, 0], 0.03), { color: '#4b4f56', metal: 0.4 }); k.add(beam(k, [-0.2, 0.12, 0], [0.2, 0.12, 0], 0.03), { color: '#4b4f56', metal: 0.4 }); for (let i = 0; i < 12; i++) k.add(spark(0.027), { color: '#fff3d2', emit: 1, anim: 'flicker' }, { y: -0.3 + i * 0.058, z: 0.025 }); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) k.add(spark(0.027), { color: '#fff3d2', emit: 1, anim: 'flicker' }, { x: s * i * 0.052, y: 0.12, z: 0.025 }); k.lamp(0, 0, 0.3, { power: 1.3, reach: 0.65, color: '#ffe0a4' }) })
  // ---------- trees: park palms and the dark forest edge at the foot of the slope
  for (let i = 0, n = 0; i < 900 && n < 74; i++) { const x = k.rnd(-3.7, 3.7), z = foot(x) + k.rnd(-0.55, 0.12), y = mount(x, z); if (Math.hypot(x, z) > 3.8 || y > 0.75) continue; n++; k.add(blob(k, k.rnd(0.06, 0.12), 0, 0.85, 0.5), { color: k.pick(['#2c5f38', '#3b7440', '#4c7f3c', '#234e36']), grain: 1, vary: 0.2, anim: 'sway' }, { x, y: Math.max(0.1, y) + 0.03, z, ry: k.rnd(6) }) }
  for (let i = 0, n = 0; i < 600 && n < 24; i++) { const x = k.rnd(-2.9, 2.9), z = k.rnd(0.7, 3.65); if (Math.hypot(x, z) > 3.75 || hillE(x, z) > 0.3 || Math.abs(z - roadZ(x)) < 0.24 || !free(x, z, 0.09)) continue; taken.push([x, z, 0.08]); n++; if (n % 3) leafy(k, x, z, k.rnd(0.2, 0.3), 0.09, { n: 2 }); else palmy(k, x, z, k.rnd(0.2, 0.28), 0.09, { n: 6 }) }
  // cloud forest in the ravines, savanna scrub on the spurs, gardens between the blocks and along the near bank
  const leaf = ['#2f5f3a', '#3f7442', '#55803f', '#28503a'], blossom = ['#d8567a', '#e8b04a', '#b06ac8']
  k.foliage(330, () => { const x = k.rnd(-3.6, 3.6), z = lerp(zr(x) + 0.1, foot(x), k.rnd()), y = mount(x, z); return Math.hypot(x, z) > 3.8 || y < 0.5 || y > 2.5 || k.noise(x * 2.6 + 2, z * 2.2) < 0.05 || (Math.abs(x) < 0.4 && Math.abs(z - cz) < 0.4) ? null : [x, z, y * ease(x, z) - 0.015, k.rnd(0.08, 0.17)] }, { kinds: ['tree', 'bush', 'bush', 'tuft'], leaf })
  k.foliage(420, () => { const x = k.rnd(-3.6, 3.6), z = k.rnd(0.5, 3.95), y = height(x, z) * ease(x, z), r = Math.hypot(x, z); return r > 3.98 || Math.abs(z - roadZ(x)) < 0.21 || !free(x, z, 0.02) || (z < 3 && k.noise(x * 2.4, z * 2.4, 6) < -0.1) || k.noise(x * 1.9, z * 1.9, 2) < -0.35 ? null : [x, z, y - 0.01, k.rnd(0.09, 0.2)] }, { kinds: ['tree', 'bush', 'bush', 'flower', 'tuft'], leaf, blossom })
  k.foliage(90, () => { const a = k.rnd(-0.85, 0.85), q = k.rnd(3.35, 3.95), x = Math.sin(a) * q, z = Math.cos(a) * q; return !free(x, z, 0.02) || k.noise(x * 3, z * 3, 8) < -0.15 ? null : [x, z, height(x, z) * ease(x, z) - 0.01, k.rnd(0.12, 0.24)] }, { kinds: ['tree', 'bush', 'flower', 'fern'], leaf, blossom })
  for (const x of [-1.9, -0.4, 1.2]) k.lamp(x, 0.3, 3.55, { power: 0.9, reach: 0.7, color: '#ffae58' })
  // light on the lower slopes, dark ridges between
  for (const x of [-2.5, -1.5, -0.5, 0.6, 1.5, 2.5]) k.lamp(x, 0.62, foot(x) + 0.32, { power: 1.35, reach: 0.95, color: '#ffb062' })
  // cloud lying on the ridge
  for (let i = 0; i < 15; i++) { const x = k.rnd(-3, 3.1); k.mist(x, crest(x) + k.rnd(-0.18, 0.1), zr(x) - k.rnd(-0.1, 0.5), k.rnd(0.35, 0.7), 0.24, '#c9dcea') }
  for (let i = 0; i < 9; i++) { const x = k.rnd(-2.8, 3); k.mist(x, crest(x) * 0.62, zr(x) + 0.75, k.rnd(0.3, 0.55), 0.15, '#c3d6e6') }
  rim(k, 24)
}
