import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Biete Ghiorgis, Lalibela: one church, cut as a single block downwards out of the red volcanic rock in the plan of a Greek cross.
// Three crosses, one inside the other, lie on the roof, level with the ground around the pit. Seen from the west-south-west, where the hill falls away.
export const meta = { viewFrom: 240, height: 3.3, radius: 4.5, sacred: true, note: 'Best from above (elevation 25 to 35 degrees): then the three crosses on the roof show.' }

export const bakeOptions = { fine: 0.2, coarse: 0.62 }

const TURN = -Math.PI / 6 // the west front points a little to the left of the visitor
const TUFF = ['#bd9078', '#b4866e', '#c69b82'], H = 2.72, FLOOR = 0.1, LOW = 0.82 // LOW: the block a little lower than life, so that the roof can be seen from the path
const lin = (h: string): P3 => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) as P3
/** Triangles with shared smooth normals and a colour for every point. */
function skin(k: Kit, pts: P3[], paint?: (x: number, y: number, z: number, up: number) => string): Geo {
  const g = k.soup(pts), n = g.getAttribute('normal'), key = (p: P3) => p.map(v => Math.round(v * 2000)).join(), sum = new Map<string, P3>()
  pts.forEach((p, i) => { const s = sum.get(key(p)) ?? [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sum.set(key(p), s) })
  const c = paint ? g.getAttribute('position').clone() : null
  pts.forEach((p, i) => { const s = sum.get(key(p))!, l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); c?.setXYZ(i, ...lin(paint!(p[0], p[1], p[2], s[1] / l))) })
  if (c) g.setAttribute('color', c); return g
}
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

export function build(k: Kit) { k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k)) }

