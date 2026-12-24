import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Anchorage under the Chugach Mountains, looking east from Cook Inlet with its December pan ice. North is on the left.
// Flat-topped Flattop Mountain stands on the right; on the left slope shines the great star of lights that hangs above the city every winter.
export const meta = { viewFrom: 266, height: 3.75, radius: 4.5 }
export const bakeOptions = { fine: 0.42, coarse: 1.6 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** A conifer for 18 points: three open cones with soft normals, paler towards the tips. */
function fir(k: Kit, x: number, z: number, y: number, s: number, leaf: string, tip: string, slim = 1) {
  const p: P3[] = [], n: P3[] = [], c: number[][] = [], a0 = k.rnd(6.283), dark = lin(leaf), pale = lin(tip), lean = k.rnd(-0.05, 0.05)
  for (let t = 0; t < 3; t++) { const r = (0.34 - t * 0.085) * slim * k.rnd(0.85, 1.15), b = 0.08 + t * 0.27, h = 0.46; for (let j = 0; j < 5; j++) { const A = a0 + t + (j / 5) * 6.28319, B = A + 1.25664; p.push([Math.sin(A) * r, b, Math.cos(A) * r], [Math.sin(B) * r, b, Math.cos(B) * r], [lean * (b + h), b + h, 0]); n.push([Math.sin(A) * 0.86, 0.5, Math.cos(A) * 0.86], [Math.sin(B) * 0.86, 0.5, Math.cos(B) * 0.86], [0, 1, 0]); c.push(dark, dark, pale) } }
  const g = k.soup(p), N = g.getAttribute('normal'), K = N.clone(); n.forEach((v, i) => { N.setXYZ(i, ...v); K.setXYZ(i, c[i][0], c[i][1], c[i][2]) }); g.setAttribute('color', K)
  k.add(g, { color: '#ffffff', grain: 0.7, anim: 'sway', vary: 0.18 }, { x, y, z, s })
}
// ridges as chains of [x, z, height]; the spine runs north to south, spurs come down towards the city
const RIDGES: P3[][] = [
  [[1.75, -3.1, 1.7], [2.0, -2.5, 2.45], [2.3, -2.05, 2.1], [2.55, -1.45, 2.95], [2.45, -0.9, 2.4], [2.1, -0.4, 3.0], [2.45, 0.05, 2.5], [2.6, 0.5, 3.45], [2.75, 1.05, 2.6], [2.85, 1.55, 3.15], [2.6, 2.1, 2.3], [2.35, 2.65, 2.5], [2.1, 3.2, 1.5]],
  [[2.0, -2.5, 2.45], [1.45, -2.35, 1.75], [0.95, -2.15, 1.0]], [[2.55, -1.45, 2.95], [1.9, -1.35, 2.0], [1.35, -1.2, 1.25], [0.95, -1.15, 0.7]],
  [[2.1, -0.4, 3.0], [1.6, -0.55, 2.1], [1.15, -0.45, 1.3], [0.8, -0.4, 0.7]], [[2.6, 0.5, 3.45], [2.0, 0.5, 2.35], [1.5, 0.45, 1.55], [1.05, 0.5, 0.85]],
  [[2.85, 1.55, 3.15], [2.25, 1.45, 2.35], [1.62, 1.5, 3.0], [1.15, 1.4, 1.45], [0.9, 1.35, 0.8]], [[2.35, 2.65, 2.5], [1.75, 2.45, 1.6], [1.25, 2.35, 0.9]],
  [[2.55, -1.45, 2.95], [3.3, -1.5, 1.6]], [[2.6, 0.5, 3.45], [3.4, 0.4, 1.8]], [[2.85, 1.55, 3.15], [3.5, 1.4, 1.5]],
]
export function build(k: Kit) {
  const coast = (z: number) => -2.05 - 0.28 * Math.sin(z * 1.15 + 0.6) - 0.12 * Math.sin(z * 2.9)
  const height = (x: number, z: number) => {
    const wx = x + 0.13 * k.noise(x * 1.9, z * 1.9 + 4) + 0.06 * k.noise(x * 5, z * 5), wz = z + 0.13 * k.noise(x * 1.9 + 9, z * 1.9) + 0.06 * k.noise(x * 5 + 3, z * 5); let m = 0
    if (x > -0.2) for (const c of RIDGES) for (let i = 0; i + 1 < c.length; i++) { const a = c[i], b = c[i + 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((wx - a[0]) * u + (wz - a[1]) * v) / (u * u + v * v))), d = Math.hypot(wx - a[0] - u * t, wz - a[1] - v * t); m = Math.max(m, lerp(a[2], b[2], t) - 1.9 * Math.pow(d, 0.94)) }
    m = Math.min(m, 2.12 + 9 * Math.max(0, Math.hypot(x - 1.62, (z - 1.5) * 0.85) - 0.7)) // Flattop
    const gully = (1 - Math.abs(k.noise(x * 3.1 + 5, z * 3.1))) * 0.18 + (1 - Math.abs(k.noise(x * 7.3, z * 7.3 + 2))) * 0.08 - 0.18
    const plain = 0.16 + 0.03 * k.noise(x * 1.3, z * 1.3) + 0.35 * smooth(0.1, 1.3, x), land = smooth(-0.12, 0.1, x - coast(z)), y = Math.max(m + gully * smooth(0.3, 1.1, m), plain)
    return lerp(-0.14, lerp(0.03, y, smooth(4.42, 3.6, Math.hypot(x, z))), land)
  }
  const glow = (x: number, z: number) => Math.exp(-(((x + 0.95) / 1.0) ** 2) - ((z - 0.05) / 1.7) ** 2)
  k.island({ radius: 4.5, rings: 50, height, grain: 0.5, hole: (x, z) => height(x, z) < -0.1 && Math.hypot(x, z) < 4.35, color: (x, z, y, steep) => {
    const n = k.noise(x * 4.3, z * 4.3), rock = smooth(1.45, 2.5, steep + 0.75 * n + 0.35 * k.noise(x * 9, z * 9)) * smooth(0.6, 1.1, y), wood = smooth(1.15, 0.6, y + 0.3 * n) * smooth(0.55, 0.8, x) * 0.55
    return y < 0.06 ? '#78808a' : mix(mix('#dae4eb', '#7d93a0', wood), mix('#4c5361', '#6b6a70', 0.5 + 0.5 * k.noise(x * 6, y * 5)), rock * 0.9)
  } })
  // Cook Inlet with sheets of pan ice
  k.water(k.sea(4.42, 0.045), { color: '#123f58', foam: 0.14 })
  for (let i = 0; i < 95; i++) {
    const x = k.rnd(-4.1, -1.9), z = k.rnd(-3.4, 3.4), r = Math.hypot(x, z); if (r > 4.0 || x > coast(z) - 0.12 || k.noise(x * 1.4, z * 1.4) < -0.25) continue
    const s = k.rnd(0.05, 0.17), n = 6, a0 = k.rnd(6), e = Array.from({ length: n }, (_, j) => { const a = a0 - (j / n) * 6.28319, q = s * k.rnd(0.7, 1.15); return [Math.cos(a) * q * 1.2, Math.sin(a) * q] as P2 }), l: P3[] = []
    for (let j = 0; j < n; j++) { const a = e[j], b = e[(j + 1) % n]; l.push([a[0], 0.02, a[1]], [b[0], 0.02, b[1]], [0, 0.024, 0], [a[0] * 1.03, -0.03, a[1] * 1.03], [b[0] * 1.03, -0.03, b[1] * 1.03], [b[0], 0.02, b[1]]) }
    k.add(k.soup(l), { color: '#cddbe4', grain: 0.35, vary: 0.08 }, { x, y: 0.05, z })
  }

  // ---- the city
  const panes = (q: P3[], w: number, d: number, h0: number, h1: number, cols: number, rows: number, p: number, ww: number, hh: number) => { for (let f = 0; f < 4; f++) { const c = Math.cos(f * Math.PI / 2), s = Math.sin(f * Math.PI / 2), W = f % 2 ? d : w, D = (f % 2 ? w : d) / 2 + 0.004; if (f === 1) continue; for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { if (k.rnd() > p) continue; const x = -W / 2 + (W * (i + 0.5)) / cols, y = lerp(h0, h1, rows === 1 ? 0 : r / (rows - 1)), P = (u: number, v: number): P3 => [(x + u) * c + D * s, y + v, -(x + u) * s + D * c]; q.push(P(-ww, 0), P(ww, 0), P(ww, hh), P(-ww, 0), P(ww, hh), P(-ww, hh)) } } }
  const spots: [number, number, number][] = [], free = (x: number, z: number, r: number) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r)
  // downtown: plain northern towers, the three gold ones of the old hotel, snow on every roof
  for (const [x, z, w, d, h, c] of [[-1.05, -0.32, 0.23, 0.2, 0.98, '#6d8296'], [-1.35, 0.16, 0.2, 0.2, 0.86, '#8a8f98'], [-1.62, -0.32, 0.17, 0.2, 0.62, '#b98f52'], [-1.6, -0.66, 0.17, 0.18, 0.72, '#b98f52'], [-1.32, -0.66, 0.17, 0.18, 0.54, '#b98f52'], [-0.72, 0.02, 0.24, 0.18, 0.7, '#9a7f6a'], [-0.98, 0.42, 0.22, 0.22, 0.56, '#76879a'], [-1.62, 0.5, 0.2, 0.18, 0.42, '#a5988a'], [-0.7, -0.62, 0.22, 0.2, 0.48, '#8a7466'], [-0.5, 0.42, 0.2, 0.2, 0.4, '#93a0aa'], [-1.05, -0.95, 0.24, 0.18, 0.36, '#9c8c7c'], [-1.28, 0.82, 0.26, 0.2, 0.3, '#a98a6c']] as [number, number, number, number, number, string][]) {
    spots.push([x, z, 0.16]); const y = height(x, z) - 0.02
    k.in({ x, y, z, ry: 0.06 }, () => { k.add(k.box(w, h, d, 0), { color: c, grain: 0.2 }); k.add(k.box(w * 1.04, 0.022, d * 1.04, 0), { color: '#d6e1e9', grain: 0.2 }, { y: h }); const rows = Math.floor(h / 0.082); for (const [col, em] of [['#FFC070', 0.6], ['#FFE0B0', 0.75]] as [string, number][]) { const q: P3[] = []; panes(q, w, d, 0.05, h - 0.075, 4, rows, 0.36, w * 0.085, 0.042); if (q.length) k.add(k.soup(q), { color: col, emit: em, anim: 'window' }) } })
    k.lamp(x - w / 2 - 0.13, y + 0.1, z + k.rnd(-0.05, 0.05), { color: '#FFB055', power: 0.62, reach: 0.5 })
  }
  k.add(k.sphere(0.016, 6, 4), { color: '#ff5a40', emit: 0.9, anim: 'beacon' }, { x: -1.05, y: height(-1.05, -0.32) + 0.99, z: -0.32 })
  // ---- a ski plane on the frozen lake to the south-west of downtown, and a moose with her calf
  const px = -1.5, pz = 1.72; spots.push([px, pz, 0.45], [px - 0.4, pz - 0.05, 0.36])
  k.in({ x: px, y: height(px, pz) + 0.02, z: pz, ry: 2.75, s: 0.95 }, () => {
    const body = { color: '#c98a35', grain: 0.1, metal: 0.2 }, wing = { color: '#d9cfb8', grain: 0.1 }
    k.add(k.hull([[0.2, 0.1, -0.03], [0.2, 0.1, 0.03], [0.2, 0.16, -0.03], [0.2, 0.16, 0.03], [0.05, 0.085, -0.04], [0.05, 0.085, 0.04], [0.04, 0.2, -0.035], [0.04, 0.2, 0.035], [-0.06, 0.2, -0.035], [-0.06, 0.2, 0.035], [-0.32, 0.14, -0.01], [-0.32, 0.14, 0.01], [-0.32, 0.17, 0], [-0.08, 0.09, -0.035], [-0.08, 0.09, 0.035]]), body)
    k.add(k.box(0.13, 0.016, 0.82, 0), wing, { x: 0.01, y: 0.2 }); k.add(k.box(0.07, 0.01, 0.26, 0), wing, { x: -0.29, y: 0.155 }); k.add(k.hull([[-0.24, 0.16, -0.004], [-0.24, 0.16, 0.004], [-0.33, 0.16, -0.004], [-0.33, 0.16, 0.004], [-0.3, 0.27, -0.004], [-0.3, 0.27, 0.004], [-0.345, 0.27, -0.004], [-0.345, 0.27, 0.004]]), body)
    for (const s of [-1, 1]) { k.add(k.bar([0.05, 0.1, s * 0.03], [0.06, 0.02, s * 0.085], 0.008, 4), '#3a3f48'); k.add(k.hull([[-0.06, 0.0, s * 0.07], [-0.06, 0, s * 0.105], [0.13, 0, s * 0.07], [0.13, 0, s * 0.105], [0.18, 0.03, s * 0.0875], [-0.06, 0.014, s * 0.0875], [0.12, 0.014, s * 0.0875]]), '#8a4a38'); k.add(k.bar([0.02, 0.1, s * 0.035], [0.01, 0.2, s * 0.24], 0.006, 4), '#3a3f48'); k.window(0.0, 0.135, s * 0.026, 0.07, 0.045, { ry: s > 0 ? 0 : Math.PI, emit: 0.7 }) }
    k.add(k.box(0.008, 0.2, 0.018, 0), '#2c3038', { x: 0.208, y: 0.03 }); k.lamp(0.1, 0.2, 0.5, { power: 0.7, reach: 0.6 })
  })
  const moose = (x: number, z: number, s: number, ry: number) => k.in({ x, y: height(x, z) - 0.01, z, ry, s }, () => { const c = { color: '#5c4030', grain: 0.5 }
    k.add(k.hull([[-0.13, 0.17, -0.03], [-0.13, 0.17, 0.03], [-0.12, 0.27, 0], [0.02, 0.15, -0.045], [0.02, 0.15, 0.045], [0.1, 0.16, -0.035], [0.1, 0.16, 0.035], [0.08, 0.31, 0], [0.02, 0.29, -0.02], [0.02, 0.29, 0.02], [0.14, 0.22, 0]]), c); k.add(k.hull([[0.1, 0.23, -0.018], [0.1, 0.23, 0.018], [0.08, 0.3, 0], [0.18, 0.27, -0.016], [0.18, 0.27, 0.016], [0.17, 0.325, 0]]), c); k.add(k.hull([[0.15, 0.28, -0.018], [0.15, 0.28, 0.018], [0.15, 0.33, -0.012], [0.15, 0.33, 0.012], [0.27, 0.22, -0.014], [0.27, 0.22, 0.014], [0.285, 0.255, 0], [0.26, 0.27, 0]]), c)
    for (const e of [-1, 1]) { k.add(k.cone(0.012, 0.05, 4), c, { x: 0.15, y: 0.32, z: e * 0.018, rx: e * 0.5 }); for (const l of [-0.1, 0.08]) k.add(k.bar([l, 0.18, e * 0.025], [l + 0.005, 0, e * 0.025], 0.011, 4), { ...c, color: '#8a7360' }) } })
  moose(-1.95, 0.72, 0.95, -1.35); moose(-1.98, 0.42, 0.62, -1.7); spots.push([-1.95, 0.6, 0.33], [-1.75, 0.6, 0.2])

  // houses with snowy roofs, thinning towards the foothills
  for (let i = 0, made = 0; i < 1500 && made < 118; i++) {
    const x = k.rnd(-1.95, 0.95), z = k.rnd(-2.9, 2.9), y = height(x, z); if (x < coast(z) + 0.2 || y > 0.62 || Math.hypot(x, z) > 3.7 || !free(x, z, 0.085) || k.rnd() > 0.35 + glow(x, z) || (x < -1.15 && z > 1.35)) continue
    made++; spots.push([x, z, 0.085]); const w = k.rnd(0.13, 0.19), d = k.rnd(0.1, 0.13), h = k.rnd(0.06, 0.1), r = d * 0.42, a = w / 2, b = d / 2, o = 0.018
    k.in({ x, y: y - 0.015, z, ry: k.pick([0, Math.PI / 2]) + 0.06 + k.rnd(-0.12, 0.12) }, () => {
      const S: P3[] = [[-a, 0, b], [a, 0, b], [a, h, b], [-a, 0, b], [a, h, b], [-a, h, b], [a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, 0, -b], [-a, h, -b], [a, h, -b], [a, 0, b], [a, 0, -b], [a, h, -b], [a, 0, b], [a, h, -b], [a, h, b], [-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, 0, -b], [-a, h, b], [-a, h, -b], [a, h, b], [a, h, -b], [a, h + r, 0], [-a, h, -b], [-a, h, b], [-a, h + r, 0]]
      k.add(k.soup(S), { color: k.pick(['#8c4f3a', '#4f6f86', '#b08a5a', '#6f7f6a', '#a39a8c', '#7a5a48']), grain: 0.3, vary: 0.1 })
      const A = a + o, B = b + o * 1.6, H = h - 0.012, T = h + r + 0.018; k.add(k.soup([[-A, H, B], [A, H, B], [A, T, 0], [-A, H, B], [A, T, 0], [-A, T, 0], [A, H, -B], [-A, H, -B], [-A, T, 0], [A, H, -B], [-A, T, 0], [A, T, 0]]), { color: '#d8e3ea', grain: 0.3 })
      const q: P3[] = []; panes(q, w, d, h * 0.3, h * 0.3, 2, 1, 0.62, 0.02, 0.036); if (q.length) k.add(k.soup(q), { color: k.pick(['#FFB24A', '#FFC878', '#ff9f4a']), emit: k.rnd(0.55, 0.9), anim: 'window' })
    })
    if (made % 3 === 0) k.lamp(x - 0.12, y + 0.1, z, { color: '#FFAA45', power: 0.5, reach: 0.42 })
  }
  // the star of lights on the northern slope
  { const cx = 1.05, cz = -2.12, pts: P2[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28319, r = i % 2 ? 0.115 : 0.27; return [Math.sin(a) * r, Math.cos(a) * r] }), T = 0.62; let base = 0; for (let i = -2; i <= 2; i++) base = Math.max(base, height(cx, cz + i * 0.1))
    k.in({ x: cx - 0.2, y: base + 0.24, z: cz, ry: -Math.PI / 2 + 0.1, rx: -T }, () => { for (let i = 0; i < 10; i++) { const a = pts[i], b = pts[(i + 1) % 10]; for (let j = 0; j < 3; j++) k.add(k.box(0.024, 0.024, 0.024, 0), { color: '#FFF0CF', emit: 1 }, { x: lerp(a[0], b[0], j / 3), y: lerp(a[1], b[1], j / 3), z: 0.03 }) } k.lamp(0, 0, 0.18, { color: '#FFEBC4', power: 0.85, reach: 0.6 }) }) }

  // ---- white and black spruce, birch scrub; thick on the hillside, in belts through the city
  let made = 0
  for (let i = 0; i < 3600 && made < 235; i++) {
    const x = k.rnd(-2.2, 1.7), z = k.rnd(-3.7, 3.7), y = height(x, z), hill = x > 0.35
    if (y < 0.1 || y > 1.02 || Math.hypot(x, z) > 4.15 || x < coast(z) + 0.1 || !free(x, z, 0.06) || k.noise(x * 1.6 + 2, z * 1.6) < (hill ? -0.12 : 0.12) || Math.hypot(x - 0.95, z + 2.12) < 0.33) continue
    made++; fir(k, x, z, y - 0.03, k.rnd(0.24, 0.5) * (hill ? 0.8 : 1), k.pick(['#24483b', '#2d5644', '#1f4035']), k.pick(['#c4d5df', '#8fb0b4', '#d3e0e7']), 0.8)
  }
  k.foliage(90, () => { const x = k.rnd(-2.2, 0.6), z = k.rnd(-3.4, 3.4), y = height(x, z); return y < 0.09 || Math.hypot(x, z) > 4.1 || !free(x, z, 0.03) ? null : [x, z, y - 0.01, k.rnd(0.09, 0.17)] }, { kinds: ['tuft', 'bush'], leaf: ['#7a5a44', '#5c5648', '#8d6a4a'] })
  // the coastal trail and its lamps
  for (let i = 0; i < 13; i++) { const z = lerp(-2.7, 2.7, i / 12), x = coast(z) + 0.17; if (free(x, z, 0.02)) k.lantern(x, z, { y: height(x, z) - 0.02, h: 0.15, power: 0.55 }) }
  // the glow of the city on the lower slopes
  for (const [x, z, p] of [[0.55, -0.75, 0.8], [0.6, 0.1, 0.8], [0.6, 0.95, 0.8], [0.7, 1.9, 0.6], [0.6, -1.65, 0.6]] as P3[]) k.lamp(x, height(x, z) + 0.3, z, { color: '#ffb765', power: p, reach: 1.05 })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 12; i++) k.mist(k.rnd(0.4, 1.0), k.rnd(0.6, 1.1), k.rnd(-2.6, 2.6), k.rnd(0.45, 0.85), 0.13)
}
