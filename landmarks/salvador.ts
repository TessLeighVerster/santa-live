import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// The Lacerda Elevator from the south-south-west: the tall Art Deco tower stands in the lower town by the bay (west, left),
// its bridge crosses to the old upper town on the escarpment (east, right). Built straight in compass space: +x east, +z south.
export const meta = { viewFrom: 214, height: 4.9, radius: 4.5 }
export const bakeOptions = { fine: 0.62, coarse: 1.6 }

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
/** Palm in about 110 points: curved trunk, drooping folded fronds. */
const palm = (k: Kit, x: number, z: number, y: number, s: number, o: { leaf?: string[]; n?: number } = {}) => k.in({ x, y, z, s, ry: k.rnd(6.28) }, () => {
  const lean = k.rnd(0.12, 0.36), h = k.rnd(1.25, 1.6), tr = (t: number): P3 => [lean * t * t, h * t, 0], c = k.pick(o.leaf ?? ['#2f6b3a', '#3b7d41', '#2a6040'])
  const P: number[] = [], I: number[] = [], seg = 4; for (let i = 0; i <= seg; i++) { const [cx, cy] = tr(i / seg), r = lerp(0.055, 0.03, i / seg); for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283; P.push(cx + Math.cos(a) * r, cy, Math.sin(a) * r); if (i < seg) { const p = i * 5 + j, q = i * 5 + ((j + 1) % 5); I.push(p, p + 5, q, q, p + 5, q + 5) } } }
  const mk = (p: number[], ix: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g }
  k.add(mk(P, I), { color: '#7a6248', grain: 0.8 }); const top = tr(1), n = o.n ?? 9
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k.rnd(0.4), d = k.rnd(0.55, 0.78), lift = i % 3 === 0 ? k.rnd(0.3, 0.45) : k.rnd(0.05, 0.25), p: number[] = [], ix: number[] = [], m = 4, ca = Math.cos(a), sa = Math.sin(a)
    for (let j = 0; j <= m; j++) { const t = j / m, u = d * t, yy = top[1] + lift * Math.sin(t * 2.3) - 0.62 * t * t * d, w = 0.1 * Math.sin(Math.PI * (0.1 + 0.88 * t)); for (const e of [-1, 0, 1]) p.push(top[0] + ca * u - sa * w * e, yy - Math.abs(e) * w * 0.7, sa * u + ca * w * e); if (j < m) for (const e of [0, 1]) { const q = j * 3 + e; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3) } }
    k.add(mk(p, ix), { color: c, anim: 'sway', grain: 0.25, vary: 0.14 })
  }
})
/** Round-crowned tree in about 190 points. */
const roundTree = (k: Kit, x: number, z: number, y: number, s: number, leaf: string[], o: { h?: number; n?: number; spread?: number; squash?: number } = {}) => k.in({ x, y, z, s, ry: k.rnd(6.28) }, () => {
  const h = o.h ?? 0.55, n = o.n ?? 4, q = o.spread ?? 0.22; k.add(pipe(0.055, 0.035, h, 5), { color: '#4a3526', grain: 0.8 })
  for (let i = 0; i < n; i++) { const a = i * (6.283 / Math.max(1, n - 1)), r = i ? q : 0; k.add(blob(k, k.rnd(0.23, 0.31), o.squash ?? 0.85, 0.5), { color: k.pick(leaf), grain: 0.8, anim: 'sway', vary: 0.12 }, { x: Math.cos(a) * r, y: h + 0.12 + (i ? 0 : 0.14) + k.rnd(0.06), z: Math.sin(a) * r }) }
})
/** A rib on a wall facing +z: front and two sides only, 12 points. */
const rib = (w: number, h: number, d: number): Geo => { const a: P3[] = [], q = (p: P3, r: P3, s: P3, t: P3) => a.push(p, r, s, p, s, t), x = w / 2; q([-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]); q([x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]); q([-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); g.computeVertexNormals(); return g }

export function build(k: Kit) {
  const cream = (v = 0.03): M => ({ color: '#ddd0b2', grain: 0.35, vary: v }), TOP = 3.05
  const PASTEL = ['#e6b450', '#dd7d62', '#7fb4c6', '#93c0a0', '#e3a39d', '#ecd6a4', '#c58db4', '#66a3b5', '#e8c987', '#d9925a', '#a9c6b8']
  const edge = (z: number) => 0.98 + 0.5 * Math.max(0, -z - 0.9) + 0.14 * Math.sin(z * 1.9) + 0.25 * Math.max(0, z - 1.6)
  const H = (x: number, z: number) => {
    const r = Math.hypot(x, z), n = k.fbm(x * 1.4 + 2, z * 1.4, 3), c = x - edge(z) + 0.16 * n
    const up = 0.38 * smooth(-0.86, -0.6, c) + 0.62 * smooth(-0.14, 0.2, c), plate = TOP * lerp(1, smooth(4.35, 2.9, r + 0.2 * n), 1)
    return lerp(-0.13, 0.09 + up * Math.max(0, plate - 0.05), smooth(-2.05, -1.95, x + 0.05 * Math.sin(z * 2)))
  }
  k.island({ rings: 28, height: H, grain: 0.8, moss: 0.5, color: (x, z, y, steep) => {
    if (y < 0.3) return x < -1.85 ? '#8b7f6c' : mix('#8f8472', '#aa9c84', 0.5 + 0.5 * k.noise(x * 5, z * 5))
    if (y > TOP - 0.1 && steep < 0.5) return mix('#8d7d68', '#a3927a', 0.5 + 0.5 * k.noise(x * 4, z * 4))
    return mix(mix('#2f5a33', '#4d7a3e', 0.5 + 0.5 * k.noise(x * 2.6, z * 2.6 + y)), '#8b6a4c', smooth(0.25, 0.6, k.noise(x * 2 + 9, z * 2 + y * 1.4)))
  } })
  k.water(k.sea(4.42, 0.03, 32), { color: '#0c4656', foam: 0.08 })
  // quay wall
  for (let i = 0; i < 14; i++) { const a = -3.5 + i * 0.49; if (Math.hypot(1.98, a + 0.25) < 4.0) k.add(walls(0.1, 0.24, 0.5), { color: '#a0937d', grain: 0.8 }, { x: -1.97 - 0.05 * Math.sin((a + 0.25) * 2), z: a + 0.25, y: -0.1 }), k.add(new THREE.PlaneGeometry(0.1, 0.5).rotateX(-Math.PI / 2), { color: '#b5a68c', grain: 0.6 }, { x: -1.97 - 0.05 * Math.sin((a + 0.25) * 2), z: a + 0.25, y: 0.14 }) }

  // ---------- the elevator
  const ribs = (w: number, d: number, y0: number, y1: number, n: number, m: number, t: number, proud: number) => { // vertical Art Deco ribs on all four sides
    for (const [ry, len, off, c] of [[0, w, d / 2, n], [Math.PI, w, d / 2, n], [Math.PI / 2, d, w / 2, m], [-Math.PI / 2, d, w / 2, m]]) k.in({ ry }, () => { for (let i = 0; i <= c; i++) { const big = i === 0 || i === c; k.add(rib(big ? t * 1.7 : t, y1 - y0, proud), cream(), { x: (i / c - 0.5) * (len - t), y: y0, z: off }) } })
  }
  const slots = (w: number, d: number, y0: number, y1: number, n: number, m: number, rows: number, on: number) => { for (const [ry, len, off, c] of [[0, w, d / 2, n], [Math.PI, w, d / 2, n], [Math.PI / 2, d, w / 2, m], [-Math.PI / 2, d, w / 2, m]]) k.in({ ry }, () => { const cw = len / c; for (let i = 0; i < c; i++) { k.add(pane(cw * 0.62, y1 - y0), { color: '#4a4338', grain: 0.2 }, { x: (i + 0.5 - c / 2) * cw, y: y0, z: off + 0.006 }); const h = (y1 - y0) / rows; for (let r = 0; r < rows; r++) if (k.rnd() < on) k.add(pane(cw * 0.5, h * 0.62), { color: k.pick(['#FFC070', '#FFD493', '#FFB24A']), emit: k.rnd(0.35, 0.65), anim: 'window' }, { x: (i + 0.5 - c / 2) * cw, y: y0 + r * h + h * 0.2, z: off + 0.012 }) } }) }
  k.in({ x: -0.62, z: 0 }, () => {
    // station at the foot
    k.add(walls(1.2, 0.5, 1.15), cream()); k.add(k.box(1.3, 0.06, 1.25, 0), cream(), { y: 0.5 }); k.add(k.box(1.0, 0.12, 0.95, 0), cream(), { y: 0.56 })
    for (const [ry, off, n] of [[0, 0.58, 4], [-Math.PI / 2, 0.605, 4], [Math.PI / 2, 0.605, 4]]) k.in({ ry }, () => { for (let i = 0; i < n; i++) k.add(k.extrude(k.archPoints((i - 1.5) * 0.26, 0.08, 0.17, 0.34, 5), 0.01), { color: '#FFB95C', emit: 0.5 }, { z: off }) })
    // shaft
    const w = 0.6, d = 0.7; k.add(walls(w, 3.65, d), cream(0), { y: 0.6 }); slots(w - 0.1, d + 0.0, 0.85, 3.05, 3, 3, 15, 0.42); ribs(w, d, 0.62, 3.2, 3, 3, 0.065, 0.045)
    // bridge level and stepped crown
    k.add(k.frustum(w + 0.02, d + 0.02, w + 0.24, d + 0.24, 0.12), cream(0), { y: 3.06 }); k.add(k.box(w + 0.24, 0.52, d + 0.24, 0), cream(0), { y: 3.18 }); for (const y of [3.16, 3.68]) k.add(k.box(w + 0.3, 0.05, d + 0.3, 0), cream(0), { y })
    for (const [ry, off, len] of [[0, d / 2 + 0.12, w + 0.16], [Math.PI, d / 2 + 0.12, w + 0.16], [-Math.PI / 2, w / 2 + 0.12, d + 0.16]]) k.in({ ry }, () => panes(k, len, 3.32, 3.32, off, 7, 1, 0.075, 0.25, { on: 1, emit: [0.5, 0.7] }))
    k.add(walls(w - 0.06, 0.62, d - 0.06), cream(0), { y: 3.7 }); slots(w - 0.14, d - 0.06, 3.8, 4.22, 3, 3, 2, 0.75); ribs(w - 0.06, d - 0.06, 3.7, 4.38, 3, 3, 0.06, 0.04)
    k.add(k.box(w - 0.02, 0.05, d - 0.02, 0), cream(0), { y: 4.3 }); k.add(k.box(w - 0.18, 0.2, d - 0.18, 0), cream(0), { y: 4.35 }); k.add(k.box(w - 0.32, 0.18, d - 0.32, 0), cream(0), { y: 4.55 }); k.add(k.bar([0, 4.7, 0], [0, 5.12, 0], 0.012, 4), { color: '#b9b2a2', metal: 0.5 }); k.add(bulb(0.035), { color: '#ff6a4a', emit: 1, anim: 'beacon' }, { y: 5.13 })
  })
  // the bridge, with its long band of lit windows, and the second tower that stands on the cliff
  k.in({ x: 0.41, z: 0, y: 3.2 }, () => {
    const L = 1.28, b = 0.44; k.add(k.box(L, 0.46, b, 0), cream(0)); k.add(k.box(L + 0.02, 0.05, b + 0.1, 0), cream(0), { y: 0.45 }); k.add(k.box(L + 0.02, 0.045, b + 0.08, 0), cream(0), { y: 0.02 })
    for (const ry of [0, Math.PI]) k.in({ ry }, () => { panes(k, L * 0.96, 0.15, 0.15, b / 2, 11, 1, 0.082, 0.22, { on: 1, emit: [0.5, 0.72] }); for (let i = 0; i <= 11; i++) k.add(rib(0.024, 0.36, 0.03), cream(), { x: (i / 11 - 0.5) * L * 0.96, y: 0.07, z: b / 2 }) })
    k.add(k.extrude([[-L / 2, 0], [-L / 2, -0.34], [-L / 2 + 0.12, -0.16], [-0.2, -0.05], [0.2, -0.05], [L / 2 - 0.12, -0.16], [L / 2, -0.34], [L / 2, 0]], 0.34), cream(0), { y: 0.03 })
  })
  k.in({ x: 1.22, z: 0 }, () => { const w = 0.5, d = 0.62; k.add(walls(w, 3.0, d), cream(0), { y: 1.0 }); ribs(w, d, 1.0, 3.95, 2, 3, 0.06, 0.04); slots(w - 0.1, d, 1.5, 3.05, 2, 3, 9, 0.35); slots(w - 0.1, d, 3.3, 3.8, 2, 3, 2, 0.9); k.add(k.box(w + 0.1, 0.05, d + 0.1, 0), cream(0), { y: 3.95 }); k.add(k.box(w - 0.12, 0.14, d - 0.12, 0), cream(0), { y: 4.0 }) })

  // ---------- pastel town houses: tall white-framed windows, tiled roofs
  const placed: [number, number, number][] = [[-0.62, 0, 0.95], [0.4, 0, 0.45], [1.22, 0, 0.42]]
  const sobrado = (x: number, z: number, y: number, ry: number, w: number, fl: number, d: number, o: { c?: string; lamp?: number; plain?: boolean } = {}) => k.in({ x, z, y, ry }, () => {
    const fh = 0.2, h = fl * fh + 0.03, wall = o.c ?? k.pick(PASTEL), cols = Math.max(2, Math.round(w / 0.14)), rh = 0.13, e = 0.03
    k.add(walls(w, h + 0.35, d), { color: wall, grain: 0.35, vary: 0.1 }, { y: -0.35 }); k.add(k.frustum(w + 2 * e, d + 2 * e, w * 0.62, 0.02, rh), { color: k.pick(['#a8553a', '#b5623f', '#96482f']), grain: 0.75 }, { y: h }); k.add(k.box(w + 0.02, 0.025, d + 0.02, 0), '#e2dccb', { y: h - 0.02 })
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { const px = (c + 0.5 - cols / 2) * ((w * 0.94) / cols), py = f * fh + 0.035, door = f === 0 && c % 2 === 0; if (!o.plain) k.add(pane(0.084, 0.145), '#e2dccb', { x: px, y: py - 0.008, z: d / 2 + 0.006 }); if (k.rnd() < (door ? 0.45 : 0.72)) k.add(pane(0.056, 0.122), { color: k.pick(['#FFC070', '#FFB24A', '#FFD493']), emit: k.rnd(0.32, 0.68), anim: 'window' }, { x: px, y: py, z: d / 2 + 0.012 }); else k.add(pane(0.056, 0.122), k.pick(['#2f5b57', '#6a3b2a', '#2d4766']), { x: px, y: py, z: d / 2 + 0.012 }) }
    if (o.lamp) k.lamp(0, 0.2, d / 2 + 0.2, { power: o.lamp, reach: 0.55, color: '#FFB24A' }); placed.push([x, z, Math.max(w, d) * 0.62])
  })
  // along the edge of the upper town, looking over the bay
  for (const [z, w, f] of [[1.02, 0.42, 3], [1.46, 0.4, 2], [1.9, 0.42, 3], [2.34, 0.4, 2], [-1.35, 0.42, 3], [-1.8, 0.42, 2], [-2.25, 0.4, 3]]) sobrado(edge(z) + 0.42, z, H(edge(z) + 0.42, z) - 0.02, -Math.PI / 2 + (z < -1 ? 0.42 : 0.12), w, f, 0.36, { lamp: 0.6 })
  // half way up, on the terrace of the old hill road
  for (const z of [-2.7, -2.25, -1.8, -1.35, -0.85, 0.72, 1.12, 1.52, 1.94, 2.36, 2.8]) sobrado(edge(z) - 0.34, z, H(edge(z) - 0.34, z) - 0.02, -Math.PI / 2 + 0.55, k.rnd(0.32, 0.4), k.pick([2, 3, 2]), 0.32, { lamp: 0.75 })
  // governor's palace with its dome, next to the end of the bridge
  k.in({ x: 1.95, z: 0.52, y: TOP - 0.03, ry: -0.35 }, () => { const m = { color: '#e4dac4', grain: 0.35 }; k.add(walls(0.95, 0.62, 0.6), m); k.add(k.box(1.02, 0.05, 0.67, 0), m, { y: 0.6 }); for (const ry of [0, -Math.PI / 2]) k.in({ ry }, () => panes(k, ry ? 0.5 : 0.86, 0.1, 0.36, ry ? 0.475 : 0.3, ry ? 4 : 7, 2, 0.06, 0.16, { on: 0.85, dark: '#574a3a' })); k.add(pipe(0.24, 0.24, 0.16, 10), m, { y: 0.65 }); k.add(turn([[0.26, 0], [0.24, 0.1], [0.16, 0.21], [0.05, 0.27], [0.045, 0.36], [0.01, 0.42], [0, 0.52]], 12), { color: '#8fae9c', grain: 0.4, metal: 0.2 }, { y: 0.81 }); for (let i = 0; i < 8; i++) k.in({ ry: i * 0.785 }, () => k.add(pane(0.05, 0.09), { color: '#FFD08A', emit: 0.6 }, { z: 0.245, y: 0.69 })); placed.push([1.95, 0.52, 0.75]) })
  // colonial church with two bell towers, a little further back
  k.in({ x: 2.25, z: -0.75, y: TOP - 0.05, ry: -0.75 }, () => { const m = { color: '#e0dccf', grain: 0.35 }, st = { color: '#a5937a', grain: 0.6 }; k.add(walls(0.52, 0.66, 0.9), m, { z: -0.4 }); k.add(k.gable(0.95, 0.24, 0.58), { color: '#a8553a', grain: 0.7 }, { y: 0.66, z: -0.4, ry: Math.PI / 2 }); k.add(k.extrude([[-0.27, 0], [0.27, 0], [0.27, 0.72], [0.17, 0.78], [0.12, 0.92], [0, 1.02], [-0.12, 0.92], [-0.17, 0.78], [-0.27, 0.72]], 0.06), m, { z: 0.06 }); for (const s of [-1, 1]) k.in({ x: s * 0.37, z: -0.02 }, () => { k.add(walls(0.21, 1.0, 0.21), m); k.add(k.box(0.25, 0.03, 0.25, 0), st, { y: 0.7 }); k.add(k.box(0.25, 0.03, 0.25, 0), st, { y: 1.0 }); k.add(turn([[0.13, 0], [0.12, 0.08], [0.05, 0.19], [0.02, 0.24], [0, 0.36]], 8), { color: '#7fa7b8', grain: 0.4 }, { y: 1.03 }); for (const ry of [0, -Math.PI / 2, Math.PI / 2]) k.in({ ry }, () => k.add(k.extrude(k.archPoints(0, 0.76, 0.09, 0.2, 5), 0.01), { color: '#FFC070', emit: 0.5 }, { z: 0.106 })) }); k.add(k.extrude(k.archPoints(0, 0, 0.13, 0.26, 5), 0.01), { color: '#FFB24A', emit: 0.45 }, { z: 0.095 }); for (const x of [-0.15, 0, 0.15]) k.add(pane(0.06, 0.12), { color: '#FFC070', emit: 0.5 }, { x, y: 0.42, z: 0.097 }); placed.push([2.25, -0.75, 0.75]) })
  // more houses on the plateau, then down the slope
  let made = 0; for (let i = 0; i < 1400 && made < 34; i++) {
    const x = k.rnd(-0.1, 3.5), z = k.rnd(-3.3, 3.6), y = H(x, z), e = 0.12, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), g = Math.hypot(gx, gz)
    if (Math.hypot(x, z) > 3.95 || y < 0.05 || g > 1.5 || (Math.abs(z) < 0.75 && x < 1.5)) continue; if (placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] * 0.62 + 0.21)) continue
    const ry = g > 0.4 ? Math.atan2(-gx, -gz) : k.pick([-0.3, -0.2, -1.4]), dw = k.rnd(0.3, 0.42); sobrado(x, z, y - (g > 0.4 ? 0.0 : 0.03), ry + k.rnd(-0.12, 0.12), dw, y > 2.5 ? k.pick([2, 3]) : k.pick([1, 2, 2]), 0.3, { lamp: made % 4 === 0 ? 0.8 : 0, plain: made % 3 > 0 }); made++
  }

  // ---------- the lower town: old customs-house market, square, quay
  k.in({ x: -1.4, z: 0.95, y: 0.08, ry: 0.0 }, () => {
    const m = { color: '#e2bd6c', grain: 0.4 }, wh = { color: '#e6dfcd', grain: 0.3 }; k.add(walls(0.78, 0.46, 0.95), m); k.add(k.box(0.86, 0.04, 1.03, 0), wh, { y: 0.45 }); k.add(k.frustum(0.86, 1.03, 0.3, 0.5, 0.2), { color: '#a8553a', grain: 0.75 }, { y: 0.49 }); k.add(k.box(0.28, 0.09, 0.44, 0), wh, { y: 0.68 }); k.add(k.frustum(0.34, 0.5, 0.05, 0.25, 0.1), { color: '#a8553a', grain: 0.75 }, { y: 0.77 })
    for (const [ry, off, n, w] of [[0, 0.476, 4, 0.74], [-Math.PI / 2, 0.391, 5, 0.9], [Math.PI / 2, 0.391, 5, 0.9], [Math.PI, 0.476, 4, 0.74]]) k.in({ ry }, () => { for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * (w / n); k.add(k.extrude(k.archPoints(x, 0.02, 0.13, 0.25, 5), 0.006), wh, { z: off }); k.add(k.extrude(k.archPoints(x, 0.02, 0.095, 0.225, 5), 0.008), { color: '#FFB24A', emit: 0.5 }, { z: off + 0.004 }); k.add(pane(0.07, 0.09), { color: '#FFC070', emit: k.rnd(0.3, 0.6), anim: 'window' }, { x, y: 0.31, z: off + 0.008 }) } })
  })
  for (const [x, z, s] of [[-1.68, 2.15, 0.55], [-1.7, 2.65, 0.6], [-1.72, 0.12, 0.62], [-1.7, -0.45, 0.58], [-1.68, -1.0, 0.62], [-1.66, -1.65, 0.55], [-0.75, 1.35, 0.6], [-0.35, 1.9, 0.55], [-0.45, 3.2, 0.55], [2.75, 0.2, 0.42], [1.75, -0.25, 0.4]]) palm(k, x, z, H(x, z) - 0.02, s)
  for (const [x, z] of [[-1.78, 1.92], [-1.78, 2.95], [-1.78, 0.35], [-1.78, -0.75], [-0.72, 1.0], [-0.15, 1.45], [-0.95, 2.05], [-0.6, 2.85], [-0.4, -1.2], [-1.2, -1.4]]) post(k, x, z, 0.08, 0.34, 0.95, 1.1)
  garland(k, [-0.72, 0.44, 1.0], [-0.95, 0.44, 2.05], 11, { colors: ['#FFD27A', '#ff7a5a', '#7fd0ff', '#ffd27a', '#8fe09a'] }); garland(k, [-0.15, 0.44, 1.45], [-0.95, 0.44, 2.05], 9, { colors: ['#FFD27A', '#ff7a5a', '#7fd0ff', '#8fe09a'] }); garland(k, [-0.95, 0.44, 2.05], [-0.6, 0.44, 2.85], 9, { colors: ['#FFD27A', '#ff7a5a', '#7fd0ff', '#8fe09a'] })
  for (const [x, z, a] of [[-0.62, 1.6, 0.5], [-0.55, 1.66, -1], [-1.25, 2.1, 2], [-0.4, 2.35, 4]]) k.figure(x, z, { y: 0.09, s: 0.7, ry: a, skirt: k.rnd() < 0.4 })
  // sailing boats in the bay
  for (const [x, z, s, ry] of [[-2.55, 1.5, 0.95, 0.5], [-2.9, 0.45, 1.05, 1.9], [-2.45, 2.65, 0.85, -0.4], [-2.6, -0.9, 0.9, 1.2], [-3.4, 1.55, 0.8, 0.1]]) k.in({ x, z, s, ry, y: 0.03 }, () => { const c = k.pick(['#b5533c', '#3f7f93', '#d9a441', '#3d7a58']); k.add(k.hull([[-0.3, 0.12, -0.09], [-0.3, 0.12, 0.09], [0.18, 0.11, -0.1], [0.18, 0.11, 0.1], [0.42, 0.18, 0], [-0.24, -0.03, 0], [0.24, -0.03, 0]]), { color: c, grain: 0.4, anim: 'none' }); k.add(k.bar([0.02, 0.1, 0], [0.0, 0.85, 0], 0.012, 4), '#6b4a35'); k.add(k.soup([[0.0, 0.8, 0.01], [-0.03, 0.18, 0.02], [-0.34, 0.2, 0.09], [0.03, 0.78, 0], [0.36, 0.2, 0.02], [0.05, 0.2, 0.0]]), { color: '#e0d6bd', grain: 0.3 }); k.add(bulb(0.022), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x: 0.1, y: 0.22 }); k.lamp(0.12, 0.26, 0.05, { power: 0.5, reach: 0.4 }) })
  // greenery on the escarpment
  for (let i = 0, c = 0; i < 900 && c < 46; i++) { const x = k.rnd(0.1, 2.4), z = k.rnd(-3, 3.6), y = H(x, z); if (y < 0.2 || y > 2.9 || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] * 0.6)) continue; c++; k.add(blob(k, k.rnd(0.1, 0.19), 0.8, 0.5), { color: k.pick(['#2f6b3a', '#3b7d41', '#24552f', '#4a8a45']), grain: 0.8, anim: 'sway' }, { x, z, y: y + 0.05 }) }

  // ---------- light on the tower: strong at the foot, a second pool under the bridge, the crown in moonlight
  for (const [x, y, z, p, r] of [[-0.98, 0.72, 0.62, 2.3, 0.95], [-0.3, 0.72, 0.62, 2.3, 0.95], [-1.2, 0.72, 0.15, 2.0, 0.95], [-1.2, 0.72, -0.35, 1.8, 0.9], [-0.05, 0.72, 0.1, 1.6, 0.8], [-0.6, 0.72, -0.62, 1.8, 0.9], [-0.9, 2.75, 0.62, 1.2, 0.55], [-0.35, 2.75, 0.62, 1.2, 0.55], [-1.12, 2.75, 0.0, 1.1, 0.55], [0.35, 2.75, 0.42, 1.5, 0.6], [0.35, 2.8, -0.42, 1.1, 0.6], [-0.75, 3.85, 0.55, 0.6, 0.4], [-1.08, 3.85, 0, 0.6, 0.4], [1.0, 2.3, 0.5, 1.4, 0.6], [1.35, 3.3, 0.48, 1.0, 0.45], [2.0, 3.15, 1.02, 1.3, 0.6], [1.75, 3.2, -0.5, 1.2, 0.6], [-1.4, 0.2, 1.65, 1.1, 0.5], [-1.95, 0.2, 0.95, 1.1, 0.5], [-0.85, 0.2, 1.15, 1.0, 0.5], [0.35, 0.3, 0.75, 1.1, 0.7], [0.3, 0.3, -0.8, 1.0, 0.7]]) k.lamp(x, y, z, { power: p, reach: r, color: '#FFBE74' })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
}
