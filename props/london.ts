import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Geo, Kit, M, P2, P3 } from '../tools/kit.ts'
// The Trafalgar Square tree: a tall slim Norway spruce, its lights hung straight down like a fountain; still water beside it, a columned front in shadow behind.
export const meta = { r: 0.9, h: 1.36, hot: [{ id: 'tree', label: 'Tree from Norway', p: [-0.16, 0.06, 0], r: 0.32 }, { id: 'fountain', label: 'Fountain', p: [0.5, 0, 0.34], r: 0.27 }] }
const lat = (p: P2[], seg = 8): Geo => { const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg); g.deleteAttribute('uv'); return g }
const rod = (a: P3, b: P3, r0: number, r1 = r0, seg = 5): Geo => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg, 1, true); g.deleteAttribute('uv'); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
const gem = (r: number): Geo => { const g = mergeVertices(new THREE.OctahedronGeometry(r, 0).deleteAttribute('uv').deleteAttribute('normal')); g.computeVertexNormals(); return g }
/** Everything added inside fn moves together: without this each part of a person would sway on its own. */
const asOne = (k: Kit, fn: () => void) => { const n = k.tris.length; fn(); const ph = k.rnd(); for (let i = n; i < k.tris.length; i++) { const t = k.tris[i]; t.phase = ph; if (t.emit < 0.05) t.anim = 6 } }
interface Folk { skin: string; top: string; low: string; hair: string; skirt?: boolean; sit?: boolean; bun?: boolean; hat?: string; shoes?: string; lean?: number; l?: [P3, P3]; r?: [P3, P3]; with?: () => void }
/** A small person, 0.17 tall at s = 1. Arms are given as [elbow, hand]. */
const folk = (k: Kit, x: number, y: number, z: number, ry: number, s: number, o: Folk) => asOne(k, () => k.in({ x, y, z, ry, s }, () => {
  const m = (color: string): M => ({ color, grain: 0.1, vary: 0, anim: 'people' }), sk = m(o.skin), dy = o.sit ? -0.022 : 0
  if (o.skirt && !o.sit) k.add(lat([[0.045, 0.022], [0.037, 0.05], [0.025, 0.08]], 9), m(o.low))
  for (const e of [-1, 1]) {
    if (o.sit) { k.add(rod([e * 0.015, 0.058, -0.004], [e * 0.018, 0.057, 0.05], 0.0165, 0.014), m(o.low)); k.add(rod([e * 0.018, 0.06, 0.047], [e * 0.018, 0.004, 0.052], 0.013, 0.0105), o.skirt ? sk : m(o.low)) } else k.add(rod([e * 0.0155, 0.004, 0], [e * 0.0155, 0.076, 0], 0.0115, 0.0148), o.skirt ? sk : m(o.low))
    k.add(gem(0.0125), m(o.shoes ?? '#2a1c18'), { x: e * (o.sit ? 0.018 : 0.0155), y: 0.006, z: o.sit ? 0.059 : 0.007, sz: 1.55, sy: 0.62 })
  }
  k.in({ y: dy, rx: o.lean ?? 0 }, () => {
    k.add(lat([[0.029, 0.066], [0.033, 0.088], [0.03, 0.117], [0.012, 0.131]], 9), m(o.top)); k.add(k.sphere(0.0232, 9, 7), sk, { y: 0.13 }); if (o.hat) { k.add(lat([[0.0268, -0.004], [0.0262, 0.01], [0.017, 0.022], [0, 0.0275]], 9), m(o.hat), { y: 0.156, rx: -0.12 }) } else k.add(k.dome(0.0268, 1, 9), m(o.hair), { y: 0.1535, z: -0.0015, rx: -0.42 }); if (o.bun) k.add(k.sphere(0.0135, 6, 5), m(o.hair), { y: 0.164, z: -0.018 })
    for (const e of [-1, 1]) { k.add(gem(0.0028), m('#150d0c'), { x: e * 0.0085, y: 0.1555, z: 0.0222 }); const [el, h] = (e < 0 ? o.l : o.r) ?? [[e * 0.046, 0.094, 0.004], [e * 0.041, 0.066, 0.014]] as [P3, P3]; k.add(rod([e * 0.026, 0.119, 0], el, 0.0095, 0.0088), m(o.top)); k.add(rod(el, h, 0.0088, 0.0072), m(o.top)); k.add(gem(0.0098), sk, { x: h[0], y: h[1], z: h[2] }) }
    k.add(gem(0.0038), m('#8e2f34'), { y: 0.1455, z: 0.0218, sx: 1.7, sy: 0.6 }); o.with?.()
  })
}))
export function build(k: Kit) {
  const TX = -0.16, TZ = 0.0, H = 1.33, R = (y: number) => { const t = (y - 0.1) / (H - 0.1); return 0.3 * Math.pow(Math.max(0, 1 - t), 0.78) * (0.82 + 0.3 * Math.sin(Math.min(1, t * 1.9) * 2.2)) + 0.008 }
  const STONE = { color: '#c9c0ae', grain: 0.4, vary: 0.05 }, PALE = { color: '#d8cfbd', grain: 0.35, vary: 0.05 }, IRON = { color: '#20242b', metal: 0.5, grain: 0.1 }
  // ---- the spruce: many thin ragged layers with tips that droop, never quite even
  k.in({ x: TX, z: TZ, rz: 0.012 }, () => {
    k.add(rod([0, 0, 0], [0, 0.5, 0], 0.036, 0.022, 8), { color: '#5a4030', grain: 0.8 })
    const L = 17; for (let t = 0; t < L; t++) {
      const y = 0.115 + Math.pow(t / (L - 1), 0.93) * 1.12, r = R(y) + 0.012, n = Math.max(6, Math.round(15 - t * 0.55)), l: P3[] = [], c: number[] = [], dark = new THREE.Color('#0f3034'), mid = new THREE.Color('#1d5750'), tip = new THREE.Color(k.pick(['#3a8070', '#337567', '#458a74'])), o = k.rnd(6), top: P3 = [0, y + 0.075 + r * 0.42, 0]
      for (let i = 0; i < n; i++) { const P = (q: number, rr: number, yy: number): P3 => { const a = o + ((i + q) / n) * 6.2832; return [Math.sin(a) * rr, yy, Math.cos(a) * rr] }, rr = r * k.rnd(0.82, 1.16), yy = y - 0.02 - k.rnd(0.035), e = P(0.5 + k.rnd(-0.18, 0.18), rr, yy), a = P(0.02, r * 0.55, y + 0.018), b = P(0.98, r * 0.55, y + 0.018), m = P(0.5, r * 0.62, y + 0.05 + r * 0.08)
        for (const [T, C] of [[[top, a, m], [dark, mid, mid]], [[top, m, b], [dark, mid, mid]], [[m, a, e], [mid, mid, tip]], [[m, e, b], [mid, tip, mid]], [[a, b, e], [dark, dark, dark]]] as [P3[], THREE.Color[]][]) { l.push(...T); for (const q of C) c.push(q.r, q.g, q.b) } }
      const g = k.soup(l); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', grain: 0.8, vary: 0.1, anim: 'sway' })
    }
    // white lights in straight strings from tip to foot
    const N = 15; for (let s = 0; s < N; s++) { const a = (s / N) * 6.2832 + 0.12, back = Math.cos(a) < -0.35; let y = H - 0.02 - k.rnd(0.02); while (y > 0.1) { const r = R(y + 0.012) * 0.9 + 0.006; k.add(gem(0.0062), { color: '#fff2d2', emit: 1, anim: k.rnd() < 0.15 ? 'twinkle' : 'none', vary: 0 }, { x: Math.sin(a) * r, y, z: Math.cos(a) * r }); y -= back ? 0.085 : 0.0455 } if (!back) for (const [p, q] of [[0.97, 0.66], [0.66, 0.36], [0.36, 0.08]]) { const Y = (t: number) => 0.1 + (H - 0.12) * t, u = Y(p), v = Y(q), ru = R(u) * 0.9 + 0.004, rv = R(v) * 0.9 + 0.004; k.add(rod([Math.sin(a) * ru, u, Math.cos(a) * ru], [Math.sin(a) * rv, v, Math.cos(a) * rv], 0.0011, 0.0011, 3), { color: '#ffe9bd', emit: 0.28, vary: 0 }) } }
    k.add(gem(0.016), { color: '#fff6e0', emit: 1, vary: 0 }, { y: H + 0.004 })
    for (const [y, a] of [[0.2, 0.2], [0.2, 1.5], [0.2, -1.2], [0.48, 0.7], [0.48, -0.5], [0.78, 0.2], [0.78, -1.3], [1.04, 0.5]] as const) k.lamp(Math.sin(a) * (R(y) + 0.1), y, Math.cos(a) * (R(y) + 0.1), { color: '#ffecc8', power: 0.72, reach: 0.28 }); k.mist(0, 0.65, 0, 0.75, 0.07, '#ffe2ae')
    // round stone foot and low railing
    k.add(lat([[0.4, 0], [0.4, 0.03], [0.385, 0.036], [0.0, 0.036]], 28), PALE); k.add(lat([[0.3, 0.036], [0.27, 0.055], [0, 0.06]], 18), { color: '#4a4a3a', grain: 0.8 }); const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, P = (t: number, y: number): P3 => [Math.sin(t) * 0.365, y, Math.cos(t) * 0.365]; k.add(rod(P(a, 0.034), P(a, 0.115), 0.0042, 0.0036, 4), IRON); if (i % 2 === 0) k.add(gem(0.0075), IRON, { x: P(a, 0)[0], y: 0.119, z: P(a, 0)[2] }); for (const y of [0.056, 0.106]) k.add(rod(P(a, y), P(a + 6.2832 / n, y), 0.0032, 0.0032, 4), IRON) }
  })
  // ---- the fountain: still water that mirrors the lights
  k.in({ x: 0.5, z: 0.34 }, () => {
    const g = lat([[0.275, 0], [0.275, 0.018], [0.258, 0.022], [0.25, 0.075], [0.268, 0.088], [0.27, 0.1], [0.236, 0.1], [0.23, 0.092], [0.228, 0.05]], 30); k.add(g, STONE); const w: P3[] = [], n = 30; for (let i = 0; i < n; i++) { const P = (q: number, r: number): P3 => { const a = (q / n) * 6.2832; return [Math.sin(a) * r, 0.082, Math.cos(a) * r] }; w.push(P(i, 0), P(i, 0.12), P(i + 1, 0.12), P(i, 0.12), P(i, 0.232), P(i + 1, 0.232), P(i, 0.12), P(i + 1, 0.232), P(i + 1, 0.12)) } k.water(k.soup(w), { color: '#12405a', foam: 0 })
    k.add(lat([[0.04, 0.06], [0.03, 0.09], [0.022, 0.15], [0.03, 0.17], [0.085, 0.188], [0.098, 0.202], [0.09, 0.204], [0.05, 0.192], [0, 0.19]], 16), PALE); k.add(lat([[0.014, 0.19], [0.011, 0.225], [0.034, 0.24], [0.03, 0.244], [0, 0.238]], 12), PALE)
    // reflections of the strings, lying on the water towards us
    { const q: P3[] = []; for (let i = 0; i < 8; i++) { const x = -0.19 + i * 0.034, w = 0.0026; let z = -0.17 + Math.abs(i - 3) * 0.012; for (let j = 0; j < 6; j++) { const l = 0.052 - j * 0.004, o = k.rnd(-0.003, 0.003); if (Math.hypot(x, z) < 0.22 && Math.hypot(x, z + l) < 0.22 && !(Math.abs(x) < 0.045 && Math.abs(z) < 0.06)) q.push([x - w + o, 0.083, z + l], [x + w + o, 0.083, z + l], [x + w + o, 0.083, z], [x - w + o, 0.083, z + l], [x + w + o, 0.083, z], [x - w + o, 0.083, z]); z += l + 0.012 } } k.add(k.soup(q), { color: '#ffdf9e', emit: 0.35, vary: 0 }) }
    k.lamp(-0.12, 0.2, 0.05, { color: '#ffe2b0', power: 0.45, reach: 0.22 }); k.lamp(0, 0.2, 0.32, { color: '#ffc27a', power: 0.4, reach: 0.26 })
  })
  // ---- steps, balustrade and the long columned front in shadow
  k.in({ z: -0.44, sx: 0.92 }, () => {
    for (let i = 0; i < 4; i++) k.add(k.box(0.56, 0.024, 0.2 - i * 0.03, 0), PALE, { y: i * 0.024, z: 0.03 - i * 0.015 }); for (const s of [-1, 1]) { k.add(k.box(0.36, 0.09, 0.12, 0), STONE, { x: s * 0.46, z: 0 }); k.add(k.box(0.37, 0.014, 0.05, 0), PALE, { x: s * 0.46, y: 0.142, z: 0.035 }); for (let i = 0; i < 9; i++) k.add(lat([[0.009, 0], [0.013, 0.014], [0.006, 0.034], [0.009, 0.052]], 5), PALE, { x: s * 0.46 + (i - 4) * 0.039, y: 0.09, z: 0.035 }); k.add(k.box(0.05, 0.075, 0.05, 0), STONE, { x: s * 0.29, y: 0.088, z: 0.035 }); k.add(k.sphere(0.024, 9, 7), PALE, { x: s * 0.29, y: 0.163, z: 0.035 }) }
    k.in({ y: 0.09, z: -0.15 }, () => {
      k.add(k.box(1.3, 0.42, 0.1, 0), { ...STONE, color: '#a89f90' }, { z: -0.07 }); k.add(k.box(0.68, 0.026, 0.16, 0), PALE, { z: 0.0 }); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.085; k.add(lat([[0.024, 0], [0.024, 0.012], [0.0185, 0.018], [0.016, 0.345]], 10), PALE, { x, y: 0.026, z: 0.045 }); k.add(k.box(0.046, 0.02, 0.046, 0), PALE, { x, y: 0.37, z: 0.045 }) }
      k.add(k.box(0.7, 0.05, 0.17, 0), PALE, { y: 0.39, z: 0.0 }); k.add(k.extrude([[-0.37, 0], [0.37, 0], [0, 0.12]], 0.16, [[[-0.27, 0.018], [0.27, 0.018], [0, 0.1]]]), PALE, { y: 0.44 }); k.add(k.extrude([[-0.3, 0.01], [0.3, 0.01], [0, 0.108]], 0.13), { ...STONE, color: '#b1a795' }, { y: 0.44 }); k.add(k.box(1.34, 0.03, 0.13, 0), PALE, { y: 0.42, z: -0.065 })
      k.add(lat([[0.1, 0], [0.1, 0.07], [0.107, 0.075], [0.09, 0.12], [0.05, 0.155], [0, 0.168]], 16), { ...STONE, color: '#8f9a9a' }, { y: 0.5, z: -0.06 }); k.add(lat([[0.018, 0], [0.018, 0.03], [0, 0.055]], 8), PALE, { y: 0.665, z: -0.06 })
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if (i < 2) { k.add(k.box(0.07, 0.17, 0.012, 0), { ...STONE, color: '#8d8474' }, { x: s * (0.45 + i * 0.13), y: 0.12, z: -0.02 }) }
      k.add(k.box(0.05, 0.16, 0.006, 0), { color: '#ffb45a', emit: 0.42, vary: 0 }, { x: 0, y: 0.03, z: -0.018 }); for (const x of [-0.24, 0, 0.24]) k.lamp(x, 0.05, 0.12, { color: '#ffb765', power: 0.34, reach: 0.24 })
    })
  })
  // ---- old street lamps, a bench, a few people looking up on the way home
  for (const [x, z] of [[-0.72, 0.22], [0.76, -0.12]] as const) { k.add(lat([[0.024, 0], [0.018, 0.03], [0.009, 0.05], [0.007, 0.36], [0.013, 0.37]], 8), IRON, { x, z }); k.add(k.frustum(0.034, 0.034, 0.054, 0.054, 0.066), { color: '#ffc45a', emit: 0.9, anim: 'flicker' }, { x, y: 0.37, z }); k.add(k.cone(0.047, 0.03, 4), IRON, { x, y: 0.436, z, ry: 0.785 }); k.lamp(x, 0.38, z + 0.09, { color: '#ffbe60', power: 1.0, reach: 0.45 }) }
  k.lamp(-0.3, 0.32, 0.72, { color: '#ffcf96', power: 0.5, reach: 0.4 })
  k.in({ x: 0.058, z: 0.625, ry: -0.16 }, () => { for (let i = 0; i < 3; i++) k.add(k.box(0.24, 0.008, 0.018, 0), { color: '#8a5c38', grain: 0.4 }, { y: 0.07, z: -0.02 + i * 0.022 }); for (const s of [-1, 1]) k.add(k.box(0.012, 0.07, 0.06, 0), IRON, { x: s * 0.095, z: 0 }) })
  folk(k, 0.01, 0, 0.625, Math.PI - 0.3, 1.5, { skin: '#e3b08a', top: '#b23a48', low: '#2a3040', hair: '#6b4426', hat: '#e9e2d4', sit: true, l: [[-0.044, 0.1, 0.02], [-0.018, 0.088, 0.045]], r: [[0.044, 0.1, 0.02], [0.018, 0.088, 0.045]] }); folk(k, 0.105, 0, 0.64, Math.PI - 0.15, 1.5, { skin: '#7a4a2e', top: '#2f6690', low: '#3b2f2a', hair: '#17110f', sit: true })
  folk(k, -0.52, 0, 0.5, 2.55, 1.6, { skin: '#a8714a', top: '#e09f3e', low: '#23303f', hair: '#1d1613', r: [[0.05, 0.128, 0.018], [0.044, 0.166, 0.034]] }); folk(k, -0.4, 0, 0.56, 2.7, 1.1, { skin: '#a8714a', top: '#3a7d5c', low: '#4b4f5a', hair: '#1d1613', hat: '#d9433c', r: [[0.05, 0.13, 0.01], [0.054, 0.176, 0.014]] }); folk(k, -0.62, 0, 0.42, 2.3, 1.55, { skin: '#c98f66', top: '#7a4b8c', low: '#4a2f50', hair: '#2a1a14', skirt: true, bun: true })
}
