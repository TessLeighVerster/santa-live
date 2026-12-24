import { type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, cottage, leafy, palmy, post, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Mount Arayat, 1,026 m, alone on the flat rice plain of Pampanga, seen from San Fernando to the south-south-west.
// Two summits with a broken crater between them. In front: paddies, a barrio and the star lanterns (parol) the city is known for.
export const meta = { viewFrom: 198, height: 3.6, radius: 4.5 }

const PAROL = ['#ff4a3a', '#ffc23a', '#46d07a', '#ff6ab0', '#5ab4ff', '#fff0c8']

export function build(k: Kit) {
  const cx = 0.15, cz = -0.75
  const height = (x: number, z: number) => {
    const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz * 1.08), a = Math.atan2(dz, dx), w = k.fbm(x * 1.1 + 5, z * 1.1, 4)
    const gully = Math.abs(Math.sin(a * 7 + 1.6 * k.noise(r * 1.1, a * 2) + r * 0.6)), fine = Math.abs(Math.sin(a * 17 + 2.4 * k.noise(r * 1.8, a * 3, 4)))
    let y = 3.35 * Math.pow(Math.max(0, 1 - r / 3.45), 1.55) * (1 + 0.1 * w)
    y -= (0.2 * gully + 0.1 * fine) * smooth(0.2, 0.9, r) * smooth(2.9, 1.3, r)
    // the two summits and the breach that opens towards the viewer's left
    y = Math.min(y, 2.5 + 0.22 * k.noise(x * 3.3, z * 3.3))
    y += 0.58 * Math.exp(-(((dx + 0.2) / 0.36) ** 2) - ((dz + 0.12) / 0.4) ** 2) + 0.36 * Math.exp(-(((dx - 0.5) / 0.3) ** 2) - ((dz - 0.05) / 0.36) ** 2)
    y -= 0.42 * Math.exp(-(((dx - 0.12 + dz * 0.3) / 0.17) ** 2)) * smooth(1.5, 0.2, Math.abs(dz - 0.5)) * smooth(-0.35, 0.1, dz)
    return Math.max(0.09 + 0.02 * w, y)
  }
  // the paddies: a slightly turned grid, each field with its own colour, some of them under water
  const G = 0.62, U = (x: number, z: number): [number, number] => [x * 0.97 + z * 0.24, z * 0.97 - x * 0.24], kind = (i: number, j: number) => 0.5 + 0.5 * k.noise(i * 1.37 + 0.31, j * 1.91 + 0.77, 3)
  const field = (x: number, z: number) => { const [u, v] = U(x, z), i = Math.floor(u / G), j = Math.floor(v / (G * 0.62)); return { i, j, t: kind(i, j), edge: Math.min(Math.abs(u / G - Math.round(u / G)) * G, Math.abs(v / (G * 0.62) - Math.round(v / (G * 0.62))) * G * 0.62) } }
  k.island({ rings: 39, height, grain: 0.8, moss: 0.25, color: (x, z, y, steep) => {
    const n = 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4), f = field(x, z)
    if (y < 0.16) return mix(f.t < 0.62 ? '#46683a' : f.t < 0.78 ? '#8c8a45' : '#5d7a3c', '#6e5c40', 0.25 * n)
    return mix(mix(mix('#5a7a3e', '#2a5436', smooth(0.25, 0.95, y + 0.3 * n)), '#1f4634', smooth(1.4, 2.4, y) * 0.6 + 0.3 * (1 - n)), '#7a6e5c', smooth(1.5, 2.8, steep) * 0.7 + smooth(2.45, 3, y) * 0.45)
  } })
  for (let i = -8; i < 8; i++) for (let j = -12; j < 12; j++) {
    const at = (a: number, b: number): [number, number] => { const u = (i + a) * G, v = (j + b) * G * 0.62; return [(0.97 * u - 0.24 * v) / 0.9985, (0.24 * u + 0.97 * v) / 0.9985] }, [x, z] = at(0.5, 0.5)
    if (z < 0.6 && Math.abs(x) < 2.6 || Math.hypot(x, z) > 3.75 || height(x, z) > 0.14) continue
    const C = [at(0.05, 0.08), at(0.05, 0.92), at(0.95, 0.92), at(0.95, 0.08)], P = (n: number, y: number): P3 => [C[n % 4][0], y, C[n % 4][1]]
    for (let e = 0; e < 4; e++) if (k.rnd() < (z > 2 ? 0.6 : 0.25)) k.add(beam(k, P(e, 0.102), P(e + 1, 0.102), 0.045), { color: '#5a5a38', grain: 0.9, moss: 0.4 })
    if (kind(i, j) < 0.62) k.water(sheets(k, [[P(0, 0.122), P(1, 0.122), P(2, 0.122), P(3, 0.122)]]), { color: '#1b4a5c', foam: 0 })
  }
  // forest on the slopes
  for (let i = 0; i < 150; i++) { const a = k.rnd(6.283), r = k.rnd(0.8, 2.7), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = height(x, z); if (y > 0.2 && y < 0.55 && Math.hypot(x, z) < 3.9 && k.noise(x * 1.6, z * 1.6, 8) > -0.1) k.add(blob(k, k.rnd(0.04, 0.085), 0, 0.75), { color: k.pick(['#2f5c36', '#3b6a3a', '#48743d']), grain: 0.9, vary: 0.2, anim: 'sway' }, { x, y: y + 0.02, z }) }

  // the barrio
  const spots: [number, number][] = []
  const clear = (x: number, z: number, d: number) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > d)
  const at = (u: number, v: number): [number, number] => [u * 0.951 - v * 0.309, u * 0.309 + v * 0.951] // u to the viewer's right, v towards the viewer
  const giants: [number, number, number, number][] = [[...at(1.3, 2.75), 0.46, 0], [...at(-1.4, 2.45), 0.38, 2], [...at(2.7, 1.5), 0.36, 4]]
  for (const g of giants) for (let s = 0; s < 3; s++) spots.push([g[0], g[1] + s * 0.28])
  let homes = 0
  for (let i = 0; i < 900 && homes < 46; i++) {
    const x = k.rnd(-3.4, 3.5), z = k.rnd(1.45, 3.7) - Math.abs(x) * 0.16
    if (Math.hypot(x, z) > 3.75 || height(x, z) > 0.2 || !clear(x, z, 0.36)) continue
    spots.push([x, z]); homes++
    const nipa = k.rnd() < 0.4, h = nipa ? 0.13 : k.pick([0.15, 0.15, 0.27]), ry = k.rnd(-0.35, 0.35) - 0.3
    cottage(k, x, z, 0.1, { w: k.rnd(0.24, 0.32), d: k.rnd(0.19, 0.24), h, ry, stilts: nipa ? 0.07 : 0, rows: h > 0.2 ? 2 : 1, sides: [0, 1, 3], lit: 0.75, wall: nipa ? '#9a7a4c' : k.pick(['#c9b79a', '#7fa39a', '#c98f7a', '#d8c08a', '#8ea6b8']), roof: nipa ? '#8a7040' : k.pick(['#7a4034', '#5d6a70', '#86503a', '#4f6b5c']), rise: nipa ? 0.19 : 0.1 })
    const c = homes % PAROL.length, f = 0.13
    if (homes % 5 < 4) { parol(k, x + Math.sin(ry) * f + k.rnd(-0.04, 0.04), 0.1 + h + (nipa ? 0.15 : 0.08), z + Math.cos(ry) * f + 0.02, k.rnd(0.065, 0.085), ry, c); if (homes % 2) k.lamp(x + Math.sin(ry) * 0.24, 0.24 + h * 0.5, z + Math.cos(ry) * 0.24, { color: mix(PAROL[c], '#ffb24a', 0.45), power: 0.6, reach: 0.42 }) }
  }
  for (const [x, z, r, c] of giants) giant(k, x, z, r, c)
  // wires of small lights between bamboo poles
  for (const [a, b] of [[[-1.2, 2.55], [-0.25, 2.95]], [[1.1, 2.95], [1.9, 2.35]], [[-2.6, 2.1], [-2.05, 2.55]]] as [number, number][][]) {
    const A: P3 = [a[0], 0.52, a[1]], B: P3 = [b[0], 0.52, b[1]]; for (const p of [A, B]) k.add(beam(k, [p[0], 0.05, p[2]], p, 0.022), { color: '#9a8a50', grain: 0.4 })
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; k.add(spark(0.02), { color: PAROL[i % 6], emit: 0.9, anim: 'twinkle' }, { x: lerp(A[0], B[0], t), y: 0.52 - 0.32 * t * (1 - t), z: lerp(A[2], B[2], t) }) }
  }
  for (let i = 0, n = 0; i < 500 && n < 24; i++) { const x = k.rnd(-3.7, 3.7), z = k.rnd(0.7, 3.7); if (Math.hypot(x, z) > 3.9 || height(x, z) > 0.25 || !clear(x, z, 0.24)) continue; n++; spots.push([x, z]); if (n % 3 < 2) palmy(k, x, z, k.rnd(0.24, 0.36), 0.1, { n: 7 }); else leafy(k, x, z, k.rnd(0.24, 0.34), 0.1) }
  for (let i = 0; i < 9; i++) post(k, -2.4 + i * 0.6, 3.05 + 0.25 * Math.cos(i * 0.7 - 2.4) - Math.abs(i - 4) * 0.12, 0.09, 0.2, 0.5)
  // warm light on the lower slopes
  for (const [x, z] of [[-1.7, 1.15], [-0.6, 1.35], [0.6, 1.35], [1.7, 1.05]]) k.lamp(x, 0.35, z, { power: 1.25, reach: 0.95, color: '#ffac58' })
  // evening cloud on the shoulder of the mountain
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + k.rnd(0.4); k.mist(cx + Math.cos(a) * 0.75, 2.15 + k.rnd(-0.12, 0.16), cz + Math.sin(a) * 0.7, k.rnd(0.35, 0.6), 0.2, '#c3d8e8') }
  for (let i = 0; i < 10; i++) k.mist(k.rnd(-2.8, 2.8), 0.3, k.rnd(0.3, 1.2), k.rnd(0.5, 0.9), 0.13)
  rim(k, 24)
}

