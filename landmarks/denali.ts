import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Denali, 6,190 m, the highest mountain in North America, seen from the north across a frozen lake as from Wonder Lake.
// Two summits: the South Peak is the higher one, behind; the North Peak stands in front of it above the Wickersham Wall. Mount Foraker is the separate peak on the right (south-west).
export const meta = { viewFrom: 4, height: 4.75, radius: 4.5 }
export const bakeOptions = { fine: 0.4, coarse: 1.6 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** A conifer for 18 points: three open cones with soft normals, paler towards the tips. */
function fir(k: Kit, x: number, z: number, y: number, s: number, leaf: string, tip: string, slim = 1) {
  const p: P3[] = [], n: P3[] = [], c: number[][] = [], a0 = k.rnd(6.283), dark = lin(leaf), pale = lin(tip), lean = k.rnd(-0.05, 0.05)
  for (let t = 0; t < 3; t++) { const r = (0.34 - t * 0.085) * slim * k.rnd(0.85, 1.15), b = 0.08 + t * 0.27, h = 0.46; for (let j = 0; j < 5; j++) { const A = a0 + t + (j / 5) * 6.28319, B = A + 1.25664; p.push([Math.sin(A) * r, b, Math.cos(A) * r], [Math.sin(B) * r, b, Math.cos(B) * r], [lean * (b + h), b + h, 0]); n.push([Math.sin(A) * 0.86, 0.5, Math.cos(A) * 0.86], [Math.sin(B) * 0.86, 0.5, Math.cos(B) * 0.86], [0, 1, 0]); c.push(dark, dark, pale) } }
  const g = k.soup(p), N = g.getAttribute('normal'), K = N.clone(); n.forEach((v, i) => { N.setXYZ(i, ...v); K.setXYZ(i, c[i][0], c[i][1], c[i][2]) }); g.setAttribute('color', K)
  k.add(g, { color: '#ffffff', grain: 0.7, anim: 'sway', vary: 0.18 }, { x, y, z, s })
}
// the ridges, as chains of [x, z, height]
const RIDGES: P3[][] = [
  [[0.35, 0.5, 4.72], [0.12, 0.38, 4.35], [-0.12, 0.1, 4.0], [-0.5, -0.2, 4.28]],                       // South Peak, Denali Pass, North Peak
  [[0.35, 0.5, 4.72], [0.75, 0.42, 4.0], [1.15, 0.2, 3.15], [1.75, -0.15, 2.45], [2.35, -0.55, 1.5], [2.95, -1.1, 0.75]], // Karstens Ridge, east
  [[0.35, 0.5, 4.72], [1.0, 1.2, 3.1], [1.75, 1.9, 1.8], [2.4, 2.6, 0.8]], [[0.35, 0.5, 4.72], [0.3, 1.6, 3.0], [0.1, 2.8, 1.4]],
  [[-0.5, -0.2, 4.28], [-0.95, -0.5, 3.45], [-1.45, -0.85, 2.75], [-2.0, -1.35, 1.7], [-2.5, -1.95, 0.8]],  // Pioneer Ridge, north-west
  [[-0.5, -0.2, 4.28], [-0.42, -0.75, 3.1], [-0.3, -1.3, 1.9], [-0.25, -1.95, 0.75]], [[-0.5, -0.2, 4.28], [0.1, -0.55, 3.25], [0.55, -1.1, 2.0], [0.85, -1.75, 0.85]], // ribs of the Wickersham Wall
  [[-0.12, 0.1, 4.0], [-0.85, 0.45, 3.35], [-1.6, 0.6, 2.35], [-2.2, 0.5, 1.5]],                     // West Buttress
  [[-2.85, 1.55, 2.95], [-3.35, 1.0, 1.5], [-3.55, 0.5, 0.7]], [[-2.85, 1.55, 2.95], [-2.35, 1.1, 1.9], [-2.1, 0.6, 1.3]], [[-2.85, 1.55, 2.95], [-2.2, 2.1, 1.6]], [[-2.85, 1.55, 2.95], [-3.2, 2.2, 1.4]], // Foraker
  [[2.75, 0.75, 2.05], [3.25, 0.2, 1.1], [3.5, -0.3, 0.5]], [[2.75, 0.75, 2.05], [2.3, 0.4, 1.35]], [[2.75, 0.75, 2.05], [2.4, 1.5, 1.2]], [[2.75, 0.75, 2.05], [3.3, 1.4, 1.1]], // the eastern peaks
]
export function build(k: Kit) {
  const LAKE: P3 = [0.15, -3.3, 1]
  const lake = (x: number, z: number) => Math.hypot((x - LAKE[0]) / 1.75, (z - LAKE[1]) / 0.52) + 0.14 * k.noise(x * 1.6, z * 2)
  const height = (x: number, z: number) => {
    const wx = x + 0.16 * k.noise(x * 1.8, z * 1.8 + 4) + 0.06 * k.noise(x * 5, z * 5), wz = z + 0.16 * k.noise(x * 1.8 + 9, z * 1.8) + 0.06 * k.noise(x * 5 + 3, z * 5)
    let m = 0
    for (const c of RIDGES) for (let i = 0; i + 1 < c.length; i++) {
      const a = c[i], b = c[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((wx - a[0]) * u + (wz - a[1]) * v) / (u * u + v * v))), d = Math.hypot(wx - a[0] - u * t, wz - a[1] - v * t), h = lerp(a[2], b[2], t)
      m = Math.max(m, h - (1.15 + 0.32 * h * 0.5) * Math.pow(d, 0.92))
    }
    const gully = (1 - Math.abs(k.noise(x * 3.1 + 5, z * 3.1))) * 0.17 + (1 - Math.abs(k.noise(x * 7.3, z * 7.3 + 2))) * 0.08 - 0.17
    const snowfield = 0.12 + 0.05 * k.noise(x * 1.1, z * 1.1) + 0.2 * smooth(-2.4, -1.4, z)
    const y = Math.max(m + gully * smooth(0.15, 1.1, m), snowfield), edge = smooth(4.4, 3.5, Math.hypot(x, z))
    return lerp(0.03, y, edge) - 0.09 * smooth(1.05, 0.85, lake(x, z))
  }
  k.island({ radius: 4.5, rings: 54, height, grain: 0.5, color: (x, z, y, steep) => {
    const n = k.noise(x * 4.3, z * 4.3), rock = smooth(1.75, 2.75, steep + 0.75 * n + 0.35 * k.noise(x * 9, z * 9)) * smooth(0.45, 1.0, y), ice = smooth(0.1, 0.5, k.noise(x * 1.9 + 7, z * 1.9)) * smooth(2.2, 0.8, y) * smooth(-2.3, -1.4, z)
    return mix(mix('#dbe5ec', '#9fc0d4', ice * 0.7), mix('#4c5361', '#6b6a70', 0.5 + 0.5 * k.noise(x * 6, y * 5)), rock * 0.9)
  } })
  // the lake: dark clear ice with drifts of snow on it
  { const l: P3[] = [], n = 40, P = (i: number, r: number): P3 => { const a = (i / n) * 6.28319; return [LAKE[0] + Math.cos(a) * 1.85 * r, 0.085, LAKE[1] + Math.sin(a) * 0.6 * r] }; for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0.5], [0.5, 1]]) l.push(P(i, a), P(i + 1, b), P(i, b), P(i, a), P(i + 1, a), P(i + 1, b)); k.water(k.soup(l), { color: '#3f7f9e', foam: 0.62 }) }

  // ---- a ranger's log cabin on the shore, with its sled dogs
  k.in({ x: 1.35, y: 0.13, z: -2.72, ry: Math.PI - 0.35, s: 1.25 }, () => {
    for (let r = 0; r < 6; r++) for (const s of [-1, 1]) { k.add(k.bar([-0.3, 0.03 + r * 0.045, s * 0.17], [0.3, 0.03 + r * 0.045, s * 0.17], 0.025, 5), { color: '#7a4e30', grain: 0.6, vary: 0.15 }); k.add(k.bar([s * 0.27, 0.045 + r * 0.045, -0.21], [s * 0.27, 0.045 + r * 0.045, 0.21], 0.025, 5), { color: '#7a4e30', grain: 0.6, vary: 0.15 }) }
    k.add(k.box(0.5, 0.27, 0.31, 0), '#5a3a26'); for (const s of [-1, 1]) k.add(k.extrude([[-0.19, 0.28], [0.19, 0.28], [0, 0.44]], 0.03), '#6b4430', { x: s * 0.27, ry: Math.PI / 2 })
    for (const s of [-1, 1]) k.add(k.hull([[-0.36, 0.265, s * 0.25], [0.36, 0.265, s * 0.25], [-0.36, 0.455, 0], [0.36, 0.455, 0], [-0.36, 0.33, s * 0.26], [0.36, 0.33, s * 0.26], [-0.36, 0.52, 0], [0.36, 0.52, 0]]), { color: '#d9e4ec', grain: 0.3 })
    k.add(k.cyl(0.028, 0.03, 0.2, 7), { color: '#4a4d55', metal: 0.4 }, { x: 0.17, y: 0.42, z: -0.08 }); for (let i = 0; i < 4; i++) k.mist(0.17 + i * 0.05, 0.68 + i * 0.13, -0.08, 0.13 + i * 0.05, 0.2, '#d8c6b4')
    k.window(-0.15, 0.1, 0.196, 0.12, 0.1, { emit: 0.95, color: '#FFC070' }); k.window(0.17, 0.1, 0.196, 0.12, 0.1, { emit: 0.95, color: '#FFC070' }); k.add(k.box(0.1, 0.2, 0.02, 0), '#8a3f34', { x: 0.01, z: 0.19 }); k.window(0.301, 0.1, 0, 0.1, 0.09, { emit: 0.9, ry: Math.PI / 2 }); k.window(-0.301, 0.1, 0, 0.1, 0.09, { emit: 0.9, ry: -Math.PI / 2 })
    k.lamp(0, 0.18, 0.42, { power: 1.5, reach: 0.75 }); k.lamp(0.5, 0.18, 0, { power: 0.8, reach: 0.55 }); k.lamp(-0.5, 0.18, 0, { power: 0.8, reach: 0.55 })
    k.lantern(-0.42, 0.36, { h: 0.24, power: 0.7 })
  })
  // a dog team crossing the ice, as rangers still travel here in winter
  k.in({ x: 0.6, y: 0.088, z: -4.2, ry: 0.12, s: 1.5 }, () => {
    const dog = (x: number, z: number, c: string, r: number) => k.in({ x, z, ry: r, s: 1.15 }, () => { k.add(k.hull([[-0.035, 0.03, -0.014], [-0.035, 0.03, 0.014], [0.035, 0.032, -0.016], [0.035, 0.032, 0.016], [-0.035, 0.06, 0], [0.035, 0.064, 0]]), c); k.add(k.hull([[0.03, 0.055, -0.013], [0.03, 0.055, 0.013], [0.03, 0.088, -0.012], [0.03, 0.088, 0.012], [0.07, 0.06, 0], [0.055, 0.082, 0]]), c); for (const s of [-1, 1]) { k.add(k.cone(0.007, 0.018, 3), c, { x: 0.036, y: 0.084, z: s * 0.009 }); for (const e of [-0.028, 0.028]) k.add(k.box(0.009, 0.035, 0.009, 0), c, { x: e, z: s * 0.011 }) } k.add(k.bar([-0.034, 0.055, 0], [-0.06, 0.082, 0], 0.007, 4), '#cfd6da') })
    for (let i = 0; i < 6; i++) dog(-0.5 - Math.floor(i / 2) * 0.15, 0.5 + (i % 2) * 0.09, k.pick(['#5c6470', '#8d939a', '#4b4038', '#a58a6c']), Math.PI + k.rnd(-0.12, 0.12))
    k.add(k.bar([-0.2, 0.03, 0.545], [-0.86, 0.045, 0.545], 0.004, 3), '#9c4a3c'); k.add(k.box(0.24, 0.02, 0.085, 0), '#8a5a36', { x: -0.16, y: 0.035, z: 0.545 }); for (const s of [-1, 1]) k.add(k.tube([[0.02, 0.006, 0.545 + s * 0.045], [-0.25, 0.006, 0.545 + s * 0.045], [-0.33, 0.05, 0.545 + s * 0.045]], 0.007, 4), '#6b4430'); k.add(k.bar([-0.02, 0.03, 0.5], [0.03, 0.16, 0.5], 0.006, 4), '#6b4430'); k.add(k.bar([-0.02, 0.03, 0.59], [0.03, 0.16, 0.59], 0.006, 4), '#6b4430'); k.add(k.bar([0.03, 0.16, 0.5], [0.03, 0.16, 0.59], 0.006, 4), '#6b4430'); k.add(k.box(0.15, 0.05, 0.07, 0.006), '#3f6680', { x: -0.16, y: 0.055, z: 0.545 })
    k.figure(0.045, 0.545, { ry: -Math.PI / 2, coat: '#3a6f8c', legs: '#2c3440', hat: '#8a6a4a', arms: 'forward', s: 1.15 })
    k.add(k.box(0.03, 0.036, 0.03, 0), { color: '#FFC070', emit: 1, anim: 'flicker' }, { x: -0.3, y: 0.06, z: 0.545 }); k.lamp(-0.36, 0.13, 0.62, { power: 0.8, reach: 0.5 })
  })
  for (const [x, z] of [[-1.35, -2.72], [-0.35, -2.68], [0.55, -2.66], [-2.0, -3.15]] as P2[]) k.lantern(x, z, { y: height(x, z) - 0.02, h: 0.17, power: 0.75 })

  // ---- spruce, thin and snow-laden as they are this far north, in clumps along the shore and up the lower valleys; dwarf willow by the ice
  let made = 0
  for (let i = 0; i < 2600 && made < 230; i++) {
    const x = k.rnd(-3.9, 3.9), z = k.rnd(-4.0, -0.6), y = height(x, z), r = Math.hypot(x, z)
    if (r > 4.15 || y > 0.72 || lake(x, z) < 1.12 || (Math.abs(x - 1.2) < 0.75 && z < -2.45 && z > -3.6) || k.noise(x * 1.5 + 2, z * 1.5) < -0.02 + (z < -3 ? 0.1 : 0)) continue
    made++; fir(k, x, z, y - 0.03, k.rnd(0.26, 0.58) * (z < -3.3 ? 0.7 : 1), k.pick(['#24483b', '#2d5644', '#1f4035']), k.pick(['#c4d5df', '#8fb0b4', '#d3e0e7']), 0.72)
  }
  k.foliage(60, () => { const a = k.rnd(6.283), x = LAKE[0] + Math.cos(a) * k.rnd(1.95, 2.3), z = LAKE[1] + Math.sin(a) * k.rnd(0.62, 0.8); return Math.hypot(x, z) > 4.1 || (Math.abs(x - 1.2) < 0.7 && z > LAKE[1]) ? null : [x, z, height(x, z) - 0.01, k.rnd(0.09, 0.17)] }, { kinds: ['tuft', 'bush'], leaf: ['#7a5a44', '#8d6a4a', '#5c5648'] })
  for (let i = 0; i < 12; i++) { const a = k.rnd(-1.2, 1.2), r = k.rnd(2.3, 3.0), x = Math.sin(a) * r, z = -Math.cos(a) * r; k.add(k.rock(k.rnd(0.1, 0.22)), { color: '#8b98a6', grain: 0.7 }, { x, y: height(x, z) - 0.04, z }) }

  // ---- a low warm wash at the mountain's foot, and green light from the sky on the upper snow
  for (const [x, z] of [[-1.5, -2.05], [0.15, -2.3], [1.75, -1.85], [-2.9, -1.2], [2.9, -1.4]] as P2[]) k.lamp(x, height(x, z) + 0.3, z, { color: '#ffb765', power: 0.62, reach: 1.15 })
  k.lamp(-2.4, 4.6, -0.6, { color: '#58f0a6', power: 0.55, reach: 1.7 }); k.lamp(1.9, 4.4, -0.7, { color: '#58f0a6', power: 0.4, reach: 1.6 })
  for (let i = 0; i < 20; i++) { const t = i / 19, x = lerp(3.4, -3.6, t), y = 3.9 + 0.75 * Math.sin(t * 5 + 0.6) + 0.5 * t; k.mist(x, y, 2.0 + 0.6 * Math.sin(t * 7), k.rnd(0.8, 1.45), 0.14 + 0.08 * Math.sin(t * 11), k.pick(['#4dffa0', '#5fffb4', '#46f0b8'])) }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 11; i++) { const x = k.rnd(-2.8, 2.8); k.mist(x, k.rnd(0.5, 0.95), k.rnd(-2.2, -1.4), k.rnd(0.45, 0.85), 0.15) }
}
