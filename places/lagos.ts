import * as THREE from 'three'
import { type Geo, type Kit, type P2, type P3, type Xf, lerp, mix, mtx, smooth } from '../tools/kit.ts'
// Detty December: a side street in Lagos after midnight. A party on every balcony, danfos nose to tail, a sound system at the kerb, the lagoon and the Third Mainland Bridge at the end of the road.
// The danfos and the dancers in the road are actors (actors/lagos-danfo.ts, actors/lagos-dancers.ts), moved by src/scenes/lagos.ts.

// ---------- places shared with the actors and the scene code
/** Danfos: x, z, heading (0 = towards the camera). 1 is the hero with its door open, 2 is parked where the rolling one stops, 3 waits in the queue. */
export const DANFO: [number, number, number][] = [[-0.42, 0.14, 0.56], [0.66, 0.78, Math.PI + 0.04], [-0.74, -2.55, 0.08]]
/** Lamps that light the road where the dancers are: baked into both the street and the dancers. */
export const STREET_LIGHT: { p: P3; color: string; power: number; reach: number }[] = [
  { p: [-0.02, 0.74, 1.46], color: '#ffc27a', power: 1.25, reach: 0.78 }, { p: [-0.62, 0.42, 1.72], color: '#FFB24A', power: 0.8, reach: 0.5 }, { p: [0.62, 0.62, 1.95], color: '#ff6fae', power: 0.6, reach: 0.6 }, { p: [-0.2, 0.55, 2.4], color: '#ffb765', power: 0.7, reach: 0.65 },
]
/** Dancers in the road: x, z, heading, size, clothes, pattern, arms, head. */
export const DANCERS: { x: number; z: number; ry: number; s: number; wear: Folk['wear']; print: number; arms: Arms; head?: Folk['head'] }[] = [
  { x: -0.47, z: 1.22, ry: 0.5, s: 1.82, wear: 'gown', print: 1, arms: 'up' }, { x: -0.13, z: 1.25, ry: 0.15, s: 1.86, wear: 'buba', print: 2, arms: 'swing' }, { x: 0.18, z: 1.2, ry: -0.5, s: 1.78, wear: 'dress', print: 0, arms: 'up', head: 'afro' },
  { x: -0.33, z: 1.55, ry: 0.35, s: 1.8, wear: 'tee', print: 3, arms: 'one', head: 'short' }, { x: 0.0, z: 1.6, ry: -0.1, s: 1.84, wear: 'dress', print: 5, arms: 'side', head: 'braids' }, { x: 0.31, z: 1.53, ry: -0.45, s: 1.86, wear: 'gown', print: 4, arms: 'swing' },
  { x: 0.24, z: 0.36, ry: 0.1, s: 1.76, wear: 'tee', print: 6, arms: 'up', head: 'short' }, { x: -0.62, z: 1.5, ry: 0.9, s: 1.3, wear: 'dress', print: 6, arms: 'up', head: 'bun' },
]
const GOLD = '#FFC400', PINK = '#FF2E93', SKY = '#00C2FF', AMBER = '#FFB24A'
const HOT = [
  { id: 'danfo-1', label: 'Danfo with its door open', p: [DANFO[0][0], 0.07, DANFO[0][1]], r: 0.36 }, { id: 'danfo-2', label: 'Danfo picking up passengers', p: [DANFO[1][0], 0.07, DANFO[1][1]], r: 0.36 }, { id: 'danfo-3', label: 'Danfo in the queue', p: [DANFO[2][0], 0.07, DANFO[2][1]], r: 0.36 },
  { id: 'dancers', label: 'Dancers in the road', p: [-0.06, 0.07, 1.42], r: 0.36 }, { id: 'sound', label: 'Sound system', p: [1.18, 0.1, -0.98], r: 0.42 }, { id: 'food', label: 'Food seller', p: [-1.12, 0.1, -0.5], r: 0.34 },
  { id: 'balcony-left', label: 'Balcony party on the left', p: [-1.35, 0.68, -1.75], r: 0.62 }, { id: 'balcony-right', label: 'Balcony party on the right', p: [1.5, 0.68, -2.2], r: 0.62 },
]
export const meta = {
  viewFrom: 14, height: 2.6, radius: 7, focus: [0, 0.32, -0.1], dist: 4.6, pitch: 0.235, fov: 38, land: [0.55, 0.02, -2.2, -0.46],
  landmark: { x: 1.9, y: -0.6, z: -15, s: 1.75 }, circle: { x: 0.4, y: 4.5, z: -9, r: 4.4 }, palette: [GOLD, PINK, SKY], hot: HOT, teamScale: 0.185,
}
export const bakeOptions = { aoDist: 0.7, fine: 0.14, coarse: 0.85, maxTris: 62000 }

// ---------- painted clay: shapes whose every face has its own colour, so cloth can carry a pattern
type Paint = (i: number, j: number) => string | null
export class Clay {
  p: number[] = []; n: number[] = []; c: number[] = []
  private m = new THREE.Matrix4()
  at(t: Xf, fn: () => void): this { const old = this.m; this.m = old.clone().multiply(mtx(t)); fn(); this.m = old; return this }
  /** Any kit shape in one colour. */
  put(g0: Geo, color: string, t: Xf = {}): this {
    const g = g0.index ? g0.toNonIndexed() : g0; if (!g.getAttribute('normal')) g.computeVertexNormals()
    const m = this.m.clone().multiply(mtx(t)), nm = new THREE.Matrix3().getNormalMatrix(m), P = g.getAttribute('position'), N = g.getAttribute('normal'), c = new THREE.Color(color), v = new THREE.Vector3()
    for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b) }
    return this
  }
  /** A surface of nu x nv cells with smooth shading. paint gives each cell's colour; null leaves a hole. wrap joins the two ends. */
  grid(nu: number, nv: number, f: (i: number, j: number) => P3, paint: Paint, wrap = false): this {
    const at = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => new THREE.Vector3(...f(i, j)).applyMatrix4(this.m)))
    const N = at.map((row, j) => row.map((_, i) => { const a = row[i + 1] ?? (wrap ? row[1] : row[i]), b = row[i - 1] ?? (wrap ? row[nu - 1] : row[i]), u = (at[j + 1] ?? at[j])[i], d = (at[j - 1] ?? at[j])[i]; const n = a.clone().sub(b).cross(u.clone().sub(d)); return n.lengthSq() < 1e-16 ? new THREE.Vector3(0, 1, 0) : n.normalize() }))
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const h = paint(i, j); if (!h) continue; const c = new THREE.Color(h); for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const q = at[b][a], m = N[b][a]; this.p.push(q.x, q.y, q.z); this.n.push(m.x, m.y, m.z); this.c.push(c.r, c.g, c.b) } }
    return this
  }
  /** Turned shape: [radius, height] from bottom to top, squashed a little front to back. */
  turn(prof: P2[], seg: number, paint: Paint | string, depth = 1, t: Xf = {}): this {
    return this.at(t, () => this.grid(seg, prof.length - 1, (i, j) => { const a = (i / seg) * Math.PI * 2, r = Math.max(prof[j][0], 0.0004); return [Math.sin(a) * r, prof[j][1], Math.cos(a) * r * depth] }, typeof paint === 'string' ? () => paint : paint, true))
  }
  /** Round limb through points. */
  limb(pts: P3[], r: number, colors: string[], seg = 5): this {
    for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a).normalize(), s = new THREE.Vector3(0, 0, 1).cross(d); if (s.lengthSq() < 0.01) s.set(1, 0, 0); s.normalize(); const q = d.clone().cross(s), R = r * (1 - i * 0.12); this.grid(seg, 1, (u, v) => { const t = (u / seg) * Math.PI * 2, o = v ? b : a, x = Math.cos(t) * R, y = Math.sin(t) * R; return [o.x + s.x * x + q.x * y, o.y + s.y * x + q.y * y, o.z + s.z * x + q.z * y] }, () => colors[i] ?? colors[0], true) }
    return this
  }
  geo(): Geo { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g }
}

/** A ball for very few points: the corners share one smooth normal each. 6 or 12 points. */
export function pip(r: number, fine = false): Geo { const g = fine ? new THREE.IcosahedronGeometry(r, 0) : new THREE.OctahedronGeometry(r, 0), p = g.getAttribute('position'), n = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) n.set([p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r], i * 3); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g }

