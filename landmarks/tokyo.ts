import { type Geo, type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, facing, grid, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Tokyo Tower, 333 m, in seven equal bands of orange and white, seen from the north-east with Mount Fuji far behind it to the west-south-west.
// In front an avenue of zelkova trees wrapped in white and blue lights, as on Keyakizaka in December.
export const meta = { viewFrom: 52, height: 6.1, radius: 4.5 }
export const bakeOptions = { fine: 0.26, coarse: 1.2 }

const S = 6 / 333, W = S * 1.36
const table = (t: [number, number][]) => (h: number) => { for (let i = 1; i < t.length; i++) if (h <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (h - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1] }
const outer = table([[0, 40], [12, 36.4], [24, 33], [47.6, 27.4], [70, 22.7], [95, 18.4], [120, 15], [143, 12.6], [165, 10.7], [190, 8.9], [215, 7.2], [238, 5.8], [253, 5]])
const inner = table([[0, 28], [24, 22], [47.6, 16.5], [95, 8.6], [120, 5]])
const orange = (h: number) => Math.floor(h / 47.6) % 2 === 0
type Q = [P3, P3, P3, P3]

export function build(k: Kit) {
  k.in({ ry: facing(meta.viewFrom) }, () => { k.in({ ry: 0.42 }, () => tower(k)); fuji(k); city(k) })
  rim(k, 24)
}

function tower(k: Kit) {
  const P = (x: number, h: number, z: number): P3 => [x * W, h * S, z * W]
  const glow = (h: number) => lerp(0.3, 0.13, smooth(0, 1, (h < 143 ? h / 143 : (h - 143) / 110)))
  const put = (q: Q[], h: number, extra = 0) => k.add(sheets(k, q), { color: orange(h + 2) ? '#f0702a' : '#cfae80', emit: Math.max(0.07, glow(h) + extra), grain: 0, vary: 0.04 })
  const chord = (a: P3, b: P3, w: number, w1: number, h: number) => k.add(beam(k, a, b, w, w1), { color: orange(h + 2) ? '#d9622c' : '#d2c4ad', grain: 0.1, metal: 0.15, vary: 0.02 })
  const L = (p: P3, r: P3, t: number): P3 => [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]
  const panel = (a0: P3, b0: P3, a1: P3, b1: P3, n: P3, w: number, h: number, extra: number, split = 1) => {
    const q: Q[] = [strip(a1, b1, w * 1.2, n)]; for (let i = 0; i < split; i++) { const s0 = i / split, s1 = (i + 1) / split; q.push(strip(L(a0, b0, s0), L(a1, b1, s1), w, n), strip(L(a0, b0, s1), L(a1, b1, s0), w, n)) } put(q, h, extra)
  }
  const cuts = [2, 13, 24, 36, 47.6, 59.5, 71.4, 83.3, 95.2]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.add(k.frustum(0.3, 0.3, 0.26, 0.26, 0.07), { color: '#8f8a80', grain: 0.6 }, { x: sx * 34 * W, z: sz * 34 * W })
    for (let i = 1; i < cuts.length; i++) {
      const lo = cuts[i - 1], hi = cuts[i], o0 = outer(lo), i0 = inner(lo), o1 = outer(hi), i1 = inner(hi), A = (h: number, o: number, q: number) => [P(sx * o, h, sz * o), P(sx * o, h, sz * q), P(sx * q, h, sz * q), P(sx * q, h, sz * o)] as Q, a = A(lo, o0, i0), b = A(hi, o1, i1), c0 = lerp(0.066, 0.04, lo / 100), c1 = lerp(0.066, 0.04, hi / 100)
      for (let c = 0; c < 4; c++) chord(a[c], b[c], c0, c1, lo)
      const N: P3[] = [[sx, 0, 0], [0, 0, -sz], [-sx, 0, 0], [0, 0, sz]], E = [-0.04, 0.08, 0.08, -0.04]; for (let c = 0; c < 4; c++) { const d = (c + 1) % 4; panel(a[c], a[d], b[c], b[d], N[c], 0.026, lo, E[c]) }
    }
  }
  for (let f = 0; f < 4; f++) k.in({ ry: (f * Math.PI) / 2 }, () => {
    const face = (x: number, h: number): P3 => P(x, h, outer(h) - 0.4), n: P3 = [0, 0, 1]
    // the belt over the feet, with a shallow arch under it
    const q: Q[] = [], m = 10, gx = inner(47.6), arch = (t: number): P3 => { const h = 47.6 - 14 * Math.pow(Math.abs(t * 2 - 1), 2.2); return face(lerp(-inner(h), inner(h), t), h - 5) }
    for (let i = 0; i < m; i++) { q.push(strip(arch(i / m), arch((i + 1) / m), 0.034, n)); q.push(strip(arch(i / m), face(lerp(-gx, gx, (i + 0.5) / m), 50), 0.016, n), strip(arch((i + 1) / m), face(lerp(-gx, gx, (i + 0.5) / m), 50), 0.016, n)) } q.push(strip(face(-gx, 50), face(gx, 50), 0.036, n)); put(q, 40, 0.05)
    // light bracing between the legs higher up
    const g = [50, 62, 73, 84, 95.2]; for (let i = 1; i < g.length; i++) { const a = inner(g[i - 1]), b = inner(g[i]); panel(face(-a, g[i - 1]), face(a, g[i - 1]), face(-b, g[i]), face(b, g[i]), n, 0.018, g[i - 1], -0.06) }
    // one shaft from 95 m up
    const s = [95.2, 107, 119, 131, 143, 158, 169, 180, 190.4, 201, 212, 224, 238, 247]
    for (let i = 1; i < s.length; i++) { if (s[i] === 158) continue; const a = outer(s[i - 1]), b = outer(s[i]), w = s[i] < 144 ? 0.022 : 0.017; panel(P(-a, s[i - 1], a), P(a, s[i - 1], a), P(-b, s[i], b), P(b, s[i], b), n, w, s[i - 1], 0, s[i] < 144 ? 2 : 1); chord(P(a, s[i - 1], a), P(b, s[i], b), lerp(0.05, 0.028, i / 13), lerp(0.05, 0.028, (i + 1) / 13), s[i - 1]) }
    // main deck: two glazed floors
    const D = 17; k.add(sheets(k, [[P(-D, 146, D + 0.2), P(D, 146, D + 0.2), P(D, 150.3, D + 0.2), P(-D, 150.3, D + 0.2)], [P(-D, 152, D + 0.2), P(D, 152, D + 0.2), P(D, 156, D + 0.2), P(-D, 156, D + 0.2)]]), { color: '#ffd596', emit: 0.62 })
    k.add(sheets(k, Array.from({ length: 9 }, (_, i) => strip(P(-D + (i * D) / 4, 145, D + 0.5), P(-D + (i * D) / 4, 157, D + 0.5), 0.013, n))), { color: '#b9aa94', grain: 0 })
    // top deck
    k.add(sheets(k, [[P(-7.4, 249.4, 7.6), P(7.4, 249.4, 7.6), P(7.4, 254, 7.6), P(-7.4, 254, 7.6)]]), { color: '#ffd596', emit: 0.62 })
    // the red foot building between the legs
    const F = 21, bands: Q[] = []; for (let i = 0; i < 4; i++) bands.push([P(-F * 0.92, 3 + i * 5.4, F + 0.2), P(F * 0.92, 3 + i * 5.4, F + 0.2), P(F * 0.92, 5.8 + i * 5.4, F + 0.2), P(-F * 0.92, 5.8 + i * 5.4, F + 0.2)]); k.add(sheets(k, bands), { color: '#ffc173', emit: 0.42, anim: 'window' })
    for (const x of [-1, 1]) k.lamp(x * 34 * W, 0.14, 45 * W, { power: 1.4, reach: 0.5, color: '#ffa04a' })
    k.lamp(0, 100 * S, 30 * W, { power: 1, reach: 0.5, color: '#ffa452' }); k.lamp(0, 163 * S, 19 * W, { power: 1.1, reach: 0.45, color: '#ffa452' }); k.lamp(0, 210 * S, 14 * W, { power: 0.7, reach: 0.42, color: '#ffa452' })
  })
  const pale = { color: '#cfc5b4', grain: 0.15, vary: 0.02 }, box = (w: number, h0: number, h1: number, m: { color: string; grain: number; vary: number } = pale) => k.add(k.box(w * 2 * W, (h1 - h0) * S, w * 2 * W, 0), m, { y: h0 * S })
  k.add(k.frustum(25 * W, 25 * W, 34 * W, 34 * W, 3 * S), pale, { y: 142 * S }); box(17, 145, 157); box(17.7, 150.4, 151.9); k.add(k.frustum(35 * W, 35 * W, 25 * W, 25 * W, 2.4 * S), pale, { y: 157 * S })
  k.add(k.frustum(10 * W, 10 * W, 15 * W, 15 * W, 2 * S), pale, { y: 246.6 * S }); box(7.5, 248.6, 255); k.add(k.frustum(15.4 * W, 15.4 * W, 8 * W, 8 * W, 2 * S), pale, { y: 255 * S })
  box(21, 0, 25, { color: '#8f5a44', grain: 0.3, vary: 0.02 })
  // the aerial, striped too
  for (const [a, b, w, w1, c] of [[256, 276, 0.105, 0.085, 0], [276, 285.6, 0.075, 0.07, 0], [285.6, 306, 0.066, 0.052, 1], [306, 322, 0.036, 0.03, 1], [322, 334, 0.018, 0.014, 1]]) k.add(beam(k, [0, a * S, 0], [0, b * S, 0], w, w1), { color: c ? '#f0702a' : '#cfc5b4', emit: c ? 0.13 : 0.1, grain: 0.1 })
  k.add(spark(0.03), { color: '#ff3a26', emit: 1, anim: 'beacon' }, { y: 334 * S }); for (const s of [-1, 1]) k.add(spark(0.022), { color: '#ff3a26', emit: 1, anim: 'beacon' }, { x: s * 8 * W, y: 258 * S })
  k.lamp(0, 262 * S, 0.2, { power: 0.8, reach: 0.4, color: '#ffc080' }); k.lamp(0, 36 * S, 0, { power: 1, reach: 0.5, color: '#ffa04a' })
  // rows of white diamonds up the corners
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 17; i++) { const h = 6 + i * 14.4, o = outer(h) + 0.8; if (h > 140 && h < 160) continue; k.add(spark(0.014), { color: '#fff1d6', emit: 1, anim: 'twinkle' }, { x: sx * o * W, y: h * S, z: sz * o * W }) }
  k.mist(0, 2.75, 0, 0.7, 0.13, '#ffb070'); k.mist(0, 1, 0, 1.2, 0.12, '#ff9a5a'); k.mist(0, 4.6, 0, 0.55, 0.1, '#ffb070')
}

