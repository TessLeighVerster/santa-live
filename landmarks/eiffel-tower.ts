import * as THREE from 'three'
import { type Geo, type Kit, type M, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The Eiffel Tower from the Seine. Real sizes in metres: 330 tall, 125 across the feet, decks at 57, 115 and 276.
// The four sides face NW, NE, SE and SW: the river and the Pont d'Iena lie to the north-west, the Champ de Mars to the south-east.
export const meta = { viewFrom: 331, height: 6.3, radius: 4.5 }

// ---------- small, cheap parts (also used by the other landmarks from the same hand)
const V = (p: P3) => new THREE.Vector3(...p)
/** Flat four-cornered sheets: four points each, seen from both sides. */
export const sheets = (k: Kit, list: [P3, P3, P3, P3][]): Geo => k.soup(list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]))
/** A flat strip from a to b that faces n: the cheapest lattice bar there is. */
export function strip(a: P3, b: P3, w: number, n: P3, w1 = w): [P3, P3, P3, P3] {
  const A = V(a), B = V(b), s = B.clone().sub(A).cross(V(n)).normalize(), q = (p: THREE.Vector3, f: number) => p.clone().addScaledVector(s, f).toArray() as P3
  return [q(A, w / 2), q(B, w1 / 2), q(B, -w1 / 2), q(A, -w / 2)]
}
/** Square beam without end caps, softly rounded: eight points. */
export function beam(k: Kit, a: P3, b: P3, w: number, w1 = w): Geo {
  const A = V(a), B = V(b), d = B.clone().sub(A).normalize(), u = new THREE.Vector3(Math.abs(d.x) > 0.8 ? 0 : 1, 0, Math.abs(d.x) > 0.8 ? 1 : 0).cross(d).normalize(), v = d.clone().cross(u)
  const c = (p: THREE.Vector3, i: number, r: number) => p.clone().addScaledVector(u, (i === 0 || i === 3 ? 1 : -1) * r / 2).addScaledVector(v, (i < 2 ? 1 : -1) * r / 2).toArray() as P3
  const g = new THREE.BufferGeometry(), at = (p: THREE.Vector3, r: number) => [0, 1, 2, 3].flatMap(i => c(p, i, r)), n = [0, 1, 2, 3].flatMap(i => c(new THREE.Vector3(), i, Math.SQRT2))
  g.setAttribute('position', new THREE.Float32BufferAttribute([...at(A, w), ...at(B, w1)], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n], 3))
  g.setIndex([0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4] })); return g
}
/** A street lantern with its light, about 20 points. */
export function post(k: Kit, x: number, z: number, y: number, h: number, power = 0.5, color = '#FFB24A', lit = true) {
  k.add(beam(k, [x, y - 0.02, z], [x, y + h, z], 0.014), { color: '#23262c', metal: 0.4 }); k.add(spark(0.026), { color, emit: 0.95, anim: 'flicker' }, { x, y: y + h + 0.03, z, sy: 1.3 })
  if (lit) k.lamp(x, y + h + 0.03, z, { color, power, reach: 1.4 })
}
/** A lumpy ball with soft shading: 12 or 42 points instead of the 240 of a faceted one. */
export function blob(k: Kit, r: number, detail = 1, squash = 1, rough = 0.3): Geo {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.getAttribute('position'), o = k.rnd(60), at = new Map<string, number>(), pts: P3[] = [], idx: number[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = [x, y, z].map(v => Math.round(v / r * 500)).join(); let j = at.get(key)
    if (j === undefined) { const f = 1 + rough * k.noise(x / r * 1.7 + o, y / r * 1.7, z / r * 1.7); j = pts.length; at.set(key, j); pts.push([x * f, y * f * squash, z * f]) }
    idx.push(j)
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); out.setIndex(idx); out.computeVertexNormals(); return out
}
/** A light broadleaf tree, about 1 tall at s = 1. */
export function leafy(k: Kit, x: number, z: number, s: number, y: number, o: { leaf?: string; n?: number; detail?: number; flat?: number } = {}) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    k.add(beam(k, [0, -0.1, 0], [k.rnd(-0.05, 0.05), 0.6, 0], 0.11, 0.07), { color: '#4a3526', grain: 0.8 })
    const n = o.n ?? 3, leaf = o.leaf ?? k.pick(['#2c5a35', '#356a3b', '#274f33'])
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 0.2 : 0; k.add(blob(k, k.rnd(0.27, 0.36), o.detail ?? 0, o.flat ?? 0.85), { color: leaf, grain: 0.85, anim: 'sway', vary: 0.14 }, { x: Math.cos(a) * r, y: 0.72 + k.rnd(-0.05, 0.16), z: Math.sin(a) * r }) }
  })
}
/** A light palm, about 1.7 tall at s = 1. */
export function palmy(k: Kit, x: number, z: number, s: number, y: number, o: { leaf?: string; n?: number } = {}) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const h = k.rnd(1.25, 1.6), l = k.rnd(0.12, 0.34), top: P3 = [l, h, 0], bark = { color: '#6b553e', grain: 0.9 }, n = o.n ?? 8
    k.add(beam(k, [0, -0.1, 0], [l * 0.35, h * 0.55, 0], 0.11, 0.08), bark); k.add(beam(k, [l * 0.35, h * 0.55, 0], top, 0.08, 0.06), bark)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k.rnd(0.5), d = k.rnd(0.55, 0.78), lift = k.rnd(0.02, 0.26), P = (t: number, w: number): P3 => [top[0] + Math.cos(a) * d * t - Math.sin(a) * w, top[1] + lift * Math.sin(t * 2.2) - 0.6 * t * t * d - Math.abs(w) * 0.5, Math.sin(a) * d * t + Math.cos(a) * w]
      const q: [P3, P3, P3, P3][] = []; for (const sd of [-1, 1]) for (const [t0, t1, w0, w1] of [[0, 0.5, 0.02, 0.1], [0.5, 1, 0.1, 0.012]]) q.push(sd > 0 ? [P(t0, 0), P(t1, 0), P(t1, w1), P(t0, w0)] : [P(t0, 0), P(t0, -w0), P(t1, -w1), P(t1, 0)])
      const g = sheets(k, q), nr = g.getAttribute('normal'); for (let j = 0; j < nr.count; j++) nr.setXYZ(j, Math.cos(a) * 0.45, 0.88, Math.sin(a) * 0.45) // leaves catch the light from above
      k.add(g, { color: o.leaf ?? k.pick(['#34733e', '#428a48', '#2c643c']), anim: 'sway', grain: 0.3 })
    }
  })
}
/** A small house: walls, roof and lit windows on the sides asked for (0 = +z, then anticlockwise seen from above). Base on y. */
export function cottage(k: Kit, x: number, z: number, y: number, o: { w?: number; d?: number; h?: number; ry?: number; wall?: string; roof?: string; rise?: number; flat?: boolean; eave?: number; sides?: number[]; rows?: number; lit?: number; pane?: string; stilts?: number } = {}) {
  const w = o.w ?? 0.24, d = o.d ?? 0.18, h = o.h ?? 0.14, e = o.eave ?? 0.03, st = o.stilts ?? 0, rows = o.rows ?? 1
  k.in({ x, y, z, ry: o.ry ?? 0 }, () => {
    if (st) { const q: Geo[] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) q.push(beam(k, [a * w * 0.42, -0.12, b * d * 0.4], [a * w * 0.42, st, b * d * 0.4], 0.018)); q.forEach(g => k.add(g, { color: '#4a3828', grain: 0.6 })) }
    k.add(k.at(new THREE.BoxGeometry(w, h + 0.03, d), { y: st + h / 2 - 0.015 }), { color: o.wall ?? '#b9a58c', grain: 0.35, vary: 0.12 })
    if (o.flat) k.add(k.at(new THREE.BoxGeometry(w + e, 0.02, d + e), { y: st + h + 0.01 }), { color: o.roof ?? '#6b5a4a', grain: 0.4 })
    else k.add(k.gable(w + e * 2, o.rise ?? d * 0.5, d + e * 2), { color: o.roof ?? '#6b4a38', grain: 0.6, vary: 0.14 }, { y: st + h })
    for (const s of o.sides ?? [0]) { const L = s % 2 ? d : w, D = s % 2 ? w : d, n = Math.max(1, Math.round(L / 0.11)); k.in({ ry: (s * Math.PI) / 2 }, () => { for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) if (k.rnd() < (o.lit ?? 0.8)) k.window((i - (n - 1) / 2) * (L / n), st + (h / rows) * (r + 0.28), D / 2, Math.min(0.05, L / n * 0.5), Math.min(0.055, (h / rows) * 0.45), { color: o.pane ?? k.pick(['#FFC070', '#FFAF55', '#FFD9A0']), emit: k.rnd(0.3, 0.65) }) }) }
  })
}
/** A tiny point of light: six points. */
export const spark = (r: number) => { const g = new THREE.OctahedronGeometry(r, 0); g.setAttribute('normal', g.getAttribute('position').clone()); return g }
/** A smooth grid surface from a function of u and v (0 to 1), with colour and flow direction if wanted. It faces u x v (right by up = towards you); flip turns it over. */
export function grid(nu: number, nv: number, f: (u: number, v: number) => P3, o: { col?: (p: P3, u: number, v: number) => string; uv?: (u: number, v: number) => [number, number]; flip?: boolean } = {}): Geo {
  const p: number[] = [], c: number[] = [], t: number[] = [], ix: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = f(u, v); p.push(...q); t.push(...(o.uv ? o.uv(u, v) : [u, v])); if (o.col) c.push(...new THREE.Color(o.col(q, u, v)).toArray())
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(...(o.flip ? [a, a + nu + 2, a + 1, a, a + nu + 1, a + nu + 2] : [a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1])) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); if (o.col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.setIndex(ix); g.computeVertexNormals(); return g
}
/** Sea disc like k.sea(), but light (few triangles) and shaded dead flat, so that reflections run on to the rim. */
export function flatSea(k: Kit, radius = 4.4, y = 0.045, seg = 30): Geo {
  const l: P3[] = [], rings: [number, number][] = [[0, y], [0.45 * radius, y], [0.86 * radius, y], [0.94 * radius, y * 0.5 - 0.02], [radius, -0.08]]
  for (let i = 0; i < seg; i++) for (let j = 1; j < rings.length; j++) { const P = ([r, h]: [number, number], t: number): P3 => [Math.cos((t / seg) * 6.28319) * r, h, Math.sin((t / seg) * 6.28319) * r], a = rings[j - 1], b = rings[j]; l.push(P(a, i), P(b, i + 1), P(b, i)); if (j > 1) l.push(P(a, i), P(a, i + 1), P(b, i + 1)) }
  const g = k.soup(l), n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g
}
/** Turn for k.in() that brings the +z side round to the compass bearing the best view looks from. */
export const facing = (viewFrom: number) => Math.PI - (viewFrom * Math.PI) / 180
/** The ring of mist that melts the rim into the globe. */
export function rim(k: Kit, n = 24, alpha = 0.18, color = '#9fc4dc') { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.1), alpha, color) } }

