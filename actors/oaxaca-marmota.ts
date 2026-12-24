import { type Kit, type P3 } from '../tools/kit.ts'
// The marmota that opens a calenda: a cloth globe on a cane frame, painted with flowers and a star, lit from inside and carried on a pole.
export const meta = { viewFrom: 180, height: 1.12, radius: 0.2 }
export const bakeOptions = { aoDist: 0.2, fine: 0.09, coarse: 0.3 }
export const GLOBE = 0.95 // height of the globe's middle
export function build(k: Kit) {
  const V = { vary: 0 }, R = 0.155, skin = { color: '#8d5a3a', grain: 0, ...V }, shirt = { color: '#e8dfcd', grain: 0.15, ...V }
  k.add(k.bar([0.0, 0.07, 0.052], [0, GLOBE - R, 0], 0.0075, 6), { color: '#9a6a3a', grain: 0.6, ...V })
  // the globe, a little brighter round the lamp in the middle
  const ball = k.at(k.sphere(R, 26, 18), { y: GLOBE - R }); k.add(ball, { color: '#ffe2ae', emit: 0.3, anim: 'flicker', vary: 0 })
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.2, pts: P3[] = Array.from({ length: 9 }, (_, j) => { const t = 0.12 + (j / 8) * 2.9; return [Math.sin(t) * Math.sin(a) * R * 1.006, GLOBE + Math.cos(t) * R * 1.006, Math.sin(t) * Math.cos(a) * R * 1.006] }); k.add(k.tube(pts, 0.0022, 3, true, 14), { color: '#c98a3c', emit: 0.12, vary: 0 }) }
  const on = (a: number, e: number, s: number, fn: () => void) => k.in({ x: Math.cos(e) * Math.sin(a) * R * 1.012, y: GLOBE + Math.sin(e) * R * 1.012, z: Math.cos(e) * Math.cos(a) * R * 1.012, ry: a, rx: -e, s }, fn)
  const petal = (t: number, r0: number, r1: number, w: number, z = 0): P3[] => { const c = Math.cos(t), s = Math.sin(t), m = (r0 + r1) / 2, d = (r: number) => z - (r * r) / (2 * R); return [[c * r0, s * r0, d(r0)], [c * m + s * w, s * m - c * w, d(m)], [c * r1, s * r1, d(r1)], [c * r0, s * r0, d(r0)], [c * r1, s * r1, d(r1)], [c * m - s * w, s * m + c * w, d(m)]] }
  const paint = (c: string) => ({ color: c, emit: 0.16, vary: 0 })
  for (let q = 0; q < 2; q++) on(q * Math.PI + 0.12, 0.06, 1, () => { for (let j = 0; j < 8; j++) k.add(k.soup(petal(j * 0.7854 + 0.39, 0.008, 0.052, 0.012)), paint(j % 2 ? '#ff4fa3' : '#e0303c')); k.add(k.soup(petal(0, -0.01, 0.01, 0.01, 0.002)), paint('#ffb627')) })
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + 0.75, e = i % 2 ? 0.62 : -0.55, c = ['#22b5aa', '#ff7a2a', '#a552dc', '#ff4fa3'][i % 4]; on(a, e, 0.62, () => { for (let j = 0; j < 5; j++) k.add(k.soup(petal(j * 1.2566 + 0.3, 0.006, 0.04, 0.012)), paint(c)); k.add(k.soup(petal(0, -0.009, 0.009, 0.009, 0.002)), paint('#ffb627')) }); on(a + 0.24, e * 0.55, 0.55, () => { for (const s of [-1, 1]) k.add(k.soup(petal(1.57 + s * 0.7, 0, 0.04, 0.01)), paint('#3f9a4a')) }) }
  // paper ruffles at both ends and ribbons
  for (const [y, r] of [[GLOBE + R * 0.95, 0.05], [GLOBE - R * 0.95, 0.05]] as const) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, b = a + 0.42; k.add(k.soup([[0, y, 0], [Math.sin(b) * r, y + (y > GLOBE ? 0.018 : -0.018), Math.cos(b) * r], [Math.sin(a) * r, y + (y > GLOBE ? 0.018 : -0.018), Math.cos(a) * r]]), { color: i % 2 ? '#ff4fa3' : '#ffb627', emit: 0.1, vary: 0 }) }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, x = Math.sin(a) * 0.035, z = Math.cos(a) * 0.035, h = k.rnd(0.14, 0.22), y = GLOBE - R; for (let q = 0; q < 3; q++) { const u = (q / 3) * h, v = ((q + 1) / 3) * h, w = 0.005; k.add(k.soup([[x - w, y - u, z], [x - w, y - v, z * 1.3], [x + w, y - v, z * 1.3], [x - w, y - u, z], [x + w, y - v, z * 1.3], [x + w, y - u, z]]), { color: ['#ff4fa3', '#ffb627', '#22d3c5', '#e0303c'][i % 4], grain: 0.1, anim: 'cloth', vary: 0 }) } }
  // the carrier, in a straw hat, both hands on the pole
  k.in({ s: 1.62 }, () => {
    for (const s of [-1, 1]) { k.add(k.cyl(0.0135, 0.0115, 0.072, 6), { color: '#33415c', grain: 0.1, ...V }, { x: s * 0.017 }); k.add(k.box(0.02, 0.011, 0.034, 0), { color: '#4a2f20', grain: 0.1, ...V }, { x: s * 0.017, z: 0.005 }) }
    k.add(k.lathe([[0.026, 0.064], [0.033, 0.082], [0.031, 0.116], [0.013, 0.13]], 9), shirt); k.add(k.at(k.torus(0.03, 0.005, 9), { rx: Math.PI / 2 }), { color: '#e0303c', grain: 0.1, ...V }, { y: 0.071 }); k.add(k.sphere(0.0215, 10, 8), skin, { y: 0.128 })
    k.add(k.lathe([[0.02, 0], [0.041, -0.002], [0.044, 0.003], [0.022, 0.006], [0.02, 0.021], [0, 0.024]], 12), { color: '#e3bd6e', grain: 0.4, ...V }, { y: 0.156 })
    for (const s of [-1, 1]) { k.add(k.tube([[s * 0.029, 0.116, 0], [s * 0.042, 0.095, 0.02], [s * 0.004, s > 0 ? 0.118 : 0.092, 0.034]], 0.0088, 5, true, 6), shirt); k.add(k.sphere(0.0092, 6, 4), skin, { x: s * 0.003, y: (s > 0 ? 0.118 : 0.092) - 0.009, z: 0.034 }) }
  })
  k.lamp(0, GLOBE - 0.32, 0.12, { power: 1.4, reach: 0.5, color: '#ffcf8a' }); k.lamp(0.25, 0.3, 0.4, { power: 1.2, reach: 0.45, color: '#ffc27a' })
}
