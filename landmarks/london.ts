import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Kit, type Geo, type P3, type P2, type M, type Anim, mix, smooth, lerp } from '../tools/kit.ts'

// ---------- light-weight parts, also used by the other miniatures of this set (the kit's trees cost 800 to 1500 points each)
/** Weld and give soft normals: about a fifth of the points. */
export const soft = (g: Geo): Geo => { const c = g.clone(); for (const n of ['normal', 'uv', 'color']) c.deleteAttribute(n); const w = mergeVertices(c, 1e-4); w.computeVertexNormals(); return w }
/** A lumpy ball for foliage, 42 points (or 12 with detail 0). */
export function blob(k: Kit, r: number, detail = 1, rough = 0.3): Geo {
  const g = soft(new THREE.IcosahedronGeometry(r, detail)), p = g.getAttribute('position'), o = k.rnd(90)
  for (let i = 0; i < p.count; i++) { const f = 1 + rough * k.noise((p.getX(i) / r) * 1.7 + o, (p.getY(i) / r) * 1.7, (p.getZ(i) / r) * 1.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f) }
  g.computeVertexNormals(); return g
}
/** A flat bar seen from the side: 4 points. face is the way it looks. */
export function strip(k: Kit, a: P3, b: P3, w: number, face: P3 = [0, 0, 1]): Geo {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), s = B.clone().sub(A).cross(new THREE.Vector3(...face)).normalize().multiplyScalar(w / 2)
  const q = (v: THREE.Vector3, m: number): P3 => [v.x + s.x * m, v.y + s.y * m, v.z + s.z * m]
  return k.soup([q(A, 1), q(B, 1), q(B, -1), q(A, 1), q(B, -1), q(A, -1)])
}
/** Bar without end caps: 16 points for 4 sides. */
export function rod(a: P3, b: P3, r: number, seg = 4, r2 = r): Geo {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r2, r, A.distanceTo(B), seg, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()))
  return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)
}
/** Flat arched pane facing +z, base on y = 0. point 0 = round, 0.6 = gothic, -1 = square head. */
export function pane(k: Kit, w: number, h: number, point = 0, seg = 5): Geo {
  const r = w / 2, l: P2[] = [[-r, 0], [r, 0]]
  if (point < 0) l.push([r, h], [-r, h]); else for (let i = 0; i <= seg; i++) { const a = (Math.PI * i) / seg; l.push([Math.cos(a) * r, h - r * (1 + point) + Math.pow(Math.sin(a), 1 - point * 0.35) * r * (1 + point)]) }
  const o: P3[] = []; for (let i = 1; i < l.length - 1; i++) o.push([...l[0], 0] as P3, [...l[i], 0] as P3, [...l[i + 1], 0] as P3); return k.soup(o)
}
/** Lit window with a stone surround. */
export function win(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { ry?: number; point?: number; color?: string; emit?: number; frame?: M } = {}) {
  k.in({ x, y, z, ry: o.ry ?? 0 }, () => {
    if (o.frame) k.add(pane(k, w * 1.45, h * 1.16, o.point ?? 0), o.frame, { y: -h * 0.05, z: 0.006 })
    k.add(pane(k, w, h, o.point ?? 0), { color: o.color ?? k.pick(['#FFC070', '#FFB24A', '#FFD08A']), emit: o.emit ?? k.rnd(0.22, 0.45), anim: 'window' }, { z: 0.013 })
  })
}
export const bulbGeo = (r: number) => soft(new THREE.OctahedronGeometry(r, 0))
export function bulb(k: Kit, x: number, y: number, z: number, r: number, color = '#FFB24A', emit = 0.9, anim: Anim = 'twinkle') { k.add(bulbGeo(r), { color, emit, anim }, { x, y, z }) }
/** Palm with soft single-skin fronds: about 170 points. */
export function palm(k: Kit, x: number, z: number, y: number, s: number, o: { lean?: number; dir?: number; h?: number; n?: number; leaf?: string } = {}) {
  const lean = o.lean ?? k.rnd(0.1, 0.4), H = o.h ?? k.rnd(1.3, 1.7), n = o.n ?? 9
  k.in({ x, y, z, ry: o.dir ?? k.rnd(6.283), s }, () => {
    k.add(soft(k.tube([[0, -0.05, 0], [lean * 0.25, H * 0.4, 0], [lean * 0.65, H * 0.75, 0], [lean, H, 0]], 0.045, 5, true, 5)), { color: '#7d6549', grain: 0.8 })
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k.rnd(0.45), d = k.rnd(0.62, 0.85), up = k.rnd(0.1, 0.5), c = Math.cos(a), q = Math.sin(a), l: P3[] = [], m = 4
      const P = (t: number): P3 => [lean + c * d * t * (1 - 0.12 * t), H + up * Math.sin(t * 2) * 0.7 - 0.75 * t * t * d, q * d * t * (1 - 0.12 * t)]
      for (let j = 0; j < m; j++) { const A = P(j / m), B = P((j + 1) / m), W = (t: number) => 0.13 * Math.sin(Math.PI * (0.1 + 0.88 * t)); for (const e of [-1, 1]) { const w0 = W(j / m) * e, w1 = W((j + 1) / m) * e, C: P3 = [B[0] - q * w1, B[1] - Math.abs(w1) * 0.6, B[2] + c * w1], D: P3 = [A[0] - q * w0, A[1] - Math.abs(w0) * 0.6, A[2] + c * w0]; if (e > 0) l.push(A, C, B, A, D, C); else l.push(A, B, C, A, C, D) } }
      k.add(soft(k.soup(l)), { color: o.leaf ?? k.pick(['#2f7a3c', '#3c8a45', '#276a38']), grain: 0.25, anim: 'sway' })
    }
  })
}
/** Round-headed tree, about 200 points. */
export function leafy(k: Kit, x: number, z: number, y: number, s: number, o: { leaf?: readonly string[]; n?: number; flat?: number; lights?: string } = {}) {
  const n = o.n ?? 4, f = o.flat ?? 1
  k.in({ x, y, z, ry: k.rnd(6.283), s }, () => {
    k.add(soft(rod([0, -0.05, 0], [k.rnd(-0.05, 0.05), 0.6, 0], 0.07, 5, 0.045)), { color: '#4a3526', grain: 0.8 })
    for (let i = 0; i < n; i++) { const a = i * 2.2 + k.rnd(0.5), r = i ? 0.25 * (2 - f) : 0; k.add(blob(k, k.rnd(0.28, 0.4)), { color: k.pick(o.leaf ?? ['#2c5a35', '#356a3b', '#274f33']), grain: 0.9, anim: 'sway' }, { x: Math.cos(a) * r, y: 0.75 + k.rnd(0.22) * f, z: Math.sin(a) * r, sy: f }) }
    if (o.lights) for (let i = 0; i < 9; i++) { const a = k.rnd(6.28), q = k.rnd(0.25, 0.5); bulb(k, Math.cos(a) * q, 0.95 + k.rnd(-0.25, 0.25) * f, Math.sin(a) * q, 0.022, o.lights) }
  })
}
/** Winter tree: forked bars, about 130 points. */
export function bare(k: Kit, x: number, z: number, y: number, s: number, lights?: string) {
  k.in({ x, y, z, ry: k.rnd(6.283), s }, () => {
    const m = { color: '#5a4636', grain: 0.8 }; k.add(rod([0, -0.05, 0], [0.02, 0.5, 0], 0.05, 5, 0.035), m)
    for (let i = 0; i < 8; i++) { const a = i * 0.9 + k.rnd(0.5), h = k.rnd(0.35, 0.55), r = k.rnd(0.25, 0.4), e: P3 = [Math.cos(a) * r, h + k.rnd(0.3, 0.55), Math.sin(a) * r]; k.add(rod([0.02, h, 0], e, 0.018, 3, 0.006), m); if (lights) { bulb(k, ...e, 0.03, lights); bulb(k, e[0] * 0.55, (h + e[1]) / 2, e[2] * 0.55, 0.025, lights) } }
  })
}
/** Small house with a pitched roof and lit windows, 60 to 90 points. Front is +z. */
export function cottage(k: Kit, x: number, z: number, y: number, w: number, h: number, d: number, o: { ry?: number; wall?: string; roof?: string; rows?: number; cols?: number; flat?: boolean; chimney?: boolean; lit?: number; back?: boolean; ends?: boolean } = {}) {
  k.in({ x, y, z, ry: o.ry ?? 0 }, () => {
    k.add(k.box(w, h, d, 0), { color: o.wall ?? '#a58d72', grain: 0.4 })
    if (!o.flat) k.add(k.gable(w * 1.08, w * 0.42, d * 1.12), { color: o.roof ?? '#5b4a44', grain: 0.5 }, { y: h }); else k.add(k.box(w * 1.06, h * 0.05, d * 1.06, 0), { color: o.roof ?? '#6f6a63', grain: 0.4 }, { y: h })
    if (o.chimney) k.add(k.box(w * 0.14, w * 0.3, w * 0.14, 0), '#6d4a3c', { x: w * 0.3, y: h + w * 0.2 })
    const R = o.rows ?? 1, C = o.cols ?? 2
    for (const s of o.back === false ? [1] : [1, -1]) for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (k.rnd() < (o.lit ?? 0.75)) win(k, ((c + 0.5) / C - 0.5) * w * 0.9 * s, ((r + 0.28) / R) * h, (d / 2) * s, (w / C) * 0.42, (h / R) * 0.46, { ry: s > 0 ? 0 : Math.PI, point: -1 })
    if (o.ends) for (const s of [1, -1]) for (let r = 0; r < R; r++) for (const c of [-0.22, 0.22]) if (k.rnd() < (o.lit ?? 0.75)) win(k, (w / 2) * s, ((r + 0.28) / R) * h, c * d, d * 0.17, (h / R) * 0.46, { ry: (s * Math.PI) / 2, point: -1 })
  })
}
/** Flowering shrubs, about 30 points each (the kit's cost 86). place(i) gives [x, z, y, size] or null. */
export function blooms(k: Kit, n: number, place: (i: number) => [number, number, number, number] | null, blossom: readonly string[], leaf: readonly string[] = ['#2f6438', '#3f7d42', '#27583a']) {
  for (let i = 0; i < n; i++) { const p = place(i); if (!p) continue; const c = k.pick(blossom); k.in({ x: p[0], z: p[1], y: p[2], s: p[3], ry: k.rnd(6.283) }, () => { k.add(blob(k, 0.46, 0, 0.5), { color: k.pick(leaf), grain: 0.7, anim: 'sway', vary: 0.18 }, { y: 0.28 }); for (let j = 0; j < 4; j++) { const a = j * 1.7 + k.rnd(1), q = k.rnd(0.12, 0.38); k.add(bulbGeo(0.13), { color: c, grain: 0.1, vary: 0.12, anim: 'sway' }, { x: Math.cos(a) * q, y: k.rnd(0.5, 0.68), z: Math.sin(a) * q }) } }) }
}
/** Small drum with soft shading: 18 points for 8 sides instead of 50. */
export const band = (rt: number, rb: number, h: number, seg = 8): Geo => soft(new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0))
/** Skin over a list of rings with equal point counts, closed at both ends. */
export function loft(rings: P3[][], caps = true): Geo {
  const n = rings[0].length, pos = rings.flat(2), ix: number[] = []
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; ix.push(a, b, d, a, d, c) }
  if (caps) for (const [r, f] of [[0, 1], [rings.length - 1, 0]]) { const m = pos.length / 3, q = rings[r].reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); pos.push(...q); for (let j = 0; j < n; j++) { const a = r * n + j, b = r * n + ((j + 1) % n); if (f) ix.push(m, b, a); else ix.push(m, a, b) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
/** Town house or tower block without a floor: 20 points and 4 per lit window row. Lit on the +z side and one end. */
export function block(k: Kit, x: number, z: number, y: number, w: number, h: number, o: { ry?: number; wall?: string; rows?: number; lit?: number; roof?: string; colors?: readonly string[] } = {}) {
  const r = w / 2, F = (a: P3, b: P3, c: P3, d: P3): P3[] => [a, b, c, a, c, d]
  k.in({ x, y: y - 0.02, z, ry: o.ry ?? 0 }, () => {
    k.add(k.soup([...F([-r, 0, r], [r, 0, r], [r, h, r], [-r, h, r]), ...F([r, 0, -r], [-r, 0, -r], [-r, h, -r], [r, h, -r]), ...F([r, 0, r], [r, 0, -r], [r, h, -r], [r, h, r]), ...F([-r, 0, -r], [-r, 0, r], [-r, h, r], [-r, h, -r])]), { color: o.wall ?? '#b9a58c', grain: 0.15 })
    if (o.roof) { const e = r * 1.12, t = h + w * 0.42; k.add(k.soup([[-e, h, e], [e, h, e], [e, t, 0], [-e, h, e], [e, t, 0], [-e, t, 0], [e, h, -e], [-e, h, -e], [-e, t, 0], [e, h, -e], [-e, t, 0], [e, t, 0], [e, h, e], [e, h, -e], [e, t, 0], [-e, h, -e], [-e, h, e], [-e, t, 0]]), { color: o.roof, grain: 0.3 }) }
    else k.add(k.soup(F([-r, h, r], [r, h, r], [r, h, -r], [-r, h, -r])), { color: o.wall ?? '#b9a58c', grain: 0.15 })
    const n = o.rows ?? 1, H = h / n
    for (let i = 0; i < n; i++) if (k.rnd() < (o.lit ?? 0.75)) k.add(k.at(new THREE.PlaneGeometry(w * 0.62, H * 0.42), { y: (i + 0.55) * H, z: r + 0.006 }), { color: k.pick(o.colors ?? ['#FFB24A', '#FFD08A', '#FFE3B8', '#ff9a4a']), emit: k.rnd(0.25, 0.7), anim: 'window' })
    if (k.rnd() < 0.5) k.add(k.at(new THREE.PlaneGeometry(w * 0.5, H * 0.42), { ry: Math.PI / 2, x: r + 0.006, y: 0.55 * H }), { color: '#FFC070', emit: 0.4, anim: 'window' })
  })
}
/** White water along a shore: a flat band between two outlines of equal length. */
export function surf(k: Kit, inner: P2[], outer: P2[], y = 0.056, foam = 0.85, closed = true) {
  const l: P3[] = [], n = inner.length
  for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, a = inner[i], b = inner[j], c = outer[j], d = outer[i]; l.push([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y - 0.004, c[1]], [a[0], y, a[1]], [c[0], y - 0.004, c[1]], [d[0], y - 0.004, d[1]]) }
  const g = k.soup(l), nn = g.getAttribute('normal'); for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); k.water(g, { color: '#1b5a72', foam })
}
/** A smooth boulder, 42 points (the kit's rock is 240). */
export function boulder(k: Kit, x: number, y: number, z: number, s: number, color = '#6f6558', moss = 0.4) { k.add(blob(k, s, s > 0.16 ? 1 : 0, 0.75), { color, grain: 0.95, moss, vary: 0.15 }, { x, y, z, ry: k.rnd(6.28), sy: k.rnd(0.6, 1) }) }
/** Where the island's surface really is: k.island lowers the outer fifth towards the rim. */
export const onGround = (h: (x: number, z: number) => number, x: number, z: number) => { const r = Math.hypot(x, z) / 4.5; return h(x, z) * smooth(1, 0.8, r) - 0.16 * smooth(0.8, 1, r) }
/** Soft ring of mist that melts the rim into the globe. */
export function rim(k: Kit, n = 24, alpha = 0.18, color = '#9fc4dc') { for (let i = 0; i < n; i++) { const a = ((i + k.rnd(0.7)) / n) * 6.283; k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.1), alpha, color) } }