/** A five-pointed star lantern with two tails, facing +z. */
function parol(k: Kit, x: number, y: number, z: number, r: number, ry: number, c: number) {
  const A = PAROL[c], B = PAROL[(c + 1) % 6], p = (i: number, q: number): P3 => { const a = (i * Math.PI) / 5; return [Math.sin(a) * q, Math.cos(a) * q, 0] }
  k.in({ x, y, z, ry }, () => {
    for (let s = 0; s < 2; s++) { const l: P3[] = []; for (let i = s; i < 10; i += 2) { const o = i % 2 ? 0.45 : 1, m = i % 2 ? 1 : 0.45; l.push([0, 0, r * 0.3], p(i + 1, r * m), p(i, r * o)) } k.add(k.soup(l), { color: s ? B : A, emit: 0.8, anim: 'twinkle', vary: 0 }) }
    k.add(sheets(k, [strip([-r * 0.5, -r * 0.75, 0], [-r * 0.7, -r * 1.6, 0], r * 0.22, [0, 0, 1], 0.004), strip([r * 0.5, -r * 0.75, 0], [r * 0.7, -r * 1.6, 0], r * 0.22, [0, 0, 1], 0.004)]), { color: B, emit: 0.55, anim: 'cloth' })
  })
}
/** One of the giant lanterns: a wheel of coloured lights on a bamboo frame. */
function giant(k: Kit, x: number, z: number, r: number, c: number) {
  const y = 0.2 + r, ry = -0.31 - x * 0.05
  k.in({ x, z, ry }, () => {
    for (const s of [-1, 1]) k.add(beam(k, [s * r * 0.95, 0.05, -0.1], [s * r * 0.45, y + r * 0.8, -0.04], 0.03), { color: '#8d7a48', grain: 0.5 })
    k.add(k.cyl(r * 1.02, r * 1.02, 0.03, 20), { color: '#3a2430', grain: 0.2 }, { y, z: -0.02, rx: Math.PI / 2 })
    k.in({ y, z: 0.02 }, () => {
      const petal = (n: number, r0: number, r1: number, w: number, cols: string[], z1: number, turn = 0) => { for (let i = 0; i < n; i++) { const a = ((i + turn) / n) * 6.2832, d = (q: number, t: number): P3 => [Math.sin(a + t) * q, Math.cos(a + t) * q, z1], m = lerp(r0, r1, 0.55); k.add(sheets(k, [[d(r0, 0), d(m, w), d(r1, 0), d(m, -w)]]), { color: cols[i % cols.length], emit: 0.78, anim: 'twinkle', vary: 0 }) } }
      const P = (i: number) => PAROL[(c + i) % 6]
      petal(20, r * 0.7, r * 0.99, 0.15, [P(0), P(1)], 0.004); petal(10, r * 0.42, r * 0.78, 0.26, [P(2), P(5)], 0.01); petal(10, r * 0.4, r * 0.66, 0.2, [P(3)], 0.014, 0.5)
      petal(5, r * 0.05, r * 0.5, 0.42, [P(1)], 0.02); petal(5, r * 0.05, r * 0.32, 0.4, [P(0)], 0.024, 0.5)
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; k.add(spark(r * 0.045), { color: '#fff0c8', emit: 1, anim: 'twinkle' }, { x: Math.sin(a) * r * 1.03, y: Math.cos(a) * r * 1.03, z: 0.01 }) }
    })
    k.lamp(0, y * 0.7, 0.4, { color: mix(PAROL[c], '#ffb24a', 0.5), power: 1.8, reach: 0.75 })
  })
}
