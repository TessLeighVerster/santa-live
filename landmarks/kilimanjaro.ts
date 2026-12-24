import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Kilimanjaro from the north, across the Amboseli plain. West is on the right: Kibo with its flat crater rim and ice, the saddle, and jagged Mawenzi on the left (east).
// Small lights climb the eastern flank: summit walks start around midnight.
export const meta = { viewFrom: 2, height: 2.75, radius: 4.5 }
export const bakeOptions = { fine: 0.3, coarse: 1.5 }

/** Smooth grid surface from a function of u and v, both 0 to 1. */
function sheet(nu: number, nv: number, f: (u: number, v: number) => P3, col?: (p: P3, u: number, v: number) => string, uv?: (u: number, v: number, p: P3) => [number, number]) {
  const p: number[] = [], c: number[] = [], t: number[] = [], ix: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = f(u, v); p.push(...q)
    if (col) { const w = new THREE.Color(col(q, u, v)); c.push(w.r, w.g, w.b) }
    t.push(...(uv ? uv(u, v, q) : [u, v]))
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; ix.push(a, b, d + 1, a, d + 1, d) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2))
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.setIndex(ix); g.computeVertexNormals(); return g
}
/** A lumpy round thing with few points: leaf crowns and boulders. */
function lump(k: Kit, r: number, squash = 0.8, rough = 0.28, seg = 8, rows = 5) {
  const o = k.rnd(90)
  return sheet(seg, rows, (u, v) => { const a = (u % 1) * 6.28319, b = v * Math.PI, f = r * (1 + rough * k.noise(Math.sin(b) * Math.cos(a) * 1.7 + o, Math.cos(b) * 1.7, Math.sin(b) * Math.sin(a) * 1.7 + o)); return [Math.sin(b) * Math.cos(a) * f, -Math.cos(b) * f * squash, -Math.sin(b) * Math.sin(a) * f] })
}