function fuji(k: Kit) {
  const x0 = 1.72, z0 = -2.6, H = 1.78, R = 1.85, prof = (t: number) => (t < 0.1 ? 1 - 0.3 * (0.1 - t) : Math.pow(1 - (t - 0.1) / 0.9, 1.75))
  k.add(grid(64, 15, (u, v) => {
    const a = (u % 1) * 6.28319, t = Math.pow(v, 1.25), rib = Math.abs(k.noise(Math.cos(a) * 4.2, Math.sin(a) * 4.2 + 3)) , r = R * t * (1 + 0.05 * k.noise(Math.cos(a) * 2, Math.sin(a) * 2))
    return [x0 - Math.sin(a) * r, H * prof(t) - 0.1 * rib * smooth(0.06, 0.3, t) * (1 - t) * 1.6 + 0.02 * k.noise(a * 3, 1) - 0.03 * smooth(0.9, 1, t), z0 + Math.cos(a) * r]
  }, { col: ([x, y, z]) => { const a = Math.atan2(x - x0, z - z0), line = 0.98 + 0.3 * k.noise(Math.cos(a) * 4.2, Math.sin(a) * 4.2 + 3) + 0.16 * k.noise(a * 9, 2); return mix(mix('#2e4a48', '#4b5868', smooth(0.3, 1.1, y)), '#dbe6ec', smooth(line - 0.07, line + 0.07, y)) } }), { color: '#ffffff', grain: 0.45, vary: 0 })
  for (let i = 0; i < 8; i++) { const a = -1.4 + i * 0.4; k.mist(x0 + Math.sin(a) * 1.25, 0.5 + k.rnd(-0.1, 0.12), z0 + Math.cos(a) * 1.2, k.rnd(0.35, 0.6), 0.24, '#bcd3e4') }
}

