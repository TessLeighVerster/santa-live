import * as THREE from 'three'
import { type Kit, type P3, mix, smooth } from '../tools/kit.ts'
import { type Body, faces, person, stick, turned } from './buenos-aires.ts'
// Upriver from New Orleans, in St James Parish: a tall thin tepee of logs blazes on the levee to light the way for Papa Noel.
export const meta = { r: 0.9, h: 1.36, hot: [
  { id: 'bonfire', label: 'A bonfire to light the way for Papa Noël', p: [0, 0.205, -0.02] as P3, r: 0.32 }, { id: 'pointing', label: 'Is that him?', p: [0.47, 0.19, 0.16] as P3, r: 0.17 },
] }

/** The levee: a long grassy bank, flat on top, sloping to the field in front and to the river behind. */
const land = (x: number, z: number) => { const r = Math.hypot(x, z * 1.02) / 0.88, bank = z > 0 ? smooth(0.66, 0.24, z) : smooth(-0.5, -0.24, z); return 0.022 * smooth(1, 0.9, r) + 0.128 * bank * smooth(0.99, 0.84, r) }

export function build(k: Kit) {
  // grass, worn to earth and ash round the fire
  const R = 12, S = 34, pos: number[] = [], col: number[] = [], P = (i: number, j: number): P3 => { const r = (0.88 * i) / R, a = (j / S) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, i === R ? 0 : land(x, z), z] }
  const put = (p: P3) => { const d = Math.hypot(p[0], p[2] + 0.02), c = new THREE.Color(mix(mix('#4a6a33', '#6a7a3c', 0.5 + 0.5 * k.noise(p[0] * 7, p[2] * 7)), d < 0.3 ? '#3a2a20' : '#6b5638', smooth(0.42, 0.27, d) * 0.9 + (p[2] < -0.44 ? 0.55 : 0))); pos.push(...p); col.push(c.r, c.g, c.b) }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); for (const t of i ? [a, b, c, a, c, d] : [a, b, c]) put(t) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  const n: number[] = [], e = 0.012; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], v = new THREE.Vector3(land(x - e, z) - land(x + e, z), 2 * e, land(x, z - e) - land(x, z + e)).normalize(); n.push(v.x, v.y, v.z) } g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); k.add(g, { color: '#ffffff', grain: 0.85, moss: 0.25, vary: 0 })
  // the edge of the dark Mississippi behind it, holding the fire's long reflection
  const shore: P3[] = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { const X = (u: number, v: number): P3 => { const z = -0.47 - v * 0.38, w = Math.sqrt(Math.max(0, 0.885 ** 2 - z * z)); return [(u * 2 - 1) * w, 0.034, z] }, a = X(i / 14, j / 4), b = X((i + 1) / 14, j / 4), c = X((i + 1) / 14, (j + 1) / 4), d = X(i / 14, (j + 1) / 4); shore.push(a, b, c, a, c, d) } k.water(k.soup(shore), { color: '#0d2f45', foam: 0.04 })

  // ---- the bonfire: one thick log upright, long straight logs leaning in, short ones stacked across like rungs
  const Y = land(0, 0), fx = 0, fz = -0.02, top = 0.93, rb = 0.25, bark = (): { color: string; grain: number; vary: number } => ({ color: k.pick(['#7a5232', '#8a5f3b', '#694427', '#94693f']), grain: 0.85, vary: 0.14 })
  const end = (p: P3, d: P3, r: number) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d).normalize()), c = k.soup(Array.from({ length: 7 }, (_, i): P3[] => { const a = (i / 7) * 6.2832, b = ((i + 1) / 7) * 6.2832; return [[0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0]] }).flat()); c.applyQuaternion(q); k.add(c, { color: '#d9b07a', grain: 0.5 }, { x: p[0], y: p[1], z: p[2] }) }
  k.in({ x: fx, y: Y, z: fz }, () => {
    k.add(stick([0, 0, 0], [0.01, top + 0.1, 0], 0.03, 8, 0.021), bark()); end([0.01, top + 0.1, 0], [0, 1, 0], 0.021)
    const N = 14, at = (i: number, t: number, out = 0): P3 => { const a = (i / N) * Math.PI * 2 + 0.11, r = rb + out - (rb - 0.024) * t; return [Math.sin(a) * r, t * top, Math.cos(a) * r] }
    for (let i = 0; i < N; i++) { const t1 = 0.93 + k.rnd(0.12), a = at(i, 0, 0.012), b = at(i, t1), r = k.rnd(0.0165, 0.021); k.add(stick(a, b, r, 7, r * 0.78), bark()); end(b, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r * 0.78) }
    for (let l = 0; l < 13; l++) for (let i = 0; i < N; i += 2) { const o = (l % 2) ? 1 : 0, t = 0.045 + l * 0.058, a = at(i + o - 0.28, t, -0.012), b = at(i + o + 2.28, t, -0.012), r = 0.0125 - l * 0.0003; if (l > 9 && i % 4) continue; k.add(stick(a, b, r, 5), bark()) }
    const ring = (i: number) => [0, 0.2, 0.45, 0.74, 1][i % 5] // how far up its flame a point is (five rings)
    // flames: tongues that lean and curl, dark orange outside, yellow at the heart
    const flame = (x: number, y: number, z: number, h: number, w: number, c: string, em: number) => { const f = turned([[w * 0.35, 0], [w, h * 0.2], [w * 0.8, h * 0.45], [w * 0.36, h * 0.74], [0, h]], 6), p = f.getAttribute('position'), a = k.rnd(6.28), b = k.rnd(0.5, 1.3); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(t * 4 * b + a) * t * w * 0.75); p.setZ(i, p.getZ(i) + Math.cos(t * 3.4 * b + a) * t * w * 0.6) } const hot = new THREE.Color('#ffd23a'), cool = new THREE.Color(c), tip = new THREE.Color('#e8300a'), cs: number[] = []; for (let i = 0; i < p.count; i++) { const t = ring(i), q = t < 0.45 ? hot.clone().lerp(cool, t / 0.45) : cool.clone().lerp(tip, (t - 0.45) / 0.55 * 0.8); cs.push(q.r, q.g, q.b) } f.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); k.add(f, { color: '#ffffff', emit: em, anim: 'flicker', vary: 0.1 }, { x, y, z }) }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, l = i / 16, r = (rb - 0.05) * (1 - l * 0.8); flame(Math.sin(a) * r, 0.03 + l * 0.62, Math.cos(a) * r, k.rnd(0.2, 0.32), k.rnd(0.04, 0.062) * (1 - l * 0.3), k.pick(['#ff5a12', '#ff7418', '#f2480e']), 0.42) }
    for (let i = 0; i < 9; i++) { const l = i / 9, a = i * 2.1, r = 0.085 * (1 - l); flame(Math.sin(a) * r, 0.03 + l * 0.6, Math.cos(a) * r, k.rnd(0.22, 0.3), 0.056 * (1 - l * 0.35), k.pick(['#ffb52e', '#ffa01c']), 0.72) }
    for (const [x, z, h, c] of [[0.02, 0.02, 0.3, '#ff7a1a'], [-0.035, 0.01, 0.24, '#ff5a12'], [0.035, -0.02, 0.21, '#ffb52e'], [0, 0.035, 0.16, '#ffd447']] as const) flame(x, top - 0.09, z, h, 0.037, c, 0.6)
    for (let i = 0; i < 26; i++) { const a = k.rnd(6.28), r = k.rnd(0.05, rb + 0.045); k.add(k.sphere(k.rnd(0.008, 0.015), 5, 3), { color: k.pick(['#ff6a1a', '#ff8f2a', '#5a2a1a', '#c23c10']), emit: k.pick([0.9, 0.6, 0.35]), anim: 'flicker' }, { x: Math.sin(a) * r, y: -0.004, z: Math.cos(a) * r }) }
    // sparks drifting up and away
    for (let i = 0; i < 44; i++) { const t = Math.pow(k.rnd(), 0.8), a = k.rnd(6.28), r = 0.03 + t * 0.2; k.add(k.sphere(k.rnd(0.0028, 0.0055), 4, 2), { color: k.pick(['#ffb040', '#ff8a2a', '#ffd447']), emit: 1, anim: 'twinkle' }, { x: Math.sin(a) * r + t * 0.1, y: 0.72 + t * 0.48, z: Math.cos(a) * r }) }
    for (let i = 0; i < 5; i++) k.mist(0.03 + i * 0.035, top + 0.12 + i * 0.075, 0, 0.13 + i * 0.03, 0.17, i < 2 ? '#d98a4a' : '#8f8a92'); k.mist(0, 0.45, 0.12, 0.42, 0.1, '#ff8a3a')
    // light inside, and light thrown out on every side
    for (const [y, p] of [[0.2, 2], [0.5, 1.5], [0.86, 1.2]]) k.lamp(0.0, y, 0.0, { color: '#ff8a2a', power: p, reach: 0.42 })
    for (const [a, p] of [[0.35, 1.7], [-0.5, 1.7], [1.35, 1.6], [-1.5, 1.6], [2.5, 1.1], [-2.6, 1.1]]) k.lamp(Math.sin(a) * 0.32, 0.27, Math.cos(a) * 0.32, { color: '#ff9a3c', power: p, reach: 0.42 }); k.lamp(0, 0.62, 0.3, { color: '#ff9a3c', power: 1, reach: 0.36 })
  })

  // two more fires further up the bank, small with distance, and their light on the water
  for (const [x, z, s] of [[-0.7, -0.27, 0.27], [-0.79, -0.12, 0.17], [0.72, -0.26, 0.24]] as const) k.in({ x, y: land(x, z) - 0.004, z, s }, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; k.add(stick([Math.sin(a) * 0.23, 0, Math.cos(a) * 0.23], [Math.sin(a) * 0.02, 0.9, Math.cos(a) * 0.02], 0.021, 4), { color: '#4a2f1c', grain: 0.6 }) } k.add(turned([[0.08, 0.02], [0.17, 0.16], [0.09, 0.55], [0.035, 0.95], [0, 1.12]], 7), { color: '#ff7a1a', emit: 0.62, anim: 'flicker' }); k.lamp(0, 0.4, 0.42, { color: '#ff9a3c', power: 2.4, reach: 1 }) })

  // neighbours round the fire: coats, scarves, orange faces, a child who has spotted something in the sky
  const on = (o: Body & { x: number; z: number }) => person(k, { s: 1.6, y: land(o.x, o.z) - 0.002, ...o })
  on({ x: 0.43, z: 0.17, ry: -0.75, skin: '#7d4c30', hair: '#15100e', top: '#3f6f8f', legs: '#2f3540', scarf: '#ffd447', hands: [[-0.018, 0.172, 0.018], [0.018, 0.172, 0.018]], look: [-0.25, 0.1], more: () => { person(k, { y: 0.095, z: -0.004, s: 0.68, skin: '#8d5a3a', hair: '#15100e', style: 'curls', top: '#d8313c', legs: '#4a5f86', scarf: '#efe6d6', feet: [[-0.034, 0.03, 0.05], [0.034, 0.03, 0.05]], hands: [[-0.046, 0.08, 0.04], [0.052, 0.182, 0.03]], look: [-0.35, 0.2], mouth: 'sing' }) } })
  on({ x: 0.57, z: 0.08, ry: -0.95, skin: '#6b4229', hair: '#15100e', style: 'bun', top: '#c9665a', dress: [0.028, '#8a5cff'], scarf: '#f2e8d5', hands: [[-0.012, 0.11, 0.048], [0.012, 0.112, 0.048]], look: [-0.15, 0] })
  on({ x: -0.44, z: 0.13, ry: 0.85, skin: '#e0ab84', hair: '#b9b3a8', top: '#4d6b4a', legs: '#4a4038', hat: 'beanie', hatColor: '#d9713c', hands: [[-0.028, 0.105, 0.058], [0.028, 0.105, 0.058]], look: [-0.12, 0] })
  on({ x: -0.575, z: 0.19, ry: 0.95, s: 1.52, skin: '#d79b72', hair: '#7a4a28', style: 'long', top: '#7f9ccb', legs: '#39485c', scarf: '#d8313c', hands: [[-0.03, 0.112, 0.056], [0.03, 0.112, 0.056]], mouth: 'sing', look: [-0.15, 0] })
  on({ x: -0.37, z: 0.3, ry: 0.95, s: 1.14, skin: '#c98f66', hair: '#3a261a', top: '#ffd447', legs: '#4a5f86', hat: 'beanie', hatColor: '#35a07a', hands: [[-0.048, 0.155, 0.03], [0.048, 0.155, 0.03]], look: [-0.25, 0], mouth: 'sing' })
  on({ x: 0.6, z: 0.36, ry: -2.3, s: 1.58, skin: '#8d5a3a', hair: '#1a1310', top: '#a33b32', legs: '#2f3540', hat: 'straw', hatColor: '#b8935a', hands: [[-0.046, 0.075, 0.012], [0.03, 0.12, 0.055]], look: [-0.2, -0.2] })
  // folding chairs with one friend sitting, a cool box, spare logs in a pile
  const chair = (x: number, z: number, ry: number, c: string) => k.in({ x, y: land(x, z), z, ry }, () => { const m = { color: c, grain: 0.3 }; k.add(faces(0.095, 0.007, 0.085, 'RLTF'), m, { y: 0.066, rx: -0.08 }); k.add(faces(0.095, 0.095, 0.006, 'TFK'), m, { y: 0.08, z: -0.042, rx: -0.2 }); for (const s of [-1, 1]) { k.add(stick([s * 0.048, 0, 0.045], [s * 0.048, 0.1, -0.045], 0.0035, 4), { color: '#aeb6bd', metal: 0.8 }); k.add(stick([s * 0.048, 0, -0.045], [s * 0.048, 0.098, 0.043], 0.0035, 4), { color: '#aeb6bd', metal: 0.8 }); k.add(faces(0.012, 0.005, 0.09, 'RLTF'), { color: '#2c3038' }, { x: s * 0.048, y: 0.1 }) } })
  chair(-0.14, 0.46, 2.85, '#2f9e8f'); chair(0.02, 0.48, -2.95, '#8a5cff'); on({ x: -0.14, z: 0.455, ry: 2.85, hip: 0.052, skin: '#a8714a', hair: '#d8d4cc', style: 'bun', top: '#e2a15b', legs: '#5a4a5f', scarf: '#8fb8a8', feet: [[-0.017, 0.002, 0.046], [0.017, 0.002, 0.046]], hands: [[-0.02, 0.08, 0.05], [0.02, 0.08, 0.05]], look: [-0.2, 0.2] })
  k.in({ x: 0.15, y: land(0.15, 0.5) - 0.003, z: 0.5, ry: -0.3 }, () => { k.add(k.box(0.1, 0.055, 0.065, 0.005), { color: '#2f62b8', grain: 0.1 }); k.add(k.box(0.106, 0.016, 0.07, 0.004), { color: '#eae6da', grain: 0.1 }, { y: 0.054 }) })
  k.in({ x: -0.6, y: land(-0.6, 0.42) - 0.004, z: 0.42, ry: 0.35 }, () => { for (const [y, z] of [[0.016, -0.034], [0.016, 0], [0.016, 0.034], [0.045, -0.017], [0.045, 0.017], [0.073, 0]]) { const d = k.rnd(-0.012, 0.012); k.add(stick([-0.11 + d, y, z], [0.11 + d, y, z], 0.0165, 7), bark()); end([0.11 + d, y, z], [1, 0, 0], 0.0165); end([-0.11 + d, y, z], [-1, 0, 0], 0.0165) } })

  // grass on the slope, reeds and willow scrub by the water
  k.foliage(60, () => { const a = k.rnd(6.28), r = k.rnd(0.4, 0.84), x = Math.sin(a) * r, z = Math.cos(a) * r; return z < -0.4 ? null : [x, z, land(x, z) - 0.004, k.rnd(0.045, 0.085)] }, { kinds: ['tuft'], leaf: ['#5d8a3a', '#6f963f', '#4b7a34', '#83924a'] })
  k.foliage(16, i => { const x = (i < 8 ? -1 : 1) * k.rnd(0.3, 0.74); return [x, -0.44 - k.rnd(0.03), 0.03, k.rnd(0.09, 0.15)] }, { kinds: ['tuft', 'fern', 'bush'], leaf: ['#3f6a35', '#567d3c', '#345c33'] })
}