function scene(k: Kit) {
  // ---------- the hill and the pit, as rings round the church. a = angle from the visitor's side
  const SEG = 96, pit = (a: number) => { const b = a - TURN, c = Math.abs(Math.cos(b)), s = Math.abs(Math.sin(b)); return 2.18 / Math.pow(Math.pow(c, 7) + Math.pow(s, 7), 1 / 7) + 0.05 * k.noise(a * 5, 3) }
  const lip = (a: number) => lerp(H * LOW + 0.2, 0.34, smooth(-0.02, 0.72, Math.cos(a)))
  const top = (a: number, r: number) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; return lip(a) * smooth(4.5, 3.45 - 0.6 * smooth(0.2, 0.9, Math.cos(a)), r + 0.22 * k.noise(x * 1.6, z * 1.6)) + 0.07 * k.fbm(x * 1.7, z * 1.7, 3) * smooth(2.3, 2.7, r) - 0.17 * smooth(4.1, 4.5, r) }
  const rockC = (x: number, y: number, z: number, up: number) => {
    const n = k.noise(x * 2.2, z * 2.2 + y), band = 0.5 + 0.5 * Math.sin(y * 13 + 2.2 * k.noise(x * 1.4, z * 1.4))
    let c = mix('#8f6450', '#c08e72', 0.25 + 0.55 * band + 0.3 * n)
    c = mix(c, '#a39c5c', 0.6 * smooth(0.15, 0.55, k.noise(x * 3.1 + 5, y * 2 + z * 3.1)) * smooth(0.9, 2.6, y)) // lichen
    const r = Math.hypot(x, z); if (up > 0.6 && r > 2.25) c = mix(c, mix('#9a8a4e', '#6f7a42', 0.5 + 0.5 * k.noise(x * 1.9, z * 1.9)), 0.8 * smooth(0.62, 0.85, up))
    return mix(c, '#14252c', 0.9 * smooth(3.95, 4.45, r))
  }
  const quads = (rows: ((a: number) => P3)[]): P3[] => { const l: P3[] = []; for (let i = 0; i < SEG; i++) { const a = (i / SEG) * 6.283185, b = ((i + 1) / SEG) * 6.283185; for (let j = 0; j < rows.length - 1; j++) { const p = rows[j](a), q = rows[j](b), s = rows[j + 1](b), t = rows[j + 1](a); l.push(p, s, q, p, t, s) } } return l.map(p => (p[0] === 0 && p[2] === 0 ? p : p)) }
  const ringAt = (r: (a: number) => number, y: (a: number, r: number) => number) => (a: number): P3 => { const A = a >= 6.28318 ? 0 : a, q = r(A); return [Math.sin(A) * q, y(A, q), Math.cos(A) * q] }
  const flip = (l: P3[]) => { const o: P3[] = []; for (let i = 0; i < l.length; i += 3) o.push(l[i], l[i + 2], l[i + 1]); return o }
  const rock = { color: '#ffffff', grain: 0.75, moss: 0.12, vary: 0 }
  // floor
  k.add(skin(k, flip(quads([1.2, 1.55, 1.9, 0].map((r, i) => ringAt(a => (i === 3 ? pit(a) + 0.02 : r), () => FLOOR)))), (x, _y, z) => mix('#b58c74', '#9c7560', 0.5 + 0.5 * k.noise(x * 3, z * 3))), { ...rock, moss: 0.04 })
  // walls of the pit: chiselled, slightly leaning, uneven
  const WR = 11
  k.add(skin(k, quads(Array.from({ length: WR + 1 }, (_, j) => (a0: number): P3 => { const a = a0 >= 6.28318 ? 0 : a0, t = j / WR, y = FLOOR + (top(a, pit(a) + 0.07) - FLOOR) * t, r = pit(a) + 0.07 * t + (j > 0 && j < WR ? 0.07 * k.noise(a * 9, y * 3.2) : 0); return [Math.sin(a) * r, y, Math.cos(a) * r] })).map(p => p), rockC), rock)
  // hill around it
  const rs = [0, 0.1, 0.24, 0.4, 0.55, 0.68, 0.78, 0.87, 0.94, 1]
  k.add(skin(k, flip(quads(rs.map(t => ringAt(a => lerp(pit(a) + 0.07, 4.5, t), top)))), rockC), { ...rock, moss: 0.25 })

  // the rock slopes towards the visitor, and the church was cut to follow it: the roof tips forward a little and shows its crosses
  const from = k.tris.length; church(k)
  const va = (meta.viewFrom * Math.PI) / 180, vx = Math.sin(va), vz = -Math.cos(va)
  for (const t of k.tris.slice(from)) for (let i = 0; i < 3; i++) { const p = t.p[i]; p.y -= (p.x * vx + p.z * vz) * 0.13 * Math.max(0, (p.y - FLOOR - 0.2) / (H * LOW)); if (t.n[i].y > 0.8) { t.n[i].x += vx * 0.13; t.n[i].z += vz * 0.13; t.n[i].normalize() } }

  // ---------- light on the pit walls, kept low
  for (const [a, p] of [[1.35, 1.7], [2.2, 1.5], [3.0, 1.7], [3.9, 1.5], [4.75, 1.8]]) { const r = pit(a) - 0.32; k.lamp(Math.sin(a) * r, FLOOR + 0.1, Math.cos(a) * r, { power: p * 1.3, reach: 0.95, color: '#ffd096' }) }
  // two soft lights on the slope, wide enough to show the whole west front
  for (const [x, z, p] of [[-1.5, 2.75, 1.5], [1.35, 2.8, 1.7]]) k.lamp(x, 0.62, z, { power: p, reach: 1.7, color: '#ffd9a8' })
  // lanterns along the way in
  for (const [x, z] of [[-0.42, 3.6], [0.32, 3.15], [-0.45, 2.75]]) { const y = top(Math.atan2(x, z), Math.hypot(x, z)); k.add(k.box(0.05, 0.075, 0.05, 0), { color: '#FFB24A', emit: 0.8, anim: 'flicker' }, { x, y, z }); k.add(k.cone(0.045, 0.035, 4), { color: '#3a2c22' }, { x, y: y + 0.075, z, ry: 0.785 }); k.lamp(x, y + 0.12, z, { power: 0.7, reach: 0.5 }) }
  // old cells and store rooms in the rock, one with a light left burning
  for (const [a, y, w, h, lit] of [[1.45, 0.0, 0.3, 0.55, 1], [2.05, 0.75, 0.2, 0.3, 0], [2.55, 0.0, 0.26, 0.5, 0], [3.35, 0.85, 0.22, 0.32, 0], [4.35, 0.0, 0.26, 0.5, 0], [4.85, 0.8, 0.2, 0.3, 1]]) {
    const r = pit(a) - 0.015, b = TURN + Math.round((a - TURN) / (Math.PI / 2)) * (Math.PI / 2)
    k.in({ x: Math.sin(a) * r, y: FLOOR + y, z: Math.cos(a) * r, ry: b + Math.PI }, () => { k.add(pane(k, k.archPoints(0, 0, w, h, 4)), { color: lit ? '#c07a36' : '#4a3024', emit: lit ? 0.22 : 0, anim: lit ? 'flicker' : 'none' }); if (lit) k.lamp(0, h * 0.5, 0.16, { power: 0.8, reach: 0.45, color: '#ffd096' }) })
  }

  // ---------- round stone houses with thatch, junipers and dry shrubs on the hill
  const tukul = (a: number, r: number, s: number) => { const x = Math.sin(a) * r, z = Math.cos(a) * r; k.in({ x, y: top(a, r) - 0.05, z, s, ry: k.rnd(-0.4, 0.4) }, () => {
    k.add(k.lathe([[0.25, 0], [0.245, 0.15], [0.24, 0.3]], 12), { color: '#8f6a55', grain: 0.9 }); k.add(k.lathe([[0.35, 0.25], [0.33, 0.28], [0.18, 0.46], [0.03, 0.62], [0, 0.64]], 12), { color: '#8d7444', grain: 1 })
    k.add(pane(k, rect(-0.045, 0.045, 0.02, 0.2)), { color: '#FFB24A', emit: 0.5, anim: 'window' }, { z: 0.252 }); k.lamp(0, 0.12, 0.42, { power: 0.8, reach: 0.45 })
  }) }
  tukul(2.42, 3.25, 1); tukul(2.68, 3.5, 0.85); tukul(3.75, 3.3, 1.05); tukul(4.02, 3.55, 0.8); tukul(1.95, 3.3, 0.9)
  const juniper = (a: number, r: number, s: number) => k.in({ x: Math.sin(a) * r, y: top(a, r) - 0.04, z: Math.cos(a) * r, s, ry: k.rnd(6) }, () => {
    k.add(k.cyl(0.035, 0.055, 0.35, 5), { color: '#4f382a', grain: 0.9 })
    for (let i = 0; i < 3; i++) { const g = k.lathe([[0.04, 0], [0.34 - i * 0.08, 0.06], [0.24 - i * 0.05, 0.28], [0.02, 0.55]], 8), p = g.getAttribute('position'), o = k.rnd(50); for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), f = 1 + 0.4 * k.noise(x * 7 + o, y * 7, z * 7); p.setXYZ(j, x * f, y, z * f) } k.add(g, { color: k.pick(['#33573a', '#2b4c36', '#3d6040']), grain: 1, anim: 'sway' }, { y: 0.22 + i * 0.33, x: k.rnd(-0.05, 0.05), z: k.rnd(-0.05, 0.05) }) }
  })
  for (const [a, r, s] of [[1.62, 3.05, 0.62], [1.75, 3.4, 0.5], [2.2, 3.55, 0.6], [2.95, 3.15, 0.75], [3.12, 3.45, 0.6], [3.35, 3.1, 0.55], [4.3, 3.25, 0.7], [4.5, 3.05, 0.5], [4.62, 3.4, 0.6], [1.2, 3.3, 0.5], [5.0, 3.3, 0.55]]) juniper(a, r, s)
  for (let i = 0; i < 30; i++) { const a = k.rnd(6.283), r = k.rnd(2.75, 4.0); k.add(k.hull(Array.from({ length: 7 }, (_, j): P3 => { const q = k.rnd(0.05, 0.1); return [Math.cos(j * 2.4) * q, (j % 3) * 0.045, Math.sin(j * 2.4) * q] })), { color: k.pick(['#8a7f4a', '#6c6b40', '#a37d68', '#946e5a']), grain: 1 }, { x: Math.sin(a) * r, y: top(a, r) - 0.02, z: Math.cos(a) * r }) }
  for (let i = 0; i < 120; i++) {
    const front = i < 70, a = front ? k.rnd(-0.85, 0.85) : k.rnd(1.1, 5.2), r = k.rnd(front ? 2.65 : 2.6, front ? 3.95 : 3.9), x = Math.sin(a) * r, z = Math.cos(a) * r, y = top(a, r) - 0.015, l: P3[] = []
    for (let j = 0; j < 4; j++) { const q = j * 1.7 + k.rnd(1), c = Math.cos(q), s = Math.sin(q), h = k.rnd(0.07, 0.14); l.push([-s * 0.012, 0, c * 0.012], [s * 0.012, 0, -c * 0.012], [c * 0.05, h, s * 0.05]) }
    k.add(k.soup(l), { color: k.pick(['#b39a55', '#9c8c4a', '#7f8447']), grain: 0.3, anim: 'sway' }, { x, y, z })
  }
  k.foliage(170, () => { const front = k.rnd() < 0.6, a = front ? k.rnd(-1.0, 1.0) : k.rnd(1.2, 5.1), r = k.rnd(2.55, 4.0), x = Math.sin(a) * r, z = Math.cos(a) * r; return (front && Math.abs(x + 0.05) < 0.42) || k.noise(x * 1.9 + 2, z * 1.9) < -0.05 ? null : [x, z, top(a, r) - 0.02, k.rnd(0.1, 0.22)] }, { kinds: ['bush', 'tuft', 'tuft', 'bush', 'fern'], leaf: ['#6f7a42', '#4f6a3c', '#8c8448', '#3d5c3a'] })
  for (let i = 0; i < 7; i++) { const z = 2.62 + i * 0.2, x = -0.1 + 0.16 * Math.sin(i * 1.3), a = Math.atan2(x, z); k.add(cull(k, k.box(0.42 + k.rnd(0.08), 0.05, 0.15, 0), (_x, ny) => ny > -0.5), { color: '#b08a74', grain: 0.8 }, { x, y: top(a, Math.hypot(x, z)) - 0.015, z, ry: k.rnd(-0.15, 0.15) }) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.24) }
  for (let i = 0; i < 9; i++) { const a = k.rnd(1.6, 4.7); k.mist(Math.sin(a) * 2.9, H * LOW + 0.12, Math.cos(a) * 2.9, k.rnd(0.4, 0.7), 0.12, '#b9c4c8') }
}