const LOW = 0.74 // the real mountain is far wider than it is high
const KX = -0.62, KZ = 0.85, MX = 2.55, MZ = 0.75, TAU = 6.28319
export function build(k: Kit) {
  // ---------- heights
  /** thickness of ice, 0 to 1: a cap round the rim with tongues running down between the ribs */
  const ice = (x: number, z: number, y: number) => { const a = Math.atan2(z - KZ, (x - KX) / 1.15), c = Math.cos(a), n = Math.sin(a); return smooth(2.22, 2.5, y + 0.52 * k.noise(c * 6.5, n * 6.5, 1) + 0.2 * k.noise(c * 15, n * 15, 5) - 0.25 * smooth(-0.2, 0.9, c)) }
  const kibo = (x: number, z: number) => {
    const dx = (x - KX) / 1.15, dz = z - KZ, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), cx = Math.cos(a), cz = Math.sin(a)
    const rib = Math.abs(k.noise(cx * 6, cz * 6, r * 0.6)), fine = Math.abs(k.noise(cx * 14 + 4, cz * 14, r * 1.4)), rim = 0.84 + 0.1 * k.noise(cx * 2.2, cz * 2.2, 3)
    const s = Math.max(0, (r - rim) / 2.4), slope = 3.0 * Math.max(0, 1 - s ** 1.12) ** 1.95
    const top = 3.04 + 0.07 * k.noise(cx * 3, cz * 3, 8) - 0.14 * smooth(0.7, 0.3, r) - 0.1 * smooth(-0.7, 0.9, cx), y = lerp(top, slope - (rib * 0.4 + fine * 0.17) * smooth(0.02, 0.25, s) * smooth(1, 0.5, s), smooth(rim - 0.34, rim + 0.24, r))
    return (y + 0.085 * ice(x, z, y)) * LOW
  }
  const mawenzi = (x: number, z: number) => {
    const dx = x - MX, dz = z - MZ, r = Math.hypot(dx, dz * 0.9), spike = Math.abs(k.noise(dx * 5.2 + 2, dz * 3.1)) * 0.75 + Math.abs(k.noise(dx * 11, dz * 9, 4)) * 0.28
    return LOW * 2.0 * Math.max(0, 1 - r / 1.75) ** 1.45 * (1.12 - 0.62 * spike * smooth(1.0, 0.1, r)) + LOW * 0.42 * smooth(0.3, 0.0, Math.abs(dx + 0.06)) * smooth(0.5, 0, Math.abs(dz)) * (0.65 + 0.7 * k.noise(dx * 9, dz * 5, 2))
  }
  const saddle = (x: number, z: number) => 0.68 * smooth(1.35, 0.2, Math.hypot((x - 1.75) / 1.2, (z - 0.8) / 1.1)) ** 1.4
  const plain = (x: number, z: number) => 0.05 + 0.05 * k.noise(x * 1.1, z * 1.1) + 0.1 * smooth(-2.4, -0.8, z)
  const height = (x: number, z: number) => Math.max(plain(x, z) * smooth(4.4, 3.8, Math.hypot(x, z)) - 0.1 * smooth(3.9, 4.3, Math.hypot(x, z)), kibo(x, z), mawenzi(x, z), saddle(x, z))

  // ---------- colours by height: savannah, cloud forest, heath, alpine desert, ice
  const paint = ([x, y0, z]: P3) => {
    const y = y0 / LOW
    const n = k.noise(x * 3.1, z * 3.1, y * 2), m = k.noise(x * 7, z * 7, y * 5)
    const snow = x < 1.75 ? ice(x, z, y - 0.085 * smooth(2.4, 2.8, y)) : 0.55 * smooth(1.9, 2.2, y + 0.25 * m)
    let c = mix('#8a7a3e', '#33552f', smooth(0.14, 0.4, y + 0.1 * n)); c = mix(c, '#244a2d', smooth(0.45, 0.7, y + 0.12 * m)); c = mix(c, '#6d6a45', smooth(0.95, 1.3, y + 0.2 * n)); c = mix(c, mix('#7b5f4d', '#5d4c46', 0.5 + 0.5 * m), smooth(1.45, 1.95, y + 0.22 * n))
    return mix(c, '#d3e1ec', snow)
  }
  k.island({ rings: 17, height: (x, z) => Math.min(plain(x, z), 0.2) - 0.25 * smooth(-1.4, -0.6, z) * smooth(3.4, 2.6, Math.hypot(x, z)), grain: 0.6, moss: 0, color: (x, z) => mix(mix('#a8843f', '#77703a', 0.5 + 0.6 * k.noise(x * 1.6, z * 1.6)), '#4d5f34', smooth(-1.6, -0.6, z)) })
  // each mountain on its own round grid, finest near the top
  const cone = (cx: number, cz: number, sx: number, R: number, nu: number, nv: number, keep: (x: number, z: number) => number, spread: (v: number) => number) => k.add(sheet(nu, nv, (u, v) => { const a = u * TAU, r = R * Math.max(0.004, spread(v)), x = cx + Math.cos(a) * r * sx, z = cz + Math.sin(a) * r; return [x, Math.max(keep(x, z), -0.12), z] }, p => paint(p)), { color: '#ffffff', grain: 0.9, moss: 0, vary: 0 })
  cone(KX, KZ, 1.15, 3.28, 112, 30, (x, z) => Math.max(kibo(x, z), saddle(x, z) * smooth(0.9, 1.5, x)) - 0.03, v => (v < 0.17 ? (v / 0.17) * 0.27 : v < 0.55 ? lerp(0.27, 0.5, (v - 0.17) / 0.38) : lerp(0.5, 1, ((v - 0.55) / 0.45) ** 1.15)))
  cone(MX, MZ, 1, 1.6, 60, 17, (x, z) => Math.max(mawenzi(x, z), saddle(x, z) - 0.01) - 0.04, v => v ** 1.25)

  // ---------- light: campfires' warmth low on the slopes, a last blush on the ice
  const floor = (x: number, y: number) => { let z = -3.9; while (z < 2 && height(x, z) < y - 0.22) z += 0.04; return z - 0.3 }
  for (const [x, y, p, r] of [[-2.75, 0.5, 1.4, 0.8], [-1.75, 0.5, 1.8, 0.9], [-0.7, 0.52, 1.9, 0.9], [0.4, 0.52, 1.8, 0.9], [1.5, 0.54, 1.5, 0.8], [2.6, 0.56, 1.6, 0.8]] as number[][]) k.lamp(x, y, floor(x, y), { power: p, reach: r, color: '#FF9F50' })
  for (const x of [-1.75, -1.0, -0.2, 0.45]) k.lamp(x, 1.5, floor(x, 1.5) - 0.05, { power: 1.0, reach: 0.65, color: '#FFB07a' })
  k.lamp(2.5, 1.1, floor(2.5, 1.1), { power: 1.0, reach: 0.55, color: '#FFAE78' })
  // headlamps on the way up from the hut on the saddle to the crater rim
  const hut: P3 = [1.62, 0, 0.1]
  k.in({ x: hut[0], z: hut[2], y: height(hut[0], hut[2]) - 0.02, ry: Math.PI }, () => { k.add(k.box(0.2, 0.08, 0.11, 0), '#8a7a62'); k.add(k.gable(0.23, 0.07, 0.15), { color: '#5f7f74', grain: 0.3 }, { y: 0.08 }); k.window(-0.045, 0.02, 0.055, 0.045, 0.04, { emit: 0.9 }); k.window(0.045, 0.02, 0.055, 0.045, 0.04, { emit: 0.9 }); k.lamp(0, 0.08, 0.16, { power: 0.9, reach: 0.4 }) })
  for (let i = 0; i < 17; i++) { const t = i / 16, x = lerp(1.45, 0.5, t) + 0.085 * Math.sin(t * 24), z = lerp(0.0, 0.2, t) - 0.07 * Math.cos(t * 24), y = height(x, z) + 0.035; k.add(new THREE.OctahedronGeometry(0.02), { color: '#FFE2A8', emit: 1, anim: 'twinkle' }, { x, y, z }); if (i % 3 === 0) k.lamp(x, y + 0.05, z - 0.05, { power: 0.5, reach: 0.22, color: '#FFD090' }) }

  // ---------- the cloud forest at the foot of the mountain
  for (let i = 0; i < 520; i++) { const x = k.rnd(-3.7, 3.7), z = k.rnd(-2.3, 1.2), y = height(x, z); if (y < 0.16 || y > 0.72 + 0.2 * k.noise(x * 3, z * 3) || Math.hypot(x, z) > 3.85) continue; k.add(lump(k, k.rnd(0.055, 0.1), 0.95, 0.45, 5, 4), { color: k.pick(['#2a5633', '#356339', '#224a2c', '#3f6d3c']), grain: 1, anim: 'sway' }, { x, z, y: y + 0.035 }) }

  // dry grass and low scrub on the plain, thicker near the water and under the trees
  k.foliage(260, () => { const x = k.rnd(-3.8, 3.8), z = k.rnd(-3.8, -1.5), w = Math.hypot((x - 1.05) / 1.7, z + 3.05), y = plain(x, z); return Math.hypot(x, z) > 4.0 || w < 0.62 || k.noise(x * 2.1 + 5, z * 2.1) < 0.02 || Math.hypot(x + 2.4, z + 2.9) < 0.75 ? null : [x, z, y - 0.01, k.rnd(0.08, 0.17)] }, { kinds: ['tuft', 'tuft', 'bush'], leaf: ['#8a8a45', '#6d7c3c', '#a08f4c', '#55703a'] })

  // ---------- Amboseli: umbrella acacias, elephants at the marsh, a small camp
  const acacia = (x: number, z: number, h: number, R: number) => k.in({ x, z, y: plain(x, z) - 0.02, ry: k.rnd(TAU) }, () => {
    const bark = { color: '#7a6240', grain: 0.9 }, f = h * 0.36; k.add(k.tube([[0, 0, 0], [0.03 * h, f * 0.6, 0], [0, f, 0.02]], 0.042 * h, 5, true, 3), bark)
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + k.rnd(0.5), r = R * k.rnd(0.45, 0.8); k.add(k.tube([[0, f * 0.92, 0], [Math.cos(a) * r * 0.42, h * 0.62, Math.sin(a) * r * 0.42], [Math.cos(a) * r, h * 0.9, Math.sin(a) * r]], 0.02 * h, 3, true, 3), bark) }
    for (let i = 0; i < 13; i++) { const q = Math.sqrt((i + 0.2) / 13), a = i * 2.4; k.add(lump(k, R * k.rnd(0.27, 0.36), 0.24, 0.6, 7, 4), { color: k.pick(['#56753a', '#678540', '#466634']), grain: 1, anim: 'sway' }, { x: Math.cos(a) * R * q, z: Math.sin(a) * R * q, y: h * (0.97 - 0.07 * q) + k.rnd(-0.025, 0.025) }) }
  })
  acacia(2.0, -2.35, 1.2, 0.74); acacia(-2.35, -2.35, 0.95, 0.6); acacia(-1.55, -3.35, 0.62, 0.42); acacia(3.05, -1.7, 0.75, 0.46); acacia(-3.15, -1.55, 0.7, 0.44)
  const elephant = (x: number, z: number, ry: number, s: number, up = 0) => k.in({ x, z, ry, s, y: plain(x, z) - 0.015 }, () => {
    const c = { color: '#8d7f74', grain: 0.75, vary: 0.05 }
    k.add(sheet(9, 7, (u, v) => { const a = -u * TAU, t = v * 2 - 1, q = Math.sqrt(Math.max(0, 1 - t * t)) ** 0.75, C = Math.cos(a), N = Math.sin(a); return [t * 0.25, 0.34 + 0.03 * Math.cos(t * 2.2) + N * 0.155 * q, C * 0.125 * q] }), c)
    k.add(lump(k, 0.105, 1.1, 0.12, 8, 5), c, { x: 0.285, y: 0.41 })
    for (const q of [-1, 1]) { const E: P3[] = [[0.27, 0.51, q * 0.075], [0.16, 0.53, q * 0.17], [0.12, 0.4, q * 0.19], [0.19, 0.29, q * 0.15], [0.27, 0.36, q * 0.09]]; k.add(k.soup([1, 2, 3].flatMap(i => (q > 0 ? [E[0], E[i], E[i + 1]] : [E[0], E[i + 1], E[i]]))), { color: '#9b8b7e', grain: 0.6, anim: 'sway' }); if (s > 0.6) k.add(k.tube([[0.34, 0.35, q * 0.05], [0.42, 0.29, q * 0.06], [0.48, 0.31, q * 0.05]], 0.011, 4, true, 3), { color: '#e2d6bd', grain: 0.1 }) }
    k.add(k.tube(up ? [[0.35, 0.42, 0], [0.46, 0.36, 0], [0.53, 0.44, 0], [0.5, 0.56, 0]] : [[0.35, 0.42, 0], [0.42, 0.3, 0], [0.43, 0.15, 0], [0.47, 0.06, 0]], 0.027, 5, true, 6), c)
    for (const [lx, lz] of [[-0.15, 0.07], [-0.16, -0.07], [0.14, 0.07], [0.15, -0.07]]) k.add(k.cyl(0.05, 0.043, 0.3, 6, true), c, { x: lx + k.rnd(-0.02, 0.02), z: lz }); k.add(k.bar([-0.25, 0.37, 0], [-0.29, 0.2, 0], 0.008, 3), c)
  })
  elephant(0.3, -2.55, 0.15, 1.15); elephant(-0.62, -2.35, 0.05, 0.98); elephant(0.02, -3.05, 0.3, 0.58, 1); elephant(-1.12, -2.85, -0.1, 0.8)
  // the marsh, fed by water from under the mountain
  k.water(sheet(26, 2, (u, v) => { const a = u * TAU, r = [0.001, 0.6, 1][Math.round(v * 2)] * (0.52 + 0.1 * k.noise(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6)); return [1.05 + Math.cos(a) * r * 1.7, 0.115, -3.05 + Math.sin(a) * r] }), { color: '#123f56', foam: 0 })
  for (let i = 0; i < 70; i++) { const near = i < 34, a = k.rnd(TAU), x = near ? 1.05 + Math.cos(a) * k.rnd(0.85, 1.05) : k.rnd(-3.2, 3.3), z = near ? -3.05 + Math.sin(a) * k.rnd(0.5, 0.62) : k.rnd(-3.7, -1.7); if (Math.hypot(x, z) > 3.95) continue; const l: P3[] = []; for (let j = 0; j < 4; j++) { const b = k.rnd(TAU), r = k.rnd(0.02, 0.06), h = k.rnd(0.06, near ? 0.19 : 0.11); l.push([Math.cos(b) * 0.012, 0, Math.sin(b) * 0.012], [-Math.cos(b) * 0.012, 0, -Math.sin(b) * 0.012], [Math.sin(b) * r, h, Math.cos(b) * r]) } k.add(k.soup(l), { color: near ? '#6f8a3e' : k.pick(['#b08f45', '#94803c']), grain: 0.3, anim: 'sway' }, { x, z, y: plain(x, z) - 0.01 }) }
  k.in({ x: -2.55, z: -2.95, y: 0.06 }, () => {
    const G: P2[] = [[-0.16, 0], [0.16, 0], [0.13, 0.13], [0, 0.23], [-0.13, 0.13]]
    for (const [x, z, ry] of [[-0.3, 0.1, 2.6], [0.12, 0.28, 3.1], [0.55, 0.12, -2.6]] as P3[]) k.in({ x, z, ry }, () => { k.add(k.extrude(G, 0.3), { color: '#c9a873', grain: 0.4 }); k.add(k.extrude([[-0.06, 0], [0.06, 0], [0.045, 0.12], [0, 0.17], [-0.045, 0.12]], 0.01), { color: '#FFB45A', emit: 0.75, anim: 'flicker' }, { z: 0.152 }); k.lamp(0, 0.1, 0.28, { power: 0.8, reach: 0.45 }) })
    k.in({ x: 0.14, z: -0.2 }, () => { for (let i = 0; i < 6; i++) k.add(lump(k, 0.026, 0.8, 0.6, 5, 3), '#6d5c4e', { x: Math.cos(i * 1.05) * 0.07, z: Math.sin(i * 1.05) * 0.07, y: 0.01 }); k.add(k.cone(0.035, 0.12, 5), { color: '#FF8A2A', emit: 1, anim: 'flicker' }); k.lamp(0, 0.14, 0, { power: 2.0, reach: 0.75, color: '#FF9A40' }) })
    for (const [x, z, c] of [[-0.05, -0.32, '#b23a48'], [0.34, -0.3, '#2f6690']] as [number, number, string][]) k.figure(x, z, { s: 0.95, coat: c, ry: 0 })
  })
  for (const [x, z, p] of [[0.35, -3.25, 1.5], [-0.75, -2.95, 1.3], [1.95, -2.75, 1.2], [-1.85, -2.75, 0.9]] as P3[]) k.lamp(x, 0.3, z, { power: p, reach: 0.75, color: '#FFAE5A' })
  // what the marsh mirrors
  for (const [x, z, c] of [[-0.1, 0.2, '#4a6072'], [0.7, -1.3, '#5a3616'], [1.9, 0.5, '#141c24'], [-0.3, -1.6, '#24160a']] as [number, number, string][]) k.lamp(x, -1.8, z, { power: 3, reach: 1.4, color: c })

  // the ring of cloud that sits on the forest most nights
  for (let i = 0; i < 17; i++) { const a = lerp(-2.95, -0.2, i / 16), r = 1.95 + k.rnd(-0.1, 0.16); k.mist(KX + 0.35 + Math.cos(a) * r * 1.5, 0.96 + k.rnd(-0.12, 0.14), 0.75 + Math.sin(a) * r, k.rnd(0.3, 0.5), k.rnd(0.2, 0.36), '#c6dae8') }
  for (let i = 0; i < 6; i++) k.mist(KX + k.rnd(-0.6, 1.5), 2.42 + k.rnd(-0.08, 0.1), KZ + k.rnd(0.3, 0.9), k.rnd(0.45, 0.65), 0.24, '#c6dae8')
  for (let i = 0; i < 9; i++) k.mist(k.rnd(-3.2, 3.2), 0.16, k.rnd(-3.3, -1.7), k.rnd(0.4, 0.7), 0.12, '#cdbb9a')
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.18) }
}
