import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Kit, type P2, type P3, mix } from '../tools/kit.ts'
import { type Body, faces, person, stick, turned } from './buenos-aires.ts'
// Christmas Eve on Canyon Road: rows of farolitos on a rounded adobe wall, along the roof and both sides of the lane, and a little pine fire to warm hands by.
export const meta = { r: 0.9, h: 0.95, hot: [
  { id: 'farolitos', label: 'Farolitos: paper bags, sand and a candle', p: [-0.46, 0.02, 0.22] as P3, r: 0.3 }, { id: 'fire', label: 'A pine fire to warm your hands', p: [0.55, 0.02, 0.4] as P3, r: 0.2 }, { id: 'door', label: 'A turquoise door', p: [-0.06, 0.02, -0.22] as P3, r: 0.13 },
] }
const soft = (pos: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m.toNonIndexed() }
const quad = (l: number[], a: P3, b: P3, c: P3, d: P3) => l.push(...a, ...b, ...c, ...a, ...c, ...d)

/** A hand-plastered block: rounded corners, walls that lean in a little, a soft uneven parapet. */
function adobe(k: Kit, w: number, h: number, d: number, r = 0.045) {
  const ring: P2[] = [], o = k.rnd(50); for (const [sx, sz, a0] of [[1, 1, 0], [1, -1, 1], [-1, -1, 2], [-1, 1, 3]]) for (let i = 0; i < 3; i++) { const a = (a0 as number) * Math.PI / 2 + (i / 2) * Math.PI / 2; ring.push([(sx as number) * (w / 2 - r) + Math.sin(a) * r, (sz as number) * (d / 2 - r) + Math.cos(a) * r]) }
  const lv: P2[] = [[0, 0.012], [h * 0.5, 0.003], [h - 0.035, -0.004], [h - 0.008, -0.014], [h, -0.04]], at = (i: number, j: number): P3 => { const [x, z] = ring[(i + 12) % 12], [y, out] = lv[j], f = 1 + (out * 2) / w, g = 1 + (out * 2) / d; return [x * f, y + (j > 1 ? 0.009 * k.noise(x * 5 + o, z * 5) : 0), z * g] }, l: number[] = []
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) quad(l, at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)); const top: P3 = [0, h - 0.004, 0]; for (let i = 0; i < 12; i++) l.push(...at(i + 1, 4), ...at(i, 4), ...top)
  const flip: number[] = []; for (let i = 0; i < l.length; i += 9) flip.push(l[i], l[i + 1], l[i + 2], l[i + 6], l[i + 7], l[i + 8], l[i + 3], l[i + 4], l[i + 5]); return soft(ring[1][0] > ring[0][0] ? flip : l)
}
/** A low garden wall swept along a path, rounded on top like a loaf. */
function wall(k: Kit, path: P2[], h: number, w: number) {
  const prof: P2[] = [[-0.56, 0], [-0.5, 0.55], [-0.4, 0.86], [0, 1], [0.4, 0.86], [0.5, 0.55], [0.56, 0]], l: number[] = [], n = path.length, at = (i: number, j: number): P3 => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, H = h * (1 + 0.05 * k.noise(i * 1.3, 4)); return [path[i][0] + nx * prof[j][0] * w, prof[j][1] * H, path[i][1] + nz * prof[j][0] * w] }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 6; j++) quad(l, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); for (const i of [0, n - 1]) for (let j = 1; j < 5; j++) l.push(...at(i, 0), ...at(i, j), ...at(i, j + 1)), l.push(...at(i, 0), ...at(i, 5), ...at(i, 6)); return soft(l)
}