// ---------- Tower Bridge. It crosses the Thames north to south; the river runs west to east. Seen from upstream, near the south bank.
export const meta = { viewFrom: 247, height: 4.5, radius: 4.5 }
export const bakeOptions = { fine: 0.42, coarse: 1.9 }
const STONE = '#b3a184', PALE = '#cbbd9f', SLATE = '#5f7890', BLUE = '#3f93c8', WHITE = '#c3d6e2', GOLD = { color: '#e0a83e', metal: 0.7, grain: 0.1 }

function tower(k: Kit, front: number) {
  const stone = { color: STONE, grain: 0.6, moss: 0.12 }, pale = { color: PALE, grain: 0.45 }, w = 0.88, d = 0.98
  // granite pier with pointed cutwaters
  const pier = (x: number, z: number, h: number): Geo => k.hull([[-x, 0, -z * 0.62], [x, 0, -z * 0.62], [-x, 0, z * 0.62], [x, 0, z * 0.62], [0, 0, z], [0, 0, -z], [-x, h, -z * 0.62], [x, h, -z * 0.62], [-x, h, z * 0.62], [x, h, z * 0.62], [0, h, z], [0, h, -z]])
  k.add(pier(0.64, 1.42, 0.62), { color: '#857a69', grain: 0.9, moss: 0.55 }, { y: -0.08 }); k.add(pier(0.69, 1.5, 0.07), pale, { y: 0.53 })
  // ground storey: the road runs through an arch
  k.add(k.extrude([[-d / 2, 0], [d / 2, 0], [d / 2, 0.98], [-d / 2, 0.98]], w, [k.archPoints(0, 0.0001, 0.52, 0.76, 8, 0.25)]), stone, { y: 0.6, ry: Math.PI / 2 })
  k.add(k.box(w, 1.8, d, 0), stone, { y: 1.58 })
  for (const y of [1.54, 2.12, 2.66, 3.3]) k.add(k.box(w + 0.07, 0.055, d + 0.07, 0), pale, { y })
  // four octagonal corner turrets with stone spires
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.in({ x: sx * w * 0.5, z: sz * d * 0.5 }, () => {
    k.add(k.cyl(0.135, 0.14, 3.02, 8, true), stone, { y: 0.6 })
    for (const y of [0.6, 1.53, 2.11, 2.65, 3.28]) k.add(band(0.165, 0.155, 0.075), pale, { y })
    k.add(band(0.155, 0.135, 0.09), pale, { y: 3.58 }); k.add(k.cone(0.15, 0.56, 8), { color: '#8d99a0', grain: 0.5 }, { y: 3.67 })
    k.add(rod([0, 4.18, 0], [0, 4.34, 0], 0.012, 4), GOLD); k.add(bulbGeo(0.032), GOLD, { y: 4.25 })
    for (const y of [1.75, 2.3, 2.88]) win(k, sx * 0.0, y, sz * 0.133, 0.045, 0.24, { ry: sz > 0 ? 0 : Math.PI, point: 0.5, emit: 0.3 })
    for (const y of [2.3, 3.36]) win(k, sx * 0.133, y, 0, 0.045, 0.2, { ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2, point: 0.5, emit: 0.3 })
  })
  // windows, storey by storey
  for (const s of [0, 1]) k.in({ ry: s * Math.PI }, () => {
    const z = d / 2, f = { color: '#d9cdb2', grain: 0.3 }
    win(k, 0, 0.72, z, 0.17, 0.42, { point: 0.5, frame: f, emit: 0.5 })
    for (const x of [-0.22, 0.22]) win(k, x, 0.86, z, 0.075, 0.28, { point: 0.5, frame: f })
    win(k, 0, 1.68, z, 0.2, 0.37, { point: 0.5, frame: f, emit: 0.55 }); for (const x of [-0.23, 0.23]) win(k, x, 1.7, z, 0.1, 0.3, { point: 0.5, frame: f })
    for (const x of [-0.22, 0, 0.22]) { win(k, x, 2.24, z, 0.1, 0.3, { point: 0.5, frame: f }); win(k, x, 2.8, z, 0.11, 0.36, { point: 0.5, frame: f }) }
    k.add(k.box(0.62, 0.05, 0.1, 0), pale, { y: 1.6, z: z + 0.04 }); k.add(k.box(0.62, 0.07, 0.015, 0), pale, { y: 1.62, z: z + 0.085 })
  })
  for (const s of [-1, 1]) for (const z of [-0.24, 0, 0.24]) { win(k, (s * w) / 2, 1.72, z, 0.1, 0.3, { ry: (s * Math.PI) / 2, point: 0.5, frame: pale }); win(k, (s * w) / 2, 2.24, z, 0.1, 0.3, { ry: (s * Math.PI) / 2, point: 0.5, frame: pale }) }
  // steep slate roof, a gabled dormer on each side, gilded crest
  k.add(k.frustum(w * 0.92, d * 0.92, 0.2, 0.3, 0.82), { color: SLATE, grain: 0.55 }, { y: 3.34 })
  for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2, y: 3.34 }, () => {
    const z = (i % 2 ? w : d) / 2 - 0.05
    k.add(k.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.24], [0, 0.56], [-0.2, 0.24]], 0.14), stone, { z }); win(k, 0, 0.06, z + 0.07, 0.15, 0.28, { point: 0.5, frame: { color: '#d9cdb2', grain: 0.3 }, emit: 0.5 })
    k.add(bulbGeo(0.024), GOLD, { y: 0.58, z }); for (const e of [-1, 1]) k.add(k.cone(0.035, 0.2, 4), pale, { x: e * 0.2, y: 0.22, z })
  })
  k.add(k.box(0.24, 0.05, 0.34, 0), GOLD, { y: 4.15 }); k.add(k.cyl(0.05, 0.07, 0.12, 6), { color: SLATE }, { y: 4.19 }); k.add(k.cone(0.07, 0.2, 6), GOLD, { y: 4.3 }); k.add(rod([0, 4.45, 0], [0, 4.62, 0], 0.01), GOLD)
  // light: low floods on the pier, a warm arch, a faint glow high up
  for (const s of [-1, 1]) { for (const x of [-0.3, 0.3]) k.lamp(x, 0.74, s * (d / 2 + 0.36), { power: s === front ? 1.9 : 1.6, reach: 0.98, color: '#ffb765' }); for (const x of [-0.24, 0.24]) k.lamp(x, 1.68, s * (d / 2 + 0.24), { power: 0.75, reach: 0.72, color: '#ffb765' }); k.lamp(0, 3.4, s * (d / 2 + 0.22), { power: 0.4, reach: 0.5, color: '#ffc27a' }); k.lamp(s * 0.72, 3.0, 0, { power: 0.4, reach: 0.6, color: '#ffc27a' }) }
  k.lamp(0, 1.12, 0, { power: 1.1, reach: 0.6, color: '#ff9f45' })
}