// ---------- people, about 0.17 tall at s = 1 like the kit's own
export const SKIN = ['#5a3521', '#6b4028', '#4f2f1f', '#7a4a2e', '#875537']
/** Bright wax prints: ground colour, second, third. */
export const PRINT: string[][] = [['#f2a900', '#1c4fa8', '#e8402c'], ['#e02a7a', '#ffc72e', '#1b2a6b'], ['#1277c9', '#ff9a1f', '#f4ead2'], ['#12906a', '#ffd23a', '#8a1b52'], ['#e8542a', '#1aa3a3', '#ffe08a'], ['#7a2ea8', '#ff7ab0', '#ffd23a'], ['#d6203f', '#f7efe0', '#0f5c8c']]
export type Arms = 'down' | 'up' | 'one' | 'clap' | 'side' | 'phone' | 'carry' | 'swing'
export interface Folk { x: number; z: number; y?: number; ry?: number; s?: number; wear?: 'gown' | 'dress' | 'buba' | 'tee'; print?: string[]; skin?: string; arms?: Arms; head?: 'gele' | 'afro' | 'fila' | 'short' | 'braids' | 'bun'; /** first of four anim numbers: legs, body, left arm, right arm */ code?: number; /** one anim number for the whole person */ all?: number; /** fewer points, for balconies and crowds */ far?: boolean }
export function person(k: Kit, o: Folk): Kit {
  const far = o.far ?? false, wear = o.wear ?? k.pick(['gown', 'dress', 'buba', 'tee', 'tee'] as const), pr = o.print ?? k.pick(PRINT), skin = o.skin ?? k.pick(SKIN), man = wear === 'buba' || (wear === 'tee' && k.rnd() < 0.6), head = o.head ?? (wear === 'gown' ? 'gele' : wear === 'buba' ? 'fila' : man ? 'short' : k.pick(['afro', 'braids', 'bun', 'afro'] as const)), arms = o.arms ?? 'down', hair = '#17110f'
  const legs = new Clay(), body = new Clay(), L = new Clay(), R = new Clay(), near = o.code !== undefined, seg = far ? 6 : near ? 10 : 8, kind = Math.floor(k.rnd(3)), dark = k.pick(['#22304a', '#2b2b33', '#3a4c6e', '#e6dcc6'])
  // wax-print patterns: chevrons, dots in bands, diamonds
  const cloth: Paint = (i, j) => (far ? (j === 0 && kind ? pr[1] : pr[0]) : wear === 'tee' ? (j === 1 && kind === 0 ? pr[1] : pr[0]) : kind === 0 ? (j % 2 ? pr[0] : i % 2 ? pr[1] : pr[0]) : kind === 1 ? (j === 1 ? (i % 2 ? pr[1] : pr[2]) : pr[0]) : (i + j * 2) % 4 === 0 ? pr[1] : (i + j * 2) % 4 === 2 && j % 2 ? pr[2] : pr[0])
  if (wear === 'gown') legs.turn(far ? [[0.036, 0], [0.032, 0.04], [0.025, 0.074]] : [[0.041, 0.002], [0.036, 0.016], [0.031, 0.034], [0.031, 0.052], [0.025, 0.074]], seg, cloth, 0.86)
  else {
    const leg = wear === 'dress' ? skin : wear === 'buba' ? pr[0] : dark, w = o.code !== undefined ? 0.021 : 0.017
    for (const s of [-1, 1]) { legs.limb([[s * w, 0.006, 0], [s * 0.014, 0.072, 0]], wear === 'dress' ? 0.0085 : 0.0125, [leg], far ? 4 : 6); if (!far) legs.put(k.box(0.019, 0.011, 0.034, 0), wear === 'dress' ? pr[1] : '#efe6d6', { x: s * w, z: 0.006 }) }
    if (wear === 'dress') legs.turn(far ? [[0.036, 0.04], [0.024, 0.076]] : [[0.042, 0.036], [0.035, 0.052], [0.024, 0.076]], seg, cloth, 0.9)
    if (wear === 'buba') legs.turn(far ? [[0.033, 0.034], [0.028, 0.076]] : [[0.034, 0.034], [0.032, 0.054], [0.027, 0.076]], seg, cloth, 0.82)
  }
  const w = man ? 1.1 : 0.98
  body.turn(far ? [[0.023 * w, 0.068], [0.031 * w, 0.1], [0.012, 0.13]] : [[0.024, 0.068], [0.026 * w, 0.082], [0.031 * w, 0.1], [0.029 * w, 0.114], [0.012, 0.128]], seg, cloth, 0.78)
  if (!far) { body.turn([[0.0105, 0.122], [0.01, 0.138]], 6, skin); if (wear !== 'tee' || kind === 2) body.turn([[0.0135, 0.1265], [0.0165, 0.1235], [0.0195, 0.1175]], 7, GOLD, 0.85) }
  body.put(new THREE.SphereGeometry(0.0225, far ? 6 : near ? 11 : 8, far ? 4 : near ? 8 : 5), skin, { y: 0.152, sy: 1.08 })
  if (!far) for (const s of [-1, 1]) body.put(pip(0.0031), '#0e0a09', { x: s * 0.0082, y: 0.1535, z: 0.0208 })
  const cap = (r: number, c: string, t: Xf = {}) => body.put(new THREE.SphereGeometry(r, far ? 6 : near ? 11 : 8, far ? 2 : near ? 4 : 3, 0, 6.2832, 0, 1.62), c, { y: 0.1545, rx: -0.32, ...t })
  if (head === 'short') cap(0.0238, hair)
  else if (head === 'afro') body.put(far ? pip(0.032, true) : new THREE.IcosahedronGeometry(0.031, 1), hair, { y: 0.166, z: -0.009 })
  else if (head === 'braids') { cap(0.0243, hair); body.put(k.hull([[-0.021, 0.155, -0.012], [0.021, 0.155, -0.012], [-0.02, 0.155, -0.026], [0.02, 0.155, -0.026], [-0.017, 0.105, -0.022], [0.017, 0.105, -0.022], [-0.015, 0.105, -0.031], [0.015, 0.105, -0.031]]), hair) }
  else if (head === 'bun') { cap(0.0243, hair); body.put(pip(0.015, true), hair, { y: 0.186, z: -0.008 }) }
  else if (head === 'fila') body.turn([[0.0238, 0], [0.0246, 0.02], [0.0165, 0.03], [0.001, 0.028]], far ? 6 : 10, (_, j) => (j === 0 ? pr[1] : pr[0]), 1, { y: 0.157, x: 0.001, rz: -0.1, rx: -0.1 })
  else { const fan = far ? 7 : near ? 14 : 10; body.turn(far ? [[0.024, 0], [0.043, 0.022], [0.006, 0.037]] : [[0.024, 0], [0.04, 0.013], [0.043, 0.027], [0.026, 0.038], [0.004, 0.034]], fan, (i, j) => (far ? pr[1] : (j < 1 ? pr[2] : i % 2 ? pr[1] : mix(pr[1], '#ffffff', 0.22))), 0.72, { y: 0.157, z: -0.007, rx: -0.34 }) } // the big folded headwrap
  const S = (s: number): P3 => [s * 0.029 * w, 0.112, 0], sleeve = wear === 'buba' ? [pr[0], pr[0]] : wear === 'gown' ? [pr[0], skin] : [wear === 'tee' ? pr[0] : skin, skin]
  const hand = (c: Clay, s: number, e: P3, h: P3) => { c.limb([S(s), e, h], wear === 'buba' || wear === 'gown' ? 0.0112 : 0.0088, sleeve, far ? 4 : 5); if (!far) c.put(pip(0.0112, o.code !== undefined), skin, { x: h[0], y: h[1], z: h[2] }) }
  const pose: Record<Arms, [P3, P3, P3, P3]> = {
    down: [[-0.044, 0.09, 0.004], [-0.042, 0.066, 0.012], [0.044, 0.09, 0.004], [0.042, 0.066, 0.012]], up: [[-0.055, 0.135, 0.008], [-0.043, 0.178, 0.012], [0.055, 0.135, 0.008], [0.043, 0.178, 0.012]],
    one: [[-0.05, 0.092, 0.006], [-0.03, 0.079, 0.026], [0.055, 0.135, 0.008], [0.048, 0.18, 0.01]], clap: [[-0.047, 0.1, 0.02], [-0.005, 0.114, 0.048], [0.047, 0.1, 0.02], [0.005, 0.114, 0.048]],
    side: [[-0.058, 0.108, 0.01], [-0.088, 0.128, 0.018], [0.058, 0.108, 0.01], [0.088, 0.128, 0.018]], phone: [[-0.044, 0.09, 0.004], [-0.042, 0.066, 0.012], [0.048, 0.118, 0.022], [0.03, 0.156, 0.044]],
    carry: [[-0.046, 0.092, 0.012], [-0.026, 0.094, 0.042], [0.046, 0.092, 0.012], [0.026, 0.094, 0.042]], swing: [[-0.05, 0.096, 0.014], [-0.034, 0.112, 0.042], [0.052, 0.092, -0.008], [0.06, 0.07, -0.026]],
  }
  const q = pose[arms]; hand(L, -1, q[0], q[1]); hand(R, 1, q[2], q[3])
  return k.in({ x: o.x, y: o.y ?? 0, z: o.z, ry: o.ry ?? k.rnd(6.28), s: o.s ?? 1.6 }, () => {
    const parts = [legs, body, L, R]
    if (o.code === undefined || o.all !== undefined) { const all = new Clay(); for (const c of parts) { all.p.push(...c.p); all.n.push(...c.n); all.c.push(...c.c) } k.add(all.geo(), { color: '#ffffff', grain: 0.1, anim: o.all ?? 'people', vary: 0 }) }
    else parts.forEach((c, i) => k.add(c.geo(), { color: '#ffffff', grain: 0.1, anim: o.code! + i, vary: 0 }))
    if (arms === 'phone') k.add(k.box(0.013, 0.024, 0.003, 0), { color: '#bfe6ff', emit: 0.7, anim: o.code === undefined ? 'people' : o.code + 3 }, { x: 0.03, y: 0.154, z: 0.05 })
  })
}