export function build(k: Kit) {
  const clay = (c = '#b9784f') => ({ color: c, grain: 0.42, vary: 0.02 }), wood = { color: '#6d4a30', grain: 0.8, vary: 0.12 }, turq = { color: '#1fa5b0', grain: 0.45, vary: 0.02 }
  // packed earth with a paler lane that bends up to the door
  const lane = (z: number) => 0.2 * Math.sin((z + 0.2) * 1.9) - 0.06, inLane = (x: number, z: number) => Math.abs(x - lane(z)) < 0.135 && z > -0.3
  const R = 11, S = 36, pos: number[] = [], col: number[] = [], P = (i: number, j: number): P3 => { const r = (0.88 * i) / R, a = (j / S) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, i === R ? 0 : 0.02 + 0.005 * k.noise(x * 8, z * 8), z] }, put = (p: P3) => { const c = new THREE.Color(inLane(p[0], p[2]) ? mix('#a98560', '#bb9670', 0.5 + 0.5 * k.noise(p[0] * 9, p[2] * 9)) : mix('#7d5a40', '#94704f', 0.5 + 0.5 * k.noise(p[0] * 6, p[2] * 6))); pos.push(...p); col.push(c.r, c.g, c.b) }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); for (const t of i ? [a, b, c, a, c, d] : [a, b, c]) put(t) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); k.add(g, { color: '#ffffff', grain: 0.9, vary: 0 }); const G = 0.02

  // the house: three plastered blocks of different heights, beam ends casting shadows
  const F = -0.27, block = (x: number, z: number, w: number, h: number, d: number, c: string) => { k.add(adobe(k, w, h, d), clay(c), { x, y: G - 0.006, z }) }
  block(-0.1, F - 0.17, 0.86, 0.66, 0.34, '#bd7c52'); block(-0.24, F - 0.25, 0.5, 0.86, 0.22, '#b0704a'); block(0.5, F - 0.1, 0.42, 0.5, 0.36, '#c68a5f')
  const viga = (x: number, y: number, z: number, L = 0.07) => { k.add(stick([x, y, z - 0.02], [x, y - 0.004, z + L], 0.0145, 7), wood); k.add(turned([[0.0145, 0], [0, 0.001]], 7), { color: '#a87b50', grain: 0.6 }, { x, y: y - 0.004, z: z + L, rx: Math.PI / 2 }) }
  for (let i = 0; i < 8; i++) viga(-0.46 + i * 0.1035 + k.rnd(-0.006, 0.006), 0.575, F + 0.001); for (let i = 0; i < 4; i++) viga(0.36 + i * 0.094, 0.425, F + 0.082); for (let i = 0; i < 4; i++) viga(-0.4 + i * 0.105, 0.795, F - 0.142, 0.06)
  // turquoise door in a deep frame under a heavy lintel, a tin lantern, strings of dried red chillies
  const dx = -0.06; k.add(faces(0.21, 0.385, 0.012, 'RLTF'), { color: '#5b3a26', grain: 0.6 }, { x: dx, y: G, z: F + 0.004 }); for (let i = 0; i < 4; i++) k.add(faces(0.0385, 0.345, 0.012, 'RLTF'), { ...turq, vary: 0.12 }, { x: dx - 0.0605 + i * 0.0403, y: G, z: F + 0.012 }); for (const y of [0.05, 0.29]) k.add(faces(0.158, 0.026, 0.008, 'TBF'), { color: '#178a96', grain: 0.4 }, { x: dx, y: G + y, z: F + 0.021 }); k.add(k.sphere(0.0082, 6, 4), { color: '#2a2320', metal: 0.6 }, { x: dx + 0.052, y: G + 0.165, z: F + 0.022 }); k.add(k.box(0.27, 0.042, 0.05, 0.006), wood, { x: dx, y: G + 0.355, z: F + 0.006 }); k.add(faces(0.26, 0.022, 0.09, 'RLTF'), { color: '#a08468', grain: 0.8 }, { x: dx, y: G - 0.004, z: F + 0.045 })
  const ristra = (x: number, y: number, z: number, n: number) => { k.add(stick([x, y + 0.03, z - 0.004], [x, y - n * 0.0085, z], 0.0022), '#c9b184'); for (let i = 0; i < n * 3; i++) { const a = i * 2.2, t = Math.floor(i / 3), r = 0.0125 * Math.sin(Math.PI * (0.22 + 0.7 * (t / n))) + 0.003; k.add(turned([[0.0048, 0], [0.0052, -0.007], [0, -0.024]], 4), { color: k.pick(['#c21f24', '#a3151d', '#d83a28']), grain: 0.05, metal: 0.2, vary: 0.12 }, { x: x + Math.sin(a) * r, y: y - t * 0.0098, z: z + Math.abs(Math.cos(a)) * r, rz: Math.sin(a) * 0.5 }) } }
  ristra(dx - 0.15, 0.36, F + 0.014, 9); ristra(dx + 0.15, 0.37, F + 0.014, 11)
  const win = (x: number, y: number, z: number, w: number, h: number, e: number) => { k.add(faces(w + 0.036, h + 0.036, 0.018, 'RLTBF'), turq, { x, y: y - 0.018, z }); k.window(x, y, z - 0.002, w, h, { emit: e, color: '#ffb861' }); k.add(faces(0.0065, h, 0.006, 'F'), turq, { x, y, z: z + 0.013 }); k.add(faces(w, 0.0065, 0.006, 'F'), turq, { x, y: y + h * 0.5, z: z + 0.013 }); k.add(faces(w + 0.07, 0.024, 0.03, 'RLBF'), wood, { x, y: y + h + 0.018, z }) }
  win(-0.36, 0.22, F + 0.002, 0.13, 0.16, 0.55); win(0.5, 0.2, F + 0.084, 0.14, 0.15, 0.6); win(-0.1, 0.7, F - 0.138, 0.055, 0.075, 0.5)
  // a ladder up to the roof and split firewood under the window
  for (const s of [-1, 1]) k.add(stick([0.25 + s * 0.034, G, F + 0.13], [0.25 + s * 0.027, 0.78, F - 0.04], 0.0095, 5, 0.007), wood); for (let i = 0; i < 9; i++) { const t = 0.08 + i * 0.098; k.add(stick([0.21, G + t * 0.76, F + 0.137 - t * 0.17], [0.29, G + t * 0.76, F + 0.137 - t * 0.17], 0.0062, 4), wood) }
  for (let i = 0; i < 9; i++) { const r = i < 4 ? 0 : i < 7 ? 1 : 2, c = i - [0, 4, 7][r]; k.add(k.at(k.cyl(0.0165, 0.0165, 0.07, 6), { rx: Math.PI / 2 }), { color: k.pick(['#c08b56', '#a9764a', '#b88050']), grain: 0.6, vary: 0.12 }, { x: 0.45 + c * 0.034 + r * 0.017, y: G + 0.017 + r * 0.029, z: F + 0.09, ry: k.rnd(-0.08, 0.08) }) }

  // the low rounded wall in front, open where the lane comes through
  const left: P2[] = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [-0.8 + t * 0.56, 0.05 + 0.22 * Math.sin(t * 2.3)] }), right: P2[] = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [0.27 + t * 0.52, 0.12 - 0.02 * Math.sin(t * 3) - t * 0.06] }), WH = 0.17
  k.add(wall(k, left, WH, 0.075), clay('#c0825a'), { y: G - 0.006 }); k.add(wall(k, right, WH, 0.075), clay('#c0825a'), { y: G - 0.006 })
  for (const [x, z] of [[-0.235, 0.215], [0.265, 0.12]]) k.add(adobe(k, 0.105, WH + 0.055, 0.105, 0.03), clay('#bd7c52'), { x, y: G - 0.006, z }) // gateposts

  // farolitos: brown paper, the top folded over once, brightest low down where the candle stands in its sand
  const lit: P3[] = [], bag = (x: number, y: number, z: number, s = 1) => {
    const h = 0.066 * s, w = 0.027 * s, ry = k.rnd(-0.35, 0.35) + 0.785, f = new THREE.LatheGeometry([[0.94, 0], [0.98, 0.24], [1.0, 0.56], [1.02, 0.84]].map(([r, t]) => new THREE.Vector2(r * w, t * h)), 4), p = f.getAttribute('position'), cs: number[] = [], glow = ['#ffd27a', '#ffc25a', '#f08d2c', '#b8611f'].map(c => new THREE.Color(c)); for (let i = 0; i < p.count; i++) { const c = glow[i % 4]; cs.push(c.r, c.g, c.b) } f.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3))
    k.in({ x, y, z, ry, rz: k.rnd(-0.05, 0.05) }, () => { k.add(f, { color: '#ffffff', emit: k.rnd(0.42, 0.58), anim: 'flicker', vary: 0.1 }); k.add(turned([[w * 1.09, h * 0.82], [w * 1.07, h]], 4), { color: '#a8672c', emit: 0.12, vary: 0.12 }) }); lit.push([x, y + h, z])
  }
  const along = (p: P2[], n: number, y: number, skip = 0) => { for (let i = skip; i < n; i++) { const t = ((i + 0.5) / n) * (p.length - 1), a = Math.floor(t), b = p[Math.min(p.length - 1, a + 1)]; bag(p[a][0] + (b[0] - p[a][0]) * (t - a), y, p[a][1] + (b[1] - p[a][1]) * (t - a)) } }
  along(left, 9, G + WH - 0.008); along(right, 7, G + WH - 0.008, 1); bag(-0.235, G + WH + 0.045, 0.215, 1.15); bag(0.265, G + WH + 0.045, 0.12, 1.15)
  for (const x of [-0.03, 0.06, 0.15, 0.24]) bag(x, 0.668, F - 0.045); for (const x of [-0.42, -0.33, -0.24, -0.15, -0.06]) bag(x, 0.868, F - 0.185); for (const x of [0.35, 0.45, 0.55, 0.65]) bag(x, 0.508, F + 0.035)
  for (let i = 0; i < 10; i++) { const z = 0.8 - i * 0.108; for (const s of [-1, 1]) { const x = lane(z) + s * 0.165; if (Math.hypot(x, z) < 0.83 && !(z < 0.28 && z > 0.02)) bag(x, G, z, 1.1) } }
  // one lamp for every few bags, so the light pools and overlaps
  let used = 0; for (let i = 0; i < lit.length && used < 18; i += 2.6) { const q = lit[Math.floor(i)]; k.lamp(q[0], q[1] + 0.045, q[2] + 0.055, { color: '#ffab40', power: 0.55, reach: 0.27 }); used++ }
  k.lamp(dx, 0.3, F + 0.16, { color: '#ffb861', power: 0.6, reach: 0.32 }); k.lamp(-0.36, 0.3, F + 0.13, { power: 0.32, reach: 0.28 })

  // the pine fire at the corner: split logs stacked in a square, knee high
  const fx = 0.55, fz = 0.42; k.in({ x: fx, y: G, z: fz, ry: 0.5 }, () => {
    for (let l = 0; l < 6; l++) for (const s of [-1, 0, 1]) { if (!s && l > 0) continue; const a: P3 = l % 2 ? [s * 0.037, 0.0095 + l * 0.0165, -0.056] : [-0.056, 0.0095 + l * 0.0165, s * 0.037], b: P3 = l % 2 ? [s * 0.037, 0.0095 + l * 0.0165, 0.056] : [0.056, 0.0095 + l * 0.0165, s * 0.037]; k.add(k.bar(a, b, 0.0112, 4), { color: k.pick(['#b98450', '#9a6a3f', '#c99660']), grain: 0.7, vary: 0.12 }) }
    for (let i = 0; i < 8; i++) { const h = k.rnd(0.08, 0.15), a = i * 2.4, r = 0.008 + 0.0026 * i, f = turned([[0.007, 0], [0.016, h * 0.25], [0.01, h * 0.6], [0, h]], 6), p = f.getAttribute('position'), cs: number[] = []; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / h; p.setX(j, p.getX(j) + Math.sin(t * 5 + i) * 0.008 * t); const c = new THREE.Color('#ffd24a').lerp(new THREE.Color('#f03c0c'), t); cs.push(c.r, c.g, c.b) } f.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); k.add(f, { color: '#ffffff', emit: 0.62, anim: 'flicker' }, { x: Math.sin(a) * r, y: 0.05, z: Math.cos(a) * r }) }
    for (let i = 0; i < 12; i++) k.add(k.sphere(0.003, 4, 2), { color: '#ffb040', emit: 1, anim: 'twinkle' }, { x: k.rnd(-0.04, 0.05), y: 0.2 + k.rnd(0.16), z: k.rnd(-0.04, 0.04) }); for (let i = 0; i < 3; i++) k.mist(0.01 * i, 0.26 + i * 0.08, 0, 0.06 + i * 0.025, 0.14, '#a89a94')
  }); k.lamp(fx, 0.2, fz, { color: '#ff8a34', power: 1.5, reach: 0.36 }); k.lamp(fx - 0.02, 0.27, fz + 0.1, { color: '#ff9a40', power: 0.7, reach: 0.34 })

  // people: three warming their hands, a couple strolling up the lane with a child
  const p = (o: Body) => person(k, { y: G, s: 1.6, ...o }), warm: [P3, P3] = [[-0.026, 0.094, 0.062], [0.026, 0.094, 0.062]]
  p({ x: 0.69, z: 0.31, ry: -0.75, skin: '#c98f66', hair: '#1f1713', style: 'long', top: '#a33b52', dress: [0.026, '#7a2f45'], scarf: '#38c6d9', hands: warm, look: [0.05, 0] }); p({ x: 0.4, z: 0.3, ry: 0.85, skin: '#a8714a', hair: '#8c8782', top: '#3f5f78', legs: '#39332f', hat: 'straw', hatColor: '#8a6a48', scarf: '#d9543a', hands: warm, look: [0.05, 0] }); p({ x: 0.54, z: 0.245, ry: 0.1, s: 1.18, skin: '#d79b72', hair: '#5a3a24', top: '#e0a32f', legs: '#4a5f86', hat: 'beanie', hatColor: '#2f9e8f', scarf: '#f0e4cf', hands: warm, look: [0.05, 0] })
  p({ x: 0.03, z: 0.33, ry: 0.35, skin: '#e0ab84', hair: '#3a261a', top: '#5b6f55', legs: '#33302e', hat: 'beanie', hatColor: '#c4473a', scarf: '#ffab40', hands: [[-0.046, 0.075, 0.014], [0.05, 0.082, 0.02]], feet: [[-0.017, 0.006, -0.02], [0.017, 0, 0.022]], look: [-0.12, 0.3] }); p({ x: 0.155, z: 0.36, ry: 0.25, s: 1.12, skin: '#d79b72', hair: '#3a261a', style: 'bun', top: '#ff6a2b', dress: [0.03, '#8f3d6a'], scarf: '#38c6d9', hands: [[-0.05, 0.125, 0.01], [0.03, 0.09, 0.05]], look: [0.12, 0.4], mouth: 'sing' })

  p({ x: -0.5, z: 0.47, ry: 1.25, skin: '#8d5a3a', hair: '#1a1310', top: '#c98d3a', legs: '#33302e', scarf: '#8f3d6a', hat: 'beanie', hatColor: '#efe4cf', hands: [[-0.04, 0.08, 0.02], [0.052, 0.082, 0.004]], feet: [[-0.016, 0, 0.026], [0.016, 0.008, -0.022]], look: [-0.14, -0.5] }); p({ x: -0.36, z: 0.41, ry: 1.2, s: 1.54, skin: '#c98f66', hair: '#3a261a', style: 'bun', top: '#2f8f9c', dress: [0.026, '#2b5f7a'], scarf: '#ffab40', hands: [[-0.05, 0.085, 0.004], [0.034, 0.12, 0.045]], look: [-0.14, -0.5] })

  // what grows here in winter: a bare cottonwood, dark pinon, dry chamisa and grass
  k.tree('bare', -0.68, -0.26, 0.54, G - 0.01); for (const [x, z, s] of [[0.76, -0.14, 0.2], [-0.72, 0.25, 0.13], [-0.58, -0.36, 0.2]]) for (let i = 0; i < 3; i++) k.foliage(1, () => [x + k.rnd(-0.03, 0.03), z + k.rnd(-0.03, 0.03), G + i * s * 0.3, s * (1 - i * 0.22)], { kinds: ['bush'], leaf: ['#3a5638', '#46633d'] })
  k.foliage(60, i => { const a = k.rnd(6.28), r = k.rnd(0.42, 0.82), x = Math.sin(a) * r, z = Math.cos(a) * r; return z < -0.2 || inLane(x, z) || Math.hypot(x - fx, z - fz) < 0.2 ? null : [x, z, G - 0.003, k.rnd(0.06, 0.12)] }, { kinds: ['tuft', 'tuft', 'fern'], leaf: ['#cdb066', '#b89c5a', '#9a9a62', '#d8bd72'] })
  k.foliage(9, i => [-0.7 + i * 0.055, 0.0 + 0.2 * Math.sin((i / 9) * 2.3) - 0.055, G, k.rnd(0.08, 0.12)], { kinds: ['fern', 'tuft'], leaf: ['#b59a55', '#8a8a58'] })
}