function church(k: Kit) {
  const W = 1.5, A = 0.7 // half length of an arm, half its width
  const cross = (g: number): P2[] => { const w = W + g, a = A + g; return [[-a, -w], [a, -w], [a, -a], [w, -a], [w, a], [a, a], [a, w], [-a, w], [-a, a], [-w, a], [-w, -a], [-a, -a]] }
  const slab = (g: number, y: number, h: number, m: object) => k.add(cull(k, k.at(k.extrude(cross(g), h), { rx: -Math.PI / 2 }), (_x, ny) => ny > -0.5), { color: '#ba8c74', grain: 0.65, moss: 0.12, vary: 0.04, ...m }, { y: y + h / 2 })
  k.in({ ry: TURN, y: FLOOR, sy: LOW }, () => {
    // the stepped foot
    slab(0.2, 0, 0.07, {}); slab(0.13, 0.07, 0.07, {}); slab(0.06, 0.14, 0.08, {})
    // walls: each storey leans in a little less than the one below; belts of rock between them
    const Y = [0.22, 0.86, 1.42, 1.98, H - 0.1], G = [0, -0.02, -0.04, -0.06]
    for (let s = 0; s < 4; s++) {
      const o = cross(G[s]), t = cross(G[s] - 0.015), y0 = Y[s], y1 = Y[s + 1], mid = [y0, y0 + 0.07, y1 - 0.07, y1], l: P3[] = []
      for (let e = 0; e < 12; e++) { const f = (e + 1) % 12; for (let j = 0; j < 3; j++) { const q = (i: number, y: number): P3 => { const u = (y - y0) / (y1 - y0); return [lerp(o[i][0], t[i][0], u), y, -lerp(o[i][1], t[i][1], u)] }; l.push(q(e, mid[j]), q(f, mid[j]), q(f, mid[j + 1]), q(e, mid[j]), q(f, mid[j + 1]), q(e, mid[j + 1])) } }
      k.add(k.soup(l), { color: TUFF[s % 3], grain: 0.65, moss: 0.05 + 0.07 * s, vary: 0.03 })
      if (s < 3) slab(G[s] + 0.028, y1 - 0.03, 0.055, { color: '#caa088' })
    }
    // cornice and the three crosses on the roof
    slab(-0.01, H - 0.12, 0.1, { color: '#caa088', moss: 0.3 })
    slab(-0.05, H - 0.02, 0.035, { color: '#6f4a3a', moss: 0.1 })
    const ring = (w: number, a: number, w2: number, a2: number, c: string) => { const o = (W: number, A: number): P2[] => [[-A, -W], [A, -W], [A, -A], [W, -A], [W, A], [A, A], [A, W], [-A, W], [-A, A], [-W, A], [-W, -A], [-A, -A]]; k.add(cull(k, k.at(k.extrude(o(w, a), 0.13, w2 ? [o(w2, a2)] : []), { rx: -Math.PI / 2 }), (_x, ny) => ny > -0.5), { color: c, grain: 0.5, moss: 0.08, vary: 0.03 }, { y: H + 0.07 }) }
    ring(1.44, 0.64, 1.31, 0.51, '#d2ab92'); ring(1.19, 0.4, 1.06, 0.27, '#d8b49c'); ring(0.94, 0.15, 0, 0, '#dcbaa2')
    // twelve faces: a window or door below, a window with a pointed, curling arch above
    for (let arm = 0; arm < 4; arm++) k.in({ ry: (arm * Math.PI) / 2 }, () => {
      face(k, 0, W, arm === 0 ? 'main' : arm === 2 ? 'blind' : 'door')
      for (const s of [-1, 1]) k.in({ x: s * A, z: (W + A) / 2, ry: (s * Math.PI) / 2 }, () => face(k, 0, 0, 'blind', 0.86))
      // water spouts under the roof
      for (const s of [-1, 1]) k.add(k.box(0.05, 0.05, 0.16, 0), { color: '#ab7f68', grain: 0.8 }, { x: s * A * 0.72, y: H - 0.24, z: W - 0.02 })
    })
    // low light in the inner corners and before the west door; candles on the steps
    for (const [x, z, p] of [[-1.0, 1.05, 1.9], [1.0, 1.05, 2.1], [1.05, -1.0, 1.5], [-1.05, -1.0, 1.5]]) k.lamp(x * 1.02, 0.1, z * 1.02, { power: p * 1.35, reach: 0.95, color: '#ffd49c' })
    for (const [x, z, p] of [[-0.42, 1.98, 1.5], [0.42, 1.98, 1.5], [1.98, 0.42, 1.4], [1.98, -0.42, 1.3], [-1.98, 0.35, 1.4], [-0.3, -1.95, 1.2], [0.4, -1.95, 1.2]]) k.lamp(x, 0.09, z, { power: p * 1.3, reach: 0.85, color: '#ffd49c' })
    for (let i = 0; i < 16; i++) { const x = k.rnd(-0.62, 0.62), z = 1.6 + k.rnd(0.02, 0.28), y = z < 1.63 ? 0.14 : z < 1.7 ? 0.07 : 0; if (Math.abs(x) < 0.17) continue; k.add(k.cyl(0.008, 0.009, 0.045, 4, true), { color: '#d9c9a0', grain: 0.1 }, { x, y, z }); k.add(k.cone(0.011, 0.035, 4), { color: '#FFC060', emit: 0.95, anim: 'flicker' }, { x, y: y + 0.045, z }) }
    k.lamp(0, 0.2, 1.86, { power: 0.8, reach: 0.5, color: '#ffc070' })
  })
}

