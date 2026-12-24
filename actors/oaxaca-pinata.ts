import { type Kit, type Geo, type P3 } from '../tools/kit.ts'
// The star pinata on its rope. The origin is the top of the rope, so turning the whole thing about the origin swings it.
// Moving parts are told apart by their anim number: 19 rope, 20 to 26 the seven cones, 27 and 28 the two halves of the ball, 40 to 46 the streamers on each cone.
export const meta = { viewFrom: 180, height: 1.3, radius: 0.35 }
export const bakeOptions = { aoDist: 0.16, fine: 0.09, coarse: 0.3 }
/** Rope length, ball radius, distance from the middle to a cone's tip. Kept the same in src/scenes/oaxaca.ts. */
export const LEN = 1.02, BALL = 0.112, TIP = 0.262
const PINK = '#f0328c', ORANGE = '#ff8420', YELLOW = '#ffc21e', TEAL = '#12b5aa', PURPLE = '#a552dc', GREEN = '#5fb53a', RED = '#e0303c'
const BANDS = [YELLOW, PINK, TEAL, ORANGE, PURPLE, YELLOW, PINK, TEAL, ORANGE], CONES = [[PINK, YELLOW], [TEAL, ORANGE], [PURPLE, YELLOW], [RED, TEAL], [GREEN, PINK], [ORANGE, PURPLE], [YELLOW, RED]]
export const coneDir = (i: number): P3 => { const a = Math.PI / 2 + Math.PI / 7 + (i * Math.PI * 2) / 7, t = i % 2 ? 0.34 : -0.2; return [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)] }

export function build(k: Kit) {
  /** One ring of cut tissue fringe between two circles that share the y axis: tongues that stand off the paper underneath. */
  const fringe = (r0: number, y0: number, r1: number, y1: number, n: number, off: number): Geo => {
    const l: P3[] = [], at = (r: number, y: number, a: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r], s = k.rnd(6)
    for (let i = 0; i < n; i++) { const a = s + (i / n) * 6.2832, b = a + (6.2832 / n) * 0.98, m = (a + b) / 2, w = (b - a) * 0.3, lift = off * k.rnd(0.7, 1.35), A = at(r0, y0, a), B = at(r0, y0, b), C = at(r1 + lift, y1 + k.rnd(-0.004, 0.004), m + w), D = at(r1 + lift, y1 + k.rnd(-0.004, 0.004), m - w); l.push(A, B, C, A, C, D) }
    return k.soup(l)
  }
  // rope, with a knot and a wire hook
  k.add(k.bar([0, -LEN + BALL - 0.01, 0], [0, 0.02, 0], 0.0062, 6), { color: '#c9a56a', grain: 0.7, vary: 0, anim: 19 })
  for (const s of [-1, 1]) k.in({ y: -LEN }, () => { // the clay pot, as two halves that part when it breaks
    const half = (g: Geo) => { const p = g.getAttribute('position'), out: P3[] = []; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3; if (Math.sign(x || 1) === s) for (let j = 0; j < 3; j++) out.push([p.getX(i + j), p.getY(i + j), p.getZ(i + j)]) } return k.soup(out) }
    const body = k.at(k.sphere(BALL * 0.97, 18, 12), { y: -BALL * 0.97 }); k.add(half(body.index ? body.toNonIndexed() : body), { color: '#c67c48', grain: 0.6, vary: 0, anim: s < 0 ? 27 : 28 })
    for (let j = 0; j < 9; j++) { const a = 0.14 + j * 0.3, b = a + 0.44; k.add(half(fringe(Math.sin(a) * BALL, Math.cos(a) * BALL, Math.sin(Math.min(b, 3.1)) * BALL, Math.cos(Math.min(b, 3.1)) * BALL, Math.max(9, Math.round(26 * Math.sin(a + 0.15))), 0.011)), { color: BANDS[j], grain: 0.15, vary: 0.03, anim: s < 0 ? 27 : 28 }) }
  })
  k.add(k.torus(0.016, 0.005, 10), { color: '#d8b070', grain: 0.5, vary: 0, anim: 27 }, { y: -LEN + BALL + 0.008 })
  // seven paper cones, each wrapped in two colours, with streamers on the tip
  for (let i = 0; i < 7; i++) {
    const d = coneDir(i), tilt = Math.acos(d[1]), turn = Math.atan2(d[0], d[2]), base = BALL * 0.8, len = TIP - base, R = 0.066, c = CONES[i]
    k.in({ y: -LEN }, () => k.in({ ry: turn }, () => k.in({ rx: tilt }, () => {
      k.add(k.cone(R, len, 12), { color: c[0], grain: 0.3, vary: 0, anim: 20 + i }, { y: base })
      for (let j = 0; j < 5; j++) { const q = 1 - j / 5.6, e = q - 0.27; k.add(fringe(R * (1 - q) + 0.002, base + len * q, R * (1 - Math.max(0, e)) + 0.002, base + len * Math.max(0, e), 7 + Math.round((1 - q) * 9), 0.008), { color: c[j % 2], grain: 0.15, vary: 0.04, anim: 20 + i }) }
    })))
    const t: P3 = [d[0] * TIP, d[1] * TIP - LEN, d[2] * TIP]
    for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.2832 + k.rnd(0.5), o = 0.012 + k.rnd(0.02), h = k.rnd(0.075, 0.13), w = 0.0055, dx = Math.cos(a), dz = Math.sin(a), P = (u: number, s: number): P3 => [t[0] + dx * o * Math.min(1, u * 2.2) - dz * w * s, t[1] + 0.006 - h * u, t[2] + dz * o * Math.min(1, u * 2.2) + dx * w * s], l: P3[] = []; for (let q = 0; q < 3; q++) { const u = q / 3, v = (q + 1) / 3; l.push(P(u, -1), P(u, 1), P(v, 1), P(u, -1), P(v, 1), P(v, -1)) } k.add(k.soup(l), { color: [...c, YELLOW, PINK][j % 4], grain: 0.1, vary: 0.05, anim: 40 + i }) }
  }
  // the light it hangs in: warm from the lamps on both sides, a little pink from the paper around it
  k.lamp(-0.42, -LEN - 0.05, 0.5, { power: 2.3, reach: 0.55, color: '#ffc27a' }); k.lamp(0.5, -LEN + 0.2, 0.42, { power: 1.7, reach: 0.55, color: '#ffb35c' }); k.lamp(0.05, -LEN - 0.5, 0.25, { power: 1.1, reach: 0.45, color: '#ffa860' })
}
