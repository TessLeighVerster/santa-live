import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Kit, type Geo, type Mat, type P2, type P3, mix, smooth } from '../tools/kit.ts'
// Midnight on Christmas Eve in Oaxaca's main square. A calenda comes round the bandstand: a glowing cloth globe, two dancing giants, lanterns, a band.
// Laurels wrapped in light, arcades of green stone with cafe tables, rows of cut-paper flags. In front a star pinata hangs from a branch.
// The giants, the globe, the girl with the stick and the pinata move, so they are separate files in actors/ and are placed by src/scenes/oaxaca.ts.
export const PINATA: P3 = [0.32, 1.41, 1.0] // top of the rope
export const meta = {
  viewFrom: 14, height: 2.2, radius: 7, focus: [0, 0.42, 0], dist: 4.1, pitch: 0.2, fov: 34, land: [-0.86, 0.03, -2.2, 1.27],
  landmark: { x: -0.95, y: 1.16, z: -11, s: 0.56 }, circle: { x: 0, y: 3.7, z: -10, r: 4.6 }, palette: ['#ff4fa3', '#ffb627', '#22d3c5'],
  hot: [{ id: 'pinata', label: 'Swing at the piñata', p: [0.4, 0.07, 0.72], r: 0.72 }], teamScale: 0.172,
}
export const bakeOptions = { aoDist: 0.7, fine: 0.13, coarse: 0.8, maxTris: 65000 }

const PAPER = ['#ff3f97', '#ff8a1e', '#18bfb2', '#9a4fd6', '#ffc524', '#e8303f', '#4fb648']
const SKIN = ['#a8714a', '#8d5a3a', '#c08a5e', '#b57b50', '#7a4c30'], CLOTHES = ['#d8327e', '#2f7fb8', '#e8a02c', '#3a8f62', '#8a4fb0', '#e9dfc9', '#d9582f', '#20a096', '#f0e6d2']
const WALLS = ['#d98e32', '#b5452c', '#2f6fb0', '#e26d8f', '#8fae7a', '#f3e2bd']
const STONE: Mat = { color: '#84c09c', grain: 0.55, vary: 0.07 }, PALE: Mat = { color: '#b9d8bd', grain: 0.5, vary: 0.05 }, IRON: Mat = { color: '#1f4a40', metal: 0.45, grain: 0.2, vary: 0.04 }

// ---------- cut paper: four patterns of real holes
const spin = (cx: number, cy: number, n: number, r0: number, r1: number, w: number, from = 0): P2[][] => Array.from({ length: n }, (_, i) => { const t = from + (i / n) * 6.2832, c = Math.cos(t), s = Math.sin(t), m = r0 + (r1 - r0) * 0.58; return [[cx + c * r0, cy + s * r0], [cx + c * m + s * w, cy + s * m - c * w], [cx + c * r1, cy + s * r1], [cx + c * m - s * w, cy + s * m + c * w]] as P2[] })
const gem = (x: number, y: number, a: number, b = a): P2[] => [[x - a, y], [x, y - b], [x + a, y], [x, y + b]]
const PATTERNS: P2[][][] = [
  [...spin(0, -0.062, 8, 0.011, 0.04, 0.0068), ...[-1, 1].flatMap(s => [gem(s * 0.068, -0.026, 0.011, 0.008), gem(s * 0.068, -0.098, 0.011, 0.008), gem(s * 0.062, -0.062, 0.007, 0.013)]), ...[-2, -1, 0, 1, 2].map(i => gem(i * 0.034, -0.124, 0.0085, 0.006))], // flower
  [Array.from({ length: 14 }, (_, i) => { const t = 1.5708 + (i / 14) * 6.2832, r = i % 2 ? 0.014 : 0.034; return [Math.cos(t) * r, -0.062 + Math.sin(t) * r] as P2 }), ...spin(0, -0.062, 7, 0.036, 0.052, 0.0052, 1.5708 + 0.4488), ...[-1, 1].flatMap(s => [gem(s * 0.069, -0.028, 0.01), gem(s * 0.069, -0.1, 0.01), gem(s * 0.074, -0.064, 0.0055, 0.014)]), ...[-2, -1, 0, 1, 2].map(i => gem(i * 0.034, -0.126, 0.0085, 0.0055))], // seven-pointed star
  [...[-1, 0, 1].flatMap(r => [-2, -1, 0, 1, 2].map(c => gem(c * 0.033 + (r % 2 ? 0.008 : -0.008), -0.06 + r * 0.031, 0.0125, 0.0115))), ...[-2, -1, 0, 1, 2].map(i => gem(i * 0.034, -0.125, 0.008, 0.005))], // lattice
  [...spin(0, -0.06, 12, 0.026, 0.047, 0.0045), Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.7854) * 0.017, -0.06 + Math.sin(i * 0.7854) * 0.017] as P2), ...[-1, 1].flatMap(s => [...spin(s * 0.068, -0.03, 3, 0.002, 0.013, 0.004), ...spin(s * 0.068, -0.094, 3, 0.002, 0.013, 0.004)]), ...[-2, -1, 0, 1, 2].map(i => gem(i * 0.034, -0.126, 0.0085, 0.0055))], // sun
]
/** Fewer holes for rows that hang further away. */
const FAR: P2[][][] = [spin(0, -0.066, 6, 0.012, 0.052, 0.011), [...spin(0, -0.066, 4, 0.008, 0.05, 0.012), gem(-0.066, -0.066, 0.01, 0.03), gem(0.066, -0.066, 0.01, 0.03)]]
const flagGeo = (holes: P2[][]): Geo => {
  const out: P2[] = [[0.088, 0], [-0.088, 0], [-0.088, -0.132]]; for (let i = 0; i < 5; i++) { const x = -0.088 + i * 0.0352; out.push([x + 0.009, -0.147], [x + 0.0176, -0.152], [x + 0.0262, -0.147], [x + 0.0352, -0.134]) }
  const s = new THREE.Shape(out.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return new THREE.ShapeGeometry(s)
}

/** Rounded shading with shared points: a third of the size of a faceted shape. */
const soft = (g: Geo): Geo => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m }
/** A box with only the faces you can see: f front, t top, b bottom, l left, r right. */
const shell = (w: number, h: number, d: number, faces = 'ftblr'): Geo => {
  const x = w / 2, z = d / 2, Q: Record<string, P3[]> = { f: [[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], t: [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], b: [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]], l: [[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]], r: [[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]] }, g = new THREE.BufferGeometry(), l: P3[] = []
  for (const c of faces) { const q = Q[c]; l.push(q[0], q[1], q[2], q[0], q[2], q[3]) } g.setAttribute('position', new THREE.Float32BufferAttribute(l.flat(), 3)); g.computeVertexNormals(); return g
}

