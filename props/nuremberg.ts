import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Geo, Kit, M, P2, P3 } from '../tools/kit.ts'
// A fir tree in small warm lights with the Rauschgold angel on its tip; round it the market stalls, shut for Christmas Eve under striped roofs.
export const meta = { r: 0.9, h: 1.4, hot: [{ id: 'angel', label: 'Golden foil angel', p: [0, 0.98, 0], r: 0.22 }, { id: 'tree', label: 'Tree lights', p: [0, 0.1, 0], r: 0.36 }, { id: 'stall', label: 'Closed market stall', p: [0.61, 0, 0.12], r: 0.22 }] }
const lat = (p: P2[], seg = 8): Geo => { const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg); g.deleteAttribute('uv'); return g }
const rod = (a: P3, b: P3, r0: number, r1 = r0, seg = 5): Geo => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg, 1, true); g.deleteAttribute('uv'); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
const gem = (r: number): Geo => { const g = mergeVertices(new THREE.OctahedronGeometry(r, 0).deleteAttribute('uv').deleteAttribute('normal')); g.computeVertexNormals(); return g }
/** Everything added inside fn moves together: without this each part of a person would sway on its own. */
const asOne = (k: Kit, fn: () => void) => { const n = k.tris.length; fn(); const ph = k.rnd(); for (let i = n; i < k.tris.length; i++) { const t = k.tris[i]; t.phase = ph; if (t.emit < 0.05) t.anim = 6 } }
export function build(k: Kit) {
  const both = (fn: (s: number) => void) => { fn(-1); fn(1) }
  // ---- the fir: skirts of drooping boughs, dark inside and lighter at the tips
  const H = 0.98, R = (y: number) => 0.355 * Math.pow(1 - (y - 0.1) / (H - 0.08), 0.86) + 0.012
  k.add(k.box(0.3, 0.035, 0.3, 0.008), { color: '#5a3d28', grain: 0.6 }); k.add(k.box(0.22, 0.03, 0.22, 0.006), { color: '#6b4a30', grain: 0.6 }, { y: 0.035 }); k.add(rod([0, 0.05, 0], [0, 0.4, 0], 0.035, 0.028, 8), { color: '#4a3526', grain: 0.8 })
  for (let t = 0; t < 11; t++) {
    const y = 0.115 + t * 0.076, r = R(y), n = Math.max(7, 15 - t), l: P3[] = [], c: number[] = [], dark = new THREE.Color('#143a2c'), tip = new THREE.Color(k.pick(['#3f8a55', '#357c50', '#489458'])), o = k.rnd(6), top: P3 = [0, y + 0.125 + r * 0.22, 0]
    for (let i = 0; i < n; i++) { const P = (q: number, rr: number, yy: number): P3 => { const a = o + ((i + q) / n) * 6.2832; return [Math.sin(a) * rr, yy, Math.cos(a) * rr] }, rr = r * k.rnd(0.9, 1.12), yy = y - 0.028 - k.rnd(0.02), e: P3 = P(0.5 + k.rnd(-0.1, 0.1), rr, yy), a: P3 = P(0.04, r * 0.66, y + 0.012), b: P3 = P(0.96, r * 0.66, y + 0.012), m: P3 = P(0.5, r * 0.6, y + 0.055)
      for (const [T, C] of [[[top, a, m], [dark, dark, dark]], [[top, m, b], [dark, dark, dark]], [[m, a, e], [dark, tip, tip]], [[m, e, b], [dark, tip, tip]], [[a, b, e], [dark, dark, dark]]] as [P3[], THREE.Color[]][]) { l.push(...T); for (const q of C) c.push(q.r, q.g, q.b) } }
    const g = k.soup(l); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', grain: 0.75, vary: 0.08, anim: 'sway' })
  }
  for (let i = 0; i < 126; i++) { const q = (i + 0.5) / 126, y = 0.08 + 0.86 * (1 - Math.sqrt(1 - q)), a = i * 2.39996 + k.rnd(-0.2, 0.2), r = R(y + 0.03) * k.rnd(0.86, 0.98) - 0.004; k.add(gem(k.rnd(0.0068, 0.009)), { color: '#ffdf9e', emit: 1, anim: i % 4 ? 'none' : 'twinkle', vary: 0 }, { x: Math.sin(a) * r, y: y - 0.008, z: Math.cos(a) * r }) }
  for (const [y, a] of [[0.16, 0.5], [0.16, -0.7], [0.2, 2.4], [0.34, -0.2], [0.36, 1.2], [0.4, -1.5], [0.56, 0.4], [0.6, -0.8], [0.76, 0.2]] as const) k.lamp(Math.sin(a) * (R(y) + 0.09), y + 0.02, Math.cos(a) * (R(y) + 0.09), { color: '#ffd08a', power: 0.62, reach: 0.27 })

  // ---- the angel of pleated gold foil
  k.in({ y: 0.965, z: 0.0 }, () => {
    const GOLD: M = { color: '#ffc02e', metal: 0.72, grain: 0.22, vary: 0.02 }, PALE: M = { color: '#ffd76a', metal: 0.7, grain: 0.2, vary: 0.02 }
    const pleat = (n: number, rings: [number, number, number][]): Geo => { const l: P3[] = [], P = (i: number, [r, y, d]: [number, number, number], hem: boolean): P3 => { const a = (i / (n * 2)) * 6.2832, q = i % 2 ? r + d : r - d; return [Math.sin(a) * q, y - (hem && i % 2 ? 0.012 : 0), Math.cos(a) * q * 0.86] }; for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n * 2; i++) { const a = P(i, rings[j], j === 0), b = P(i + 1, rings[j], j === 0), c = P(i + 1, rings[j + 1], false), d = P(i, rings[j + 1], false); l.push(a, b, c, a, c, d) } return k.soup(l) }
    k.add(pleat(24, [[0.142, 0.012, 0.0085], [0.092, 0.105, 0.0055], [0.03, 0.215, 0.0015]]), GOLD); k.add(pleat(20, [[0.092, 0.11, 0.0065], [0.032, 0.222, 0.0018]]), PALE)
    k.ring(24, 0.131, i => k.add(gem(0.0062), { color: i % 2 ? '#d8263a' : '#fff0c0', metal: 0.5, grain: 0 }, { y: 0.028, z: 0.004 })) // little beads near the hem
    k.add(lat([[0.031, 0.212], [0.036, 0.236], [0.041, 0.262], [0.034, 0.282], [0.013, 0.294]], 12), { color: '#b3202e', grain: 0.12, vary: 0 }, { sz: 0.86 }); k.add(lat([[0.034, 0.21], [0.034, 0.22]], 12), PALE, { sz: 0.9 }); for (let i = 0; i < 4; i++) k.add(gem(0.0048), PALE, { y: 0.23 + i * 0.013, z: 0.033 + i * 0.001 }); k.add(lat([[0.036, 0.281], [0.029, 0.291], [0.016, 0.295]], 14), PALE)
    // raised wings: two folded fans
    both(s => { for (const [R1, z, m, a0, a1, n] of [[0.215, -0.03, GOLD, 0.28, 1.72, 13], [0.135, -0.022, PALE, 0.42, 1.6, 10]] as [number, number, M, number, number, number][]) { const l: P3[] = [], P = (i: number, r: number): P3 => { const a = a0 + ((a1 - a0) * i) / (n * 2); return [s * (0.012 + Math.sin(a) * r), 0.24 + Math.cos(a) * r * 1.02, z + (i % 2 ? 0.011 : -0.011) * (r / R1) - r * 0.12] }; for (let i = 0; i < n * 2; i++) { const e = i % 2 ? [1, 0.955] : [0.955, 1], a = P(i, R1 * e[0] * (1 - 0.1 * Math.abs(i / n - 0.8))), b = P(i + 1, R1 * e[1] * (1 - 0.1 * Math.abs((i + 1) / n - 0.8))), c: P3 = [s * 0.012, 0.24, z]; if (s > 0) l.push(c, b, a); else l.push(c, a, b) } k.add(k.soup(l), m) } })
    // puffed sleeves, arms folded in front, hands
    both(s => { k.add(k.sphere(0.0195, 8, 6), PALE, { x: s * 0.04, y: 0.25, z: 0 }); k.add(rod([s * 0.045, 0.262, 0.002], [s * 0.05, 0.236, 0.03], 0.0125, 0.0105, 6), { color: '#b3202e', grain: 0.12, vary: 0 }); k.add(rod([s * 0.05, 0.236, 0.03], [s * 0.008, 0.243, 0.052], 0.0105, 0.0085, 6), { color: '#b3202e', grain: 0.12, vary: 0 }); k.add(k.sphere(0.0095, 7, 5), '#f0c4a0', { x: s * 0.006, y: 0.2345, z: 0.053 }) })
    // painted face, curls, tall crown
    const SK = { color: '#f2c8a6', grain: 0, vary: 0 }; k.add(k.cyl(0.011, 0.012, 0.014, 8), SK, { y: 0.29 }); k.add(k.sphere(0.038, 14, 10), SK, { y: 0.298, z: 0.003 })
    both(s => { k.add(k.sphere(0.0042, 6, 5), '#1d3550', { x: s * 0.0135, y: 0.3375, z: 0.0375 }); k.add(rod([s * 0.007, 0.35, 0.0375], [s * 0.02, 0.351, 0.034], 0.0011, 0.0011, 3), '#8a5a2a'); k.add(k.sphere(0.0075, 7, 5), { color: '#ee8a7c', grain: 0, vary: 0 }, { x: s * 0.0205, y: 0.3215, z: 0.0295, sz: 0.5 }) }); k.add(k.sphere(0.0038, 6, 4), '#eeb596', { y: 0.329, z: 0.0405 }); k.add(k.tube([[-0.0085, 0.322, 0.036], [0, 0.3182, 0.0382], [0.0085, 0.322, 0.036]], 0.0019, 4, true, 5), '#c5283a')
    const curl = { color: '#eab23a', metal: 0.25, grain: 0.35, vary: 0.12 }; for (let i = 0; i < 28; i++) { const a = 0.95 + (i / 27) * (6.2832 - 1.9), row = i % 3, q = 0.036; k.add(new THREE.IcosahedronGeometry(0.0125, 0), curl, { x: Math.sin(a) * q, y: 0.352 - row * 0.021, z: Math.cos(a) * q * 0.95, rx: k.rnd(3), ry: k.rnd(3) }) } for (let i = 0; i < 6; i++) { const a = -0.85 + i * 0.34; k.add(new THREE.IcosahedronGeometry(0.0095, 0), curl, { x: Math.sin(a) * 0.034, y: 0.366, z: Math.cos(a) * 0.033, ry: k.rnd(3) }) }
    const crown: P3[] = [], n = 9; for (let i = 0; i < n; i++) { const P = (q: number, r: number, y: number): P3 => { const a = ((i + q) / n) * 6.2832; return [Math.sin(a) * r, y, Math.cos(a) * r] }; crown.push(P(0, 0.026, 0.367), P(1, 0.026, 0.367), P(1, 0.0285, 0.388), P(0, 0.026, 0.367), P(1, 0.0285, 0.388), P(0, 0.0285, 0.388), P(0, 0.0285, 0.388), P(1, 0.0285, 0.388), P(0.5, 0.034, 0.424)) } k.add(k.soup(crown), { color: '#ffc62e', metal: 0.85, grain: 0.1, vary: 0 }); k.ring(5, 0.0275, i => k.add(gem(0.0045), { color: i % 2 ? '#1d6ad0' : '#d8263a', metal: 0.4 }, { y: 0.378, z: 0.001 }), -1.4, 1.75)
    // her light, from below
    k.lamp(0, -0.02, 0.26, { color: '#ffc25a', power: 1.35, reach: 0.3 }); both(s => k.lamp(s * 0.24, 0.1, 0.16, { color: '#ffc25a', power: 0.95, reach: 0.25 })); k.lamp(0, 0.33, 0.24, { color: '#ffd9a0', power: 0.75, reach: 0.2 }); k.mist(0, 0.2, -0.05, 0.5, 0.11, '#ffc04a')
  })

  // ---- the closed stalls
  const RED = '#cf2b2d', CREAM = '#f2e8d8', WOOD = ['#7a4f30', '#6d452a', '#86583a']
  const stall = (x: number, z: number, ry: number, i: number) => k.in({ x, z, ry }, () => {
    const w = 0.4, d = 0.23, h = 0.265; k.add(k.box(w, h, d - 0.02, 0), { color: '#5d3b25', grain: 0.5 }); for (let j = 0; j < 8; j++) k.add(k.box(w / 8 - 0.004, 0.1, 0.01, 0), { color: k.pick(WOOD), grain: 0.5, vary: 0.12 }, { x: -w / 2 + (j + 0.5) * (w / 8), z: d / 2 - 0.008 })
    k.add(k.box(w + 0.03, 0.014, 0.05, 0), { color: '#8f6240', grain: 0.4 }, { y: 0.1, z: d / 2 + 0.004 }); for (const e of [-1, 1]) { k.add(k.box(w / 2 - 0.012, 0.125, 0.012, 0), { color: k.pick(WOOD), grain: 0.5, vary: 0.1 }, { x: e * w * 0.25, y: 0.118, z: d / 2 - 0.006 }); for (const y of [0.136, 0.212]) k.add(k.box(w / 2 - 0.03, 0.012, 0.008, 0), { color: '#94663f', grain: 0.4 }, { x: e * w * 0.25, y, z: d / 2 + 0.003 }) } k.add(k.box(0.026, 0.02, 0.012, 0), { color: '#c9a24a', metal: 0.8 }, { y: 0.17, z: d / 2 + 0.006 })
    // striped cloth roof with a scalloped edge
    const A: P3[] = [], B: P3[] = [], n = 10, W = w + 0.07, D = d / 2 + 0.05, y0 = h - 0.012, y1 = h + 0.115; for (let j = 0; j < n; j++) { const a = -W / 2 + (W * j) / n, b = a + W / n, L = j % 2 ? A : B; for (const s of [1, -1]) { const q: P3[] = [[a, y0, s * D], [b, y0, s * D], [b, y1, 0], [a, y1, 0]]; L.push(...(s > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[1], q[0], q[3], q[1], q[3], q[2]])) } L.push([a, y0, D + 0.001], [a + 0.012, y0 - 0.032, D + 0.003], [b, y0, D + 0.001], [a + 0.012, y0 - 0.032, D + 0.003], [b - 0.012, y0 - 0.032, D + 0.003], [b, y0, D + 0.001]) }
    k.add(k.soup(A), { color: RED, grain: 0.14, vary: 0.03 }); k.add(k.soup(B), { color: CREAM, grain: 0.14, vary: 0.03 }); for (const s of [-1, 1]) k.add(k.soup(s > 0 ? [[w / 2, y0, D - 0.03], [w / 2, y0, -D + 0.03], [w / 2, y1 - 0.02, 0]] : [[-w / 2, y0, -D + 0.03], [-w / 2, y0, D - 0.03], [-w / 2, y1 - 0.02, 0]]), { color: '#6d452a', grain: 0.5 })
    // a fir garland left up along the front
    if (i !== 2) k.foliage(9, j => [-w / 2 + 0.02 + j * 0.045, D + 0.008, y0 - 0.012 - 0.012 * Math.sin((j / 8) * 3.14), 0.045], { kinds: ['bush'], leaf: ['#2a6a45', '#357a4c', '#235a3c'] })
  })
  stall(-0.62, 0.13, 0.82, 0); stall(0.62, 0.13, -0.82, 1); stall(0, -0.62, 0, 2); stall(-0.47, -0.42, 0.42, 3); stall(0.47, -0.42, -0.42, 4)
  // two lanterns left burning, crates, a barrel, a broom, people looking up
  k.lantern(-0.38, 0.32, { h: 0.33, power: 0.85 }); k.lantern(0.39, 0.3, { h: 0.33, power: 0.85 }); k.lamp(-0.3, 0.16, 0.6, { power: 0.4, reach: 0.4 }); k.lamp(0.3, 0.16, 0.6, { power: 0.4, reach: 0.4 })
  for (const [x, y, z, ry] of [[0.58, 0, 0.42, 0.3], [0.68, 0, 0.38, -0.2], [0.63, 0.08, 0.4, 0.6]] as const) { k.add(k.box(0.09, 0.075, 0.075, 0), { color: k.pick(['#9a6b42', '#8a5c36']), grain: 0.5 }, { x, y, z, ry }); k.add(k.box(0.094, 0.01, 0.078, 0), '#6a4426', { x, y: y + 0.034, z, ry }) }
  k.add(rod([-0.5, 0.05, 0.33], [-0.55, 0.27, 0.24], 0.0045), '#a87b50'); k.add(k.cone(0.026, 0.07, 7), { color: '#c79a4a', grain: 0.6 }, { x: -0.494, y: 0, z: 0.342 })
  const skin = '#edbf9a'; asOne(k, () => { k.figure(-0.27, 0.6, { ry: 2.85, s: 1.6, coat: '#2f5f8f', legs: '#23262f', skin, hat: '#7c2f38' }) }); asOne(k, () => { k.figure(-0.15, 0.63, { ry: 3.25, s: 1.5, coat: '#a8344a', skirt: true, skin, hat: '#e9e0d0' }) }); asOne(k, () => { k.figure(-0.03, 0.6, { ry: 3.3, s: 1.05, coat: '#e0a030', legs: '#2f3f5a', skin, hat: '#2f8f7a', arms: 'one-up' }) })
}