// ---------- the tower
const S = 6.3 / 330, W = S * 1.13 // a touch wider than life, so that it reads when small
const table = (t: [number, number][]) => (h: number) => { for (let i = 1; i < t.length; i++) if (h <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (h - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1] }
const outer = table([[0, 62.5], [14, 54.5], [28, 47.2], [42, 40.6], [57, 34.5], [72, 29.4], [86, 25.2], [100, 21.8], [115, 19], [135, 15.6], [155, 13], [176, 11], [200, 9.2], [225, 7.7], [250, 6.5], [276, 5.4], [300, 4.2]])
const inner = table([[0, 37], [57, 17.5], [115, 7.6], [176, 1.6], [190, 0]])

export function build(k: Kit) {
  k.in({ ry: Math.PI / 4 }, () => { tower(k); paris(k) })
  rim(k, 24)
}

function tower(k: Kit) {
  const P = (x: number, h: number, z: number): P3 => [x * W, h * S, z * W], gold = '#c8812c'
  type Q = [P3, P3, P3, P3]
  const glow = (h: number) => { const [a, b, hi, lo] = h < 57 ? [0, 57, 0.3, 0.1] : h < 115 ? [57, 115, 0.3, 0.1] : [115, 290, 0.28, 0.07]; return lerp(hi, lo, Math.pow((h - a) / (b - a), 0.7)) }
  const put = (q: Q[], h: number, extra = 0) => k.add(sheets(k, q), { color: gold, emit: Math.max(0.06, glow(h) + extra), grain: 0, metal: 0.2, vary: 0.05 })
  const chord = (a: P3, b: P3, w: number, w1: number) => k.add(beam(k, a, b, w, w1), { color: '#a3753a', grain: 0.15, metal: 0.35, vary: 0.02 })
  // one lattice panel between two edges, each edge given at the bottom and the top
  const panel = (a0: P3, b0: P3, a1: P3, b1: P3, n: P3, w: number, h: number, extra: number, split = 1) => {
    const q: Q[] = [strip(a1, b1, w * 1.1, n)], L = (p: P3, r: P3, t: number): P3 => [lerp(p[0], r[0], t), lerp(p[1], r[1], t), lerp(p[2], r[2], t)]
    for (let i = 0; i < split; i++) { const s0 = i / split, s1 = (i + 1) / split; q.push(strip(L(a0, b0, s0), L(a1, b1, s1), w, n), strip(L(a0, b0, s1), L(a1, b1, s0), w, n)) }
    put(q, h, extra)
  }
  const tiers = [[3, 57, 6], [57, 115, 6], [115, 186, 5]]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [h0, h1, n] of tiers) for (let i = 0; i < n; i++) {
      const lo = lerp(h0, h1, i / n), hi = lerp(h0, h1, (i + 1) / n), o0 = outer(lo), i0 = inner(lo), o1 = outer(hi), i1 = inner(hi)
      const A = (h: number, o: number, q: number) => [P(sx * o, h, sz * o), P(sx * o, h, sz * q), P(sx * q, h, sz * q), P(sx * q, h, sz * o)] as Q
      const a = A(lo, o0, i0), b = A(hi, o1, i1), w = lerp(0.034, 0.016, lo / 190), c0 = lerp(0.075, 0.03, lo / 190), c1 = lerp(0.075, 0.03, hi / 190)
      for (let c = 0; c < 4; c++) if (h0 < 115 || c !== 2) chord(a[c], b[c], c0, c1)
      const N: P3[] = [[sx, 0, 0], [0, 0, -sz], [-sx, 0, 0], [0, 0, sz]], E = [-0.05, 0.1, 0.1, -0.05]
      for (let c = 0; c < 4; c++) { if (h0 === 115 && (c === 1 || c === 2)) continue; const d = (c + 1) % 4; panel(a[c], a[d], b[c], b[d], N[c], w, lo, E[c], lo < 57 && E[c] < 0 ? 2 : 1) }
    }
    // stone feet
    k.add(k.frustum(0.66, 0.66, 0.6, 0.6, 0.075), { color: '#a08d72', grain: 0.8, moss: 0.15 }, { x: sx * 49.7 * W, z: sz * 49.7 * W })
  }
  // the single shaft above
  const n = 9
  for (let i = 0; i < n; i++) {
    const lo = lerp(186, 276, i / n), hi = lerp(186, 276, (i + 1) / n), a = outer(lo), b = outer(hi)
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) chord(P(x * a, lo, z * a), P(x * b, hi, z * b), 0.03, 0.028)
    for (const [ux, uz, nx, nz] of [[1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, 1, -1, 0]]) panel(P(nx * a - ux * a, lo, nz * a - uz * a), P(nx * a + ux * a, lo, nz * a + uz * a), P(nx * b - ux * b, hi, nz * b - uz * b), P(nx * b + ux * b, hi, nz * b + uz * b), [nx, 0, nz], 0.015, lo, 0)
  }
  // on each side: the great arch, the girder over it and the galleries
  for (let f = 0; f < 4; f++) k.in({ ry: (f * Math.PI) / 2 }, () => {
    const face = (x: number, h: number, d = 0): P3 => P(x, h, outer(h) - d), arc = (t: number, r: number): [number, number] => [Math.cos(t) * r, 9 + Math.sin(t) * (r + 3)]
    const m = 16, q: Q[] = [], q2: Q[] = []
    for (let i = 0; i < m; i++) {
      const t0 = (Math.PI * i) / m, t1 = (Math.PI * (i + 1)) / m, a0 = arc(t0, 33.5), a1 = arc(t1, 33.5), b0 = arc(t0, 39.5), b1 = arc(t1, 39.5)
      const ok = (p: [number, number]) => Math.abs(p[0]) < inner(p[1]) + 5
      if (!ok(a0) && !ok(a1)) continue
      q.push(strip(face(...a0), face(...a1), 0.042, [0, 0, 1])); q.push(strip(face(...b0), face(...b1), 0.036, [0, 0, 1])); q2.push(strip(face(...a0), face(...b1), 0.016, [0, 0, 1]), strip(face(...b0), face(...a1), 0.016, [0, 0, 1]))
      q.push([face(...a0), face(...a1), P(a1[0], a1[1], outer(a1[1]) - 5), P(a0[0], a0[1], outer(a0[1]) - 5)]) // the soffit, so the arch has depth
    }
    put(q, 4, 0.08); put(q2, 4, -0.05)
    // girder between the legs under the first deck
    const g: Q[] = [], gw = 21.5
    for (let i = 0; i < 9; i++) { const x0 = lerp(-gw, gw, i / 9), x1 = lerp(-gw, gw, (i + 1) / 9); g.push(strip(face(x0, 50), face(x1, 56.5), 0.018, [0, 0, 1]), strip(face(x0, 56.5), face(x1, 50), 0.018, [0, 0, 1])) }
    g.push(strip(face(-gw, 50), face(gw, 50), 0.03, [0, 0, 1])); put(g, 30, 0)
    const g2: Q[] = []; for (let i = 0; i < 5; i++) { const x0 = lerp(-9.5, 9.5, i / 5), x1 = lerp(-9.5, 9.5, (i + 1) / 5); g2.push(strip(face(x0, 107), face(x1, 114), 0.015, [0, 0, 1]), strip(face(x0, 114), face(x1, 107), 0.015, [0, 0, 1])) }
    g2.push(strip(face(-9.5, 107), face(9.5, 107), 0.022, [0, 0, 1])); put(g2, 90, 0)
    // first deck: a square ring with its frieze, a glazed gallery and rails
    const iron = { color: '#a8743c', grain: 0.2, metal: 0.3, vary: 0.02 }
    k.add(k.box(75 * W, 2.6 * S, 15 * W, 0), iron, { y: 57 * S, z: 30 * W }); k.add(k.box(72 * W, 2 * S, 13 * W, 0), iron, { y: 63.5 * S, z: 28.5 * W })
    for (let i = 0; i < 15; i++) k.add(sheets(k, [strip(P(-35 + i * 5, 59.6, 35.6), P(-35 + i * 5, 63.5, 35), 0.016, [0, 0, 1])]), { color: '#7c4d22', grain: 0 })
    k.add(sheets(k, [[P(-31, 59.6, 33), P(31, 59.6, 33), P(31, 63.5, 33), P(-31, 63.5, 33)]]), { color: '#FFB55A', emit: 0.42, anim: 'none' })
    // second deck
    k.add(k.box(44 * W, 2.4 * S, 22 * W, 0), iron, { y: 115 * S, z: 11 * W }); k.add(k.box(39 * W, 1.8 * S, 19.5 * W, 0), iron, { y: 121 * S, z: 9.75 * W })
    for (let i = 0; i < 9; i++) k.add(sheets(k, [strip(P(-18 + i * 4.5, 117.4, 19.4), P(-18 + i * 4.5, 121, 19), 0.014, [0, 0, 1])]), { color: '#7c4d22', grain: 0 })
    k.add(sheets(k, [[P(-16, 117.4, 17.5), P(16, 117.4, 17.5), P(16, 121, 17.5), P(-16, 121, 17.5)]]), { color: '#FFB55A', emit: 0.45 })
    // third deck
    k.add(sheets(k, [[P(-6, 278.5, 7.2), P(6, 278.5, 7.2), P(6, 283, 7.2), P(-6, 283, 7.2)]]), { color: '#FFC777', emit: 0.55 })
    // light thrown up the legs and the shaft
    for (const sx of [-1, 1]) { k.lamp(sx * 50 * W, 0.16, 67 * W, { power: 1.5, reach: 0.55, color: '#ffb04e' }); k.lamp(sx * 27 * W, 66 * S, 37 * W, { power: 1.1, reach: 0.42, color: '#ffb04e' }) }
    k.lamp(0, 125 * S, 20 * W, { power: 1.1, reach: 0.5, color: '#ffb04e' }); k.lamp(0, 192 * S, 15 * W, { power: 0.6, reach: 0.5, color: '#ffb04e' })
  })
  // summit: cabin, lantern dome and mast
  k.add(k.frustum(11 * S, 11 * S, 18.6 * S, 18.6 * S, 4 * S), { color: '#a8743c', metal: 0.3, grain: 0.2 }, { y: 272.5 * S }); k.add(k.box(18.6 * S, 2 * S, 18.6 * S, 0), { color: '#a8743c', metal: 0.3 }, { y: 276.5 * S })
  k.add(k.box(16 * S, 1.6 * S, 16 * S, 0), { color: '#a8743c', metal: 0.3 }, { y: 283 * S }); k.add(k.cyl(3.6 * S, 5 * S, 9 * S, 8), { color: '#b57f42', metal: 0.3 }, { y: 284.5 * S }); k.add(k.dome(4.6 * S, 1, 10), { color: '#b57f42', metal: 0.4 }, { y: 293 * S })
  k.add(k.cyl(0.012, 0.026, 32 * S, 5), { color: '#8d8478', metal: 0.5 }, { y: 297 * S }); k.add(spark(0.045), { color: '#FFF0CE', emit: 1, anim: 'beacon' }, { y: 299.5 * S }); k.add(spark(0.022), { color: '#ff5a3c', emit: 0.9, anim: 'beacon' }, { y: 330 * S })
  k.lamp(0, 301 * S, 0.12, { power: 0.8, reach: 0.4, color: '#ffdca0' }); k.lamp(0, 60 * S, 0, { power: 1, reach: 0.5, color: '#ffb04e' })
  // the hourly sparkle
  for (let i = 0; i < 136; i++) {
    const h = Math.pow(k.rnd(), 1.3) * 268 + 4, o = outer(h), t = h > 186 ? k.rnd(-1, 1) * o : (k.rnd() < 0.5 ? -1 : 1) * k.rnd(inner(h), o), s = k.pick([-1, 1]), side = k.rnd() < 0.5
    const p = side ? P(t, h, s * (o + 1)) : P(s * (o + 1), h, t)
    k.add(spark(k.rnd(0.011, 0.02)), { color: '#FFF6E2', emit: 1, anim: 'twinkle' }, { x: p[0], y: p[1], z: p[2] })
  }
  // haze that catches the light round the head
  k.mist(0, 5.7, 0, 0.75, 0.16, '#ffcf8a'); k.mist(0, 1.2, 0, 1.3, 0.12, '#ffbe72'); k.mist(0, 2.35, 0, 0.8, 0.1, '#ffbe72')
}