export function build(k: Kit) {
  const FLAGS = PATTERNS.map(flagGeo), FARS = FAR.map(flagGeo)
  /** A simpler person for the crowd further off: about 100 triangles. sit leaves out the legs. */
  const folk = (x: number, z: number, o: { y?: number; ry?: number; s?: number; coat?: string; hat?: string; arms?: string; skirt?: boolean; sit?: boolean } = {}) => k.in({ x, z, y: o.y ?? 0.021, ry: o.ry ?? k.rnd(6.28), s: o.s ?? 1.5 }, () => {
    const m = (color: string): Mat => ({ color, grain: 0.1, anim: 'people', vary: 0 }), coat = m(o.coat ?? k.pick(CLOTHES)), skin = m(k.pick(SKIN)), sides = z > 0 ? 4 : 3, hat = o.hat ?? (k.rnd() < 0.3 ? '#dcb868' : '')
    if (o.sit) { /* on a chair */ } else if (o.skirt) k.add(new THREE.CylinderGeometry(0.022, 0.044, 0.075, 6, 1, true).translate(0, 0.0375, 0), m(k.pick(CLOTHES))); else for (const q of [-1, 1]) k.add(new THREE.CylinderGeometry(0.0135, 0.0115, 0.07, sides, 1, true).translate(q * 0.016, 0.035, 0), m(k.pick(['#23303f', '#3b2f2a', '#4b4f5a'])))
    k.add(new THREE.LatheGeometry([[0.026, 0.062], [0.032, 0.09], [0.028, 0.116], [0.006, 0.13]].map(q => new THREE.Vector2(...(q as P2))), 5), coat); k.add(new THREE.SphereGeometry(0.0225, 6, 3).translate(0, 0.146, 0), skin)
    k.add(new THREE.SphereGeometry(0.0248, 5, 2, 0, 6.2832, 0, 1.6).translate(0, 0.149, -0.002), m('#1d1613')); if (hat) k.add(new THREE.ConeGeometry(0.045, 0.026, 7, 1, true).translate(0, 0.173, 0), m(hat))
    const a = o.arms ?? 'down', arm = (q: number, up: string) => k.add(new THREE.CylinderGeometry(0.0085, 0.0088, 0.062, sides, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), (up === 'up' ? new THREE.Vector3(q * 0.35, 1, 0.1) : up === 'forward' ? new THREE.Vector3(-q * 0.15, -0.25, 1) : new THREE.Vector3(q * 0.28, -1, 0.12)).normalize())).translate(q * (up === 'forward' ? 0.028 : 0.042), up === 'up' ? 0.142 : up === 'forward' ? 0.105 : 0.09, up === 'forward' ? 0.028 : 0.004), coat)
    arm(-1, a === 'one-up' ? 'down' : a); arm(1, a === 'one-up' ? 'up' : a)
  })
  // ---------- ground: big slabs of green and grey stone
  k.island({ radius: 7, rings: 13, height: (x, z) => -0.02 + 0.5 * smooth(-5.7, -6.4, z), hole: (x, z) => Math.abs(x) < 2.2 && z > -4.0 && z < 3.2 && Math.hypot(x, z + 3.35) > 0.95, grain: 0.8, moss: 0.2, color: (x, z) => mix('#5d6658', '#7b7a62', 0.5 + 0.5 * k.noise(x * 1.6, z * 1.6)) })
  const slab = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const BEDS: P3[] = [[-1.95, -0.75, 0.42], [1.98, -0.85, 0.42], [-1.42, -2.95, 0.36], [1.46, -3.05, 0.36], [1.44, 1.0, 0.36], [-1.72, 1.35, 0.38]]
   k.add(new THREE.PlaneGeometry(4.9, 7.9).rotateX(-Math.PI / 2), { color: '#4d5046', grain: 0, vary: 0, emit: 0.051 }, { y: -0.004, z: -0.25 })
  for (let z = 3.6, r = 0; z > -4.3; r++) {
    const d = r % 5 === 3 ? 0.13 : k.pick([0.24, 0.27, 0.3]), zc = z - d / 2; z -= d
    for (let x0 = -2.5 - k.rnd(0.3); x0 < 2.5;) {
      const w = r % 5 === 3 ? k.rnd(0.4, 0.62) : k.rnd(0.24, 0.52), x = x0 + w / 2; x0 += w
      if (Math.hypot(x * 0.96, zc + 3.35) < 0.74 || BEDS.some(([bx, bz, q]) => Math.max(Math.abs(x - bx), Math.abs(zc - bz)) < q * 0.58)) continue
      const col = r % 5 === 3 ? k.pick(['#b08c74', '#bb967a', '#a5836c']) : k.pick(['#83937a', '#8d9b80', '#7a8a70', '#94a184', '#9a9a86', '#a39d86'])
      k.add(slab, { color: col, grain: 0.75, metal: 0.2, vary: 0.09 }, { x, z: zc, y: 0.006 + k.rnd(-0.002, 0.002), rx: k.rnd(-0.01, 0.01), rz: k.rnd(-0.01, 0.01), ry: k.rnd(-0.01, 0.01), sx: w - 0.011, sz: d - 0.011 })
    }
  }
  // bits of cut paper that have already come down
  for (let i = 0; i < 120; i++) { const near = i < 80, a = k.rnd(6.283), q = Math.sqrt(k.rnd()) * (near ? 0.75 : 2), x = (near ? PINATA[0] - 0.12 : 0) + Math.cos(a) * q, z = (near ? PINATA[2] : 0.4) + Math.sin(a) * q * (near ? 0.9 : 0.8); k.add(new THREE.PlaneGeometry(0.02, 0.014).rotateX(-Math.PI / 2), { color: k.pick(PAPER), grain: 0, vary: 0.1 }, { x, z, y: 0.0115, ry: k.rnd(6.28) }) }

  // ---------- plants and light
  const bulbs = ['#FFC670', '#FFD694', '#FFB24A']
  const OCT = soft(new THREE.OctahedronGeometry(1, 0))
  const bulb = (p: P3, c = k.pick(bulbs), r = 0.0125) => k.add(OCT, { color: c, emit: 0.85, anim: 'twinkle' }, { x: p[0], y: p[1], z: p[2], s: r })
  const lump = (r: number, sq = 0.8): Geo => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.getAttribute('position'), o = k.rnd(60); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.3 * k.noise((x / r) * 1.9 + o, (y / r) * 1.9, (z / r) * 1.9); p.setXYZ(i, x * f, y * f * sq, z * f) } return soft(g) }
  const LEAF = ['#2c5a35', '#34683a', '#274f33', '#3f7440']
  const BRACTS = (() => { const v: number[] = [0, 0.6, 0], ix: number[] = [], up: number[] = [0, 1, 0]; for (let i = 0; i < 6; i++) { const a = i * 1.0472, w = 0.135, c = Math.cos(a), q = Math.sin(a), n = v.length / 3; v.push(c * 0.27 - q * w, 0.63, q * 0.27 + c * w, c * 0.54, 0.53, q * 0.54, c * 0.27 + q * w, 0.63, q * 0.27 - c * w); up.push(c * 0.2 - q * 0.25, 0.95, q * 0.2 + c * 0.25, c * 0.4, 0.9, q * 0.4, c * 0.2 + q * 0.25, 0.95, q * 0.2 - c * 0.25); ix.push(0, n, n + 1, 0, n + 1, n + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setIndex(ix); return g })()
  /** Poinsettias, the flower of this night: hundreds of them are planted in the square each December. */
  const noche = (x: number, z: number, y: number, s: number, c = k.pick(['#e02434', '#d11f33', '#ea3a3a', '#c81a30'])) => k.in({ x, y, z, s, ry: k.rnd(6.28), rx: k.rnd(-0.2, 0.3) }, () => {
    if (s > 0.09) k.foliage(1, () => [0, 0, 0, 0.9], { kinds: ['bush'], leaf: ['#24552f', '#2f6638'] }); else k.foliage(1, () => [0, 0, 0, 1.1], { kinds: ['tuft'], leaf: ['#24552f', '#2f6638'] })
    k.add(BRACTS, { color: c, grain: 0.1, vary: 0.12, anim: 'sway' })
    k.add(k.soup([[-0.06, 0.67, -0.035], [0, 0.67, 0.07], [0.06, 0.67, -0.035]]), { color: '#ffd24a', grain: 0, vary: 0 })
  })
  /** A walled garden bed round a tree. */
  const bed = (x: number, z: number, r: number, n = 11) => k.in({ x, z }, () => {
    k.ring(8, r * 0.924, () => k.add(shell(r * 0.79, 0.105, 0.06, 'f'), STONE), 0.3927, 0.3927 + 6.2832); k.ring(8, r * 0.924, () => k.add(shell(r * 0.82, 0.022, 0.085, 'ft'), PALE, { y: 0.1 }), 0.3927, 0.3927 + 6.2832)
    k.add(k.cyl(r * 0.92, r * 0.92, 0.075, 8), { color: '#3d3226', grain: 0.9, moss: 0.5 }, { ry: 0.3927 })
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k.rnd(0.3), q = r * k.rnd(0.6, 0.84); noche(Math.sin(a) * q, Math.cos(a) * q, 0.07, k.rnd(0.1, 0.145)) }
    k.foliage(9, () => { const a = k.rnd(6.283), q = r * k.rnd(0.3, 0.8); return [Math.sin(a) * q, Math.cos(a) * q, 0.07, k.rnd(0.1, 0.18)] }, { kinds: ['fern', 'tuft', 'bush', 'bush'] })
  })
  /** Five broad oval leaves lying loosely over one another, like shingles; n is the way they face. */
  const sprig = (n: THREE.Vector3, r: number): Geo => {
    const u = new THREE.Vector3(0, 1, 0).cross(n); if (u.lengthSq() < 0.01) u.set(1, 0, 0); u.normalize(); const w = n.clone().cross(u), v: number[] = [], N: number[] = [], ix: number[] = []
    for (let i = 0; i < 5; i++) {
      const a = -1.57 + k.rnd(-0.9, 0.9), L = r * k.rnd(0.62, 0.85), j = v.length / 3, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)), c = n.clone().cross(d), at = u.clone().multiplyScalar(r * k.rnd(-0.85, 0.85)).addScaledVector(w, r * (0.75 - i * 0.32)).addScaledVector(n, r * k.rnd(-0.05, 0.12))
      for (const [f, g, h] of [[0, 0, 0], [0.42, 0.27, 0.1], [1, 0, -0.06], [0.42, -0.27, 0.1]]) { v.push(...at.clone().addScaledVector(d, L * f).addScaledVector(c, L * g).addScaledVector(n, L * h).toArray()); N.push(...n.clone().addScaledVector(d, 0.6 * (f - 0.4)).addScaledVector(c, g * 1.6).normalize().toArray()) }
      ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g
  }
  /** An Indian laurel: several stems grown together, wrapped in lights, under a wide dense crown. lift raises the crown out of the way of the camera. */
  const laurel = (x: number, z: number, s: number, o: { crown?: number; lift?: number } = {}) => k.in({ x, z, y: 0.06, s, ry: k.rnd(6.28) }, () => {
    const bark: Mat = { color: '#75624d', grain: 0.8, vary: 0.05 }, L = o.lift ?? 0, top = 0.98 + L, W = o.crown ?? 1
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, c = Math.cos(a), q = Math.sin(a); k.add(k.tube([[c * 0.12, 0, q * 0.12], [c * 0.062, 0.12, q * 0.062], [c * 0.045, 0.5 + L * 0.5, q * 0.045], [c * 0.09, 0.8 + L, q * 0.09], [c * 0.32, top + 0.16, q * 0.32]], 0.05, 5, true, 7), bark) }
    const wrap = z < -2 ? 22 : 34; for (let i = 0; i < wrap; i++) { const t = i / wrap, a = t * 6.2832 * 5.4, r = 0.108 - 0.02 * Math.sin(t * 3) + 0.05 * smooth(0.75, 1, t); bulb([Math.cos(a) * r, 0.1 + t * (0.78 + L), Math.sin(a) * r], bulbs[i % 3], 0.0115) }
    for (const a of [0.4, 2.5, 4.6]) k.lamp(Math.cos(a) * 0.27, 0.45, Math.sin(a) * 0.27, { power: 0.75, reach: 0.5, color: '#ffc27a' })
    // a dark heart, then many small clumps of leaves over it
    for (let i = 0; i < 3; i++) { const a = i * 2.6, q = i ? 0.28 * W : 0; k.add(lump(i ? 0.3 : 0.36, 0.7), { color: '#1f4229', grain: 0.9, anim: 'sway', vary: 0.1 }, { x: Math.cos(a) * q, y: top + 0.26 + (i ? 0 : 0.1), z: Math.sin(a) * q }) }
    const shell = (e: number, a: number, q: number): [number, number, number] => [Math.cos(a) * Math.cos(e) * 0.62 * W * q, Math.sin(a) * Math.cos(e) * 0.62 * W * q, top + 0.24 + Math.sin(e) * (e > 0 ? 0.44 : 0.2) * q]
    k.foliage(26, i => { const [sx, sz, sy] = shell(-0.75 + 2.1 * ((i + 0.5) / 26), i * 2.4 + k.rnd(0.5), k.rnd(0.86, 1.04)); return [sx, sz, sy - 0.1, k.rnd(0.27, 0.4)] }, { kinds: ['bush'], leaf: LEAF })
    for (let i = 0, n = Math.abs(z) < 2 ? 34 : 14; i < n; i++) { const e = -0.75 + 1.9 * ((i + 0.5) / n), a = i * 2.4 + 0.9, [sx, sz, sy] = shell(e, a, k.rnd(1.1, 1.18)); k.add(sprig(new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.8 + 0.25, Math.sin(a) * Math.cos(e)).normalize(), k.rnd(0.14, 0.2)), { color: k.pick(['#3f7a43', '#4c8a4a', '#346b3c', '#5a9450']), grain: 0.3, vary: 0.16, anim: 'sway' }, { x: sx, y: sy, z: sz }) }
    for (let i = 0; i < (z < -2 ? 12 : 20); i++) { const [sx, sz, sy] = shell(k.rnd(-1, 0.5), i * 2.4, 1.18); bulb([sx, sy - 0.04, sz], bulbs[i % 3], 0.012) }
    k.lamp(0, top - 0.12, 0, { power: 1.3, reach: 0.65, color: '#ffc985' }); k.ring(3, 0.62 * W + 0.12, () => { k.lamp(0, top + 0.02, 0, { power: 0.45, reach: 0.5, color: '#ffc985' }) }, 0.5)
  })
  for (const [x, z, s, r] of [[-1.95, -0.75, 1, 0.42], [1.98, -0.85, 0.96, 0.42], [-1.42, -2.95, 0.92, 0.36], [1.46, -3.05, 0.94, 0.36]] as const) { bed(x, z, r); laurel(x, z, s) }
  // the big tree beside us: its branch carries the pinata
  bed(1.44, 1.0, 0.36, 13); laurel(1.44, 1.0, 1.1, { lift: 0.4 }); bed(-1.72, 1.35, 0.38, 11); laurel(-1.75, 1.35, 1.06, { lift: 0.42 })
  const [px, py, pz] = PINATA, bough: P3[] = [[1.4, 1.14, 1.0], [1.06, 1.33, 1.01], [0.66, 1.44, 1.0], [px, py + 0.03, pz], [px - 0.13, py + 0.03, pz + 0.02]]
  k.add(k.tube(bough, 0.034, 7, true, 18), { color: '#75624d', grain: 0.8 }); for (const q of [0, 1]) k.add(k.tube([[px + 0.24 - q * 0.3, py + 0.03, pz], [px + 0.2 - q * 0.33, py - 0.02, pz + 0.04], [px + 0.17 - q * 0.37, py - 0.1, pz + 0.06]], 0.012, 5), { color: '#75624d', grain: 0.8 })
  k.add(k.torus(0.036, 0.0085, 10), { color: '#c9a56a', grain: 0.6 }, { x: px, y: py + 0.03, z: pz, ry: Math.PI / 2 })
  k.foliage(40, () => { const t = k.rnd(), x = px - 0.2 + t * 0.9, near = Math.abs(x - px) < 0.07; return near ? null : [x, pz + k.rnd(-0.1, 0.1), py - 0.045 + k.rnd(-0.06, 0.045) - 0.05 * t, k.rnd(0.07, 0.135)] }, { kinds: ['bush'], leaf: LEAF })
  for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18, x = px - 0.2 + t * 0.85; if (Math.abs(x - px) < 0.06) continue; const a = i * 2.4; k.add(sprig(new THREE.Vector3(0.1 * Math.cos(a), 0.45 * Math.cos(a) - 0.1, 0.9).normalize(), k.rnd(0.06, 0.09)), { color: k.pick(['#3f7a43', '#4c8a4a', '#5a9450']), grain: 0.3, vary: 0.16, anim: 'sway' }, { x, y: py - 0.02 - 0.05 * t + 0.05 * Math.sin(a), z: pz + 0.13 }) }
  for (let i = 0; i < 26; i++) { const t = i / 26, a = t * 6.2832 * 5; const q = new THREE.CatmullRomCurve3(bough.map(p => new THREE.Vector3(...p))).getPoint(t); bulb([q.x, q.y + Math.cos(a) * 0.042, q.z + Math.sin(a) * 0.042], bulbs[i % 3], 0.0095) }
  k.lamp(px + 0.3, py - 0.1, pz + 0.12, { power: 0.6, reach: 0.45, color: '#ffc985' }); k.lamp(px - 0.12, py - 0.1, pz + 0.15, { power: 0.5, reach: 0.4, color: '#ffc985' })

  // ---------- the bandstand
  k.in({ x: 0, z: -3.35 }, () => {
    k.add(k.cyl(0.74, 0.76, 0.07, 8), PALE, { ry: 0.3927 }); k.add(k.cyl(0.68, 0.7, 0.26, 8), STONE, { ry: 0.3927, y: 0.06 }); k.add(k.cyl(0.73, 0.73, 0.035, 8), PALE, { ry: 0.3927, y: 0.32 })
    k.ring(8, 0.645, i => { k.add(k.box(0.36, 0.15, 0.02, 0), PALE, { y: 0.115 }); if (i !== 0) { k.add(k.bar([-0.26, 0.5, 0.02], [0.26, 0.5, 0.02], 0.0085, 5), IRON); for (let j = -4; j <= 4; j++) k.add(new THREE.PlaneGeometry(0.009, 0.15).translate(j * 0.058, 0.43, 0.02), IRON) } })
    for (let s = 0; s < 3; s++) k.add(k.box(0.36, 0.09, 0.09, 0.006), PALE, { y: s * 0.09, z: 0.9 - s * 0.085 })
    k.ring(8, 0.665, () => { k.add(k.lathe([[0.026, 0], [0.026, 0.05], [0.0145, 0.07], [0.0125, 0.56], [0.026, 0.62]], 6), IRON, { y: 0.35 }); for (const s of [-1, 1]) k.add(k.tube([[0, 0.8, 0], [s * 0.06, 0.88, 0], [s * 0.13, 0.955, -0.01]], 0.006, 4), { color: '#d9a441', metal: 0.8, grain: 0.1 }) }, 0.3927, 0.3927 + 6.2832)
    // roof: a wide skirt, a waist, a round dome, a finial
    const roof: Mat = { color: '#2c6a5a', metal: 0.35, grain: 0.35, vary: 0.03 }, gold: Mat = { color: '#dca544', metal: 0.85, grain: 0.1 }
    k.add(k.lathe([[0.83, 0.955], [0.83, 0.985], [0.62, 1.055], [0.44, 1.15], [0.36, 1.24], [0.37, 1.3], [0.35, 1.4], [0.24, 1.5], [0.09, 1.565], [0.03, 1.59]], 16), roof, { ry: 0.19635 }); k.add(k.cyl(0.82, 0.82, 0.01, 16), { color: '#e6d7ae', grain: 0.3 }, { y: 0.95 })
    k.ring(16, 0, (_, a) => { void a; k.add(k.tube([[0, 0.99, 0.832], [0, 1.062, 0.622], [0, 1.156, 0.442], [0, 1.246, 0.363], [0, 1.31, 0.374], [0, 1.405, 0.354], [0, 1.506, 0.243], [0, 1.575, 0.08]], 0.0065, 3, true, 9), gold) })
    k.ring(16, 0.825, () => { k.add(k.soup([[-0.155, 0.956, 0], [0, 0.885, 0], [0.155, 0.956, 0]]), { color: '#d9a441', metal: 0.7, grain: 0.1 }) }, 0.19635, 0.19635 + 6.2832); k.ring(32, 0.842, () => { bulb([0, 0.955, 0], '#FFD694', 0.0145) }); k.ring(14, 0.37, () => { bulb([0, 1.262, 0], '#FFC670', 0.012) })
    k.add(k.lathe([[0.03, 0], [0.045, 0.03], [0.02, 0.06], [0.03, 0.085], [0.006, 0.12], [0, 0.18]], 10), gold, { y: 1.58 })
    k.lamp(0, 0.86, 0, { power: 2.3, reach: 0.75, color: '#ffc27a', bulb: 0.045 }); k.ring(4, 1.05, () => { k.lamp(0, 0.92, 0, { power: 0.75, reach: 0.55, color: '#ffc98a' }) }, 0.4); k.lamp(0, 1.32, 0.75, { power: 0.9, reach: 0.5, color: '#ffd29a' }); k.lamp(-0.6, 1.3, 0.55, { power: 0.6, reach: 0.45 })
    k.ring(10, 0.64, i => { if (i !== 0) for (let j = -1; j <= 1; j++) noche(j * 0.1, 0.05, 0.345, 0.11) }, 0.3)
  })
  k.in({ z: -3.35 }, () => k.ring(20, 0.93, i => { if (Math.abs(((i + 10) % 20) - 10) > 2) { noche(k.rnd(-0.03, 0.03), k.rnd(-0.05, 0.08), 0.0, k.rnd(0.13, 0.17)) } }))

  // ---------- arcades of green stone, painted upper floors, cafe tables
  const portal = (bays: number, w: number, first: number, lively: number, low = 0, plain: (i: number) => boolean = () => false) => {
    let c = WALLS[first % WALLS.length], hh = 0.6
    for (let i = 0; i < bays; i++) k.in({ x: (i - (bays - 1) / 2) * w }, () => {
      if (i % 3 === 0) { c = WALLS[(first + i / 3) % WALLS.length]; hh = k.rnd(0.54, 0.68) - low }
      const wall: Mat = { color: c, grain: 0.45, vary: 0.02 }, bare = plain(i)
      k.add(k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, 0.93], [-w / 2, 0.93]], 0.13, [k.archPoints(0, 0.0001, w * 0.7, 0.8, 9)]), STONE)
      k.add(shell(w * 0.31, 0.09, 0.17, 'ftlr'), PALE, { x: -w / 2 }); k.add(shell(w * 0.32, 0.035, 0.165, 'fblr'), PALE, { x: -w / 2, y: 0.5 }); k.add(shell(0.07, 0.1, 0.15, 'fblr'), PALE, { y: 0.775 }); k.add(shell(w + 0.01, 0.045, 0.2, 'fb'), PALE, { y: 0.92 })
      // under the arch
      k.add(shell(w, 0.93, 0.04, 'f'), { color: mix(c, '#e8cf9c', 0.45), grain: 0.4 }, { z: -0.66 }); k.add(shell(w, 0.03, 0.62, 'b'), { color: '#6b4a32', grain: 0.6 }, { y: 0.905, z: -0.36 })
      if (i % 2 === 0) { k.add(shell(0.27, 0.56, 0.03, 'f'), '#5a3a26', { z: -0.63 }); k.window(0, 0.03, -0.615, 0.2, 0.48, { emit: 0.55, color: '#ffbf6e' }) } else for (const s of [-1, 1]) k.window(s * 0.14, 0.24, -0.638, 0.14, 0.26, { emit: 0.45, frame: '#5a3a26' })
      k.add(k.sphere(0.034, 5, 4), { color: k.pick(['#ffcf85', '#ffb65c', '#ffd9a0']), emit: 0.8, anim: 'flicker' }, { y: 0.67, z: -0.28 }); k.lamp(0, 0.6, -0.26, { power: 1.35, reach: 0.62, color: '#ffbf72' })
      // upper floor
      k.add(shell(w, hh, 0.16, i === 0 || i === bays - 1 ? 'flr' : 'f'), wall, { y: 0.96, z: -0.03 }); const on = k.rnd() < 0.62
      k.add(shell(0.24, 0.4, 0.02, 'f'), PALE, { y: 0.985, z: 0.055 }); k.window(0, 0.99, 0.056, 0.17, 0.345, { emit: on ? k.rnd(0.5, 0.8) : 0.06, color: on ? k.pick(['#FFB95A', '#FFCB7A', '#ff9f4d']) : '#20344e', lamp: on ? 0.4 : 0 }); k.add(shell(0.012, 0.345, 0.012, 'f'), '#4a3022', { y: 0.99, z: 0.07 })
      k.add(shell(0.4, 0.022, 0.12, 'ftb'), PALE, { y: 0.965, z: 0.12 }); k.add(shell(0.39, 0.01, 0.01, 'ft'), IRON, { y: 1.11, z: 0.17 }); for (let j = -3; j <= 3; j++) k.add(new THREE.PlaneGeometry(0.008, 0.125).translate(0, 1.05, 0.17), IRON, { x: j * 0.06 }); for (const s of [-1, 1]) k.add(new THREE.PlaneGeometry(0.12, 0.012).rotateY(Math.PI / 2).translate(s * 0.19, 1.113, 0.11), IRON)
      if (!bare && k.rnd() < 0.6) for (let j = 0; j < 3; j++) noche(-0.13 + j * 0.13, 0.135, 0.985, 0.075, j % 2 ? '#e02434' : k.pick(['#ff4fa3', '#e02434', '#ffb627']))
      if (!bare && k.rnd() < 0.34) folk(k.rnd(-0.08, 0.08), 0.115, { y: 0.985, ry: k.rnd(-0.4, 0.4), s: 1.35, arms: k.pick(['one-up', 'forward', 'up']) })
      k.add(shell(w + 0.01, 0.05, 0.23, 'ftb'), PALE, { y: 0.96 + hh, z: -0.02 }); if (i % 3 === 1) k.add(k.extrude([[-0.3, 0], [0.3, 0], [0.26, 0.06], [0.12, 0.08], [0.07, 0.15], [-0.07, 0.15], [-0.12, 0.08], [-0.26, 0.06]], 0.07), wall, { y: 1.0 + hh, z: -0.01 })
      if (!bare && k.rnd() < 0.5) { k.foliage(3, () => [k.rnd(-0.3, 0.3), 0, 1.0 + hh, k.rnd(0.11, 0.18)], { kinds: ['bush'], leaf: LEAF }); for (let j = 0; j < 4; j++) k.add(OCT, { color: k.pick(['#e85aa0', '#d23a86', '#ff6fb0']), grain: 0.1, vary: 0.1 }, { x: k.rnd(-0.32, 0.32), y: 1.05 + hh + k.rnd(0, 0.05), z: 0.07, s: 0.02 }) }
      // table in front
      if (!bare && k.rnd() < lively) k.in({ x: k.rnd(-0.06, 0.06), z: 0.4 }, () => {
        k.add(k.cyl(0.105, 0.105, 0.006, 9), { color: k.pick(PAPER), grain: 0.1 }, { y: 0.142 }); k.add(k.lathe([[0.122, 0.085], [0.106, 0.146]], 9), { color: '#f0e6d2', grain: 0.1 }); k.add(new THREE.CylinderGeometry(0.012, 0.05, 0.13, 5, 1, true).translate(0, 0.065, 0), '#3b2f2a')
        k.add(new THREE.CylinderGeometry(0.009, 0.011, 0.03, 5).translate(0, 0.015, 0), { color: '#ffd08a', emit: 0.9, anim: 'flicker' }, { y: 0.148 }); k.lamp(0, 0.24, 0, { power: 0.6, reach: 0.36, color: '#ffb35c' })
        for (let j = 0; j < 2; j++) k.add(new THREE.CylinderGeometry(0.013, 0.01, 0.018, 5).translate(0, 0.009, 0), { color: k.pick(['#f0e6d2', '#b4623c', '#e0b050']), grain: 0.1 }, { x: Math.cos(j * 2.1) * 0.06, y: 0.148, z: Math.sin(j * 2.1) * 0.06 })
        for (let j = 0; j < 2; j++) { const a = j * 2.6 + k.rnd(1.6) - 0.4; k.in({ x: Math.sin(a) * 0.19, z: Math.cos(a) * 0.19, ry: a + Math.PI }, () => { k.add(shell(0.08, 0.075, 0.075, 'flr'), '#7a4c2c', { z: -0.012 }); k.add(shell(0.08, 0.17, 0.012, 'f'), '#7a4c2c', { z: -0.052 }); k.add(shell(0.08, 0.17, 0.012, 'f'), '#7a4c2c', { z: -0.056, ry: Math.PI }); folk(0, 0, { y: -0.018, ry: 0, s: 1.45, arms: k.pick(['forward', 'forward', 'one-up']), sit: true }) }) }
      })
    })
  }
  k.in({ z: -4.75 }, () => portal(9, 0.78, 0, 0.4, 0.13)); k.in({ x: -3.0, z: -0.95, ry: Math.PI / 2 - 0.09 }, () => portal(8, 0.86, 1, 0.62, 0, i => i < 3)); k.in({ x: 3.0, z: -0.95, ry: -Math.PI / 2 + 0.09 }, () => portal(8, 0.86, 3, 0.62, 0, i => i > 4))
  // the town behind, going up the hill
  for (let i = 0; i < 28; i++) { const x = k.rnd(-5, 5), z = k.rnd(-6.5, -5.75), h = k.rnd(0.8, 1.15); if (Math.hypot(x, z) > 7.2) continue; k.in({ x, z, y: 0.25, ry: k.rnd(-0.15, 0.15) }, () => { k.add(shell(k.rnd(0.5, 0.8), h, 0.5, 'ftlr'), { color: k.pick(WALLS), grain: 0.35 }); k.window(k.rnd(-0.15, -0.05), h - 0.32, 0.251, 0.09, 0.14, { emit: 0.6 }); k.window(0.14, h - 0.32, 0.251, 0.09, 0.14, { emit: k.rnd(0.08, 0.6) }) }) }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const x = s * k.rnd(4.0, 5.4), z = k.rnd(-4.4, 3.4), h = k.rnd(1.2, 1.9); k.in({ x, z, ry: s * -1.57 + k.rnd(-0.1, 0.1) }, () => { k.add(shell(k.rnd(0.5, 0.9), h, 0.6, 'ftlr'), { color: k.pick(WALLS), grain: 0.35 }); k.window(0, h - 0.4, 0.301, 0.1, 0.16, { emit: k.rnd(0.1, 0.6) }) }) }
  k.foliage(26, i => { const s = i % 2 ? 1 : -1, x = s * k.rnd(0.4, 5.4), z = k.rnd(-6.3, -5.5); return [x, z, 0.3 + k.rnd(0.5, 0.85), k.rnd(0.3, 0.5)] }, { kinds: ['tree', 'bush'], leaf: LEAF })

  // ---------- strings of cut paper and lights
  const sagged = (a: P3, b: P3, sag: number) => (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  let hue = 0
  const papers = (a: P3, b: P3, n: number, sag: number, s = 1, far = false) => {
    const f = sagged(a, b, sag), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); k.add(k.tube([f(0), f(0.25), f(0.5), f(0.75), f(1)], 0.0035, 3, true, 14), { color: '#d9cdb4', grain: 0.2 })
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = f(t), q = f(t + 0.01), sl = Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])); k.add(far ? FARS[i % 2] : FLAGS[(i + hue) % 4], { color: PAPER[(i * 2 + hue) % 7], emit: 0.11, anim: 'cloth', vary: 0.05 }, { x: p[0], y: p[1], z: p[2], ry, rz: sl, s }) } hue += 3
  }
  papers([-1.8, 1.58, -0.4], [1.8, 1.6, -0.55], 19, 0.33, 1.02); for (const s of [-1, 1]) papers([s * 0.66, 1.08, -3.2], [s * 1.9, 1.82, -0.75], 11, 0.1, 1, true)
  for (const s of [-1, 1]) { papers([s * 1.72, 1.5, 1.05], [s * 2.8, 1.42, 0.5], 5, 0.08, 1, true); }
  const lights = (a: P3, b: P3, n: number, sag: number, power: number) => { const f = sagged(a, b, sag); k.add(k.tube([f(0), f(0.33), f(0.67), f(1)], 0.004, 3, true, 8), '#1a1a1f'); for (let i = 0; i < n; i++) { const q = f((i + 0.5) / n), c = cols[i % 5]; bulb([q[0], q[1] - 0.012, q[2]], c, 0.0145); if (i % 4 === 1) k.lamp(q[0], q[1] - 0.06, q[2], { color: c, power, reach: 0.7 }) } }
  const cols = ['#FFB24A', '#ff6fae', '#4fd0c0', '#FFE0A0', '#ff8a4a']
  for (const s of [-1, 1]) { lights([s * 0.33, 1.36, -3.05], [s * 1.85, 1.2, -0.75], 16, 0.13, 0.4); lights([s * 0.55, 1.12, -3.35], [s * 2.7, 1.25, -3.0], 13, 0.12, 0.35); lights([s * 1.65, 1.25, 1.3], [s * 2.75, 1.3, -0.4], 11, 0.1, 0.35) }

  // ---------- lamp posts with five globes
  const farol = (x: number, z: number) => k.in({ x, z, ry: k.rnd(1) }, () => {
    k.add(k.lathe([[0.05, 0], [0.05, 0.03], [0.026, 0.06], [0.016, 0.16], [0.011, 0.66], [0.022, 0.7]], 6), IRON); k.ring(4, 0, () => k.add(k.tube([[0, 0.64, 0], [0, 0.6, 0.06], [0, 0.66, 0.1]], 0.006, 3, true, 4), IRON))
    const g = (gx: number, gy: number, gz: number) => k.add(k.sphere(0.031, 7, 5), { color: '#ffdfa8', emit: 0.8, anim: 'flicker', vary: 0.03 }, { x: gx, y: gy, z: gz }); g(0, 0.72, 0); k.ring(4, 0.1, () => g(0, 0.655, 0)); k.lamp(0, 0.6, 0, { power: 1.5, reach: 0.72, color: '#ffc27a' })
  })
  for (const [x, z] of [[-1.18, -1.0], [1.42, -0.2], [-0.98, -2.72], [1.0, -2.78], [2.35, -1.8]] as const) farol(x, z)

  // ---------- people of the calenda
  const FOLK = 'people' as const
  const person = (x: number, z: number, o: Parameters<Kit['figure']>[2] = {}) => k.figure(x, z, { y: 0.021, s: k.rnd(1.4, 1.65), skin: k.pick(SKIN), coat: k.pick(CLOTHES), ...o })
  /** Women in wide ribboned skirts, dancing with baskets of flowers on their heads. */
  const dancer = (x: number, z: number, ry: number, c: string) => k.in({ x, y: 0.015, z, ry, s: 1.6 }, () => {
    const skin = { color: k.pick(SKIN), grain: 0, anim: FOLK, vary: 0 }, m = (color: string): Mat => ({ color, grain: 0.1, anim: FOLK, vary: 0 })
    k.add(k.lathe([[0.066, 0.006], [0.062, 0.016]], 12), m('#f0e6d2')); k.add(k.lathe([[0.062, 0.016], [0.046, 0.046], [0.022, 0.076]], 12), m(c)); k.add(k.lathe([[0.0555, 0.0305], [0.0505, 0.0405]], 12), m('#ffc524')); k.add(k.lathe([[0.022, 0.074], [0.03, 0.094], [0.029, 0.116], [0.012, 0.128]], 9), m('#f3e9da')); k.add(k.lathe([[0.0305, 0.1], [0.0305, 0.109]], 9), m(c))
    k.add(k.sphere(0.021, 10, 7), skin, { y: 0.126 }); k.add(k.dome(0.0225, 0.95, 9), m('#1d1613'), { y: 0.1485, z: -0.002 }); for (const s of [-1, 1]) k.add(k.bar([s * 0.02, 0.146, -0.006], [s * 0.026, 0.1, 0.008], 0.0052, 5), m('#1d1613'))
    k.add(k.tube([[-0.028, 0.114, 0], [-0.052, 0.128, 0.004], [-0.034, 0.172, 0]], 0.0078, 5, true, 6), m('#f3e9da')); k.add(k.tube([[0.028, 0.114, 0], [0.055, 0.095, 0.01], [0.066, 0.062, 0.018]], 0.0078, 5, true, 6), m('#f3e9da'))
    k.add(k.lathe([[0.02, 0], [0.034, 0.022]], 10), { color: '#b98a4a', grain: 0.7, anim: FOLK, vary: 0 }, { y: 0.169 }); for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i === 8 ? 0 : 0.0235; k.add(OCT, { color: k.pick(['#ff4fa3', '#ffb627', '#e8303f', '#f3e9da', '#ff8a1e']), grain: 0.1, anim: FOLK, vary: 0.05 }, { x: Math.cos(a) * q, y: 0.196 + (i === 8 ? 0.012 : 0), z: Math.sin(a) * q, s: 0.0135 }) }
  })
  dancer(-0.95, 0.42, 0.5, '#d8327e'); dancer(-0.36, 0.08, 0.2, '#20a096'); dancer(-0.78, -0.02, 0.5, '#8a4fb0'); dancer(-1.02, -0.3, 0.3, '#e8622c'); dancer(-1.25, 0.1, 0.7, '#2f7fb8')
  /** Neighbours with paper lanterns on sticks, a different colour for each neighbourhood. */
  const lantern = (x: number, z: number, ry: number, c: string) => k.in({ x, z, ry, y: 0.021 }, () => {
    folk(0, 0, { y: 0, ry: 0, s: 1.5, arms: 'forward', skirt: k.rnd() < 0.5 }); k.add(k.bar([0.02, 0.11, 0.075], [0.02, 0.43, 0.1], 0.0046, 4), '#8a6236')
    k.in({ x: 0.02, y: 0.335, z: 0.115, ry: 0.5 }, () => { k.add(k.frustum(0.044, 0.044, 0.068, 0.068, 0.082), { color: c, emit: 0.34, anim: 'flicker', vary: 0.03 }); k.add(k.box(0.05, 0.007, 0.05, 0), '#5a3a26', { y: -0.006 }); k.add(k.box(0.078, 0.007, 0.078, 0), '#5a3a26', { y: 0.081 }); k.add(k.frustum(0.074, 0.074, 0.018, 0.018, 0.028), { color: mix(c, '#3a1a20', 0.35), grain: 0.2 }, { y: 0.088 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(k.bar([a * 0.022, 0, b * 0.022], [a * 0.0345, 0.082, b * 0.0345], 0.003, 3), '#5a3a26') })
    k.lamp(0.02, 0.34, 0.2, { color: mix(c, '#ffc27a', 0.5), power: 0.7, reach: 0.42 })
  })
  lantern(-0.88, 0.2, 0.5, '#ff5fa0'); lantern(-1.35, 0.5, 0.8, '#ffb03a'); lantern(-1.38, -0.85, 0.6, '#35d0c0'); lantern(1.12, -0.5, -0.5, '#ff5fa0'); lantern(1.28, 0.2, -0.7, '#35d0c0'); lantern(-1.5, -0.3, 0.7, '#ff8a3a'); lantern(-0.98, 0.72, 0.6, '#ffb03a')

  // two big clay pots of poinsettias at the front of the picture
  for (const [x, z, q] of [[-0.62, 1.86, 1], [0.56, 2.02, 0.9], [-1.2, 1.95, 1.1], [1.12, 2.1, 1]] as const) k.in({ x, z, s: q }, () => { k.add(k.lathe([[0.05, 0], [0.085, 0.05], [0.08, 0.1], [0.092, 0.115], [0.08, 0.116]], 12), { color: '#b4623c', grain: 0.6 }); for (let j = 0; j < 8; j++) { const u = j < 6 ? 0.068 : 0.022, v = j * 1.0472; noche(Math.cos(v) * u, Math.sin(v) * u, j < 6 ? 0.075 : 0.112, j < 6 ? 0.115 : 0.135) } })

  // ---------- the band: straw hats, white shirts, shining brass
  const player = (x: number, z: number, ry: number, play: 'tuba' | 'trumpet' | 'trombone' | 'clarinet' | 'drum' | 'snare') => k.in({ x, y: 0.015, z, ry, s: 1.62 }, () => {
    const m = (color: string, grain = 0.12): Mat => ({ color, grain, anim: FOLK, vary: 0 }), skin = m(k.pick(SKIN), 0), shirt = m('#efe6d3'), dark = m('#27303f'), brass: Mat = { color: '#eab048', metal: 0.85, grain: 0.05, anim: FOLK, vary: 0 }, straw = m('#e3bd6e', 0.35), red = m('#e0303c')
    for (const s of [-1, 1]) { k.add(k.cyl(0.0138, 0.012, 0.072, 6), dark, { x: s * 0.017 }); k.add(k.box(0.021, 0.011, 0.034, 0), m('#33221a'), { x: s * 0.017, z: 0.005 }) }
    k.add(k.lathe([[0.028, 0.064], [0.034, 0.085], [0.031, 0.117], [0.013, 0.13]], 7), shirt); k.add(k.at(k.torus(0.0165, 0.0055, 9), { rx: Math.PI / 2 }), red, { y: 0.128 }); k.add(k.sphere(0.0215, 8, 6), skin, { y: 0.129 }); k.add(k.lathe([[0.02, 0], [0.039, -0.002], [0.042, 0.003], [0.022, 0.006], [0.02, 0.022], [0, 0.025]], 9), straw, { y: 0.158 }); k.add(k.lathe([[0.0225, 0.005], [0.0215, 0.012]], 10), red, { y: 0.158 })
    const arm = (s: number, e: P3, h: P3) => { k.add(k.tube([[s * 0.029, 0.117, 0], e, h], 0.0086, 5, true, 6), shirt); k.add(k.sphere(0.009, 6, 4), skin, { x: h[0], y: h[1] - 0.009, z: h[2] }) }, bell = (r: number, h: number) => k.lathe([[r * 0.18, 0], [r * 0.3, h * 0.55], [r * 0.62, h * 0.86], [r, h], [r * 0.9, h * 0.985], [r * 0.2, h * 0.55]], 14)
    if (play === 'tuba') { arm(1, [0.056, 0.095, 0.02], [0.03, 0.09, 0.05]); arm(-1, [-0.055, 0.09, 0.02], [-0.02, 0.078, 0.055]); k.add(k.at(k.torus(0.03, 0.0095, 16), { sy: 1.45 }), brass, { x: 0.008, y: 0.088, z: 0.052 }); k.add(k.torus(0.016, 0.006, 12), brass, { x: 0.008, y: 0.086, z: 0.058 }); k.add(k.tube([[0.038, 0.085, 0.052], [0.046, 0.13, 0.046], [0.046, 0.165, 0.038]], 0.0115, 7), brass); k.add(k.at(bell(0.054, 0.062), { rx: 0.28, rz: -0.1 }), brass, { x: 0.046, y: 0.16, z: 0.036 }); k.add(k.bar([0, 0.141, 0.025], [0.02, 0.128, 0.05], 0.004, 5), brass) }
    if (play === 'trumpet') { arm(1, [0.05, 0.12, 0.03], [0.012, 0.142, 0.055]); arm(-1, [-0.05, 0.12, 0.03], [-0.01, 0.14, 0.064]); k.add(k.bar([0, 0.146, 0.026], [0, 0.158, 0.1], 0.0044, 6), brass); k.add(k.at(bell(0.021, 0.034), { rx: Math.PI / 2 - 0.16 }), brass, { y: 0.157, z: 0.096 }); k.add(k.at(k.torus(0.0125, 0.0034, 10), { ry: Math.PI / 2, sx: 1.8 }), brass, { y: 0.142, z: 0.066 }) }
    if (play === 'trombone') { arm(1, [0.05, 0.11, 0.05], [0.012, 0.128, 0.115]); arm(-1, [-0.05, 0.12, 0.02], [-0.008, 0.138, 0.045]); for (const q of [0, 0.017]) k.add(k.bar([0.006, 0.144 - q, 0.026], [0.006, 0.136 - q, 0.18], 0.0038, 5), brass); k.add(k.bar([0.006, 0.137, 0.18], [0.006, 0.118, 0.18], 0.0038, 5), brass); k.add(k.bar([-0.014, 0.16, -0.05], [-0.014, 0.16, 0.05], 0.0042, 5), brass); k.add(k.at(bell(0.029, 0.045), { rx: Math.PI / 2 - 0.05 }), brass, { x: -0.014, y: 0.16, z: 0.048 }) }
    if (play === 'clarinet') { arm(1, [0.05, 0.095, 0.03], [0.008, 0.104, 0.062]); arm(-1, [-0.05, 0.1, 0.03], [-0.006, 0.12, 0.05]); k.add(k.bar([0, 0.143, 0.024], [0, 0.07, 0.088], 0.0052, 7), m('#22262f')); k.add(k.at(k.cone(0.0135, 0.022, 9), { rx: -0.72 }), m('#22262f'), { y: 0.058, z: 0.098 }); for (let i = 0; i < 3; i++) k.add(k.sphere(0.0036, 5, 4), brass, { y: 0.12 - i * 0.014, z: 0.049 + i * 0.012 }) }
    if (play === 'drum') { arm(1, [0.06, 0.1, 0.03], [0.06, 0.1, 0.075]); arm(-1, [-0.06, 0.1, 0.03], [-0.06, 0.12, 0.07]); k.in({ y: 0.078, z: 0.066, rz: Math.PI / 2 }, () => { k.add(k.cyl(0.048, 0.048, 0.046, 18), m('#d8327e'), { y: -0.023 }); for (const q of [-0.025, 0.021]) { k.add(k.cyl(0.0505, 0.0505, 0.006, 18), m('#ffc524'), { y: q }); } for (const q of [-0.0262, 0.0265]) k.add(k.cyl(0.046, 0.046, 0.0012, 18), shirt, { y: q }) }); k.add(k.bar([0.06, 0.1, 0.075], [0.034, 0.085, 0.07], 0.003, 4), m('#8a6236')); k.add(k.sphere(0.009, 6, 5), m('#f3e9da'), { x: 0.036, y: 0.077, z: 0.07 }) }
    if (play === 'snare') { arm(1, [0.055, 0.09, 0.02], [0.035, 0.098, 0.055]); arm(-1, [-0.055, 0.09, 0.02], [-0.03, 0.108, 0.055]); k.add(k.cyl(0.034, 0.034, 0.03, 14), m('#20a096'), { y: 0.054, z: 0.062 }); for (const y of [0.053, 0.083]) k.add(k.at(k.torus(0.034, 0.003, 14), { rx: Math.PI / 2 }), brass, { y, z: 0.062 }); k.add(k.cyl(0.032, 0.032, 0.002, 14), shirt, { y: 0.084, z: 0.062 }); for (const s of [-1, 1]) k.add(k.bar([s * 0.032, 0.103, 0.055], [s * 0.008, 0.089, 0.07], 0.002, 4), m('#8a6236')) }
  })
  player(0.03, -0.03, 0, 'tuba'); player(0.29, 0.06, -0.15, 'trumpet'); player(0.56, 0.0, -0.25, 'trombone'); player(0.16, -0.3, -0.05, 'clarinet'); player(0.42, -0.3, -0.15, 'drum'); player(0.72, -0.24, -0.3, 'snare')

  // ---------- children round the pinata, and the man who holds the rope
  for (const [x, z, a, s, arms, c, sk] of [[0.1, 0.62, 0.35, 1.05, 'up', '#ffc524', 0], [0.33, 0.5, 0, 0.98, 'up', '#e8303f', 1], [0.58, 0.52, -0.2, 1.1, 'up', '#20a096', 0], [0.8, 0.66, -0.8, 1.0, 'one-up', '#d8327e', 1], [0.92, 1.12, -1.7, 0.95, 'up', '#ff8a1e', 0], [0.72, 1.52, 3.7, 0.92, 'up', '#9a4fd6', 1]] as const) person(x, z, { ry: a, s, arms, coat: c, skirt: !!sk })
  k.in({ x: 1.06, z: 1.42, ry: -2.0, y: 0.021 }, () => { k.figure(0, 0, { ry: 0, s: 1.6, skin: SKIN[1], coat: '#efe6d3', hat: '#e3bd6e', arms: 'forward' }); k.add(k.lathe([[0.036, 0], [0.066, -0.002], [0.068, 0.004], [0.036, 0.006]], 12), { color: '#e3bd6e', grain: 0.4, anim: 'people' }, { y: 0.246 }) }); k.add(k.tube([[px, py + 0.066, pz], [px + 0.3, py + 0.075, pz + 0.02], [px + 0.62, py - 0.01, pz + 0.05]], 0.0052, 4, true, 8), { color: '#c9a56a', grain: 0.6 }); k.add(k.bar([px + 0.62, py - 0.01, pz + 0.05], [0.985, 0.18, 1.38], 0.0052, 4), { color: '#c9a56a', grain: 0.6 })

  // ---------- sellers
  // balloons
  k.in({ x: 0.92, z: -1.0 }, () => {
    person(0, 0, { ry: -0.3, s: 1.6, arms: 'one-up', coat: '#2f7fb8', hat: '#e3bd6e' })
    for (let i = 0; i < 21; i++) { const a = i * 2.4, q = 0.05 + 0.052 * Math.sqrt(i) * 1.02, y = 1.02 + 0.25 * Math.cos(q * 6) + k.rnd(-0.05, 0.05), x = Math.cos(a) * q + 0.05, z = Math.sin(a) * q, c = PAPER[i % 7]; k.add(k.sphere(k.rnd(0.052, 0.064), 7, 6), { color: c, emit: 0.075, metal: 0.25, grain: 0, vary: 0.05 }, { x, y: y - 0.06, z, sy: 1.12 }); if (i % 2) k.add(k.bar([x, y - 0.06, z], [0.075, 0.3, 0.01], 0.0014, 3), '#cfc4ad') }
    k.lamp(-0.32, 0.92, 0.4, { power: 1.1, reach: 0.5, color: '#ffcf8a' }); k.lamp(0.3, 0.7, 0.3, { power: 0.7, reach: 0.4, color: '#ffc27a' })
  })
  // the stall with bunuelos, thin golden fritters eaten from clay plates on this night
  const stall = (x: number, z: number, ry: number, c: string, food: 'bunuelos' | 'corn') => k.in({ x, z, ry }, () => {
    k.add(k.box(0.56, 0.15, 0.24, 0.006), { color: c, grain: 0.15 }); k.add(k.box(0.6, 0.016, 0.28, 0), { color: '#f0e6d2', grain: 0.1 }, { y: 0.15 }); for (let i = 0; i < 7; i++) k.add(k.soup([[-0.28 + i * 0.08, 0.15, 0.1405], [-0.24 + i * 0.08, 0.095, 0.1405], [-0.2 + i * 0.08, 0.15, 0.1405]]), { color: PAPER[i % 7], grain: 0.05 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(k.bar([sx * 0.29, 0, sz * 0.14], [sx * 0.29, sz > 0 ? 0.5 : 0.57, sz * 0.14], 0.0068, 4), '#6b4a32')
    for (let i = 0; i < 8; i++) { const a = -0.33 + i * 0.0825, b = a + 0.0825, m = { color: i % 2 ? '#f0e6d2' : c, grain: 0.12, vary: 0.02 }; k.add(k.soup([[a, 0.59, -0.18], [a, 0.5, 0.2], [b, 0.5, 0.2], [a, 0.59, -0.18], [b, 0.5, 0.2], [b, 0.59, -0.18]]), m); k.add(k.soup([[a, 0.5, 0.2], [a + 0.012, 0.465, 0.202], [b - 0.012, 0.465, 0.202], [a, 0.5, 0.2], [b - 0.012, 0.465, 0.202], [b, 0.5, 0.2]]), m) }
    if (food === 'bunuelos') { for (const [bx, n] of [[-0.19, 9], [-0.05, 6]] as const) for (let i = 0; i < n; i++) k.add(k.cyl(0.056, 0.052, 0.0075, 11), { color: k.pick(['#e8a63c', '#dc9430', '#f0b850']), grain: 0.7 }, { x: bx + k.rnd(-0.005, 0.005), y: 0.166 + i * 0.0095, z: 0.03, rx: k.rnd(-0.06, 0.06) }); k.add(k.lathe([[0.03, 0], [0.056, 0.03], [0.058, 0.036]], 11), { color: '#b4623c', grain: 0.5 }, { x: 0.12, y: 0.166, z: 0.03 }); k.add(k.cyl(0.05, 0.05, 0.004, 11), { color: '#8a3f18', metal: 0.5, grain: 0 }, { x: 0.12, y: 0.192, z: 0.03 }) }
    else { k.add(k.lathe([[0.07, 0], [0.082, 0.07], [0.086, 0.075]], 12), { color: '#8f979c', metal: 0.7, grain: 0.2 }, { x: -0.12, y: 0.166 }); for (let i = 0; i < 7; i++) k.add(k.cyl(0.009, 0.014, 0.08, 6), { color: '#ffd04a', grain: 0.5 }, { x: -0.12 + Math.cos(i * 0.9) * 0.045, y: 0.2, z: Math.sin(i * 0.9) * 0.045, rz: k.rnd(-0.3, 0.3) }); for (let i = 0; i < 4; i++) k.add(k.cyl(0.02, 0.016, 0.034, 8), { color: k.pick(PAPER), grain: 0.05 }, { x: 0.06 + i * 0.055, y: 0.166, z: 0.05 }) }
    k.lamp(0, 0.4, 0.06, { power: 1.05, reach: 0.45, color: '#ffc27a', bulb: 0.024 }); k.mist(0.1, 0.34, 0.02, 0.17, 0.12, '#ffe0b8'); k.mist(0.08, 0.5, 0.1, 0.22, 0.08, '#ffe0b8')
    folk(0.02, -0.2, { ry: 0, s: 1.6, arms: 'forward', coat: '#f0e6d2', skirt: true }); folk(-0.16, 0.36, { ry: 3.0, s: 1.5, arms: 'forward' }); folk(0.12, 0.38, { ry: 3.4, s: 1.1, arms: 'up' })
  })
  stall(-1.62, 0.32, 0.75, '#d8327e', 'bunuelos'); stall(1.75, 0.28, -0.7, '#20a096', 'corn')

  // ---------- everyone else: strolling, filming, sitting on the walls
  const phone = (x: number, z: number, ry: number) => k.in({ x, z, ry, y: 0.021 }, () => { folk(0, 0, { y: 0, ry: 0, s: 1.55, arms: 'up' }); k.add(k.box(0.052, 0.032, 0.005, 0), '#1b1d26', { y: 0.262, z: 0.02 }); k.add(new THREE.PlaneGeometry(0.045, 0.026).rotateY(Math.PI), { color: '#bfe4ff', emit: 0.5, vary: 0 }, { y: 0.278, z: 0.0165 }) })
  phone(-1.18, 1.05, 1.2); phone(1.28, -0.35, -1.0); phone(-0.72, 2.12, 2.6)
  const clear = (x: number, z: number) => !(z < -1.15 && z > -3.1 && Math.abs(x) < 1.3) && !(Math.abs(x) < 1.35 && z > -0.8) && Math.hypot(x, z + 3.35) > 1.12 && ![[-1.95, -0.75], [1.98, -0.85], [-1.42, -2.95], [1.46, -3.05], [1.44, 1.0], [-1.72, 1.35], [-1.62, 0.32], [1.75, 0.28]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.52)
  for (let i = 0, n = 0; i < 400 && n < 19; i++) { const x = k.rnd(-2.25, 2.25), z = k.rnd(-4.1, 2.2); if (!clear(x, z)) continue; n++; folk(x, z, { ry: Math.atan2(-x * 0.6, 0.6 - z) + k.rnd(-0.5, 0.5), arms: k.pick(['down', 'down', 'forward', 'one-up', 'up']), skirt: k.rnd() < 0.45, s: k.rnd() < 0.25 ? 1.05 : k.rnd(1.42, 1.62) }) }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) folk(s * (1.22 + i * 0.04), -2.2 + i * 0.2, { ry: s * -1.3 + k.rnd(-0.3, 0.3), arms: k.pick(['one-up', 'up', 'forward']), skirt: i % 2 === 0 })

  // ---------- pools of light on the stone, and mist round the edge
  for (const [x, z, p] of [[-0.3, 1.45, 1.7], [0.42, 1.25, 1.9], [-0.7, 0.6, 1.3], [0.55, 0.25, 1.3], [-0.4, -0.45, 0.9], [0.35, -0.95, 0.7], [-0.45, -1.65, 1.1], [0.5, -1.55, 1.1], [0.1, 2.25, 0.8]] as const) k.lamp(x, 0.72, z, { power: p, reach: 0.68, color: '#ffc27a' })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283), r = k.rnd(5.6, 6.8); k.mist(Math.cos(a) * r, 0.15, Math.sin(a) * r, k.rnd(0.8, 1.5), 0.2) }
  for (let i = 0; i < 12; i++) k.mist(k.rnd(-5, 5), 0.9, k.rnd(-7.4, -6.4), k.rnd(1, 1.7), 0.22)
}