/** One end or side of an arm: opening below, opening above, both in raised frames with block-ended beams. */
function face(k: Kit, x: number, z: number, kind: 'main' | 'door' | 'blind', s = 1) {
  const F = { color: '#cda48c', grain: 0.8, vary: 0.05 }, bit = (w: number, h: number, d: number, X: number, Y: number, Z = 0) => k.add(cull(k, k.box(w, h, d, 0), (_x, _y, nz) => nz > -0.5), F, { x: x + X, y: Y, z: z + Z + d / 2 - 0.02 })
  const door = kind !== 'blind', y = door ? 0.22 : 0.98, w = (door ? 0.36 : 0.26) * s, h = door ? 0.62 : 0.32
  // lower opening
  k.add(pane(k, rect(-w / 2, w / 2, 0, h)), kind === 'main' ? { color: '#e0964a', emit: 0.4, anim: 'flicker' } : { color: kind === 'door' ? '#4a2a1c' : '#5e3526', grain: 0.7 }, { x, y, z: z + 0.008 })
  if (kind === 'main') for (const e of [-1, 1]) { // two wooden leaves, standing a little open
    k.add(k.soup([[x + e * w / 2, y, z + 0.012], [x + e * 0.05, y, z + 0.09], [x + e * 0.05, y + h, z + 0.09], [x + e * w / 2, y, z + 0.012], [x + e * 0.05, y + h, z + 0.09], [x + e * w / 2, y + h, z + 0.012]].map(p => p as P3)), { color: '#6b4028', grain: 0.7 })
  }
  if (kind === 'door') { bit(0.02, h, 0.03, 0, y); for (const q of [0.2, 0.42]) bit(w, 0.02, 0.03, 0, y + q) }
  if (kind === 'blind') { bit(0.03, h, 0.035, 0, y); bit(w, 0.03, 0.035, 0, y + h / 2 - 0.015) }
  for (const e of [-1, 1]) { bit(0.045, h, 0.055, e * (w / 2 + 0.022), y); for (const Y of [y - (door ? 0 : 0.045), y + h]) bit(0.075, 0.06, 0.085, e * (w / 2 + 0.03), Y) }
  bit(w + 0.09, 0.045, 0.055, 0, y + h); if (!door) bit(w + 0.09, 0.04, 0.055, 0, y - 0.04)
  // upper opening: keel arch with curls at its shoulders
  const Y = 2.06, W = 0.21 * s, top = 0.4, Z = -0.055
  const keel = (g: number): P2[] => [[-W / 2 - g, -g], [W / 2 + g, -g], [W / 2 + g, 0.17], [W * 0.62 + g, 0.24], [W * 0.42 + g, 0.31], [g * 0.6, top + g * 1.2], [-g * 0.6, top + g * 1.2], [-W * 0.42 - g, 0.31], [-W * 0.62 - g, 0.24], [-W / 2 - g, 0.17]]
  k.add(cull(k, k.extrude(keel(0.05), 0.07), (_x, _y, nz) => nz > -0.5), F, { x, y: Y, z: z + Z + 0.02 })
  k.add(pane(k, keel(0)), { color: '#b8722f', emit: 0.17, anim: 'flicker' }, { x, y: Y, z: z + Z + 0.058 })
  k.add(pane(k, rect(-0.012, 0.012, 0, top - 0.02)), F, { x, y: Y, z: z + Z + 0.063 }); k.add(pane(k, rect(-W * 0.5, W * 0.5, 0.15, 0.175)), F, { x, y: Y, z: z + Z + 0.063 })
}