// ---------- street furniture
/** Bulbs on a sagging wire, cheaper than the kit's string. */
function bulbs(k: Kit, a: P3, b: P3, n: number, o: { colors?: string[]; sag?: number; size?: number; power?: number; every?: number } = {}) {
  const sag = o.sag ?? 0.08, cols = o.colors ?? [AMBER], f = (t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]
  k.add(k.tube([f(0), f(0.25), f(0.5), f(0.75), f(1)], 0.0035, 3, true, 8), '#17181d')
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), c = cols[i % cols.length], r = o.size ?? 0.014; k.add(pip(r), { color: c, emit: 0.85, anim: 'twinkle' }, { x: p[0], y: p[1] - r, z: p[2], ry: 0.6 }); if (o.power && i % (o.every ?? 4) === 1) k.lamp(p[0], p[1] - 0.05, p[2], { color: c, power: o.power, reach: 0.55 }) }
}
function parasol(k: Kit, x: number, z: number, c: [string, string], o: { r?: number; h?: number; y?: number; lamp?: boolean; tilt?: number } = {}) {
  const r = o.r ?? 0.38, h = o.h ?? 0.62
  k.in({ x, z, y: o.y ?? 0, rz: o.tilt ?? k.rnd(-0.07, 0.07), rx: k.rnd(-0.05, 0.05), ry: k.rnd(6) }, () => {
    k.add(k.cyl(0.009, 0.009, h + 0.09, 5), { color: '#c9c4b8', metal: 0.4 }); k.add(k.cyl(0.06, 0.07, 0.035, 8), { color: '#8f8a80', grain: 0.7 })
    const top = new Clay(); top.grid(16, 3, (i, j) => { const a = (i / 16) * Math.PI * 2, R = [r * 1.02, r, r * 0.52, 0.004][j], sc = j === 0 ? 0.012 * (i % 2) : 0; return [Math.sin(a) * R, h + [-0.045 + sc, 0, 0.075, 0.115][j], Math.cos(a) * R] }, i => c[Math.floor(i / 2) % 2], true)
    k.add(top.geo(), { color: '#ffffff', grain: 0.12, vary: 0.02 })
    if (o.lamp !== false) { k.add(k.sphere(0.017, 7, 5), { color: '#FFD79A', emit: 1, anim: 'flicker' }, { x: 0.05, y: h - 0.13 }); k.lamp(0.05, h - 0.15, 0.03, { power: 0.95, reach: 0.5 }) }
  })
}
function generator(k: Kit, x: number, z: number, ry: number, c: string, y = 0) {
  k.in({ x, z, y, ry, s: 0.95 }, () => {
    const bar = { color: '#23252b', metal: 0.3, anim: 'people' as const }
    for (const s of [-1, 1]) k.add(k.tube([[-0.085, 0.01, s * 0.055], [-0.085, 0.13, s * 0.055], [0.085, 0.13, s * 0.055], [0.085, 0.01, s * 0.055], [-0.085, 0.01, s * 0.055]], 0.007, 4, false), bar)
    k.add(k.box(0.14, 0.035, 0.1, 0.008), { color: c, grain: 0.15, anim: 'people' }, { y: 0.095 }); k.add(k.box(0.07, 0.07, 0.085, 0.008), { color: '#5d6068', metal: 0.5, anim: 'people' }, { x: -0.03, y: 0.02 }); k.add(k.at(k.cyl(0.03, 0.03, 0.055, 9), { rz: Math.PI / 2 }), { color: '#8a8d93', metal: 0.6, anim: 'people' }, { x: 0.07, y: 0.055 }); k.add(k.box(0.03, 0.03, 0.004, 0), { color: '#7dff9a', emit: 0.5 }, { x: 0.045, y: 0.05, z: 0.056 })
  }); k.mist(x - 0.12, y + 0.14, z, 0.13, 0.12, '#b9b4ac')
}
function table(k: Kit, x: number, z: number, ry: number, cloth: string, food: 'puffs' | 'fruit' | 'grill' | 'drinks', o: { w?: number; y?: number; lamp?: number } = {}) {
  const w = o.w ?? 0.34; k.in({ x, z, ry, y: o.y ?? 0 }, () => {
    k.add(k.box(w, 0.014, 0.18, 0), { color: cloth, grain: 0.15 }, { y: 0.16 }); k.add(k.box(w + 0.006, 0.05, 0.184, 0), { color: mix(cloth, '#ffffff', 0.15), grain: 0.15 }, { y: 0.118 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(k.box(0.014, 0.12, 0.014, 0), '#5b4029', { x: a * w * 0.44, z: b * 0.07 })
    if (food === 'puffs') { k.add(k.cyl(0.075, 0.066, 0.018, 12), { color: '#c9ccd0', metal: 0.7 }, { x: -0.05, y: 0.174 }); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.015 * Math.sqrt(i); k.add(pip(0.0155, true), { color: k.pick(['#c77a2c', '#d98f38', '#b9682a']), grain: 0.3 }, { x: -0.05 + Math.cos(a) * r, y: 0.196 + (i < 6 ? 0.015 : 0), z: Math.sin(a) * r }) } k.add(k.box(0.07, 0.075, 0.1, 0), { color: '#ffd79a', emit: 0.22 }, { x: 0.1, y: 0.174 }) }
    if (food === 'fruit') for (let i = 0; i < 16; i++) k.add(pip(k.rnd(0.017, 0.026), true), { color: k.pick(['#ff9a1f', '#8fc23a', '#ffd23a', '#d6402c']), grain: 0.25 }, { x: k.rnd(-w * 0.42, w * 0.42), y: 0.186 + k.rnd(0.02), z: k.rnd(-0.06, 0.06) })
    if (food === 'grill') { k.add(k.box(w * 0.8, 0.03, 0.12, 0), { color: '#33302f', metal: 0.4 }, { y: 0.174 }); k.add(k.box(w * 0.74, 0.004, 0.1, 0), { color: '#ff5a1c', emit: 0.75, anim: 'flicker' }, { y: 0.202 }); for (let i = 0; i < 7; i++) { const X = -w * 0.33 + (i * w * 0.66) / 6; k.add(k.bar([X, 0.215, -0.08], [X, 0.215, 0.1], 0.003, 3), '#c9a26a'); k.add(k.box(0.017, 0.012, 0.085, 0), { color: k.pick(['#7a3a1e', '#94502a']), grain: 0.5 }, { x: X, y: 0.211 }) } k.lamp(0, 0.27, 0.05, { color: '#ff7a35', power: 0.55, reach: 0.35 }); k.mist(0, 0.36, 0, 0.12, 0.2, '#cdbfae'); k.mist(0.04, 0.55, -0.03, 0.17, 0.13, '#cdbfae') }
    if (food === 'drinks') { k.add(k.box(0.13, 0.09, 0.1, 0.008), { color: '#1f6fb8', grain: 0.1 }, { x: 0.07, y: 0.174 }); k.add(k.box(0.135, 0.02, 0.105, 0), { color: '#f0ece2' }, { x: 0.07, y: 0.262 }); for (let i = 0; i < 7; i++) k.add(k.cyl(0.005, 0.0105, 0.055, 5), { color: k.pick(['#ff8a1f', '#5fae3a', '#c8342c', '#2a1a14', '#ffd23a']), metal: 0.35 }, { x: -0.13 + (i % 4) * 0.032, y: 0.174, z: -0.03 + Math.floor(i / 4) * 0.05 }) }
    if (o.lamp !== 0) { k.add(k.cyl(0.018, 0.022, 0.03, 7), { color: '#c0392b', metal: 0.4 }, { x: w * 0.36, y: 0.174, z: -0.05 }); k.add(k.sphere(0.0175, 7, 6), { color: '#FFD08A', emit: 1, anim: 'flicker' }, { x: w * 0.36, y: 0.204, z: -0.05 }); k.lamp(w * 0.3, 0.32, 0.03, { power: o.lamp ?? 0.7, reach: 0.42 }) }
  })
}
function car(k: Kit, x: number, z: number, ry: number, c: string) {
  k.in({ x, z, ry, y: 0.01, s: 1.05 }, () => {
    k.add(k.hull([[-0.13, 0.05, -0.33], [0.13, 0.05, -0.33], [-0.13, 0.05, 0.33], [0.13, 0.05, 0.33], [-0.138, 0.11, -0.335], [0.138, 0.11, -0.335], [-0.138, 0.11, 0.33], [0.138, 0.11, 0.33], [-0.12, 0.155, -0.33], [0.12, 0.155, -0.33], [-0.12, 0.14, 0.3], [0.12, 0.14, 0.3]]), { color: c, metal: 0.35, grain: 0.1 })
    k.add(k.hull([[-0.118, 0.15, -0.24], [0.118, 0.15, -0.24], [-0.118, 0.14, 0.17], [0.118, 0.14, 0.17], [-0.095, 0.235, -0.16], [0.095, 0.235, -0.16], [-0.095, 0.235, 0.05], [0.095, 0.235, 0.05]]), { color: '#1a2433', metal: 0.5, grain: 0.02 }); k.add(k.box(0.19, 0.01, 0.21, 0), { color: c, metal: 0.35 }, { y: 0.232, z: -0.055 })
    for (const s of [-1, 1]) { for (const q of [-0.21, 0.2]) k.add(k.at(k.cyl(0.052, 0.052, 0.03, 10), { rz: Math.PI / 2 }), { color: '#17181b', grain: 0.4 }, { x: s * 0.125 + 0.015, y: 0.045, z: q }); k.add(k.box(0.05, 0.026, 0.01, 0), { color: '#FFF0CC', emit: 0.9 }, { x: s * 0.095, y: 0.096, z: 0.331 }); k.add(k.box(0.045, 0.026, 0.01, 0), { color: '#ff3524', emit: 0.8 }, { x: s * 0.098, y: 0.105, z: -0.338 }) }
    k.lamp(0, 0.12, 0.47, { color: '#ffe2ae', power: 0.55, reach: 0.4 }); k.lamp(0, 0.12, -0.45, { color: '#ff4a30', power: 0.4, reach: 0.3 })
  })
}
/** One surface from a grid of points, one colour per cell. */
const sheet = (nu: number, nv: number, f: (i: number, j: number) => P3, paint: Paint | string) => new Clay().grid(nu, nv, f, typeof paint === 'string' ? () => paint : paint).geo()
type Plant = 'bush' | 'flower' | 'fern' | 'tuft'
/** Greenery like the kit's, but a flowering shrub costs about 30 points instead of 86. */
function grow(k: Kit, n: number, place: () => [number, number, number, number] | null, kinds: Plant[] = ['bush', 'bush', 'flower', 'fern', 'tuft'], blossom = ['#ff5a7a', '#ffd24a', '#ff8a3a', '#f4ead2']) {
  const leaf = ['#2f6b34', '#3f7d3a', '#4c8a3c', '#2a5c30', '#5a8a3a']
  for (let i = 0; i < n; i++) {
    const at = place(), kind = k.pick(kinds); if (!at) continue; if (kind !== 'flower') { k.foliage(1, () => at, { kinds: [kind], leaf }); continue }
    const c = new Clay(), b = k.pick(blossom); c.put(pip(0.44, true), k.pick(leaf), { y: 0.36, sx: k.rnd(0.8, 1.2), sy: k.rnd(0.7, 1), sz: k.rnd(0.8, 1.2), ry: k.rnd(6) }); for (let j = 0; j < 3; j++) { const a = k.rnd(6.28), r = k.rnd(0.15, 0.42); c.put(pip(k.rnd(0.09, 0.14)), b, { x: Math.cos(a) * r, y: k.rnd(0.45, 0.72), z: Math.sin(a) * r }) }
    k.in({ x: at[0], z: at[1], y: at[2], s: at[3] }, () => k.add(c.geo(), { color: '#ffffff', grain: 0.45, anim: 'sway', vary: 0.12 }))
  }
}
/** Tropical almond: flat layers of big paddle leaves in rosettes, a few of them turning red. */
function almond(k: Kit, x: number, z: number, s: number, y = 0) {
  k.in({ x, z, y, s, ry: k.rnd(6) }, () => {
    k.add(k.tube([[0, 0, 0], [0.03, 0.5, 0.01], [-0.02, 1.0, 0.02], [0.01, 1.6, 0]], 0.04, 5, true, 5), { color: '#5a4636', grain: 0.9 })
    for (const [h, R, n] of [[0.86, 0.66, 10], [1.2, 0.52, 8], [1.5, 0.3, 5], [1.62, 0.05, 1]] as const) for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k.rnd(0.4), r = R * (i % 3 ? k.rnd(0.72, 1) : k.rnd(0.3, 0.5)), X = Math.cos(a) * r, Z = Math.sin(a) * r, L = k.rnd(0.21, 0.28), m = 7, turn = k.rnd(6); if (n > 1 && i % 2 === 0) k.add(k.bar([0, h - 0.07, 0], [X, h, Z], 0.011, 3), { color: '#5a4636', grain: 0.8 })
      const red = k.rnd() < 0.3 ? Math.floor(k.rnd(m)) : -1, g = k.pick(['#2f6b34', '#3f7d3a', '#4c8a3c', '#2a5c30']), c = new Clay()
      for (let q = 0; q < m; q++) { const b = turn + (q / m) * 6.283 + k.rnd(-0.2, 0.2), cb = Math.cos(b), sb = Math.sin(b), l = L * k.rnd(0.8, 1.1), up = k.rnd(-0.02, 0.09); c.grid(1, 2, (u, v) => { const t = v / 2, w = [0.01, 0.06, 0.028][v] * (u * 2 - 1), d = t * l; return [X + cb * d - sb * w, h + up * Math.sin(t * 2.6) - 0.05 * t * t + Math.abs(w) * 0.35, Z + sb * d + cb * w] }, () => (q === red ? k.pick(['#b8432a', '#d0762e']) : mix(g, '#7fae4a', q % 3 === 0 ? 0.22 : 0))) }
      k.add(c.geo(), { color: '#ffffff', anim: 'sway', grain: 0.25, vary: 0.12 })
    }
  })
}
/** A palm with feathered fronds. */
function palm(k: Kit, x: number, z: number, s: number, y = 0) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const bend = k.rnd(0.08, 0.26), H = k.rnd(1.45, 1.65); k.add(k.tube([[0, 0, 0], [bend * 0.25, H * 0.45, 0], [bend, H, 0]], 0.038, 6, true, 5), { color: '#6f5a43', grain: 0.9 }); for (let i = 0; i < 4; i++) k.add(pip(0.04), { color: '#6b4a26', grain: 0.4 }, { x: bend + Math.cos(i * 1.6) * 0.06, y: H - 0.05, z: Math.sin(i * 1.6) * 0.06 })
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 6.283 * 2 + k.rnd(0.4), d = k.rnd(0.6, 0.85), l = i < 6 ? k.rnd(0.3, 0.5) : k.rnd(0.06, 0.26), c = Math.cos(a), n = Math.sin(a), g = k.pick(['#2f6b3a', '#3b7d41', '#285c38', '#4a8a45'])
      k.add(sheet(2, 7, (u, v) => { const t = v / 7, w = (0.135 * Math.sin(Math.PI * (0.12 + 0.86 * t)) * (v % 2 ? 1 : 0.55) + 0.004) * (u - 1), r = d * t; return [bend + c * r - n * w, H + l * Math.sin(t * 2.3) - 0.62 * t * t * d - Math.abs(w) * 0.75, n * r + c * w] }, (_, j) => (j % 2 ? g : mix(g, '#16301f', 0.25))), { color: '#ffffff', anim: 'sway', grain: 0.25, vary: 0.1 })
    }
  })
}

