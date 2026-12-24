import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// N Seoul Tower on Namsan from the north, the downtown side: the old city wall climbs the ridge on the right (west), the cable car beside it,
// tiled hanok houses at the foot of the hill, office blocks around.
export const meta = { viewFrom: 350, height: 5.75, radius: 4.5 }
export const bakeOptions = { fine: 0.5, coarse: 1.6 }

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
/** Six-point bulb. */
const bulb = (r: number): Geo => { const g = new THREE.OctahedronGeometry(r, 0); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const w = mergeVertices(g, 1e-5); w.computeVertexNormals(); return w }
/** A rib on a wall facing +z: front and two sides only, 12 points. */
const rib = (w: number, h: number, d: number): Geo => { const a: P3[] = [], q = (p: P3, r: P3, s: P3, t: P3) => a.push(p, r, s, p, s, t), x = w / 2; q([-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]); q([x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]); q([-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); g.computeVertexNormals(); return g }

export function build(k: Kit) {
  k.push({ ry: Math.PI - meta.viewFrom * D }) // +z faces the viewer (north), +x is to the right (west)
  const TOP = 1.75
  const H = (x: number, z: number) => {
    const n = k.fbm(x * 1.3 + 4, z * 1.3, 4), d = Math.hypot(x / (x > 0 ? 1.28 : 1.12), (z + 0.35) / 1.02), ridge = 0.35 * Math.exp(-(((x - z * 0.75 - 1.0) / 0.42) ** 2)) * smooth(2.9, 1.2, d) * smooth(0.5, 1.0, d)
    const h = TOP * (0.35 * smooth(2.75, 1.1, d + 0.2 * n) + 0.65 * smooth(1.95, 0.52, d + 0.28 * n)) + ridge
    return 0.06 + h
  }
  k.island({ rings: 26, height: H, grain: 0.8, moss: 0.3, color: (x, z, y, steep) => {
    if (y > TOP + 0.02 && steep < 0.35) return mix('#8a8175', '#a39a8b', 0.5 + 0.5 * k.noise(x * 6, z * 6))
    if (y < 0.12) return mix('#5b5a5c', '#78736d', 0.5 + 0.5 * k.noise(x * 4, z * 4))
    const snow = smooth(0.1, 0.4, k.noise(x * 2.4 + 3, z * 2.4)) * 0.45; return mix(mix('#4c4630', '#5d5b3a', 0.5 + 0.5 * k.noise(x * 3, z * 3)), '#b9c8d2', snow)
  } })

  // ---------- the tower
  k.in({ z: -0.35, y: TOP + 0.03, sx: 1.22, sz: 1.22, sy: 0.97 }, () => {
    const conc: M = { color: '#cbc6ba', grain: 0.4, vary: 0.03 }, glass = '#FFC777'
    // round terrace building at the foot
    for (const [r, y, h] of [[0.62, 0, 0.16], [0.48, 0.19, 0.15]]) { k.add(pipe(r, r, h, 20), { color: '#6e6459', grain: 0.3 }, { y }); for (let i = 0; i < 20; i++) k.in({ ry: (i + 0.5) * 0.31416 }, () => k.add(pane(r * 0.24, h * 0.72), { color: '#FFBE62', emit: k.rnd(0.38, 0.62), anim: 'window' }, { z: r * 0.99 + 0.006, y: y + 0.02 })); k.add(turn([[r + 0.07, 0], [r + 0.07, 0.035], [0, 0.04]], 20), conc, { y: y + h }) }
    // shaft: slender, with vertical grooves and a slight flare at the top
    k.add(turn([[0.235, 0.3], [0.2, 0.75], [0.175, 1.3], [0.165, 1.85], [0.18, 2.06]], 16), conc); for (let i = 0; i < 8; i++) k.in({ ry: i * 0.785 }, () => { k.add(k.soup([[-0.018, 0.36, 0.236], [0.018, 0.36, 0.236], [0.014, 1.9, 0.178], [-0.018, 0.36, 0.236], [0.014, 1.9, 0.178], [-0.014, 1.9, 0.178]]), { color: '#8d877b', grain: 0.2 }) })
    // observatory: funnel, two broad glazed decks, a smaller deck, the drum that carries the mast
    k.add(turn([[0.18, 2.0], [0.3, 2.12], [0.4, 2.2], [0.43, 2.22]], 20), conc)
    const deck = (r: number, y: number, h: number, n: number, e: number) => { k.add(pipe(r - 0.012, r - 0.012, h, 20), { color: '#3c3a3a', metal: 0.4 }, { y }); for (let i = 0; i < n; i++) k.in({ ry: (i * 6.283) / n }, () => k.add(pane(((r * 6.283) / n) * 0.8, h * 0.82), { color: k.rnd() < 0.8 ? glass : '#FFE0AE', emit: e + k.rnd(-0.08, 0.1), anim: 'window' }, { z: r, y: y + h * 0.09 })) }, slab = (r: number, y: number, h = 0.045) => k.add(turn([[r - 0.05, 0], [r, 0.01], [r, h], [0, h + 0.002]], 20), conc, { y })
    slab(0.46, 2.21); deck(0.43, 2.26, 0.13, 22, 0.58); slab(0.48, 2.39); k.add(turn([[0.485, 0], [0.485, 0.02]], 24), { color: '#7fe0ff', emit: 0.75 }, { y: 2.405 }); deck(0.44, 2.435, 0.13, 22, 0.55); slab(0.46, 2.565)
    k.add(turn([[0.4, 0], [0.3, 0.06]], 20), conc, { y: 2.6 }); deck(0.31, 2.65, 0.11, 16, 0.5); slab(0.345, 2.76); k.add(pipe(0.17, 0.15, 0.16, 12), conc, { y: 2.8 }); slab(0.2, 2.95, 0.03)
    // mast: red and white lattice, thinner in three stages, with ring platforms
    const red = { color: '#c8402f', grain: 0.2, metal: 0.2 }, white = { color: '#d8d6cf', grain: 0.2, metal: 0.2 }
    const lattice = (y0: number, y1: number, a: number, b: number, n: number, first: number) => { for (let i = 0; i < n; i++) { const ya = lerp(y0, y1, i / n), yb = lerp(y0, y1, (i + 1) / n), ra = lerp(a, b, i / n), rb = lerp(a, b, (i + 1) / n), m = (i + first) % 2 ? white : red, l: Geo[] = [], bar = (p: P3, q: P3, r: number) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz), g = new THREE.CylinderGeometry(r, r, L, 3, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L))); l.push(g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)) }
      const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (let s = 0; s < 4; s++) { const [u, v] = c[s], [w, t] = c[(s + 1) % 4]; bar([u * ra, ya, v * ra], [u * rb, yb, v * rb], 0.011); if (s % 2 === i % 2) bar([u * ra, ya, v * ra], [w * rb, yb, t * rb], 0.006); else bar([w * ra, ya, t * ra], [u * rb, yb, v * rb], 0.006) } k.add(k.merge(l), m) } }
    lattice(2.98, 3.5, 0.095, 0.07, 5, 0); k.add(turn([[0.12, 0], [0.12, 0.025], [0, 0.026]], 10), white, { y: 3.5 }); lattice(3.52, 3.86, 0.055, 0.04, 4, 0); k.add(turn([[0.08, 0], [0.08, 0.02], [0, 0.021]], 10), white, { y: 3.86 })
    for (let i = 0; i < 4; i++) k.add(pipe(0.026 - i * 0.005, 0.022 - i * 0.005, 0.11, 5), i % 2 ? white : red, { y: 3.88 + i * 0.1 }); for (const [y, r] of [[4.29, 0.028], [3.55, 0.024], [2.99, 0.024]]) for (const s of y > 4 ? [0] : [-1, 1]) k.add(bulb(r), { color: '#ff4a38', emit: 1, anim: 'beacon' }, { x: s * (y > 3.5 ? 0.115 : 0.19), y })
  })

  // ---------- summit: octagonal pavilion, beacon mounds
  k.in({ x: 0.92, z: 0.18, y: H(0.92, 0.18) - 0.03, ry: 0.39 }, () => {
    k.add(turn([[0.33, 0], [0.33, 0.07], [0, 0.075]], 8), { color: '#a59c8e', grain: 0.7 }); for (let i = 0; i < 8; i++) k.in({ ry: i * 0.785 }, () => { k.add(pipe(0.016, 0.014, 0.26, 5), { color: '#a63a2c', grain: 0.3 }, { x: 0, z: 0.25, y: 0.07 }) })
    k.add(turn([[0.27, 0], [0.27, 0.045]], 8), { color: '#3f7f6a', grain: 0.3 }, { y: 0.31 }); k.add(turn([[0.41, 0.02], [0.3, 0.05], [0.15, 0.15], [0.04, 0.27], [0.03, 0.31], [0, 0.35]], 8), { color: '#4a545c', grain: 0.5 }, { y: 0.35 }); k.lamp(0, 0.2, 0, { power: 1.4, reach: 0.4, color: '#FFB24A' }); k.lamp(0.1, 0.12, 0.42, { power: 0.6, reach: 0.35 })
  })
  for (let i = 0; i < 5; i++) { const x = -0.82 - i * 0.02 + 0.05 * Math.sin(i * 2), z = 0.32 - i * 0.2; k.add(turn([[0.085, 0], [0.07, 0.12], [0.045, 0.18], [0.04, 0.24], [0, 0.245]], 7), { color: '#94897a', grain: 1, moss: 0.3 }, { x, z, y: H(x, z) - 0.03 }) }

  // ---------- the old city wall on the ridge
  { const path: P2[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20; path.push([lerp(3.25, 0.98, t) + 0.12 * Math.sin(t * 7), lerp(2.3, -0.12, t) + 0.1 * Math.sin(t * 9 + 1)]) }
    for (let i = 0; i < 20; i++) { const [a, b] = path[i], [c, d] = path[i + 1], y0 = H(a, b), y1 = H(c, d), L = Math.hypot(c - a, d - b), nx = (d - b) / L * 0.035, nz = -(c - a) / L * 0.035, h = 0.17, q = (p: P3, r: P3, s: P3, t: P3) => [p, r, s, p, s, t]
      k.add(k.soup([...q([a - nx, y0 - 0.08, b - nz], [c - nx, y1 - 0.08, d - nz], [c - nx, y1 + h, d - nz], [a - nx, y0 + h, b - nz]), ...q([a - nx, y0 + h, b - nz], [c - nx, y1 + h, d - nz], [c + nx, y1 + h, d + nz], [a + nx, y0 + h, b + nz]), ...q([c + nx, y1 - 0.08, d + nz], [a + nx, y0 - 0.08, b + nz], [a + nx, y0 + h, b + nz], [c + nx, y1 + h, d + nz])]), { color: k.pick(['#b3a68f', '#a5987f', '#bdb09a']), grain: 0.95, vary: 0.1 })
      for (const t of [0.2, 0.55, 0.88]) k.add(rib(0.062, 0.06, 0.05), { color: '#b3a68f', grain: 0.9 }, { x: lerp(a, c, t) - nx, z: lerp(b, d, t) - nz, y: lerp(y0, y1, t) + h - 0.005, ry: Math.atan2(-nx, -nz) + Math.PI })
      if (i % 2 === 0) { const s = nz > 0 ? 1 : -1; k.lamp((a + c) / 2 + s * nx * 6, (y0 + y1) / 2 + 0.06, (b + d) / 2 + s * nz * 6, { power: 1.9, reach: 0.5, color: '#FFBE6A' }) } } }

  // ---------- the cable car
  { const A: P3 = [1.55, 0.62, 2.75], B: P3 = [0.5, TOP + 0.34, 0.42], P = (t: number): P3 => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 0.13 * 4 * t * (1 - t), lerp(A[2], B[2], t)]
    k.in({ x: A[0], z: A[2], y: 0.05, ry: 0.4 }, () => { k.add(walls(0.4, 0.5, 0.36), { color: '#b9b3a6', grain: 0.4 }); k.add(k.box(0.46, 0.04, 0.44, 0), '#7a5a48', { y: 0.5 }); panes(k, 0.38, 0.08, 0.3, 0.18, 4, 2, 0.065, 0.13, { on: 1 }) })
    k.in({ x: B[0] - 0.05, z: B[2] - 0.12, y: TOP - 0.02, ry: 0.4 }, () => { k.add(walls(0.3, 0.3, 0.24), { color: '#b9b3a6', grain: 0.4 }); k.add(k.box(0.36, 0.035, 0.3, 0), '#7a5a48', { y: 0.3 }); panes(k, 0.28, 0.08, 0.08, 0.12, 3, 1, 0.065, 0.14, { on: 1 }) })
    for (const o of [-0.05, 0.05]) for (let i = 0; i < 8; i++) { const p = P(i / 8), q = P((i + 1) / 8); k.add(k.bar([p[0] + o, p[1], p[2]], [q[0] + o, q[1], q[2]], 0.005, 3), { color: '#8a929c', metal: 0.6 }) }
    for (const [t, o] of [[0.36, -0.05], [0.7, 0.05]]) { const p = P(t); k.in({ x: p[0] + o, y: p[1], z: p[2], ry: 0.42 }, () => { k.add(k.bar([0, 0, 0], [0, -0.12, 0], 0.007, 3), '#3a3e44'); k.add(k.box(0.13, 0.13, 0.19, 0.0), { color: '#d9d5cb', grain: 0.1 }, { y: -0.25 }); for (const r of [0, 1.5708, -1.5708]) k.in({ ry: r }, () => k.add(pane(r ? 0.15 : 0.1, 0.06), { color: '#FFD27A', emit: 0.75 }, { y: -0.2, z: r ? 0.071 : 0.1 })); k.add(rib(0.132, 0.03, 0.002), '#c8402f', { y: -0.25, z: 0.096 }); k.lamp(0, -0.2, 0.2, { power: 0.4, reach: 0.35 }) }) } }

  // ---------- hanok houses at the foot: curved tiled roofs, paper doors with light behind
  const hanok = (x: number, z: number, ry: number, w: number, d: number, s = 1) => k.in({ x, z, y: H(x, z) - 0.02, ry, s }, () => {
    const h = 0.2, e = 0.09, rh = 0.17, P: number[] = [], I: number[] = [], nu = 6, nv = 3
    k.add(k.box(w + 0.1, 0.05, d + 0.1, 0), { color: '#a59c8e', grain: 0.8 }); k.add(walls(w, h, d), { color: '#d5cab2', grain: 0.3 }, { y: 0.05 })
    for (const s2 of [1, -1]) { const base = P.length / 3; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const q = (u / nu) * 2 - 1, t = v / nv; P.push(q * (w / 2 + e * (0.55 + 0.45 * t)), 0.05 + h + rh * (1 - t) ** 1.5 + 0.035 * q * q * (0.5 + 0.5 * t) + 0.03 * Math.abs(q) ** 5 * t, s2 * t * (d / 2 + e)); if (u < nu && v < nv) { const a = base + v * (nu + 1) + u, b = a + nu + 1; if (s2 > 0) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.add(g, { color: '#59636c', grain: 0.6, vary: 0.12 }); k.add(k.tube([[-w / 2 - 0.05, 0.05 + h + rh + 0.05, 0], [0, 0.05 + h + rh + 0.012, 0], [w / 2 + 0.05, 0.05 + h + rh + 0.05, 0]], 0.018, 4, true, 4), { color: '#3c434b', grain: 0.4 })
    k.add(k.soup([[w / 2, 0.05 + h, d / 2], [w / 2, 0.05 + h, -d / 2], [w / 2, 0.05 + h + rh, 0], [-w / 2, 0.05 + h, -d / 2], [-w / 2, 0.05 + h, d / 2], [-w / 2, 0.05 + h + rh, 0]]), '#cbbfa5')
    const n = Math.round(w / 0.13); for (let i = 0; i <= n; i++) k.add(rib(0.018, h, 0.012), { color: '#6b4329', grain: 0.4 }, { x: (i / n - 0.5) * (w - 0.01), y: 0.05, z: d / 2 }); for (let i = 0; i < n; i++) if (k.rnd() < 0.85) k.add(pane((w / n) * 0.72, h * 0.66), { color: k.pick(['#FFC98A', '#FFBE6A', '#FFD9A0']), emit: k.rnd(0.35, 0.55), anim: 'window' }, { x: ((i + 0.5) / n - 0.5) * w, y: 0.075, z: d / 2 + 0.006 })
  })
  for (const [x, z, ry, w, d] of [[-1.28, 2.42, 0.5, 0.56, 0.33], [-0.42, 2.3, 0.06, 0.62, 0.34], [0.5, 2.36, -0.22, 0.6, 0.34], [-0.86, 3.12, 0.3, 0.58, 0.33], [0.14, 3.16, -0.12, 0.6, 0.33]]) { hanok(x, z, ry, w, d, 1.16); k.lamp(x + Math.sin(ry) * 0.45, H(x, z) + 0.14, z + Math.cos(ry) * 0.45, { power: 1.1, reach: 0.6, color: '#FFB24A' }) }
  for (const [x, z] of [[0.02, 2.66], [0.85, 3.0], [-0.38, 3.5], [0.62, 3.55], [-1.5, 3.1]]) post(k, x, z, H(x, z) - 0.01, 0.24, 0.7, 0.95)
  for (const [x, z, a] of [[0.05, 2.78, 1], [-0.05, 2.82, 4], [0.7, 3.4, 2]]) k.figure(x, z, { y: H(x, z), s: 0.68, ry: a })

  // ---------- the city round the hill
  const LIT = ['#FFC070', '#FFD493', '#FFE3B8', '#cfe6f2'], NEON = ['#ff4f86', '#4fd0ff', '#ffcf4a', '#7cf0b0', '#ff6a4a']
  const block = (a: number, r: number, w: number, h: number, i: number) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; k.in({ x, z, y: 0.02, ry: a + k.rnd(-0.12, 0.12) }, () => {
    const d = w * 0.85, rows = Math.max(2, Math.round((h - 0.1) / 0.12)), c = k.pick(['#8d939b', '#a69c8e', '#7c8088', '#b3a896', '#6f7a86']); k.add(walls(w, h, d), { color: c, grain: 0.25, vary: 0.1 }); k.add(k.box(w, 0.03, d, 0), { color: '#5d6168', grain: 0.5 }, { y: h - 0.02 }); k.add(walls(w * 0.35, 0.09, d * 0.35), { color: '#6b6f76' }, { y: h })
    for (const ry of [0, 1.5708, 3.1416, -1.5708]) k.in({ ry }, () => { const S = Math.abs(ry) === 1.5708, L = S ? d : w; panes(k, L * 0.92, 0.09, 0.09 + 0.12 * (rows - 1), (S ? w : d) / 2, 3, rows, 0.076, 0.066, { on: S ? 0.32 : 0.56, color: LIT }) })
    if (i % 3 === 0) { const c2 = NEON[(i / 3) % 5]; k.add(k.box(0.035, h * 0.42, 0.07, 0), { color: c2, emit: 0.75, anim: 'flicker' }, { x: w / 2 - 0.05, y: h * 0.4, z: d / 2 + 0.03 }); k.lamp(w / 2, h * 0.5, d / 2 + 0.16, { power: 0.5, reach: 0.4, color: c2 }) } else if (i % 3 === 1) k.lamp(0, 0.12, d / 2 + 0.16, { power: 0.8, reach: 0.5, color: '#FFB865' })
  }) }
  { let i = 0; for (const [a, r, w, h] of [[0.92, 3.6, 0.42, 0.62], [1.12, 3.75, 0.4, 0.95], [1.3, 3.45, 0.42, 0.8], [1.5, 3.7, 0.44, 1.2], [1.72, 3.5, 0.4, 0.9], [1.95, 3.7, 0.42, 1.1], [2.2, 3.6, 0.4, 0.7], [2.5, 3.6, 0.42, 0.95], [2.8, 3.7, 0.42, 0.75], [3.1, 3.65, 0.42, 1.0], [3.4, 3.7, 0.42, 0.7], [3.7, 3.65, 0.44, 0.9], [4.0, 3.6, 0.4, 1.1], [4.25, 3.7, 0.42, 0.8], [4.48, 3.55, 0.42, 1.25], [4.7, 3.75, 0.4, 0.85], [4.92, 3.5, 0.42, 1.05], [5.12, 3.72, 0.4, 0.75], [5.32, 3.45, 0.38, 0.66], [5.55, 3.75, 0.36, 0.42], [0.72, 3.85, 0.34, 0.4], [1.42, 2.95, 0.36, 0.55], [1.75, 2.9, 0.34, 0.7], [4.55, 2.9, 0.36, 0.6], [4.86, 2.85, 0.36, 0.5], [5.18, 2.95, 0.34, 0.42], [2.65, 3.1, 0.36, 0.6], [3.55, 3.1, 0.36, 0.65]]) block(a, r, w, h, i++) }

  // ---------- woods: hundreds of small crowns, pines and bare winter oaks
  for (let i = 0, c = 0; i < 5000 && c < 210; i++) { const x = k.rnd(-2.6, 3.0), z = k.rnd() < 0.72 ? k.rnd(-0.6, 2.2) : k.rnd(-2.6, -0.6), y = H(x, z); if (y < 0.2 || y > TOP - 0.04 || Math.abs((x - 0.98) / 2.27 - (z + 0.12) / 2.42) < 0.075 && x > 0.8) continue; c++; const pine = k.rnd() < 0.62, r = k.rnd(0.1, 0.18); k.add(blob(k, r, pine ? 0.95 : 0.85, 0.45, 0), { color: pine ? k.pick(['#2a5638', '#33623c', '#234a33', '#3b6a43']) : k.pick(['#6b5238', '#7a5f42', '#5e4a36']), grain: 0.95, anim: 'sway', vary: 0.16 }, { x, z, y: y + r * 0.6, ry: k.rnd(6) }) }
  for (const [x, z, s] of [[-0.62, 0.72, 0.4], [-0.35, 0.86, 0.35], [0.15, 0.92, 0.36], [-1.05, 0.1, 0.4], [1.3, -0.4, 0.4]]) k.in({}, () => { const y = H(x, z) - 0.02; k.add(k.tube([[x, y, z], [x + 0.03, y + 0.6 * s, z], [x - 0.04, y + 1.1 * s, z]], 0.03 * s, 4, true, 3), { color: '#7a4b35', grain: 0.8 }); for (let i = 0; i < 3; i++) k.add(blob(k, 0.3 * s, 0.45, 0.4), { color: k.pick(['#2a5638', '#33623c']), grain: 0.9, anim: 'sway' }, { x: x + (i - 1) * 0.2 * s, y: y + (0.85 + 0.2 * i) * s, z: z + k.rnd(-0.05, 0.05) }) })
  // undergrowth, azaleas and young pines on the hill; gardens round the hanok houses and small trees in the streets
  const green = { leaf: ['#2f5f3c', '#3f7044', '#28503a', '#5f7a48'], blossom: ['#c8486a', '#e0a0b0', '#e8b04a'] }
  k.foliage(330, () => { const x = k.rnd(-2.8, 3.1), z = k.rnd(-1.2, 2.5), y = H(x, z); return y < 0.13 || y > TOP - 0.02 || k.noise(x * 2.6, z * 2.6, 4) < -0.05 || (Math.abs((x - 0.98) / 2.27 - (z + 0.12) / 2.42) < 0.07 && x > 0.8) ? null : [x, z, y - 0.02, k.rnd(0.11, 0.24)] }, { ...green, kinds: ['tree', 'bush', 'bush', 'tuft'] })
  k.foliage(330, () => { const a = k.rnd(6.283), r = k.rnd(2.2, 3.98), x = Math.sin(a) * r, z = Math.cos(a) * r; const near = [[-1.28, 2.42], [-0.42, 2.3], [0.5, 2.36], [-0.86, 3.12], [0.14, 3.16]].some(([p, q]) => Math.abs(x - p) < 0.5 && Math.abs(z - q) < 0.34); return near || H(x, z) > 0.2 || k.noise(x * 1.7 + 2, z * 1.7) < -0.02 ? null : [x, z, H(x, z) * smooth(1, 0.8, r / 4.5) - 0.16 * smooth(0.8, 1, r / 4.5) - 0.01, k.rnd(0.13, 0.28)] }, { ...green, kinds: ['tree', 'bush', 'flower', 'tuft'] })
  for (let i = 0; i < 12; i++) { const a = k.rnd(-1.4, 1.4), r = k.rnd(1.2, 2.1), x = Math.sin(a) * r, z = Math.cos(a) * r - 0.35; k.lamp(x, H(x, z) + 0.12, z, { power: 0.75, reach: 0.5, color: '#FFB24A' }) } // path lights among the trees

  // ---------- light on the tower
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.35; k.lamp(Math.sin(a) * 0.5, TOP + 0.5, -0.35 + Math.cos(a) * 0.5, { power: 2.2, reach: 0.95, color: '#FFC07A' }) }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; k.lamp(Math.sin(a) * 0.6, TOP + 1.7, -0.35 + Math.cos(a) * 0.6, { power: 1.1, reach: 0.5, color: '#FFD09A' }) }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; k.lamp(Math.sin(a) * 0.28, TOP + 3.08, -0.35 + Math.cos(a) * 0.28, { power: 1.0, reach: 0.6, color: '#ffd9b0' }) }
  for (const [x, z] of [[0.75, 0.55], [-0.75, 0.55], [0, 0.65]]) k.lamp(x, TOP + 0.2, z, { power: 0.9, reach: 0.6 })
  for (let i = 0; i < 13; i++) { const a = 0.75 + i * 0.4, r = 3.25; k.lamp(Math.sin(a) * r, 0.35, Math.cos(a) * r, { power: 0.8, reach: 0.8, color: '#FFB865' }) }
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
  for (let i = 0; i < 9; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 2.3, k.rnd(0.5, 0.9), Math.sin(a) * 2.3, k.rnd(0.6, 0.9), 0.1) }
}
