import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// San Fernando, Pampanga: a giant lantern on a parked lorry. Every cell is its own little lit box; beside it the team turns the metal drums that make the lights dance.
export const meta = { r: 0.9, h: 1.28, hot: [{ id: 'lantern', label: 'The giant lantern', p: [0, 0.24, 0] as P3, r: 0.5 }, { id: 'drums', label: 'Drums turned by hand to switch the lights', p: [0.7, 0, -0.12] as P3, r: 0.18 }, { id: 'parol', label: 'Paper star lanterns', p: [-0.72, 0.5, 0.2] as P3, r: 0.16 }] }
const SKIN = ['#a8714a', '#b98058', '#8d5a3a', '#c08a5e']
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
/** A puffed five-pointed paper star, brightest in the middle, centred on the origin and facing +z. */
const star = (R: number, deep: number, mid: string, rim: string, inner = 0.42): Geo => {
  const p: number[] = [], c: number[] = [], A = new THREE.Color(mid), B = new THREE.Color(rim), at = (i: number): P3 => { const a = i * 0.62832, r = i % 2 ? R * inner : R; return [Math.sin(a) * r, Math.cos(a) * r, 0] }
  for (let i = 0; i < 10; i++) for (const s of [1, -1]) { const u = at(i), v = at(i + 1), o: P3 = [0, 0, s * deep]; for (const [q, k] of s > 0 ? [[o, A], [v, B], [u, B]] as const : [[o, A], [u, B], [v, B]] as const) { p.push(...q); c.push(k.r, k.g, k.b) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g
}
export function build(k: Kit) {
  // the street
  k.add(new THREE.CircleGeometry(0.9, 28), { color: '#5a5450', grain: 0.6, metal: 0.18 }, { rx: -1.5708, y: 0.004 }); for (let i = 0; i < 26; i++) { const a = k.rnd(6.28), r = k.rnd(0.3, 0.85); k.add(new THREE.CircleGeometry(k.rnd(0.03, 0.08), 6), { color: k.pick(['#4c4744', '#686058', '#544e4a']), grain: 0.6, metal: 0.25 }, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0.0055, rx: -1.5708, sy: 0.6 }) }

  // the lorry: flat bed, painted cab, wooden side boards
  const red = { color: '#2f6fb5', grain: 0.2, metal: 0.2 }, dark = { color: '#23262c', grain: 0.3, metal: 0.3 }
  k.in({ z: -0.05 }, () => {
    k.add(k.box(1.08, 0.028, 0.34, 0), { color: '#7c6048', grain: 0.7 }, { x: 0.02, y: 0.145 }); k.add(k.box(1.12, 0.03, 0.05, 0), dark, { x: -0.06, y: 0.115, z: 0.1 }); k.add(k.box(1.12, 0.03, 0.05, 0), dark, { x: -0.06, y: 0.115, z: -0.1 })
    for (let i = 0; i < 6; i++) k.add(k.box(0.168, 0.045, 0.01, 0), { color: i % 2 ? '#e3b95f' : '#c8443c', grain: 0.4 }, { x: -0.435 + i * 0.182, y: 0.125, z: 0.176 })
    k.add(k.extrude([[-0.14, 0], [0.12, 0], [0.12, 0.27], [-0.05, 0.27], [-0.115, 0.15], [-0.14, 0.14]], 0.3), red, { x: -0.68, y: 0.08 }); k.add(k.extrude([[-0.085, 0.15], [0.07, 0.15], [0.07, 0.24], [-0.045, 0.24]], 0.304), { color: '#26384e', metal: 0.5, grain: 0.05 }, { x: -0.68, y: 0.08 }); k.add(k.box(0.035, 0.03, 0.31, 0), { color: '#c9ced2', metal: 0.8 }, { x: -0.82, y: 0.085 }); k.add(k.box(0.22, 0.01, 0.302, 0), { color: '#e3b95f', grain: 0.2 }, { x: -0.68, y: 0.19 }); for (const z of [-0.11, 0.11]) k.add(k.box(0.008, 0.035, 0.045, 0), { color: '#fff0c8', emit: 0.55 }, { x: -0.822, y: 0.14, z })
    for (const x of [-0.68, 0.24, 0.42]) for (const z of [-0.14, 0.14]) { k.add(k.at(k.cyl(0.062, 0.062, 0.045, 14), { rx: 1.5708 }), { color: '#1c1d21', grain: 0.4 }, { x, y: 0.064, z: z - 0.0225 }); k.add(k.at(k.cyl(0.028, 0.028, 0.05, 8), { rx: 1.5708 }), { color: '#b8bdc2', metal: 0.6 }, { x, y: 0.064, z: z - 0.025 }) }
  })

  // the lantern. Cells sit on a dark scalloped plate; their light runs round like a wheel, slowly
  const CY = 0.735, R = 0.5, DZ = 0.03, N = 16, PI2 = Math.PI * 2
  k.in({ y: CY, z: DZ }, () => {
    const rimPts: P2[] = []; for (let i = 0; i < 32 * 4; i++) { const a = (i / 128) * PI2, r = R - 0.022 + 0.026 * Math.abs(Math.sin(a * 16)); rimPts.push([Math.sin(a) * r, Math.cos(a) * r]) }
    k.add(new THREE.ShapeGeometry(new THREE.Shape(rimPts.map(([x, y]) => new THREE.Vector2(x, y)).reverse())), { color: '#3a1f33', grain: 0.2, vary: 0 })
    const side: P3[] = []; for (let i = 0; i < 64; i++) { const p = rimPts[i * 2], q = rimPts[((i + 1) * 2) % 128]; side.push([p[0], p[1], 0], [q[0], q[1], 0], [q[0] * 0.96, q[1] * 0.96, -0.15], [p[0], p[1], 0], [q[0] * 0.96, q[1] * 0.96, -0.15], [p[0] * 0.96, p[1] * 0.96, -0.15]) } k.add(k.soup(side), { color: '#c9a24a', metal: 0.6, grain: 0.15, vary: 0 })
    // one cell: a shape filled from a pale middle to a strong rim. phase sets when it brightens in the slow wheel
    const cell = (pts: P2[], cx: number, cy: number, a: number, col: string, phase: number, z = 0.012, em = 0.36) => {
      const p: number[] = [], c: number[] = [], E = new THREE.Color(col), M = E.clone().lerp(new THREE.Color('#fff4d8'), 0.55), ca = Math.cos(a), sa = Math.sin(a), T = (x: number, y: number): P3 => [x * ca + y * sa, -x * sa + y * ca, z]
      for (let i = 0; i < pts.length; i++) { const u = pts[i], v = pts[(i + 1) % pts.length]; for (const [q, w] of [[T(cx, cy), M], [T(...u), E], [T(...v), E]] as const) { p.push(...q); c.push(w.r, w.g, w.b) } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0, 1)
      const keep = k.rnd; k.rnd = (() => ((phase % 1) + 1) % 1) as typeof k.rnd; k.add(g, { color: '#ffffff', emit: em, anim: 'beacon', grain: 0, vary: 0 }); k.rnd = keep
    }
    const petal = (r0: number, r1: number, w: number, fat = 0.6): P2[] => [[0, r0], [-w * 0.72, r0 + (r1 - r0) * fat * 0.5], [-w, r0 + (r1 - r0) * fat], [-w * 0.6, r0 + (r1 - r0) * 0.87], [0, r1], [w * 0.6, r0 + (r1 - r0) * 0.87], [w, r0 + (r1 - r0) * fat], [w * 0.72, r0 + (r1 - r0) * fat * 0.5]]
    const disc = (r: number, s: number, n = 8): P2[] => Array.from({ length: n }, (_, i): P2 => [-Math.sin((i / n) * PI2) * s, r + Math.cos((i / n) * PI2) * s]), dia = (r: number, h: number, w: number): P2[] => [[0, r - h], [-w, r], [0, r + h], [w, r]]
    const P = '#ff2d6f', Y = '#ffc52e', G = '#29e07a', B = '#2f8dff', X = '#ff4a26', W = '#ffeccb', V = '#a24bff'
    cell(disc(0, 0.034, 12), 0, 0, 0, Y, 0); for (let i = 0; i < N; i++) {
      const a = (i / N) * PI2, h = a + PI2 / N / 2, s = i / N // s runs once round the wheel
      cell(petal(0.042, 0.115, 0.0165), 0, 0.085, a, i % 2 ? P : Y, s * 2); cell(disc(0.128, 0.0145, 7), 0, 0.128, h, G, s * 2 + 0.2)
      cell(petal(0.125, 0.245, 0.0305), 0, 0.19, a, i % 2 ? X : P, s * 2 + 0.25); cell(petal(0.145, 0.215, 0.0135), 0, 0.185, a, Y, s * 2 + 0.45, 0.016, 0.42); cell(dia(0.193, 0.036, 0.0115), 0, 0.193, h, B, s * 2 + 0.35)
      cell(petal(0.225, 0.345, 0.0285, 0.55), 0, 0.29, h, i % 2 ? G : V, s * 2 + 0.55); cell(dia(0.288, 0.036, 0.0125), 0, 0.288, h, W, s * 2 + 0.7, 0.016, 0.42); cell(disc(0.273, 0.0195, 8), 0, 0.275, a, W, s * 2 + 0.6)
      cell(dia(0.328, 0.04, 0.026), 0, 0.33, a, i % 2 ? Y : X, s * 2 + 0.75)
      for (const o of [-1, 1]) { const b = a + (o * PI2) / N / 4; cell(disc(0.38, 0.0262, 9), 0, 0.381, b, (i * 2 + (o > 0 ? 1 : 0)) % 2 ? P : B, s * 2 + 0.85); cell(petal(0.402, 0.462, 0.0285, 0.5), 0, 0.435, b + PI2 / N / 4, o > 0 ? Y : G, s * 2 + 1.0); cell(dia(0.434, 0.032, 0.0155), 0, 0.43, b, o > 0 ? X : V, s * 2 + 1.1); cell(disc(0.4775, 0.0165, 7), 0, 0.4755, b, W, s * 2 + 1.2, 0.012, 0.5) }
    }
    // the open back: a steel frame with bundles of wire
    const steel = { color: '#8d949b', metal: 0.7, grain: 0.2 }; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI2; k.add(rod([0, 0, -0.14], [Math.sin(a) * 0.47, Math.cos(a) * 0.47, -0.14], 0.006, 4), steel) } for (const r of [0.2, 0.46]) k.add(new THREE.TorusGeometry(r, 0.007, 4, 20), steel, { z: -0.14 })
    for (const s of [-1, 1]) { k.add(rod([s * 0.27, -0.42, -0.02], [s * 0.3, -0.565, 0.07], 0.012, 5), steel); k.add(rod([s * 0.27, -0.36, -0.12], [s * 0.32, -0.565, -0.2], 0.012, 5), steel); k.add(rod([s * 0.3, -0.555, 0.07], [s * 0.32, -0.555, -0.2], 0.01, 5), steel) } k.add(k.box(0.3, 0.09, 0.12, 0), { color: '#6b5440', grain: 0.6 }, { y: -0.565, z: -0.06 })
  })
  // colour washing over the crowd and the road
  for (const [x, y, z, c, p, r] of [[-0.38, 0.62, 0.34, '#ff4a8a', 1.5, 0.55], [0.38, 0.62, 0.34, '#ffb838', 1.5, 0.55], [0, 0.42, 0.42, '#ff8a4a', 1.2, 0.5], [-0.2, 0.3, 0.62, '#ffb04a', 0.8, 0.42], [0.25, 0.3, 0.62, '#5ae0a0', 0.6, 0.42], [-0.55, 0.3, 0.45, '#b06aff', 0.7, 0.42], [0.56, 0.32, 0.42, '#ff5a7a', 0.8, 0.42]] as const) k.lamp(x, y, z, { color: c, power: p, reach: r })

  // the drums: barrels on their sides, foil strips and wires, each with a crank and someone from the team turning it
  const team = '#f2c52e', wire = ['#e0403a', '#3a78d0', '#2fae62', '#f0c040', '#e8e4da']
  ;[[0.63, 0.02, 0.12], [0.67, -0.27, 0.12], [0.62, -0.53, 0.1]].forEach(([x, z, ry], i) => k.in({ x, z, ry }, () => {
    for (const e of [-0.09, 0.09]) { k.add(rod([e, 0, 0.05], [e, 0.13, 0], 0.007, 4), '#6b5440'); k.add(rod([e, 0, -0.05], [e, 0.13, 0], 0.007, 4), '#6b5440') }
    k.add(k.at(k.cyl(0.068, 0.068, 0.16, 14), { rz: 1.5708 }), { color: '#9aa1a8', metal: 0.75, grain: 0.35 }, { x: 0.08, y: 0.13 }); for (const e of [-0.055, 0, 0.055]) k.add(k.at(cyl(0.0695, 0.0695, 0.012, 14), { rz: 1.5708 }), { color: '#d8a03a', metal: 0.6 }, { x: e + 0.006, y: 0.13 }); for (let j = 0; j < 7; j++) k.add(k.box(0.018, 0.004, 0.022, 0), { color: k.pick(['#2a2420', '#3a302a']) }, { x: k.rnd(-0.07, 0.07), y: 0.197, z: k.rnd(-0.01, 0.01), ry: k.rnd(1) })
    k.add(rod([0.08, 0.13, 0], [0.125, 0.13, 0], 0.005, 4), { color: '#8d949b', metal: 0.7 }); k.add(rod([0.125, 0.13, 0], [0.125, 0.16, 0.035], 0.005, 4), { color: '#8d949b', metal: 0.7 }); k.add(rod([0.125, 0.16, 0.035], [0.155, 0.16, 0.035], 0.006, 4), '#b5423a')
    for (let j = 0; j < 4; j++) k.add(k.tube([[-0.06 + j * 0.03, 0.2, 0], [-0.12 - j * 0.01, 0.28 + j * 0.02, -0.02], [-0.3, 0.3 + j * 0.05, -0.04 + 0.03 * j]], 0.0035, 3, true, 6), wire[(i + j) % 5])
    person(k, { x: 0.205, z: 0.0, ry: -1.35, s: 1.62, top: team, low: k.pick(['#2f3f5a', '#3b3f48']), skin: SKIN[i], hands: [[-0.02, 0.11 - i * 0.012, 0.052], [0.03, 0.1, 0.045]] })
  })); k.lamp(0.6, 0.42, 0.12, { color: '#ffc472', power: 0.75, reach: 0.4 }); k.lamp(0.68, 0.42, -0.36, { color: '#ffc472', power: 0.6, reach: 0.38 })

  // little parols on wires at either side, each with two tassels
  const parol = (x: number, y: number, z: number, s: number, c: string, ry: number) => k.in({ x, y, z, ry, s }, () => { const pale = '#' + new THREE.Color(c).lerp(new THREE.Color('#fff0cc'), 0.6).getHexString(); k.add(star(0.085, 0.03, pale, c), { color: '#ffffff', emit: 0.36, anim: 'flicker', vary: 0.04 }); k.add(new THREE.TorusGeometry(0.087, 0.0035, 4, 14), { color: '#ffe0a0', grain: 0.1 }); for (const e of [-1, 1]) { const a = Math.PI - e * 0.62832; const tx = Math.sin(a) * 0.085, ty = Math.cos(a) * 0.085; k.add(k.soup([[tx - 0.004, ty, 0], [tx + 0.004, ty, 0], [tx + 0.013, ty - 0.07, 0.004], [tx - 0.004, ty, 0], [tx + 0.013, ty - 0.07, 0.004], [tx - 0.013, ty - 0.07, 0.004]]), { color: c, emit: 0.16, anim: 'sway' }) } })
  for (const s of [-1, 1]) { const a: P3 = [s * 0.88, 0.9, 0.16], b: P3 = [s * 0.6, 0.97, -0.36]; k.add(rod([a[0], 0, a[2]], a, 0.011, 6), { color: '#a58a55', grain: 0.6 }); k.add(rod([b[0], 0, b[2] + 0.02], [b[0], b[1], b[2]], 0.011, 6), { color: '#a58a55', grain: 0.6 }); k.add(k.tube([a, [(a[0] + b[0]) / 2, 0.88, -0.1], b], 0.003, 3, true, 6), '#1a1a1f'); (s < 0 ? [['#ff2d6f', 0.12, 0.74], ['#ffb52e', 0.78, 0.8]] : [['#29c070', 0.12, 0.74], ['#ff4a5a', 0.78, 0.8]]).forEach(([c, t, y]) => parol(a[0] + (b[0] - a[0]) * (t as number), y as number, a[2] + (b[2] - a[2]) * (t as number), 1.12, c as string, s * -0.35)); k.lamp(s * 0.76, 0.66, 0.18, { color: s < 0 ? '#ff7a9a' : '#ffc060', power: 0.5, reach: 0.34 }) }

  // the crowd looking up: families, a child on shoulders, a few phones
  const cl = ['#e9e4d8', '#3f86b8', '#d9506f', '#2f9a78', '#f08a3c', '#7a5aa8', '#f2d06a'], look: [number, number, number, number][] = [[-0.62, 0.42, 1.62, 0], [-0.5, 0.56, 1.7, 1], [-0.36, 0.6, 1.1, 3], [-0.27, 0.68, 1.62, 0], [0.2, 0.7, 1.66, 1], [0.33, 0.62, 1.2, 3], [0.45, 0.6, 1.72, 0], [0.62, 0.46, 1.6, 2], [0.76, 0.34, 1.18, 3], [0.08, 0.62, 1.14, 0]]
  look.forEach(([x, z, s, m], i) => person(k, { x, z, ry: Math.PI + x * 0.7 + k.rnd(-0.15, 0.15), s, top: cl[i % 7], low: k.pick(['#35506e', '#4b4f5a', '#6a4a3a']), long: i % 2 === 1, hands: m === 1 ? [[-0.014, 0.165, 0.05], [0.016, 0.165, 0.05]] : m === 3 ? [[-0.045, 0.165, 0.02], [0.045, 0.165, 0.02]] : m === 2 ? [[-0.042, 0.072, 0.01], [0.05, 0.16, 0.04]] : [[-0.042, 0.072, 0.01], [0.042, 0.072, 0.01]], more: m === 1 ? [[k.box(0.021, 0.036, 0.004, 0), '#15171d', { y: 0.156, z: 0.054 }]] : [] }))
  person(k, { x: -0.06, z: 0.74, ry: Math.PI, s: 1.72, top: '#c8443c', low: '#35506e', hands: [[-0.032, 0.135, 0.03], [0.032, 0.135, 0.03]] }); person(k, { x: -0.06, z: 0.778, y: 0.2, ry: Math.PI, s: 1.02, top: '#f2d06a', low: '#2f9a78', sit: true, hands: [[-0.05, 0.165, 0.02], [0.05, 0.165, 0.02]] })
  person(k, { x: -0.72, z: 0.55, ry: 2.3, s: 1.55, top: '#2f9a78', low: '#6a4a3a', long: true, hair: '#a8a29a', hands: [[-0.03, 0.1, 0.045], [0.03, 0.1, 0.045]] })
}