// ---------- houses with a party on every balcony
interface House { x: number; z: number; ry: number; w: number; d?: number; floors: number; c: string; trim: string; style: 'brazil' | 'flats'; party: string[]; shop?: string; crowd?: number; roof?: 'tanks' | 'party'; /** which edge a creeper climbs */ vine?: 1 | -1 }
const FH = 0.62, D_RAIL = 0.24
function house(k: Kit, o: House) {
  const d = o.d ?? 0.9, H = o.floors * FH + 0.02, w = o.w, brazil = o.style === 'brazil', wall = { color: o.c, grain: 0.45, moss: 0.06, vary: 0.02 }, trim = { color: o.trim, grain: 0.3, vary: 0.03 }
  k.in({ x: o.x, z: o.z, ry: o.ry }, () => {
    k.add(k.box(w, H, d, 0.012), wall, { z: -d / 2 }); k.add(k.box(w + 0.03, 0.08, d + 0.03, 0.006), { color: mix(o.c, '#4a3c34', 0.55), grain: 0.8, moss: 0.3 }, { z: -d / 2 })
    k.add(k.box(w + 0.05, 0.04, 0.05, 0.006), trim, { y: H - 0.01 }); for (const s of [-1, 1]) k.add(k.box(0.05, 0.04, d + 0.03, 0), trim, { x: s * w * 0.5, y: H - 0.01, z: -d / 2 })
    // side walls: a couple of windows and a lamp, so they are never a black slab
    { const q = o.x > 0 ? 1 : -1; k.in({ x: (q * w) / 2, z: -d / 2, ry: (q * Math.PI) / 2 }, () => { for (let f = 0; f < o.floors; f++) for (const u of [-0.22, 0.2]) if ((f + (u > 0 ? 1 : 0)) % 2 || f === 0) k.window(u, f * FH + 0.16, 0.004, 0.13, 0.2, { emit: k.rnd(0.35, 0.6), color: k.pick(['#FFB95A', '#FFCB7A']), frame: o.trim }); k.add(k.box(0.04, 0.05, 0.04, 0), { color: '#FFD08A', emit: 1 }, { x: 0, y: 0.52, z: 0.03 }); k.lamp(0, 0.5, 0.24, { power: 1.25, reach: 0.72, color: '#ffbf73' }); k.lamp(0.1, 1.25, 0.4, { power: 0.6, reach: 0.6, color: '#ffa86a' }) }) }
    // ground floor
    if (brazil) {
      const D = k.archPoints(0, 0, 0.23, 0.45, 8); k.add(k.extrude(k.archPoints(0, 0, 0.31, 0.5, 8), 0.03), trim, { z: 0.004 }); k.add(k.extrude(D, 0.03), { color: '#6b2f1f', grain: 0.6 }, { z: 0.012 }); k.add(k.box(0.006, 0.4, 0.01, 0), '#2a120c', { z: 0.03 }); k.add(k.at(new THREE.CircleGeometry(0.095, 8, 0, Math.PI), {}), { color: '#FFC070', emit: 0.6 }, { y: 0.335, z: 0.0295 })
      for (const s of [-1, 1]) { const X = s * w * 0.33; k.add(k.extrude(k.archPoints(0, 0, 0.2, 0.33, 6), 0.024), trim, { x: X, y: 0.12, z: 0.004 }); k.add(k.at(new THREE.ShapeGeometry(new THREE.Shape(k.archPoints(0, 0, 0.14, 0.27, 6).map(p => new THREE.Vector2(...p)))), {}), { color: '#FFB95A', emit: k.rnd(0.35, 0.6), anim: 'window' }, { x: X, y: 0.14, z: 0.0175 }); k.add(k.box(0.008, 0.27, 0.008, 0), trim, { x: X, y: 0.14, z: 0.02 }); for (const q of [-1, 1]) k.add(k.box(0.06, 0.25, 0.012, 0), { color: '#2f6b5a', grain: 0.4 }, { x: X + q * 0.135, y: 0.14, z: 0.012 }) }
      for (const s of [-1, 0, 1]) k.add(k.box(0.05, H, 0.028, 0.006), trim, { x: s === 0 ? -w * 0.166 : s * (w / 2 - 0.025), z: 0.002 })
    } else {
      const X = w * 0.12; k.add(k.box(0.62 * w, 0.44, 0.02, 0), trim, { x: X, z: 0.004 }); k.add(k.box(0.56 * w, 0.37, 0.012, 0), { color: '#FFC98A', emit: 0.42 }, { x: X, y: 0.03, z: 0.011 }) // an open shop
      for (let r = 0; r < 3; r++) { k.add(k.box(0.54 * w, 0.007, 0.03, 0), '#6b4a32', { x: X, y: 0.12 + r * 0.095, z: 0.03 }); for (let i = 0; i < 11; i++) if (k.rnd() < 0.85) k.add(new THREE.PlaneGeometry(0.028, 0.03 + (i * 7 % 4) * 0.01).translate(0, 0.022, 0.012), { color: k.pick(['#d6402c', '#ffc72e', '#1f7ac0', '#2f8f5a', '#e9dcc0', '#e02a7a']), grain: 0.1 }, { x: X - 0.25 * w + (i * 0.5 * w) / 10, y: 0.127 + r * 0.095, z: 0.03 }) }
      k.add(k.box(0.6 * w, 0.1, 0.05, 0), { color: '#4a3322', grain: 0.5 }, { x: X, z: 0.05 }); k.lamp(X, 0.3, 0.2, { power: 0.8, reach: 0.45, color: '#ffc68a' })
      const aw = new Clay(), n = 9, aW = 0.68 * w; aw.grid(n, 2, (i, j) => [X - aW / 2 + (aW * i) / n, [0.4, 0.43, 0.53][j], [0.225, 0.22, 0.0][j]], i => (i % 2 ? '#f2ead8' : o.shop ?? '#d6402c')); k.add(aw.geo(), { color: '#ffffff', grain: 0.15, vary: 0 })
      k.add(k.box(0.17, 0.4, 0.02, 0), trim, { x: -w * 0.35, z: 0.004 }); k.add(k.box(0.135, 0.365, 0.02, 0), { color: k.pick(['#27506b', '#5b2f22', '#2f5a45']), grain: 0.4 }, { x: -w * 0.35, z: 0.01 })
    }
    // upper floors
    for (let f = 1; f < o.floors; f++) {
      const y = f * FH, col = o.party[(f - 1) % o.party.length], bw = w * (brazil ? 0.9 : f % 2 ? 0.94 : 0.8), bx = brazil || f % 2 ? 0 : w * 0.06, D = 0.25, open = brazil ? k.pick(['#FFC070', '#FFB95A']) : col === SKY ? '#46b4dc' : mix('#FFC070', col, 0.45)
      k.add(k.box(w + 0.02, 0.03, 0.02, 0), trim, { y: y - 0.03 }); k.add(k.box(bw, 0.036, D, 0.006), trim, { x: bx, y: y - 0.036, z: D / 2 })
      for (const s of [-1, 1]) k.add(k.hull([[-0.014, 0, 0], [0.014, 0, 0], [-0.014, -0.1, 0], [0.014, -0.1, 0], [-0.014, 0, 0.17], [0.014, 0, 0.17]]), trim, { x: bx + s * bw * 0.4, y: y - 0.036 })
      // open door and a window, the party light spilling out
      k.add(k.box(0.24, 0.44, 0.016, 0), trim, { x: bx - 0.08, y, z: 0.004 }); k.add(k.box(0.19, 0.4, 0.01, 0), { color: open, emit: 0.55, anim: 'window' }, { x: bx - 0.08, y, z: 0.009 }); k.window(bx + w * 0.29, y + 0.14, 0.006, 0.17, 0.21, { color: open, emit: 0.45, frame: o.trim }); if (w > 1.2) k.window(bx - w * 0.35, y + 0.14, 0.006, 0.15, 0.21, { color: '#FFC070', emit: 0.4, frame: o.trim })
      k.lamp(bx + 0.02, y + 0.44, 0.17, { color: col, power: 0.85, reach: 0.42 }); k.add(k.sphere(0.017, 6, 5), { color: col, emit: 1 }, { x: bx + 0.02, y: y + 0.46, z: 0.15 }); k.lamp(bx - 0.05, y + 0.34, 0.42, { color: mix('#ffb765', col, 0.3), power: 0.62, reach: 0.4 })
      // rail
      const n = Math.round(bw / (brazil ? 0.07 : 0.06)), rail = brazil ? trim : { color: k.pick(['#23262c', '#2d4a5c', '#e9e2d4']), metal: 0.3, grain: 0.15 }, hR = 0.185
      if (!brazil && f % 2 === 0) { k.add(k.box(bw, 0.13, 0.018, 0), { color: mix(o.c, col, 0.3), grain: 0.35 }, { x: bx, y, z: D - 0.012 }) } else { const posts = new Clay(); for (let i = 0; i <= n; i++) { const X = bx - bw / 2 + 0.012 + ((bw - 0.024) * i) / n; if (brazil) posts.turn([[0.008, 0], [0.0175, 0.05], [0.007, 0.11], [0.012, 0.17]], 4, o.trim, 1, { x: X, y, z: D - 0.014 }); else posts.put(k.soup([[-0.0045, 0, 0], [0.0045, 0, 0], [0.0045, hR, 0], [-0.0045, 0, 0], [0.0045, hR, 0], [-0.0045, hR, 0]]), rail.color, { x: X, y, z: D - 0.014, ry: 0.35 }) } k.add(posts.geo(), { color: '#ffffff', grain: 0.2, vary: 0 }) }
      k.add(k.box(bw, 0.016, 0.026, 0), rail, { x: bx, y: y + hR - 0.012, z: D - 0.014 }); for (const s of [-1, 1]) { k.add(k.box(0.016, 0.014, D, 0), rail, { x: bx + s * (bw / 2 - 0.01), y: y + hR - 0.012, z: D / 2 }); for (const q of [0.07, 0.15]) k.add(k.box(0.008, hR, 0.008, 0), rail, { x: bx + s * (bw / 2 - 0.01), y, z: q }) }
      const cols = [col, AMBER, k.pick([GOLD, PINK, SKY])]; bulbs(k, [bx - bw / 2, y + hR + 0.008, D + 0.006], [bx + bw / 2, y + hR + 0.008, D + 0.006], Math.round(bw * 11), { colors: cols, sag: 0.035, size: 0.0115 }); bulbs(k, [bx - bw / 2, y + FH - 0.06, D - 0.03], [bx + bw / 2, y + FH - 0.06, D - 0.03], Math.round(bw * 9), { colors: [AMBER, col], sag: 0.05, size: 0.0115 })
      // the party
      const m = o.crowd ?? 4; for (let i = 0; i < m; i++) person(k, { x: bx - bw * 0.42 + (bw * 0.84 * (i + k.rnd(0.25, 0.75))) / m, z: k.rnd(0.09, 0.19), y, ry: k.rnd(-0.7, 0.7), s: k.rnd(1.42, 1.62), arms: k.pick(['up', 'one', 'up', 'clap', 'side', 'phone', 'one']), far: true })
      if (k.rnd() < 0.6) { const px = bx + (k.rnd() < 0.5 ? -1 : 1) * (bw / 2 - 0.05); k.add(k.lathe([[0.022, 0], [0.034, 0.05]], 7), { color: '#b4623c', grain: 0.6 }, { x: px, y, z: 0.2 }); grow(k, 2, () => [px + k.rnd(-0.02, 0.02), 0.21, y + 0.05, k.rnd(0.1, 0.15)], ['flower', 'fern'], ['#e8466b', '#ff8fb0', '#ffd24a']) }
      if (!brazil && k.rnd() < 0.8) { k.add(k.box(0.12, 0.085, 0.05, 0.006), { color: '#d8d4c8', grain: 0.2 }, { x: -w / 2 + 0.09, y: y + 0.4, z: 0.03 }); k.add(k.at(new THREE.CircleGeometry(0.03, 8), {}), { color: '#4a4c50' }, { x: -w / 2 + 0.08, y: y + 0.442, z: 0.0575 }) }
    }
    if (brazil) { // stucco gable with a rosette, and a creeper
      k.add(k.extrude([[-w * 0.36, 0], [w * 0.36, 0], [w * 0.3, 0.06], [w * 0.16, 0.09], [w * 0.1, 0.19], [0, 0.22], [-w * 0.1, 0.19], [-w * 0.16, 0.09], [-w * 0.3, 0.06]], 0.06), wall, { y: H + 0.02, z: -0.01 }); k.add(k.torus(0.05, 0.012, 12), trim, { y: H + 0.12, z: 0.025 }); for (let i = 0; i < 6; i++) k.add(new THREE.OctahedronGeometry(0.014, 0), trim, { x: Math.sin(i * 1.047) * 0.025, y: H + 0.12 + Math.cos(i * 1.047) * 0.025, z: 0.026 })
    }
    if (o.vine || brazil) { const q = o.vine ?? (o.x > 0 ? 1 : -1); grow(k, 44, () => { const u = Math.pow(k.rnd(), 1.25), wide = 0.05 + 0.2 * (1 - u) + 0.09 * Math.sin(u * 9), rail = k.rnd() < 0.3; return [q * (w / 2 + 0.015 - k.rnd(wide)), rail ? D_RAIL + 0.01 : 0.015 + k.rnd(0.02), rail ? FH * (1 + Math.floor(k.rnd(o.floors - 1))) + k.rnd(-0.12, 0.16) : 0.02 + u * (H - 0.04), k.rnd(0.06, 0.125)] }, ['flower', 'flower', 'bush'], ['#e02a8a', '#ff7ab0', '#c02a72']) }
    // roof
    for (let i = 0; i < (o.roof === 'party' ? 1 : 2); i++) { const X = w * (i ? 0.26 : -0.28), Z = -d * k.rnd(0.45, 0.7); k.add(k.box(0.2, 0.08, 0.2, 0), { color: '#8a8378', grain: 0.6 }, { x: X, y: H, z: Z }); k.add(new Clay().turn([[0.1, 0], [0.105, 0.05], [0.1, 0.1], [0.105, 0.15], [0.085, 0.19], [0.03, 0.22]], 9, k.pick(['#2a2e35', '#2a2e35', '#1f4f7a'])).geo(), { color: '#ffffff', grain: 0.2 }, { x: X, y: H + 0.08, z: Z }) }
    if (o.roof === 'party') { k.lamp(0.1, H + 0.4, -0.1, { color: PINK, power: 0.9, reach: 0.5 }); for (let i = 0; i < 6; i++) person(k, { x: -w * 0.32 + i * w * 0.13, z: -0.06 - k.rnd(0.1), y: H + 0.01, ry: k.rnd(-0.6, 0.6), s: 1.55, arms: k.pick(['up', 'one', 'side']), far: true }); for (const s of [-1, 1]) k.add(k.bar([s * w * 0.46, H, -0.03], [s * w * 0.46, H + 0.48, -0.03], 0.007, 4), '#3a3d44'); bulbs(k, [-w * 0.46, H + 0.48, -0.03], [w * 0.46, H + 0.48, -0.03], 14, { colors: [GOLD, PINK, SKY, AMBER], sag: 0.07, size: 0.014 }) }
    else k.add(k.at(new THREE.SphereGeometry(0.09, 9, 3, 0, 6.283, 0, 0.9), { rx: 1.1 }), { color: '#c9c6bd', metal: 0.3 }, { x: 0.02, y: H + 0.12, z: -0.12 })
  })
}
/** Quieter blocks behind, still with lit windows and balcony slabs. */
function backBlock(k: Kit, x: number, z: number, ry: number, w: number, floors: number, c: string, y = 0) {
  const H = floors * 0.56, d = 0.8; k.in({ x, z, ry, y: y - 0.06 }, () => {
    k.add(k.box(w, H, d, 0), { color: c, grain: 0.45, moss: 0.1 }); k.add(k.box(w + 0.05, 0.05, d + 0.05, 0), { color: mix(c, '#efe6d2', 0.5), grain: 0.4 }, { y: H })
    for (let f = 0; f < floors; f++) for (const side of x < 0 ? [0, 1] : [0, 2]) { const L = side ? d : w, n = Math.max(2, Math.round(L / 0.38)), X: Xf = side === 0 ? { z: d / 2 } : { x: side === 1 ? w / 2 : -w / 2, ry: side === 1 ? Math.PI / 2 : -Math.PI / 2 }; k.in(X, () => { for (let i = 0; i < n; i++) { const on = k.rnd() < 0.55; k.window(-L / 2 + (L / n) * (i + 0.5), f * 0.56 + 0.17, 0.003, 0.11, 0.2, { emit: on ? k.rnd(0.35, 0.65) : 0.07, color: on ? k.pick(['#FFB95A', '#FFCB7A', '#ffd9a0', '#ff9fc4', '#9fe0ff']) : '#20344e' }) } if (f && side === 0) { k.add(k.box(L * 0.86, 0.03, 0.17, 0), { color: mix(c, '#efe6d2', 0.6) }, { y: f * 0.56 - 0.02, z: 0.08 }); k.add(k.box(L * 0.86, 0.1, 0.014, 0), { color: mix(c, '#efe6d2', 0.35) }, { y: f * 0.56, z: 0.16 }); if (k.rnd() < 0.7) k.lamp(k.rnd(-0.2, 0.2), f * 0.56 + 0.3, 0.2, { color: k.pick([AMBER, PINK, SKY, GOLD]), power: 0.6, reach: 0.42 }) } }) }
    k.add(new Clay().turn([[0.11, 0], [0.115, 0.16], [0.04, 0.22]], 8, '#2a2e35').geo(), { color: '#ffffff', grain: 0.2 }, { x: k.rnd(-0.2, 0.2), y: H + 0.05, z: k.rnd(-0.15, 0.15) })
  })
}

