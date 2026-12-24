import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// El Castillo (the temple of Kukulcan). Nine terraces with rounded corners, a stairway on each of the four sides, a temple on top.
// Real sizes: 55 m along the base, 30 m high with the temple. The north side, with the two serpent heads, faces about 22 degrees east of north.
export const meta = { viewFrom: 358, height: 4.35, radius: 4.5, sacred: true }
export const bakeOptions = { fine: 0.3, coarse: 1.3 }

const TURN = -22 * Math.PI / 180, BASE = 2.18, TOP = 0.98, H = 2.42
export function build(k: Kit) {
  const stone = { color: '#b7a88c', grain: 0.95, moss: 0.3, vary: 0.07 }, pale = { color: '#c9bb9d', grain: 0.8, moss: 0.18, vary: 0.1 }, old = { color: '#978a72', grain: 1, moss: 0.45, vary: 0.08 }
  const nearPath = (x: number, z: number) => Math.max(smooth(0.42, 0.25, Math.abs(x + 0.4 * (z + 2)) + 0.12 * k.noise(x * 2, z * 2)) * smooth(-1.6, -2.4, z), smooth(3.15, 2.75, Math.hypot(x, z)) * smooth(-0.5, 0.35, k.noise(x * 1.7 + 4, z * 1.7)) * 0.75)
  k.island({ radius: 4.5, rings: 24, height: (x, z) => 0.06 + 0.03 * k.noise(x * 1.4, z * 1.4), grain: 0.85, moss: 0.5, color: (x, z) => mix(mix('#3a5c30', '#5f7c3c', 0.5 + 0.6 * k.noise(x * 2.2, z * 2.2)), '#a8946c', nearPath(x, z)) })

  k.in({ y: 0.05, ry: TURN }, () => {
    // ---- nine terraces: battered walls with rounded corners, a cornice, and sunken panels
    const outline = (h: number, r: number): P2[] => { const o: P2[] = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= 3; i++) { const a = c * Math.PI / 2 + (i / 3) * Math.PI / 2, s = [[1, 1], [1, -1], [-1, -1], [-1, 1]][c]; o.push([s[0] * (h - r) + Math.sin(a) * r, s[1] * (h - r) + Math.cos(a) * r]) } return o }
    const worn = (p: P2, y: number): P3 => { const f = 1 + 0.012 * k.noise(p[0] * 3, y * 4, p[1] * 3); return [p[0] * f, y + 0.008 * k.noise(p[0] * 5, p[1] * 5), p[1] * f] }
    const band = (a: P2[], ya: number, b: P2[], yb: number) => k.soup(a.flatMap((p, i) => { const j = (i + 1) % a.length, A = worn(p, ya), B = worn(a[j], ya), C = worn(b[j], yb), D = worn(b[i], yb); return [A, B, C, A, C, D] }))
    const th = H / 9
    for (let t = 0; t < 9; t++) {
      const h = lerp(BASE, TOP + 0.13, t / 8), y = t * th, n = t < 8 ? lerp(BASE, TOP + 0.13, (t + 1) / 8) : 0, r = 0.24
      const o = outline(h, r)
      k.add(band(o, y + th * 0.78, outline(h - 0.006, r), y + th), pale)
      if (n) k.add(band(outline(h - 0.006, r), y + th, outline(n - 0.03, r), y + th + 0.004), old)
      else k.add(k.box(2 * h - 0.06, 0.03, 2 * h - 0.06, 0), pale, { y: y + th - 0.026 })
      // the wall below: round corners, and between them raised slabs that leave the famous sunken panels
      for (let c = 0; c < 4; c++) k.add(k.soup([0, 1, 2].flatMap(e => { const a = o[c * 4 + e], b = o[c * 4 + e + 1]; return [worn(a, y), worn(b, y), worn(b, y + th * 0.78), worn(a, y), worn(b, y + th * 0.78), worn(a, y + th * 0.78)] })), stone)
      const m = t < 5 ? 3 : 2, x0 = 0.5, x1 = h - r, gap = 0.075, w = (x1 - x0 - gap * (m + 1)) / m
      for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => { for (const s of [-1, 1]) {
        const slab: P3[] = [], deep: P3[] = [], quad = (l: P3[], xa: number, za: number, xb: number, zb: number) => { const A = worn([s * xa, za], y), B = worn([s * xb, zb], y), C = worn([s * xb, zb], y + th * 0.78), D = worn([s * xa, za], y + th * 0.78); l.push(...(s > 0 ? [A, B, C, A, C, D] : [B, A, D, B, D, C])) }
        for (let i = 0; i <= m; i++) { const a = x0 + i * (w + gap), b = a + gap; quad(deep, a, h - 0.035, b, h - 0.035); if (i) quad(deep, a, h, a, h - 0.035); if (i < m) { quad(deep, b, h - 0.035, b, h); quad(slab, b, h, b + w, h) } else quad(deep, b, h - 0.035, b, h) }
        k.add(k.soup(slab), { ...pale, vary: 0.12 }); k.add(k.soup(deep), old)
      } })
    }
    // ---- four stairways with sloping balustrades (91 steps each in life, 30 here)
    const steps = 30, zTop = TOP + 0.12, zBot = BASE + 0.3, hw = 0.36
    for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => {
      const north = f === 2, q: P3[] = []
      for (let i = 0; i < steps; i++) { const y0 = (i / steps) * H, y1 = ((i + 1) / steps) * H, z0 = lerp(zBot, zTop, i / steps), z1 = lerp(zBot, zTop, (i + 1) / steps), j = 0.006 * k.noise(i * 1.7, f * 9); q.push([-hw, y0, z0 + j], [hw, y0, z0 - j], [hw, y1, z0 - j], [-hw, y0, z0 + j], [hw, y1, z0 - j], [-hw, y1, z0 + j], [-hw, y1, z0 + j], [hw, y1, z0 - j], [hw, y1, z1], [-hw, y1, z0 + j], [hw, y1, z1], [-hw, y1, z1]) }
      k.add(k.soup(q), { ...pale, color: '#c4b595' })
      for (const s of [-1, 1]) { const a = s * (hw + 0.012), b = s * (hw + 0.14); k.add(k.hull([[a, 0, zBot + 0.05], [b, 0, zBot + 0.05], [a, 0.13, zBot + 0.05], [b, 0.13, zBot + 0.05], [a, H + 0.08, zTop + 0.03], [b, H + 0.08, zTop + 0.03], [a, H + 0.08, zTop - 0.12], [b, H + 0.08, zTop - 0.12], [a, 0, zTop - 0.12], [b, 0, zTop - 0.12]]), stone); k.add(k.box(0.17, 0.05, 0.2, 0), pale, { x: s * (hw + 0.065), y: H + 0.07, z: zTop - 0.05 }) }
      if (north) for (const s of [-1, 1]) k.in({ x: s * (hw + 0.065), z: zBot + 0.05, s: 1.25 }, () => { // serpent heads with open jaws
        k.add(k.hull([[-0.075, 0, -0.05], [0.075, 0, -0.05], [-0.07, 0.05, -0.05], [0.07, 0.05, -0.05], [-0.05, 0, 0.3], [0.05, 0, 0.3], [-0.045, 0.035, 0.3], [0.045, 0.035, 0.3]]), pale)
        k.add(k.hull([[-0.08, 0.06, -0.05], [0.08, 0.06, -0.05], [-0.08, 0.2, -0.05], [0.08, 0.2, -0.05], [-0.075, 0.2, 0.1], [0.075, 0.2, 0.1], [-0.045, 0.11, 0.3], [0.045, 0.11, 0.3], [-0.04, 0.17, 0.3], [0.04, 0.17, 0.3], [-0.07, 0.06, 0.05], [0.07, 0.06, 0.05]]), pale)
        k.add(k.hull([[-0.03, 0.165, 0.3], [0.03, 0.165, 0.3], [-0.025, 0.23, 0.26], [0.025, 0.23, 0.26], [0, 0.16, 0.2]]), stone); k.add(k.box(0.05, 0.012, 0.3, 0), '#8c5a44', { y: 0.045, z: 0.13 })
        for (const e of [-1, 1]) { k.add(k.sphere(0.025, 7, 5), old, { x: e * 0.066, y: 0.14, z: 0.1 }); for (let i = 0; i < 3; i++) k.add(k.cone(0.012, 0.035, 4), '#d8ceb4', { x: e * 0.05, y: 0.075, z: 0.14 + i * 0.06, rz: Math.PI }) }
      })
      // floodlights: low beside each stair and towards the corners
      for (const s of [-1, 1]) { k.lamp(s * 0.85, 0.08, BASE + 0.42, { color: '#ffb765', power: 1.35, reach: 0.95 }); k.lamp(s * 1.75, 0.08, BASE + 0.4, { color: '#ffae58', power: 1.1, reach: 0.8 }) }
      k.lamp(0, 0.16, zBot + 0.42, { color: '#ffc078', power: north ? 1.7 : 1.1, reach: 0.95 })
      for (const s of [-1, 1]) k.lamp(s * 0.72, H * 0.56, lerp(BASE, TOP, 0.5) + 0.06, { color: '#ffb765', power: 0.5, reach: 0.55 })
    })
    // ---- the temple
    k.in({ y: H }, () => {
      const W = 0.62, D = 0.66, h1 = 0.36, wall = { ...stone, color: '#b9aa8d' }
      k.add(k.box(1.4, 0.05, 1.46, 0.01), pale); 
      k.in({ y: 0.05 }, () => {
        for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => {
          const north = f === 2, w = f % 2 ? D : W, d = f % 2 ? W : D, open = north ? 0.25 : 0.1
          for (const s of [-1, 1]) k.add(k.box(w - open, h1, 0.12, 0.008), wall, { x: s * (open + (w - open) / 2), z: d - 0.06 })
          k.add(k.box(open * 2 + 0.02, 0.07, 0.13, 0), pale, { y: h1 - 0.06, z: d - 0.06 })
          if (north) for (const s of [-1, 1]) { k.add(k.cyl(0.042, 0.048, h1 - 0.06, 8), pale, { x: s * 0.088, z: d - 0.06 }); k.add(k.box(0.11, 0.05, 0.16, 0.01), pale, { x: s * 0.088, z: d - 0.01 }) }
          k.add(k.box(open * 2, h1 - 0.06, 0.01, 0), { color: '#FF9E3E', emit: 0.5, anim: 'flicker' }, { z: d - 0.2 })
          k.lamp(0, 0.14, d + 0.16, { color: '#FFA94a', power: north ? 0.9 : 0.6, reach: 0.55 })
          // frieze: two mouldings with a panel band between
          for (let i = 0; i < 5; i++) k.add(k.box(w * 0.26, 0.1, 0.02, 0), { ...pale, vary: 0.15 }, { x: (i - 2) * w * 0.38, y: h1 + 0.065, z: d + 0.005 })
          for (let i = 0; i < 7; i++) k.add(k.box(0.055, 0.085, 0.04, 0), { ...pale, vary: 0.12 }, { x: (i - 3) * w * 0.29, y: h1 + 0.25, z: d - 0.03 })
        })
        k.add(k.box(W * 2 + 0.06, 0.055, D * 2 + 0.06, 0.01), pale, { y: h1 }); k.add(k.box(W * 2, 0.15, D * 2, 0), wall, { y: h1 + 0.04 }); k.add(k.box(W * 2 + 0.08, 0.06, D * 2 + 0.08, 0.012), pale, { y: h1 + 0.19 })
        k.add(k.box(W * 1.7, 0.03, D * 1.7, 0), old, { y: h1 + 0.24 })
      })
    })
  })

  // ---- neighbours: the Platform of Venus to the north, the Temple of the Warriors and its columns to the east
  k.in({ x: -1.3, z: -3.25, y: 0.05, ry: TURN }, () => {
    k.add(k.frustum(0.8, 0.8, 0.74, 0.74, 0.15), stone); k.add(k.box(0.8, 0.04, 0.8, 0.008), pale, { y: 0.15 })
    for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => { for (let i = 0; i < 4; i++) k.add(k.box(0.26, 0.045 * (4 - i), 0.04, 0), pale, { z: 0.38 + i * 0.038 }); for (const s of [-1, 1]) k.add(k.box(0.045, 0.17, 0.12, 0), stone, { x: s * 0.155, z: 0.42 }) })
    k.lamp(-0.3, 0.06, -0.72, { power: 0.6, reach: 0.5 }); k.lamp(0.6, 0.05, 0.1, { power: 0.45, reach: 0.45 })
  })
  k.in({ x: 3.35, z: -0.9, y: 0.05, ry: TURN - Math.PI / 2 }, () => {
    for (let i = 0; i < 3; i++) k.add(k.frustum(1.0 - i * 0.2, 0.9 - i * 0.2, 0.95 - i * 0.2, 0.85 - i * 0.2, 0.15), { ...stone, vary: 0.1 }, { y: i * 0.15, z: -0.35 })
    k.add(k.box(0.4, 0.16, 0.3, 0.01), pale, { y: 0.45, z: -0.4 })
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if (k.rnd() < 0.9) k.add(k.box(0.045, k.rnd(0.14, 0.24), 0.045, 0), pale, { x: (i - 3) * 0.15, z: 0.3 + j * 0.14, ry: k.rnd(-0.1, 0.1) })
    k.lamp(0.3, 0.08, 0.22, { power: 0.6, reach: 0.5 }); k.lamp(-0.35, 0.08, 0.22, { power: 0.6, reach: 0.5 })
  })

  // ---- the low Yucatan forest pressing in on every side, thicker to the south; dry-season grass near the stones
  const inside = (x: number, z: number, m: number) => { const c = Math.cos(TURN), s = Math.sin(TURN), u = x * c - z * s, v = x * s + z * c; return Math.max(Math.abs(u), Math.abs(v)) < BASE + m || (Math.min(Math.abs(u), Math.abs(v)) < 0.6 && Math.max(Math.abs(u), Math.abs(v)) < BASE + 0.5) }
  const free = (x: number, z: number, m: number) => !inside(x, z, m) && Math.hypot(x + 1.3, z + 3.25) > 0.7 && Math.hypot(x - 3.35, z + 0.75) > 0.78 && nearPath(x, z) < 0.6
  k.foliage(520, () => { const a = k.rnd(6.283), r = k.rnd(2.9, 4.2), x = Math.sin(a) * r, z = Math.cos(a) * r; return z < -1.2 || !free(x, z, 0.3) || k.noise(x * 1.6 + 9, z * 1.6) < -0.22 ? null : [x, z, 0.05, k.rnd(0.24, 0.46) * (z > 0.8 ? 1.2 : 0.85)] }, { kinds: ['tree', 'tree', 'bush'], leaf: ['#2f5f33', '#41743a', '#26502f', '#5a7c38'] })
  k.foliage(290, () => { const a = k.rnd(6.283), r = k.rnd(2.4, 4.1), x = Math.sin(a) * r, z = Math.cos(a) * r; return !free(x, z, 0.16) || k.noise(x * 2.1 + 2, z * 2.1) < -0.1 ? null : [x, z, 0.06, k.rnd(0.1, 0.27)] }, { kinds: ['bush', 'bush', 'bush', 'tuft', 'tuft', 'fern', 'flower'], leaf: ['#3b6b36', '#557a3a', '#2f5a34'], blossom: ['#e2603a', '#f0c55a'] })
  for (const [x, z] of [[3.1, 1.2], [-3.0, 1.0], [-3.3, -0.6], [2.2, 2.75], [0.6, -3.3]]) k.lamp(x, 0.12, z, { color: '#ffae58', power: 0.7, reach: 0.7 })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-2.6, 2.6), k.rnd(0.15, 0.4), k.rnd(2.4, 3.2), k.rnd(0.5, 0.9), 0.12)
}
