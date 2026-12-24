/**
 * The miniature kit. Runs in Node, never in the browser.
 * A landmark or scene file describes shapes and lamps; tools/bake.ts turns that into one small file
 * with ambient shadow and warm lamplight already worked out for every point.
 *
 * Space: y is up, ground is y = 0, north is -z, east is +x. Angles are radians.
 * Every shape helper returns a BufferGeometry whose base sits on y = 0 and is centred on x and z.
 */
import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Geo = THREE.BufferGeometry
export type P3 = [number, number, number]
export type P2 = [number, number]

export const ANIM = { none: 0, flicker: 1, twinkle: 2, sway: 3, cloth: 4, beacon: 5, people: 6, window: 7, bobbing: 8 } as const
export type Anim = keyof typeof ANIM

export interface Mat {
  color: string
  /** 0 smooth to 1 rough stone: surface noise in colour and relief. */
  grain?: number
  /** 0 to 1: moss that collects on upward faces and in hollows. */
  moss?: number
  /** 0 to 1: brass, copper, wet stone. */
  metal?: number
  /** 0 to 1: gives out its own light (windows, lanterns, fire). Pair with k.lamp() so it also lights its neighbours. */
  emit?: number
  anim?: Anim | number
  /** Random brightness difference between separate pieces. Default 0.06. */
  vary?: number
}
export type M = Mat | string
export interface Xf { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number }
export interface Lamp { p: THREE.Vector3; color: THREE.Color; power: number; reach: number }
export interface Tri { p: THREE.Vector3[]; n: THREE.Vector3[]; c: THREE.Color; grain: number; moss: number; metal: number; emit: number; anim: number; phase: number; cs?: THREE.Color[] }
export interface WaterTri { p: THREE.Vector3[]; n: THREE.Vector3[]; uv: P2[]; c: THREE.Color; foam: number; fall: number }
export interface Mist { p: P3; size: number; alpha: number; color: THREE.Color }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