function paris(k: Kit) {
  const bank0 = -2.28, bank1 = -3.62, river = (z: number, x: number) => { const c = z + 0.1 * Math.sin(x * 0.8); return smooth(bank0 + 0.03, bank0 - 0.05, c) * smooth(bank1 - 0.05, bank1 + 0.03, c) }
  const height = (x: number, z: number) => lerp(0.1, -0.12, river(z, x))
  k.island({ rings: 27, height, grain: 0.75, moss: 0.12, color: (x, z) => {
    const lawn = z > 1.75 && Math.abs(x) < 0.62, path = Math.abs(Math.abs(x) - 0.72) < 0.12, patch = Math.abs(x) > 1.5 && Math.abs(z) < 1.4
    return lawn ? mix('#3a5a34', '#5b7a48', 0.5 + 0.5 * k.noise(x * 4, z * 4)) : path ? '#a08a68' : patch ? '#3f5335' : river(z, x) > 0.2 ? '#4c4a42' : '#8b7a60'
  } })
  k.water(k.sea(4.42, 0.02), { color: '#12384e', foam: 0.03 })
  // quay walls and the Pont d'Iena
  for (const [z, s] of [[bank0 + 0.02, 1], [bank1 - 0.02, -1]]) for (let i = 0; i < 9; i++) { const x = -2.9 + i * 0.72; if (Math.abs(x) > 0.42 && Math.abs(x) < (s > 0 ? 3 : 1.3)) k.add(k.box(0.74, 0.17, 0.07, 0), { color: '#93836a', grain: 0.8, moss: 0.3 }, { x, z: z - 0.1 * Math.sin(x * 0.8), y: -0.03, ry: 0.08 * Math.cos(x * 0.8) * s * s }) }
  k.in({ z: (bank0 + bank1) / 2, ry: Math.PI / 2 }, () => {
    k.add(k.arcade(1.44, 0.17, 0.5, 5, 0.23, 0.14), { color: '#b09c7c', grain: 0.6 }, { y: 0 }); k.add(k.box(1.56, 0.035, 0.56, 0), { color: '#b8a485', grain: 0.5 }, { y: 0.17 })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) post(k, -0.66 + i * 0.44, s * 0.25, 0.2, 0.14, 0.4)
  })
  // Haussmann blocks with zinc roofs, left and right
  const block = (x: number, z: number, w: number, d: number, ry: number) => {
    const y = 0.09, h = k.rnd(0.3, 0.38)
    k.in({ x, y, z, ry }, () => {
      k.add(k.box(w, h, d, 0), { color: k.pick(['#c2ae8c', '#b8a383', '#cbb896']), grain: 0.35 }); k.add(k.box(w + 0.03, 0.02, d + 0.03, 0), '#a8977b', { y: h })
      k.add(k.frustum(w, d, w * 0.86, d * 0.72, 0.1), { color: '#4d5c6c', grain: 0.3, metal: 0.25 }, { y: h + 0.02 })
      for (let c = 0; c < 2; c++) k.add(k.box(0.05, 0.07, 0.035, 0), '#8c5a42', { x: (c - 0.5) * w * 0.55, y: h + 0.09 })
      for (const s of [0, 1, 2, 3]) { const L = s % 2 ? d : w, D = s % 2 ? w : d, n = Math.max(2, Math.floor(L / 0.105)); k.in({ ry: (s * Math.PI) / 2 }, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) if (k.rnd() < (r ? 0.33 : 0.6)) k.window((i - (n - 1) / 2) * (L / n), 0.035 + r * 0.075, D / 2, 0.032, r ? 0.05 : 0.045, { color: k.pick(['#FFC070', '#FFAF55', '#FFD9A0']), emit: k.rnd(0.25, 0.6) }) }) }
    })
  }
  for (const s of [-1, 1]) for (const [x, z, w, d] of [[2.55, -1.55, 0.7, 0.42], [3.35, -1.35, 0.6, 0.42], [2.45, -0.65, 0.5, 0.75], [3.25, -0.4, 0.5, 0.8], [2.5, 0.45, 0.5, 0.8], [3.3, 0.7, 0.5, 0.7], [2.3, 1.5, 0.52, 0.7], [3, 1.75, 0.46, 0.7], [1.95, 2.5, 0.5, 0.75], [1.55, 3.4, 0.5, 0.5]]) block(s * x + k.rnd(-0.04, 0.04), z, w, d, k.rnd(-0.05, 0.05))
  // bare winter planes with a few fairy lights
  const plane = (x: number, z: number, s: number) => k.in({ x, z, y: 0.09, ry: k.rnd(6.28), s }, () => {
    const l = k.rnd(-0.06, 0.06), q: [P3, P3, P3, P3][] = []
    k.add(beam(k, [0, -0.1, 0], [l, 0.5, 0], 0.08, 0.05), { color: '#6a5644', grain: 0.6 })
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + k.rnd(0.5), h = k.rnd(0.36, 0.5), r = k.rnd(0.16, 0.34); q.push(strip([l, h, 0], [l + Math.cos(a) * r, h + k.rnd(0.22, 0.5), Math.sin(a) * r], 0.035, [-Math.sin(a), 0, Math.cos(a)], 0.012)) }
    k.add(sheets(k, q), { color: '#6a5644', grain: 0.4, anim: 'sway' })
    for (let i = 0; i < 4; i++) { const a = k.rnd(6.28), r = k.rnd(0.12, 0.3); k.add(spark(0.026), { color: '#FFC873', emit: 0.9, anim: 'twinkle' }, { x: Math.cos(a) * r, y: k.rnd(0.6, 0.92), z: Math.sin(a) * r }) }
  })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { plane(s * (0.98 + k.rnd(-0.04, 0.04)), 1.85 + i * 0.32, k.rnd(0.34, 0.44)); if (i % 2) post(k, s * 0.72, 1.85 + i * 0.32, 0.09, 0.16, 0.45) }
    for (let i = 0; i < 6; i++) plane(s * (1.62 + k.rnd(-0.12, 0.12)), -1.5 + i * 0.55, k.rnd(0.34, 0.46))
    for (let i = 0; i < 7; i++) { const x = s * (0.5 + i * 0.42), z = bank0 + 0.17 - 0.1 * Math.sin(x * 0.8); plane(x + 0.2 * s, z + 0.1, k.rnd(0.3, 0.38)); post(k, x, z, 0.09, 0.15, 0.55) }
    for (let i = 0; i < 2; i++) { const x = s * (0.55 + i * 0.45); post(k, x, bank1 - 0.12 - 0.1 * Math.sin(x * 0.8), 0.09, 0.14, 0.45) }
  }
  // the evergreen side of the gardens: yew, box and laurel round the feet of the tower, along the lawns and the quay
  k.foliage(420, () => {
    const x = k.rnd(-3.9, 3.9), z = k.rnd(-2.1, 3.9), r = Math.hypot(x, z), ax = Math.abs(x), foot = ax > 0.62 && ax < 1.32 && Math.abs(z) > 0.62 && Math.abs(z) < 1.32
    const garden = (ax > 1.3 && ax < 2.05 && z < 1.3) || (z > 1.7 && ax > 0.5 && ax < 0.64) || (z > 1.7 && ax > 1.05 && ax < 1.25) || (ax > 2.75 && ax < 2.9) || r > 3.75
    return !garden || foot || r > 4.05 || river(z, x) > 0.01 || k.noise(x * 2.7 + 1, z * 2.7) < -0.12 ? null : [x, z, 0.1 * smooth(1, 0.8, r / 4.5) - 0.16 * smooth(0.8, 1, r / 4.5) - 0.01, k.rnd(0.1, 0.22)]
  }, { kinds: ['bush', 'bush', 'bush', 'tuft', 'tree'], leaf: ['#33573a', '#45703f', '#28483a', '#5a7a48'] })
  // a river boat
  k.in({ x: 1.35, z: -2.85, y: 0.02, ry: 0.1 }, () => { k.add(k.frustum(0.5, 0.1, 0.62, 0.15, 0.06), '#3d4653'); k.add(k.box(0.42, 0.05, 0.1, 0), { color: '#FFCB85', emit: 0.4, anim: 'window' }, { y: 0.06 }); k.add(k.box(0.46, 0.012, 0.13, 0), '#d8d2c4', { y: 0.11 }); k.lamp(0, 0.1, -0.14, { power: 0.5, reach: 0.5 }) })
}
