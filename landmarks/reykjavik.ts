import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// Hallgrimskirkja from the north-west, looking up the shopping street that leads to it: basalt-column wings that step up to the tower,
// the long pale nave behind, coloured iron-clad houses in the snow. An active church, so sacred.
export const meta = { viewFrom: 312, height: 5.4, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.56, coarse: 1.6 }

// ---------- small tools shared by my files: few points, soft shading
const D = Math.PI / 180
/** A lumpy rounded mass with shared, smooth points: about 42 instead of the 240 of k.rock. */
const blob = (k: Kit, r: number, squash = 1, rough = 0.3, detail = 1): Geo => {
  const g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv')
  const w = mergeVertices(g, 1e-4), p = w.getAttribute('position'), o = k.rnd(90)
  for (let i = 0; i < p.count; i++) { const f = 1 + rough * k.noise((p.getX(i) / r) * 1.7 + o, (p.getY(i) / r) * 1.7, (p.getZ(i) / r) * 1.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f) }
  w.computeVertexNormals(); return w
}
/** Turned shape with smooth shading. */
const turn = (pts: P2[], seg = 8): Geo => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg)
const pipe = (r0: number, r1: number, h: number, seg = 5): Geo => new THREE.CylinderGeometry(r1, r0, h, seg, 1, true).translate(0, h / 2, 0)
/** Four walls without top or bottom. */
const walls = (w: number, h: number, d: number): Geo => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.getAttribute('position'), n = g.getAttribute('normal'), a: P3[] = []; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < 0.5) a.push([p.getX(i), p.getY(i) + h / 2, p.getZ(i)]); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); s.computeVertexNormals(); return s }
const pane = (w: number, h: number): Geo => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)
/** A street lantern in 60 points, with its light if power is given. */
const post = (k: Kit, x: number, z: number, y: number, h: number, power = 0, reach = 1.2, color = '#FFB24A') => {
  const c = { color: '#23262c', metal: 0.5 }
  k.add(pipe(0.014, 0.01, h, 4), c, { x, y, z }); k.add(k.box(0.05, 0.065, 0.05, 0), { color, emit: 0.9, anim: 'flicker' }, { x, y: y + h, z }); k.add(new THREE.ConeGeometry(0.045, 0.035, 4, 1, true).translate(0, 0.017, 0), c, { x, y: y + h + 0.065, z, ry: 0.785 })
  if (power) k.lamp(x, y + h + 0.03, z, { power, reach, color })
}
/** Rows of lit panes on a wall that faces +z at depth z. */
const panes = (k: Kit, w: number, y0: number, y1: number, z: number, cols: number, rows: number, pw: number, ph: number, o: { on?: number; color?: string[]; emit?: [number, number]; dark?: string } = {}) => {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = k.rnd() < (o.on ?? 0.7), x = (c + 0.5 - cols / 2) * (w / cols), y = rows > 1 ? lerp(y0, y1, r / (rows - 1)) : y0
    if (lit) k.add(pane(pw, ph), { color: k.pick(o.color ?? ['#FFC070', '#FFB24A', '#FFD493']), emit: k.rnd(...(o.emit ?? [0.3, 0.65])), anim: 'window' }, { x, y, z: z + 0.012 })
    else if (o.dark) k.add(pane(pw, ph), { color: o.dark, grain: 0.1 }, { x, y, z: z + 0.012 })
  }
}
/** A small house, ridge along x, front to +z. */
const house = (k: Kit, x: number, z: number, y: number, ry: number, w: number, h: number, d: number, wall: string, roof: string, o: { rh?: number; cols?: number; rows?: number; on?: number; snow?: string; back?: boolean } = {}) => k.in({ x, y, z, ry }, () => {
  const rh = o.rh ?? 0.5 * d, e = 0.02; k.add(walls(w, h, d), { color: wall, grain: 0.4, vary: 0.1 })
  const a: P3 = [-w / 2 - e, h - e, d / 2 + e], b: P3 = [w / 2 + e, h - e, d / 2 + e], c: P3 = [w / 2 + e, h + rh, 0], f: P3 = [-w / 2 - e, h + rh, 0], g: P3 = [w / 2 + e, h - e, -d / 2 - e], i: P3 = [-w / 2 - e, h - e, -d / 2 - e]
  k.add(k.soup([a, b, c, a, c, f, g, i, f, g, f, c]), { color: o.snow ?? roof, grain: 0.6, vary: 0.12 })
  k.add(k.soup([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + rh, 0], [-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + rh, 0]]), { color: wall, grain: 0.4 })
  const cols = o.cols ?? Math.max(1, Math.round(w / 0.13)), rows = o.rows ?? Math.max(1, Math.round(h / 0.16)), step = h / rows
  for (const s of o.back ? [0, Math.PI] : [0]) k.in({ ry: s }, () => panes(k, w * 0.92, step * 0.35, step * 0.35 + step * (rows - 1), d / 2, cols, rows, Math.min(0.05, (w / cols) * 0.45), step * 0.42, { on: o.on ?? 0.6 }))
})
/** Six-point bulb. */
const bulb = (r: number): Geo => { const g = new THREE.OctahedronGeometry(r, 0); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const w = mergeVertices(g, 1e-5); w.computeVertexNormals(); return w }
/** Fir in about 70 points; snow lies on the upper tiers. */
const fir = (k: Kit, x: number, z: number, y: number, s: number, snow = 0) => k.in({ x, y, z, s, ry: k.rnd(6), rz: k.rnd(-0.04, 0.04) }, () => {
  k.add(pipe(0.05, 0.04, 0.2, 4), { color: '#4a3526', grain: 0.8 }); const c = k.pick(['#1f4d38', '#25573c', '#1b4534'])
  for (let i = 0; i < 4; i++) { const r = 0.4 - i * 0.085; k.add(turn([[r * 0.55, 0.03], [r, 0], [r * 0.55, 0.2], [0.01, 0.46]], 7), { color: mix(c, '#c4d5e0', k.rnd() < snow ? k.rnd(0.35, 0.8) : 0), grain: 0.7, anim: 'sway' }, { y: 0.14 + i * 0.25, ry: i * 0.5 }) }
})
/** Leafless tree. */
const bareTree = (k: Kit, x: number, z: number, y: number, s: number, color = '#5d4836') => k.in({ x, y, z, s, ry: k.rnd(6) }, () => { const b = { color, grain: 0.6 }; k.add(pipe(0.05, 0.028, 0.5, 4), b); for (let i = 0; i < 7; i++) { const a = i * 0.9 + k.rnd(0.4), h = 0.42 + 0.05 * i; k.add(k.at(pipe(0.022, 0.006, k.rnd(0.35, 0.55), 3), { ry: a, rx: k.rnd(0.35, 0.8) }), b, { y: h - 0.05 }) } })
/** Small bulbs on a sagging wire: 6 points a bulb. */
const garland = (k: Kit, a: P3, b: P3, n: number, o: { colors?: string[]; sag?: number; size?: number } = {}) => {
  const sag = o.sag ?? 0.1, f = (t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)], c = o.colors ?? ['#FFD27A']
  for (let i = 0; i < 6; i++) k.add(k.at(new THREE.PlaneGeometry(1, 0.006), {}), '#1a1a1f', (() => { const p = f(i / 6), q = f((i + 1) / 6), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, ry: -Math.atan2(dz, dx), rz: Math.atan2(dy, L), sx: Math.hypot(L, dy) } })())
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n); k.add(bulb(o.size ?? 0.016), { color: c[i % c.length], emit: 0.9, anim: 'twinkle' }, { x: p[0], y: p[1] - 0.012, z: p[2] }) }
}
/** Snow lying on a slope from the ridge (a to b) towards the eaves (c to d), with an uneven lower edge. */
const snowPatch = (k: Kit, a: P3, b: P3, c: P3, d: P3, cover = 0.7, n = 4, color = '#d3dfe8') => {
  const l: P3[] = [], at = (u: number, v: number): P3 => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], u), lerp(c[i], d[i], u), v)) as P3, e = Array.from({ length: n + 1 }, () => Math.min(0.97, cover * k.rnd(0.72, 1.3)))
  for (let i = 0; i < n; i++) { const p = at(i / n, 0), q = at((i + 1) / n, 0), r = at((i + 1) / n, e[i + 1]), s = at(i / n, e[i]); l.push(p, s, r, p, r, q) }
  k.add(k.soup(l), { color, grain: 0.35, vary: 0.04 }, { y: 0.014 })
}

