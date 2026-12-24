import * as THREE from 'three'
import { type Kit, type P2, type P3, mix } from '../tools/kit.ts'
// Midnight dinner on a rooftop terrace: a long table, a toast with cider, the brick grill still glowing, and a dog who likes the quiet.
export const meta = { r: 0.9, h: 1.13, hot: [
  { id: 'toast', label: 'A toast at midnight', p: [0.02, 0.375, 0.02] as P3, r: 0.4 }, { id: 'grill', label: 'The brick grill', p: [0.58, 0.375, -0.32] as P3, r: 0.17 }, { id: 'dog', label: 'A dog enjoying the quiet', p: [-0.6, 0.375, 0.29] as P3, r: 0.12 },
] }

// ---------- a jointed little person with a kind face, shared by the hero objects that import it. About 0.17 tall at s = 1, facing +z.
export interface Body {
  x?: number; y?: number; z?: number; ry?: number; s?: number
  skin?: string; hair?: string; style?: 'short' | 'long' | 'bun' | 'curls' | 'none'
  top?: string; legs?: string; shoe?: string; /** hem height of a dress or skirt in the body's own units, with its colour */ dress?: [number, string]
  /** hip height: 0.075 standing, about 0.045 on a chair */ hip?: number; /** forward tilt */ lean?: number
  feet?: [P3, P3]; hands?: [P3, P3]; bareArms?: boolean; bareLegs?: boolean
  look?: [number, number]; mouth?: 'smile' | 'sing'; hat?: 'straw' | 'beanie' | 'none'; hatColor?: string; scarf?: string
  /** things held or worn, drawn in the body's own space */ more?: (paint: (color: string, grain?: number, metal?: number) => { color: string; grain: number; metal: number; anim: 'people'; vary: number }) => void
}
/** A flat round spot facing +z, for eyes, buttons and blossoms. */
export const spot = (k: Kit, r: number, n = 6) => { const l: P3[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319; l.push([0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0]) } return k.soup(l) }
/** A turned shape that is smooth all over: a third of the points of k.lathe, for bodies, hair and pots. */
export const turned = (points: P2[], seg = 10) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg)
/** A thin smooth rod between two points: 6 to 10 points, for legs, rails, strings and stems. */
export const stick = (a: P3, b: P3, r: number, seg = 3, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), seg, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
/** A plain box with only the faces that can be seen. keep: R L T B F K for right, left, top, bottom, front (+z) and back. */
export const faces = (w: number, h: number, d: number, keep: string) => { const b = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), ix = b.getIndex()!; b.setIndex('RLTBFK'.split('').flatMap((c, i) => (keep.includes(c) ? Array.from({ length: 6 }, (_, j) => ix.getX(i * 6 + j)) : []))); return b.toNonIndexed() }
/** A leafy clump with a few blossoms: about 14 points a leaf ball, 12 a flower. at(i) gives [x, y, z, size]. */
export function clump(k: Kit, n: number, at: (i: number) => [number, number, number, number], blossom: string[], o: { every?: number; leaf?: string[]; fern?: boolean } = {}) {
  for (let i = 0; i < n; i++) { const [x, y, z, s] = at(i); k.foliage(1, () => [x, z, y, s], { kinds: o.fern ? ['bush', 'fern'] : ['bush'], leaf: o.leaf ?? ['#2f6b3a', '#3f7d3d', '#4f8d4a', '#275c38'] }); if (blossom.length && i % (o.every ?? 2) === 0) for (let j = 0; j < 2; j++) k.add(k.sphere(s * 0.14, 4, 3), { color: k.pick(blossom), grain: 0.1, anim: 'sway', vary: 0.12 }, { x: x + k.rnd(-0.4, 0.4) * s, y: y + s * k.rnd(0.35, 0.62), z: z + s * k.rnd(0.1, 0.5) }) }
}
/** The bend of an elbow or knee between two points, for a limb of a given length. */
const joint = (a: P3, b: P3, len: number, to: P3): P3 => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], D = Math.hypot(...d) || 1e-5, u = d.map(v => v / D), t = to[0] * u[0] + to[1] * u[1] + to[2] * u[2], w = to.map((v, i) => v - u[i] * t), W = Math.hypot(...w) || 1, h = Math.sqrt(Math.max(0, len * len - D * D)) / 2
  return [0, 1, 2].map(i => (a[i] + b[i]) / 2 + (w[i] / W) * h) as P3
}
export function person(k: Kit, o: Body): Kit {
  const from = k.tris.length, paint = (color: string, grain = 0.08, metal = 0) => ({ color, grain, metal, anim: 'people' as const, vary: 0.03 })
  const skin = paint(o.skin ?? '#a8714a', 0), top = paint(o.top ?? '#d8d2c4'), leg = paint(o.legs ?? '#39485c'), H = o.hip ?? 0.075, L = o.lean ?? 0, hair = paint(o.hair ?? '#1f1713', 0.2)
  const up = (y: number, x = 0): P3 => [x, H + Math.cos(L) * y, Math.sin(L) * y]
  k.in({ x: o.x, y: o.y, z: o.z, ry: o.ry ?? 0, s: o.s ?? 1.5 }, () => {
    const feet = o.feet ?? [[-0.017, 0, 0.002], [0.017, 0, 0.002]], hands = o.hands ?? [[-0.046, H + 0.004, 0.012], [0.046, H + 0.004, 0.012]]
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, f = feet[i], hip: P3 = [s * 0.013, H + 0.004, 0], ank: P3 = [f[0], f[1] + 0.012, f[2]], knee = joint(hip, ank, 0.078, [0, 0.35, 1])
      k.add(k.tube([hip, knee, ank], 0.0115, 5, true, 3), o.bareLegs ? skin : leg)
      k.add(k.sphere(0.0105, 6, 3), paint(o.shoe ?? '#2a211d'), { x: f[0], y: f[1] - 0.001, z: f[2] + 0.005, sz: 1.6, sy: 0.85 })
      const sh = up(0.044, s * 0.024), h = hands[i], el = joint(sh, h, 0.068, [s * 0.7, -1, -0.35])
      k.add(k.tube([sh, el, h], 0.0085, 5, true, 3), o.bareArms ? skin : top); k.add(k.sphere(0.0098, 6, 4), skin, { x: h[0], y: h[1] - 0.0098, z: h[2] })
      if (o.bareArms) k.add(k.tube([sh, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, (sh[2] + el[2]) / 2], el], 0.0118, 5, true, 1), top)
    }
    k.in({ y: H, rx: L }, () => { k.add(turned([[0.004, -0.01], [0.026, -0.002], [0.03, 0.032], [0.024, 0.05], [0.008, 0.058]]), top); k.add(k.cyl(0.0085, 0.0095, 0.014, 6, true), skin, { y: 0.053 }) })
    if (o.dress) { const h = o.dress[0]; k.add(turned([[0.052 - h * 0.2, h], [0.041, h + (H - h) * 0.5], [0.028, H + 0.012]], 11), paint(o.dress[1])) }
    if (o.scarf) k.add(turned([[0.012, 0], [0.022, 0.006], [0.02, 0.014], [0.01, 0.018]], 9), paint(o.scarf, 0.3), { y: up(0.049)[1], z: up(0.049)[2] })
    const c = up(0.082), R = 0.0235
    k.in({ y: c[1], z: c[2], rx: o.look?.[0] ?? 0, ry: o.look?.[1] ?? 0 }, () => {
      k.add(k.sphere(R, 11, 7), skin, { y: -R })
      const on = (az: number, el: number, r: number, m: ReturnType<typeof paint>, n = 5, out = 1.012) => k.add(spot(k, r, n), m, { x: Math.sin(az) * Math.cos(el) * R * out, y: Math.sin(el) * R * out, z: Math.cos(az) * Math.cos(el) * R * out, ry: az, rx: -el })
      const tone = o.skin ?? '#a8714a'
      for (const s of [-1, 1]) { on(s * 0.36, 0.06, 0.003, paint('#140d0b', 0)); on(s * 0.36 + 0.035, 0.105, 0.0009, paint('#e8eef2', 0), 4, 1.03); on(s * 0.62, -0.26, 0.0042, paint(mix(tone, '#ec5a4c', 0.33), 0), 5, 1.004) }
      if (o.mouth === 'sing') on(0, -0.42, 0.0044, paint('#5a1c1c', 0), 7)
      else { const l: P3[] = [], P = (t: number, w: number): P3 => { const a = t * 0.34, e = -0.46 + t * t * 0.13 + w, q = R * 1.02; return [Math.sin(a) * Math.cos(e) * q, Math.sin(e) * q, Math.cos(a) * Math.cos(e) * q] }; for (let i = 0; i < 4; i++) { const a = -1 + i / 2, b = a + 0.5; l.push(P(a, -0.05), P(b, -0.05), P(b, 0.05), P(a, -0.05), P(b, 0.05), P(a, 0.05)) } k.add(k.soup(l), paint(mix(tone, '#3a0f0c', 0.8), 0)) }
      const S = o.style ?? 'short', cap = (r: number, y: number, m = hair) => k.add(turned([[r, 0], [r * 0.95, r * 0.34], [r * 0.7, r * 0.75], [0, r * 1.02]]), m, { y, rx: -0.42, z: -0.0015 })
      if (S !== 'none') cap(R * 1.09, 0.0035)
      if (S === 'long') k.add(turned([[0.012, -0.034], [0.021, -0.028], [0.0245, 0], [0.018, 0.012]]), hair, { z: -0.014 }); if (S === 'bun') k.add(k.sphere(0.011, 8, 6), hair, { y: 0.012, z: -0.022 })
      if (S === 'curls') for (let i = 0; i < 9; i++) { const a = 0.9 + (i / 8) * 4.48; k.add(k.sphere(0.0105, 6, 4), hair, { x: Math.sin(a) * 0.02, y: k.rnd(-0.008, 0.009), z: Math.cos(a) * 0.02 - 0.002 }) }
      if (o.hat === 'straw') { const c = paint(o.hatColor ?? '#d9b876', 0.35); k.add(k.lathe([[0.043, 0.002], [0.043, 0.0045], [0.0245, 0.007], [0.022, 0.022], [0.008, 0.026], [0, 0.026]], 13), c, { y: 0.008, rx: -0.12 }); k.add(k.cyl(0.0245, 0.0255, 0.005, 12, true), paint('#8c3a2c'), { y: 0.0155, rx: -0.12 }) }
      if (o.hat === 'beanie') { cap(R * 1.17, 0.003, paint(o.hatColor ?? '#c4473a', 0.5)); k.add(k.sphere(0.0075, 7, 5), paint('#efe6d6', 0.5), { y: 0.027, z: -0.012 }) }
    })
    o.more?.(paint)
  })
  const ph = k.rnd(); for (let i = from; i < k.tris.length; i++) k.tris[i].phase = ph // so that the whole body moves as one
  return k
}