function city(k: Kit) {
  const road = (x: number, z: number) => Math.min(z > 1.2 ? Math.abs(x) - 0.3 : 9, Math.abs(Math.hypot(x, z) - 1.72) - 0.13, Math.abs(z - 2.86) - 0.24)
  k.island({ rings: 28, height: () => 0.07, grain: 0.55, moss: 0.08, color: (x, z) => { const n = 0.5 + 0.5 * k.noise(x * 4, z * 4), r = Math.hypot(x, z); return road(x, z) < 0 ? '#3a3d45' : r < 1.6 ? mix('#5c5a54', '#75705f', n) : z < -1.3 ? mix('#2f5038', '#44654a', n) : mix('#54565a', '#66645f', n) } })
  const shell = (w: number, h: number, d: number): Geo => { const x = w / 2, z = d / 2, f = (a: P3, b: P3): Q => [a, b, [b[0], h, b[2]], [a[0], h, a[2]]]; return sheets(k, [f([-x, 0, z], [x, 0, z]), f([x, 0, z], [x, 0, -z]), f([x, 0, -z], [-x, 0, -z]), f([-x, 0, -z], [-x, 0, z]), [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]]]) }
  const WIN = ['#FFE3B8', '#FFD08A', '#d8ecff', '#FFC070', '#fff0d8'], NEON = ['#ff4a7a', '#3ad0ff', '#ffb03a', '#8a6aff', '#4affb0', '#ff5a3a']
  const block = (x: number, z: number, w: number, h: number, d: number, ry: number) => k.in({ x, y: 0.05, z, ry }, () => {
    k.add(shell(w, h, d), { color: k.pick(['#7f8794', '#9a948a', '#6b7280', '#a59a8a', '#8a7f7a', '#56606e']), grain: 0.15, vary: 0.12 }); if (h > 0.3 && k.rnd() < 0.7) k.add(shell(w * 0.4, 0.05, d * 0.4), { color: '#6a6d72', grain: 0.2 }, { y: h, x: w * k.rnd(-0.2, 0.2) })
    const band = k.rnd() < 0.45; for (const s of [0, 1, 3]) { const LL = s % 2 ? d : w, D = (s % 2 ? w : d) / 2 + 0.004, c = Math.cos(s * Math.PI / 2), t = Math.sin(s * Math.PI / 2), P = (a: number, y: number): P3 => [a * c + D * t, y, -a * t + D * c], q: Q[] = [], n = Math.max(2, Math.round(LL / 0.055))
      for (let y = 0.05; y < h - 0.03; y += 0.062) if (band) { if (k.rnd() < 0.7) { const a = -LL * k.rnd(0.15, 0.43), b = LL * k.rnd(0.15, 0.43); q.push([P(a, y), P(b, y), P(b, y + 0.026), P(a, y + 0.026)]) } } else for (let i = 0; i < n; i++) if (k.rnd() < 0.42) { const a = (i - (n - 1) / 2) * (LL / n); q.push([P(a - 0.012, y), P(a + 0.012, y), P(a + 0.012, y + 0.03), P(a - 0.012, y + 0.03)]) }
      if (q.length) k.add(sheets(k, q), { color: k.pick(WIN), emit: k.rnd(0.3, 0.6), anim: 'window' })
      if (s === 0 && k.rnd() < 0.42) { const c1 = k.pick(NEON), sx = w * k.rnd(-0.3, 0.3), hh = Math.min(h * 0.5, 0.22); k.add(k.box(0.045, hh, 0.03, 0), { color: c1, emit: 0.7, anim: k.rnd() < 0.3 ? 'flicker' : 'none' }, { x: sx, y: h - hh - 0.03, z: d / 2 + 0.02 }); if (k.rnd() < 0.7) k.lamp(sx, h - hh, d / 2 + 0.16, { color: c1, power: 0.7, reach: 0.32 }) } }
  })
  const taken: [number, number, number][] = []
  for (let i = 0, n = 0; i < 5000 && n < 96; i++) {
    const x = k.rnd(-3.8, 3.8), z = k.rnd(-2.6, 3.7), r = k.rnd(0.12, 0.19), R = Math.hypot(x, z); if (R > 3.75 || R < 1.82 + r || road(x, z) < r - 0.02 || Math.hypot(x - 1.72, z + 2.6) < 1.6 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < r + t[2])) continue
    taken.push([x, z, r]); n++; const far = smooth(3.7, 2, R), front = z > 0.6 ? 0.75 : 1; block(x, z, r * k.rnd(1.3, 1.6), (k.rnd() < 0.3 ? k.rnd(0.5, 0.95) : k.rnd(0.16, 0.42)) * lerp(0.6, 1, far) * front, r * k.rnd(1.3, 1.6), k.rnd(-0.1, 0.1))
    if (n % 3 === 0) k.lamp(x + r, 0.18, z + r + 0.1, { power: 0.9, reach: 0.42, color: k.pick(['#ffc070', '#ffb055', '#ffcf90']) })
  }
  // the avenue: zelkovas wrapped in white and blue lights
  const lights = (x: number, z: number, s: number) => k.in({ x, y: 0.07, z, ry: k.rnd(6.28), s }, () => {
    const q: Q[] = []; k.add(beam(k, [0, -0.1, 0], [0, 0.42, 0], 0.08, 0.055), { color: '#6b5a4c', grain: 0.5 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = k.rnd(0.2, 0.36), y = k.rnd(0.72, 1.02); q.push(strip([0, 0.4, 0], [Math.cos(a) * r, y, Math.sin(a) * r], 0.04, [-Math.sin(a), 0, Math.cos(a)], 0.014)) } k.add(sheets(k, q), { color: '#7d7068', grain: 0.3 })
    for (let i = 0; i < 17; i++) { const a = k.rnd(6.283), t = Math.sqrt(k.rnd()), r = 0.38 * t; k.add(spark(0.034), { color: k.pick(['#e8f2ff', '#a8d4ff', '#6ab0ff', '#ffffff']), emit: 0.95, anim: 'twinkle' }, { x: Math.cos(a) * r, y: 0.5 + 0.55 * k.rnd() * (0.4 + 0.6 * t) + 0.1, z: Math.sin(a) * r }) }
  })
  for (const s of [-1, 1]) for (const z of [2.15, 2.5]) lights(s * 0.46, z, 0.42)
  for (let i = 0; i < 13; i++) { const x = -2.7 + i * 0.45; if (Math.abs(x) < 0.2) continue; lights(x, 3.12 + k.rnd(-0.03, 0.03), k.rnd(0.4, 0.47)); if (i % 2) k.lamp(x, 0.3, 3.02, { power: 1.1, reach: 0.5, color: '#8ec4ff' }) }
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, z = 1.35 + (i / 30) * 2.5; k.add(spark(0.018), { color: s > 0 ? '#ff4430' : '#fff0cc', emit: 1 }, { x: s * 0.12, y: 0.1, z: z + k.rnd(-0.05, 0.05) }) }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283 + k.rnd(0.08), s = i % 2 ? 1 : -1; k.add(spark(0.017), { color: s > 0 ? '#ff4430' : '#fff0cc', emit: 1 }, { x: Math.sin(a) * (1.72 + s * 0.06), y: 0.1, z: Math.cos(a) * (1.72 + s * 0.06) }) }
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = -2.9 + (i / 34) * 5.8 + k.rnd(0.06); k.add(spark(0.018), { color: s > 0 ? '#ff4430' : '#fff0cc', emit: 1 }, { x, y: 0.1, z: 2.84 + s * 0.09 }) }
  // Shiba Park evergreens round the feet, and woods towards the mountain
  for (let i = 0, n = 0; i < 900 && n < 120; i++) { const x = k.rnd(-3.6, 3.6), z = k.rnd(-3.7, 1.5), R = Math.hypot(x, z), park = R > 1.32 && R < 1.56 && Math.abs(x) > 0.3, wood = z < -1.6 && R > 1.95 && R < 3.9 && Math.hypot(x - 1.72, z + 2.6) > 1.3 && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + 0.05); if (!park && !wood) continue; n++; k.add(blob(k, k.rnd(0.07, 0.13), 0, 0.9, 0.5), { color: k.pick(['#2f5f3c', '#3a6e42', '#27503a', '#4a6f3c']), grain: 1, vary: 0.2, anim: 'sway' }, { x, y: 0.14, z, ry: k.rnd(6) }) }
  // clipped azalea and camellia between the blocks and along the avenue
  k.foliage(620, () => { const x = k.rnd(-3.8, 3.8), z = k.rnd(-1.4, 3.8), R = Math.hypot(x, z); return R > 3.95 || R < 1.28 || road(x, z) < 0.05 || (R < 1.6 && Math.abs(x) < 0.32) || k.noise(x * 2.2 + 8, z * 2.2) < 0 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + 0.02) ? null : [x, z, 0.06, k.rnd(0.09, 0.17)] }, { kinds: ['bush', 'bush', 'bush', 'flower', 'tree'], leaf: ['#2f5f3c', '#3f7446', '#27503a', '#557a44'], blossom: ['#e0566a', '#f0d8dc'] })
}