export class Kit {
  tris: Tri[] = []
  waters: WaterTri[] = []
  lamps: Lamp[] = []
  mists: Mist[] = []
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()]
  private seed: number
  constructor(seed = 7) { this.seed = seed }

  // ---------- randomness: always this, never Math.random, so bakes are repeatable
  rnd(a = 1, b?: number): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return b === undefined ? r * a : a + r * (b - a)
  }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.rnd() * list.length)] }
  /** Smooth value noise, about -1 to 1. */
  noise(x: number, y: number, z = 0): number {
    const h = (i: number, j: number, k: number) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 ^ 0x5bd1e995); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1 }
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
    const u = f(x - xi), v = f(y - yi), w = f(z - zi), L = (a: number, b: number, t: number) => a + (b - a) * t
    const c = (k: number) => L(L(h(xi, yi, k), h(xi + 1, yi, k), u), L(h(xi, yi + 1, k), h(xi + 1, yi + 1, k), u), v)
    return L(c(zi), c(zi + 1), w)
  }
  fbm(x: number, y: number, oct = 4): number { let a = 0.5, s = 0; for (let i = 0; i < oct; i++) { s += a * this.noise(x, y, i * 7.3); x = x * 2.03 + 11.7; y = y * 2.03 - 5.1; a *= 0.5 } return s }

  // ---------- transform stack
  push(t: Xf): this { this.stack.push(this.top.clone().multiply(mtx(t))); return this }
  pop(): this { if (this.stack.length > 1) this.stack.pop(); return this }
  /** Run fn inside a moved, turned or scaled space. */
  in(t: Xf, fn: () => void): this { this.push(t); fn(); return this.pop() }
  /** n copies around a ring: fn is called in a space whose +z points outwards. */
  ring(n: number, r: number, fn: (i: number, angle: number) => void, from = 0, to = Math.PI * 2): this {
    for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n; this.in({ x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a }, () => fn(i, a)) }
    return this
  }
  /** n copies in a line along x, centred. */
  row(n: number, gap: number, fn: (i: number) => void): this { for (let i = 0; i < n; i++) this.in({ x: (i - (n - 1) / 2) * gap }, () => fn(i)); return this }
  get top() { return this.stack[this.stack.length - 1] }

  // ---------- adding things
  add(geo: Geo, m: M, t?: Xf): this {
    const mat: Mat = typeof m === 'string' ? { color: m } : m
    const g = geo.index ? geo.toNonIndexed() : geo
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    const mx = t ? this.top.clone().multiply(mtx(t)) : this.top
    const nm = new THREE.Matrix3().getNormalMatrix(mx), flip = mx.determinant() < 0
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), col = g.getAttribute('color')
    const c = new THREE.Color(mat.color)
    const v = 1 + (this.rnd() - 0.5) * 2 * (mat.vary ?? 0.06)
    c.multiplyScalar(v)
    const phase = this.rnd()
    for (let i = 0; i < pos.count; i += 3) {
      const ix = flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]
      const p = ix.map(j => V(pos.getX(j), pos.getY(j), pos.getZ(j)).applyMatrix4(mx))
      if (V(0, 0, 0).crossVectors(p[1].clone().sub(p[0]), p[2].clone().sub(p[0])).lengthSq() < 1e-14) continue
      const n = ix.map(j => V(nor.getX(j), nor.getY(j), nor.getZ(j)).applyMatrix3(nm).normalize())
      const tri: Tri = { p, n, c, grain: mat.grain ?? 0.25, moss: mat.moss ?? 0, metal: mat.metal ?? 0, emit: mat.emit ?? 0, anim: typeof mat.anim === 'number' ? mat.anim : ANIM[mat.anim ?? 'none'], phase }
      if (col) tri.cs = ix.map(j => new THREE.Color(col.getX(j), col.getY(j), col.getZ(j)).multiply(c))
      this.tris.push(tri)
    }
    return this
  }
  /** A light that is baked into everything near it. power about 1 for a lantern, 4 to 8 for a floodlight. reach is in units. */
  lamp(x: number, y: number, z: number, o: { color?: string; power?: number; reach?: number; bulb?: number } = {}): this {
    const color = new THREE.Color(o.color ?? '#FFB24A')
    const s = this.top.getMaxScaleOnAxis()
    this.lamps.push({ p: V(x, y, z).applyMatrix4(this.top), color, power: (o.power ?? 1) * s, reach: (o.reach ?? 2) * s })
    if (o.bulb) this.add(this.sphere(o.bulb, 6, 5), { color: o.color ?? '#FFB24A', emit: 1, anim: 'flicker' }, { x, y: y - o.bulb, z })
    return this
  }
  /** Water. fall 0 = still or sea, 1 = waterfall (streaks run along v). foam 0 to 1. Geometry needs uv: v runs downstream. */
  water(geo: Geo, o: { color?: string; foam?: number; fall?: number } = {}, t?: Xf): this {
    const g = geo.index ? geo.toNonIndexed() : geo
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    const mx = t ? this.top.clone().multiply(mtx(t)) : this.top, nm = new THREE.Matrix3().getNormalMatrix(mx)
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), uv = g.getAttribute('uv')
    for (let i = 0; i < pos.count; i += 3) {
      const ix = [i, i + 1, i + 2]
      this.waters.push({
        p: ix.map(j => V(pos.getX(j), pos.getY(j), pos.getZ(j)).applyMatrix4(mx)), n: ix.map(j => V(nor.getX(j), nor.getY(j), nor.getZ(j)).applyMatrix3(nm).normalize()),
        uv: ix.map(j => [uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0] as P2), c: new THREE.Color(o.color ?? '#0d3a52'), foam: o.foam ?? 0.1, fall: o.fall ?? 0,
      })
    }
    return this
  }
  /** A soft puff of mist or glow. alpha 0.05 to 0.5. */
  mist(x: number, y: number, z: number, size: number, alpha = 0.2, color = '#9fc4dc'): this {
    const p = V(x, y, z).applyMatrix4(this.top)
    this.mists.push({ p: [p.x, p.y, p.z], size: size * this.top.getMaxScaleOnAxis(), alpha, color: new THREE.Color(color) }); return this
  }

  // ---------- shapes (base on y = 0)
  /** Box with a small chamfer so edges catch the light. bevel 0 for tiny parts. */
  box(w: number, h: number, d: number, bevel = Math.min(0.03, Math.min(w, h, d) * 0.12)): Geo {
    if (bevel <= 0 || Math.min(w, h, d) < 0.05) return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
    const x = w / 2, y = h / 2, z = d / 2, b = bevel, pts: THREE.Vector3[] = []
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(V(sx * (x - b), sy * (y - b), sz * z), V(sx * (x - b), sy * y, sz * (z - b)), V(sx * x, sy * (y - b), sz * (z - b)))
    return hull(pts).translate(0, y, 0)
  }
  cyl(rTop: number, rBottom: number, h: number, seg = 16, open = false): Geo { return crease(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open).translate(0, h / 2, 0)) }
  cone(r: number, h: number, seg = 12): Geo { return crease(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0)) }
  sphere(r: number, w = 14, h = 10): Geo { return new THREE.SphereGeometry(r, w, h).translate(0, r, 0) }
  /** Half sphere standing on its flat side. squash > 1 is taller. */
  dome(r: number, squash = 1, seg = 20): Geo { return new THREE.SphereGeometry(r, seg, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1) }
  torus(r: number, tube: number, seg = 24, arc = Math.PI * 2): Geo { return new THREE.TorusGeometry(r, tube, 6, seg, arc) }
  /** Turned shape from [radius, height] points, bottom to top. */
  lathe(points: P2[], seg = 20): Geo { return crease(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg)) }
  /** Flat outline in x,y (y up), pushed out to a depth, centred on z. holes are more outlines. */
  extrude(outline: P2[], depth: number, holes: P2[][] = [], bevel = 0): Geo {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(...p)))
    for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))))
    return crease(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).translate(0, 0, -depth / 2))
  }
  /** Points of an arch opening (round top) for extrude holes: x centre, base y, width, total height. */
  archPoints(cx: number, y: number, w: number, h: number, seg = 8, pointed = 0): P2[] {
    const r = w / 2, pts: P2[] = [[cx - r, y], [cx + r, y]]
    for (let i = 0; i <= seg; i++) { const a = (Math.PI * i) / seg; pts.push([cx + Math.cos(a) * r, y + h - r * (1 + pointed) + Math.sin(a) * r * (1 + pointed)]) }
    return pts
  }
  /** A wall w x h with a row of arched openings. */
  arcade(w: number, h: number, depth: number, n: number, openW: number, openH: number, baseY = 0): Geo {
    const holes: P2[][] = []
    for (let i = 0; i < n; i++) holes.push(this.archPoints(-w / 2 + (w / n) * (i + 0.5), baseY + 0.0001, openW, openH))
    return this.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], depth, holes)
  }
  /** Pitched roof prism, ridge along x. */
  gable(w: number, h: number, d: number): Geo { return hull([V(-w / 2, 0, -d / 2), V(w / 2, 0, -d / 2), V(-w / 2, 0, d / 2), V(w / 2, 0, d / 2), V(-w / 2, h, 0), V(w / 2, h, 0)]) }
  /** Hipped roof or truncated pyramid: base w x d, top tw x td. */
  frustum(w: number, d: number, tw: number, td: number, h: number): Geo {
    const p = [V(-w / 2, 0, -d / 2), V(w / 2, 0, -d / 2), V(w / 2, 0, d / 2), V(-w / 2, 0, d / 2)]
    const q = [V(-tw / 2, h, -td / 2), V(tw / 2, h, -td / 2), V(tw / 2, h, td / 2), V(-tw / 2, h, td / 2)]
    return hull([...p, ...q])
  }
  /** Round bar through points. */
  tube(points: P3[], r: number, seg = 6, smooth = true, steps = points.length * 4): Geo {
    if (!smooth) return merge(points.slice(1).map((b, i) => this.bar(points[i], b, r, seg)))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V(...p))), steps, r, seg)
  }
  /** Straight bar between two points. Four-sided by default, good for lattice. */
  bar(a: P3, b: P3, r: number, seg = 4): Geo {
    const A = V(...a), B = V(...b), len = A.distanceTo(B)
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, false)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()))
    return crease(g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2))
  }
  /** Rock: a lumpy, faceted stone about size across. */
  rock(size: number, squash = 0.7): Geo {
    const g = new THREE.IcosahedronGeometry(size / 2, 1), p = g.getAttribute('position'), o = this.rnd(100)
    for (let i = 0; i < p.count; i++) { const f = 1 + 0.35 * this.noise(p.getX(i) * 3 / size + o, p.getY(i) * 3 / size, p.getZ(i) * 3 / size); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f) }
    g.computeVertexNormals(); return g.translate(0, size * squash * 0.35, 0)
  }
  /** Any convex shape around the points. */
  hull(points: P3[]): Geo { return hull(points.map(p => V(...p))) }
  /** Raw triangles: a flat list of points, three per triangle, anticlockwise from outside. */
  soup(points: P3[], uv?: P2[]): Geo { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2)); g.computeVertexNormals(); return g }
  /** Flat sea disc that dips below the globe at its rim. Give it to k.water(). */
  sea(radius = 4.4, y = 0.045, seg = 48): Geo {
    const l: P3[] = [], Y = (d: number) => y - (y + 0.06) * smooth(0.84, 1, d / radius)
    for (let i = 0; i < seg; i++) for (let r = 0; r < 8; r++) { const a = (i / seg) * 6.28319, b = ((i + 1) / seg) * 6.28319, p = (r / 8) * radius, q = ((r + 1) / 8) * radius, P = (d: number, t: number): P3 => [Math.cos(t) * d, Y(d), Math.sin(t) * d]; l.push(P(p, a), P(q, b), P(q, a), P(p, a), P(p, b), P(q, b)) }
    return this.soup(l)
  }
  /** Move or turn a geometry (returns a new one). */
  at(g: Geo, t: Xf): Geo { return g.clone().applyMatrix4(mtx(t)) }
  merge(list: Geo[]): Geo { return merge(list) }

  /**
   * Ground: a round island whose rim sinks just below the globe. height(x, z) gives the hill, color(x, z, y, steep) the paint.
   * rings sets the fineness (default 26). Use grain and moss in opts for the surface.
   */
  island(o: { radius?: number; rings?: number; height?: (x: number, z: number) => number; color: (x: number, z: number, y: number, steep: number) => string; grain?: number; moss?: number; hole?: (x: number, z: number) => boolean }): this {
    const R = o.radius ?? 4.5, rings = o.rings ?? 26, H = (x: number, z: number) => {
      const r = Math.hypot(x, z) / R, e = smooth(1, 0.8, r); return (o.height ? o.height(x, z) : 0) * e - 0.16 * smooth(0.8, 1, r) - 0.004
    }
    const pts: THREE.Vector3[][] = []
    for (let i = 0; i <= rings; i++) { const n = i === 0 ? 1 : i * 6, r = (R * i) / rings; pts.push(Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; return V(x, H(x, z), z) })) }
    const pos: number[] = [], col: number[] = [], e = R / rings / 2
    const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
      const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3); if (o.hole?.(mid.x, mid.z)) return
      for (const p of [a, b, c]) { const steep = Math.hypot(H(p.x + e, p.z) - H(p.x - e, p.z), H(p.x, p.z + e) - H(p.x, p.z - e)) / (2 * e); const cc = new THREE.Color(o.color(p.x, p.z, p.y, steep)); pos.push(p.x, p.y, p.z); col.push(cc.r, cc.g, cc.b) }
    }
    for (let i = 1; i <= rings; i++) for (let s = 0; s < 6; s++) for (let k = 0; k < i; k++) {
      const O = (j: number) => pts[i][(s * i + j) % (6 * i)], I = (j: number) => (i === 1 ? pts[0][0] : pts[i - 1][(s * (i - 1) + j) % (6 * (i - 1))])
      face(O(k + 1), O(k), I(k)); if (k < i - 1) face(I(k + 1), O(k + 1), I(k))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    const c = g.getAttribute('color'); const w = mergeVertices(stripColor(g), 1e-4); w.computeVertexNormals()
    const flat = w.toNonIndexed(); flat.setAttribute('color', c)
    return this.add(flat, { color: '#ffffff', grain: o.grain ?? 0.7, moss: o.moss ?? 0, vary: 0 })
  }

  // ---------- ready-made parts
  /** A lit window pane facing +z. */
  window(x: number, y: number, z: number, w: number, h: number, o: { color?: string; emit?: number; ry?: number; frame?: string; lamp?: number } = {}): this {
    return this.in({ x, y, z, ry: o.ry ?? 0 }, () => {
      if (o.frame) this.add(this.box(w * 1.3, h * 1.18, 0.02, 0), o.frame, { y: -h * 0.09 })
      this.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.0125), { color: o.color ?? '#FFC070', emit: o.emit ?? this.rnd(0.35, 0.7), anim: 'window' })
      if (o.lamp) this.lamp(0, h * 0.4, 0.12, { color: o.color, power: o.lamp, reach: 0.9 })
    })
  }
  tree(kind: 'palm' | 'pine' | 'broadleaf' | 'cypress' | 'flowering' | 'bare' | 'cactus', x: number, z: number, s = 0.5, y = 0, o: { leaf?: string; blossom?: string; snow?: boolean } = {}): this {
    const lean = this.rnd(-0.08, 0.08)
    return this.in({ x, y, z, ry: this.rnd(6.28), s }, () => {
      const bark = { color: '#4a3526', grain: 0.8 }
      if (kind === 'palm') {
        const top: P3 = [0.22 + lean, 1.5, 0]
        this.add(this.tube([[0, 0, 0], [0.05, 0.6, 0], [0.13, 1.1, 0], top], 0.045, 6), { color: '#6b553e', grain: 0.9 })
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + this.rnd(0.4), d = this.rnd(0.55, 0.8), lift = this.rnd(0.05, 0.3); this.add(frond(top, a, d, lift), { color: o.leaf ?? this.pick(['#2f6b3a', '#3b7d41', '#285c38']), anim: 'sway', grain: 0.2 }) }
      } else if (kind === 'pine') {
        this.add(this.cyl(0.05, 0.08, 0.3, 6), bark)
        for (let i = 0; i < 4; i++) { const r = 0.46 - i * 0.1; this.add(ragged(this, this.cone(r, 0.52, 9)), { color: o.snow && i > 0 ? '#c9dbe6' : o.leaf ?? this.pick(['#1f4d38', '#25573c', '#1b4534']), grain: 0.7, anim: 'sway' }, { y: 0.2 + i * 0.29 }) }
      } else if (kind === 'cypress') this.add(ragged(this, this.lathe([[0.02, 0], [0.15, 0.15], [0.17, 0.6], [0.1, 1.2], [0.0, 1.6]], 8)), { color: o.leaf ?? '#234a35', grain: 0.8, anim: 'sway' })
      else if (kind === 'bare') { this.add(this.tube([[0, 0, 0], [lean, 0.5, 0], [lean * 2, 0.9, 0]], 0.04, 5), bark); for (let i = 0; i < 9; i++) { const a = this.rnd(6.28), h = this.rnd(0.4, 0.85); this.add(this.bar([lean * h * 2, h, 0], [Math.cos(a) * 0.35, h + this.rnd(0.2, 0.45), Math.sin(a) * 0.35], 0.012, 4), bark) } }
      else if (kind === 'cactus') { const g = { color: '#3d6b45', grain: 0.6 }; this.add(this.cyl(0.09, 0.1, 1, 8), g); this.add(this.tube([[0, 0.4, 0], [0.25, 0.45, 0], [0.27, 0.8, 0]], 0.06), g); this.add(this.tube([[0, 0.55, 0], [-0.22, 0.6, 0], [-0.24, 0.85, 0]], 0.05), g) }
      else {
        this.add(this.tube([[0, 0, 0], [lean, 0.35, 0.02], [lean * 1.5, 0.6, 0]], 0.055, 6), bark)
        for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? 0.24 : 0; this.add(ragged(this, new THREE.IcosahedronGeometry(this.rnd(0.24, 0.34), 1)), { color: kind === 'flowering' && i % 3 !== 2 ? o.blossom ?? '#c8304a' : o.leaf ?? this.pick(['#2c5a35', '#356a3b', '#274f33']), grain: 0.8, anim: 'sway' }, { x: Math.cos(a) * r, y: 0.72 + this.rnd(0.22), z: Math.sin(a) * r }) }
      }
    })
  }
  /**
   * Lots of greenery for few points: bushes, grass tufts, ferns, flowers and small trees.
   * place(i) returns [x, z, y, size] or null to skip. A bush costs about 14 points, a tuft 9, a small tree 40.
   */
  foliage(n: number, place: (i: number) => [number, number, number, number] | null, o: { kinds?: ('bush' | 'tuft' | 'fern' | 'flower' | 'tree')[]; leaf?: string[]; blossom?: string[] } = {}): this {
    const kinds = o.kinds ?? ['bush', 'bush', 'tuft', 'tree'], leaf = o.leaf ?? ['#2c5a35', '#3a7040', '#274f33', '#4b7a3a'], blossom = o.blossom ?? ['#d8566a', '#e8b04a', '#e9e2d4']
    const ball = (r: number, sq = 0.8): Geo => { const g = mergeVertices(stripUv(new THREE.IcosahedronGeometry(r, 0)), 1e-4), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const f = this.rnd(0.78, 1.22); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * sq, p.getZ(i) * f) } g.computeVertexNormals(); return g }
    const blades = (m: number, h: number, w: number, lean: number): Geo => { const l: P3[] = []; for (let i = 0; i < m; i++) { const a = this.rnd(6.283), c = Math.cos(a), s = Math.sin(a), q = this.rnd(0.6, 1.1) * h; l.push([-s * w, 0, c * w], [s * w, 0, -c * w], [c * lean * q, q, s * lean * q]) } return this.soup(l) }
    for (let i = 0; i < n; i++) {
      const at = place(i); if (!at) continue
      const [x, z, y, s] = at, c = this.pick(leaf), kind = this.pick(kinds), m = { color: c, grain: 0.7, anim: 'sway' as Anim, vary: 0.18 }
      this.in({ x, y, z, s, ry: this.rnd(6.28) }, () => {
        if (kind === 'bush') this.add(ball(0.5), m, { y: 0.28 })
        else if (kind === 'tuft') this.add(blades(3, 0.7, 0.1, 0.4), m)
        else if (kind === 'fern') this.add(blades(6, 0.75, 0.14, 1.0), m)
        else if (kind === 'flower') { this.add(ball(0.42), m, { y: 0.22 }); for (let j = 0; j < 3; j++) this.add(new THREE.OctahedronGeometry(0.13, 0), { color: this.pick(blossom), grain: 0.1, vary: 0.1 }, { x: this.rnd(-0.32, 0.32), y: this.rnd(0.42, 0.6), z: this.rnd(-0.32, 0.32) }) }
        else { this.add(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 4, 1, true).translate(0, 0.35, 0), { color: '#4a3526', grain: 0.6 }); this.add(ball(0.46, 0.95), m, { y: 0.95 }); this.add(ball(0.33), m, { x: 0.24, y: 0.75, z: 0.1 }) }
      })
    }
    return this
  }
  /** A tiny carved person, about 0.17 tall at s = 1. */
  figure(x: number, z: number, o: { y?: number; ry?: number; s?: number; coat?: string; legs?: string; skin?: string; hat?: string; arms?: 'down' | 'up' | 'forward' | 'one-up'; skirt?: boolean } = {}): this {
    const a = 'people' as Anim, skin = o.skin ?? this.pick(['#8d5a3a', '#6b4028', '#c98f66', '#a8714a', '#4f2f1f', '#e0ab84'])
    return this.in({ x, y: o.y ?? 0, z, ry: o.ry ?? this.rnd(6.28), s: o.s ?? 1 }, () => {
      const coat = { color: o.coat ?? this.pick(['#b23a48', '#2f6690', '#e09f3e', '#3a7d5c', '#7a4b8c', '#d8d2c4', '#d9713c']), grain: 0.1, anim: a }
      const legs = { color: o.legs ?? this.pick(['#23303f', '#3b2f2a', '#4b4f5a']), grain: 0.1, anim: a }
      if (o.skirt) this.add(this.cyl(0.02, 0.042, 0.085, 7), coat); else for (const s of [-1, 1]) this.add(this.cyl(0.013, 0.011, 0.07, 5), legs, { x: s * 0.016 })
      this.add(this.lathe([[0.024, 0.065], [0.032, 0.08], [0.03, 0.115], [0.014, 0.128]], 7), coat)
      this.add(this.sphere(0.021, 8, 6), { color: skin, grain: 0, anim: a }, { y: 0.127 })
      this.add(this.dome(0.0225, 1, 8), { color: o.hat ?? '#1d1613', grain: 0, anim: a }, { y: 0.149 })
      const arm = (s: number, p: string) => this.add(this.bar([s * 0.03, 0.115, 0], p === 'up' ? [s * 0.05, 0.175, 0.01] : p === 'forward' ? [s * 0.022, 0.1, 0.055] : [s * 0.043, 0.07, 0.006], 0.0085, 5), coat)
      const p = o.arms ?? 'down'; arm(-1, p === 'one-up' ? 'down' : p); arm(1, p === 'one-up' ? 'up' : p)
    })
  }
  /** Small bulbs hanging on a sagging wire. */
  string(a: P3, b: P3, n: number, o: { colors?: string[]; sag?: number; size?: number; power?: number } = {}): this {
    const sag = o.sag ?? 0.12, cols = o.colors ?? ['#FFB24A'], f = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
    this.add(this.tube([f(0), f(0.25), f(0.5), f(0.75), f(1)], 0.004, 3, true, 10), '#1a1a1f')
    for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), c = cols[i % cols.length], r = o.size ?? 0.018; this.add(new THREE.OctahedronGeometry(r, 1), { color: c, emit: 0.85, anim: 'twinkle' }, { x: p[0], y: p[1] - r, z: p[2] }); if (i % 3 === 1) this.lamp(p[0], p[1] - 0.05, p[2], { color: c, power: o.power ?? 0.25, reach: 0.8 }) }
    return this
  }
  /** A lantern on a post, with its light. */
  lantern(x: number, z: number, o: { y?: number; h?: number; color?: string; power?: number } = {}): this {
    const h = o.h ?? 0.45, y = o.y ?? 0, c = o.color ?? '#FFB24A'
    this.add(this.cyl(0.01, 0.014, h, 6), { color: '#23262c', metal: 0.5 }, { x, y, z }); this.add(this.box(0.05, 0.07, 0.05, 0), { color: c, emit: 0.9, anim: 'flicker' }, { x, y: y + h, z }); this.add(this.cone(0.045, 0.035, 4), { color: '#23262c', metal: 0.5 }, { x, y: y + h + 0.07, z, ry: 0.785 })
    return this.lamp(x, y + h + 0.03, z, { color: c, power: o.power ?? 0.9, reach: 1.6 })
  }
}