const SNOW = '#d3dfe8'
export function build(k: Kit) {
  k.push({ ry: Math.PI - meta.viewFrom * D }) // +z faces the viewer, down the street; +x is to the right (south-west)
  const stone = (v = 0.05): M => ({ color: k.pick(['#cfccc2', '#c8c5bb', '#d5d1c5']), grain: 0.42, vary: v }), flat = (g: Geo): Geo => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('normal'); h.computeVertexNormals(); return h }
  const TOP = 0.42, lane = (z: number) => 0.1 * Math.sin(z * 1.3)
  const H = (x: number, z: number) => 0.05 + (TOP - 0.05) * smooth(3.9, 1.5, Math.hypot(x * 0.9, (z + 0.6) * (z > -0.6 ? 1 : 0.85))) + 0.04 * k.noise(x * 1.5, z * 1.5) * smooth(0.6, 1.6, Math.abs(x))
  k.island({ rings: 27, height: H, grain: 0.55, color: (x, z) => {
    const s = 0.5 + 0.5 * k.noise(x * 2.3, z * 2.3) + 0.3 * k.noise(x * 7, z * 7), road = z > 1.0 && Math.abs(x - lane(z)) < 0.27, plaza = z > 0.3 && z < 1.75 && Math.abs(x) < 1.5
    return road ? mix('#5f6066', SNOW, 0.12 + 0.2 * s) : plaza ? mix('#8b867d', SNOW, 0.2 + 0.4 * s) : mix('#8fa0a8', SNOW, 0.35 + 0.6 * s)
  } })

  // ---------- the church
  k.in({ y: TOP - 0.03, z: 0.32 }, () => {
    /** Basalt column: six flat sides and a sloping cap. */
    const col = (x: number, z: number, r: number, h: number, cap = 0.16, m = stone()) => k.add(flat(turn([[r, 0], [r, h - cap], [r * 0.35, h]], 6)), m, { x, z, ry: 0.5236 })
    const hs = [3.02, 2.45, 2.0, 1.65, 1.36, 1.12, 0.91, 0.72, 0.56, 0.42]
    for (const s of [-1, 1]) hs.forEach((h, i) => { const x = s * (0.47 + i * 0.128), z = -0.02 - i * 0.022; col(x, z, 0.082, h); col(x + s * 0.05, z - 0.13, 0.082, h * 0.97 - 0.05) })
    for (const s of [-1, 1]) for (let i = 0; i < hs.length - 1; i++) k.add(k.box(0.13, hs[i + 1] - 0.05, 0.26, 0), stone(), { x: s * (0.53 + i * 0.128), z: -0.16 - i * 0.022 }) // solid behind the columns
    // tower shaft: ribs at the corners and up the middle
    k.add(walls(0.62, 3.85, 0.6), stone(0), { z: -0.2 })
    for (const s of [-1, 1]) { col(s * 0.33, 0.07, 0.09, 4.05, 0.22); col(s * 0.33, -0.48, 0.09, 4.05, 0.22); col(s * 0.2, 0.11, 0.062, 4.2, 0.16); col(s * 0.2, -0.52, 0.062, 4.2, 0.16); col(s * 0.36, -0.2, 0.08, 4.12, 0.18) }
    col(0, -0.52, 0.062, 4.2, 0.16); k.in({ y: 1.95 }, () => col(0, 0.115, 0.05, 1.0, 0.1))
    // the stepped crown
    k.add(walls(0.44, 0.5, 0.42), stone(0), { y: 3.85, z: -0.2 }); for (const s of [-1, 1]) for (const z of [-0.39, -0.01]) k.in({ y: 3.8 }, () => col(s * 0.2, z, 0.066, 0.68, 0.18))
    for (const s of [-1, 0, 1]) k.in({ y: 3.9 }, () => col(s * 0.085, 0.02, 0.05, 0.72 + (s ? 0 : 0.12), 0.14))
    k.in({ y: 4.3 }, () => { for (const [x, z] of [[-0.09, -0.11], [0.09, -0.11], [-0.09, -0.29], [0.09, -0.29]]) col(x, z, 0.065, 0.46, 0.16); col(0, -0.2, 0.085, 0.72, 0.3) })
    k.add(k.bar([0, 4.98, -0.2], [0, 5.32, -0.2], 0.014, 4), { color: '#d9d4c6', metal: 0.3 }); k.add(k.bar([-0.075, 5.2, -0.2], [0.075, 5.2, -0.2], 0.013, 4), { color: '#d9d4c6', metal: 0.3 })
    // belfry slots, clock, great window, door
    for (const [ry, dz, dx] of [[0, 0.1, 0], [1.5708, 0, 0.34], [-1.5708, 0, -0.34]] as number[][]) k.in({ x: dx, z: ry ? -0.2 : dz, ry }, () => { for (const x of ry ? [-0.09, 0.09] : [-0.1, 0.1]) k.add(k.extrude(k.archPoints(x, 3.28, 0.075, 0.46, 4, 0.8), 0.01), { color: '#FFC070', emit: 0.42 }, { z: 0.02 }) })
    k.add(new THREE.CircleGeometry(0.12, 16), { color: '#FFE8BE', emit: 0.55 }, { y: 3.09, z: 0.185 }); k.add(k.bar([0, 3.09, 0.195], [0, 3.17, 0.195], 0.007, 3), '#2a2620'); k.add(k.bar([0, 3.09, 0.195], [0.06, 3.07, 0.195], 0.007, 3), '#2a2620')
    k.add(k.extrude([[-0.15, 0], [0.15, 0], [0.15, 1.5], [0, 1.9], [-0.15, 1.5]], 0.08, [k.archPoints(0, 0.62, 0.17, 1.0, 5, 1.2), k.archPoints(0, 0.0001, 0.2, 0.44, 5, 0.8)]), stone(0), { z: 0.15 })
    k.add(k.extrude(k.archPoints(0, 0.6, 0.18, 1.03, 5, 1.2), 0.01), { color: '#FFC46E', emit: 0.62 }, { z: 0.13 }); for (const x of [-0.03, 0.03]) k.add(k.box(0.01, 0.95, 0.01, 0), stone(0), { x, y: 0.62, z: 0.15 }); for (let i = 0; i < 5; i++) k.add(k.box(0.17, 0.01, 0.01, 0), stone(0), { y: 0.75 + i * 0.17, z: 0.15 })
    k.add(k.extrude(k.archPoints(0, 0, 0.2, 0.44, 5, 0.8), 0.01), { color: '#a8582e', emit: 0.12, grain: 0.3 }, { z: 0.125 })
    for (let i = 0; i < 3; i++) k.add(k.box(0.7 + i * 0.16, 0.05, 0.2 + i * 0.1, 0), { color: '#a8a59c', grain: 0.6 }, { y: 0.06 - i * 0.045, z: 0.28 + i * 0.05 })
    // nave: tall narrow windows between fins, steep pale roof under snow, round choir at the far end
    k.in({ z: -1.72 }, () => {
      const w = 1.2, h = 1.35, L = 2.3, rh = 0.62; k.add(walls(w, h, L), stone(0)); k.in({ ry: Math.PI / 2 }, () => { k.add(k.gable(L, rh, w + 0.1), { color: '#a9aaa6', grain: 0.4 }, { y: h }); snowPatch(k, [-L / 2, h + rh, 0], [L / 2, h + rh, 0], [-L / 2, h, w / 2 + 0.05], [L / 2, h, w / 2 + 0.05], 0.7, 7); snowPatch(k, [L / 2, h + rh, 0], [-L / 2, h + rh, 0], [L / 2, h, -w / 2 - 0.05], [-L / 2, h, -w / 2 - 0.05], 0.7, 7) })
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -L / 2 + 0.16 + i * 0.285; k.add(k.frustum(0.13, 0.05, 0.05, 0.05, h + 0.12), stone(), { x: s * (w / 2 + 0.03), z: z + 0.14 }); k.in({ x: s * (w / 2), z, ry: s * 1.5708 }, () => k.add(k.extrude(k.archPoints(0, 0.22, 0.1, 0.92, 4, 1.4), 0.01), { color: '#FFC27A', emit: k.rnd(0.4, 0.5) }, { z: 0.004 })) }
      k.add(flat(turn([[0.62, 0], [0.62, 1.2]], 10)), stone(0), { z: -L / 2 - 0.05 }); k.add(turn([[0.66, 0], [0.6, 0.2], [0.42, 0.46], [0.16, 0.63], [0, 0.66]], 12), { color: SNOW, grain: 0.35 }, { y: 1.2, z: -L / 2 - 0.05 })
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.42; k.in({ x: Math.sin(a) * 0.61, z: -L / 2 - 0.05 + Math.cos(a) * 0.61, ry: a }, () => k.add(k.extrude(k.archPoints(0, 0.25, 0.1, 0.8, 4, 1.4), 0.01), { color: '#FFC27A', emit: 0.45 }, { z: 0.005 })) }
    })
  })
  // the explorer's statue on its prow-shaped plinth
  k.in({ z: 1.32, y: H(0, 1.32) - 0.02 }, () => { k.add(k.hull([[-0.1, 0, -0.1], [0.1, 0, -0.1], [0, 0, 0.2], [-0.06, 0.34, -0.07], [0.06, 0.34, -0.07], [0, 0.34, 0.13]]), { color: '#a08d84', grain: 0.7 }); k.add(turn([[0.05, 0], [0.045, 0.1], [0.055, 0.2], [0.02, 0.25], [0.028, 0.29], [0, 0.32]], 6), { color: '#6f8f7d', metal: 0.4, grain: 0.4 }, { y: 0.34 }); k.add(k.bar([0.06, 0.34, 0], [0.07, 0.6, 0.02], 0.009, 3), { color: '#6f8f7d', metal: 0.4 }) })

  // ---------- coloured houses in corrugated iron, white window frames, snow on the roofs
  const WALL = ['#b8453c', '#d9a441', '#3f7a8c', '#4c8a62', '#d8d2c2', '#c96f3f', '#5b7fb0', '#a8505a', '#e0c67a'], ROOF = ['#a83a34', '#3d6f96', '#3c7d5a', '#b5472f', '#5a6470', '#c0492f']
  const home = (x: number, z: number, ry: number, w: number, h: number, d: number, i: number, gable = false) => k.in({ x, z, y: H(x, z) - 0.04, ry }, () => {
    const wall = WALL[i % WALL.length], roof = ROOF[(i * 5 + 1) % ROOF.length], rh = (gable ? w : d) * 0.52, front = d / 2 + 0.012, white = '#d9dcd8'
    k.add(k.box(w + 0.03, 0.07, d + 0.03, 0), { color: '#6d6f73', grain: 0.6 }); k.add(walls(w, h, d), { color: wall, grain: 0.28 })
    k.in(gable ? { ry: Math.PI / 2 } : {}, () => { const a = gable ? d : w, b = gable ? w : d, e = 0.04, A: P3 = [-a / 2 - e, h - 0.03, b / 2 + e], B: P3 = [a / 2 + e, h - 0.03, b / 2 + e], C: P3 = [a / 2 + e, h - 0.03, -b / 2 - e], F: P3 = [-a / 2 - e, h - 0.03, -b / 2 - e], R: P3 = [a / 2 + e, h + rh, 0], L: P3 = [-a / 2 - e, h + rh, 0]
      k.add(k.soup([A, B, R, A, R, L, C, F, L, C, L, R]), { color: roof, grain: 0.35 }); k.add(k.soup([[a / 2, h, b / 2], [a / 2, h, -b / 2], [a / 2, h + rh, 0], [-a / 2, h, -b / 2], [-a / 2, h, b / 2], [-a / 2, h + rh, 0]]), { color: wall, grain: 0.28 })
      snowPatch(k, L, R, A, B, k.rnd(0.35, 0.7)); snowPatch(k, R, L, C, F, k.rnd(0.35, 0.7), 3) })
    const cols = w > 0.6 ? 4 : 3, fl = h > 0.42 ? 2 : 1, win = (px: number, py: number) => { k.add(pane(0.095, 0.125), white, { x: px, y: py - 0.012, z: front - 0.004 }); k.add(pane(0.068, 0.1), { color: k.pick(['#FFC070', '#FFB24A', '#FFD493']), emit: k.rnd(0.35, 0.72), anim: 'window' }, { x: px, y: py, z: front }) }
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { const px = (c + 0.5 - cols / 2) * ((w * 0.92) / cols); if (f === 0 && c === (i % cols)) { k.add(pane(0.1, 0.19), white, { x: px, y: 0.07, z: front - 0.004 }); k.add(pane(0.074, 0.17), { color: k.pick(['#7a3a2c', '#2f4a5a', '#3a5a44']) }, { x: px, y: 0.07, z: front }) } else if (k.rnd() < 0.85) win(px, 0.12 + f * 0.22) }
    if (gable) win(0, h + rh * 0.22)
    k.add(walls(0.07, 0.16, 0.07), '#8b8680', { x: w * 0.22, y: h + rh * 0.62 })
  })
  let i = 0
  for (const s of [-1, 1]) for (const [z, off] of [[1.72, 0.78], [2.42, 0.74], [3.1, 0.72]]) home(s * off + lane(z), z, -s * 1.25, 0.6, z > 3 ? 0.36 : 0.5, 0.48, i++ + (s > 0 ? 4 : 0), i % 2 === 0)
  for (const s of [-1, 1]) for (const [x, z, r] of [[1.55, 1.75, 0.5], [2.2, 1.35, 0.6], [1.62, 2.6, 0.45], [2.35, 2.1, 0.6], [2.98, 1.55, 0.7], [2.15, 0.55, 0.9], [2.9, 0.7, 0.8], [2.05, -0.3, 1.2], [2.85, -0.25, 1.1], [3.5, 0.45, 0.8], [2.35, -1.15, 1.4], [3.1, -1.15, 1.3], [1.95, -1.95, 1.9], [2.7, -2.05, 1.8], [3.55, -0.6, 1.2]]) home(s * (x + k.rnd(-0.07, 0.07)), z + k.rnd(-0.06, 0.06), s * r + k.rnd(-0.12, 0.12) - (z > 1 ? s * 0.55 : 0), k.rnd(0.5, 0.68), k.pick([0.3, 0.46, 0.48]), 0.44, i++, k.rnd() < 0.45)
  for (const [x, z, a] of [[-1.05, -2.95, 2.8], [-0.3, -3.35, 3.1], [0.55, -3.3, 3.3], [1.25, -2.9, 3.5]]) home(x, z, a, 0.6, 0.4, 0.44, i++)
  // small birches and firs in the gardens
  for (const [x, z, s] of [[-1.3, 0.85, 0.62], [1.32, 0.88, 0.62], [-1.75, 0.95, 0.5], [1.78, 0.5, 0.5], [-2.55, -0.65, 0.55], [2.5, 0.12, 0.55], [-3.3, 1.1, 0.55], [3.35, 1.2, 0.55], [-1.5, -0.6, 0.55], [1.5, -0.7, 0.55], [-1.55, -1.6, 0.6], [1.5, -1.5, 0.6]]) (k.rnd() < 0.55 ? fir(k, x, z, H(x, z) - 0.03, s, 0.6) : bareTree(k, x, z, H(x, z) - 0.03, s * 1.2, '#7d746b'))
  // the street: lanterns, light chains from house to house, evening walkers
  for (const [x, z] of [[-0.42, 2.05], [0.46, 2.08], [-0.4, 2.76], [0.46, 2.8], [-0.95, 1.15], [0.95, 1.15], [-0.4, 3.5], [0.42, 3.52]]) post(k, x, z, H(x, z) - 0.02, 0.34, 0.95, 1.15)
  for (const z of [1.75, 2.42, 3.1]) garland(k, [-0.52 + lane(z), H(0, z) + 0.56, z], [0.52 + lane(z), H(0, z) + 0.56, z], 9, { sag: 0.09, colors: ['#FFD27A', '#ff8a5a', '#FFE3B0', '#8fd0ff'] })
  for (const [x, z, a] of [[-0.12, 2.6, 0], [-0.02, 2.62, 0.2], [0.2, 1.75, 3], [-0.55, 1.4, 2.4], [0.16, 3.3, 3.3]]) k.figure(x, z, { y: H(x, z), s: 0.68, ry: a })

  // ---------- light: floods at the foot of the columns, the crown left to the moon
  for (const s of [-1, 1]) for (const [x, p, r] of [[0.28, 2.6, 1.15], [0.72, 2.3, 0.9], [1.12, 1.7, 0.7], [1.52, 1.2, 0.55]]) k.lamp(s * x, TOP + 0.1, 0.85 - x * 0.1, { power: p, reach: r, color: '#FFBE74' })
  for (const s of [-1, 1]) { k.lamp(s * 0.2, TOP + 2.35, 0.68, { power: 1.0, reach: 0.7, color: '#FFC98A' }); k.lamp(s * 0.75, TOP + 2.6, 0.12, { power: 0.8, reach: 0.6, color: '#FFC98A' }); for (const z of [-0.6, -1.4, -2.2]) k.lamp(s * 0.98, TOP + 0.15, z, { power: 1.5, reach: 0.7, color: '#FFB765' }) }
  k.lamp(0, TOP + 3.95, 0.55, { power: 0.45, reach: 0.4, color: '#FFD9A8' }); k.lamp(0, TOP + 0.15, -3.0, { power: 1.4, reach: 0.7 }); k.lamp(0, TOP + 0.22, 0.6, { power: 0.8, reach: 0.4 })
  for (const s of [-1, 1]) for (const [x, z] of [[1.72, 1.2], [1.9, 2.25], [2.5, 1.7], [1.75, 0.2], [2.5, 0.35], [2.45, -0.7], [3.2, 0.1], [2.0, -1.5], [1.2, 2.2], [3.2, 1.1]]) k.lamp(s * x, H(x, z) + 0.2, z, { power: 0.75, reach: 0.6, color: '#FFAE58' })
  for (let j = 0; j < 26; j++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18, '#b4cbdc') }
  for (let j = 0; j < 8; j++) k.mist(k.rnd(-3, 3), k.rnd(0.6, 0.9), k.rnd(-2.5, 0), k.rnd(0.5, 0.9), 0.06, '#c4d4e0')
}
