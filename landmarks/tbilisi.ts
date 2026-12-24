import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Tbilisi old town from the north-east, over the Mtkvari: the walls and towers of Narikala on their ridge with the church of
// Saint Nicholas inside, the houses with carved balconies stepping down below, and the brick domes of the sulphur baths, steaming.
export const meta = { viewFrom: 45, height: 4.1, radius: 4.5 }
export const bakeOptions = { fine: 0.3, coarse: 1.35 }

const STONE = ['#c4a06c', '#b8925e', '#cfae7c', '#ad8a5a'], ROOF = ['#8e4632', '#7a3e30', '#5d6f66', '#9a5238', '#6e6a66'], WALLS = ['#c9a27a', '#b7c0b4', '#8fa9b5', '#c98d76', '#d2b98c', '#a9b98f', '#c7a5a0']
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const block = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y) => y > -0.5)
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

/** The land, in the visitor's own directions: x to the right, z towards the visitor. */
export function build(k: Kit) {
  k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k))
}

function scene(k: Kit) {
  const crest = (x: number) => (2.05 + 0.6 * smooth(-1.9, 2.3, x)) * smooth(3.95, 2.75, Math.abs(x + 0.1))
  const land = (x: number, z: number) => {
    const n = k.fbm(x * 1.4 + 7, z * 1.4, 4), crag = 0.2 * Math.abs(k.fbm(x * 3.2, z * 2 + 3, 3))
    const town = 0.13 + 1.2 * smooth(3.0, 0.0, z) * smooth(4.2, 3.0, Math.abs(x)) + 0.04 * n
    const rock = crest(x) * smooth(0.12, -0.72, z + 0.35 * n + crag) * smooth(-3.5, -2.2, z) * (1 + 0.02 * n)
    return lerp(-0.2, Math.max(town * smooth(-3.6, -2.4, z), rock), smooth(3.62, 3.3, z + 0.12 * Math.sin(x * 1.6)))
  }
  const G = (x: number, z: number) => { const r = Math.hypot(x, z) / 4.5; return land(x, z) * smooth(1, 0.8, r) - 0.16 * smooth(0.8, 1, r) }
  k.island({ radius: 4.5, rings: 29, height: land, grain: 0.95, moss: 0.35, color: (x, z, y, steep) => {
    const cliff = smooth(0.7, 1.7, steep), green = mix('#46583a', '#6a6d42', 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4)), rock = mix('#7d6a50', '#a58c69', 0.5 + 0.5 * Math.sin(y * 15 + 3 * k.noise(x * 2, z * 2)))
    const c = z > 0.15 && cliff < 0.5 ? mix('#7f6a52', green, smooth(-0.1, 0.4, k.noise(x * 1.8 + 3, z * 1.8))) : mix(green, rock, cliff)
    return mix(c, '#14252c', 0.9 * smooth(3.85, 4.45, Math.hypot(x, z)))
  } })
  // the river: only in front
  const wet: P3[] = []
  for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) { const X = (a: number, b: number): P3 => { const z = 3.15 + b * 1.25, hw = Math.sqrt(Math.max(0.01, 4.42 * 4.42 - z * z)), x = -hw + 2 * hw * a; return [x, 0.05 - 0.1 * smooth(3.9, 4.42, Math.hypot(x, z)), z] }; const a = i / 18, b = (i + 1) / 18, c = j / 4, d = (j + 1) / 4; wet.push(X(a, c), X(a, d), X(b, d), X(a, c), X(b, d), X(b, c)) }
  k.water(k.soup(wet), { color: '#0d3f52', foam: 0.1 })
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 12 }) // these hold the four mirror places in the water, so that it stays blue
  for (let i = 0; i < 50; i++) { const x = k.rnd(-2.5, 2.5), z = k.rnd(3.5, 4.0), w = k.rnd(0.05, 0.16), d = k.rnd(0.008, 0.018); k.add(k.soup([[x, 0.056, z], [x, 0.056, z + d], [x + w, 0.056, z + d], [x, 0.056, z], [x + w, 0.056, z + d], [x + w, 0.056, z]]), { color: '#e09a4c', emit: k.rnd(0.08, 0.18), anim: 'twinkle' }) }

  // ---------- Narikala
  const merlon = (x: number, y: number, z: number, ry: number, s = 1) => { if (k.rnd() < 0.88) k.add(block(k, 0.075 * s, k.rnd(0.06, 0.09) * s, 0.07), { color: k.pick(STONE), grain: 0.8 }, { x, y, z, ry }) }
  const run = (a: P2, b: P2, h: number, thick = 0.14) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 0.29)), ry = -Math.atan2(b[1] - a[1], b[0] - a[0])
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), top = Math.max(G(x, z), G(x - 0.1, z), G(x + 0.1, z)) + h + k.rnd(-0.03, 0.03), foot = Math.min(G(x, z + 0.15), G(x, z - 0.15), G(x, z)) - 0.12
      k.add(block(k, len / n + 0.012, top - foot, thick), { color: k.pick(STONE), grain: 0.75, moss: 0.08, vary: 0.1 }, { x, y: foot, z, ry })
      for (const s of [-1, 1]) merlon(x + Math.cos(ry) * s * 0.072, top - 0.005, z - Math.sin(ry) * s * 0.072, ry)
    }
  }
  const round = (x: number, z: number, r: number, h: number) => {
    const f = Math.min(G(x, z + r), G(x, z - r), G(x, z)) - 0.15, t = G(x, z) + h, H = t - f, R = (y: number) => lerp(r * 1.16, r, y / H)
    k.add(k.lathe([[R(0), 0], [R(H * 0.3), H * 0.3], [R(H * 0.6), H * 0.6], [R(H - 0.14), H - 0.14], [r * 1.0, H - 0.09], [r * 1.09, H - 0.07], [r * 1.09, H], [r * 0.86, H], [r * 0.84, H - 0.03], [0, H - 0.03]], 14), { color: k.pick(STONE), grain: 0.75, moss: 0.08 }, { x, y: f, z })
    k.in({ x, y: t, z }, () => k.ring(Math.round(r * 30), r * 0.97, () => merlon(0, -0.005, 0, 0)))
    for (const a of [-0.35, 0.4]) k.add(pane(k, rect(-0.016, 0.016, 0, 0.09)), { color: '#3a2a1a' }, { x: x + Math.sin(a) * (r + 0.02), y: t - 0.36, z: z + Math.cos(a) * (r + 0.02), ry: a })
  }
  const square = (x: number, z: number, w: number, h: number, ry = 0) => {
    const f = Math.min(G(x, z + w / 2), G(x, z - w / 2), G(x, z)) - 0.15, t = G(x, z) + h
    k.in({ x, y: f, z, ry }, () => {
      const H = t - f
      k.add(k.frustum(w * 1.12, w * 1.12, w, w, H * 0.55), { color: k.pick(STONE), grain: 0.75, moss: 0.08 }); k.add(block(k, w, H * 0.45, w), { color: k.pick(STONE), grain: 0.75, moss: 0.08 }, { y: H * 0.55 })
      k.add(block(k, w * 1.08, 0.035, w * 1.08), { color: '#a07c4c', grain: 0.8 }, { y: H - 0.05 })
      for (let s = 0; s < 4; s++) k.in({ ry: (s * Math.PI) / 2 }, () => { const m = Math.round(w / 0.13); for (let i = 0; i < m; i++) merlon(-w / 2 + (w * (i + 0.5)) / m, H - 0.02, w / 2 - 0.02, 0) })
      k.add(pane(k, k.archPoints(0, 0, 0.07, 0.13, 3)), { color: '#FFB24A', emit: 0.42, anim: 'window' }, { y: H - 0.3, z: w / 2 + 0.006 })
    })
  }
  const wallH = 0.42
  const FRONT: P2[] = [[-2.45, -1.05], [-1.55, -0.86], [-0.55, -0.78], [0.45, -0.92], [1.35, -0.9], [2.35, -1.2]], BACK: P2[] = [[-2.45, -1.05], [-1.9, -1.95], [-0.4, -2.2], [1.2, -2.15], [2.35, -1.2]]
  FRONT.slice(1).forEach((p, i) => run(FRONT[i], p, wallH + 0.05 * (i % 2))); BACK.slice(1).forEach((p, i) => run(BACK[i], p, 0.34))
  round(-2.45, -1.05, 0.26, 0.72); square(-1.55, -0.86, 0.4, 0.78, 0.12); round(-0.55, -0.76, 0.24, 0.66); square(0.45, -0.9, 0.42, 0.9, -0.05); round(1.35, -0.9, 0.25, 0.8); square(2.32, -1.22, 0.56, 1.18, -0.2)
  square(-1.9, -1.95, 0.34, 0.6); round(-0.4, -2.2, 0.2, 0.6); square(1.2, -2.15, 0.36, 0.75)
  // inner citadel wall climbing to the big tower
  run([0.5, -1.0], [1.0, -1.7], 0.4); run([1.0, -1.7], [2.2, -1.5], 0.45)
  // floodlights under the front walls, in separate pools
  for (const [x, z, p] of [[-2.35, -0.5, 1.7], [-1.45, -0.32, 2.1], [-0.55, -0.22, 2.1], [0.42, -0.3, 2.4], [1.35, -0.34, 2.2], [2.25, -0.55, 2.7]]) k.lamp(x, Math.max(G(x, z), G(x, z - 0.42)) + 0.06, z + 0.06, { power: p * 1.25, reach: 0.6, color: '#ffbd6c' })
  for (const [x, z] of [[-2.0, -2.35], [-0.5, -2.6], [1.1, -2.6], [2.6, -1.75]]) k.lamp(x, G(x, z) + 0.14, z, { power: 1.5, reach: 0.6, color: '#ffa94f' })

  // ---------- Saint Nicholas: small cross-domed church inside the walls
  k.in({ x: -0.98, y: G(-0.98, -1.5) + 0.02, z: -1.48, ry: -0.35, s: 1.12 }, () => {
    const c = { color: '#c8a26e', grain: 0.6, vary: 0.04 }, rf = { color: '#77705f', grain: 0.4 }
    k.add(block(k, 0.66, 0.36, 0.3), c); k.add(block(k, 0.3, 0.36, 0.56), c)
    k.add(k.gable(0.7, 0.16, 0.35), rf, { y: 0.36 }); k.add(k.gable(0.6, 0.16, 0.35), rf, { y: 0.36, ry: Math.PI / 2 })
    k.add(k.lathe([[0.15, 0.42], [0.15, 0.56], [0.145, 0.76], [0.17, 0.78], [0.17, 0.8]], 12), c)
    k.ring(8, 0.153, () => k.add(pane(k, k.archPoints(0, 0, 0.03, 0.14, 2)), { color: '#FFC27A', emit: 0.45, anim: 'window' }, { y: 0.59 }))
    k.add(k.cone(0.19, 0.3, 12), { color: '#6f7a72', grain: 0.3, metal: 0.25 }, { y: 0.79 }); k.add(k.box(0.012, 0.11, 0.012, 0), { color: '#d9b25a', metal: 0.8 }, { y: 1.07 }); k.add(k.box(0.05, 0.012, 0.012, 0), { color: '#d9b25a', metal: 0.8 }, { y: 1.13 })
    for (const [x, z, a] of [[0, 0.281, 0], [0.331, 0, Math.PI / 2], [-0.331, 0, -Math.PI / 2]] as P3[]) k.add(pane(k, k.archPoints(0, 0, 0.06, 0.17, 3)), { color: '#FFB860', emit: 0.5, anim: 'window' }, { x, y: 0.1, z, ry: a })
    k.lamp(0.34, 0.08, 0.5, { power: 1.5, reach: 0.55, color: '#ffc27a' }); k.lamp(-0.34, 0.08, 0.5, { power: 1.5, reach: 0.55, color: '#ffc27a' }); k.lamp(0.2, 0.55, 0.28, { power: 0.7, reach: 0.35, color: '#ffc27a' })
  })

  // ---------- the old houses
  const taken: P3[] = []
  const house = (x: number, z: number, w: number, fl: number, d = 0.34) => {
    const y = G(x, z + d / 2) - 0.02, fh = 0.21, h = fl * fh + 0.04, col = k.pick(WALLS), wood = k.pick(['#6d4026', '#4f6b62', '#7c5030', '#3f5c6b', '#8a3f2c']), rf = k.pick(ROOF)
    k.in({ x, y, z, ry: k.rnd(-0.16, 0.16) }, () => {
      k.add(block(k, w, h + 0.25, d), { color: col, grain: 0.55, moss: 0.05, vary: 0.1 }, { y: -0.25 })
      if (k.rnd() < 0.55) k.add(k.frustum(w + 0.12, d + 0.22, w * 0.55, 0.03, 0.13), { color: rf, grain: 0.35, metal: 0.15 }, { y: h, z: 0.04 }); else k.add(k.gable(w + 0.1, 0.15, d + 0.24), { color: rf, grain: 0.35, metal: 0.15 }, { y: h, z: 0.04 })
      for (let f = 0; f < fl; f++) {
        const yy = f * fh + 0.02, n = Math.max(2, Math.round(w / 0.17)), zf = d / 2
        for (let i = 0; i < n; i++) if (k.rnd() < (f ? 0.8 : 0.55)) k.add(pane(k, k.archPoints(0, 0, 0.066, 0.115, 2)), { color: k.pick(['#FFB24A', '#FFC878', '#FFD9A0', '#ff9f4a']), emit: k.rnd(0.25, 0.55), anim: 'window' }, { x: -w / 2 + (w * (i + 0.5)) / n, y: yy + 0.035, z: zf + 0.006 })
        for (const s of [-1, 1]) if (k.rnd() < 0.4) k.add(pane(k, rect(-0.03, 0.03, 0, 0.09)), { color: '#FFC070', emit: k.rnd(0.2, 0.45), anim: 'window' }, { x: s * (w / 2 + 0.006), y: yy + 0.05, z: 0, ry: (s * Math.PI) / 2 })
        if (f) { // carved balcony across the front
          const bd = 0.11, bw = w * (k.rnd() < 0.7 ? 1.02 : 0.7), m = Math.round(bw / 0.125), zo = zf + bd
          k.add(k.box(bw, 0.016, bd, 0), { color: wood, grain: 0.4 }, { y: yy - 0.012, z: zf + bd / 2 })
          for (let i = 0; i <= m; i++) k.add(pane(k, rect(-0.008, 0.008, 0, fh - 0.02)), { color: wood, grain: 0.3 }, { x: -bw / 2 + 0.008 + ((bw - 0.016) * i) / m, y: yy, z: zo - 0.004 })
          k.add(pane(k, rect(-bw / 2, bw / 2, 0.068, 0.08)), { color: wood, vary: 0.02 }, { y: yy, z: zo }); k.add(pane(k, rect(-bw / 2, bw / 2, 0, 0.012)), wood, { y: yy + 0.008, z: zo })
          for (let i = 0; i < m * 2; i++) k.add(pane(k, rect(-0.007, 0.007, 0.01, 0.07)), { color: wood, vary: 0.1 }, { x: -bw / 2 + (bw * (i + 0.5)) / (m * 2), y: yy, z: zo - 0.002 })
          for (let i = 0; i < m; i++) { const c = -bw / 2 + (bw * (i + 0.5)) / m, q = bw / m / 2, T = yy + fh - 0.018; k.add(k.soup([[c - q, T, zo], [c - q, T - 0.045, zo], [c - q * 0.45, T - 0.012, zo], [c - q, T, zo], [c - q * 0.45, T - 0.012, zo], [c + q * 0.45, T - 0.012, zo], [c - q, T, zo], [c + q * 0.45, T - 0.012, zo], [c + q, T, zo], [c + q, T, zo], [c + q * 0.45, T - 0.012, zo], [c + q, T - 0.045, zo]]), { color: wood, vary: 0.05 }) }
        }
      }
      if (k.rnd() < 0.62) k.lamp(k.rnd(-0.1, 0.1), fh * 0.55, d / 2 + 0.24, { power: 0.8, reach: 0.42, color: '#ffae55' })
    })
    taken.push([x, z, w])
  }
  const rows: [number, number, number][] = [[0.22, -2.7, 2.8], [0.68, -2.9, 3.0], [1.12, -2.95, 3.05], [1.62, -1.1, 3.0], [2.12, 0.35, 2.75], [2.62, 0.75, 2.4]]
  for (const [z, x0, x1] of rows) for (let x = x0 + k.rnd(0.1); x < x1;) { const w = k.rnd(0.36, 0.56); if (k.rnd() < 0.86) house(x + w / 2, z + k.rnd(-0.06, 0.06), w, k.pick([2, 2, 3])); x += w + k.rnd(0.07, 0.16) }

  // ---------- the sulphur baths: brick domes with a small lantern each, and the blue-tiled bath
  const BX = -1.4, BZ = 2.4, by = G(BX, BZ) + 0.02
  const brick = { color: '#a9623c', grain: 0.75, vary: 0.08 }
  k.add(block(k, 1.7, 0.3, 0.95), { color: '#94583a', grain: 0.8 }, { x: BX, y: by - 0.16, z: BZ })
  for (const [x, z, r] of [[-0.58, -0.22, 0.21], [-0.12, -0.25, 0.17], [0.3, -0.2, 0.22], [0.66, -0.25, 0.13], [-0.62, 0.22, 0.17], [-0.18, 0.2, 0.23], [0.28, 0.24, 0.16], [0.62, 0.2, 0.19]]) k.in({ x: BX + x, y: by + 0.13, z: BZ + z }, () => {
    k.add(k.lathe([[r * 1.04, 0], [r * 1.02, 0.03], [r * 0.93, r * 0.42], [r * 0.7, r * 0.75], [r * 0.38, r * 0.95], [r * 0.16, r]], 12), brick)
    k.add(k.cyl(r * 0.15, r * 0.17, 0.05, 6), brick, { y: r * 0.95 }); k.add(k.cyl(r * 0.1, r * 0.1, 0.03, 6), { color: '#FFB24A', emit: 0.8, anim: 'flicker' }, { y: r * 0.95 + 0.04 })
    k.lamp(0.0, 0.05, r + 0.09, { power: 0.55, reach: 0.3, color: '#ffa94f' })
    k.mist(k.rnd(-0.04, 0.04), r + 0.2, 0.05, k.rnd(0.26, 0.36), 0.6, '#fff2e2'); if (r > 0.18) k.mist(k.rnd(0.02, 0.12), r + 0.55, 0, k.rnd(0.34, 0.5), 0.42, '#f4f4f0')
  })
  for (const x of [-0.6, -0.2, 0.2, 0.6]) { k.add(pane(k, k.archPoints(0, 0, 0.12, 0.2, 4)), { color: x === 0.2 ? '#FFB24A' : '#5a3524', emit: x === 0.2 ? 0.5 : 0 }, { x: BX + x, y: by - 0.1, z: BZ + 0.481 }); k.lamp(BX + x + 0.2, by + 0.02, BZ + 0.72, { power: 0.5, reach: 0.35 }) }
  k.in({ x: -1.88, y: G(-1.88, 1.6) - 0.02, z: 1.6, ry: 0.14 }, () => {
    const t1 = '#2f7f96', t2 = '#3fa39c', t3 = '#d9c489'
    k.add(block(k, 0.95, 0.5, 0.3), { color: '#b98a5c', grain: 0.5 }); k.add(block(k, 0.46, 0.64, 0.34), { color: '#b98a5c', grain: 0.5 })
    k.add(pane(k, rect(-0.21, 0.21, 0.03, 0.61)), { color: t1, grain: 0.3, metal: 0.15 }, { z: 0.176 }); k.add(pane(k, [[-0.14, 0], [0.14, 0], [0.14, 0.3], [0.08, 0.41], [0, 0.48], [-0.08, 0.41], [-0.14, 0.3]]), { color: t3, grain: 0.2 }, { z: 0.181 }); k.add(pane(k, [[-0.115, 0], [0.115, 0], [0.115, 0.29], [0.06, 0.38], [0, 0.44], [-0.06, 0.38], [-0.115, 0.29]]), { color: '#FFB24A', emit: 0.4 }, { z: 0.185 })
    for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { k.add(pane(k, rect(-0.045, 0.045, 0.06, 0.42)), { color: i ? t2 : t1, grain: 0.3, metal: 0.15 }, { x: s * (0.29 + i * 0.115), z: 0.156 }); k.add(pane(k, k.archPoints(0, 0.14, 0.05, 0.2, 3)), { color: '#FFC27A', emit: 0.32 }, { x: s * (0.29 + i * 0.115), z: 0.16 }) } k.add(k.cyl(0.03, 0.035, 0.72, 8), { color: '#b98a5c', grain: 0.4 }, { x: s * 0.235, z: 0.17 }); k.add(k.lathe([[0.045, 0], [0.045, 0.07], [0.04, 0.12], [0.02, 0.16], [0.0, 0.2]], 8), { color: t2, metal: 0.2 }, { x: s * 0.235, y: 0.72, z: 0.17 }) }
    k.lamp(-0.28, 0.08, 0.42, { power: 0.9, reach: 0.45, color: '#ffd9a8' }); k.lamp(0.28, 0.08, 0.42, { power: 0.9, reach: 0.45, color: '#ffd9a8' })
  })

  // ---------- ivy, fig and pomegranate bushes on the slopes, under the walls and in the yards between the houses
  const green = { leaf: ['#3f5f38', '#587543', '#2f5236', '#74804a'], blossom: ['#c8483a', '#e0a040', '#d890a8'] }
  k.foliage(230, () => { const x = k.rnd(-3.7, 3.7), z = k.rnd(-0.95, 0.16), y = G(x, z); return Math.hypot(x, z) > 4 || y < 0.3 || y > crest(x) * 0.97 || k.noise(x * 2.2 + 1, z * 2.2) < -0.08 ? null : [x, z, y - 0.02, k.rnd(0.1, 0.22)] }, { ...green, kinds: ['bush', 'bush', 'tuft', 'tree'] })
  k.foliage(210, () => { const x = k.rnd(-3.6, 3.6), z = k.rnd(0.2, 3.35), y = G(x, z); return Math.hypot(x, z) > 4 || y < 0.07 || Math.abs(x - 0.05) < 0.3 || (Math.abs(x + 1.4) < 0.95 && z > 1.4 && z < 3.0) || taken.some(t => Math.abs(t[0] - x) < t[2] / 2 + 0.04 && Math.abs(t[1] - z) < 0.24) || k.noise(x * 1.9, z * 1.9, 4) < -0.25 ? null : [x, z, y - 0.02, k.rnd(0.12, 0.24)] }, { ...green, kinds: ['bush', 'flower', 'tuft', 'tree'] })
  k.foliage(44, () => { const x = k.rnd(-3.2, 3.2), z = k.rnd(3.0, 3.36); return G(x, z) < 0.05 || k.noise(x * 2.5, 3) < -0.1 ? null : [x, z, G(x, z) - 0.01, k.rnd(0.12, 0.22)] }, { ...green, kinds: ['bush', 'tuft', 'fern'] })
  // ---------- cypresses and bare winter trees, stairs with lanterns, and the cable car
  const cypress = (x: number, z: number, s: number) => k.add(k.lathe([[0.03, 0], [0.12, 0.12], [0.155, 0.5], [0.1, 1.0], [0.0, 1.45]], 6), { color: k.pick(['#2a5038', '#274a34', '#33583a']), grain: 1, anim: 'sway' }, { x, y: G(x, z) - 0.03, z, s, ry: k.rnd(6) })
  for (const [x, z, s] of [[-2.0, -0.42, 0.34], [-1.85, -0.38, 0.28], [-0.05, -0.36, 0.33], [0.1, -0.42, 0.26], [0.88, -0.3, 0.36], [1.75, -0.45, 0.32], [1.9, -0.38, 0.26], [-2.85, -0.1, 0.38], [2.85, -0.3, 0.36], [-0.38, 1.95, 0.36], [-0.3, 2.45, 0.3], [-0.34, 2.85, 0.28], [2.95, 1.9, 0.36], [-2.95, 1.9, 0.32]]) cypress(x, z, s)
  for (let i = 0; i < 26; i++) { const x = k.rnd(-3.2, 3.2), z = k.rnd(-3.3, 0.0), y = G(x, z); if (z > -2.45 && z < -0.55) continue; k.add(k.hull(Array.from({ length: 8 }, (_, j): P3 => { const a = j * 2.4, q = k.rnd(0.06, 0.12); return [Math.cos(a) * q, (j % 3) * 0.07, Math.sin(a) * q] })), { color: k.pick(['#44593a', '#5a6340', '#3c5236']), grain: 1, anim: 'sway' }, { x, y: y - 0.02, z }) }
  for (let i = 0; i < 7; i++) { const t = i / 6, x = 0.02 + 0.22 * Math.sin(i * 1.5), z = lerp(3.15, 0.0, t); k.lantern(x, z, { y: G(x, z), h: 0.17, power: 0.55 }) }
  const A: P3 = [3.1, 0.75, 3.0], B: P3 = [1.72, G(1.72, -0.95) + 0.72, -1.0]
  for (const s of [-0.03, 0.03]) k.add(k.tube([[A[0] + s, A[1], A[2]], [lerp(A[0], B[0], 0.5) + s, lerp(A[1], B[1], 0.5) - 0.16, lerp(A[2], B[2], 0.5)], [B[0] + s, B[1], B[2]]], 0.004, 3, true, 8), '#30343c')
  k.add(k.cyl(0.02, 0.035, 0.75, 6), { color: '#8d949a', metal: 0.4 }, { x: A[0], z: A[2] })
  k.in({ x: lerp(A[0], B[0], 0.7), y: lerp(A[1], B[1], 0.7) - 0.335, z: lerp(A[2], B[2], 0.7) }, () => { k.add(k.box(0.15, 0.07, 0.12, 0.012), { color: '#b04a3a', metal: 0.2 }); k.add(k.box(0.14, 0.07, 0.11, 0), { color: '#FFB860', emit: 0.45 }, { y: 0.07 }); k.add(k.box(0.15, 0.02, 0.12, 0), { color: '#c9ced2', metal: 0.4 }, { y: 0.14 }); k.add(k.box(0.008, 0.06, 0.008, 0), '#30343c', { y: 0.16 }); k.lamp(0, 0.1, 0.12, { power: 0.3, reach: 0.4 }) })

  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.22) }
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-2.6, 2.6), 1.45 + k.rnd(0.3), k.rnd(-0.3, 0.1), k.rnd(0.4, 0.7), 0.1, '#a9c0d0')
}