// ---------- helpers
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export { smooth }
export const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString()
export function mtx(t: Xf): THREE.Matrix4 {
  return new THREE.Matrix4().compose(V(t.x ?? 0, t.y ?? 0, t.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0, 'YXZ')), V((t.s ?? 1) * (t.sx ?? 1), (t.s ?? 1) * (t.sy ?? 1), (t.s ?? 1) * (t.sz ?? 1)))
}
const crease = (g: Geo, angle = 0.7) => toCreasedNormals(g, angle)
const stripUv = (g: Geo) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g }
const stripColor = (g: Geo) => { const c = g.clone(); c.deleteAttribute('color'); return c }
function merge(list: Geo[]): Geo {
  const pos: number[] = [], nor: number[] = []
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.getAttribute('normal')) g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g
}
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
function hull(p: THREE.Vector3[]): Geo { const g = new ConvexGeometry(p); g.computeVertexNormals(); return g }
function ragged(k: Kit, g0: Geo): Geo {
  const g = g0.clone(), p = g.getAttribute('position'), o = k.rnd(50)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.22 * k.noise(x * 9 + o, y * 9, z * 9); p.setXYZ(i, x * f, y + 0.03 * k.noise(x * 7, z * 7 + o), z * f) }
  const m = g.clone(); m.deleteAttribute('uv'); m.computeVertexNormals(); return m
}
function frond(top: P3, a: number, d: number, lift: number): Geo {
  const n = 5, pos: number[] = [], P = (t: number): P3 => [top[0] + Math.cos(a) * d * t, top[1] + lift * Math.sin(t * 2.2) - 0.55 * t * t * d, top[2] + Math.sin(a) * d * t]
  const sx = -Math.sin(a), sz = Math.cos(a)
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, w0 = 0.085 * Math.sin(Math.PI * (0.12 + 0.85 * t0)), w1 = 0.085 * Math.sin(Math.PI * (0.12 + 0.85 * t1)), p = P(t0), q = P(t1)
    for (const s of [-1, 1]) { const A = p, B = q, C: P3 = [q[0] + sx * w1 * s, q[1] - w1 * 0.5, q[2] + sz * w1 * s], D: P3 = [p[0] + sx * w0 * s, p[1] - w0 * 0.5, p[2] + sz * w0 * s]; for (const tri of s > 0 ? [[A, B, C], [A, C, D], [A, C, B], [A, D, C]] : [[A, C, B], [A, D, C], [A, B, C], [A, C, D]]) for (const v of tri) pos.push(...v) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g
}

/** What each file in landmarks/ and places/ exports. */
export interface Miniature { meta: { /** real compass bearing in degrees the best view looks FROM, 0 = from the north */ viewFrom: number; height: number; radius: number; sacred?: boolean; note?: string }; build(k: Kit): void }