/** One suspension chain: two stiffened crescents hung from the tower and the shore gate, with rods down to the road. */
function chain(k: Kit, z: number) {
  const seg = (a: P2, b: P2, bow: number, sag: number, n: number) => {
    const f = (t: number, dep: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - (sag + dep) * 4 * t * (1 - t), z], up = (t: number) => f(t, 0), lo = (t: number) => f(t, bow)
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n; k.add(rod(up(t), up(u), 0.03), { color: BLUE, grain: 0.1, vary: 0 }); k.add(rod(lo(t), lo(u), 0.03), { color: BLUE, grain: 0.1, vary: 0 }); k.add(strip(k, i % 2 ? up(t) : lo(t), i % 2 ? lo(u) : up(u), 0.03), { color: WHITE, grain: 0.1 }); if (i) k.add(strip(k, up(t), lo(t), 0.026), { color: WHITE, grain: 0.1 }) }
    for (let i = 1; i < n; i++) { const p = lo(i / n); if (p[1] > 0.86) k.add(strip(k, p, [p[0], 0.72, z], 0.016), { color: WHITE, grain: 0.1 }) }
    for (let i = 0; i <= n * 1.5; i++) { const p = up(i / n / 1.5); bulb(k, p[0], p[1] + 0.045, p[2], 0.02, i % 2 ? '#FFD08A' : '#bfe4ff', 0.8) }
  }
  seg([1.98, 2.92], [3.38, 0.98], 0.24, 0.16, 8); seg([3.38, 0.98], [3.96, 1.72], 0.1, 0.05, 3)
  k.add(band(0.07, 0.07, 0.05), { color: '#a83a30' }, { x: 3.38, y: 0.98, z: z - 0.025, rx: Math.PI / 2 })
}