// ---------- the scene
export function build(k: Kit) {
  const spur = (x: number, z: number) => x > 0.9 && x < 3.75 && z > -0.36 && z < 0.46 // the lane the rolling danfo turns into
  const back = (x: number, z: number) => x > 2.95 && x < 3.75 && z < 0.2
  const road = (x: number, z: number) => Math.abs(x) < 1.0 || spur(x, z) || back(x, z)
  const ground = (x: number, z: number) => (road(x, z) ? 0 : 0.022) + 0.07 * smooth(1.6, 4, Math.abs(x)) * (road(x, z) ? 0 : 1) * (1 + k.fbm(x * 0.8, z * 0.8, 3)) - 0.85 * smooth(-4.75, -6.2, z)
  k.island({ radius: 7, rings: 34, height: ground, grain: 0.8, moss: 0.1, color: (x, z) => { const n = 0.5 + 0.5 * k.noise(x * 6, z * 6), m = 0.5 + 0.5 * k.noise(x * 1.6 + 3, z * 1.6); return road(x, z) ? mix('#676057', '#94877a', n * 0.55 + 0.45 * smooth(0.1, 0.5, k.noise(x * 1.9, z * 1.9)) + 0.3 * smooth(0.55, 1, Math.abs(x))) : Math.abs(x) < 1.75 ? mix('#8a7657', '#a08a66', n) : mix('#5d6a3c', '#8a7650', m) } })
  // the lagoon starts where the road ends, at the height of the landmark's own water
  { const y = -0.52, l: P3[] = [], Q = (a: P3, b: P3, c: P3, d: P3) => l.push(a, b, c, a, c, d); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const X = (u: number, r: number) => (u / 12 - 0.5) * 2 * r, z = [-5.0, -5.8, -6.6, -7.6], r = [5.2, 4.6, 4.2, 3.6]; Q([X(i, r[j]), y, z[j]], [X(i + 1, r[j]), y, z[j]], [X(i + 1, r[j + 1]), y, z[j + 1]], [X(i, r[j + 1]), y, z[j + 1]]) } k.water(k.soup(l), { color: '#0c3a48', foam: 0.04 }) }
  // kerbs, gutter slabs, worn paint on the road, patches
  for (const s of [-1, 1]) for (let i = 0; i < 25; i++) { const z = 3.3 - i * 0.32; if (s > 0 && z > -0.5 && z < 0.6) continue; k.add(k.box(0.07, 0.05, 0.305, 0), { color: k.pick(['#a79f90', '#b5ac9b', '#968d7e']), grain: 0.75, moss: 0.1 }, { x: s * 1.03, z, rz: k.rnd(-0.03, 0.03) }); if (z < 2.4 && z > -1.9) for (let q = 0; q < 2; q++) if (k.rnd() < 0.84) k.add(k.box(0.2, 0.022, 0.145, 0), { color: k.pick(['#8f8677', '#9d9484', '#837a6c']), grain: 0.8, moss: 0.15 }, { x: s * 1.18, y: 0.016, z: z + (q - 0.5) * 0.158, ry: k.rnd(-0.05, 0.05), rx: k.rnd(-0.03, 0.03) }) }
  for (let i = 0; i < 15; i++) { const z = 3.1 - i * 0.55; if (k.rnd() < 0.85) k.add(k.box(0.035, 0.004, k.rnd(0.2, 0.3), 0), { color: '#d8ccb0', grain: 0.95, anim: 'twinkle' }, { x: 0.17 + k.rnd(-0.01, 0.01), y: 0.001, z }) }

  // houses: two on each side, one that closes the view, two more for wide screens
  house(k, { x: -1.5, z: -1.42, ry: 1.02, w: 1.22, floors: 3, c: '#d98e5f', trim: '#f1e6cf', style: 'brazil', party: [GOLD, PINK], crowd: 5 })
  house(k, { x: -1.62, z: -2.95, ry: 0.92, w: 1.2, floors: 3, c: '#8fb5a3', trim: '#efe7d6', style: 'flats', party: [SKY, AMBER, PINK], shop: '#1f7ac0', crowd: 3 })
  house(k, { x: -1.02, z: -4.35, ry: 0.2, w: 1.35, floors: 3, c: '#e6b84c', trim: '#f4ecda', style: 'flats', party: [PINK, AMBER, SKY], shop: '#d6402c', crowd: 4, roof: 'party', vine: 1 })
  house(k, { x: 1.66, z: -1.82, ry: -1.0, w: 1.22, floors: 3, c: '#c9c2b4', trim: '#7a3f2c', style: 'flats', party: [PINK, GOLD], shop: '#12906a', crowd: 5, vine: -1 })
  house(k, { x: 1.86, z: -3.35, ry: -0.86, w: 1.2, floors: 3, c: '#c8607a', trim: '#f4ecda', style: 'brazil', party: [AMBER, SKY], crowd: 3 })
  house(k, { x: -2.28, z: 0.42, ry: 0.98, w: 1.3, floors: 3, c: '#e8d3a8', trim: '#8a4a34', style: 'flats', party: [AMBER, SKY], shop: '#e02a7a', crowd: 3 })
  house(k, { x: 2.52, z: 1.5, ry: -1.05, w: 1.2, floors: 2, c: '#5f9fb8', trim: '#f1e6cf', style: 'brazil', party: [GOLD], crowd: 3 })
  const paint = ['#e8d3a8', '#d98e5f', '#c9c2b4', '#8fb5a3', '#e6b84c', '#b86a5a', '#7f9fb0']
  for (const [x, z, ry, w, f] of [[-3.2, -1.2, 0.9, 1.2, 4], [-3.4, -2.9, 0.7, 1.1, 5], [-2.7, -4.3, 0.35, 1.1, 4], [-3.9, 0.9, 1.1, 1.2, 3], [-3.6, 2.6, 1.3, 1.1, 2], [2.55, -4.5, -0.45, 0.9, 3], [4.3, -3.6, -0.7, 1.1, 4], [4.5, -1.9, -0.9, 1.2, 4], [4.6, 1.5, -1.2, 1.1, 3], [3.9, 2.9, -1.2, 1.1, 2], [-4.9, -0.6, 1.0, 1.1, 3], [-4.8, -2.4, 0.8, 1.1, 4], [5.6, 0.1, -1.4, 1.1, 3]] as const) backBlock(k, x, z, ry, w, f, k.pick(paint), ground(x, z))

  // strings of bulbs across the street
  const cols = [GOLD, '#ffe0a0', PINK, AMBER, SKY]
  for (const [a, b, n] of [[[-1.36, 1.22, -0.98], [1.34, 1.3, -1.5], 19], [[-1.3, 1.62, -1.75], [1.42, 1.32, -2.35], 19], [[-1.28, 1.8, -2.6], [1.6, 1.26, -3.0], 20]] as [P3, P3, number][]) bulbs(k, a, b, n, { colors: cols, sag: 0.16, size: 0.0165, power: 0.42, every: 4 })
  // a leaning pole with its tangle of cables
  for (const [x, z, h] of [[1.32, 0.86, 1.62], [-1.3, -0.52, 1.7]] as const) { k.add(k.cyl(0.018, 0.028, h, 7), { color: '#8a8071', grain: 0.8 }, { x, z, rz: x > 0 ? -0.03 : 0.04 }); k.add(k.box(0.34, 0.02, 0.02, 0), { color: '#4a3a2c', grain: 0.7 }, { x, z, y: h - 0.12, ry: 0.3 }); k.add(k.bar([x, h - 0.3, z], [x - Math.sign(x) * 0.22, h - 0.22, z + 0.05], 0.007, 4), '#4a4d54'); k.add(k.box(0.09, 0.02, 0.05, 0), { color: '#FFD9A0', emit: 1 }, { x: x - Math.sign(x) * 0.25, y: h - 0.24, z: z + 0.05 }); k.lamp(x - Math.sign(x) * 0.27, h - 0.32, z + 0.06, { power: 1.0, reach: 0.75, color: '#ffc880' }) }
  for (let i = 0; i < 2; i++) k.add(k.tube([[-1.3 + (i - 1.5) * 0.09, 1.6 - i * 0.012, -0.52], [-0.1, 1.3 - i * 0.05, 0.18], [1.32 + (i - 1.5) * 0.09, 1.52 - i * 0.012, 0.86]], 0.0032, 3, true, 9), '#14151a')

  // the sound system at the kerb: two stacks of speakers and a DJ
  k.in({ x: 1.36, z: -1.02, ry: -0.64, y: 0.02 }, () => {
    const box = { color: '#1b1c21', grain: 0.25 }, cone = (x: number, y: number, r: number) => { k.add(k.at(k.lathe([[r, 0.012], [r * 0.92, 0.014], [r * 0.4, 0], [r * 0.28, 0.006], [0.001, 0.012]], 10), { rx: Math.PI / 2 }), { color: '#4d5058', metal: 0.35, grain: 0.05, anim: 'people' }, { x, y, z: 0.106 }); k.add(new THREE.TorusGeometry(r, 0.005, 4, 12), { color: '#9a9ea6', metal: 0.8 }, { x, y, z: 0.114 }) }
    for (const s of [-1, 1]) k.in({ x: s * 0.32, rz: s * 0.012 }, () => { for (let i = 0; i < 3; i++) { k.add(k.box(0.27, 0.235, 0.21, 0.008), box, { y: i * 0.24, x: k.rnd(-0.008, 0.008) }); if (i < 2) cone(0, i * 0.24 + 0.118, 0.088); else { cone(-0.06, i * 0.24 + 0.085, 0.05); cone(0.06, i * 0.24 + 0.085, 0.05); k.add(k.box(0.2, 0.05, 0.012, 0), { color: '#5a5d66', metal: 0.4 }, { y: i * 0.24 + 0.155, z: 0.105 }) } } k.add(k.box(0.22, 0.02, 0.02, 0), { color: s < 0 ? PINK : SKY, emit: 0.9, anim: 'twinkle' }, { y: 0.722, z: 0.09 }); k.lamp(0, 0.86, 0.2, { color: s < 0 ? PINK : SKY, power: 0.75, reach: 0.5 }) })
    k.add(k.box(0.34, 0.21, 0.15, 0), { color: '#7a2ea8', grain: 0.2 }, { z: 0.03 }); k.add(k.box(0.36, 0.014, 0.18, 0), '#22242a', { y: 0.21, z: 0.03 }); for (const s of [-1, 1]) { k.add(k.cyl(0.045, 0.045, 0.012, 12), { color: '#33363d', metal: 0.6 }, { x: s * 0.105, y: 0.224, z: 0.03 }); k.add(k.cyl(0.014, 0.014, 0.014, 8), { color: GOLD, emit: 0.5 }, { x: s * 0.105, y: 0.225, z: 0.03 }) } k.add(k.box(0.08, 0.02, 0.1, 0), { color: SKY, emit: 0.45, anim: 'twinkle' }, { y: 0.224, z: 0.03 }); k.lamp(0, 0.38, 0.12, { color: '#ffb765', power: 0.6, reach: 0.4 })
    person(k, { x: 0, z: -0.13, ry: 0, s: 1.75, wear: 'tee', print: ['#ffc400', '#1c4fa8', '#e02a7a'], head: 'short', arms: 'one' }); k.add(k.torus(0.043, 0.006, 10, Math.PI), { color: '#e8e4da', anim: 'people' }, { y: 0.28, z: -0.13 })
  })
  k.add(k.tube([[1.5, 0.03, -0.72], [1.62, 0.03, -0.55], [1.86, 0.03, -0.62]], 0.006, 4, true, 6), '#1a1b20'); generator(k, 1.92, -0.62, 0.4, '#d6203f', 0.03)

  // sellers with lamps under big parasols
  parasol(k, -1.2, -0.42, ['#e02a4a', '#f4ead2'], { r: 0.4, h: 0.64 }); table(k, -1.08, -0.4, 1.05, '#1277c9', 'puffs', { w: 0.36 }); person(k, { x: -1.29, z: -0.5, y: 0.02, ry: 1.2, s: 1.7, wear: 'gown', print: PRINT[0], arms: 'carry' })
  table(k, -0.7, 1.92, 0.55, '#c8342c', 'grill', { w: 0.36, lamp: 0.75 }); person(k, { x: -0.84, z: 1.76, ry: 0.62, s: 1.72, wear: 'buba', print: PRINT[2], arms: 'carry' })
  parasol(k, -1.62, 1.35, ['#12906a', '#ffd23a'], { r: 0.44, h: 0.66 }); table(k, -1.46, 1.42, 0.9, '#ffd23a', 'fruit', { w: 0.42 }); person(k, { x: -1.66, z: 1.28, y: 0.03, ry: 1.0, s: 1.7, wear: 'gown', print: PRINT[3], arms: 'one' }); generator(k, -1.36, 0.86, 0.9, '#1f6fb8', 0.03)
  parasol(k, 1.62, 1.02, ['#1277c9', '#ffd23a'], { r: 0.36, h: 0.64 }); table(k, 1.44, 1.08, -0.85, '#e02a7a', 'drinks', { w: 0.38 }); person(k, { x: 1.62, z: 0.98, y: 0.03, ry: -0.9, s: 1.7, wear: 'dress', print: PRINT[4], arms: 'carry' })
  parasol(k, 1.28, -2.62, ['#ff9a1f', '#7a2ea8'], { r: 0.34, h: 0.58 }); table(k, 1.16, -2.6, -0.8, '#f4ead2', 'fruit'); generator(k, -1.2, -2.1, 0.8, '#ffb400', 0.03)
  // plastic chairs, an ice box
  for (const [x, z, r, c] of [[-1.3, -0.05, 1.3, '#e9e4d8'], [-1.18, 0.62, 0.9, '#d6402c'], [1.32, 1.5, -1.2, '#e9e4d8'], [1.5, 1.62, -0.7, '#1f7ac0']] as const) k.in({ x, z, y: 0.03, ry: r }, () => { k.add(k.box(0.09, 0.01, 0.09, 0), { color: c }, { y: 0.075 }); k.add(k.box(0.09, 0.1, 0.01, 0), { color: c }, { y: 0.08, z: -0.045 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(k.box(0.01, 0.076, 0.01, 0), { color: c }, { x: a * 0.038, z: b * 0.038 }) })

  // people along the kerbs, waving, filming, clapping, waiting for the bus
  const wait: [number, number, number, Arms, Folk['wear']?][] = [
    [-0.84, 0.18, 1.1, 'one', 'tee'], [-0.93, -0.06, 0.9, 'carry', 'gown'], [-1.12, 0.3, 1.3, 'phone', 'dress'], [-1.16, 1.02, 0.9, 'clap', 'gown'], [-1.3, 1.12, 1.2, 'down', 'buba'], [-1.1, 0.78, 1.0, 'up', 'tee'], [-1.12, -1.0, 0.7, 'up', 'dress'], [-1.04, -1.22, 0.8, 'clap', 'tee'], [-1.2, -2.5, 0.9, 'phone', 'gown'], [-1.08, -3.2, 0.5, 'one', 'tee'],
    [0.9, -0.66, -0.4, 'up', 'tee'], [1.02, -0.5, -0.9, 'side', 'dress'], [1.08, -1.5, -0.6, 'phone', 'buba'], [1.18, -1.68, -0.8, 'clap', 'gown'], [1.12, -2.25, -0.9, 'one', 'tee'], [1.2, 0.72, -1.2, 'clap', 'buba'], [1.12, 0.98, -1.4, 'one', 'dress'], [1.16, 1.98, -0.9, 'up', 'tee'], [1.3, 2.12, -0.7, 'clap', 'gown'], [-1.14, 2.02, 0.8, 'up', 'dress'], [-1.3, 2.2, 0.9, 'one', 'tee'], [-0.02, -3.72, 0.25, 'side', 'gown'], [0.17, -3.98, 0.1, 'up', 'tee'], [1.12, -3.2, -0.5, 'phone', 'dress'], [-0.24, -3.5, 0.3, 'clap', 'buba'],
  ]
  for (const [i, [x, z, ry, arms, wear]] of wait.entries()) person(k, { x, z, y: Math.abs(x) > 1.0 ? 0.035 : 0.003, ry: ry + k.rnd(-0.25, 0.25), s: k.rnd(1.5, 1.78), arms, wear, print: PRINT[i % PRINT.length], far: z < -0.9 || Math.abs(x) > 1.29 })

  // cars waiting behind the last danfo, and one by the water
  car(k, -0.55, -3.55, 0.3, '#8d2f2a'); car(k, 0.98, -3.95, Math.PI - 0.7, '#2c5a83')

  for (let i = 0; i < 60; i++) { const x = k.rnd(-0.9, 0.9), z = k.rnd(0.7, 3.2); k.add(k.soup([[-0.012, 0.004, 0], [0.012, 0.006, 0.004], [0.002, 0.012, -0.014]]), { color: k.pick([GOLD, PINK, SKY, '#f4ead2', '#ff8a3a']), grain: 0, vary: 0.1, anim: 'twinkle' }, { x, z, ry: k.rnd(6), s: k.rnd(0.8, 1.5) }) }
  k.in({ x: 0.92, z: 2.12, ry: -0.5, y: 0.0 }, () => { k.add(k.box(0.2, 0.1, 0.14, 0), { color: '#c8342c', grain: 0.2 }); for (let i = 0; i < 8; i++) k.add(k.cyl(0.006, 0.014, 0.06, 5), { color: k.pick(['#5fae3a', '#ff8a1f', '#2a1a14']), metal: 0.35 }, { x: -0.07 + (i % 4) * 0.046, y: 0.07, z: -0.03 + Math.floor(i / 4) * 0.06 }) })

  // green: almond trees, palms at the water, creepers, pots, shore grass
  almond(k, -1.95, 1.9, 0.95, 0.03); almond(k, 2.25, 0.86, 0.85, 0.03); almond(k, 2.42, -0.78, 1.0, 0.05); almond(k, 1.2, -3.62, 0.92, 0.02)
  for (const [x, z, s] of [[0.86, -4.85, 1.2], [-2.0, -4.95, 1.2], [2.0, 2.65, 0.85], [-2.5, 2.8, 1.0], [2.35, -4.95, 1.2]] as const) palm(k, x, z, s, ground(x, z) - 0.02)
  grow(k, 84, () => { const s = k.rnd() < 0.5 ? -1 : 1, x = s * k.rnd(1.9, 6.2), z = k.rnd(-4.9, 4.4); return spur(x, z) || back(x, z) ? null : [x, z, ground(x, z) - 0.02, k.rnd(0.16, 0.38)] })
  grow(k, 50, () => { const x = k.rnd(-2.6, 3.4), z = k.rnd(-5.15, -4.55); return [x, z, ground(x, z) - 0.02, k.rnd(0.14, 0.34)] }, ['tuft', 'fern', 'bush', 'tuft', 'flower'])
  for (const [cx, cz, n] of [[-1.34, 0.52, 7], [-1.3, 1.72, 6], [1.2, 0.62, 6], [1.36, 2.4, 9], [-1.34, 2.5, 9], [-1.32, -0.86, 6], [1.3, -1.32, 6], [-1.36, -2.1, 6], [1.36, -2.95, 7], [-1.7, -0.62, 6]] as const) grow(k, n, () => [cx + k.rnd(-0.16, 0.16), cz + k.rnd(-0.16, 0.16), 0.02, k.rnd(0.1, 0.22)])
  for (const [x, z, n] of [[-0.3, -4.3, 8], [0.12, -4.42, 7], [0.6, -4.4, 9], [1.0, -4.1, 5]] as const) grow(k, n, () => [x + k.rnd(-0.18, 0.18), z + k.rnd(-0.07, 0.07), -0.01, k.rnd(0.12, 0.26)], ['flower', 'fern', 'bush'])
  // potted plants by the doors
  for (const [x, z] of [[-1.2, -1.16], [-1.18, -1.76], [1.3, -1.98], [-1.2, 0.04], [1.34, 0.98], [1.12, 1.3], [-1.08, 1.24], [-1.06, -0.9], [1.1, -2.0]] as const) { k.add(k.lathe([[0.035, 0], [0.055, 0.08], [0.06, 0.088]], 8), { color: k.pick(['#b4623c', '#1f7ac0', '#e6b84c']), grain: 0.5 }, { x, z, y: 0.03 }); grow(k, 3, () => [x + k.rnd(-0.025, 0.025), z + k.rnd(-0.025, 0.025), 0.1, k.rnd(0.14, 0.22)], ['fern', 'flower']) }

  // light in pools along the road, and four glows for the lagoon to mirror
  for (const l of STREET_LIGHT) k.lamp(...l.p, l); for (const [x, z, c] of [[-0.5, 0.72, '#ffc27a'], [0.45, 0.1, '#ffb765'], [0.2, -1.15, '#ffc27a'], [-0.3, -2.2, '#ffb765'], [0.55, -3.3, '#ff9f7a'], [2.3, 0.1, '#ffb765'], [0.72, 1.5, '#ffb765']] as const) k.lamp(x, 0.72, z, { power: 0.95, reach: 0.72, color: c })
  k.add(k.sphere(0.018, 7, 5), { color: '#FFD08A', emit: 1, anim: 'flicker' }, { x: -0.62, y: 0.4, z: 1.72 }); k.add(k.bar([-0.9, 0, 1.68], [-0.9, 0.44, 1.68], 0.007, 4), '#4a4d54'); k.add(k.bar([-0.9, 0.44, 1.68], [-0.62, 0.435, 1.72], 0.005, 4), '#4a4d54')
  for (const [x, z, c] of [[-1.2, -5.6, '#a0672a'], [0.4, -5.7, '#8a3a5a'], [1.8, -5.6, '#a0672a'], [3.0, -5.7, '#2a6a8a']] as const) k.lamp(x, -1.7, z, { power: 3.6, reach: 1.0, color: c })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283), r = k.rnd(5, 6.7); k.mist(Math.cos(a) * r, 0.12, Math.sin(a) * r, k.rnd(0.8, 1.5), 0.2) }
  for (let i = 0; i < 10; i++) k.mist(k.rnd(-4, 4), -0.3, k.rnd(-7.2, -5.6), k.rnd(0.8, 1.4), 0.2); for (let i = 0; i < 6; i++) k.mist(k.rnd(-1.6, 1.8), k.rnd(0.5, 1.1), k.rnd(-4, -2), k.rnd(0.5, 0.8), 0.07, '#d8a890')
}
