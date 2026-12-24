import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Tokyo: the strawberry Christmas cake, as large as a small stage, in a bright bakery case on a wet winter pavement. People carry theirs home very carefully.
export const meta = { r: 0.9, h: 1.16, hot: [{ id: 'cake', label: 'Strawberry Christmas cake', p: [0, 0.2, -0.05] as P3, r: 0.38 }, { id: 'boxes', label: 'Cakes boxed up to go', p: [-0.6, 0, 0.12] as P3, r: 0.14 }] }
const SKIN = ['#e8bd98', '#dfae88', '#e9c4a2', '#d6a27c']
type Part = [Geo, string, Xf?]
const cyl = (a: number, b: number, h: number, n = 6): Geo => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(0, h / 2, 0)
const ball = (r: number, w = 7, h = 5): Geo => new THREE.SphereGeometry(r, w, h)
const turned = (p: P2[], n = 8): Geo => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), n)
const rod = (a: P3, b: P3, r: number, n = 5, r2 = r): Geo => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return new THREE.CylinderGeometry(r2, r, d.length(), n, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
/** Many parts in many colours as one piece, so that a person moves as a whole. */
const paint = (k: Kit, parts: Part[]): Geo => {
  const g = k.merge(parts.map(([a, , t]) => (t ? k.at(a, t) : a))), c: number[] = []
  for (const [a, hex] of parts) { const q = new THREE.Color(hex), n = (a.index ?? a.getAttribute('position')).count; for (let i = 0; i < n; i++) c.push(q.r, q.g, q.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g
}
/** One person, about 0.17 tall at s = 1. sit: cross-legged on the ground. gown: own lower half comes in "more". hands: left, right. */
interface Who { x: number; z: number; y?: number; ry?: number; s?: number; top: string; low?: string; sleeve?: string; skin?: string; hair?: string; long?: boolean; sit?: boolean; gown?: boolean; hands: [P3, P3]; more?: Part[]; still?: boolean }
function person(k: Kit, o: Who) {
  const skin = o.skin ?? k.pick(SKIN), hair = o.hair ?? '#1d1613', low = o.low ?? '#3b2f2a', q: Part[] = []
  if (o.sit) for (const s of [-1, 1]) q.push([rod([s * 0.014, 0.075, 0.002], [s * 0.052, 0.074, 0.03], 0.0135, 6, 0.011), low], [rod([s * 0.052, 0.074, 0.03], [s * -0.004, 0.067, 0.048], 0.011, 6, 0.008), low], [ball(0.011, 5, 3), low, { x: s * 0.052, y: 0.074, z: 0.03 }])
  else if (!o.gown) for (const s of [-1, 1]) q.push([cyl(0.0135, 0.0115, 0.07), low, { x: s * 0.016 }], [ball(0.012, 5, 3), '#2a2220', { x: s * 0.016, y: 0.006, z: 0.005, sz: 1.5, sy: 0.6 }])
  q.push([turned([[0.026, 0.064], [0.0325, 0.08], [0.031, 0.108], [0.024, 0.12], [0.009, 0.129]], 9), o.top], [ball(0.021, 8, 6), skin, { y: 0.148 }], [new THREE.SphereGeometry(0.0226, 8, 4, 0, 6.2832, 0, 1.65), hair, { y: 0.149, z: -0.0025, rx: -0.38 }])
  if (o.long) q.push([ball(0.0165, 6, 4), hair, { y: 0.128, z: -0.014, sy: 1.5, sz: 0.7 }])
  for (const s of [-1, 1]) q.push([ball(0.003, 4, 2), '#120c0a', { x: s * 0.0078, y: 0.1475, z: 0.0195 }])
  o.hands.forEach((h, i) => { const s = i ? 1 : -1, a: P3 = [s * 0.027, 0.114, 0], e: P3 = [(a[0] + h[0]) / 2 + s * 0.007, (a[1] + h[1]) / 2 - 0.005, (a[2] + h[2]) / 2 - 0.005]; q.push([rod(a, e, 0.0095, 5, 0.0085), o.sleeve ?? o.top], [rod(e, h, 0.0085, 5, 0.007), o.sleeve ?? skin], [ball(0.0095, 5, 3), skin, { x: h[0], y: h[1], z: h[2] }]) })
  k.add(paint(k, [...q, ...(o.more ?? [])]), { color: '#ffffff', grain: 0.12, anim: o.still ? 'none' : 'people', vary: 0.04 }, { x: o.x, y: (o.y ?? 0) - (o.sit ? 0.06 * (o.s ?? 1.6) : 0), z: o.z, ry: o.ry ?? 0, s: o.s ?? 1.6 })
}
/** Fairy lights on a sagging wire, cheap in points. */
function lights(k: Kit, a: P3, b: P3, n: number, o: { colors: string[]; sag?: number; size?: number; power?: number; every?: number; reach?: number }) {
  const sag = o.sag ?? 0.03, f = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], r = o.size ?? 0.012
  k.add(k.merge([0, 1, 2, 3].map(i => rod(f(i / 4), f((i + 1) / 4), 0.0028, 3))), '#1a1a1f')
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), c = o.colors[i % o.colors.length]; k.add(ball(r, 5, 3), { color: c, emit: 0.85, anim: 'twinkle' }, { x: p[0], y: p[1] - r, z: p[2] }); if (o.power && i % (o.every ?? 4) === 1) k.lamp(p[0], p[1] - 0.04, p[2] + 0.02, { color: c, power: o.power, reach: o.reach ?? 0.5 }) }
}
/** Winter clothes for person({ gown: true }): a long coat with boots, a scarf, a woolly hat. */
const coat = (c: string, o: { scarf?: string; hat?: string; pom?: string; boots?: string; padded?: boolean; len?: number } = {}): Part[] => {
  const y0 = o.len ?? 0.03, dark = '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString(), q: Part[] = [[turned([[0.041, y0], [0.0405, y0 + 0.012], [0.036, 0.075], [0.035, 0.1], [0.026, 0.12]], 9), c]]
  if (o.padded) for (const y of [0.05, 0.072, 0.093]) q.push([cyl(0.0385 - (y - 0.05) * 0.05, 0.0392 - (y - 0.05) * 0.05, 0.004, 9), dark, { y }]); else q.push([k0(0.004, 0.075), dark, { y: y0 + 0.004, z: 0.0405, rx: -0.07 }])
  for (const s of [-1, 1]) q.push([cyl(0.0135, 0.0125, y0 + 0.012, 6), o.boots ?? '#2a2626', { x: s * 0.0165 }], [ball(0.0135, 5, 3), o.boots ?? '#2a2626', { x: s * 0.0165, y: 0.007, z: 0.006, sz: 1.5, sy: 0.6 }])
  if (o.scarf) q.push([turned([[0.0225, 0], [0.027, 0.008], [0.021, 0.017]], 8), o.scarf, { y: 0.117 }], [k0(0.013, 0.042), o.scarf, { x: 0.012, y: 0.082, z: 0.036, rx: -0.12 }])
  if (o.hat) { q.push([turned([[0.0245, 0], [0.025, 0.007], [0.0215, 0.021], [0.011, 0.03], [0, 0.032]], 9), o.hat, { y: 0.153, z: -0.002, rx: -0.12 }]); if (o.pom) q.push([ball(0.008, 6, 4), o.pom, { y: 0.189, z: -0.006 }]) }
  return q
}
const k0 = (w: number, h: number): Geo => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)
/** A limb that gets thinner along its length, a little knobbly. */
const limb = (k: Kit, pts: P3[], r0: number, r1: number, seg = 7, steps = pts.length * 3): Geo => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, steps, 1, seg), p = g.getAttribute('position'), o = k.rnd(40)
  for (let i = 0; i <= steps; i++) { const c = cv.getPointAt(i / steps), t = i / steps; for (let j = 0; j <= seg; j++) { const n = i * (seg + 1) + j, a = (j % seg) / seg * 6.283, r = (r0 + (r1 - r0) * Math.pow(t, 0.75)) * (1 + 0.28 * k.noise(Math.cos(a) * 1.5 + o, t * 5, Math.sin(a) * 1.5)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r) } }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g
}
export function build(k: Kit) {
  // wet pavement slabs, darker in the joints
  k.add(new THREE.CircleGeometry(0.89, 26), { color: '#23262d', grain: 0.4, metal: 0.4 }, { rx: -1.5708, y: 0.003 })
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * 0.166 + (j % 2 ? 0.083 : 0), z = j * 0.166; if (Math.hypot(x, z) > 0.83) continue; k.add(new THREE.PlaneGeometry(0.157, 0.157), { color: k.pick(['#5d626c', '#6b6f78', '#555a64', '#747780']), grain: 0.45, metal: 0.38, vary: 0.1 }, { x, z, y: 0.009 + k.rnd(0.002), rx: -1.5708 }) }

  // the case: a white cabinet, slim brass frame, a lit canopy
  const CX = 0.46, CZ = 0.41, Z0 = -0.05, BY = 0.2, TY = 0.92, brass = { color: '#c99a4e', metal: 0.85, grain: 0.1 }
  k.in({ z: Z0 }, () => {
    k.add(k.box(CX * 2, 0.17, CZ * 2, 0.01), { color: '#efe9dd', grain: 0.2 }, { y: 0.02 }); k.add(k.box(CX * 2 - 0.06, 0.03, CZ * 2 - 0.05, 0), { color: '#33363c' }); k.add(k.box(CX * 2 + 0.03, 0.02, CZ * 2 + 0.03, 0.005), brass, { y: 0.185 })
    for (let i = 0; i < 4; i++) { k.add(k.box(0.19, 0.105, 0.006, 0), { color: '#dcd2c0', grain: 0.2 }, { x: (i - 1.5) * 0.222, y: 0.05, z: CZ + 0.002 }); k.add(k.box(0.17, 0.085, 0.006, 0), { color: k.pick(['#c8404e', '#c8404e']), grain: 0.15, vary: 0.03 }, { x: (i - 1.5) * 0.222, y: 0.06, z: CZ + 0.005 }) }
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(rod([x * CX, BY, z * CZ], [x * CX, TY, z * CZ], 0.0085, 6), brass); for (const z of [-1, 1]) k.add(rod([-CX, BY + 0.006, z * CZ], [CX, BY + 0.006, z * CZ], 0.007, 5), brass)
    k.add(k.box(CX * 2 + 0.05, 0.03, CZ * 2 + 0.05, 0.006), brass, { y: TY }); k.add(k.box(CX * 2 + 0.02, 0.05, CZ * 2 + 0.02, 0.008), { color: '#efe9dd', grain: 0.2 }, { y: TY + 0.03 })
    for (const z of [-1, 1]) k.add(k.box(CX * 2 - 0.08, 0.014, 0.03, 0), { color: '#fff0d6', emit: 1 }, { y: TY - 0.014, z: z * (CZ - 0.05) }); for (const x of [-1, 1]) k.add(k.box(0.03, 0.014, CZ * 2 - 0.12, 0), { color: '#fff0d6', emit: 1 }, { y: TY - 0.014, x: x * (CX - 0.05) })
    // scalloped awning edge in red and white, with a sprig in the middle
    for (let i = 0; i < 13; i++) { const x = (i - 6) * 0.0745, h = 0.045; k.add(k.soup([[x - 0.037, 0, 0], [x + 0.037, 0, 0], [x + 0.037, -h, 0.012], [x - 0.037, 0, 0], [x + 0.037, -h, 0.012], [x - 0.037, -h, 0.012], [x - 0.037, -h, 0.012], [x + 0.037, -h, 0.012], [x, -h - 0.022, 0.014]].map(([a, b, c]) => [a, -b, c] as P3).map(([a, b, c]) => [a, -b, c] as P3).flatMap((p, q, l) => (q % 3 === 0 ? [l[q], l[q + 2], l[q + 1]] : []))), { color: i % 2 ? '#f1ece0' : '#d8303f', grain: 0.15, vary: 0.02 }, { y: TY + 0.075, z: CZ + 0.014 }) }
    for (const s of [-1, 1]) lights(k, [s * (CX + 0.02), TY + 0.095, CZ + 0.03], [0, TY + 0.095, CZ + 0.03], 9, { colors: ['#FFC861', '#ffe9b0', '#FF3B5C'], sag: 0.016, size: 0.011, power: 0.35, every: 5, reach: 0.35 })
  })

  // the cake. A slice has been taken out, so the layers show
  const R = 0.345, G0 = 0.12, G1 = 1.02, CY = BY + 0.032, h1 = 0.105, m = 0.036, H = h1 * 2 + m + 0.022, cream = { color: '#eee7da', grain: 0.08, vary: 0 }, S = (a: number, r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r]
  k.in({ z: Z0, y: CY }, () => {
    k.add(turned([[0.395, -0.03], [0.408, -0.024], [0.408, -0.016], [0.0, -0.014]], 32), { color: '#c3cbd3', metal: 0.8, grain: 0.05 })
    k.add(new THREE.LatheGeometry([[R, -0.014], [R + 0.003, 0.02], [R, H - 0.02], [R - 0.012, H - 0.004], [R - 0.03, H], [0.0001, H]].map(([r, y]) => new THREE.Vector2(r, y)), 34, G1, 6.28319 - (G1 - G0)), cream)
    for (const [a, sg] of [[G0, 1], [G1, -1]] as const) { const band = (y0: number, y1: number, r0: number, r1: number, c: string, gr: number) => { const l = [S(a, r0, y0), S(a, r1, y0), S(a, r1, y1), S(a, r0, y0), S(a, r1, y1), S(a, r0, y1)]; k.add(k.soup(sg > 0 ? l.flatMap((_, q) => (q % 3 === 0 ? [l[q], l[q + 2], l[q + 1]] : [])) : l), { color: c, grain: gr, vary: 0 }) }
      band(-0.014, h1, 0, R - 0.014, '#f6d898', 0.4); band(h1, h1 + m, 0, R - 0.014, '#f2ebdf', 0.05); band(h1 + m, H - 0.022, 0, R - 0.014, '#f8dda2', 0.4); band(H - 0.022, H, 0, R - 0.014, '#f2ebdf', 0.05); band(-0.014, H, R - 0.014, R - 0.001, '#f2ebdf', 0.05)
      for (let i = 0; i < 5; i++) { const r = 0.05 + i * 0.06, off = sg * -0.004, p = S(a, r, h1 + m / 2), nx = Math.cos(a) * -off * 1, nz = -Math.sin(a) * -off * 1; for (const [s, c, e] of [[1, '#d92b38', 1], [0.62, '#f3a79c', 1.5], [0.3, '#fbe7dc', 2]] as const) k.add(k.at(new THREE.CircleGeometry(0.0225 * s, 9), { sy: 0.78, ry: a + (sg > 0 ? 1.5708 : -1.5708) }), { color: c, grain: 0.1, vary: 0 }, { x: p[0] + nx * e, y: p[1], z: p[2] + nz * e }) }
    }
    // piped swirls, each with a glossy strawberry standing on it
    const swirl = (r: number, h: number): Geo => { const g = turned([[r, 0], [r * 1.04, h * 0.22], [r * 0.86, h * 0.42], [r * 0.8, h * 0.55], [r * 0.5, h * 0.8], [0, h]], 12), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z) + y * 26, f = 1 + 0.13 * Math.cos(a * 6); p.setXYZ(i, x * f, y, z * f) } g.computeVertexNormals(); return g }
    const berry = (s: number): Part[] => [[turned([[0.012, 0], [0.031, 0.01], [0.034, 0.024], [0.024, 0.048], [0.01, 0.066], [0, 0.071]].map(([a, b]) => [a * s, b * s] as P2), 11), '#d8182a'], ...Array.from({ length: 11 }, (_, i): Part => { const t = (i + 0.7) / 11.5, y = 0.012 + 0.048 * t, a = i * 2.4, r = y < 0.024 ? 0.0335 : 0.0345 - (y - 0.024) * 0.58; return [ball(0.0021 * s, 4, 2), '#f3cf6a', { x: Math.sin(a) * r * s, y: y * s, z: Math.cos(a) * r * s, sy: 1.5 }] })]
    const n = 12; for (let i = 0; i < n; i++) { const a = G1 + 0.17 + (i / (n - 1)) * (6.28319 - (G1 - G0) - 0.34), p = S(a, R - 0.062, H - 0.002); k.add(swirl(0.052, 0.042), cream, { x: p[0], y: p[1], z: p[2], ry: k.rnd(6) }); k.add(paint(k, berry(1.12)), { color: '#ffffff', grain: 0.03, metal: 0.16, vary: 0.06 }, { x: p[0], y: p[1] + 0.028, z: p[2], ry: k.rnd(6), rx: k.rnd(-0.1, 0.1) }) }
    for (let i = 0; i < 28; i++) { const a = G1 + 0.05 + (i / 27) * (6.28319 - (G1 - G0) - 0.1); if (Math.cos(a) < -0.45) continue; const p = S(a, R + 0.012, -0.002); k.add(ball(0.021, 7, 4), cream, { x: p[0], y: p[1], z: p[2], sy: 0.85 }) }
    // in the middle: a sugar Santa, holly, and a plain chocolate plaque
    k.in({ x: -0.035, z: -0.03, y: H, ry: 0.15, s: 1.15 }, () => k.add(paint(k, [[turned([[0.034, 0], [0.046, 0.02], [0.04, 0.055], [0.022, 0.075]], 10), '#d6283b'], [cyl(0.0465, 0.0465, 0.009, 10), '#33262a', { y: 0.026 }], [k0(0.014, 0.012), '#e8b84a', { y: 0.0245, z: 0.0472 }], [ball(0.026, 9, 7), '#f0c3a2', { y: 0.09 }], [ball(0.024, 8, 5), '#f4efe6', { y: 0.077, z: 0.013, sy: 1.05 }], [ball(0.005, 5, 3), '#e59a86', { y: 0.09, z: 0.027 }], ...[-1, 1].flatMap((s): Part[] => [[ball(0.0034, 4, 2), '#1a1414', { x: s * 0.009, y: 0.097, z: 0.0235 }], [rod([s * 0.033, 0.058, 0.006], [s * 0.052, 0.034, 0.022], 0.012, 6), '#d6283b'], [ball(0.012, 6, 4), '#f4efe6', { x: s * 0.053, y: 0.032, z: 0.024 }]]), [turned([[0.027, 0], [0.028, 0.008]], 10), '#f4efe6', { y: 0.1 }], [turned([[0.0255, 0], [0.015, 0.028], [0.004, 0.046]], 9), '#d6283b', { y: 0.106, rz: -0.22 }], [ball(0.009, 6, 4), '#f4efe6', { x: 0.012, y: 0.151 }]]), { color: '#ffffff', grain: 0.06, vary: 0 }))
    k.add(k.box(0.125, 0.062, 0.009, 0.003), { color: '#5a2f1c', grain: 0.08, metal: 0.15 }, { x: 0.085, y: H - 0.004, z: 0.075, rx: -0.5, ry: 0.3 }); k.add(k.box(0.11, 0.048, 0.002, 0), { color: '#6f3d25', grain: 0.05, metal: 0.15 }, { x: 0.086, y: H + 0.003, z: 0.0795, rx: -0.5, ry: 0.3 })
    for (const [x, z, a] of [[0.045, -0.03, 0.8], [0.075, -0.055, 2.1]]) { const l: P3[] = [], pr: P2[] = [[0, 0.004], [0.012, 0.018], [0.03, 0.01], [0.042, 0.021], [0.06, 0.009], [0.078, 0]]; for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const A: P3 = [pr[i][0], 0.012, 0], B: P3 = [pr[i + 1][0], 0.012, 0], C: P3 = [pr[i][0], 0.004, e * pr[i][1]], D: P3 = [pr[i + 1][0], 0.004, e * pr[i + 1][1]]; e > 0 ? l.push(A, C, D, A, D, B) : l.push(A, D, C, A, B, D) } k.add(k.soup(l), { color: '#2c7a45', grain: 0.1, metal: 0.12 }, { x, y: H + 0.006, z, ry: a, rz: 0.2, s: 1.15 }) }
    for (const [x, z] of [[0.045, -0.03], [0.058, -0.018], [0.052, -0.042]]) k.add(ball(0.0095, 7, 4), { color: '#e01f33', grain: 0, metal: 0.15 }, { x, y: H + 0.018, z })
  })
  // clean, warm white light in the case, spilling on to the wet street
  for (const [x, z] of [[-0.33, 0.27], [0.33, 0.27], [-0.3, -0.36], [0.3, -0.36]]) k.lamp(x, TY - 0.05, z + 0, { color: '#ffe7c4', power: 1.15, reach: 0.5 }); k.lamp(0.13, 0.42, 0.24, { color: '#ffe3bc', power: 0.75, reach: 0.34 }); k.lamp(0.24, 0.36, 0.4, { color: '#ffe3bc', power: 0.5, reach: 0.34 })
  for (const x of [-0.42, 0, 0.42]) k.lamp(x, 0.3, 0.6, { color: '#ffdcae', power: 0.62, reach: 0.4 }); for (const s of [-1, 1]) k.lamp(s * 0.62, 0.4, 0.0, { color: '#ffdcae', power: 0.6, reach: 0.4 })

  // bare street trees wrapped in tiny gold lights
  for (const s of [-1, 1]) {
    const x = s * 0.7, z = -0.34, bark = { color: '#5c4a3e', grain: 0.8 }, tips: P3[][] = [[[x, 0, z], [x + s * 0.01, 0.35, z], [x + s * 0.03, 0.62, z + 0.02], [x + s * 0.02, 0.92, z]], [[x + s * 0.012, 0.42, z], [x + s * 0.12, 0.66, z + 0.05], [x + s * 0.17, 0.96, z + 0.04]], [[x + s * 0.015, 0.48, z], [x - s * 0.1, 0.72, z + 0.06], [x - s * 0.13, 1.0, z + 0.05]], [[x + s * 0.03, 0.6, z], [x + s * 0.06, 0.82, z - 0.08], [x + s * 0.08, 1.05, z - 0.1]], [[x + s * 0.025, 0.66, z], [x - s * 0.03, 0.9, z + 0.02], [x - s * 0.02, 1.14, z + 0.04]]]
    tips.forEach((p, i) => { k.add(limb(k, p, i ? 0.013 : 0.026, i ? 0.003 : 0.008, 5, p.length * 2), bark); const cv = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), n = i ? 17 : 24; for (let j = 0; j < n; j++) { const q = cv.getPointAt((j + 0.6) / n), a = j * 2.2, r = (i ? 0.014 : 0.03) * (1 - 0.6 * j / n) + 0.004; k.add(ball(0.0085, 4, 2), { color: j % 5 ? '#FFC861' : '#fff0c8', emit: 0.95, anim: 'twinkle' }, { x: q.x + Math.sin(a) * r, y: q.y, z: q.z + Math.cos(a) * r }) } })
    k.add(k.box(0.2, 0.02, 0.2, 0), { color: '#3b4048', metal: 0.4, grain: 0.3 }, { x, z }); k.lamp(x - s * 0.02, 0.3, z + 0.14, { color: '#ffc05a', power: 0.7, reach: 0.4 }); k.lamp(x, 0.85, z + 0.12, { color: '#ffc05a', power: 0.7, reach: 0.4 })
  }

  // white cake boxes tied with red ribbon
  const carton = (w: number, h: number): Part[] => [[k.box(w, h, w, 0), '#f1ece2'], [k.box(w * 0.14, h + 0.0015, w + 0.002, 0), '#d8283a'], [k.box(w + 0.002, h + 0.0015, w * 0.14, 0), '#d8283a'], ...[-1, 1].map((s): Part => [k.at(ball(w * 0.13, 6, 4), { sx: 1.4, sy: 0.55, sz: 0.7 }), '#e63a4a', { x: s * w * 0.15, y: h + w * 0.05, ry: s * 0.4 }])]
  k.in({ x: -0.6, z: 0.12, ry: 0.15 }, () => { k.add(k.box(0.24, 0.09, 0.2, 0.006), { color: '#8a6a4c', grain: 0.5 }); [[-0.055, 0.09, 0.02, 0.1], [0.06, 0.09, -0.02, -0.15], [-0.05, 0.156, 0.01, -0.12], [0.055, 0.156, -0.01, 0.2], [0.0, 0.222, 0.0, 0.35]].forEach(([x, y, z, a]) => k.add(paint(k, carton(0.105, 0.062)), { color: '#ffffff', grain: 0.05, vary: 0.03 }, { x, y, z, ry: a })) })
  // people in winter coats; each cake box is held dead level
  const hold: [P3, P3] = [[-0.028, 0.085, 0.05], [0.028, 0.085, 0.05]], held: Part[] = carton(0.062, 0.034).map(([g, c, t]): Part => [t ? k.at(g, t) : g, c, { y: 0.088, z: 0.066 }])
  person(k, { x: 0.6, z: 0.36, ry: 0.5, s: 1.75, top: '#c8a26a', gown: true, hands: hold, more: [...coat('#c8a26a', { scarf: '#b8323f' }), ...held] })
  person(k, { x: -0.36, z: 0.56, ry: -0.35, s: 1.68, top: '#2f4f7a', gown: true, long: true, hands: hold, more: [...coat('#2f4f7a', { hat: '#e9e4d6', pom: '#e9e4d6', scarf: '#e9e4d6' }), ...held] })
  person(k, { x: -0.2, z: 0.585, ry: 0.35, s: 1.12, top: '#e4525e', gown: true, hands: [[-0.05, 0.15, 0.02], [0.042, 0.075, 0.01]], more: coat('#e4525e', { hat: '#5ac8ff', pom: '#f4efe6' }) })
  person(k, { x: 0.33, z: 0.5, ry: 2.75, s: 1.1, top: '#f0b83c', gown: true, hands: [[-0.026, 0.125, 0.045], [0.026, 0.125, 0.045]], more: coat('#f0b83c', { hat: '#3f7a5c', pom: '#f0b83c' }) })
  person(k, { x: 0.44, z: 0.53, ry: 2.95, s: 1.72, top: '#7a3f58', gown: true, long: true, hands: [[-0.042, 0.075, 0.012], [0.03, 0.1, 0.045]], more: coat('#7a3f58', { scarf: '#d8d2c4' }) })
  person(k, { x: -0.72, z: 0.36, ry: 1.0, s: 1.78, top: '#4a4f5a', gown: true, hands: hold, more: [...coat('#4a4f5a', { scarf: '#4f8f8a' }), ...held] })
}