export function build(k: Kit) {
  k.in({ ry: -Math.PI / 2 }, () => {   // here x runs along the bridge (left = north bank) and +z looks upstream
    const bankX = (z: number, s: number) => 3.02 + 0.06 * Math.sin(z * 1.3 + s) - 0.5 * smooth(0.9, 2.7, z) - 0.2 * smooth(-0.9, -2.7, z)
    const height = (x: number, z: number) => lerp(-0.14, 0.36 + 0.02 * k.noise(x * 3, z * 3), smooth(0, 0.07, Math.abs(x) - bankX(z, Math.sign(x))))
    k.island({ rings: 25, height, grain: 0.7, moss: 0.35, color: (x, z, y) => (y < 0.2 ? '#6b6152' : mix('#46653a', '#6f7a4c', 0.5 + 0.5 * k.noise(x * 4, z * 4))) })
    k.water(k.sea(4.4, 0.05, 36), { color: '#0e3a4e', foam: 0.1 })
    // embankment walls
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
      const z0 = -3.36 + i * 0.48, z1 = z0 + 0.48, x0 = bankX(z0, s), x1 = bankX(z1, s); if (Math.abs(z0 + 0.24) < 0.4) continue
      k.add(k.box(0.1, 0.5 + k.rnd(0.03), Math.hypot(z1 - z0, x1 - x0) + 0.03, 0), { color: '#8b7f6c', grain: 0.9, moss: 0.55 }, { x: (s * (x0 + x1)) / 2, z: z0 + 0.24, y: -0.06, ry: Math.atan2(s * (x1 - x0), 0.48) })
    }

    for (const s of [-1, 1]) k.in({ x: s * 1.5, ry: s < 0 ? Math.PI : 0 }, () => tower(k, s))
    // high walkways: a soft light inside, white lattice outside
    for (const s of [-1, 1]) {
      const z = s * 0.3
      k.add(k.box(2.06, 0.05, 0.2, 0), { color: BLUE, grain: 0.1 }, { y: 2.76, z }); k.add(k.box(2.06, 0.05, 0.22, 0), { color: BLUE, grain: 0.1 }, { y: 3.1, z })
      k.add(k.box(2.06, 0.2, 0.09, 0), { color: '#ffc988', emit: 0.12, anim: 'none' }, { y: 2.86, z })
      for (const f of [-1, 1]) for (let i = 0; i < 11; i++) { const a = -1.03 + (i * 2.06) / 11, b = a + 2.06 / 11, q = z + f * 0.1; k.add(strip(k, [a, 2.8, q], [b, 3.1, q], 0.026), { color: WHITE, grain: 0.1 }); k.add(strip(k, [a, 3.1, q], [b, 2.8, q], 0.026), { color: WHITE, grain: 0.1 }); if (i) k.add(strip(k, [a, 2.8, q], [a, 3.1, q], 0.03), { color: BLUE, grain: 0.1 }) }
      for (let i = 0; i < 12; i++) bulb(k, -0.96 + i * 0.1745, 2.735, z + s * 0.1, 0.02, i % 2 ? '#FFD08A' : '#bfe4ff', 0.8)
      for (const x of [-0.55, 0.55]) k.lamp(x, 2.55, z + s * 0.24, { power: 0.5, reach: 0.55, color: '#a8dcff' })
    }
    // the raised road leaves
    for (const s of [-1, 1]) k.in({ x: s * 0.9, y: 0.64, rz: s * -0.62, ry: 0 }, () => {
      const L = 0.95, m = (x: number) => -s * x
      k.add(k.box(L, 0.05, 0.62, 0), { color: '#4b5058', grain: 0.5 }, { x: m(L / 2) })
      for (const z of [-0.31, 0.31]) {
        k.add(k.hull([[m(0), -0.2, z - 0.02], [m(0), 0.02, z - 0.02], [m(L), -0.03, z - 0.02], [m(L), 0.02, z - 0.02], [m(0), -0.2, z + 0.02], [m(0), 0.02, z + 0.02], [m(L), -0.03, z + 0.02], [m(L), 0.02, z + 0.02]]), { color: BLUE, grain: 0.15 })
        k.add(k.box(L, 0.025, 0.025, 0), { color: WHITE, grain: 0.1 }, { x: m(L / 2), y: 0.16, z }); for (let i = 0; i < 7; i++) k.add(strip(k, [m((i + 0.2) * (L / 7)), 0.03, z], [m((i + 0.8) * (L / 7)), 0.17, z], 0.02), { color: BLUE, grain: 0.1 })
        bulb(k, m(L), 0.1, z, 0.032, '#ff5a3c', 0.9, 'beacon'); for (let i = 1; i < 5; i++) bulb(k, m((i * L) / 5), -0.17 + i * 0.026, z * 1.08, 0.018, '#FFD08A', 0.8)
      }
      k.lamp(m(0.35), -0.5, 0.2, { power: 0.8, reach: 0.6, color: '#ffb35e' })
    })
    // side spans, parapets, lamps, chains
    for (const s of [-1, 1]) k.in({ ry: s < 0 ? Math.PI : 0 }, () => {
      k.add(k.box(2.35, 0.07, 0.86, 0), { color: '#51565e', grain: 0.5 }, { x: 3.1, y: 0.58 }); k.add(k.box(2.3, 0.09, 0.9, 0), { color: BLUE, grain: 0.15 }, { x: 3.1, y: 0.51 })
      for (const z of [-0.45, 0.45]) { k.add(k.box(2.05, 0.03, 0.03, 0), { color: WHITE, grain: 0.1 }, { x: 2.98, y: 0.77, z }); for (let i = 0; i < 14; i++) k.add(strip(k, [2.0 + i * 0.145, 0.64, z], [2.1 + i * 0.145, 0.78, z], 0.022), { color: BLUE, grain: 0.1 }); chain(k, z); for (const x of [2.35, 2.95]) { bulb(k, x, 0.99, z, 0.03, '#FFC070', 1, 'flicker'); k.add(rod([x, 0.64, z], [x, 0.97, z], 0.01, 3), '#2a3038'); k.lamp(x, 0.96, z * 0.8, { power: 0.42, reach: 0.5 }) } }
      // shore gate: a small tower of the same stone
      k.in({ x: 4.0 }, () => {
        k.add(k.extrude([[-0.52, 0], [0.52, 0], [0.52, 1.0], [-0.52, 1.0]], 0.34, [k.archPoints(0, 0.0001, 0.5, 0.66, 8, 0.2)]), { color: STONE, grain: 0.6 }, { y: 0.62, ry: Math.PI / 2 }); k.add(k.box(0.44, 0.7, 1.2, 0), { color: '#857a69', grain: 0.8, moss: 0.3 }, { y: -0.06 })
        k.add(k.box(0.4, 0.05, 1.1, 0), PALE, { y: 1.6 }); k.add(k.frustum(0.36, 0.9, 0.06, 0.5, 0.36), { color: SLATE, grain: 0.5 }, { y: 1.65 })
        for (const z of [-0.5, 0.5]) { k.add(k.cyl(0.11, 0.12, 1.3, 8, true), { color: STONE, grain: 0.6 }, { y: 0.62, z }); k.add(k.cone(0.13, 0.36, 8), { color: '#8d99a0', grain: 0.5 }, { y: 1.92, z }); k.lamp(-0.32, 0.8, z * 1.3, { power: 0.8, reach: 0.6 }) }
      })
    })
    // a red double-decker waits for the bridge
    k.in({ x: -2.42, y: 0.66, z: 0.17 }, () => {
      const red = { color: '#a3211a', grain: 0.1 }; k.add(k.box(0.44, 0.3, 0.17, 0.02), red, { y: 0.035 }); for (const s of [-1, 1]) for (const y of [0.1, 0.22]) k.add(k.box(0.38, 0.065, 0.005, 0), { color: '#FFD08A', emit: 0.45 }, { y, z: s * 0.087 }); for (const x of [-0.13, 0.14]) for (const z of [-0.07, 0.07]) k.add(k.cyl(0.038, 0.038, 0.03, 7), '#15171b', { x, y: 0.035, z: z - 0.015, rx: Math.PI / 2 })
      for (const y of [0.1, 0.22]) k.add(k.box(0.005, 0.07, 0.13, 0), { color: '#FFD08A', emit: 0.4 }, { x: 0.222, y }); bulb(k, 0.225, 0.07, 0.05, 0.016, '#fff0c8'); bulb(k, 0.225, 0.07, -0.05, 0.016, '#fff0c8'); k.lamp(0.38, 0.1, 0, { power: 0.4, reach: 0.4, color: '#ffe2ae' })
    })
    // a little river boat strung with lights sails through
    k.in({ x: 0.02, y: 0.03, z: 1.95, ry: -0.75, s: 1.3 }, () => {
      k.add(k.hull([[-0.13, 0, -0.42], [0.13, 0, -0.42], [-0.17, 0.15, -0.46], [0.17, 0.15, -0.46], [-0.13, 0, 0.3], [0.13, 0, 0.3], [-0.17, 0.15, 0.32], [0.17, 0.15, 0.32], [0, 0.2, 0.62], [0, 0.03, 0.5]]), { color: '#2d6472', grain: 0.4 }); k.add(k.hull([[-0.172, 0.13, -0.462], [0.172, 0.13, -0.462], [-0.172, 0.165, -0.465], [0.172, 0.165, -0.465], [-0.172, 0.13, 0.322], [0.172, 0.13, 0.322], [-0.175, 0.165, 0.325], [0.175, 0.165, 0.325], [0, 0.215, 0.635], [0, 0.18, 0.62]]), { color: '#c9b48a', grain: 0.3 })
      k.add(k.box(0.24, 0.15, 0.5, 0), { color: '#b98a55', grain: 0.4 }, { y: 0.15, z: -0.1 }); k.add(k.box(0.29, 0.025, 0.57, 0), '#e0d2b4', { y: 0.3, z: -0.1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) win(k, s * 0.12, 0.19, -0.28 + i * 0.12, 0.07, 0.07, { ry: (s * Math.PI) / 2, point: -1, emit: 0.6 })
      k.add(rod([0, 0.3, 0.05], [0, 0.85, 0.05], 0.012), '#5a4636'); for (let i = 0; i <= 5; i++) { const t = i / 5; bulb(k, 0, lerp(0.85, 0.24, t), lerp(0.05, 0.58, t), 0.022, '#FFB24A'); bulb(k, 0, lerp(0.85, 0.33, t), lerp(0.05, -0.38, t), 0.022, '#FFB24A') }
      k.lamp(0, 0.42, 0.55, { power: 1.1, reach: 1.5 }); k.lamp(0, 0.5, -0.5, { power: 0.4, reach: 0.7 })
    })
    // north bank: the White Tower; south bank: warehouses and lit windows
    k.in({ x: -3.62, y: 0.34, z: 1.35 }, () => {
      k.add(k.box(0.62, 0.55, 0.62, 0), { color: '#c4b698', grain: 0.6 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { k.add(k.box(0.15, 0.68, 0.15, 0), { color: '#cfc2a5', grain: 0.6 }, { x: a * 0.29, z: b * 0.29 }); k.add(k.dome(0.085, 1.3, 7), { color: SLATE }, { x: a * 0.29, y: 0.68, z: b * 0.29 }) }
      for (const x of [-0.14, 0, 0.14]) for (const y of [0.1, 0.32]) { win(k, x, y, 0.31, 0.05, 0.11); win(k, 0.31, y, x, 0.05, 0.11, { ry: Math.PI / 2 }) } k.lamp(0.1, 0.12, 0.62, { power: 0.9, reach: 0.6 }); k.lamp(0.6, 0.12, 0.1, { power: 0.8, reach: 0.6 })
    })
    for (const [x, z, w, h, d] of [[3.62, 1.0, 0.42, 0.52, 0.4], [3.62, 1.55, 0.46, 0.4, 0.42], [3.42, 2.05, 0.36, 0.3, 0.36], [3.5, -1.15, 0.44, 0.62, 0.4], [3.5, -1.75, 0.4, 0.44, 0.42], [3.3, -2.3, 0.36, 0.34, 0.36], [-3.5, -1.15, 0.42, 0.5, 0.42], [-3.5, -1.75, 0.42, 0.66, 0.4], [-3.35, -2.3, 0.34, 0.36, 0.36]]) cottage(k, x, z, 0.33, w, h, d, { ry: x > 0 ? -Math.PI / 2 : Math.PI / 2, rows: h > 0.45 ? 3 : 2, cols: 3, wall: k.pick(['#8c5a43', '#9a6a4c', '#a88c69', '#7b5242']), roof: '#4a4d55', chimney: true, back: false, ends: true })
    for (const [x, z] of [[3.16, 0.75], [2.98, 1.62], [2.78, 2.45], [-3.16, 0.75], [-2.98, 1.62], [-2.78, 2.45], [3.1, -1.6], [-3.1, -1.6]]) { bulb(k, x, 0.72, z, 0.04, '#FFC070', 1, 'flicker'); k.add(rod([x, 0.32, z], [x, 0.7, z], 0.013, 3), '#2a3038'); k.lamp(x, 0.74, z, { power: 0.95, reach: 0.85 }) }
    for (const [x, z, s] of [[3.14, 1.3, 0.5], [-3.14, 1.2, 0.5], [-3.0, 2.2, 0.62], [2.98, 2.2, 0.6], [3.3, -0.8, 0.45], [-3.3, -0.8, 0.45]]) bare(k, x, z, 0.34, s, k.pick(['#FFB24A', '#bfe4ff']))
    // evergreen gardens on both banks, ivy on the embankment and the piers
    const spots: P2[] = [[2.98, 2.0], [3.05, 2.6], [3.45, 2.45], [3.72, 1.9], [3.15, 1.0], [3.2, -1.2], [3.1, -2.4], [3.75, -1.5], [-2.95, 2.05], [-3.05, 2.65], [-3.2, 1.9], [-3.1, 1.0], [-3.95, 0.85], [-3.2, -1.2], [-3.1, -2.2], [-3.8, -1.3]]
    const plant = (): [number, number, number, number] | null => {
      const c = k.pick(spots), a = k.rnd(6.283), d = 0.42 * Math.sqrt(k.rnd()), x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d
      return Math.abs(x) < bankX(z, Math.sign(x)) + 0.1 || Math.abs(z) < 0.6 || Math.hypot(x, z) > 4.25 ? null : [x, z, 0.3 * smooth(4.45, 3.7, Math.hypot(x, z)) + 0.02, k.rnd(0.12, 0.25)]
    }
    k.foliage(240, plant, { kinds: ['bush', 'bush', 'tuft', 'tree', 'fern'], leaf: ['#2f6438', '#3f7d42', '#27583a', '#5c8a3f'] }); blooms(k, 45, plant, ['#b8332c', '#e9e2d4'])
    k.foliage(90, i => { const q = i % 2 ? -1 : 1, z = k.rnd(-3, 3); return Math.abs(z) < 0.5 || k.noise(z * 2.3, q * 4) < -0.1 ? null : [q * (bankX(z, q) - 0.05), z, k.rnd(0.14, 0.42), k.rnd(0.1, 0.19)] }, { kinds: ['bush', 'fern'], leaf: ['#2f6438', '#3c753a', '#24522f'] })
    // river mist round the piers
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.mist(s * 1.5 + k.rnd(-0.7, 0.7), 0.12, (i % 2 ? 1 : -1) * k.rnd(1.2, 1.9), k.rnd(0.4, 0.7), 0.12)
    rim(k, 26, 0.24)
  })
}
