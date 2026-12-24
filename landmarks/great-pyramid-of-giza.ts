import { type Kit, type P3, mix, smooth } from '../tools/kit.ts'

// The Giza plateau seen from the east. Khufu (base 230 m, 146 m tall, now without its top) stands in front, to the north-east;
// Khafre with its cap of smooth casing lies south-west of it, Menkaure further south-west. Three queens' pyramids and the Sphinx on the east side.
export const meta = { viewFrom: 80, height: 2.9, radius: 4.5, sacred: true }

/** A light date palm: soft shared normals, so that it costs few points. */
function palm(k: Kit, x: number, z: number, s: number, y: number) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const L = k.rnd(0.05, 0.25), h = k.rnd(1.35, 1.65), N = 11
    k.add(k.tube([[0, 0, 0], [L * 0.25, h * 0.5, 0], [L, h, 0]], 0.05, 5, true, 5), { color: '#6b553e', grain: 0.9 })
    const p: P3[] = [], n: P3[] = []
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + k.rnd(0.35), d = k.rnd(0.55, 0.78), up = i % 2 ? 0.42 : 0.12, c = Math.cos(a), t = Math.sin(a)
      const mid = (u: number): P3 => [L + c * d * u, h + up * Math.sin(u * 2.3) - 0.6 * u * u * d, t * d * u], side = (u: number, e: number): P3 => { const m = mid(u), w = 0.1 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.86 * u)); return [m[0] - t * w * e, m[1] - w * 0.55, m[2] + c * w * e] }
      for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { const u = j / 3, v = (j + 1) / 3; p.push(mid(u), mid(v), side(v, e), mid(u), side(v, e), side(u, e)); for (let q = 0; q < 6; q++) n.push([c * 0.35 - t * e * 0.4, 0.8, t * 0.35 + c * e * 0.4]) }
    }
    const g = k.soup(p), at = g.getAttribute('normal'); n.forEach((v, i) => at.setXYZ(i, ...v))
    k.add(g, { color: k.pick(['#3f7a3e', '#34692f', '#4a8244']), grain: 0.2, anim: 'sway' })
    for (let i = 0; i < 3; i++) k.add(k.cone(0.045, 0.12, 5), { color: '#a8642c', grain: 0.5 }, { x: L + k.rnd(-0.07, 0.07), y: h - 0.14, z: k.rnd(-0.07, 0.07) })
  })
}

