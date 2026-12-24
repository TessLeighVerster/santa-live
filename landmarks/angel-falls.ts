import { type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, facing, grid, palmy, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Angel Falls (Kerepakupai Meru): 979 m, the highest of all, leaping from a slot just under the rim of the table mountain Auyan-tepui.
// Seen from the lookout across the Churun river, to the north-east.
export const meta = { viewFrom: 48, height: 5.9, radius: 4.5 }
export const bakeOptions = { fine: 0.26, coarse: 1.3 }

const TOP = 5.35, FOOT = 1.55, FX = 0.12 // rim, top of the forest slope, where the water falls

export function build(k: Kit) {
  k.in({ ry: facing(meta.viewFrom) }, () => scene(k)) // +z towards the viewer
  rim(k, 22)
}

function scene(k: Kit) {
  // outline of the table: a rounded block with an alcove in front where the water has eaten back
  const plan = (a: number): [number, number] => {
    const c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(s) / 3.0, 3.2) + Math.pow(Math.abs(c) / 1.85, 3.2), -1 / 3.2), x = s * q, z = -1.25 + c * q
    return [x, c > 0 ? z + 0.24 * k.noise(x * 1.5 + 3, 9) - 0.95 * Math.exp(-(((x - FX) / 0.85) ** 2)) + 0.22 * Math.exp(-(((x - 1.75) / 0.5) ** 2)) + 0.12 * Math.exp(-(((x + 1.6) / 0.6) ** 2)) : z]
  }
  const warp = (u: number) => { const t = u * 2 - 1; return Math.PI * (0.62 * t + 0.38 * t * t * t) } // more points on the front
  const crown = (a: number) => { const [x, z] = plan(a), b = k.noise(x * 2.6 + 7, z * 2.6), c = k.noise(x * 7, z * 7 + 3); const far = smooth(1.35, 2.7, Math.abs(x - 0.15)); return TOP + 0.13 * Math.round(b * 3) + 0.045 * c - far * (0.25 + 0.3 * (x < 0 ? 1.5 : 0.8)) - 0.16 * smooth(0.1, 0.35, k.noise(x * 1.1 + 2, 6)) - 0.3 * Math.exp(-(((x - FX) / 0.16) ** 2)) * (z > -1 ? 1 : 0) }
  const wall = (a: number, v: number): P3 => {
    const [x, z] = plan(a), y = lerp(FOOT - 0.3, crown(a), v), s = x * 1.0 + (Math.abs(x) > 2.6 ? z * 1.3 : 0)
    const pillar = 0.13 * k.noise(s * 2.6, 1.5, v * 0.7) + 0.12 * Math.abs(k.noise(s * 6.5, 4, v * 0.9)) - 0.12 * Math.pow(1 - Math.abs(k.noise(s * 4.2, 11, v * 0.4)), 8) + 0.035 * k.noise(s * 17, v * 9)
    const ledge = 0.1 * (1 - smooth(0.3, 0.33, v + 0.05 * k.noise(s, 3))) + 0.08 * (1 - smooth(0.66, 0.69, v + 0.05 * k.noise(s, 8))) + 0.05 * (1 - smooth(0.88, 0.9, v)), m = 1 + (pillar + ledge) / Math.hypot(x, z + 1.25) * 1.1
    return [x * m, y, -1.25 + (z + 1.25) * m]
  }
  k.add(grid(140, 15, (u, v) => wall(warp(u), v), { col: ([x, y, z], u, v) => {
    const q = y * 4.2 + 0.5 * k.noise(x * 1.2, z * 1.2), band = 0.5 + 0.5 * k.noise(Math.floor(q) * 7.7 + 0.5, 0.5), base = mix(mix('#94705c', '#c9a784', band), '#84706a', 0.7 * smooth(0.82, 0.98, q - Math.floor(q)) + 0.35 * smooth(0, 0.5, k.noise(x * 2, y * 0.8, z * 2)))
    const stain = smooth(0.12, 0.45, k.noise(x * 6.5, y * 0.55, z * 6.5)) * 0.6 + 0.55 * Math.exp(-(((x - FX) / 0.3) ** 2)) * (z > -1 ? 1 : 0), leafs = smooth(0.4, 0.62, k.noise(x * 4, y * 5, z * 4) + (Math.abs(v - 0.32) < 0.03 || Math.abs(v - 0.68) < 0.03 ? 0.42 : -0.1) + smooth(0.14, 0, v) * 0.6)
    return mix(mix(base, '#43363a', Math.min(1, stain)), '#3f6b35', leafs)
  } }), { color: '#ffffff', grain: 0.9, moss: 0.12, vary: 0 })
  // the flat top: bare stone, bogs and low scrub
  k.add(grid(70, 4, (u, v) => { const a = warp(u), [x, , z] = wall(a, 1), t = 1 - v; return [x * t, lerp(TOP - 0.02 + 0.14 * k.noise(x * t * 2.3, z * t * 2.3), crown(a), smooth(0.7, 1, t)), -1.25 + (z + 1.25) * t] }, { col: ([x, , z]) => mix(mix('#3f6a3c', '#6d7f4a', 0.5 + 0.5 * k.noise(x * 3, z * 3)), '#8a7b70', smooth(0, 0.4, k.noise(x * 2.4, z * 2.4, 4))) }), { color: '#ffffff', grain: 0.9, moss: 0.4, vary: 0 })
  // forest slope under the wall
  const slopeY = (t: number) => FOOT * Math.pow(1 - t, 1.35), gully = (x: number) => Math.exp(-(((x - FX) / 0.22) ** 2))
  const slope = (a: number, t: number): P3 => { const [x, z] = plan(a), l = Math.hypot(x, z + 1.25), R = Math.min(1.75, 4.15 - Math.hypot(x, z) * 0.75), r = l - 0.12 + t * R * (1 + 0.2 * k.noise(a * 3, 5)), X = (x / l) * r, Z = -1.25 + ((z + 1.25) / l) * r; return [X, (slopeY(t) * (1 + 0.14 * k.noise(X * 1.7, Z * 1.7)) + 0.07 - 0.16 * gully(X) * (Z > 0 ? 1 : 0) * smooth(0, 0.3, t) * (1 - t)) * smooth(4.5, 3.7, Math.hypot(X, Z)), Z] }
  k.add(grid(72, 7, (u, t) => slope(warp(u), t), { flip: true, col: ([x, y, z]) => mix('#234e2d', '#437438', 0.5 + 0.5 * k.noise(x * 2.6, z * 2.6, y)) }), { color: '#ffffff', grain: 1, moss: 0.6, vary: 0 })
  // the river comes down from the foot of the fall, bends and leaves in front
  const river = (z: number) => FX + 0.55 * Math.sin((z - 1.1) * 1.15) * smooth(1.0, 2.0, z), half = (z: number) => lerp(0.1, 0.42, smooth(1.2, 3.4, z))
  k.island({ rings: 21, height: (x, z) => 0.1 + 0.07 * k.fbm(x * 1.5, z * 1.5, 3) - 0.16 * (z > 0.8 ? smooth(half(z) + 0.18, half(z) - 0.05, Math.abs(x - river(z))) : 0), grain: 0.95, moss: 0.6, color: (x, z) => { const d = z > 0.8 ? Math.abs(x - river(z)) - half(z) : 9; return d < 0.02 ? '#4a4032' : d < 0.2 ? '#8a7a58' : mix('#27532f', '#447239', 0.5 + 0.5 * k.noise(x * 2.8, z * 2.8)) } })

  // ---------- the fall
  const back = (y: number) => { const [x, z] = plan(0.04), v = (y - FOOT + 0.3) / (TOP - 0.3 - FOOT + 0.3); return [x, wall(0.04, Math.max(0, Math.min(1, v)))[2], z] }
  const zTop = back(TOP - 0.35)[1], zFoot = back(FOOT)[1]
  const fall = (dx: number, w0: number, w1: number, y0: number, y1: number, nv: number, out: number, c: string) => k.water(grid(4, nv, (u, v) => {
    const y = lerp(y0, y1, v), w = lerp(w0, w1, Math.pow(v, 0.8)) * (1 + 0.12 * k.noise(v * 9, dx * 20)); return [FX + dx + 0.05 * k.noise(v * 2.2, 3 + dx) * v + (u - 0.5) * w, y, lerp(zTop, Math.max(zTop, zFoot), v) + 0.1 + out * Math.sqrt(v) + 0.07 * (1 - (2 * u - 1) ** 2)]
  }, { flip: true, uv: (u, v) => [u * 0.16 + dx, v * (y0 - y1) * 0.75] }), { color: c, foam: 1, fall: 1 })
  fall(0, 0.17, 0.46, TOP - 0.28, FOOT - 0.3, 18, 0.2, '#eaf6fb'); fall(0.2, 0.055, 0.16, TOP - 0.42, FOOT + 0.05, 14, 0.13, '#d2e8f0')
  // the second leap and the rapids through the forest
  const pour: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = slope(0.045, t * 0.98); pour.push([FX + 0.03 * Math.sin(i * 1.3), p[1] + 0.1 - 0.05 * t, p[2] + 0.02 + 0.08 * (1 - t)]) }
  k.water(grid(3, 12, (u, v) => { const p = pour[Math.round(v * 12)]; return [p[0] + (u - 0.5) * lerp(0.3, 0.24, v), p[1] + 0.035 * Math.sin(v * 38), p[2]] }, { flip: true, uv: (u, v) => [u * 0.2 + 0.4, v * 1.5] }), { color: '#d2e8f0', foam: 1, fall: 1 })
  const zr = pour[12][2] - 0.1
  k.water(grid(5, 22, (u, v) => { const z = lerp(zr, 4.32, v), h = half(z) * lerp(1.2, 1, smooth(0, 0.3, v)); return [river(z) + (u - 0.5) * 2 * h, lerp(0.13, 0.075, smooth(0, 0.4, v)) - 0.14 * smooth(3.7, 4.35, z), z] }, { flip: true }), { color: '#3a2d1e', foam: 0.38 })

  // ---------- jungle
  const leaf = ['#2a5f35', '#357040', '#437a3a', '#1f4a36', '#5d8a42', '#2f5a2c'], bush = (x: number, y: number, z: number, r: number) => k.add(blob(k, r, 0, k.rnd(0.75, 1.05), 0.55), { color: k.pick(leaf), grain: 1, vary: 0.22, moss: 0.3, anim: 'sway' }, { x, y: y + r * 0.4, z, ry: k.rnd(6.28), sx: k.rnd(0.85, 1.3) })
  const wet = (x: number, z: number, w: number) => z > 0.8 && Math.abs(x - river(z)) < half(z) + w
  for (let i = 0; i < 60; i++) { const a = warp(k.rnd()), t = 0.2 + 0.75 * Math.sqrt(k.rnd()), p = slope(a, t); if (Math.hypot(p[0], p[2]) > 4 || Math.abs(p[0] - FX) < 0.28 && p[2] > 0 || k.noise(p[0] * 1.6 + 4, p[2] * 1.6) < -0.1) continue; bush(p[0], p[1] - 0.03, p[2], lerp(0.09, 0.17, t) * k.rnd(0.8, 1.2)) }
  const jungle = ['#2a5f35', '#357040', '#4a8040', '#1f4a36', '#5d8a42', '#2f5a2c', '#6f9a48']
  k.foliage(400, (i) => { const a = warp(k.rnd(0.14, 0.86)), t = i % 4 === 0 ? k.rnd(0.02, 0.12) : Math.pow(k.rnd(), 0.7) * 0.97, p = slope(a, t); return Math.hypot(p[0], p[2]) > 4.05 || Math.abs(p[0] - FX) < 0.2 && p[2] > 0 || p[2] < -2.6 || k.noise(p[0] * 2 + 9, p[2] * 2) < -0.3 ? null : [p[0], p[2], p[1] - 0.03, lerp(0.16, 0.3, t) * k.rnd(0.75, 1.2)] }, { kinds: ['bush', 'tree', 'bush', 'fern'], leaf: jungle })
  for (let i = 0; i < 24; i++) { const a = warp(k.rnd()), t = k.rnd(0.86, 0.99), p = wall(a, 1); bush(p[0] * t, crown(a) - 0.03, -1.25 + (p[2] + 1.25) * t, k.rnd(0.05, 0.1)) }
  const camp = (x: number, z: number) => Math.hypot(x + 1.05, z - 3.05) < 0.78
  k.foliage(270, () => { const x = k.rnd(-3.9, 3.9), z = k.rnd(1, 3.95), low = z > 2.9 && Math.abs(x) < 1.9; return Math.hypot(x, z) > 4 || wet(x, z, 0.12) || camp(x, z) || k.noise(x * 1.7, z * 1.7 + 5) < -0.34 ? null : [x, z, 0.08, k.rnd(0.14, 0.28) * (low ? 0.7 : 1.15)] }, { kinds: ['bush', 'tree', 'bush', 'fern', 'fern'], leaf: jungle })
  k.foliage(90, () => { const z = k.rnd(1.5, 3.9), x = river(z) + k.pick([-1, 1]) * (half(z) + k.rnd(0.06, 0.24)); return Math.hypot(x, z) > 4 || camp(x, z) ? null : [x, z, 0.07, k.rnd(0.1, 0.2)] }, { kinds: ['fern', 'tuft', 'fern', 'flower'], leaf: jungle, blossom: ['#e8603e', '#e8b04a', '#d8468a'] })
  for (let i = 0, n = 0; i < 200 && n < 13; i++) { const x = k.rnd(-3.6, 3.6), z = k.rnd(1.7, 3.75); if (Math.hypot(x, z) > 3.8 || Math.abs(x - river(z)) < half(z) + 0.14 || camp(x, z)) continue; n++; palmy(k, x, z, k.rnd(0.3, 0.5), 0.1, { n: 7 }) }
  for (let i = 0; i < 16; i++) { const z = k.rnd(1.3, 3.8), s = k.pick([-1, 1]); k.add(blob(k, k.rnd(0.05, 0.12), 0, 0.7, 0.5), { color: k.pick(['#7a5f50', '#8d7060', '#5b4a42']), grain: 1, moss: 0.3 }, { x: river(z) + s * half(z) * k.rnd(0.6, 1.1), y: 0.09, z }) }

  // the river camp: round thatched shelters, a fire and two dugout canoes
  for (const [x, z, r] of [[-1.28, 2.85, 0.24], [-0.78, 2.72, 0.18]]) {
    for (let i = 0; i < 7; i++) { const a = i * 0.898; k.add(beam(k, [x + Math.sin(a) * r * 0.86, 0.05, z + Math.cos(a) * r * 0.86], [x + Math.sin(a) * r * 0.86, 0.3, z + Math.cos(a) * r * 0.86], 0.02), { color: '#6b4f38', grain: 0.6 }) }
    k.add(k.cone(r * 1.25, r * 1.35, 11), { color: '#a08250', grain: 0.95 }, { x, y: 0.26, z }); k.add(spark(0.03), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x, y: 0.22, z }); k.lamp(x, 0.2, z + 0.02, { power: 1.1, reach: 0.55, color: '#ffa848' })
  }
  k.in({ x: -0.92, y: 0.1, z: 3.22 }, () => { for (let i = 0; i < 4; i++) k.add(beam(k, [Math.sin(i * 1.6) * 0.08, 0.01, Math.cos(i * 1.6) * 0.08], [0, 0.07, 0], 0.022), { color: '#4a3528', grain: 0.8 }); for (let i = 0; i < 3; i++) k.add(k.cone(0.03 - i * 0.006, 0.11 + i * 0.03, 5), { color: ['#ff7a2a', '#ffa83c', '#ffd98a'][i], emit: 0.95, anim: 'flicker' }, { x: (i - 1) * 0.018, y: 0.03, z: 0.01 * i }); k.lamp(0, 0.16, 0, { power: 1.6, reach: 0.7, color: '#ff9a3c' }) })
  for (let i = 0; i < 4; i++) { const a = 2.4 + i * 1.0; k.figure(-0.92 + Math.sin(a) * 0.2, 3.22 + Math.cos(a) * 0.2, { y: 0.1, ry: a + Math.PI, s: 0.95 }) }
  for (const [z, c, a] of [[3.05, '#7a4a30', 0.5], [3.35, '#2f6690', 0.25]] as [number, string, number][]) k.in({ x: river(z) - half(z) - 0.02, y: 0.075, z, ry: a }, () => { k.add(k.hull([[0, 0, 0.3], [0, 0, -0.28], [0.045, 0, 0.12], [-0.045, 0, 0.12], [0.045, 0, -0.14], [-0.045, 0, -0.14], [0, 0.075, 0.36], [0, 0.065, -0.33], [0.075, 0.05, 0.12], [-0.075, 0.05, 0.12], [0.075, 0.05, -0.14], [-0.075, 0.05, -0.14]]), { color: c, grain: 0.6 }) })

  // light: low against the wall, strongest behind the falling water; the rim stays in moonlight
  for (const s of [-1, 1]) k.lamp(FX + s * 0.55, FOOT + 0.3, zFoot + 0.55, { power: 1.25, reach: 0.95, color: '#ffb765' })
  for (const [y, c] of [[1.9, '#a08a60'], [3.1, '#7c8a90'], [4.3, '#6a86a0']] as [number, string][]) k.lamp(FX, y, zTop + 0.9, { power: 1.9, reach: 1, color: c }) // dim ones: the strongest four also tint the water
  for (const [a, p] of [[-1.0, 1.25], [-0.6, 1.05], [0.62, 1.25], [1.02, 1.0], [1.6, 0.8], [-1.6, 0.8], [2.5, 0.8], [-2.5, 0.8]]) { const q = slope(a, 0.22), l = Math.hypot(q[0], q[2] + 1.25); k.lamp(q[0] + (q[0] / l) * 0.2, q[1] + 0.35, q[2] + ((q[2] + 1.25) / l) * 0.2, { power: p, reach: 1.05, color: '#ffb765' }) }

  for (const [x, z] of [[-2.35, 1.9], [2.2, 2.0], [1.55, 3.0], [-0.35, 2.05]]) k.lamp(x, 0.62, z, { power: 0.9, reach: 0.7, color: '#ffc27a' }) // lamplight caught by the crowns
  for (let i = 0; i < 9; i++) { const q = slope((i / 8 - 0.5) * 2.5, 0.06); k.mist(q[0], q[1] + 0.1, q[2] + 0.12, k.rnd(0.42, 0.62), 0.2, '#b9d2e2') }
  // spray at the foot, and cloud sitting on the table
  for (let i = 0; i < 12; i++) { const t = i / 11; k.mist(FX + k.rnd(-0.3, 0.3), FOOT - 0.15 + t * 1.5, zFoot + 0.5 + k.rnd(-0.1, 0.2), 0.66 - 0.26 * t, 0.42 - 0.24 * t, '#d6e8f0') }
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; k.mist(s * k.rnd(0.9, 2.9), TOP + k.rnd(-0.1, 0.28), k.rnd(-2.2, 0.1), k.rnd(0.45, 0.8), 0.22, '#c4d8e8') }
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-3, 3), FOOT * k.rnd(0.5, 1.1), k.rnd(0.9, 1.7), k.rnd(0.45, 0.8), 0.17, '#b9d2e2')
}
