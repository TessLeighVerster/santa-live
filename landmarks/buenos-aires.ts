import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// The Obelisco from the south, looking up the very wide Avenida 9 de Julio (which runs north to south); Avenida Corrientes crosses it
// left to right behind the square. Jacarandas on the medians, late blossom on the ground, cafe light and old domes on both sides.
export const meta = { viewFrom: 180, height: 5.3, radius: 4.5 }
export const bakeOptions = { fine: 0.6, coarse: 1.5 }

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
/** Six-point bulb. */
const bulb = (r: number): Geo => { const g = new THREE.OctahedronGeometry(r, 0); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const w = mergeVertices(g, 1e-5); w.computeVertexNormals(); return w }
/** A rib on a wall facing +z: front and two sides only, 12 points. */
const rib = (w: number, h: number, d: number): Geo => { const a: P3[] = [], q = (p: P3, r: P3, s: P3, t: P3) => a.push(p, r, s, p, s, t), x = w / 2; q([-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]); q([x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]); q([-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); g.computeVertexNormals(); return g }

export function build(k: Kit) {
  const G = (x: number, z: number) => { const r = Math.hypot(x, z) / 4.5; return 0.05 * smooth(1, 0.8, r) - 0.16 * smooth(0.8, 1, r) }, YB = 0.05
  // ---------- asphalt first, then raised medians, lawns and pavements as their own strips
  k.island({ rings: 22, height: () => 0.05, grain: 0.35, color: (x, z) => mix('#4a4c52', '#5e5d60', 0.5 + 0.5 * k.noise(x * 2.5, z * 2.5)) })
  const ribbon = (x0: number, x1: number, z0: number, z1: number, h: number, m: M) => { const n = Math.max(1, Math.round((z1 - z0) / 0.4)), l: P3[] = [], q = (a: P3, b: P3, c: P3, d: P3) => l.push(a, b, c, a, c, d); for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), y = (x: number, z: number) => G(x, z) + h, A: P3 = [x0, y(x0, b), b], B: P3 = [x1, y(x1, b), b], C: P3 = [x1, y(x1, a), a], E: P3 = [x0, y(x0, a), a]; q(A, B, C, E); if (h > 0.01) { const dn = (p: P3): P3 => [p[0], p[1] - h - 0.02, p[2]]; q(dn(A), A, E, dn(E)); q(B, dn(B), dn(C), C); if (i === n - 1) q(dn(A), dn(B), B, A) } } k.add(k.soup(l), m) }
  const PAVE = { color: '#a3988a', grain: 0.5, vary: 0.03 }, LAWN = { color: '#4f7a3e', grain: 0.7, vary: 0.05 }
  const bloom = (x: number, z: number, r: number) => { const l: P3[] = [], n = 9, o = k.rnd(9); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, R = (t: number) => r * (0.8 + 0.3 * k.noise(Math.cos(t) * 2 + o, Math.sin(t) * 2)), p: P3 = [x + Math.cos(a) * R(a), 0, z + Math.sin(a) * R(a)], q: P3 = [x + Math.cos(b) * R(i === n - 1 ? 0 : b), 0, z + Math.sin(b) * R(i === n - 1 ? 0 : b)]; for (const v of [p, q]) v[1] = G(v[0], v[2]) + 0.052; l.push([x, G(x, z) + 0.052, z], q, p) } k.add(k.soup(l), { color: '#8a6bc0', grain: 0.9 }) }
  for (const s of [-1, 1]) for (const [z0, z1] of [[0.62, 4.05], [-4.05, -0.62]]) {
    const L = (a: number, b: number, c: number, d: number, h: number, m: M) => ribbon(Math.min(s * a, s * b), Math.max(s * a, s * b), c, d, h, m), lim = (x: number) => Math.sqrt(Math.max(0, 4.12 ** 2 - x * x)), c0 = Math.max(z0, -lim(1.8)), c1 = Math.min(z1, lim(1.8)), d0 = Math.max(z0, -lim(3.0)), d1 = Math.min(z1, lim(3.0))
    L(1.5, 1.86, c0, c1, 0.035, PAVE); L(1.55, 1.81, c0 + 0.05, c1 - 0.05, 0.045, LAWN); L(2.28, 3.05, d0, d1, 0.035, PAVE); L(3.05, 3.9, Math.max(z0, -lim(3.8)), Math.min(z1, lim(3.8)), 0.035, PAVE)
  }
  for (const [a, b] of [[1.35, 4.05], [-4.05, -1.35]]) { ribbon(-0.17, 0.17, a, b, 0.035, PAVE); ribbon(-0.12, 0.12, a + 0.05, b - 0.05, 0.045, LAWN) }
  // lane marks
  { const l: P3[] = [], dash = (x: number, z: number, w: number, d: number) => { const y = (a: number, b: number) => G(a, b) + 0.006; const A: P3 = [x - w, y(x - w, z + d), z + d], B: P3 = [x + w, y(x + w, z + d), z + d], C: P3 = [x + w, y(x + w, z - d), z - d], E: P3 = [x - w, y(x - w, z - d), z - d]; l.push(A, B, C, A, C, E) }
    for (const s of [-1, 1]) for (const x of [0.5, 0.84, 1.18, 2.07]) for (let z = -3.8; z < 3.9; z += 0.36) if (Math.abs(z) > 0.85 && Math.hypot(x, z) < 3.95 && Math.hypot(x, z) > 1.25) dash(s * x, z, 0.011, 0.08)
    for (const s of [-1, 1]) for (const z of [0.72, -0.72]) for (let x = 1.05; x < 1.5; x += 0.085) dash(s * x, z, 0.022, 0.075) // crossings
    for (const s of [-1, 1]) for (let x = 1.5; x < 3.9; x += 0.36) dash(s * x, 0, 0.08, 0.011)
    k.add(k.soup(l), { color: '#c9c6ba', grain: 0.3 }) }

  // ---------- the square and the obelisk
  k.add(turn([[1.13, 0], [1.13, 0.045], [1.08, 0.055], [0.0, 0.055]], 28), PAVE, { y: YB - 0.01 })
  for (let i = 0; i < 4; i++) { const l: P3[] = [], a0 = i * 1.5708 + 0.2, a1 = (i + 1) * 1.5708 - 0.2; for (let j = 0; j < 6; j++) { const a = lerp(a0, a1, j / 6), b = lerp(a0, a1, (j + 1) / 6), P = (r: number, t: number): P3 => [Math.cos(t) * r, YB + 0.056, Math.sin(t) * r]; l.push(P(0.66, a), P(1.0, b), P(1.0, a), P(0.66, a), P(0.66, b), P(1.0, b)) } k.add(k.soup(l), LAWN) }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; if (Math.abs(Math.sin(a * 2)) < 0.38) continue; k.add(blob(k, 0.06, 0.8, 0.3), { color: k.pick(['#2f5f34', '#3a6d3a']), grain: 0.7 }, { x: Math.cos(a) * 1.02, z: Math.sin(a) * 1.02, y: YB + 0.08 }) }
  const stone: M = { color: '#d9d2c2', grain: 0.42, vary: 0.02 }
  k.in({ y: YB + 0.04 }, () => {
    for (let i = 0; i < 3; i++) k.add(k.box(1.12 - i * 0.12, 0.045, 1.12 - i * 0.12, 0), { color: '#b9b0a0', grain: 0.5 }, { y: i * 0.045 })
    const Y0 = 0.135, HT = 4.72, w = (y: number) => lerp(0.74, 0.4, (y - Y0) / HT), N = 13
    // shaft in courses, so the joints show; each face slightly different in tone
    for (let i = 0; i < N; i++) { const a = Y0 + (HT * i) / N, b = Y0 + (HT * (i + 1)) / N - 0.012, wa = w(a), wb = w(b); k.in({ y: a }, () => { const l: P3[] = []; for (const [cx, cz, tx, tz] of [[0, 1, 1, 0], [1, 0, 0, -1], [0, -1, -1, 0], [-1, 0, 0, 1]]) { const p = (u: number, W: number, y: number): P3 => [(cx + tx * u) * W * 0.5, y, (cz + tz * u) * W * 0.5]; l.push(p(-1, wa, 0), p(1, wa, 0), p(1, wb, b - a), p(-1, wa, 0), p(1, wb, b - a), p(-1, wb, b - a)) } k.add(k.soup(l), { ...(stone as object), vary: 0.035, color: '#e2dccd' } as M) }); k.add(walls(wb - 0.02, 0.014, wb - 0.02), { color: '#8f887a', grain: 0.3 }, { y: b }) }
    const T = Y0 + HT, wt = w(T); k.add(k.frustum(wt, wt, 0.05, 0.05, 0.36), stone, { y: T }); k.add(k.box(0.045, 0.03, 0.045, 0), stone, { y: T + 0.355 }); k.add(bulb(0.022), { color: '#ff6a4a', emit: 1, anim: 'beacon' }, { y: T + 0.41 })
    for (let s = 0; s < 4; s++) k.in({ ry: s * 1.5708 }, () => { k.add(pane(0.075, 0.13), { color: '#FFD08A', emit: 0.6 }, { y: T - 0.32, z: w(T - 0.3) / 2 + 0.008 }) })
    k.add(k.box(0.012, 0.24, 0.13, 0), { color: '#6a4a30', grain: 0.4 }, { x: -w(Y0 + 0.1) / 2 + 0.002, y: Y0 })
  })

  // ---------- the city on both sides
  const WALLC = ['#d3c3a3', '#c9b48f', '#d9cdb6', '#bda98a', '#cbb7a2']
  const block = (x: number, z: number, ry: number, w: number, h: number, d: number, kind: 'french' | 'modern', o: { dome?: number; side?: number; lamp?: boolean } = {}) => k.in({ x, z, y: G(x, z) + 0.02, ry }, () => {
    const c = k.pick(WALLC), wall = { color: c, grain: 0.4, vary: 0.08 }, lit = ['#FFC070', '#FFD493', '#FFB24A', '#FFE3B8'], rows = Math.round((h - 0.2) / 0.165), cols = Math.round(w / 0.125)
    k.add(walls(w, h, d), wall); k.add(pane(w * 0.96, 0.13), { color: '#FFB24A', emit: 0.34 }, { z: d / 2 + 0.008, y: 0.02 }); for (let i = 0; i <= 4; i++) k.add(rib(0.04, 0.17, 0.025), wall, { x: (i / 4 - 0.5) * w * 0.95, z: d / 2 }) // lit shop fronts
    panes(k, w * 0.94, 0.25, 0.25 + 0.165 * (rows - 1), d / 2, cols, rows, 0.055, kind === 'french' ? 0.115 : 0.09, { on: 0.66, color: lit })
    for (const s of o.side ? [o.side] : []) k.in({ ry: s * 1.5708 }, () => panes(k, d * 0.9, 0.25, 0.25 + 0.165 * (rows - 1), w / 2, Math.round(d / 0.17), rows, 0.055, 0.105, { on: 0.55, color: lit }))
    k.in({ ry: Math.PI }, () => panes(k, w * 0.9, 0.25, 0.25 + 0.165 * (rows - 1), d / 2, 4, rows, 0.055, 0.1, { on: 0.45, color: lit })); k.in({ ry: -1.5708 * (o.side ?? 1) }, () => panes(k, d * 0.86, 0.25, 0.25 + 0.165 * (rows - 1), w / 2, 3, rows, 0.055, 0.1, { on: 0.4, color: lit }))
    if (kind === 'french') {
      for (const y of [0.2, h - 0.03]) k.add(k.box(w + 0.05, 0.035, d + 0.05, 0), wall, { y }); k.add(k.frustum(w + 0.01, d + 0.01, w - 0.16, d - 0.16, 0.22), { color: '#4d5a66', grain: 0.5 }, { y: h })
      for (let i = 0; i < 3; i++) { k.add(k.box(0.09, 0.12, 0.08, 0), wall, { x: ((i + 0.5) / 3 - 0.5) * w * 0.85, y: h + 0.02, z: d / 2 - 0.05 }); k.add(pane(0.05, 0.08), { color: '#FFC070', emit: k.rnd(0.3, 0.65), anim: 'window' }, { x: ((i + 0.5) / 3 - 0.5) * w * 0.85, y: h + 0.035, z: d / 2 - 0.004 }) }
      if (o.dome) k.in({ x: o.dome * (w / 2 - 0.15), z: d / 2 - 0.15, y: h }, () => { k.add(pipe(0.17, 0.17, 0.24, 10), wall); for (let i = -1; i < 3; i++) k.in({ ry: i * 0.8 * o.dome! }, () => k.add(pane(0.055, 0.13), { color: '#FFC777', emit: 0.55 }, { z: 0.173, y: 0.06 })); k.add(turn([[0.2, 0], [0.19, 0.08], [0.15, 0.2], [0.07, 0.3], [0.045, 0.33], [0.04, 0.42], [0.01, 0.46], [0, 0.6]], 10), { color: '#6f8f8c', grain: 0.4, metal: 0.2 }, { y: 0.24 }) })
    } else { for (let r = 0; r < rows; r += 1) k.add(rib(w * 0.98, 0.022, 0.05), wall, { z: d / 2, y: 0.235 + r * 0.165 }); k.add(k.box(w * 0.4, 0.14, d * 0.4, 0), wall, { y: h }); k.add(k.box(w, 0.03, d, 0), wall, { y: h - 0.015 }) }
    if (o.lamp) k.lamp(0, 0.2, d / 2 + 0.22, { power: 1.1, reach: 0.6, color: '#FFB24A' })
  })
  for (const s of [-1, 1]) {
    const f = -s * 1.5708
    block(s * 2.88, 1.06, f, 0.84, 1.42, 0.72, 'french', { dome: -s, side: s, lamp: true }); block(s * 2.9, 1.86, f, 0.7, s > 0 ? 1.05 : 1.7, 0.7, s > 0 ? 'french' : 'modern', { side: s, lamp: true }); block(s * 2.86, 2.56, f, 0.62, s > 0 ? 1.3 : 0.92, 0.6, s > 0 ? 'modern' : 'french', { side: s, lamp: true })
    block(s * 2.88, -1.06, f, 0.84, s > 0 ? 1.95 : 1.5, 0.72, s > 0 ? 'modern' : 'french', { dome: s, side: s, lamp: true }); block(s * 2.9, -1.88, f, 0.72, 1.35, 0.7, 'french', { side: s, lamp: true }); block(s * 2.75, -2.62, f, 0.66, s > 0 ? 1.1 : 1.75, 0.6, s > 0 ? 'french' : 'modern', { side: s, lamp: true })
    block(s * 3.6, 0.98, 0, 0.62, 1.0, 0.7, 'french', { lamp: false }); block(s * 3.58, -1.0, 0, 0.62, 1.2, 0.72, 'modern', {}); block(s * 3.52, 1.72, 0, 0.42, 0.8, 0.55, 'french')
    // theatre lights on Corrientes: plain bars of colour, no lettering
    for (const [x, z, c, h] of [[2.56, 0.62, '#ff4f86', 0.7], [3.0, 0.62, '#4fd0ff', 0.45], [3.35, 0.61, '#ffcf4a', 0.55], [2.62, -0.62, '#ffcf4a', 0.8], [3.1, -0.62, '#ff6a4a', 0.5]] as [number, number, string, number][]) { k.add(k.box(0.045, h, 0.07, 0), { color: c, emit: 0.7, anim: 'flicker' }, { x: s * x, z, y: 0.42 }); k.lamp(s * x, 0.6, z - Math.sign(z) * 0.16, { power: 0.55, reach: 0.5, color: c }) }
  }

  // ---------- jacarandas: forked trunks, violet crowns, blossom on the ground
  const jaca = (x: number, z: number, s: number) => { const y = G(x, z) + 0.04; bloom(x, z, 0.26 * s); k.in({ x, z, y, s, ry: k.rnd(6.28) }, () => {
    const b = { color: '#57483d', grain: 0.8 }; k.add(k.tube([[0, 0, 0], [0.02, 0.25, 0], [-0.12, 0.62, 0.05]], 0.04, 4, true, 2), b); k.add(k.tube([[0.02, 0.22, 0], [0.12, 0.42, -0.03], [0.2, 0.62, 0.0]], 0.032, 4, true, 2), b)
    for (let i = 0; i < 4; i++) { const a = i * 2.094 + 0.3, r = i ? 0.24 : 0; k.add(blob(k, k.rnd(0.25, 0.32), 0.7, 0.75), { color: k.pick(['#7f5fcb', '#8d6cd6', '#7355bd', '#9a7ce0']), grain: 0.95, anim: 'sway', vary: 0.14 }, { x: Math.cos(a) * r, y: (i ? 0.72 : 0.88) + k.rnd(0.06), z: Math.sin(a) * r }) }
  }) }
  for (const s of [-1, 1]) for (const [z, q] of [[0.95, 0.82], [1.62, 0.9], [2.3, 0.84], [3.0, 0.8], [-0.95, 0.85], [-1.7, 0.9], [-2.45, 0.85], [-3.15, 0.8]]) { jaca(s * 1.68, z + k.rnd(-0.06, 0.06), q); if (z > 0 || z < -2) k.lamp(s * 1.45, 0.16, z + 0.32, { power: 0.8, reach: 0.55, color: '#ffdcc4' }) }
  for (const z of [2.05, -2.1]) jaca(0, z, 0.62)
  for (const [x, z] of [[2.38, 1.45], [-2.38, 2.2]]) jaca(x, z, 0.55)

  // ---------- night traffic: white lights coming, red lights going
  const car = (x: number, z: number, ry: number) => k.in({ x, z, y: G(x, z) + 0.01, ry }, () => { const c = k.pick(['#d9b23a', '#2c2f36', '#8b2f2f', '#b9bcc0', '#35506b', '#e0ddd2']); k.add(walls(0.105, 0.05, 0.23), { color: c, metal: 0.35, grain: 0.1 }, { y: 0.015 }); k.add(k.frustum(0.1, 0.225, 0.08, 0.11, 0.05), { color: c === '#d9b23a' ? '#d9b23a' : '#20242c', metal: 0.4, grain: 0.1 }, { y: 0.065 }); for (const s of [-1, 1]) { k.add(pane(0.03, 0.022), { color: '#fff0cf', emit: 1 }, { x: s * 0.034, y: 0.03, z: 0.118 }); k.add(pane(0.03, 0.02), { color: '#ff2f22', emit: 0.95 }, { x: s * 0.034, y: 0.035, z: -0.118, ry: Math.PI }) } })
  for (const [x, z] of [[0.33, 1.7], [0.67, 2.35], [1.02, 1.55], [0.67, 3.35], [1.34, 2.75], [2.07, 2.0], [1.02, -1.6], [0.6, -2.4], [1.34, -2.0], [2.07, -1.4]]) car(x, z, Math.PI) // northbound on the east side
  for (const [x, z] of [[-0.33, 2.0], [-0.67, 1.5], [-1.02, 2.55], [-0.4, 3.1], [-1.34, 1.85], [-2.07, 1.3], [-1.0, 3.4], [-0.67, -1.7], [-1.2, -2.2], [-2.07, -2.0]]) { car(x, z, 0); if (z > 0) k.lamp(x, 0.11, z + 0.26, { power: 0.42, reach: 0.34, color: '#fff0cf' }) }
  car(1.75, 0.2, 1.5708); car(-1.9, -0.18, -1.5708); car(2.6, 0.2, 1.5708)
  for (const s of [-1, 1]) for (const z of [0.85, 1.95, 3.05, -1.3, -2.1]) { const x = s * 1.5; post(k, x, z, G(x, z) + 0.03, 0.62, 0.9, 1.15) }
  for (const [x, z, a] of [[0.6, 0.8, 3.4], [0.7, 0.74, 3.0]]) k.figure(x, z, { y: 0.095, s: 0.62, ry: a })

  for (const s of [-1, 1]) for (const [x, z] of [[0.6, 1.6], [0.85, 2.7], [1.95, 2.45], [0.6, 3.45], [1.9, 0.1], [0.8, -1.9]]) k.lamp(s * x, 0.42, z, { power: 0.75, reach: 0.75, color: '#FFB865' })
  // ---------- floodlights on the obelisk: bright foot, moonlit point
  for (const [x, z] of [[0.62, 0.62], [-0.62, 0.62], [0.62, -0.62], [-0.62, -0.62]]) { k.add(k.box(0.06, 0.04, 0.06, 0), '#2b2e33', { x, z, y: YB + 0.05 }); k.lamp(x, 0.22, z, { power: 3.6, reach: 1.75, color: '#FFCB8C' }) }
  k.lamp(0, 0.24, 0.72, { power: 2.0, reach: 1.75, color: '#FFCB8C' }); for (const [x, z] of [[0.75, 0.75], [-0.75, 0.75], [0, -0.95]]) k.lamp(x, 2.7, z, { power: 1.3, reach: 1.2, color: '#ffe0bd' })
  for (const [x, z] of [[3.35, 2.3], [-3.35, 2.3], [3.95, 0.6], [-3.95, 0.6], [3.4, -2.3], [-3.4, -2.3], [2.6, -3.15], [-2.6, -3.15]]) k.lamp(x, 0.2, z, { power: 0.9, reach: 0.7, color: '#FFB24A' })
  // agapanthus, box and grass on the green strips, flower beds round the plaza
  const strips = (i: number): [number, number, number, number] | null => { const c = [-1.68, 0, 1.68][i % 3], x = c + k.rnd(-0.09, 0.09), z = k.pick([-1, 1]) * k.rnd(c ? 0.8 : 1.5, 3.85); return Math.hypot(x, z) > 4 || k.noise(x + 4, z * 2.1) < -0.45 ? null : [x, z, G(x, z) + 0.03, k.rnd(0.09, 0.17)] }
  k.foliage(190, strips, { kinds: ['bush', 'tuft', 'tuft', 'flower', 'fern'], leaf: ['#2f5f34', '#3f7a3e', '#5a8a44'], blossom: ['#8f7ae0', '#e9e2d4', '#d8566a', '#e8b04a'] })
  k.foliage(44, () => { const a = k.rnd(6.283), q = k.rnd(0.76, 0.98); return Math.abs(Math.sin(a * 2)) < 0.42 ? null : [Math.cos(a) * q, Math.sin(a) * q, YB + 0.045, k.rnd(0.08, 0.13)] }, { kinds: ['flower', 'flower', 'tuft'], leaf: ['#3f7a3e', '#5a8a44'], blossom: ['#d8566a', '#e8b04a', '#e9e2d4'] })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
}