// ---------- the terrace
export function build(k: Kit) {
  const Y = 0.32, W = 1.44, D = 0.94, wall = { color: '#e3c79a', grain: 0.45, vary: 0.02 }, trim = { color: '#efe5d0', grain: 0.3 }, iron = { color: '#20242b', metal: 0.5, grain: 0.1 }
  // the top storey it stands on: tall windows, shutters, small iron balconies
  k.add(faces(W, Y, D, 'RLTFK'), wall); k.add(faces(W + 0.05, 0.03, D + 0.05, 'RLTF'), trim, { y: Y - 0.045 }); k.add(faces(W + 0.02, 0.03, D + 0.02, 'RLTF'), trim)
  for (let i = 0; i < 4; i++) {
    const x = -0.54 + i * 0.36, on = i !== 2, F = D / 2
    k.add(faces(0.15, 0.225, 0.02, 'RLTF'), trim, { x, y: 0.032, z: F }); k.window(x, 0.035, F, 0.11, 0.2, { emit: on ? 0.3 : 0.06, color: on ? k.pick(['#FFB95A', '#ffcb7a']) : '#22364f' }); k.add(faces(0.008, 0.2, 0.008, 'RLF'), trim, { x, y: 0.035, z: F + 0.014 }); k.add(faces(0.11, 0.008, 0.008, 'TF'), trim, { x, y: 0.17, z: F + 0.014 })
    for (const s of [-1, 1]) k.add(faces(0.05, 0.21, 0.01, 'RLF'), { color: '#3f6f62', grain: 0.5 }, { x: x + s * 0.1, y: 0.032, z: F + 0.006 })
    k.add(faces(0.24, 0.012, 0.07, 'RLTF'), trim, { x, y: 0.022, z: F + 0.034 }); k.add(stick([-0.12, 0.1, 0], [0.12, 0.1, 0], 0.0036, 4), iron, { x, z: F + 0.066 }); for (let j = 0; j < 8; j++) k.add(stick([0, 0, 0], [0, 0.07, 0], 0.0026), iron, { x: x - 0.112 + j * 0.032, y: 0.032, z: F + 0.066 })
    if (on) k.lamp(x, 0.17, F + 0.1, { power: 0.4, reach: 0.32 })
  }
  // red tiles and the low white parapet
  for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const w = 0.096, x = (i - 6.5) * 0.1, z = (j - 4) * 0.1; k.add(k.soup([[-w / 2, 0, -w / 2], [-w / 2, 0, w / 2], [w / 2, 0, w / 2], [-w / 2, 0, -w / 2], [w / 2, 0, w / 2], [w / 2, 0, -w / 2]]), { color: k.pick(['#b4513a', '#a84a35', '#bd5d42', '#9d4633']), grain: 0.4, metal: 0.12, vary: 0.1 }, { x, y: Y + 0.002, z }) }
  const para = (x: number, z: number, w: number, d: number, h: number) => { k.add(faces(w, h, d, 'RLTFK'), { color: '#e9e2d2', grain: 0.4 }, { x, y: Y - 0.01, z }); if (z > 0) k.add(faces(w + 0.02, 0.014, d + 0.02, 'RLTF'), trim, { x, y: Y + h - 0.012, z }) }
  para(0, D / 2 - 0.02, W, 0.045, 0.055); para(0, -D / 2 + 0.02, W, 0.045, 0.13); for (const s of [-1, 1]) para(s * (W / 2 - 0.02), 0, 0.045, D - 0.08, 0.1)

  // the long table: white cloth, cold dishes, sweet bread, cherries, cider
  const T = Y + 0.115, tw = 0.86, td = 0.2, cloth = { color: '#e8e3d6', grain: 0.12, vary: 0.01 }
  k.in({ x: -0.03, z: 0.03 }, () => {
    k.add(k.box(tw, 0.012, td, 0.004), cloth, { y: T - 0.012 })
    for (const s of [-1, 1]) { const l: P3[] = [], n = 16, P = (i: number, y: number): P3 => [-tw / 2 + (tw * i) / n, y, s * (td / 2 + (y < T - 0.01 ? 0.007 + 0.006 * Math.sin(i * 2.3) : 0))]; for (let i = 0; i < n; i++) { const a = P(i, T - 0.05), b = P(i + 1, T - 0.05), c = P(i + 1, T - 0.002), d = P(i, T - 0.002); l.push(...(s > 0 ? [a, b, c, a, c, d] : [b, a, d, b, d, c])) } k.add(k.soup(l), cloth); for (const e of [-1, 1]) k.add(k.box(0.014, 0.1, 0.014, 0), '#5a3b26', { x: e * 0.38, y: Y, z: s * 0.07 }) }
    k.add(k.box(tw - 0.04, 0.0015, 0.045, 0), { color: '#c4473a', grain: 0.2 }, { y: T })
    const plate = (x: number, z: number, r: number, food: (y: number) => void) => k.in({ x, y: T + 0.001, z }, () => { k.add(turned([[0.006, 0], [r * 0.7, 0.002], [r, 0.007], [r * 0.9, 0.0065], [0, 0.003]], 12), { color: '#dfe6ea', grain: 0, metal: 0.15 }, { sx: 1.45 }); food(0.006) })
    const lump = (c: string[], n: number, r: number, spread: number) => (y: number) => { for (let i = 0; i < n; i++) k.add(k.sphere(r, 5, 3), { color: k.pick(c), grain: 0.2, vary: 0.12 }, { x: k.rnd(-1.4, 1.4) * spread, y: y - r * 0.4, z: k.rnd(-1, 1) * spread * 0.8, sy: 0.75 }) }
    plate(-0.29, 0.005, 0.033, lump(['#e6c08a', '#d99e6a', '#8fae55'], 9, 0.009, 0.017)); plate(0.025, -0.005, 0.03, lump(['#d6503a', '#e9dfb8', '#6f9c45', '#f0c65a'], 10, 0.008, 0.016)); plate(0.29, 0, 0.033, lump(['#c98d62', '#e8d6a8', '#d36b4a'], 9, 0.0095, 0.017))
    // pan dulce: a round domed sweet bread with fruit on top, one slice cut
    k.in({ x: 0.14, y: T + 0.028 }, () => { k.add(turned([[0.026, -0.028], [0.007, -0.022], [0.007, -0.006], [0.05, -0.001], [0.05, 0.003], [0, 0.003]], 12), { color: '#d7ba7a', metal: 0.6 }); k.add(turned([[0.031, 0.003], [0.032, 0.03], [0.042, 0.041], [0.035, 0.058], [0.018, 0.067], [0, 0.068]], 12), { color: '#a9642f', grain: 0.55 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.006 + 0.0028 * i; k.add(k.sphere(0.0045, 5, 3), { color: k.pick(['#d1283b', '#5da04a', '#f3dfae']), grain: 0.1 }, { x: Math.cos(a) * r, y: 0.066 - r * r * 14, z: Math.sin(a) * r }) } })
    // cherries
    k.in({ x: -0.128, y: T, z: 0.02 }, () => { k.add(turned([[0.012, 0], [0.026, 0.01], [0.034, 0.024], [0, 0.018]], 11), { color: '#5d93a8', metal: 0.3, grain: 0 }); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.0066 * Math.sqrt(i); k.add(k.sphere(0.0072, 6, 4), { color: k.pick(['#a5152b', '#c01f35', '#7d0f22']), metal: 0.3, grain: 0 }, { x: Math.cos(a) * r, y: 0.024 - r * 0.35, z: Math.sin(a) * r }) } })
    // two bottles, candles in jars
    for (const x of [-0.205, 0.235]) { k.add(turned([[0.0115, 0], [0.0125, 0.03], [0.005, 0.046], [0.0055, 0.05]], 7), { color: '#2c6238', metal: 0.5, grain: 0 }, { x, y: T, z: -0.03 }); k.add(turned([[0.0064, 0], [0.0058, 0.014], [0, 0.015]], 6), { color: '#e2b23f', metal: 0.7 }, { x, y: T + 0.05, z: -0.03 }) }
    for (const [x, z] of [[-0.375, 0.02], [-0.06, 0.045], [0.375, -0.02], [0.1, -0.055]]) { k.add(k.cyl(0.011, 0.009, 0.018, 8), { color: '#ffbe62', emit: 0.8, anim: 'flicker' }, { x, y: T, z }); k.lamp(x, T + 0.06, z, { power: 0.42, reach: 0.27 }) }
    // glasses still standing
    for (const [x, z] of [[-0.36, -0.06], [0.33, 0.07], [-0.18, 0.074]]) glass(k, x, T, z)
  })
  // chairs that do not match
  const chair = (x: number, z: number, ry: number, c: string, kind: number) => k.in({ x, y: Y, z, ry }, () => {
    const m = { color: c, grain: 0.4 }; k.add(faces(0.075, 0.009, 0.07, 'RLTFK'), m, { y: 0.062 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(stick([a * 0.034, 0, b * 0.032], [a * 0.032, b < 0 ? 0.145 : 0.064, b * 0.03], 0.0052, 4), m)
    if (kind === 0) for (let i = 0; i < 3; i++) k.add(stick([-0.033, 0.092 + i * 0.022, -0.03], [0.033, 0.092 + i * 0.022, -0.03], 0.006, 4), m); else if (kind === 1) { k.add(stick([-0.036, 0.138, -0.03], [0.036, 0.138, -0.03], 0.0085, 4), m); for (let i = 0; i < 4; i++) k.add(stick([-0.021 + i * 0.014, 0.068, -0.03], [-0.021 + i * 0.014, 0.135, -0.03], 0.0028), m) } else k.add(k.box(0.064, 0.062, 0.006, 0), m, { y: 0.082, z: -0.03 })
  })
  const seat = [['#3f8fa8', 0], ['#8a5a34', 1], ['#d8a53e', 2], ['#d9d2c0', 0], ['#a8433a', 1], ['#4d7a4a', 2]] as const
  for (const [i, x] of [-0.3, -0.02, 0.24].entries()) chair(x, 0.21, Math.PI + k.rnd(-0.2, 0.2), seat[i][0], seat[i][1])
  chair(-0.55, 0.03, 1.57, seat[3][0], seat[3][1]); chair(0.5, 0.05, -1.5, seat[4][0], seat[4][1]); chair(0.33, -0.17, 0.3, seat[5][0], seat[5][1])

  // ten at dinner: five stand at the back for the toast, others sit
  const G = (x: number, y: number, z: number, juice = false) => () => { k.in({ x, y, z }, () => glass(k, 0, -0.01, 0, 0.62, juice ? '#ff7a4a' : undefined)) }
  const back: Body[] = [
    { x: -0.4, skin: '#c98f66', hair: '#8e8a86', style: 'bun', top: '#5a7fb8', dress: [0.03, '#5a7fb8'] }, { x: -0.235, skin: '#e0ab84', hair: '#4a2f1f', top: '#f0ead8', legs: '#6e7f91' }, { x: -0.07, skin: '#b97f55', hair: '#1f1713', style: 'long', top: '#d8426b', dress: [0.034, '#d8426b'] },
    { x: 0.09, skin: '#d79b72', hair: '#c9c2b8', top: '#7fb08a', legs: '#4b4f5a' }, { x: 0.24, skin: '#8d5a3a', hair: '#1f1713', style: 'curls', top: '#f0b440', dress: [0.034, '#f0b440'] },
  ]
  back.forEach((b, i) => { const t = (0.02 - b.x!) * 0.5, up: P3 = [0.03 + t * 0.06, 0.158 + k.rnd(-0.01, 0.012), 0.046]; person(k, { ...b, y: Y, z: -0.135 + (i % 2) * 0.012, ry: t, s: 1.5 + k.rnd(-0.06, 0.1), bareArms: true, bareLegs: !!b.dress, hands: [[-0.034, 0.088, 0.04], up], mouth: i % 3 === 1 ? 'sing' : 'smile', look: [-0.1, k.rnd(-0.25, 0.25)], more: G(up[0], up[1] + 0.012, up[2] + 0.004) }) })
  const sitting: Body[] = [
    { x: -0.3, z: 0.21, ry: Math.PI, skin: '#c98f66', hair: '#2a1c14', style: 'long', top: '#3aa39a' }, { x: -0.02, z: 0.21, ry: Math.PI - 0.25, skin: '#e0ab84', hair: '#7a4a28', top: '#ef8a3d', s: 1.22 }, { x: 0.24, z: 0.21, ry: Math.PI + 0.2, skin: '#a8714a', hair: '#1f1713', top: '#dfe4e6' },
    { x: -0.55, z: 0.03, ry: 1.57, skin: '#d79b72', hair: '#d8d4cc', top: '#b85a7c' }, { x: 0.5, z: 0.05, ry: -1.45, skin: '#c98f66', hair: '#3a261a', top: '#4f7fc4' },
  ]
  sitting.forEach((b, i) => person(k, { ...b, y: Y, s: b.s ?? 1.5, hip: (b.s ?? 1.5) < 1.4 ? 0.062 : 0.05, bareArms: true, legs: '#54616e', feet: [[-0.017, 0, 0.045], [0.017, 0, 0.045]], hands: [[-0.028, 0.088, 0.05], [0.036, 0.145, 0.04]], look: [-0.16, i === 1 ? 0.5 : 0], more: G(0.036, 0.157, 0.044, i === 1) }))

  // the parrilla: whitewashed brick, sloping grate over embers
  k.in({ x: 0.57, y: Y, z: -0.32 }, () => {
    const white = { color: '#dcd6c8', grain: 0.7 }
    k.add(k.box(0.27, 0.1, 0.19, 0), white); for (const s of [-1, 1]) k.add(k.box(0.03, 0.17, 0.19, 0), white, { x: s * 0.12, y: 0.1 }); k.add(k.box(0.27, 0.17, 0.03, 0), white, { y: 0.1, z: -0.08 })
    k.add(k.frustum(0.29, 0.21, 0.1, 0.09, 0.11), white, { y: 0.27 }); k.add(k.box(0.095, 0.16, 0.085, 0), white, { y: 0.37 }); k.add(k.box(0.12, 0.016, 0.11, 0), '#a5472f', { y: 0.525 }); k.add(k.box(0.29, 0.012, 0.022, 0), '#a5472f', { y: 0.263, z: 0.1 })
    k.add(k.extrude(k.archPoints(0, 0.012, 0.13, 0.07, 6), 0.01), { color: '#2a211d', grain: 0.3 }, { z: 0.092 }); for (let i = 0; i < 5; i++) k.add(k.cyl(0.011, 0.011, 0.02, 5), { color: k.pick(['#8a5a34', '#a06b3f']), grain: 0.6 }, { x: -0.045 + i * 0.0225, y: 0.024, z: 0.09, rx: 1.57 })
    for (let i = 0; i < 20; i++) k.add(k.sphere(k.rnd(0.008, 0.014), 5, 3), { color: k.pick(['#ff7a22', '#ff5a18', '#ffa040', '#7a2a14']), emit: k.pick([0.95, 0.8, 0.55]), anim: 'flicker' }, { x: k.rnd(-0.095, 0.095), y: 0.1, z: k.rnd(-0.055, 0.075) })
    for (let i = 0; i < 8; i++) k.add(stick([-0.095 + i * 0.027, 0.125, 0.085], [-0.095 + i * 0.027, 0.165, -0.06], 0.0024), iron); for (const [y, z] of [[0.125, 0.085], [0.165, -0.06]]) k.add(k.bar([-0.1, y, z], [0.1, y, z], 0.0032, 4), iron)
    for (let i = 0; i < 6; i++) k.add(k.sphere(0.014, 6, 4), { color: k.pick(['#8c4526', '#a3552d', '#c23a2a', '#d8a53e']), grain: 0.4 }, { x: -0.07 + (i % 3) * 0.062, y: 0.133 + (i > 2 ? 0.02 : 0), z: i > 2 ? -0.02 : 0.045, sx: 1.6, sy: 0.6 })
    k.lamp(0, 0.2, 0.07, { color: '#ff7a2a', power: 1, reach: 0.3 }); k.lamp(0, 0.17, 0.2, { color: '#ff8a3a', power: 0.55, reach: 0.4 }); for (let i = 0; i < 4; i++) k.mist(0.012 * i, 0.58 + i * 0.075, -0.01 * i, 0.06 + i * 0.022, 0.16, '#b9c4d0')
  })
  // the cook, in an apron, with tongs
  person(k, { x: 0.4, y: Y, z: -0.2, ry: 1.9, s: 1.55, skin: '#b97f55', hair: '#5c5550', top: '#c9584a', legs: '#5b6675', bareArms: true, hands: [[-0.03, 0.095, 0.045], [0.03, 0.105, 0.055]], look: [0.1, -0.5], more: p => { k.add(k.hull([[-0.02, 0.05, 0.032], [0.02, 0.05, 0.032], [-0.017, 0.115, 0.031], [0.017, 0.115, 0.031], [-0.02, 0.05, 0.026], [0.02, 0.05, 0.026], [-0.017, 0.115, 0.024], [0.017, 0.115, 0.024]]), p('#e9e2d2')); for (const s of [0, 1]) k.add(k.bar([0.03, 0.105, 0.06], [0.026 + s * 0.008, 0.098, 0.115], 0.0018, 4), p('#b9bec4', 0, 0.9)) } })

  // the dog, sitting up and unbothered: no bangs tonight
  k.in({ x: -0.6, y: Y, z: 0.29, ry: 0.35, s: 1.15 }, () => {
    const from = k.tris.length, c = { color: '#c08a4e', grain: 0.45, vary: 0.02, anim: 'people' as const }, w = { ...c, color: '#e9dcc2' }, d = { ...c, color: '#6f4623' }, b = { ...c, color: '#1a1210', grain: 0 }
    k.add(turned([[0.004, 0], [0.033, 0.008], [0.03, 0.03], [0.019, 0.062], [0.014, 0.075], [0, 0.08]], 10), c, { z: -0.008, rx: 0.12, sz: 1.2 }); k.add(k.sphere(0.015, 7, 5), w, { y: 0.026, z: 0.014, sy: 1.5 }); for (const q of [-1, 1]) { k.add(k.bar([q * 0.011, 0.05, 0.016], [q * 0.013, 0.004, 0.026], 0.0065, 6), w); k.add(k.sphere(0.0085, 6, 4), w, { x: q * 0.013, y: -0.001, z: 0.03, sz: 1.4 }); k.add(k.sphere(0.014, 6, 5), c, { x: q * 0.026, y: 0.004, z: 0.004, sz: 1.5 }); k.add(k.sphere(0.011, 6, 5), d, { x: q * 0.024, y: 0.078, z: 0, sy: 1.5, sx: 0.5, rz: q * 0.3 }); k.add(k.sphere(0.0032, 5, 4), b, { x: q * 0.0105, y: 0.098, z: 0.0215 }) }
    k.add(k.sphere(0.0235, 10, 7), c, { y: 0.074 }); k.add(k.sphere(0.0125, 8, 6), w, { y: 0.077, z: 0.0195, sz: 1.35 }); k.add(k.sphere(0.0048, 6, 4), b, { y: 0.089, z: 0.034 }); k.add(k.tube([[0.01, 0.01, -0.03], [0.045, 0.012, -0.036], [0.058, 0.03, -0.022]], 0.0065, 5), c)
    k.lamp(0.06, 0.16, 0.12, { power: 0.28, reach: 0.22 }); const ph = k.rnd(); for (let i = from; i < k.tris.length; i++) k.tris[i].phase = ph
  })

  // big clay pots, all leaves and flowers
  for (const [x, z, s] of [[-0.63, -0.35, 1.2], [-0.48, -0.39, 0.85], [-0.65, -0.18, 0.8], [0.62, 0.33, 1.05], [0.49, 0.38, 0.72], [0.65, 0.18, 0.7], [0.34, -0.42, 0.75], [-0.66, 0.14, 0.6]] as const) k.in({ x, y: Y, z, s }, () => {
    k.add(turned([[0.034, 0], [0.051, 0.062], [0.057, 0.068], [0.053, 0.078], [0, 0.07]], 9), { color: k.pick(['#b9623c', '#a85535', '#c4724a']), grain: 0.6, moss: 0.15 }); clump(k, s > 0.9 ? 8 : 4, () => { const a = k.rnd(6.28), r = k.rnd(0.045); return [Math.cos(a) * r, 0.065 + k.rnd(0.075) * (1 - r * 9), Math.sin(a) * r, k.rnd(0.065, 0.11)] }, s > 0.9 ? ['#ff5d8d', '#ffd24a', '#e8466b'] : [], { fern: true, every: 4 }) })
  clump(k, 16, i => { const u = (i + k.rnd()) / 16; return [-0.7 + 0.96 * u, Y + 0.1 + k.rnd(-0.05, 0.05), -0.44, k.rnd(0.055, 0.095)] }, ['#d23a86', '#e85aa0'], { every: 2 }) // bougainvillea over the back wall
  for (const x of [-0.6, 0.55]) clump(k, 8, i => [x + k.rnd(-0.085, 0.085) * (1 - i * 0.06), Y + 0.05 - i * 0.017, 0.475 + k.rnd(0.012), k.rnd(0.055, 0.08)], ['#ff5d8d', '#ffd24a'], { every: 2 }) // spilling over the front

  // two strings of round amber bulbs, crossing
  const P = Y + 0.8; for (const [x, z] of [[-0.67, -0.42], [0.67, -0.42], [-0.67, 0.42], [0.67, 0.42]]) k.add(stick([x, Y, z], [x, Y + 0.8, z], 0.0105, 4, 0.0075), { color: '#5a4636', grain: 0.4 })
  k.string([-0.67, P, -0.42], [0.67, P, 0.42], 13, { colors: ['#FFB13D', '#FFC267'], sag: 0.13, size: 0.0165, power: 0.42 }); k.string([0.67, P, -0.42], [-0.67, P - 0.01, 0.42], 13, { colors: ['#FFC267', '#FFB13D'], sag: 0.13, size: 0.0165, power: 0.42 })
}
/** A slim glass of pale golden cider (juice for the child). */
function glass(k: Kit, x: number, y: number, z: number, s = 1, drink = '#ffd978') { k.in({ x, y, z, s }, () => { k.add(turned([[0.0075, 0], [0.0014, 0.002], [0.0014, 0.012]], 5), { color: '#cfdbe0', metal: 0.4 }); k.add(turned([[0.0036, 0.012], [0.0066, 0.038], [0, 0.036]], 6), { color: drink, emit: 0.3 }) }) }
