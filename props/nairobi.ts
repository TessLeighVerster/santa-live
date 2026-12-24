import * as THREE from 'three'
import type { Kit, M, P2, P3 } from '../tools/kit.ts'
// A painted matatu on Christmas Eve: blue light strips, spray-painted sides, a purple-lit cabin full of people going home, the conductor on the step.
const TURN = 0.36
const at = (x: number, y: number, z: number): P3 => [x * Math.cos(TURN) + z * Math.sin(TURN), y, z * Math.cos(TURN) - x * Math.sin(TURN)] // bus space to prop space
export const meta = {
  r: 0.9, h: 0.65, hot: [
    { id: 'conductor', label: 'Conductor', p: at(-0.31, 0.1, 0.27), r: 0.15 }, { id: 'singer', label: 'Painted singer', p: at(0.55, 0.12, 0.22), r: 0.19 }, { id: 'footballer', label: 'Painted footballer', p: at(0.08, 0.08, 0.22), r: 0.2 },
  ],
}
const BLUE = '#2F7BFF', PINK = '#FF3D81', GOLD = '#FFC233', TEAL = '#1fc4bd', VIOLET = '#6a2fc0', ORANGE = '#ff7a22'
const flat = (pts: P2[]) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))); g.deleteAttribute('uv'); return g }
const oval = (x: number, y: number, a: number, b: number, n = 14, turn = 0): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)] })
/** A brush stroke that can thin out: outline of a ribbon along a line. */
const stroke = (p: P2[], w0: number, w1 = w0): P2[] => {
  const L: P2[] = [], R: P2[] = []
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + ((w1 - w0) * i) / (p.length - 1)) / 2, nx = (-(b[1] - a[1]) / d) * w, ny = ((b[0] - a[0]) / d) * w; L.push([q[0] + nx, q[1] + ny]); R.unshift([q[0] - nx, q[1] - ny]) })
  return [...R.reverse(), ...L.reverse()]
}
interface Pose { skin: string; top: string; legs?: string; hair?: string; l?: [P3, P3]; r?: [P3, P3]; skirt?: boolean; lean?: number }
/** Everything added inside fn moves together: without this each part of a person would sway on its own. */
const asOne = (k: Kit, fn: () => void) => { const n = k.tris.length; fn(); const ph = k.rnd(); for (let i = n; i < k.tris.length; i++) { const t = k.tris[i]; t.phase = ph; if (t.emit < 0.05) t.anim = 6 } }
export function person(k: Kit, x: number, y: number, z: number, ry: number, s: number, o: Pose) {
  const a = 'people' as const, m = (color: string): M => ({ color, grain: 0.1, anim: a, vary: 0 }), top = m(o.top), skin = m(o.skin)
  asOne(k, () => k.in({ x, y, z, ry, s, rz: o.lean ?? 0 }, () => {
    if (o.skirt) k.add(k.lathe([[0.044, 0.012], [0.036, 0.05], [0.026, 0.078]], 9), m(o.legs ?? '#7a2f52')); for (const e of [-1, 1]) { if (!o.skirt) k.add(k.cyl(0.0145, 0.012, 0.075, 6), m(o.legs ?? '#27303f'), { x: e * 0.016 }); k.add(k.box(0.02, 0.012, 0.034, 0), m('#1c1a1c'), { x: e * 0.016, z: 0.006 }) }
    k.add(k.lathe([[0.029, 0.066], [0.033, 0.088], [0.03, 0.117], [0.012, 0.13]], 8), top); k.add(k.sphere(0.0225, 9, 7), skin, { y: 0.1285 }); k.add(k.dome(0.0245, 1, 9), m(o.hair ?? '#17110f'), { y: 0.151, rx: -0.25 })
    for (const [e, q] of [[-1, o.l], [1, o.r]] as const) { const [el, h] = q ?? [[e * 0.046, 0.09, 0.004], [e * 0.043, 0.064, 0.014]] as [P3, P3]; k.add(k.tube([[e * 0.027, 0.118, 0], el, h], 0.0085, 5, true, 5), top); k.add(k.sphere(0.0092, 6, 4), skin, { x: h[0], y: h[1] - 0.009, z: h[2] }) }
  }))
}
export function build(k: Kit) {
  const bus = () => {
    const F = 0.235, body = { color: '#4a2796', grain: 0.12, metal: 0.12, vary: 0 }, dark = { color: '#15141d', grain: 0.2, vary: 0 }, neon = (c = BLUE, e = 0.75): M => ({ color: c, emit: e, vary: 0 })
    const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    const wins = [-0.1, 0.08, 0.26].map(x => rect(x - 0.079, x + 0.079, 0.345, 0.515)), door = rect(-0.4, -0.225, 0.115, 0.525), cab = rect(-0.665, -0.45, 0.345, 0.515)
    const arch = (x: number): P2[] => Array.from({ length: 9 }, (_, i) => { const t = Math.PI - (Math.PI * i) / 8; return [x + Math.cos(t) * 0.105, 0.1 + Math.sin(t) * 0.105] })
    const side: P2[] = [[-0.75, 0.1], ...arch(-0.555), ...arch(0.5), [0.75, 0.1], [0.75, 0.6], [0.72, 0.625], [-0.7, 0.625], [-0.735, 0.55]]
    k.add(k.extrude(side, 0.014, [...wins, door, cab]), body, { z: F - 0.007 }); k.add(k.extrude(side, 0.014, []), body, { z: -F + 0.007 })
    k.add(k.box(1.45, 0.012, 0.45, 0), dark, { y: 0.1 }); k.add(k.box(1.46, 0.02, 0.47, 0.006), { color: '#5a34b0', grain: 0.1, metal: 0.15 }, { y: 0.62, x: 0.01 })
    k.add(k.box(0.014, 0.52, 0.456, 0), { ...body, color: '#b0306f' }, { x: 0.745, y: 0.1 })
    // front: raked windscreen, painted visor, grille, lamps
    k.in({ x: -0.744, ry: -Math.PI / 2 }, () => {
      k.add(k.extrude(rect(-0.23, 0.23, 0.1, 0.625), 0.014, [rect(-0.2, 0.2, 0.315, 0.52)]), { ...body, color: '#7a2fb8' }); k.add(k.box(0.47, 0.045, 0.04, 0.008), dark, { y: 0.09, z: 0.012 }); k.add(k.box(0.24, 0.05, 0.012, 0), { color: '#20202a', metal: 0.6 }, { y: 0.17, z: 0.01 }); for (let i = 0; i < 3; i++) k.add(k.box(0.23, 0.005, 0.01, 0), { color: '#b9c3cf', metal: 0.9 }, { y: 0.18 + i * 0.014, z: 0.016 })
      for (const s of [-1, 1]) { k.add(k.at(k.cyl(0.028, 0.028, 0.012, 10), { rx: Math.PI / 2 }), { color: '#fff0cc', emit: 0.95 }, { x: s * 0.178, y: 0.2, z: 0.006 }); k.add(k.box(0.05, 0.018, 0.01, 0), { color: '#ff9a2e', emit: 0.6 }, { x: s * 0.178, y: 0.145, z: 0.01 }); k.lamp(s * 0.16, 0.18, 0.16, { color: '#ffe2ad', power: 0.7, reach: 0.4 }); k.add(k.tube([[s * 0.225, 0.5, 0], [s * 0.262, 0.52, 0.045], [s * 0.262, 0.47, 0.06]], 0.005, 4, true, 4), dark); k.add(k.box(0.012, 0.07, 0.03, 0), dark, { x: s * 0.262, y: 0.4, z: 0.055 }) }
      const swoop: P2[][] = [[[-0.225, 0.255], [-0.1, 0.24], [0, 0.262], [0.1, 0.24], [0.225, 0.255], [0.225, 0.29], [0.1, 0.272], [0, 0.298], [-0.1, 0.272], [-0.225, 0.29]]]; for (const q of swoop) k.add(flat(q), { color: ORANGE, grain: 0.1 }, { z: 0.009 })
      k.add(k.box(0.44, 0.075, 0.014, 0), { color: PINK, grain: 0.15 }, { y: 0.545, z: 0.012 }); for (let i = 0; i < 7; i++) k.add(flat([[-0.022, 0.55], [0.022, 0.55], [0, 0.585 + (i % 2) * 0.02]]), { color: i % 2 ? GOLD : TEAL }, { x: -0.18 + i * 0.06, z: 0.0205 })
      for (const y of [0.308, 0.522]) k.add(k.box(0.415, 0.008, 0.01, 0), neon(), { y, z: 0.012 }); for (const s of [-1, 1]) k.add(k.box(0.008, 0.21, 0.01, 0), neon(), { x: s * 0.204, y: 0.31, z: 0.012 })
      for (const s of [-1, 1]) k.add(k.bar([s * 0.03, 0.322, 0.012], [s * 0.03 + 0.09, 0.42, 0.012], 0.003, 3), dark) // wipers
    })
    // blue light: roof edge, belt, round the windows and door, under the body
    for (const y of [0.606, 0.327]) { k.add(k.box(1.45, 0.011, 0.01, 0), neon(), { y: y === 0.327 ? 0.53 : y, z: F + 0.003 }) } k.add(k.box(0.92, 0.009, 0.01, 0), neon(), { x: 0.255, y: 0.098, z: F + 0.003 }); k.add(k.box(0.3, 0.009, 0.01, 0), neon(), { x: -0.59, y: 0.098, z: F + 0.001 })
    for (const w of [...wins, cab]) { const x0 = w[0][0], x1 = w[1][0], y0 = w[0][1], y1 = w[2][1]; for (const y of [y0, y1]) k.add(k.box(x1 - x0 + 0.01, 0.007, 0.008, 0), neon(), { x: (x0 + x1) / 2, y: y - 0.0035, z: F + 0.002 }); for (const x of [x0, x1]) k.add(k.box(0.007, y1 - y0, 0.008, 0), neon(), { x, y: y0, z: F + 0.002 }) }
    for (const x of [-0.405, -0.22]) k.add(k.box(0.009, 0.41, 0.01, 0), neon(PINK, 0.65), { x, y: 0.115, z: F + 0.003 })
    for (const [x, z] of [[-0.3, 0.12], [0.1, 0.14], [0.5, 0.12], [0.3, -0.12], [-0.45, -0.1]]) k.lamp(x, 0.055, z, { color: BLUE, power: 1.5, reach: 0.42 }); for (const x of [-0.35, 0.05, 0.45]) k.lamp(x, 0.11, F + 0.13, { color: BLUE, power: 3.2, reach: 0.46 }); k.lamp(0.1, 0.68, F + 0.07, { color: BLUE, power: 0.45, reach: 0.4 })
    // wheels with bright rims
    for (const x of [-0.555, 0.5]) for (const s of [-1, 1]) k.in({ x, y: 0.085, z: s * (F - 0.035), ry: s < 0 ? Math.PI : 0 }, () => { k.add(k.at(k.cyl(0.085, 0.085, 0.06, 16), { rx: Math.PI / 2, z: -0.025 }), { color: '#17171b', grain: 0.5 }); if (s > 0) { k.add(k.torus(0.056, 0.007, 14), { color: PINK, metal: 0.4 }, { z: 0.036 }); k.add(k.at(k.cyl(0.05, 0.05, 0.006, 12), { rx: Math.PI / 2, z: 0.034 }), { color: '#c9d2dc', metal: 0.85 }); for (let i = 0; i < 5; i++) k.add(k.box(0.012, 0.045, 0.008, 0), { color: VIOLET }, { rz: i * 1.257, z: 0.042 }); k.add(k.sphere(0.013, 6, 4), { color: GOLD, metal: 0.8 }, { y: -0.013, z: 0.042 }) } })

    // the cabin: purple ceiling, seats, people with bags on their laps, a screen
    k.add(k.box(1.4, 0.006, 0.42, 0), { color: '#a838ff', emit: 0.42, vary: 0 }, { y: 0.606 }); for (let i = 0; i < 9; i++) k.add(k.box(0.03, 0.004, 0.36, 0), { color: i % 2 ? '#ff6bd0' : '#6ab4ff', emit: 0.7 }, { x: -0.6 + i * 0.15, y: 0.6 })
    k.lamp(-0.28, 0.5, 0.05, { color: '#d06bff', power: 0.8, reach: 0.4 }); k.lamp(0.0, 0.53, 0.17, { color: '#e39bff', power: 1.5, reach: 0.4 }); k.lamp(0.24, 0.53, 0.17, { color: '#ff9ad8', power: 1.5, reach: 0.4 }); k.lamp(-0.58, 0.5, 0.08, { color: '#d06bff', power: 0.5, reach: 0.3 })
    k.add(k.box(1.4, 0.4, 0.006, 0), { color: '#a050d0', grain: 0.1 }, { y: 0.2, z: -F + 0.02 }); k.add(k.box(1.36, 0.02, 0.006, 0), { color: '#c04bff', emit: 0.8, vary: 0 }, { y: 0.485, z: -F + 0.028 }); k.add(k.box(1.36, 0.01, 0.006, 0), { color: PINK, emit: 0.7, vary: 0 }, { y: 0.46, z: -F + 0.028 })
    k.in({ x: -0.235, y: 0.4, z: -0.12, ry: 0.1 }, () => { k.add(k.box(0.17, 0.11, 0.012, 0), dark); k.add(k.box(0.155, 0.095, 0.004, 0), { color: '#3aa8ff', emit: 0.6 }, { y: 0.0075, z: 0.007 }); k.add(flat([[-0.077, 0.01], [0.02, 0.01], [-0.03, 0.07]]), { color: '#ff5aa0', emit: 0.7 }, { z: 0.0095 }); k.add(flat(oval(0.04, 0.066, 0.017, 0.017, 9)), { color: '#ffd76a', emit: 0.9 }, { z: 0.0095 }) })
    const skins = ['#5d3823', '#7a4a2e', '#4a2b1c', '#8a5636', '#6a3f28'], tops = ['#e8a92f', '#d8433f', '#2f8f7a', '#e9dcc4', '#3f74c8', '#d86a9a', '#7fb04a', '#c75a2a', '#8a5ac0', '#e0c25a']
    const rider = (x: number, z: number, i: number, bag: number) => asOne(k, () => k.in({ x, y: 0.3, z, ry: -0.75 + k.rnd(0.9), s: 1.05 }, () => {
      const a = 'people' as const; k.add(k.box(0.07, 0.13, 0.02, 0), { color: '#33265e' }, { y: -0.03, x: 0.02, z: -0.045 }); k.add(k.lathe([[0.044, 0], [0.047, 0.045], [0.036, 0.078], [0.014, 0.092]], 8), { color: tops[i % 10], grain: 0.1, anim: a }); k.add(k.sphere(0.034, 9, 7), { color: skins[i % 5], grain: 0, anim: a }, { y: 0.088 }); k.add(k.dome(0.0365, i % 3 === 0 ? 1.15 : 0.95, 9), { color: i % 4 === 1 ? '#c8402f' : '#16100e', grain: 0.1, anim: a }, { y: 0.121, rx: -0.3 }); if (i % 3 === 0) k.add(k.sphere(0.02, 6, 5), { color: '#16100e', grain: 0.3, anim: a }, { y: 0.145, z: -0.02 })
      if (bag === 1) { k.add(k.box(0.09, 0.075, 0.035, 0.006), { color: k.pick(['#a5572c', '#2f8a8f', '#c23a4a']), grain: 0.4 }, { y: 0.0, z: 0.06 }); k.add(k.torus(0.014, 0.003, 8, Math.PI), dark, { y: 0.075, z: 0.06 }) } else if (bag === 2) { k.add(k.box(0.075, 0.075, 0.035, 0), { color: '#e9e0cc', grain: 0.2 }, { y: 0.0, z: 0.06 }); k.add(k.box(0.077, 0.02, 0.037, 0), { color: '#d13a3a' }, { y: 0.03, z: 0.06 }) }
    }))
    for (let i = 0; i < 5; i++) rider(-0.13 + i * 0.112, 0.145, i, i % 3 === 2 ? 0 : (i % 3) + 1); for (let i = 0; i < 4; i++) rider(-0.09 + i * 0.12, -0.075, i + 5, 0); rider(-0.56, 0.12, 7, 0)
    k.add(k.torus(0.042, 0.006, 12), dark, { x: -0.645, y: 0.36, z: 0.12, ry: Math.PI / 2, rx: 0 })
    // the door: open leaf folded to the front, step, rail
    k.add(k.box(0.012, 0.4, 0.12, 0), { color: '#7a35cc', grain: 0.15 }, { x: -0.405, y: 0.118, z: F + 0.06 }); k.add(k.box(0.006, 0.17, 0.09, 0), { color: '#5a8fd8', metal: 0.5 }, { x: -0.399, y: 0.33, z: F + 0.06 }); k.add(k.box(0.17, 0.016, 0.1, 0), { color: '#b9c3cf', metal: 0.8, grain: 0.2 }, { x: -0.3125, y: 0.085, z: F + 0.04 }); k.add(k.box(0.17, 0.006, 0.008, 0), neon(PINK, 0.8), { x: -0.3125, y: 0.088, z: F + 0.092 }); k.add(k.bar([-0.235, 0.13, F - 0.02], [-0.235, 0.5, F - 0.02], 0.005, 6), { color: '#f0c04a', metal: 0.9 })
    k.lamp(-0.31, 0.44, F + 0.02, { color: '#ffc98a', power: 0.55, reach: 0.34 })

    // ---- the painting, all our own: rays and a singer at the back, a footballer in the middle, wild shapes round both
    const Z = F + 0.0015; let layer = 0; const paint = (p: P2[], color: string, o: { emit?: number } = {}) => k.add(flat(p), { color, grain: 0.14, vary: 0.02, emit: o.emit ?? 0 }, { z: Z + ++layer * 0.00016 })
    const cx = 0.57, cy = 0.36, X0 = 0.36, X1 = 0.744, clipRay = (t: number): P2 => { const c = Math.cos(t), s = Math.sin(t); let d = 9; if (c > 0) d = Math.min(d, (X1 - cx) / c); if (c < 0) d = Math.min(d, (X0 - cx) / c); if (s > 0) d = Math.min(d, (0.524 - cy) / s); if (s < 0) d = Math.min(d, (0.215 - cy) / s); return [cx + c * d, cy + s * d] }
    for (let i = 0; i < 20; i++) paint([[cx, cy], clipRay((i / 20) * 6.2832), clipRay(((i + 1) / 20) * 6.2832)], [ORANGE, GOLD, PINK, GOLD][i % 4])
    paint([[X1, 0.112], [X1, 0.225], [0.36, 0.225], [0.36, 0.112], [0.392, 0.112], ...arch(0.5).map(([x, y]): P2 => [x + (x - 0.5) * 0.06, y + 0.006]), [0.612, 0.112]], TEAL)
    const S = '#7a4327', shade = '#5b2f1b'
    paint(oval(0.585, 0.415, 0.098, 0.098, 18), '#1d1020'); for (let i = 0; i < 11; i++) { const t = -0.5 + i * 0.42; paint(oval(0.585 + Math.cos(t) * 0.093, 0.418 + Math.sin(t) * 0.09, 0.03, 0.03, 9), i % 3 ? '#1d1020' : '#331a44') }
    paint([[0.42, 0.235], [0.455, 0.285], [0.53, 0.315], [0.625, 0.315], [0.69, 0.285], [0.725, 0.235]], '#17a7a0'); paint([[0.53, 0.315], [0.575, 0.262], [0.625, 0.315]], S); paint([[0.548, 0.30], [0.606, 0.30], [0.602, 0.36], [0.552, 0.36]], shade)
    paint(oval(0.575, 0.393, 0.054, 0.068, 18, 0.12), S); paint(oval(0.592, 0.388, 0.03, 0.05, 12, 0.12), '#8f5434')
    for (const e of [-1, 1]) { paint(stroke([[0.566 + e * 0.026 - 0.013, 0.405], [0.566 + e * 0.026, 0.399], [0.566 + e * 0.026 + 0.013, 0.406]], 0.006), '#1a0d12'); paint(stroke([[0.566 + e * 0.027 - 0.015, 0.424], [0.566 + e * 0.027, 0.431], [0.566 + e * 0.027 + 0.014, 0.425]], 0.006, 0.003), '#1a0d12'); paint(oval(0.578 + e * 0.062, 0.355, 0.011, 0.018, 9), GOLD) }
    paint(oval(0.566, 0.383, 0.008, 0.007, 8), shade); paint([[0.545, 0.36], [0.564, 0.366], [0.588, 0.361], [0.576, 0.342], [0.557, 0.342]], '#d4324e'); paint([[0.55, 0.3585], [0.583, 0.3585], [0.567, 0.351]], '#fff3e0')
    paint(stroke([[0.43, 0.25], [0.47, 0.285], [0.512, 0.305]], 0.034, 0.026), S); paint(stroke([[0.485, 0.262], [0.525, 0.325]], 0.017, 0.02), '#20222c'); paint(oval(0.533, 0.338, 0.023, 0.025, 12), '#c6ced8'); paint(oval(0.529, 0.343, 0.011, 0.011, 8), '#f4f7fa'); for (let i = 0; i < 4; i++) paint(oval(0.499 + i * 0.006, 0.286 + i * 0.0095, 0.011, 0.007, 8, 0.5), '#8f5434')
    for (const [x, y, r] of [[0.4, 0.49, 0.022], [0.705, 0.49, 0.016], [0.39, 0.4, 0.013], [0.715, 0.33, 0.012]]) paint(Array.from({ length: 10 }, (_, i): P2 => { const t = (i / 10) * 6.283 + 1.57, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(t) * q, y + Math.sin(t) * q] }), '#fff1c8')
    // the footballer's panel
    paint([[-0.2, 0.112], [0.35, 0.112], [0.35, 0.334], [-0.2, 0.334]], '#1b7fd0'); paint([[-0.2, 0.112], [0.35, 0.112], [0.35, 0.15], [0.2, 0.162], [0.02, 0.146], [-0.2, 0.166]], '#36b36a')
    paint([[-0.2, 0.334], [-0.2, 0.25], [-0.09, 0.3], [-0.12, 0.235], [0.03, 0.315], [0.0, 0.334]], VIOLET); paint([[-0.2, 0.232], [-0.13, 0.215], [-0.15, 0.245], [-0.06, 0.262], [-0.2, 0.262]], PINK); paint([[0.35, 0.334], [0.35, 0.21], [0.29, 0.255], [0.31, 0.28], [0.22, 0.29], [0.24, 0.334]], ORANGE); paint([[0.35, 0.2], [0.35, 0.165], [0.27, 0.215], [0.3, 0.226]], GOLD)
    const Fk = '#6a3b22'; paint(stroke([[0.03, 0.29], [0.115, 0.312], [0.16, 0.29]], 0.02, 0.014), Fk); paint(stroke([[0.02, 0.28], [-0.04, 0.245], [-0.065, 0.278]], 0.021, 0.014), Fk) // arms flung out
    paint(stroke([[0.05, 0.205], [0.12, 0.175], [0.135, 0.128]], 0.036, 0.02), Fk); paint(stroke([[0.126, 0.158], [0.137, 0.125]], 0.026, 0.024), '#f2ead8'); paint([[0.122, 0.118], [0.17, 0.118], [0.165, 0.131], [0.13, 0.134]], '#ffde59') // standing leg
    paint(stroke([[0.035, 0.2], [-0.055, 0.205], [-0.13, 0.178]], 0.038, 0.02), Fk); paint(stroke([[-0.095, 0.192], [-0.135, 0.177]], 0.027, 0.024), '#f2ead8'); paint([[-0.13, 0.19], [-0.142, 0.165], [-0.178, 0.17], [-0.175, 0.186]], '#ffde59') // kicking leg
    paint([[0.0, 0.29], [0.062, 0.306], [0.082, 0.216], [0.018, 0.206]], '#ffd23a'); paint([[0.022, 0.294], [0.04, 0.299], [0.058, 0.212], [0.04, 0.209]], '#e8402f'); paint([[0.014, 0.216], [0.086, 0.226], [0.092, 0.186], [0.05, 0.182], [-0.012, 0.184], [-0.01, 0.216]], '#f5f0e2')
    paint(oval(0.032, 0.316, 0.0195, 0.0225, 12, 0.2), Fk); paint([[0.014, 0.323], [0.02, 0.339], [0.042, 0.341], [0.054, 0.325], [0.05, 0.315], [0.034, 0.327]], '#170d12')
    paint(oval(-0.168, 0.205, 0.0255, 0.0255, 12), '#fbf7ec'); paint(oval(-0.168, 0.205, 0.009, 0.009, 5), '#1b1b25'); for (let i = 0; i < 5; i++) { const t = i * 1.257 + 0.6; paint(oval(-0.168 + Math.cos(t) * 0.021, 0.205 + Math.sin(t) * 0.021, 0.005, 0.005, 5), '#1b1b25') }
    // wild shapes at the front and along the roof line
    paint([[-0.44, 0.112], [-0.44, 0.334], [-0.744, 0.334], [-0.744, 0.112], ...arch(-0.555).map(([x, y]): P2 => [x + (x + 0.555) * 0.05, y + 0.006]).filter((_, i) => i >= 0)], '#8a35d8')
    paint([[-0.44, 0.334], [-0.44, 0.26], [-0.5, 0.29], [-0.52, 0.235], [-0.6, 0.3], [-0.62, 0.225], [-0.7, 0.262], [-0.744, 0.215], [-0.744, 0.3], [-0.68, 0.334]], ORANGE); paint([[-0.46, 0.334], [-0.51, 0.31], [-0.55, 0.334]], GOLD); paint([[-0.744, 0.334], [-0.744, 0.29], [-0.69, 0.322], [-0.65, 0.29], [-0.63, 0.334]], TEAL)
    for (let i = 0; i < 24; i++) { const x = -0.715 + i * 0.0615; paint(i % 2 ? [[x, 0.548], [x + 0.05, 0.548], [x + 0.03, 0.596]] : [[x, 0.596], [x + 0.052, 0.596], [x + 0.026, 0.55]], [PINK, TEAL, ORANGE, GOLD][i % 4]) }
    for (const x of [-0.1, 0.24, 0.56]) k.lamp(x, 0.26, F + 0.3, { color: '#ffe0b8', power: 1.05, reach: 0.4 })
    k.add(k.box(0.03, 0.05, 0.012, 0), { color: '#ff3a30', emit: 0.8 }, { x: 0.74, y: 0.26, z: F + 0.001 })
    // the conductor on the step, calling out
    person(k, -0.3, 0.1, F + 0.055, 0.35, 1.72, { skin: '#6b4028', top: '#7c1f33', legs: '#2a2f40', l: [[-0.06, 0.135, 0.012], [-0.05, 0.178, -0.004]], r: [[0.062, 0.115, 0.02], [0.092, 0.142, 0.03]], lean: -0.1 })
  }
  k.in({ ry: TURN }, bus)
  // travellers with their bags beside the door
  const bag = (x: number, z: number, w: number, h: number, c: string, ry = 0) => k.in({ x, z, ry }, () => { k.add(k.box(w, h, w * 0.45, 0.008), { color: c, grain: 0.35 }, { y: 0.008 }); for (const s of [-1, 1]) k.add(k.box(0.008, h, w * 0.46, 0), { color: '#2a2024' }, { x: s * w * 0.28, y: 0.009 }); k.add(k.torus(0.02, 0.004, 8, Math.PI), { color: '#2a2024' }, { y: h + 0.006 }) })
  person(k, -0.36, 0, 0.72, 2.7, 1.62, { skin: '#7a4a2e', top: '#f0b52e', legs: '#c2344f', skirt: true, hair: '#c2344f', r: [[0.05, 0.12, 0.02], [0.062, 0.168, 0.02]] })
  person(k, -0.53, 0, 0.67, 2.5, 1.12, { skin: '#8a5636', top: '#2fa7a0', legs: '#30405c', l: [[-0.05, 0.13, 0.01], [-0.052, 0.175, 0.01]] })
  person(k, 0.47, 0, 0.6, -1.9, 1.7, { skin: '#5d3823', top: '#e9e2d2', legs: '#3a4664', l: [[-0.052, 0.09, 0.006], [-0.058, 0.066, 0.012]] }); bag(0.44, 0.71, 0.12, 0.09, '#b5502c', 0.15); bag(0.61, 0.6, 0.1, 0.14, '#2a8f98', -0.3)
}
