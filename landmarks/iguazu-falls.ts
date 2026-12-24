import * as THREE from 'three'
import { type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, facing, flatSea, grid, palmy, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Iguazu seen from the Brazilian bank, looking south-east: a horseshoe 2.7 km round with some 275 falls between jungle islands,
// most of them dropping in two steps, and the Devil's Throat falling in one at the back.
export const meta = { viewFrom: 330, height: 2.9, radius: 4.5 }

const H = 2.05
// Written with the viewer on the +z side; the curve is the lip of the falls from left to right.
const LIP = new THREE.CatmullRomCurve3(([[-4.3, 1.75], [-3.3, 1.45], [-2.45, 0.85], [-1.75, 0.1], [-1.2, -0.95], [-0.62, -1.8], [0.1, -2.05], [0.75, -1.65], [1.1, -0.7], [1.6, 0.05], [2.45, 0.5], [3.35, 0.95], [4.3, 1.15]] as [number, number][]).map(([x, z]) => new THREE.Vector3(x, 0, z)))
const snap = (v: number) => Math.round(v * 1024) / 1024 // short numbers pack smaller
const N = 260, PTS = Array.from({ length: N + 1 }, (_, i) => LIP.getPointAt(i / N)), DIR = PTS.map((_, i) => { const t = LIP.getTangentAt(i / N); return new THREE.Vector3(-t.z, 0, t.x).normalize() }) // points into the gorge

export function build(k: Kit) {
  k.in({ ry: facing(meta.viewFrom) }, () => scene(k))
  rim(k, 20)
}

function scene(k: Kit) {
  const at = (s: number, off: number): [number, number] => { const i = Math.max(0, Math.min(N, s * N)), a = Math.floor(i), b = Math.min(N, a + 1), t = i - a, p = PTS[a].clone().lerp(PTS[b], t), d = DIR[a].clone().lerp(DIR[b], t); return [p.x + d.x * off, p.z + d.z * off] }
  const edge = (x: number) => { let i = 0; while (i < N && PTS[i + 1].x < x) i++; const a = PTS[i], b = PTS[Math.min(N, i + 1)]; return lerp(a.z, b.z, Math.max(0, Math.min(1, (x - a.x) / Math.max(1e-4, b.x - a.x)))) }
  const dist = (x: number, z: number) => { let d = 99; for (let i = 0; i <= N; i += 3) d = Math.min(d, Math.hypot(PTS[i].x - x, PTS[i].z - z)); return z < edge(x) ? d : -d } // positive on the plateau
  const ease = (x: number, z: number) => smooth(1, 0.8, Math.hypot(x, z) / 4.5)
  // the ledge half-way down; it dies out in the Devil's Throat
  const step = (s: number) => smooth(0.06, 0.13, Math.abs(s - 0.5)), ledgeY = (s: number) => 0.98 + 0.16 * k.noise(s * 9, 3), ledgeW = (s: number) => (0.34 + 0.13 * k.noise(s * 13, 8)) * step(s)
  // the falls: [middle, half width] along the lip, 0 to 1
  const falls: [number, number, number][] = [[0.1, 0.007, 1], [0.13, 0.014, 1], [0.172, 0.006, 1], [0.19, 0.005, 1], [0.243, 0.017, 1], [0.275, 0.006, 1], [0.328, 0.011, 1], [0.354, 0.006, 1], [0.402, 0.014, 1], [0.5, 0.071, 2], [0.598, 0.01, 1], [0.625, 0.005, 1], [0.676, 0.021, 1], [0.712, 0.006, 1], [0.766, 0.011, 1], [0.79, 0.005, 1], [0.835, 0.018, 1], [0.868, 0.006, 1], [0.905, 0.009, 1]]
  const wet = (s: number, m = 0) => falls.some(f => Math.abs(s - f[0]) < f[1] + m)
  const channel = (z: number) => 0.15 + 0.2 * Math.sin(z * 1.1)
  const isle = (x: number, z: number) => smooth(1, 0.35, Math.hypot((x + 1.05) / 0.62, (z - 1.75) / 0.5))
  const height = (x: number, z: number) => {
    const w = k.fbm(x * 1.6, z * 1.6, 3), d = dist(x, z)
    const bank = smooth(1.45, 2.35, Math.abs(x - channel(z)) + 0.3 * w) * smooth(1.6, 2.5, z + 0.35 * Math.abs(x) + 0.3 * w)
    return Math.max(lerp(0.0, H - 0.05, smooth(0.14, 0.36, d)), bank * (0.42 + 0.2 * w), isle(x, z) * 0.44 * (1 + 0.3 * w))
  }
  k.island({ rings: 25, height, grain: 1, moss: 0.6, color: (x, z, y, steep) => mix(mix('#24502c', '#437236', 0.5 + 0.5 * k.noise(x * 3, z * 3)), '#5a4234', smooth(1, 2.4, steep)) })

  // the basalt cliff in two steps, ledges and all
  const cliff = (s: number, v: number): [number, number] => { // offset, height
    const e = ledgeW(s), y = ledgeY(s), n = 0.07 * k.noise(s * 60, v * 5) + 0.05 * k.noise(s * 130, v * 2)
    if (v < 0.45) return [e + 0.2 - 0.12 * (v / 0.45) + n, (v / 0.45) * y]
    if (v < 0.55) return [lerp(e + 0.08, 0.08, (v - 0.45) / 0.1) + n * 0.5, y + 0.05 * (v - 0.45) * 10]
    if (v < 0.92) return [0.08 - 0.05 * ((v - 0.55) / 0.37) + n, lerp(y + 0.05, H - 0.02, (v - 0.55) / 0.37)]
    return [lerp(0.02, -0.4, (v - 0.92) / 0.08), H - 0.02 + (v - 0.92) * 0.3]
  }
  k.add(grid(150, 11, (s, v) => { const q = lerp(0.03, 0.97, s), [o, y] = cliff(q, v), [x, z] = at(q, o); return [x, y * ease(x, z), z] }, { col: ([x, y, z], s, v) => {
    const layer = 0.5 + 0.5 * Math.sin(y * 16 + 3 * k.noise(x * 3, z * 3)), green = smooth(0.1, 0.45, k.noise(x * 4, y * 5, 2) + (v > 0.42 && v < 0.6 || v > 0.86 ? 0.45 : -0.05))
    return mix(mix('#3a2a24', '#7d5742', layer), '#3d6b34', wet(lerp(0.03, 0.97, s)) ? green * 0.3 : green)
  } }), { color: '#ffffff', grain: 1, moss: 0.5, vary: 0 })

  // the falling water
  for (const [c, w, kind] of falls) {
    const nu = Math.max(4, Math.round(w * 125)), rows = [-0.42, -0.12, 0, 0.08, 0.2, 0.36, 0.46, 0.53, 0.6, 0.72, 0.86, 1]
    // over the lip, an arc down to the ledge, a slide across it, then an arc into the gorge
    const path = (s: number, t: number): [number, number] => {
      const e = ledgeW(s), y = ledgeY(s), f = 0.06 * k.noise(s * 170, 1.5) + 0.035 * k.noise(s * 400, 4)
      if (t <= 0) return [t + 0.06, H + 0.03 - 0.02 * (1 + t)]
      if (t <= 0.46) { const q = t / 0.46; return [0.1 + 0.15 * Math.sqrt(q) + f * q, lerp(H + 0.01, y + 0.13, Math.pow(q, 1.25))] }
      if (t <= 0.6) { const q = (t - 0.46) / 0.14; return [0.25 + f + (e + 0.02) * q, y + 0.13 - 0.17 * q * q] }
      const q = (t - 0.6) / 0.4, a = kind === 2 ? 0.04 : 0.13; return [0.27 + e + f + a * Math.sqrt(q), lerp(y - 0.04, 0.1, Math.pow(q, 1.2))]
    }
    // each fall frays: narrow where it leaves the lip, wider and more ragged as it drops
    const spread = (u: number, t: number) => { const g = Math.max(0, t), side = u * 2 - 1; return c + side * w * (0.86 + 0.42 * g) + (Math.abs(side) > 0.9 ? 0.0035 * k.noise(c * 90 + side * 5, t * 7) * smooth(0, 0.2, g) * (kind === 2 ? 1.6 : 1) : 0) }
    k.water(grid(nu, rows.length - 1, (u, v) => { const t = rows[Math.round(v * (rows.length - 1))], s = spread(u, t), [o, y] = path(s, t), [x, z] = at(s, o); return [x, y * ease(x, z), z] }, { uv: (u, v) => { const t = rows[Math.round(v * (rows.length - 1))], s = c + (u * 2 - 1) * w; return [snap(s * 4.2), snap(t * 1.7 + 0.5 * k.noise(s * 40, 8))] }, flip: true }), { color: '#8fbccb', foam: 1, fall: 1 })
  }
  // the wide river above, sliding between the trees
  k.water(grid(16, 7, (u, v) => { const x = lerp(-3.25, 3.25, u), z = lerp(edge(x) - 0.28, Math.min(edge(x) - 0.3, -Math.sqrt(3.5 * 3.5 - x * x)), v); return [x, H + 0.004, z] }), { color: '#17506a', foam: 0.35 })
  // the gorge below: green water, white where the falls land
  k.water(flatSea(k, 4.35, 0.09), { color: '#12545a', foam: 0.42 })
  k.water(grid(48, 2, (s, v) => { const q = lerp(0.08, 0.93, s), [x, z] = at(q, ledgeW(q) + 0.2 + v * lerp(0.5, 0.8, 0.5 + 0.5 * k.noise(q * 20, 6))); return [x, 0.17 - 0.07 * v, z] }, { flip: true }), { color: '#6f9ba6', foam: 0.95 })

  // jungle: on the plateau, on the islands between the falls, along the ledge and on the banks
  const leaf = ['#2a5f35', '#357040', '#437a3a', '#1f4a36', '#5d8a42', '#2f5a2c']
  const jungle = { leaf, blossom: ['#e8b04a', '#d8566a', '#e6d9f0'] }
  k.foliage(230, () => { const x = k.rnd(-3.9, 3.9), z = k.rnd(-3.9, 0.9), d = dist(x, z); return d < 0.7 + 0.3 * k.noise(x * 2, z * 2) || Math.hypot(x, z) > 3.95 || k.noise(x * 1.3, z * 1.3, 5) < -0.2 && d < 1.8 ? null : [x, z, H * ease(x, z) - 0.02, k.rnd(0.17, 0.33)] }, { ...jungle, kinds: ['tree', 'tree', 'bush'] })
  k.foliage(250, () => { const s = k.rnd(0.07, 0.94); if (wet(s, 0.006)) return null; const [x, z] = at(s, 0.06 - 0.6 * Math.pow(k.rnd(), 1.5)); return Math.hypot(x, z) > 3.95 ? null : [x, z, H * ease(x, z) - 0.02, k.rnd(0.12, 0.26)] }, { ...jungle, kinds: ['tree', 'bush', 'bush', 'fern', 'flower'] })
  k.foliage(420, () => { const s = k.rnd(0.07, 0.94), v = k.rnd() < 0.6 ? k.rnd(0.42, 0.57) : k.rnd(0.03, 0.9); if (wet(s, 0.005)) return null; const [o, y] = cliff(s, v), [x, z] = at(s, o); return Math.hypot(x, z) > 3.95 ? null : [x, z, (y - 0.04) * ease(x, z), k.rnd(0.09, 0.19)] }, { ...jungle, kinds: ['bush', 'fern', 'fern', 'tuft', 'flower'] })
  k.foliage(60, () => { const x = -1.05 + k.rnd(-0.62, 0.62), z = 1.75 + k.rnd(-0.5, 0.5), y = height(x, z) * ease(x, z); return y < 0.12 ? null : [x, z, y - 0.02, k.rnd(0.12, 0.24)] }, { ...jungle, kinds: ['tree', 'bush', 'fern', 'fern', 'flower'] })
  k.foliage(520, () => { const x = k.rnd(-3.9, 3.9), z = k.rnd(0.6, 3.9), y = height(x, z) * ease(x, z); return y < 0.14 || dist(x, z) > -0.45 || Math.hypot(x, z) > 3.95 || k.noise(x * 2.2, z * 2.2, 3) < -0.25 ? null : [x, z, y - 0.02, k.rnd(0.12, 0.26) * (y < 0.22 ? 0.7 : 1)] }, { ...jungle, kinds: ['tree', 'bush', 'bush', 'fern', 'flower'] })
  let n = 0; for (let i = 0; i < 300 && n < 20; i++) { const x = k.rnd(-3.6, 3.6), z = k.rnd(-2.8, 3.4), d = dist(x, z), y = height(x, z) * ease(x, z); if (Math.hypot(x, z) > 3.8 || y < 0.25 || d > -0.4 && d < 0.4) continue; n++; palmy(k, x, z, k.rnd(0.3, 0.46), y, { n: 7 }) }
  // boulders in the white water
  for (let i = 0; i < 30; i++) { const s = k.rnd(0.1, 0.92), [x, z] = at(s, ledgeW(s) + k.rnd(0.35, 0.7)); k.add(blob(k, k.rnd(0.06, 0.14), 0, 0.7, 0.5), { color: k.pick(['#4b3a32', '#5d4738', '#3a302b']), grain: 1, moss: 0.35 }, { x, y: 0.11, z }) }

  // the boardwalk to the lookout under the throat, lit for a full-moon walk
  const walk: P3[] = [[2.75, 0.62, 2.75], [2.05, 0.5, 2.25], [1.35, 0.42, 2.0], [0.85, 0.4, 1.35], [0.62, 0.4, 0.75]]
  for (let i = 1; i < walk.length; i++) {
    const a = walk[i - 1], b = walk[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, m = Math.max(2, Math.round(L / 0.2))
    k.add(sheets(k, [strip(a, b, 0.17, [0, 1, 0])]), { color: '#9a7550', grain: 0.6 })
    for (const s of [-1, 1]) { const o = (p: P3, y: number): P3 => [p[0] - dz * 0.085 * s, p[1] + y, p[2] + dx * 0.085 * s]; k.add(beam(k, o(a, 0.1), o(b, 0.1), 0.012), { color: '#c9b088', grain: 0.2 }); for (let j = 0; j < m; j++) { const t = j / m, p: P3 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; k.add(sheets(k, [strip([p[0] - dz * 0.085 * s, 0.05, p[2] + dx * 0.085 * s], o(p, 0.1), 0.014, [0, 0, 1])]), { color: '#6b4f38', grain: 0.4 }) } }
    k.add(spark(0.024), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x: a[0], y: a[1] + 0.17, z: a[2] }); k.add(spark(0.024), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 0.17, z: (a[2] + b[2]) / 2 })
    k.lamp(a[0], a[1] + 0.2, a[2], { power: 0.7, reach: 0.7 })
  }
  k.add(k.cyl(0.24, 0.24, 0.03, 10), { color: '#9a7550', grain: 0.6 }, { x: 0.58, y: 0.385, z: 0.62 }); k.lamp(0.58, 0.62, 0.62, { power: 0.9, reach: 0.8 })
  for (let i = 0; i < 5; i++) k.figure(0.58 + k.rnd(-0.14, 0.14), 0.62 + k.rnd(-0.14, 0.14), { y: 0.415, ry: Math.PI + k.rnd(-0.5, 0.5) })
  // the four strongest lamps colour the water: dim amber ones, so that it stays moonlit with only a breath of warmth
  for (const [s, o] of [[0.485, 0.7], [0.27, 0.55], [0.69, 0.55], [0.835, 0.55]]) { const [x, z] = at(s, ledgeW(s) + o); k.lamp(x, 0.3, z, { power: 1.6, reach: 1.1, color: '#b98548' }) }
  // floodlights at the foot of the falls
  const [tx, tz] = at(0.5, 1.15); k.lamp(tx, 0.35, tz, { power: 1.15, reach: 1, color: '#ffc27a' })
  for (const [s, p] of [[0.29, 1.15], [0.69, 1.15], [0.17, 1.1], [0.8, 1.1], [0.38, 0.9], [0.63, 0.9], [0.235, 0.9], [0.745, 0.9]]) { const [x, z] = at(s, ledgeW(s) + 0.6); k.lamp(x, 0.3, z, { power: p, reach: 0.9, color: '#ffa850' }) }
  for (const s of [0.23, 0.34, 0.64, 0.74]) { const [x, z] = at(s, 0.35); k.lamp(x, ledgeY(s) + 0.2, z, { power: 1, reach: 0.5, color: '#ffa850' }) }

  // spray: a tall plume out of the throat, low veils elsewhere
  for (let i = 0; i < 12; i++) { const t = i / 11, [x, z] = at(0.5, 0.75 - t * 0.5); k.mist(x + k.rnd(-0.35, 0.35), 0.35 + t * 2.4, z + k.rnd(-0.2, 0.2), 0.5 + 0.35 * t, 0.3 - 0.14 * t, '#d3e6ef') }
  for (const s of [0.13, 0.243, 0.328, 0.402, 0.676, 0.766, 0.835]) { const [x, z] = at(s, ledgeW(s) * 0.6 + 0.25); k.mist(x, ledgeY(s) + 0.08, z, 0.24, 0.24, '#dcebf2') }
  for (let i = 0; i < 20; i++) { const s = 0.1 + (i / 19) * 0.82, [x, z] = at(s, ledgeW(s) + k.rnd(0.35, 0.6)); k.mist(x, 0.28 + k.rnd(0.12), z, k.rnd(0.3, 0.5), 0.24, '#cfe3ec') }
}
