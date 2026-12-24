import * as THREE from 'three'
import type { Geo, Kit, P2, P3, Xf } from '../tools/kit.ts'
// Kiritimati: a dance group under a glowing thatched maneaba. Singers beat one big plywood box together, dancers stretch their arms like seabirds' wings.
export const meta = { r: 0.9, h: 1.09, hot: [{ id: 'drum', label: 'The big box drum', p: [0, 0, 0.42] as P3, r: 0.17 }, { id: 'dancers', label: 'Dancers with arms like wings', p: [0, 0, 0.04] as P3, r: 0.17 }] }
const SKIN = ['#8d5a3a', '#9c6643', '#7b4c30', '#a8714a']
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
const crown = (): Part[] => [[new THREE.TorusGeometry(0.0215, 0.005, 4, 9), '#3f7d3a', { y: 0.161, rx: 1.45 }], ...Array.from({ length: 7 }, (_, i): Part => [ball(0.0066, 4, 2), ['#f2ead8', '#f4c33a', '#e8506a'][i % 3], { x: Math.sin(i * 0.62 - 1.86) * 0.0245, y: 0.162, z: Math.cos(i * 0.62 - 1.86) * 0.0245 }])]
const shells = (): Part => [new THREE.TorusGeometry(0.0205, 0.0036, 4, 9), '#f0e8d8', { y: 0.119, z: 0.007, rx: 1.3 }]
/** A woven mat: small squares in two straw colours. */
const weave = (w: number, d: number, nx: number, nz: number, a: string, b: string, edge: string): Geo => {
  const p: number[] = [], c: number[] = [], n: number[] = []
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = (i / nx - 0.5) * w, x1 = ((i + 1) / nx - 0.5) * w, z0 = (j / nz - 0.5) * d, z1 = ((j + 1) / nz - 0.5) * d, q = new THREE.Color(j === 0 || j === nz - 1 ? edge : (i + j) % 2 ? a : b)
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { p.push(x, 0, z); n.push(0, 1, 0); c.push(q.r, q.g, q.b) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g
}

export function build(k: Kit) {
  const EX = 0.76, EZ = 0.47, EY = 0.52, RX = 0.36, RY = 1.03 // eaves and ridge
  // coral sand floor with a low kerb of coral stones
  k.add(turned([[0.9, -0.03], [0.87, 0.008], [0.78, 0.014], [0.4, 0.016], [0, 0.016]], 24), { color: '#cbbd9d', grain: 0.6 }, { sz: 0.82 })
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + k.rnd(0.12); if (Math.cos(a) > 0.55) continue; k.add(k.box(k.rnd(0.05, 0.08), k.rnd(0.025, 0.045), 0.05, 0), { color: k.pick(['#cfc7b4', '#b9b2a2', '#ded6c4']), grain: 0.9, moss: 0.15 }, { x: Math.sin(a) * 0.8, z: Math.cos(a) * 0.52, ry: a + k.rnd(-0.3, 0.3) }) }
  k.add(weave(1.06, 0.46, 11, 5, '#c9a566', '#a9814a', '#8a3f34'), { color: '#ffffff', grain: 0.35, vary: 0 }, { y: 0.021, z: -0.03, ry: 0.02 })
  k.add(weave(0.68, 0.44, 11, 7, '#d4b477', '#b48d52', '#2f7f74'), { color: '#ffffff', grain: 0.35, vary: 0 }, { y: 0.026, z: 0.42, ry: -0.03 })

  // posts, wall plates and rafters
  const post = { color: '#8f7355', grain: 0.8 }, pole = { color: '#7a5b3c', grain: 0.6 }
  for (const x of [-0.66, -0.24, 0.24, 0.66]) for (const z of [-0.39, 0.39]) { if (Math.abs(x) < 0.5 && z > 0) continue; k.add(cyl(0.026, 0.034, EY + 0.03, 9), post, { x, z, rz: k.rnd(-0.03, 0.03) }); k.add(k.box(0.09, 0.03, 0.09, 0), { color: '#cfc7b4', grain: 0.9 }, { x, z, y: 0.004 }) }
  for (const z of [-0.39, 0.39]) k.add(rod([-0.74, EY + 0.03, z], [0.74, EY + 0.03, z], 0.02, 6), pole)
  for (const x of [-0.66, 0.66]) k.add(rod([x, EY + 0.045, -0.44], [x, EY + 0.045, 0.44], 0.018, 6), pole)
  for (let i = 0; i < 7; i++) { const t = i / 3 - 1; k.add(rod([t * RX, RY - 0.05, 0], [t * (EX - 0.05), EY + 0.02, -(EZ - 0.03)], 0.009, 4), pole) }

  // thatch: an inner skin that catches the bulbs, and ragged overlapping courses outside
  const c = (x: number, z: number): P3 => [x * EX, EY, z * EZ], L: P3 = [-RX, RY, 0], R: P3 = [RX, RY, 0]
  const slopes: [P3, P3, P3, P3][] = [[c(-1, 1), c(1, 1), R, L], [c(1, -1), c(-1, -1), L, R], [c(1, 1), c(1, -1), R, R], [c(-1, -1), c(-1, 1), L, L]]
  const mixP = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  slopes.forEach(([A, B, C, D], side) => {
    const at = (u: number, v: number, lift: number): P3 => { const p = mixP(mixP(A, B, u), mixP(D, C, u), v), n = side < 2 ? [0, 0.62, side ? -0.78 : 0.78] : [side === 2 ? 0.85 : -0.85, 0.52, 0]; return [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift] }
    const inq: P3[] = [], f = (a: number, b: number): P3 => { const p = at(a / 6, b / 4, 0); return [p[0] * 0.965, p[1] - 0.03, p[2] * 0.955] }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) inq.push(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i, j), f(i + 1, j + 1), f(i + 1, j))
    k.add(k.soup(inq), { color: '#c4965a', grain: 0.7, vary: 0 })
    const front = side === 0, rows = side === 1 ? 5 : 8, wide = front ? 22 : side === 1 ? 10 : 10
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows - 0.04, top = Math.min(1, (j + 1.25) / rows), n = Math.max(3, Math.round(wide * (1 - (side < 2 ? 0.5 : 0.95) * (j / rows)))), tone = k.pick(['#9c7a4e', '#8b6d46', '#a88659'])
      for (let i = 0; i < n; i++) {
        const u0 = (i - 0.04) / n, u1 = (i + 1.04) / n, v = v0 + k.rnd(-0.035, 0.02), lift = 0.02 + k.rnd(0.014), P = at(u0, v, lift), Q = at(u1, v, lift), T = at(u1, top, 0.004), S = at(u0, top, 0.004)
        k.add(k.soup([P, Q, T, P, T, S]), { color: k.rnd() < 0.7 ? tone : k.pick(['#7a6040', '#b8935f', '#8d7756']), grain: 0.85, vary: 0.16 })
        // chinks: the light inside finds its way out under the courses
        if (side !== 1 && j > 0 && k.rnd() < 0.2) k.add(k.soup([at(u0 + 0.05 / n, v + 0.004, lift - 0.005), at(u0 + 0.45 / n, v - 0.0085, lift - 0.005), at(u1 - 0.05 / n, v + 0.004, lift - 0.005)]), { color: '#d98530', emit: 0.3, anim: 'flicker', vary: 0.2 })
      }
    }
    const fr: P3[] = [], m = side === 1 ? 20 : wide * 3; for (let i = 0; i < m; i++) { const u = (i + k.rnd()) / m; fr.push(at(u + 0.008, -0.05 - k.rnd(0.05), 0.012), at(Math.min(1, u + 0.02), 0, 0.012), at(u, 0, 0.012)) }
    k.add(k.soup(fr), { color: '#a5814f', grain: 0.6 })
  })
  k.add(k.tube([[-RX - 0.03, RY + 0.012, 0], [0, RY + 0.024, 0], [RX + 0.03, RY + 0.012, 0]], 0.034, 7, true, 8), { color: '#7d6647', grain: 0.9 })
  for (let i = 0; i < 7; i++) k.add(rod([-RX + 0.05 + i * 0.105, RY + 0.045, -0.012], [-RX + 0.05 + i * 0.105 + k.rnd(-0.02, 0.02), RY - 0.05, 0.075], 0.007, 4), '#5f4a35')

  // bulbs: under the ridge, and one long string along the front eaves
  for (const [x, z] of [[-0.4, 0.05], [0, 0.08], [0.4, 0.05]]) { k.add(rod([x, RY - 0.12, 0], [x, 0.68, z], 0.0035, 3), '#1a1a1f'); k.add(ball(0.024, 8, 6), { color: '#FFC56B', emit: 1, anim: 'flicker' }, { x, y: 0.66, z }); k.lamp(x, 0.62, z, { color: '#ffb858', power: 1.1, reach: 0.72 }) }
  k.string([-0.74, EY + 0.0, 0.47], [0, EY + 0.012, 0.49], 9, { colors: ['#FFB347', '#1FD1C1', '#FF5E7E', '#ffe0a0'], sag: 0.03, size: 0.015, power: 0.3 }); k.string([0, EY + 0.012, 0.49], [0.74, EY + 0.0, 0.47], 9, { colors: ['#1FD1C1', '#FFB347', '#ffe0a0', '#FF5E7E'], sag: 0.03, size: 0.015, power: 0.3 })

  // the box drum: pale plywood, flat and square, with a row of round holes along each edge
  const DZ = 0.42, DW = 0.29
  k.in({ z: DZ, y: 0.028, ry: 0.06 }, () => {
    k.add(k.box(DW, 0.05, DW, 0.004), { color: '#e2bb82', grain: 0.35, vary: 0 }); for (const y of [0.001, 0.044]) k.add(k.box(DW + 0.006, 0.006, DW + 0.006, 0), { color: '#b98a52', grain: 0.3 }, { y })
    for (let s = 0; s < 4; s++) k.in({ ry: s * 1.5708 }, () => { for (let i = 0; i < 6; i++) k.add(new THREE.CircleGeometry(0.0085, 7), { color: '#2a1a10', grain: 0, vary: 0 }, { x: -0.105 + i * 0.042, y: 0.026, z: DW / 2 + 0.0015 }) })
  })
  // singers, shoulder to shoulder on all four sides; the two at the front sit at the corners so that we can see in
  const shirts = ['#1fa89c', '#e0533f', '#f0b03a', '#d9506f', '#3f86b8', '#e9e0cc'], singers: P3[] = [[-0.17, 0.645, Math.PI - 0.35], [0.18, 0.645, Math.PI + 0.35], [-0.255, 0.49, 1.62], [-0.255, 0.345, 1.5], [0.255, 0.49, -1.62], [0.255, 0.345, -1.5], [-0.078, 0.2, 0.05], [0.082, 0.2, -0.05]]
  singers.forEach(([x, z, ry], i) => person(k, { x, z, y: 0.03, ry, sit: true, s: 1.6, top: shirts[i % 6], low: i % 2 ? '#7c2f48' : '#2b5f7a', long: i % 2 === 1, hands: [[-0.024, i % 3 === 0 ? 0.135 : 0.1, 0.06], [0.024, i % 3 === 1 ? 0.135 : 0.1, 0.06]], more: i % 2 ? crown() : [shells()] }))

  // dancers: two rows, arms out like a frigatebird's wings, everyone tilting the same way
  const wings: [P3, P3] = [[-0.1, 0.105, 0.004], [0.1, 0.142, 0.004]]
  const bands: Part[] = [-1, 1].map((s): Part => [new THREE.TorusGeometry(0.0095, 0.004, 4, 6), '#e9dfc6', { x: s * 0.07, y: 0.116 + s * 0.009, ry: 1.57 }])
  const feet: Part[] = [-1, 1].map((s): Part => [cyl(0.011, 0.01, 0.034, 5), '#8d5a3a', { x: s * 0.016 }])
  const skirt = (): Part[] => [[turned([[0.05, 0.026], [0.043, 0.055], [0.027, 0.083]], 9), k.pick(['#a98a45', '#8f8a3e', '#b89a55'])], ...Array.from({ length: 13 }, (_, i): Part => { const a = i * 0.483, r = 0.057; return [k.soup([[Math.sin(a - 0.14) * 0.03, 0.086, Math.cos(a - 0.14) * 0.03], [Math.sin(a) * r, 0.014 + k.rnd(0.01), Math.cos(a) * r], [Math.sin(a + 0.16) * 0.03, 0.086, Math.cos(a + 0.16) * 0.03]]), k.pick(['#c9ad60', '#9b9a48', '#7f8a3c'])] }), ...feet]
  const matWrap = (): Part[] => [[turned([[0.039, 0.018], [0.041, 0.05], [0.037, 0.09], [0.028, 0.094]], 9), k.pick(['#cda768', '#d8b67a', '#c09a5c'])], [cyl(0.0415, 0.0415, 0.009, 9), '#4a3020', { y: 0.07 }], ...feet]
  const row = (n: number, gap: number, z: number, first: number) => { for (let i = 0; i < n; i++) { const w = (i + first) % 2 === 0, skin = k.pick(SKIN), x = (i - (n - 1) / 2) * gap; person(k, { x, z: z + k.rnd(-0.012, 0.012), y: 0.022, ry: -x * 0.25, s: 1.75, gown: true, skin, sleeve: skin, top: w ? k.pick(['#c23b4e', '#d9a02f', '#23877d']) : skin, long: w, hands: wings, more: [...(w ? skirt() : matWrap()), ...crown(), shells(), ...bands] }) } }
  row(4, 0.34, 0.04, 0); row(3, 0.36, -0.2, 1)

  // warm light on faces, floor and the lower thatch
  k.lamp(0, 0.42, 0.36, { color: '#ffc070', power: 0.55, reach: 0.42 }); for (const s of [-1, 1]) { k.lamp(s * 0.45, 0.34, 0.3, { power: 0.5, reach: 0.4 }); k.lamp(s * 0.42, 0.68, 0.74, { color: '#ffb052', power: 0.85, reach: 0.42 }) } k.lamp(0, 0.72, 0.72, { color: '#ffb052', power: 0.85, reach: 0.42 }); k.lamp(0, 0.34, 0.86, { color: '#ffb765', power: 0.5, reach: 0.42 })

  // small things around the edge: two children looking on, thongs left at the mat, a cool box, coconuts, plants
  person(k, { x: -0.5, z: 0.54, y: 0.012, ry: 2.0, s: 1.15, top: '#f0b03a', low: '#2b5f7a', hands: [[-0.04, 0.075, 0.01], [0.05, 0.165, 0.02]] }); person(k, { x: -0.62, z: 0.47, y: 0.012, ry: 1.8, s: 1.3, top: '#3f86b8', low: '#3b2f2a', long: true, hands: [[-0.042, 0.07, 0.01], [0.042, 0.07, 0.01]] })
  for (let i = 0; i < 6; i++) k.add(k.box(0.018, 0.007, 0.04, 0), { color: ['#1fd1c1', '#ff5e7e', '#ffb347'][i >> 1], grain: 0.1 }, { x: 0.38 + (i >> 1) * 0.055 + (i % 2) * 0.022, z: 0.585 + k.rnd(-0.01, 0.01), y: 0.014, ry: k.rnd(-0.4, 0.4) })
  k.add(k.box(0.12, 0.075, 0.075, 0), { color: '#2f7fc0', grain: 0.15 }, { x: 0.56, z: 0.46, y: 0.012, ry: -0.5 }); k.add(k.box(0.126, 0.02, 0.08, 0), { color: '#e8e6de', grain: 0.1 }, { x: 0.56, z: 0.46, y: 0.085, ry: -0.5 })
  for (const [x, z] of [[0.7, 0.38], [0.75, 0.33], [0.72, 0.31]]) k.add(ball(0.03, 7, 5), { color: k.pick(['#7a8a3a', '#8a6b3a']), grain: 0.5 }, { x, z, y: 0.034 })
  k.foliage(12, i => { const s = i % 2 ? 1 : -1, a = k.rnd(1.3, 2.7); return [s * Math.sin(a) * k.rnd(0.76, 0.82), Math.cos(a) * 0.66, -0.01, k.rnd(0.09, 0.2)] }, { kinds: ['bush', 'fern', 'fern', 'flower'], leaf: ['#3f7a45', '#4f8a4a', '#2f6240'], blossom: ['#f2ead8', '#ffcf4a'] })
}
