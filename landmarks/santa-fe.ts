import * as THREE from 'three'
import { type Kit, type M, type P3, type P2, mix, smooth, lerp } from '../tools/kit.ts'
import { band, bare, blob, bulb, loft, onGround, pane, rim, rod, soft, win } from './london.ts'

// Adobe terraces of Santa Fe on Christmas Eve, seen from the west with the snowy Sangre de Cristo mountains behind.
// Paper-bag lanterns (farolitos) line every parapet; small pinyon-wood fires burn in the plaza.
export const meta = { viewFrom: 262, height: 4.3, radius: 4.5 }
export const bakeOptions = { fine: 0.42, coarse: 1.7 }
const ADOBE = ['#b8794e', '#c08559', '#ad6e47', '#b98052'], SNOW = '#d3e0ea', BLUE = '#2f8798', WOOD: M = { color: '#6f4a30', grain: 0.7 }

/** A hand-smoothed adobe block: rounded corners, leaning walls, soft parapet with snow lying on it. Base at y. */
function adobe(k: Kit, x: number, z: number, y: number, w: number, h: number, d: number, o: { r?: number; color?: string; snow?: boolean; seg?: number } = {}) {
  const r = Math.min(o.r ?? 0.13, w * 0.4, d * 0.4), sg = o.seg ?? 3, wob = k.rnd(90)
  const ring = (yy: number, inset: number): P3[] => {
    const l: P3[] = [], a = w / 2 - inset, b = d / 2 - inset, q = Math.max(0.02, r - inset * 0.5)
    for (const [sx, sz, st] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= sg; i++) { const t = (st + i / sg) * (Math.PI / 2), px = sx * (a - q) + Math.cos(t) * q, pz = sz * (b - q) + Math.sin(t) * q, e = 0.018 * k.noise(px * 2.2 + wob, yy * 2.6, pz * 2.2); l.push([px + e, yy + (yy > h * 0.9 ? 0.02 * k.noise(px * 3 + wob, pz * 3) : 0), pz + e]) }
    return l
  }
  const col = o.color ?? k.pick(ADOBE), white = o.snow !== false
  const L: [number, number, string][] = [[-0.04, -0.06, col], [h * 0.45, -0.025, col], [h - 0.07, 0.0, col], [h - 0.015, 0.018, col], [h, 0.032, white ? SNOW : col], [h + 0.008, 0.075, white ? SNOW : col], [h - 0.05, 0.1, white ? SNOW : col]]
  const g = loft(L.map(([yy, i]) => ring(yy, i)).reverse()), n = (sg + 1) * 4, c = new Float32Array(g.getAttribute('position').count * 3), tint = new THREE.Color()
  for (let i = 0; i < c.length / 3; i++) { tint.set(L[Math.max(0, L.length - 1 - Math.min(L.length - 1, Math.floor(i / n)))][2]); if (i >= n * L.length) tint.set(i === n * L.length ? (white ? SNOW : col) : col); tint.toArray(c, i * 3) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', grain: 0.42, vary: 0.05 }, { x, y, z })
}
/** Paper bag with a candle in it. */
function bag(k: Kit, x: number, y: number, z: number, s = 1) { k.add(soft(k.frustum(0.05, 0.04, 0.06, 0.046, 0.082)), { color: k.pick(['#ffb347', '#ffbd5c', '#ffa93a']), emit: 0.55, anim: 'flicker', vary: 0.1 }, { x, y, z, ry: k.rnd(-0.4, 0.4), s }) }
const ember = '#ff9f3c'

export function build(k: Kit) {
  k.in({ ry: Math.PI - (250 * Math.PI) / 180 }, () => {   // here +z looks west over the plaza
    const height = (x: number, z: number) => {
      const wob = k.fbm(x * 1.6 + 2, z * 1.6, 4), line = z + 2.75 + 0.22 * k.noise(x * 0.9, 4), t = Math.abs(line) / (line > 0 ? 1.0 : 1.5) + 0.5 * Math.abs(k.noise(x * 3.1, 7 + z * 0.4)) * smooth(0, 0.4, Math.abs(line)), crest = (1.75 + 0.75 * k.noise(x * 0.95 + 1.3, 2.2) + 0.3 * k.noise(x * 2.7, 6.1)) * smooth(3.9, 2.4, Math.abs(x))
      return Math.max(0, Math.pow(Math.max(0, 1 - t), 1.1) * crest * (1 + 0.25 * wob)) + 0.05 + 0.03 * wob
    }
    k.island({ rings: 32, height, grain: 0.6, moss: 0, color: (x, z, y, steep) => {
      const n = 0.5 + 0.5 * k.noise(x * 1.7 + 3, z * 1.7), dust = smooth(0.35, 0.62, n + 0.25 * k.noise(x * 6, z * 6)), path = smooth(0.34, 0.24, Math.abs(x - 0.35 * Math.sin(z * 1.4))) * smooth(0.9, 1.2, z), earth = mix('#8d6547', '#a5795a', n)
      return y > 0.35 ? mix(mix('#4d6b5c', '#6f7f78', n), SNOW, smooth(0.55, 1.25, y + 0.3 * n - 0.18 * steep)) : mix(mix(earth, '#c3d2de', 0.25 + 0.75 * dust), earth, path * 0.85)
    } })

    // the terraces: [x, z, w, h, d]
    const B: [number, number, number, number, number][] = [
      [-1.75, 0.5, 1.4, 0.92, 1.0], [0.0, 0.3, 2.3, 1.2, 1.15], [1.82, 0.45, 1.45, 0.84, 1.05], [-2.62, -0.45, 1.05, 1.3, 1.2], [2.62, -0.5, 1.0, 1.18, 1.2],
      [-1.3, -0.4, 1.45, 1.78, 1.25], [0.25, -0.5, 1.75, 2.22, 1.25], [1.62, -0.5, 1.15, 1.62, 1.2], [-0.62, -0.95, 1.2, 2.86, 1.05], [1.02, -1.0, 0.95, 2.72, 0.95],
    ]
    const at = (x: number, z: number) => B.reduce((m, [a, b, w, h, d]) => (Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2 ? Math.max(m, h) : m), 0)
    for (const [x, z, w, h, d] of B) adobe(k, x, z, 0, w, h, d)
    // twin-stage bell tower
    adobe(k, 0.2, -1.12, 0, 0.78, 3.35, 0.78, { r: 0.11 }); for (const a of [-1, 1]) for (const b of [-1, 1]) adobe(k, 0.2 + a * 0.24, -1.12 + b * 0.24, 3.3, 0.2, 0.5, 0.2, { r: 0.05, snow: false, seg: 2 }); adobe(k, 0.2, -1.12, 3.76, 0.74, 0.2, 0.74, { r: 0.1 }); adobe(k, 0.2, -1.12, 3.92, 0.34, 0.2, 0.34, { r: 0.08 })
    k.add(k.lathe([[0.1, 0], [0.085, 0.03], [0.06, 0.11], [0.03, 0.15], [0, 0.155]], 10), { color: '#b98a45', metal: 0.7, grain: 0.2 }, { x: 0.2, y: 3.5, z: -1.12 }); k.add(rod([-0.04, 3.68, -1.12], [0.44, 3.68, -1.12], 0.018), WOOD); k.lamp(0.2, 3.42, -0.92, { power: 0.75, reach: 0.55, color: ember })

    // rounded buttresses
    for (const [x, z, h] of [[-1.18, 0.98, 0.72], [1.18, 0.95, 0.72], [-2.42, 0.95, 0.55], [2.5, 0.92, 0.5], [-0.75, 0.2, 1.75], [-2.0, 0.16, 1.35]] as P3[]) k.add(soft(k.lathe([[0.17, 0], [0.14, h * 0.5], [0.1, h * 0.85], [0.05, h], [0, h + 0.02]], 9)), { color: '#b8794e', grain: 0.42 }, { x, z, y: h > 1 ? 0.1 : 0, sz: 1.1 })
    // vigas: roof beams sticking out below the parapets
    const vig = (x: number, z: number, w: number, y: number, n: number) => { for (let i = 0; i < n; i++) k.add(band(0.03, 0.033, 0.17 + k.rnd(0.03), 6), { color: k.pick(['#7a5236', '#6a452d', '#865c3c']), grain: 0.7 }, { x: x + ((i + 0.5) / n - 0.5) * w * 0.84, y: y + k.rnd(-0.008, 0.008), z: z - 0.02, rx: Math.PI / 2 }) }
    for (const [x, z, w, h, d] of B) { const n = Math.round(w / 0.19); if (h !== 1.2) vig(x, z + d / 2, w, h - 0.2, n) } vig(0.2, -0.73, 0.7, 3.14, 4); vig(0, 0.875, 2.3, 1.0, 12)
    // windows and doors in deep blue frames
    const glass = (x: number, y: number, z: number, w: number, h: number, ry = 0) => k.in({ x, y, z, ry }, () => { k.add(k.box(w * 1.5, 0.035, 0.05, 0), WOOD, { y: h * 1.02, z: 0.01 }); k.add(pane(k, w * 1.34, h * 1.14, -1), BLUE, { y: -h * 0.07, z: 0.014 }); k.add(pane(k, w, h, -1), { color: k.pick(['#FFC070', '#FFB24A', '#FFD08A']), emit: k.rnd(0.28, 0.5), anim: 'window' }, { z: 0.02 }); for (const [a, b] of [[[0, 0], [0, h]], [[-w / 2, h / 2], [w / 2, h / 2]]] as [P2, P2][]) k.add(rod([a[0], a[1], 0.022], [b[0], b[1], 0.022], 0.006, 3), BLUE) })
    for (const [x, y, z] of [[-2.1, 0.32, 1.02], [-1.6, 0.32, 1.02], [1.55, 0.3, 0.995], [2.12, 0.3, 0.995], [-1.7, 1.2, 0.245], [-1.1, 1.2, 0.245], [-0.35, 1.5, 0.145], [0.28, 1.5, 0.145], [0.85, 1.5, 0.145], [1.5, 1.06, 0.12], [1.92, 1.06, 0.12], [-0.92, 2.28, -0.405], [-0.45, 2.28, -0.405], [1.12, 2.3, -0.51], [-2.75, 0.7, 0.17], [2.72, 0.62, 0.12]] as P3[]) glass(x, y, z, 0.17, 0.23)
    for (const [x, y, z, r] of [[-3.16, 0.55, -0.4, -1], [3.14, 0.5, -0.5, 1], [-2.04, 1.35, -0.5, -1], [2.21, 1.2, -0.5, 1], [-1.24, 2.4, -0.95, -1], [1.51, 2.3, -1.0, 1], [-1.1, 2.0, -1.08, 0]]) if (r) glass(x, y, z, 0.17, 0.23, (r * Math.PI) / 2)
    win(k, 0.2, 2.62, -0.715, 0.17, 0.32, { emit: 0.45, frame: BLUE })

    // covered porch: carved posts and beams, a warm light and strings of red chillies
    k.in({ y: 0.03, z: 1.18 }, () => {
      k.add(k.box(1.86, 0.075, 0.09, 0), WOOD, { y: 0.66 }); k.add(k.box(1.9, 0.04, 0.42, 0), { color: SNOW, grain: 0.3 }, { y: 0.76, z: -0.14 }); for (let i = 0; i < 11; i++) k.add(band(0.022, 0.024, 0.5, 5), WOOD, { x: -0.84 + i * 0.168, y: 0.748, z: -0.36, rx: Math.PI / 2 })
      for (const x of [-0.86, -0.3, 0.3, 0.86]) { k.add(soft(k.cyl(0.036, 0.042, 0.62, 7)), WOOD, { x }); k.add(k.hull([[-0.13, 0.05, -0.035], [0.13, 0.05, -0.035], [-0.13, 0.05, 0.035], [0.13, 0.05, 0.035], [-0.05, 0, -0.035], [0.05, 0, -0.035], [-0.05, 0, 0.035], [0.05, 0, 0.035]]), WOOD, { x, y: 0.61 }) }
      k.add(pane(k, 0.27, 0.5, -1), WOOD, { z: -0.225 }); k.add(pane(k, 0.21, 0.45, -1), { color: '#2f8798', grain: 0.4 }, { z: -0.218 }); win(k, 0, 0.27, -0.222, 0.1, 0.13, { point: -1, emit: 0.5 }); for (const x of [-0.58, 0.58]) glass(x, 0.2, -0.235, 0.17, 0.24)
      for (const x of [-0.72, -0.44, 0.44, 0.72]) for (let i = 0; i < 4; i++) k.add(blob(k, 0.042 - i * 0.006, 0, 0.6), { color: k.pick(['#b3231a', '#c4361f']), grain: 0.3 }, { x, y: 0.57 - i * 0.055, z: 0.07 })
      k.lamp(-0.45, 0.5, -0.1, { power: 0.75, reach: 0.55, color: '#ffae4e' }); k.lamp(0.45, 0.5, -0.1, { power: 0.75, reach: 0.55, color: '#ffae4e' })
    })
    // ladders between the terraces
    const ladder = (a: P3, b: P3) => { for (const s of [-0.055, 0.055]) k.add(rod([a[0] + s, a[1], a[2]], [b[0] + s * 0.85, b[1] + 0.18, b[2] - 0.03], 0.014), WOOD); for (let i = 1; i < 8; i++) { const t = i / 8; k.add(rod([a[0] - 0.06, lerp(a[1], b[1], t), lerp(a[2], b[2], t)], [a[0] + 0.06, lerp(a[1], b[1], t), lerp(a[2], b[2], t)], 0.009, 3), WOOD) } }
    ladder([-1.35, 0.9, 0.52], [-1.35, 1.78, 0.2]); ladder([0.62, 1.2, 0.42], [0.62, 2.22, 0.1]); ladder([2.0, 0.0, 1.25], [2.0, 0.84, 0.95])

    // farolitos along every parapet edge that can be seen
    let count = 0
    const line = (x0: number, z0: number, x1: number, z1: number, y: number, gap = 0.17, own = 0) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / gap)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); if (at(x, z) > y + 0.1 && !own) continue; bag(k, x, y, z); if (count++ % 4 === 1 && k.lamps.length < 100) k.lamp(x, y + 0.07, z + 0.085, { power: 0.4, reach: 0.42, color: ember }) } }
    for (const [x, z, w, h, d] of B) { const a = w / 2 - 0.08, b = d / 2 - 0.055; line(x - a, z + b, x + a, z + b, h); line(x - a, z + b - 0.17, x - a, z - b, h, 0.24); line(x + a, z + b - 0.17, x + a, z - b, h, 0.24) }
    line(-0.1, -0.81, 0.5, -0.81, 3.955, 0.15, 1); line(-0.11, -0.95, -0.11, -1.4, 3.955, 0.2, 1); line(0.51, -0.95, 0.51, -1.4, 3.955, 0.2, 1); line(-0.88, 1.3, 0.88, 1.3, 0.835, 0.16, 1)
    // and along the paths of the plaza
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const z = 1.5 + i * 0.175, x = 0.35 * Math.sin(z * 1.4) + s * (0.32 + 0.02 * i); bag(k, x, height(x, z) - 0.005, z, 1.25); if (i % 3 === 1) k.lamp(x, 0.17, z + 0.06, { power: 0.5, reach: 0.48, color: ember }) }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (0.62 + i * 0.27), z = 1.42 + 0.1 * Math.sin(i); bag(k, x, height(x, z) - 0.005, z, 1.15) }

    // low courtyard walls, beehive ovens, small wood fires
    for (const [x, z, w, d] of [[-2.3, 2.05, 1.0, 0.16], [2.3, 2.05, 1.0, 0.16]]) { adobe(k, x, z, 0.02, w, 0.3, d, { r: 0.07 }); line(x - w / 2 + 0.08, z, x + w / 2 - 0.08, z, 0.33, 0.17, 1) }
    for (const [x, z, s, a] of [[-1.55, 1.85, 1, 0.25], [1.75, 1.72, 0.85, -0.3]]) k.in({ x, z, y: 0.03, s, ry: a }, () => { k.add(k.cyl(0.33, 0.36, 0.08, 14), { color: '#a5795a', grain: 0.6 }); k.add(soft(k.lathe([[0.28, 0.06], [0.3, 0.16], [0.27, 0.3], [0.18, 0.43], [0.07, 0.49], [0, 0.5]], 14)), { color: '#bd8257', grain: 0.45 }); k.add(soft(k.dome(0.17, 0.5, 9)), { color: SNOW, grain: 0.3 }, { y: 0.425 }); k.add(pane(k, 0.2, 0.22, 0), '#3a2418', { y: 0.09, z: 0.3 }); k.add(pane(k, 0.14, 0.16, 0), { color: '#ff8a2c', emit: 0.6, anim: 'flicker' }, { y: 0.1, z: 0.306 }); k.lamp(0, 0.16, 0.44, { power: 0.9, reach: 0.6, color: '#ff8f3a' }) })
    for (const [x, z] of [[-0.98, 2.55], [1.15, 2.5]]) k.in({ x, z, y: 0.05, ry: k.rnd(1) }, () => { for (let i = 0; i < 4; i++) for (const s of [-0.075, 0.075]) k.add(band(0.024, 0.024, 0.24, 6), { color: '#7a4f30', grain: 0.8 }, i % 2 ? { x: -0.12, z: s, y: 0.025 + i * 0.043, rz: -Math.PI / 2 } : { x: s, z: -0.12, y: 0.025 + i * 0.043, rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.add(soft(k.cone(0.045 + (i ? 0 : 0.02), i ? 0.16 : 0.27, 5)), { color: i % 2 ? '#ff7a26' : '#ffb03a', emit: 0.75, anim: 'flicker' }, { x: i ? Math.cos(i * 1.57) * 0.045 : 0, z: i ? Math.sin(i * 1.57) * 0.045 : 0, y: 0.13 }); k.lamp(0, 0.34, 0.05, { power: 1.7, reach: 0.95, color: '#ff9440' }) })

    // floodlights on the big walls: low and warm, the towers stay moonlit
    for (const [x, y, z, p] of [[-1.75, 0.12, 1.42, 1.0], [1.85, 0.12, 1.42, 1.0], [-1.4, 1.05, 0.62, 0.7], [0.0, 1.32, 0.6, 0.9], [1.6, 0.98, 0.5, 0.7], [-0.75, 1.95, 0.0, 0.8], [0.35, 2.36, -0.25, 0.9], [-3.35, 0.2, 0.1, 0.8], [3.35, 0.2, 0.1, 0.8]]) k.lamp(x, y, z, { power: p, reach: 0.75, color: '#ffb765' })

    // neighbours, pinyon and juniper with snow, bare cottonwoods, dry chamisa
    for (const [x, z, w, h, d] of [[-3.35, 0.95, 0.7, 0.48, 0.6], [3.35, 0.95, 0.72, 0.52, 0.6], [-3.1, 1.75, 0.5, 0.36, 0.45], [3.05, 1.72, 0.5, 0.4, 0.45], [-2.2, -1.65, 0.8, 0.8, 0.6], [2.1, -1.75, 0.8, 0.85, 0.6]]) { adobe(k, x, z, 0.02, w, h, d); glass(x, h * 0.35, z + d / 2 + 0.02, 0.13, 0.17); vig(x, z + d / 2, w, h - 0.13, 4); line(x - w / 2 + 0.08, z + d / 2 - 0.05, x + w / 2 - 0.08, z + d / 2 - 0.05, h + 0.02, 0.18, 1) }
    const skirt = (r: number, h: number, n: number) => { const l: P3[] = [], o = k.rnd(6), P = (i: number): P3 => { const a = o + (i / n) * 6.283, q = r * (i % 2 ? 0.66 : k.rnd(0.92, 1.12)); return [Math.cos(a) * q, i % 2 ? 0.03 : -0.05 * r, Math.sin(a) * q] }, p = Array.from({ length: n }, (_, i) => P(i)); for (let i = 0; i < n; i++) l.push([0, h, 0], p[(i + 1) % n], p[i]); return soft(k.soup(l)) }
    const pinyon = (x: number, z: number, s: number, n = 4) => k.in({ x, z, y: onGround(height, x, z) - 0.03, s, ry: k.rnd(6), rz: k.rnd(-0.05, 0.05) }, () => { const c = k.pick(['#2f5a40', '#3a6849', '#29503c']); k.add(rod([0, 0, 0], [0, 0.3, 0], 0.05, 5), '#4a3526'); for (let i = 0; i < n; i++) { const t = i / n, q = lerp(0.46, 0.16, t), y = 0.2 + t * 0.95; k.add(skirt(q, 0.42 - t * 0.12, 14), { color: c, grain: 0.8, anim: 'sway' }, { y }); k.add(skirt(q * 0.72, 0.3 - t * 0.08, 10), { color: SNOW, grain: 0.35, anim: 'sway' }, { y: y + 0.13 }) } })
    for (const [x, z, s] of [[-2.75, 2.45, 0.62], [2.75, 2.5, 0.66], [-3.55, 0.25, 0.6], [3.6, 0.2, 0.6], [-2.2, 2.75, 0.45], [2.05, 2.9, 0.5], [-1.35, 3.25, 0.42], [1.5, 3.3, 0.42], [-3.35, 2.0, 0.4], [3.4, 2.0, 0.42], [-1.6, -2.0, 0.6], [1.5, -2.1, 0.6], [0.1, -2.1, 0.6], [-2.95, -1.5, 0.6], [3.0, -1.5, 0.6]] as P3[]) pinyon(x, z, s)
    for (let i = 0; i < 60; i++) { const x = k.rnd(-3.2, 3.2), z = k.rnd(-3.2, -1.7), y = onGround(height, x, z); if (y > 0.2 && y < 1.4) k.add(skirt(0.1, 0.32, 8), { color: k.pick(['#31593f', '#5a7a72', '#2a4d3a']), grain: 0.8 }, { x, y, z, s: k.rnd(0.7, 1.3) }) }
    bare(k, -2.55, 1.42, 0.03, 0.85, '#FFB24A'); bare(k, 2.62, 1.45, 0.03, 0.85, '#FFB24A'); bare(k, -0.75, 3.2, 0.03, 0.55, '#FFD08A')
    k.foliage(110, () => { const x = k.rnd(-3.6, 3.6), z = k.rnd(1.3, 3.8), p = Math.abs(x - 0.35 * Math.sin(z * 1.4)); return p < 0.55 || Math.hypot(x, z) > 4.0 || k.noise(x * 2.4, z * 2.4 + 5) < 0.02 ? null : [x, z, onGround(height, x, z) - 0.02, k.rnd(0.12, 0.22)] }, { kinds: ['tuft', 'tuft', 'fern', 'bush'], leaf: ['#a08a4e', '#8a7a4a', '#6f7f5a', '#b39a5a'] })
    // smoke and cold air
    k.mist(-0.98, 0.75, 2.5, 0.22, 0.1, '#e8b98a'); k.mist(1.15, 0.72, 2.45, 0.22, 0.1, '#e8b98a'); for (let i = 0; i < 9; i++) k.mist(-3 + i * 0.75, k.rnd(0.9, 1.5), k.rnd(-2.6, -2.0), k.rnd(0.45, 0.7), 0.16, '#c9dcea')
    for (const s of [-1, 1]) bulb(k, s * 0.86, 0.5, 1.26, 0.028, '#FFC070', 1, 'flicker')
    rim(k, 24, 0.2)
  })
}