const STONE = ['#bfa06c', '#b09160', '#cbb07e', '#a48453', '#b99a6e']
export function build(k: Kit) {
  const ground = (x: number, z: number) => 0.17 + 0.1 * k.fbm(x * 0.7 + 4, z * 0.7, 3) + 0.018 * Math.sin((x * 0.8 + z) * 9 + 3 * k.noise(x, z)) - 0.22 * smooth(2.5, 4.4, x) + 0.05 * smooth(0, -3, x)
  k.island({ radius: 4.5, rings: 28, height: ground, grain: 0.55, moss: 0, color: (x, z) => mix(mix(mix('#8f6a3c', '#b98e55', 0.5 + 0.5 * k.noise(x * 1.7, z * 1.7)), '#6d5133', 0.35 * smooth(0.1, 0.6, k.noise(x * 4, z * 4 + 9))), '#1d2b30', 0.92 * smooth(3.75, 4.45, Math.hypot(x, z) + 0.25 * k.noise(x * 1.5, z * 1.5))) })

  /** Courses of separate blocks, each a little out of line, with worn corners. */
  const stepped = (B: number, H: number, n: number, o: { from?: number; to?: number; w?: number; rough?: number; colors?: string[] } = {}) => {
    const ch = H / n, half = (i: number) => (B / 2) * (1 - i / n), rough = o.rough ?? 0.014, to = o.to ?? n, wide = o.w ?? 0.2
    const h0 = half(o.from ?? 0) - 0.05, h1 = Math.max(0.01, half(to) - 0.05)
    k.add(k.frustum(h0 * 2, h0 * 2, h1 * 2, h1 * 2, (to - (o.from ?? 0)) * ch - 0.02), { color: '#7d6440', grain: 0.8 }, { y: (o.from ?? 0) * ch })
    for (let i = o.from ?? 0; i < to; i++) for (let s = 0; s < 4; s++) k.in({ ry: (s * Math.PI) / 2 }, () => {
      // the east and north sides face the visitor and get the finer stones; every face leans back a little, as worn stone does
      const a = half(i), b = half(i + 1) - 0.05, y0 = i * ch - 0.004, band = k.pick(o.colors ?? STONE), lean = (half(i) - half(i + 1)) * 0.42, w = s === 1 || s === 2 ? wide : wide * 2.1
      for (let u = -a; u < a - 0.02;) {
        let v = Math.min(a, u + k.rnd(0.6, 1.5) * w); if (a - v < 0.05) v = a
        const edge = Math.min(a + u, a - v) < 0.03, out = a + k.rnd(-rough, rough) - (edge ? k.rnd(0, 0.035) : 0), y1 = (i + 1) * ch - k.rnd(0, 0.35) * rough
        {
          const L = u + (edge && u < -a + 0.01 ? a - out : 0), R = v - (edge && v > a - 0.01 ? a - out : 0)
          const t = out - lean, q: P3[] = [[L, y0, out], [R, y0, out], [R, y1, t], [L, y0, out], [R, y1, t], [L, y1, t], [L, y1, t], [R, y1, t], [R, y1, b], [L, y1, t], [R, y1, b], [L, y1, b]]
          k.add(k.soup(q), { color: k.rnd() < 0.55 ? band : k.pick(o.colors ?? STONE), grain: 0.75, vary: 0.13 })
        }
        u = v
      }
    })
  }

  // ---------- Khufu
  const KX = 0.72, KZ = -0.28, KB = 4.0, KH = 2.55, KY = 0.12
  k.in({ x: KX, y: KY, z: KZ }, () => {
    stepped(KB, KH, 30, { to: 28, w: 0.27 })
    // the flat, broken top
    k.add(k.box(0.25, 0.05, 0.25, 0), { color: STONE[1], grain: 0.8 }, { y: 2.345 }); for (const [x, z, h] of [[-0.05, 0.05, 0.05], [0.05, -0.05, 0.035], [0.05, 0.055, 0.06]]) k.add(k.box(0.09, h, 0.085, 0), { color: k.pick(STONE), grain: 0.8 }, { x, z, y: 2.39 })
    // low foundation course of white casing stones that still lies along the foot
    for (const s of [0, 1, 2, 3]) k.in({ ry: (s * Math.PI) / 2 }, () => { for (let u = -1.95; u < 1.95; u += 0.3) if (k.rnd() < 0.6) k.add(k.box(0.27, 0.05, 0.12, 0), { color: '#cdb487', grain: 0.5 }, { x: u, y: -0.01, z: 2.05 }) })
    // the old entrance on the north face, under its big gable stones
    k.in({ x: 0.12, y: 0.32, z: -1.78, ry: Math.PI }, () => {
      k.add(k.box(0.17, 0.15, 0.03, 0), { color: '#5a3f22', grain: 0.6 }, { z: -0.05 })
      for (const s of [-1, 1]) k.add(k.box(0.05, 0.24, 0.14, 0), { color: '#c9a56e', grain: 0.7 }, { x: s * 0.085, y: 0.12, z: 0.02, rz: s * 0.85 })
      k.lamp(0, 0.07, 0.16, { power: 0.5, reach: 0.4 })
    })
    // floodlights along the foot: a pool of light, then dark, then a pool
    for (const u of [-1.6, -0.5, 0.6, 1.65]) k.lamp(2.0 + 0.42, 0.1, u, { power: 3.5, reach: 0.95, color: '#ffbd6b' })
    for (const u of [-1.3, 0.1, 1.4]) k.lamp(u, 0.1, -2.42, { power: 2.9, reach: 0.9, color: '#ffbd6b' })
    for (const u of [-1.0, 0.8]) { k.lamp(u, 0.1, 2.42, { power: 2.6, reach: 1.0, color: '#ffb563' }); k.lamp(-2.42, 0.1, u, { power: 2.4, reach: 1.0, color: '#ffb563' }) }
  })

  // ---------- Khafre, on slightly higher ground, with the smooth casing left at the top
  k.in({ x: -2.32, y: 0.2, z: 2.0 }, () => {
    const B = 2.02, H = 1.46
    stepped(B, H, 20, { to: 15, w: 0.28, rough: 0.012 })
    const t = 15 / 20, c = B * (1 - t) + 0.09
    k.add(k.frustum(c, c, 0.012, 0.012, H * (1 - t) + 0.05), { color: '#d9c6a0', grain: 0.35 }, { y: H * t - 0.01 })
    for (let i = 0; i < 4; i++) k.in({ ry: (i * Math.PI) / 2, y: H * t - 0.03 }, () => { for (let u = -c / 2; u < c / 2 - 0.04; u += 0.085) if (k.rnd() < 0.75) k.add(k.box(0.075, k.rnd(0.025, 0.05), 0.05, 0), { color: '#cbb58a', grain: 0.5 }, { x: u + 0.04, z: c / 2 - 0.035, y: -0.03 - k.rnd(0.03) }) })
    for (const u of [-0.6, 0.5]) { k.lamp(1.32, 0.08, u, { power: 2.3, reach: 0.85, color: '#ffb05c' }); k.lamp(u, 0.08, 1.42, { power: 1.8, reach: 0.75, color: '#ffb05c' }) }
    k.lamp(-0.2, 0.08, -1.4, { power: 1.1, reach: 0.7, color: '#ffb05c' }); k.lamp(-1.4, 0.08, 0, { power: 1.1, reach: 0.7, color: '#ffb05c' })
  })

  // ---------- Menkaure and its three queens
  k.in({ x: -2.55, y: 0.02, z: 3.45 }, () => {
    stepped(0.95, 0.62, 10, { w: 0.26, rough: 0.012 })
    k.lamp(0.68, 0.12, 0.05, { power: 0.9, reach: 0.5, color: '#ffb05c' }); k.lamp(0, 0.12, -0.7, { power: 0.7, reach: 0.45, color: '#ffb05c' })
  })

  // ---------- the queens' pyramids east of Khufu, worn down to stumps
  for (const [z, h, n] of [[-1.2, 0.3, 6], [-0.65, 0.33, 7], [-0.08, 0.4, 7]] as const) k.in({ x: 3.28, y: 0.02, z }, () => {
    stepped(0.5, h * 1.25, n, { to: n - 2, w: 0.2, rough: 0.016 })
    k.lamp(0.36, 0.08, 0.1, { power: 0.55, reach: 0.35, color: '#ffc27a' })
  })

  // ---------- the Sphinx, looking east from its hollow
  k.in({ x: 3.2, y: 0.0, z: 0.98, s: 1.15 }, () => {
    const st = { color: '#b48a55', grain: 0.8, vary: 0.05 }
    k.add(k.hull([[-0.55, 0, -0.17], [-0.55, 0, 0.17], [-0.5, 0.24, -0.1], [-0.5, 0.24, 0.1], [0.24, 0, -0.17], [0.24, 0, 0.17], [0.22, 0.26, -0.12], [0.22, 0.26, 0.12], [-0.3, 0.29, 0], [0.18, 0.3, 0]]), st)
    for (const s of [-1, 1]) { k.add(k.box(0.52, 0.085, 0.09, 0.015), st, { x: 0.44, z: s * 0.12 }); k.add(k.hull([[-0.58, 0, s * 0.1], [-0.58, 0, s * 0.24], [-0.25, 0, s * 0.1], [-0.22, 0, s * 0.24], [-0.5, 0.17, s * 0.15], [-0.36, 0.19, s * 0.15]]), st) }
    for (let i = 0; i < 4; i++) k.add(k.box(0.76, 0.012, 0.36 - i * 0.05, 0), { color: '#96703f', grain: 0.8 }, { x: -0.16, y: 0.05 + i * 0.055 })
    // neck, face and the striped headcloth: wide at the shoulders, a brow band, shaded eyes, the lost nose
    k.add(k.cyl(0.08, 0.12, 0.14, 8), st, { x: 0.2, y: 0.24 })
    const cloth = { color: '#a87d49', grain: 0.6 }
    k.add(k.hull([[0.13, 0.575, -0.075], [0.13, 0.575, 0.075], [0.25, 0.56, -0.07], [0.25, 0.56, 0.07], [0.05, 0.5, -0.1], [0.05, 0.5, 0.1], [0.2, 0.47, -0.135], [0.2, 0.47, 0.135], [0.06, 0.3, -0.17], [0.06, 0.3, 0.17], [0.19, 0.32, -0.19], [0.19, 0.32, 0.19]]), cloth)
    for (const q of [-1, 1]) { k.add(k.hull([[0.19, 0.34, q * 0.09], [0.19, 0.34, q * 0.19], [0.25, 0.22, q * 0.07], [0.25, 0.22, q * 0.14], [0.27, 0.33, q * 0.09], [0.25, 0.33, q * 0.17]]), cloth); for (let i = 0; i < 4; i++) k.add(k.box(0.012, 0.012, 0.06, 0), { color: '#7d5a30' }, { x: 0.262 - i * 0.004, y: 0.25 + i * 0.05, z: q * (0.1 + i * 0.012), rx: q * 0.2 }) }
    k.add(k.at(k.sphere(0.09, 12, 9), { sy: 1.28, sz: 0.95 }), { color: '#c79a62', grain: 0.35 }, { x: 0.225, y: 0.325 })
    k.add(k.box(0.03, 0.03, 0.16, 0), { color: '#b98a52', grain: 0.4 }, { x: 0.275, y: 0.512 })
    for (const q of [-1, 1]) k.add(k.box(0.012, 0.016, 0.034, 0), { color: '#4d3218' }, { x: 0.302, y: 0.462, z: q * 0.034 })
    k.add(k.box(0.02, 0.035, 0.022, 0), { color: '#b98a52', grain: 0.4 }, { x: 0.308, y: 0.42 }); k.add(k.box(0.01, 0.007, 0.042, 0), { color: '#7d5a30' }, { x: 0.309, y: 0.388 })
    k.lamp(0.62, 0.2, 0.0, { power: 1.0, reach: 0.5, color: '#ffc27a' }); k.lamp(0.0, 0.1, -0.38, { power: 0.8, reach: 0.45, color: '#ffb566' }); k.lamp(0.0, 0.1, 0.4, { power: 0.8, reach: 0.45, color: '#ffb566' })
  })

  // ---------- flat-topped tombs west of Khufu, loose blocks, palms and the edge of the village
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.add(k.frustum(0.34, 0.17, 0.31, 0.14, 0.09), { color: k.pick(STONE), grain: 0.8 }, { x: -2.0 - j * 0.48, y: ground(-2 - j * 0.48, -2.2 + i * 0.4) - 0.01, z: -2.1 + i * 0.4, ry: Math.PI / 2 + k.rnd(-0.04, 0.04) })
  const stone = (d: number) => k.hull(Array.from({ length: 9 }, (_, i): P3 => { const a = i * 2.4, h = (i % 3) * 0.3; return [Math.cos(a) * d * k.rnd(0.32, 0.55), h * d, Math.sin(a) * d * k.rnd(0.32, 0.55)] }))
  for (let i = 0; i < 54; i++) { const a = k.rnd(6.283), r = k.rnd(2.6, 4.1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x - KX) < 2.12 && Math.abs(z - KZ) < 2.12) continue; if (x > 2.7 && Math.abs(z) < 1.4) continue; k.add(stone(k.rnd(0.05, 0.13)), { color: k.pick(STONE), grain: 0.8 }, { x, y: ground(x, z) - 0.02, z, ry: k.rnd(6) }) }
  for (const [x, z, s] of [[3.5, -1.85, 0.42], [3.72, -1.68, 0.33], [3.42, -2.2, 0.36], [3.0, -2.75, 0.4], [2.95, 1.75, 0.36], [2.75, 2.6, 0.42], [3.0, 2.45, 0.32]]) palm(k, x, z, s, ground(x, z) - 0.05)
  for (const [x, z, w, h] of [[3.62, -2.02, 0.22, 0.15], [3.3, -2.5, 0.2, 0.12], [3.05, -2.42, 0.2, 0.2], [3.85, -1.55, 0.17, 0.12], [2.8, -3.0, 0.2, 0.14]]) k.in({ x, y: ground(x, z) - 0.05, z, ry: k.rnd(-0.2, 0.2) }, () => {
    k.add(k.box(w, h, w * 0.9, 0), { color: k.pick(['#a77f55', '#b89468', '#94704a']), grain: 0.5 }); k.add(k.box(w * 0.5, 0.05, w * 0.4, 0), '#9c7a52', { x: -w * 0.15, y: h }); for (const s of [-1, 1]) k.window(w / 2, h * 0.4, s * w * 0.22, 0.026, 0.045, { ry: Math.PI / 2, emit: 0.5 }); k.lamp(w / 2 + 0.12, 0.1, 0, { power: 0.4, reach: 0.4 })
  })
  // dry scrub by the village wells, nothing on the plateau itself
  k.foliage(46, i => { const [cx, cz] = [[3.4, -2.0], [3.0, -2.7], [2.85, 2.55]][i % 3], x = cx + k.rnd(-0.5, 0.5), z = cz + k.rnd(-0.4, 0.4); return Math.hypot(x, z) > 4.05 ? null : [x, z, ground(x, z) - 0.04, k.rnd(0.08, 0.17)] }, { kinds: ['tuft', 'bush', 'tuft'], leaf: ['#6f7a3e', '#8a8147', '#55703a'] })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.08, Math.sin(a) * 4.15, k.rnd(0.7, 1.15), 0.3, '#a9b4bd') }
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-2.6, -0.9), 0.3, k.rnd(1.6, 3.2), k.rnd(0.5, 0.8), 0.1, '#c0b299')
}
