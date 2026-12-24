import { type Kit, type Geo, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The Grand Canyon near Grand Canyon Village, looking east up the Colorado from river level to rim: South Rim on the right, higher North Rim on the left.
// The rock layers are in their true order from the dark Vishnu schist by the river to the pale Kaibab limestone on the rim.
export const meta = { viewFrom: 270, height: 4.15, radius: 4.5 }
export const bakeOptions = { fine: 0.42, coarse: 1.4 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
const river = (x: number) => 0.42 * Math.sin(x * 0.95 + 0.6) + 0.16 * Math.sin(x * 2.1 + 1)
// top edge of each layer: height, how far it steps back, colour of the rock below that edge, ledge = lies nearly flat
const LAYERS: [number, number, string][] = [
  [0.0, 0, ''], [0.19, 0.03, '#5d4a48'], [0.5, 0.14, '#5d4a48'], [0.62, 0.2, '#765648'], [0.74, 0.215, '#a5764c'], [0.86, 0.5, '#8d8a5c'], [1.02, 0.58, '#ab8058'],
  [1.3, 0.6, '#b8623f'], [1.56, 0.63, '#bf7049'], [1.63, 0.73, '#c08c62'], [1.79, 0.75, '#a4573c'], [1.84, 0.83, '#c08c62'], [2.0, 0.85, '#b0603f'], [2.05, 0.93, '#bd8459'], [2.18, 0.95, '#9c4e36'], [2.4, 1.1, '#b2674a'],
  [2.72, 1.13, '#dcc298'], [2.82, 1.23, '#b59d76'], [3.02, 1.255, '#d3c4a2'],
]
export function build(k: Kit) {
  /** One stack of layers standing on a closed outline. inward[i] is the direction the layers step back in. */
  const stack = (base: P2[], inward: P2[], o: { top?: number; depth?: number; lift?: number; spur: number[]; seed: number; snow?: number; flute?: number }): P2[][] => {
    const n = base.length, top = o.top ?? LAYERS.length - 1, rings: P2[][] = [], turned = base.reduce((s, p, i) => { const q = base[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1] }, 0) < 0 // outline drawn the other way round: turn the faces so that they still look outwards
    for (let l = 0; l <= top; l++) rings.push(base.map((p, i) => {
      const flute = (0.07 * k.noise(i * 0.83 + o.seed, Math.floor(l / 3) * 1.7) + 0.05 * k.noise(i * 0.37, o.seed + l * 0.21)) * (o.flute ?? 1), deep = smooth(0.5, 1.02, LAYERS[l][0]) * o.spur[i]
      const d = LAYERS[l][1] * (o.depth ?? 1) + deep + (l ? flute : 0); return [p[0] + inward[i][0] * d, p[1] + inward[i][1] * d]
    }))
    const Y = (l: number) => LAYERS[l][0] * (1 + (o.lift ?? 0) * LAYERS[l][0] / 3)
    for (let l = 1; l <= top; l++) {
      const a = rings[l - 1], b = rings[l], ya = Y(l - 1), yb = Y(l), pos: P3[] = [], nor: P3[] = [], col: number[][] = [], fn: P3[] = []
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = [a[j][0] - a[i][0], a[j][1] - a[i][1]], w = [b[i][0] - a[i][0], yb - ya, b[i][1] - a[i][1]], c: P3 = [-u[1] * w[1], u[1] * w[0] - u[0] * w[2], u[0] * w[1]], s = Math.hypot(...c) || 1; fn.push([c[0] / s, c[1] / s, c[2] / s]) }
      const base2 = LAYERS[l][2], ledge = (LAYERS[l][1] - LAYERS[l - 1][1]) > (yb - ya) * 0.8
      const paint = (i: number, y: number) => { let c = mix(base2, ledge ? '#7a6444' : '#6a3d2e', 0.6 * smooth(0.05, 0.6, k.noise(i * 0.8 + l * 5, y * 6 + o.seed))); if (ledge && o.snow) c = mix(c, '#cfdbe4', o.snow * smooth(-0.3, 0.3, k.noise(i * 0.4, l)) * smooth(1.5, 2.6, y)); return lin(c) }
      const vn = (i: number): P3 => { const p = fn[(i + n - 1) % n], q = fn[i], c: P3 = [p[0] + q[0], p[1] + q[1], p[2] + q[2]], s = Math.hypot(...c) || 1; return [c[0] / s, c[1] / s, c[2] / s] }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A: P3 = [a[i][0], ya, a[i][1]], B: P3 = [a[j][0], ya, a[j][1]], C: P3 = [b[j][0], yb, b[j][1]], D: P3 = [b[i][0], yb, b[i][1]]; const p = paint(i, ya), q = paint(j, ya), r = paint(j, yb), s = paint(i, yb); if (turned) { pos.push(A, B, C, A, C, D); nor.push(vn(i), vn(j), vn(j), vn(i), vn(j), vn(i)); col.push(p, q, r, p, r, s) } else { pos.push(A, C, B, A, D, C); nor.push(vn(i), vn(j), vn(j), vn(i), vn(i), vn(j)); col.push(p, r, q, p, s, r) } }
      const g: Geo = k.soup(pos), N = g.getAttribute('normal'), K = N.clone(); let flip = 0
      for (let i = 0; i < nor.length; i += 7) flip += nor[i][0] * N.getX(i) + nor[i][1] * N.getY(i) + nor[i][2] * N.getZ(i)
      const f = flip < 0 ? -1 : 1; nor.forEach((v, i) => { N.setXYZ(i, v[0] * f, v[1] * f, v[2] * f); K.setXYZ(i, col[i][0], col[i][1], col[i][2]) }); g.setAttribute('color', K)
      k.add(g, { color: '#ffffff', grain: 0.85, vary: 0 })
    }
    const last = rings[top], yt = Y(top)
    k.add(k.extrude(last.map(p => [p[0], -p[1]] as P2), 0.02), { color: o.snow ? '#8f9a86' : '#7d7750', grain: 0.9, moss: 0.25 }, { y: yt - 0.03, rx: -Math.PI / 2 })
    return rings
  }
  const inside = (p: P2, poly: P2[]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c } return c }

  // ---- the two rims. Outline: along the canyon, then back round the island's edge.
  const wide = (x: number) => 0.4 + 0.62 * smooth(-0.5, -3.9, x) + 0.1 * k.noise(x * 1.4, 3)
  const rim = (side: number, seed: number, lift: number, snow: number) => {
    const R = 4.18, pts: P2[] = [], dir: P2[] = [], spur: number[] = [], nC = 88, nR = 44, xs = 3.95
    for (let i = 0; i < nC; i++) { const x = lerp(-xs, xs, i / (nC - 1)); pts.push([x, river(x) + side * wide(x)]); dir.push([-Math.sign(x) * 0.6 * smooth(1.9, 3.95, Math.abs(x)), side * lerp(1, 0.8, smooth(2.8, 3.95, Math.abs(x)))]); const e = smooth(3.9, 2.6, Math.abs(x)); spur.push(e * (0.42 * smooth(-0.35, 0.5, k.noise(x * 1.15 + seed, seed)) + 0.2 * k.noise(x * 2.9, seed + 4) + 0.1 * k.noise(x * 5.3, seed + 9)) * 0.95) }
    const a0 = Math.atan2(pts[nC - 1][1], pts[nC - 1][0]), a1 = Math.atan2(pts[0][1], pts[0][0]), span = side > 0 ? ((a1 - a0 + 6.28319) % 6.28319) : -((a0 - a1 + 6.28319) % 6.28319)
    for (let i = 1; i < nR; i++) { const a = a0 + (span * i) / nR; pts.push([Math.cos(a) * R, Math.sin(a) * R]); const s = Math.abs(span) * R * Math.min(i, nR - i) / nR, turn = 0.8 * Math.exp(-s / 1.9); dir.push([-Math.cos(a) * 0.62, -Math.sin(a) * 0.62 * (1 - turn) + side * turn]); // the corners lean back both ways, so the upper terraces never cross
      spur.push(0.2 * k.noise(i * 0.42, seed) + 0.12 * k.noise(i * 0.95, seed + 2)) }
    for (let q = 0; q < 5; q++) { const c = dir.map((_, i) => { const n = dir.length, s: P2 = [0, 0]; for (let e = -1; e <= 1; e++) { s[0] += dir[(i + e + n) % n][0] / 3; s[1] += dir[(i + e + n) % n][1] / 3 } return s }); c.forEach((v, i) => { dir[i] = v }) }
    return stack(pts, dir, { spur, seed, lift, snow })
  }
  const south = rim(1, 3.3, 0, 0), north = rim(-1, 8.1, 0.1, 0.75)

  // ---- temples: buttes left standing between the side canyons
  const butte = (x: number, z: number, r: number, top: number, seed: number, depth: number) => {
    const n = 40, pts: P2[] = [], dir: P2[] = [], spur: number[] = []
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, f = r * (1 + 0.24 * Math.sin(a * 3 + seed) + 0.12 * Math.sin(a * 5 + seed * 2)); pts.push([x + Math.cos(a) * f * 1.2, z + Math.sin(a) * f * 0.85]); dir.push([-Math.cos(a), -Math.sin(a)]); spur.push(0) }
    return stack(pts, dir, { spur, seed, top, depth, flute: 0.7 })
  }
  butte(1.0, river(1.0) - 1.0, 0.98, 16, 1.2, 0.64); butte(-1.55, river(-1.55) - 1.28, 0.74, 13, 4.4, 0.58); butte(2.55, river(2.55) + 0.86, 0.72, 15, 2.6, 0.5)

  // ---- floor, river, sandbanks
  k.island({ radius: 4.5, rings: 26, height: (x, z) => 0.03 + 0.1 * smooth(0.2, 0.5, Math.abs(z - river(x))) * smooth(4.2, 3.6, Math.hypot(x, z)), grain: 0.95, color: (x, z) => mix('#b98f62', '#7b4a36', smooth(0.2, 0.6, Math.abs(z - river(x)) + 0.15 * k.noise(x * 3, z * 3))) })
  const rib: P3[] = [], uv: P2[] = [], M = 60
  for (let i = 0; i < M; i++) for (let j = 0; j < 4; j++) {
    const X = (t: number) => lerp(-4.42, 4.3, t), W = (x: number) => 0.2 + 0.16 * smooth(-1.5, -4, x) + 0.03 * Math.sin(x * 5), Yw = (x: number) => 0.065 - 0.13 * smooth(3.9, 4.42, Math.abs(x)), p = (a: number, b: number): P3 => { const x = X(a / M); return [x, Yw(x), river(x) + W(x) * (b / 2 - 1)] }, t = (a: number, b: number): P2 => [b / 4, a / 6]
    rib.push(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i + 1, j)); uv.push(t(i, j), t(i, j + 1), t(i + 1, j + 1), t(i, j), t(i + 1, j + 1), t(i + 1, j))
  }
  k.water(k.soup(rib, uv), { color: '#23716c', foam: 0.34 })

  // ---- light: low lamps along the river and on the Tonto platform, washing the red walls and leaving the rims to the moon
  const lampAt = (rings: P2[][], l: number, i: number, out: number, side: number, y: number, power: number, reach: number, color = '#ffc07c') => { const p = rings[l][i]; k.lamp(p[0], y, p[1] - side * out, { color, power, reach }) }
  for (const i of [7, 17, 27, 38, 50, 62]) { lampAt(south, 5, i, 0.14, 1, 0.98, 1.35, 0.8); lampAt(north, 5, i + 3, 0.14, -1, 0.98, 1.35, 0.8) }
  for (const x of [-3.5, -2.3, -1.0, 0.4, 1.8, 3.0]) for (const s of [-1, 1]) k.lamp(x, 0.2, river(x) + s * 0.3, { color: '#ffc07c', power: 0.95, reach: 0.7 })
  for (const [x, z, y, p] of [[0.05, -1.05, 1.0, 1.3], [1.0, -0.15, 0.95, 1.3], [-2.35, -1.45, 0.95, 1.1], [-1.6, -0.75, 0.9, 1.1], [1.9, 1.0, 0.95, 1.1], [-4.05, 1.75, 0.3, 1.7], [-4.2, -1.6, 0.35, 1.5], [-4.15, -1.9, 0.95, 0.7], [-3.3, -2.95, 0.3, 1.2], [-3.3, 2.95, 0.3, 1.2]] as number[][]) k.lamp(x, y, z, { color: '#ffbe78', power: p, reach: 0.8 })
  for (const i of [12, 30, 46]) { lampAt(south, 13, i, 0.12, 1, 2.2, 0.55, 0.5); lampAt(north, 13, i + 6, 0.12, -1, 2.3, 0.55, 0.5) }

  // ---- South Rim: the village with its long timber lodge, and the stone watchtower further east
  const sTop = south[south.length - 1], nTop = north[north.length - 1], yS = 3.035, yN = 3.34
  const house = (x: number, z: number, w: number, d: number, h: number, ry: number, n: number) => k.in({ x, y: yS - 0.02, z, ry }, () => {
    k.add(k.box(w, h, d, 0.008), { color: '#6b4630', grain: 0.6, vary: 0.12 }); k.in({ y: h }, () => k.add(k.gable(w * 1.1, d * 0.5, d * 1.3), { color: '#59362a', grain: 0.6 }))
    for (let i = 0; i < n; i++) k.window(-w / 2 + (w * (i + 0.5)) / n, h * 0.32, -d / 2, (w / n) * 0.5, h * 0.42, { ry: Math.PI, emit: k.rnd(0.6, 0.9), color: '#FFC070' }); k.window(-w / 2, h * 0.32, 0, d * 0.4, h * 0.4, { ry: -Math.PI / 2, emit: 0.8 })
    k.lamp(-w / 2 - 0.12, h * 0.4, 0, { power: 0.5, reach: 0.4 }); k.lamp(0, h * 0.4, -d / 2 - 0.12, { power: 0.55, reach: 0.45 })
  })
  const at = (i: number, back: number): P2 => [sTop[i][0], sTop[i][1] + back]
  { const [x, z] = at(27, 0.3); house(x, z, 0.62, 0.17, 0.16, 0.06, 7); k.in({ x: x + 0.05, y: yS, z: z + 0.02 }, () => k.add(k.box(0.12, 0.27, 0.14, 0.005), { color: '#6b4630', grain: 0.6 })) }
  { const [x, z] = at(18, 0.5); house(x, z, 0.3, 0.16, 0.11, -0.2, 3) } { const [x, z] = at(36, 0.34); house(x, z, 0.26, 0.15, 0.1, 0.25, 3) } { const [x, z] = at(23, 0.62); house(x, z, 0.26, 0.15, 0.1, 0.1, 3) }
  { const [x, z] = at(48, 0.16); k.in({ x, y: yS - 0.02, z }, () => { k.add(k.lathe([[0.17, 0], [0.15, 0.1], [0.125, 0.5], [0.14, 0.52], [0.14, 0.62], [0.1, 0.62]], 12), { color: '#a98a66', grain: 1, moss: 0 }); k.add(k.cyl(0.2, 0.22, 0.12, 12), { color: '#97795a', grain: 1 }, { x: -0.16, z: 0.12 }); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.42; k.window(Math.sin(a) * 0.132, 0.545, Math.cos(a) * 0.132, 0.04, 0.05, { ry: a, emit: 0.9 }) } for (const y of [0.2, 0.36]) k.window(-0.137, y, 0, 0.03, 0.06, { ry: -Math.PI / 2, emit: 0.8 }); k.lamp(-0.32, 0.12, -0.12, { power: 0.8, reach: 0.5 }) }) }
  // lanterns down the switchbacks of the trail, layer by layer
  for (const [l, i] of [[17, 24], [15, 29], [13, 25], [11, 30], [9, 26], [5, 28], [5, 33], [4, 30]]) { const a = south[l][i], b = south[Math.max(0, l - 1)][i]; k.lantern(lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3), { y: LAYERS[l][0] - 0.02, h: 0.07, power: 0.3 }) }
  // a rafting camp on the sand: two glowing tents and a fire
  k.in({ x: -3.35, y: 0.1, z: river(-3.35) + 0.72 }, () => {
    for (const [x, z, c, a] of [[-0.12, 0.13, '#d9863c', 2.2], [0.2, 0.05, '#c9a04a', 2.7]] as [number, number, string, number][]) k.in({ x, z, ry: a }, () => { k.add(k.hull([[-0.08, 0, 0], [0.08, 0, 0], [0, 0.11, 0], [-0.07, 0, -0.2], [0.07, 0, -0.2], [0, 0.09, -0.19]]), { color: c, grain: 0.2 }); k.add(k.soup([[-0.05, 0.004, 0.004], [0.05, 0.004, 0.004], [0, 0.085, 0.004]]), { color: '#FFC070', emit: 0.7, anim: 'flicker' }) })
    k.add(k.cone(0.026, 0.07, 6), { color: '#FF9A3C', emit: 1, anim: 'flicker' }, { x: -0.1, z: -0.16 }); k.lamp(-0.1, 0.1, -0.16, { power: 1.0, reach: 0.6 })
    for (const [x, z] of [[-0.05, -0.36], [0.25, -0.33]]) { k.add(k.hull([[-0.07, 0, -0.03], [0.07, 0, -0.03], [-0.07, 0, 0.03], [0.07, 0, 0.03], [-0.14, 0.055, 0], [0.14, 0.055, 0], [-0.06, 0.045, -0.055], [0.06, 0.045, -0.055], [-0.06, 0.045, 0.055], [0.06, 0.045, 0.055]]), { color: '#a8683a', vary: 0.2 }, { x, y: -0.02, z, ry: k.rnd(-0.3, 0.3) }); k.add(k.box(0.13, 0.008, 0.07, 0), '#4a3022', { x, y: 0.027, z }) }
  })

  // ---- plants that truly grow here: pinyon and juniper on the South Rim, snowy fir and spruce on the North, scrub on the ledges, tamarisk and willow by the water
  const on = (poly: P2[], y: number, m: number, s0: number, s1: number) => (): [number, number, number, number] | null => { const p: P2 = [k.rnd(-3.8, 3.8), k.rnd(-4, 4)]; return !inside(p, poly) || k.noise(p[0] * 2 + m, p[1] * 2) < -0.25 || (y === yS && Math.hypot(p[0] - at(27, 0.3)[0], (p[1] - at(27, 0.3)[1]) * 1.6) < 0.42) ? null : [p[0], p[1], y - 0.01, k.rnd(s0, s1)] }
  k.foliage(420, on(sTop, yS, 2, 0.12, 0.24), { kinds: ['bush', 'bush', 'tree', 'tuft'], leaf: ['#3f5f38', '#56703e', '#354f33', '#7b7c46'] })
  let made = 0; for (let i = 0; i < 260 && made < 34; i++) { const q = on(nTop, yN, 6, 0.24, 0.42)(); if (!q) continue; made++; k.in({ x: q[0], y: q[2], z: q[1], s: q[3] }, () => { for (let c = 0; c < 3; c++) k.add(k.cone(0.4 - c * 0.1, 0.6, 6), { color: k.rnd() < 0.3 ? '#b9cbd6' : k.pick(['#24503a', '#1f4634', '#2d5c40']), grain: 0.8, anim: 'sway' }, { y: 0.1 + c * 0.32, ry: k.rnd(3) }) }) }
  k.foliage(170, () => { const r = k.rnd() < 0.5 ? south : north, l = k.pick([5, 5, 5, 9, 11]), i = Math.floor(k.rnd(5, 82)), a = r[l][i], b = r[l - 1][i], t = k.rnd(0.15, 0.75); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(LAYERS[l][0], LAYERS[l - 1][0], t) * (r === north ? 1 + 0.1 * LAYERS[l][0] / 3 : 1) - 0.01, k.rnd(0.07, 0.15)] }, { kinds: ['bush', 'tuft', 'tuft'], leaf: ['#6f7a46', '#8a8450', '#55683c'] })
  k.foliage(70, () => { const x = k.rnd(-4, 0.5), s = k.pick([-1, 1]), z = river(x) + s * k.rnd(0.4, 0.62); return Math.hypot(x, z) > 4.1 || k.noise(x * 2, s * 5) < -0.05 || (s > 0 && Math.abs(x + 3.35) < 0.45) ? null : [x, z, 0.1, k.rnd(0.1, 0.2)] }, { kinds: ['bush', 'tuft', 'fern'], leaf: ['#5f7a42', '#7a8a4c', '#46683c'] })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 9; i++) { const x = k.rnd(0, 3.6); k.mist(x, k.rnd(0.5, 1.3), river(x), k.rnd(0.4, 0.8), 0.13) }
}
