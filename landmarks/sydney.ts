import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// The Opera House from the east-north-east, near Mrs Macquarie's Point: north and the open harbour lie to the right, the city to the left (south),
// the Harbour Bridge spans from one side to the other behind. The theatre with the smaller shells is in front, the concert hall behind it.
export const meta = { viewFrom: 80, height: 3.7, radius: 5.4 }
export const bakeOptions = { fine: 0.56, coarse: 1.5 }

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
  k.push({ ry: Math.PI - 100 * D }) // +z is east (bearing 100), +x is north (bearing 10); the camera stands a little further north to look into the shells
  const V3 = (p: P3) => new THREE.Vector3(...p), coast = (z: number) => -2.72 - 0.1 * Math.sin(z * 2.3) - 0.34 * smooth(1.2, 2.8, Math.abs(z + 0.2)) + (z < -1.6 ? 0.55 * smooth(-1.6, -2.4, z) : 0)
  const H = (x: number, z: number) => {
    const land = smooth(0.1, -0.1, x - coast(z)), north = smooth(0.12, -0.05, Math.hypot(x - 2.75, z + 3.2) - 0.92), garden = 0.3 * smooth(0.6, 1.6, z) * smooth(-2.9, -3.4, x)
    return lerp(-0.16, 0.1 + garden + 0.04 * k.noise(x * 2, z * 2), Math.max(land, north))
  }
  k.island({ rings: 24, height: H, grain: 0.75, moss: 0.3, color: (x, z, y) => y < 0.04 ? '#3a4a4c' : z > 0.75 || x > 0 ? mix('#3d6b3c', '#5c7f45', 0.5 + 0.5 * k.noise(x * 3, z * 3)) : mix('#8d8478', '#a59a8b', 0.5 + 0.5 * k.noise(x * 4, z * 4)) })
  k.water(k.sea(4.42, 0.03, 36), { color: '#0c3a58', foam: 0.06 })

  // ---------- the granite podium, broadwalk and monumental steps
  const GR: M = { color: '#b08d78', grain: 0.55, vary: 0.03 }, plan = (pts: P2[], y0: number, y1: number, m: M) => { const n = pts.length, l: P3[] = []; for (let i = 0; i < n; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % n]; l.push([a, y0, b], [c, y0, d], [c, y1, d], [a, y0, b], [c, y1, d], [a, y1, b]) } k.add(k.soup(l), m); const s = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2); k.add(s, m, { y: y1 }) }
  const oct = (x0: number, x1: number, w: number, c: number): P2[] => [[x0, w], [x1 - c, w], [x1, w - c * 1.1], [x1, -w + c * 1.1], [x1 - c, -w], [x0, -w]]
  const PZ = -0.12; k.in({ z: PZ }, () => {
    plan(oct(-3.0, 2.95, 1.85, 0.75), -0.12, 0.15, { color: '#b9a390', grain: 0.6 }); plan(oct(-2.45, 2.55, 1.52, 0.62), 0.14, 0.52, GR)
    for (let i = 0; i < 9; i++) k.add(k.box(0.075, 0.042 * (i + 1), 2.5, 0), GR, { x: -3.08 + i * 0.075, y: 0.13 })
    // long lit slots in the podium wall, bollard lights along the water
    for (const s of [1, -1]) k.in({ ry: s > 0 ? 0 : Math.PI }, () => { for (let i = 0; i < 15; i++) k.add(pane(0.2, 0.085), { color: k.pick(['#FFB95C', '#FFC777', '#FFD9A0']), emit: k.rnd(0.35, 0.65), anim: 'window' }, { x: -2.0 + i * 0.262, y: 0.29, z: 1.53 }); k.add(rib(4.1, 0.035, 0.03), GR, { x: -0.1, y: 0.4, z: 1.52 }) })
    for (let i = 0; i < 16; i++) { const x = -2.7 + i * 0.33; k.add(bulb(0.02), { color: '#FFD9A0', emit: 1 }, { x, y: 0.2, z: x > 2.1 ? 1.75 - (x - 2.1) : 1.78 }) }
  })

  // ---------- the shells: every one a piece of the same kind of sphere, standing on two feet
  const TILE = '#e6e0d2'
  const shell = (foot: number, w: number, A: P2, T: P2, R: number, dir = 1) => { // dir 1 opens to the north (+x), -1 to the south
    const p = V3([foot, 0, w]), a = V3([A[0], A[1], 0]), t = V3([T[0], T[1], 0]), ab = a.clone().sub(p), ac = t.clone().sub(p), nn = ab.clone().cross(ac)
    const cc = p.clone().add(nn.clone().cross(ab).multiplyScalar(ac.lengthSq()).add(ac.clone().cross(nn).multiplyScalar(ab.lengthSq())).multiplyScalar(1 / (2 * nn.lengthSq()))), r0 = cc.distanceTo(p), RR = Math.max(R, r0 * 1.02), un = nn.clone().normalize(); if (un.y < 0) un.negate()
    const C = cc.clone().addScaledVector(un, -Math.sqrt(RR * RR - r0 * r0)), rr = Math.sqrt(Math.max(0.01, RR * RR - C.z * C.z)), a0 = Math.atan2(a.y - C.y, a.x - C.x), a1 = Math.atan2(t.y - C.y, t.x - C.x)
    const nu = 8, nv = 9, S = (u: number, v: number) => { const g = lerp(a0, a1, u), q = new THREE.Vector3(C.x + Math.cos(g) * rr, C.y + Math.sin(g) * rr, 0).sub(C), f = p.clone().sub(C), om = Math.acos(Math.min(1, q.dot(f) / (q.length() * f.length()))), s = Math.sin(om); return f.multiplyScalar(Math.sin((1 - v) * om) / s).add(q.multiplyScalar(Math.sin(v * om) / s)).add(C) }
    for (const side of [1, -1]) {
      const P: number[] = [], N: number[] = [], K: number[] = [], I: number[] = []
      for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const q = S(u / nu, v / nv), n = q.clone().sub(C).normalize(), c = u % 2 ? 0.86 : 1; P.push(q.x, q.y, q.z * side); N.push(n.x, n.y, n.z * side); K.push(c, c, c); if (u < nu && v < nv) { const i = v * (nu + 1) + u, j = i + nu + 1; I.push(i, i + 1, j, i + 1, j + 1, j) } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); k.add(g, { color: TILE, grain: 0.16, vary: 0.02 })
      // concrete edge beam round the mouth
      const e: P3[] = []; for (let v = 0; v <= 8; v++) { const q = S(0, v / 8); e.push([q.x + dir * 0.012, q.y, q.z * side]) } k.add(k.tube(e, 0.018, 4, true, 9), { color: '#c9bfae', grain: 0.2 })
    }
    // glass wall in the mouth: amber, set back, with dark mullions
    const G: P3[] = [], back = 0.09, m = 6, at = (v: number, x: number): P3 => { const q = S(0.0, v), b = back * (1 - 0.35 * v); return [q.x - dir * b, q.y * (1 - 0.05 * v) - 0.01, q.z * x * 0.9] }
    for (let i = 0; i < m; i++) { const u = (i / m) * 0.97, v = ((i + 1) / m) * 0.97; G.push(at(u, 1), at(u, -1), at(v, -1), at(u, 1), at(v, -1), at(v, 1)) } k.add(k.soup(G), { color: '#FFA94A', emit: 0.4, anim: 'none' }); for (const u of [0.22, 0.42, 0.62]) { const a = at(u, 1), b = at(u, -1), c = dir * 0.014; k.add(k.soup([[a[0] + c, a[1], a[2]], [b[0] + c, b[1], b[2]], [b[0] + c, b[1] + 0.018, b[2]], [a[0] + c, a[1], a[2]], [b[0] + c, b[1] + 0.018, b[2]], [a[0] + c, a[1] + 0.018, a[2]]]), '#4a3828') }
    for (const x of [-0.6, -0.2, 0.2, 0.6]) { const l: P3[] = []; for (let i = 0; i < m; i++) { const q = at((i / m) * 0.97, x), r = at(((i + 1) / m) * 0.97, x); q[0] += dir * 0.012; r[0] += dir * 0.012; l.push([q[0], q[1], q[2] - 0.013], [q[0], q[1], q[2] + 0.013], [r[0], r[1], r[2] + 0.01], [q[0], q[1], q[2] - 0.013], [r[0], r[1], r[2] + 0.01], [r[0], r[1], r[2] - 0.01]) } k.add(k.soup(l), '#4a3828') }
    k.lamp(foot + dir * 0.42, 0.16, 0, { power: 0.9, reach: 0.42, color: '#FFB24A' })
  }
  const hall = (x: number, z: number, ry: number, s: number) => k.in({ x, z, y: 0.51, ry, s }, () => {
    shell(1.3, 0.62, [1.98, 1.12], [0.62, 0.74], 1.7); shell(0.5, 0.78, [1.2, 1.74], [-0.22, 1.1], 1.9); shell(-0.36, 0.92, [0.38, 2.4], [-1.08, 1.36], 2.2)
    shell(-1.3, 0.76, [-2.08, 1.5], [-0.72, 1.3], 1.85, -1)
    // low side shells that close the gap between the backs of the two big ones
    for (const s2 of [1, -1]) k.add(k.soup([[-1.24, 0, s2 * 0.72], [-0.42, 0, s2 * 0.88], [-0.95, 1.26, s2 * 0.03]]), { color: '#d5cdbd', grain: 0.2 })
  })
  hall(0.12, -0.92, 0.07, 1.0); hall(0.02, 0.62, -0.07, 0.8)
  // restaurant: two small shells by the steps
  k.in({ x: -2.12, z: -1.28, y: 0.51, s: 0.36, ry: 0.12 }, () => { shell(0.3, 0.7, [1.0, 1.35], [-0.35, 0.8], 1.7); shell(-0.5, 0.7, [-1.2, 1.3], [0.1, 0.8], 1.7, -1) })

  // ---------- the Harbour Bridge
  k.in({ z: -2.8, x: -0.2, ry: 0.17 }, () => {
    const L = 2.62, n = 14, steel = { color: '#7d858d', grain: 0.2, metal: 0.25, vary: 0.04 }, lo = (t: number) => 0.72 + 2.28 * (1 - (2 * t - 1) ** 2), up = (t: number) => 1.72 + 1.68 * (1 - Math.abs(2 * t - 1) ** 2.1), X = (t: number) => lerp(-L, L, t), dk = 1.2
    const bar = (l: Geo[], a: P3, b: P3, r: number) => { const d = V3(b).sub(V3(a)), g = new THREE.CylinderGeometry(r, r, d.length(), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); l.push(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)) }
    for (const z of [-0.2, 0.2]) for (let i = 0; i < n; i++) { const l: Geo[] = [], t = i / n, u = (i + 1) / n; bar(l, [X(t), lo(t), z], [X(u), lo(u), z], 0.032); bar(l, [X(t), up(t), z], [X(u), up(u), z], 0.028); bar(l, [X(t), lo(t), z], [X(t), up(t), z], 0.014); if (i < n / 2) bar(l, [X(t), up(t), z], [X(u), lo(u), z], 0.013); else bar(l, [X(t), lo(t), z], [X(u), up(u), z], 0.013); if (i === n - 1) bar(l, [X(u), lo(u), z], [X(u), up(u), z], 0.014); if (lo(u) > dk + 0.1 && i < n - 1) bar(l, [X(u), lo(u), z], [X(u), dk, z], 0.007); k.add(k.merge(l), steel) }
    { const l: Geo[] = []; for (let i = 0; i <= n; i++) { bar(l, [X(i / n), up(i / n), -0.2], [X(i / n), up(i / n), 0.2], 0.011); if (i % 2) bar(l, [X(i / n), lo(i / n), -0.2], [X(i / n), lo(i / n), 0.2], 0.011) } k.add(k.merge(l), steel) }
    k.add(k.box(7.0, 0.07, 0.52, 0), { color: '#5d6369', grain: 0.4 }, { y: dk - 0.07 }); for (const z of [-0.26, 0.26]) k.add(k.box(7.0, 0.05, 0.012, 0), steel, { y: dk, z })
    // granite pylons, two at each end
    for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) k.in({ x: s * (L + 0.2), z }, () => { const m = { color: '#c0a586', grain: 0.42 }; k.add(k.frustum(0.44, 0.34, 0.38, 0.3, 1.3), m, { y: -0.08 }); k.add(k.frustum(0.34, 0.27, 0.29, 0.23, 0.95), m, { y: 1.22 }); k.add(k.box(0.36, 0.05, 0.3, 0), m, { y: 2.08 }); k.add(k.box(0.25, 0.09, 0.2, 0), m, { y: 2.13 }); k.add(k.extrude(k.archPoints(0, 1.5, 0.08, 0.42, 5), 0.01), { color: '#FFC070', emit: 0.42 }, { z: 0.132 }) })
    for (const s of [-1, 1]) for (const x of [3.12, 3.45]) k.add(k.frustum(0.14, 0.4, 0.12, 0.36, 1.2), { color: '#a89880', grain: 0.6 }, { x: s * x, y: -0.06 })
    // lights: a string along the arch, road lamps, late traffic, the red crown light
    for (let i = 0; i <= 22; i++) { const t = i / 22; k.add(bulb(0.022), { color: '#FFE3B0', emit: 1, anim: i % 4 ? 'none' : 'twinkle' }, { x: X(t), y: up(t) + 0.05, z: 0.21 }) }
    for (let i = 0; i < 15; i++) k.add(bulb(0.02), { color: '#FFC777', emit: 1 }, { x: -3.35 + i * 0.48, y: dk + 0.13, z: 0.25 }); for (let i = 0; i < 12; i++) k.add(bulb(0.014), { color: i % 2 ? '#ff3a2a' : '#fff0cf', emit: 1 }, { x: -3.1 + i * 0.56 + k.rnd(0.2), y: dk + 0.03, z: i % 2 ? 0.1 : -0.1 }); k.add(bulb(0.032), { color: '#ff3a2a', emit: 1, anim: 'beacon' }, { y: up(0.5) + 0.12 })
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; k.lamp(X(t), dk + 0.12, 0.42, { power: 1.5, reach: 0.95, color: '#FFC27A' }) } for (const t of [0.22, 0.5, 0.78]) k.lamp(X(t), lo(t) - 0.12, 0, { power: 1.3, reach: 0.7, color: '#FFD09A' })
    for (const s of [-1, 1]) { k.lamp(s * (L + 0.2), 0.12, 0.72, { power: 2.0, reach: 0.85, color: '#FFB765' }); k.lamp(s * (L + 0.2), 1.32, 0.6, { power: 0.9, reach: 0.5, color: '#FFC98A' }) }
  })

  // ---------- the city on the left, gardens in front of it
  const tower = (x: number, z: number, w: number, h: number, c: string) => k.in({ x, z, y: 0.06, ry: 0.25 + k.rnd(-0.2, 0.2) }, () => { const rows = Math.round((h - 0.12) / 0.11); k.add(walls(w, h, w * 0.85), { color: c, grain: 0.2 }); k.add(k.box(w, 0.03, w * 0.85, 0), '#5d6168', { y: h - 0.02 }); for (const ry of [0, 1.5708, -1.5708]) k.in({ ry }, () => panes(k, w * 0.9, 0.09, 0.09 + 0.11 * (rows - 1), ry ? w / 2 : w * 0.425, 3, rows, 0.07, 0.058, { on: 0.55, color: ['#FFC070', '#FFE3B8', '#FFD493', '#cfe6f2'] })) })
  for (const [x, z, w, h] of [[-3.12, -0.92, 0.36, 1.25], [-3.6, -0.7, 0.38, 1.7], [-3.75, -1.3, 0.34, 1.35], [-3.3, -1.42, 0.28, 0.8], [-3.95, -0.15, 0.36, 1.2], [-3.55, 0.05, 0.32, 0.85], [-3.2, -0.42, 0.28, 0.62], [-3.9, 0.55, 0.3, 0.6]]) tower(x, z, w, h, k.pick(['#8d939b', '#a69c8e', '#75808b', '#b3a896']))
  k.in({ x: -3.98, z: -0.72, y: 0.05 }, () => { k.add(pipe(0.03, 0.025, 1.9, 6), { color: '#b9a98a', metal: 0.4 }); k.add(turn([[0.03, 0], [0.13, 0.12], [0.13, 0.24], [0.07, 0.3], [0.03, 0.34]], 10), { color: '#d9a94a', metal: 0.5 }, { y: 1.85 }); k.add(turn([[0.134, 0], [0.134, 0.05]], 10), { color: '#FFD27A', emit: 0.8 }, { y: 2.0 }); k.add(pipe(0.01, 0.005, 0.4, 4), { color: '#c9c4b8' }, { y: 2.18 }) })
  for (const [x, z, s] of [[-3.0, 1.15, 0.72], [-3.45, 0.98, 0.8], [-3.3, 1.72, 0.85], [-3.8, 1.35, 0.8], [-3.35, 2.3, 0.75], [-2.98, 2.6, 0.6], [3.15, -2.95, 0.55], [2.25, -3.05, 0.5]]) roundTree(k, x, z, H(x, z) - 0.03, s, ['#2f6238', '#3a7040', '#2a5633'], { n: 5, spread: 0.3, h: 0.35 })
  for (const [x, z, s] of [[-2.95, 1.75, 0.55], [-2.9, 0.78, 0.5], [-3.1, 2.1, 0.5]]) palm(k, x, z, H(x, z) - 0.02, s)
  k.foliage(420, () => { const north = k.rnd() < 0.3, x = north ? k.rnd(1.9, 3.6) : k.rnd(-4, -2.7), z = north ? k.rnd(-3.6, -2.3) : k.rnd(0.72, 3.1), y = H(x, z); return y < 0.07 || Math.hypot(x, z) > 4.02 || (north && z > -2.8 && x > 2.5) || k.noise(x * 2.3 + 1, z * 2.3) < -0.08 ? null : [x, z, y - 0.02, k.rnd(0.12, 0.25)] }, { kinds: ['bush', 'bush', 'fern', 'flower', 'tuft'], leaf: ['#3a7040', '#558a48', '#2a5633', '#7a9a5a'], blossom: ['#e0483e', '#f0c03e', '#e8e0d0'] })
  for (const [x, z] of [[-2.95, 0.35], [-3.02, 1.42], [-3.12, 2.45], [-2.98, -0.2]]) post(k, x, z, H(x, z), 0.3, 0.9, 1.0)
  for (const [x, z] of [[3.05, -2.62], [3.4, -2.6], [2.7, -2.7]]) house(k, x, z, H(x, z) - 0.02, 0.3, 0.32, 0.22, 0.24, k.pick(['#c9b08a', '#d5c7ac', '#b98d73']), '#94503c')

  // ---------- ferry and yachts
  k.in({ x: 1.72, z: 2.72, y: 0.02, ry: 0.22, s: 1.05 }, () => { k.add(k.hull([[-0.5, 0.14, -0.14], [-0.5, 0.14, 0.14], [0.5, 0.14, -0.14], [0.5, 0.14, 0.14], [0.68, 0.15, 0], [-0.68, 0.15, 0], [-0.42, -0.02, -0.1], [-0.42, -0.02, 0.1], [0.42, -0.02, -0.1], [0.42, -0.02, 0.1]]), { color: '#2f6b4a', grain: 0.25 }); k.add(walls(0.95, 0.13, 0.26), { color: '#e0cf9c', grain: 0.2 }, { y: 0.14 }); k.add(k.box(1.02, 0.02, 0.3, 0), '#e6dfc9', { y: 0.27 }); k.add(walls(0.66, 0.11, 0.22), { color: '#e0cf9c', grain: 0.2 }, { y: 0.29 }); k.add(k.box(0.74, 0.02, 0.26, 0), '#e6dfc9', { y: 0.4 }); for (const s of [0, Math.PI]) k.in({ ry: s }, () => { panes(k, 0.92, 0.175, 0.175, 0.13, 10, 1, 0.06, 0.065, { on: 1, emit: [0.6, 0.8] }); panes(k, 0.64, 0.315, 0.315, 0.11, 7, 1, 0.058, 0.058, { on: 1, emit: [0.55, 0.75] }) }); for (const s of [-1, 1]) k.add(walls(0.11, 0.08, 0.12), { color: '#e0cf9c' }, { x: s * 0.26, y: 0.42 }); k.add(pipe(0.045, 0.045, 0.14, 8), { color: '#2f6b4a' }, { y: 0.42 }); k.lamp(0, 0.24, 0.34, { power: 1.3, reach: 0.6, color: '#FFC46E' }) })
  for (const [x, z, s, ry] of [[-0.75, 2.75, 0.8, 0.5], [-1.6, 3.15, 0.7, -0.4], [3.35, 1.1, 0.75, 2.4], [0.35, 3.55, 0.65, 0.2]]) k.in({ x, z, s, ry, y: 0.03 }, () => { k.add(k.hull([[-0.28, 0.1, -0.07], [-0.28, 0.1, 0.07], [0.15, 0.1, -0.08], [0.15, 0.1, 0.08], [0.4, 0.13, 0], [-0.22, -0.03, 0], [0.24, -0.03, 0]]), { color: k.pick(['#d9d5ca', '#35608a', '#a8453c']), grain: 0.2 }); k.add(k.bar([0.02, 0.1, 0], [0.02, 0.95, 0], 0.01, 4), '#b9b2a2'); k.add(k.soup([[0.0, 0.92, 0.01], [-0.02, 0.18, 0.02], [-0.32, 0.19, 0.08], [0.04, 0.86, 0], [0.36, 0.17, 0.02], [0.05, 0.19, 0.0]]), { color: '#e0dccf', grain: 0.2 }); k.add(bulb(0.02), { color: '#FFD27A', emit: 1, anim: 'flicker' }, { x: 0.02, y: 0.96 }); k.lamp(0.1, 0.26, 0.1, { power: 0.45, reach: 0.4 }) })

  // ---------- floodlights on the shells: low on the podium, the tips left cool
  for (const [x, z, p, r] of [[-1.55, 1.42, 1.9, 0.85], [-0.55, 1.5, 2.3, 0.95], [0.45, 1.45, 2.1, 0.9], [1.25, 1.25, 1.7, 0.75], [-1.75, 0.3, 1.5, 0.7], [-0.9, -0.15, 1.6, 0.8], [0.1, -0.1, 1.8, 0.85], [0.95, -0.2, 1.6, 0.8], [1.85, -0.45, 1.6, 0.8], [-1.9, -0.6, 1.6, 0.8], [-0.9, -1.72, 1.5, 0.8], [0.4, -1.72, 1.5, 0.8], [1.5, -1.6, 1.3, 0.7], [2.2, 0.55, 1.3, 0.7]]) k.lamp(x, 0.64, z, { power: p * 1.35, reach: r * 1.12, color: '#FFDCB2' })
  for (const x of [-2.2, -1.1, 0, 1.1, 2.0]) k.lamp(x, 0.26, 1.72, { power: 0.8, reach: 0.5, color: '#FFB765' }); k.lamp(-2.75, 0.55, 0, { power: 1.1, reach: 0.7 }); k.lamp(-2.75, 0.55, -0.9, { power: 1.0, reach: 0.7 }); k.lamp(-3.3, 0.3, -1.2, { power: 1.0, reach: 0.6 }); k.lamp(-3.5, 0.3, -0.3, { power: 1.0, reach: 0.6 })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
}
