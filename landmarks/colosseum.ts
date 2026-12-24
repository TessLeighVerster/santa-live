import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// The Colosseum from the north-west, the postcard side. The long axis lies about 113 to 293 degrees. The outer ring survives only on the
// north side and steps down at its west end (Valadier's brick buttress); elsewhere the lower inner ring shows.
export const meta = { viewFrom: 316, height: 2.6, radius: 5 }
export const bakeOptions = { fine: 0.5, coarse: 1.4 }

const D = Math.PI / 180
const A = 3.0, B = 2.5, N = 56 // half axes, bays all the way round
const EL = [Math.sin(113 * D), -Math.cos(113 * D)], ES = [Math.sin(23 * D), -Math.cos(23 * D)]
const STONE = '#d3ba95', BRICK = '#b07a55'

/** A lumpy rounded mass with shared, smooth points: about 42 instead of the 240 of k.rock. */
const blob = (k: Kit, r: number, squash = 1, rough = 0.3): Geo => {
  const g = new THREE.IcosahedronGeometry(r, 1); g.deleteAttribute('normal'); g.deleteAttribute('uv')
  const w = mergeVertices(g, 1e-4), p = w.getAttribute('position'), o = k.rnd(90)
  for (let i = 0; i < p.count; i++) { const f = 1 + rough * k.noise((p.getX(i) / r) * 1.7 + o, (p.getY(i) / r) * 1.7, (p.getZ(i) / r) * 1.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f) }
  w.computeVertexNormals(); return w
}

/** A street lantern in 60 points. */
const post = (k: Kit, x: number, z: number, y: number, h: number) => { const c = { color: '#23262c', metal: 0.5 }; k.add(new THREE.CylinderGeometry(0.01, 0.014, h, 4, 1, true).translate(0, h / 2, 0), c, { x, y, z }); k.add(k.box(0.05, 0.065, 0.05, 0), { color: '#FFB24A', emit: 0.9, anim: 'flicker' }, { x, y: y + h, z }); k.add(new THREE.ConeGeometry(0.045, 0.035, 4, 1, true).translate(0, 0.017, 0), c, { x, y: y + h + 0.065, z, ry: 0.785 }) }

export function build(k: Kit) {
  // equal steps along the ellipse; bay 0 starts at the middle of the surviving north side, numbers rise towards the west
  const tt: number[] = [], len: number[] = [0], M0 = 2000
  for (let i = 1; i <= M0; i++) { const t = (i / M0) * 2 * Math.PI, u = ((i - 1) / M0) * 2 * Math.PI; len.push(len[i - 1] + Math.hypot(A * (Math.sin(Math.PI / 2 + t) - Math.sin(Math.PI / 2 + u)), B * (Math.cos(Math.PI / 2 + t) - Math.cos(Math.PI / 2 + u)))) }
  for (let j = 0, i = 0; j < N * 4; j++) { const want = (j / (N * 4)) * len[M0]; while (len[i + 1] < want) i++; tt.push(((i + (want - len[i]) / (len[i + 1] - len[i])) / M0) * 2 * Math.PI + Math.PI / 2) }
  /** Point on the ring: s in bays, o outwards from the outer wall. */
  const E = (s: number, o: number, y: number): P3 => {
    const q = (((s * 4) % (N * 4)) + N * 4) % (N * 4), j = Math.floor(q), f = q - j, t0 = tt[j], t1 = j + 1 < N * 4 ? tt[j + 1] : tt[0] + 2 * Math.PI, t = lerp(t0, t1, f)
    const c = Math.cos(t), n = Math.sin(t); let nx = c / A, ny = n / B; const l = Math.hypot(nx, ny); nx /= l; ny /= l
    const u = A * c + nx * o, v = B * n + ny * o
    return [EL[0] * u + ES[0] * v, y, EL[1] * u + ES[1] * v]
  }
  let soup: P3[] = []
  /** Quad with its face turned towards the point `to`. */
  const quad = (a: P3, b: P3, c: P3, d: P3, to: P3) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const s = n[0] * (to[0] - a[0]) + n[1] * (to[1] - a[1]) + n[2] * (to[2] - a[2])
    if (s >= 0) soup.push(a, b, c, a, c, d); else soup.push(a, c, b, a, d, c)
  }
  const flush = (m: M, soft = 0.7) => { if (soup.length) k.add(soft ? toCreasedNormals(k.soup(soup), soft) : k.soup(soup), m); soup = [] }
  const mid = (i: number, o: number, y: number): P3 => { const a = E(i, o, y), b = E(i + 1, o, y); return [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2] }
  const P = (i: number, u: number, o: number, y: number): P3 => { const a = E(i, o, y), b = E(i + 1, o, y); return [lerp(a[0], b[0], u), y, lerp(a[2], b[2], u)] }

  /** One bay of wall with an arched opening. */
  const archBay = (i: number, o: number, y: number, h: number, depth: number, w = 0.64, ah = 0.68, m: M = STONE, seg = 6) => {
    const pitch = Math.hypot(E(i, o, 0)[0] - E(i + 1, o, 0)[0], E(i, o, 0)[2] - E(i + 1, o, 0)[2]), r = (w * pitch) / 2, sp = h * ah - r, out = mid(i, o + 9, y + h / 2)
    const u0 = 0.5 - w / 2, u1 = 0.5 + w / 2
    quad(P(i, 0, o, y), P(i, u0, o, y), P(i, u0, o, y + h), P(i, 0, o, y + h), out); quad(P(i, u1, o, y), P(i, 1, o, y), P(i, 1, o, y + h), P(i, u1, o, y + h), out)
    const a: [number, number][] = []; for (let s = 0; s <= seg; s++) { const q = Math.PI * (1 - s / seg); a.push([0.5 + (Math.cos(q) * w) / 2, y + sp + Math.sin(q) * r]) }
    const c = mid(i, o - depth / 2, y + sp)
    for (let s = 0; s < seg; s++) { const [p, e] = a[s], [q, f] = a[s + 1]; quad(P(i, p, o, e), P(i, q, o, f), P(i, q, o, y + h), P(i, p, o, y + h), out); quad(P(i, p, o, e), P(i, q, o, f), P(i, q, o - depth, f), P(i, p, o - depth, e), c) }
    for (const u of [u0, u1]) quad(P(i, u, o, y), P(i, u, o, y + sp), P(i, u, o - depth, y + sp), P(i, u, o - depth, y), c)
    flush(m)
  }
  const wall = (i: number, o: number, y: number, y1: number, m: M, inward = false, ya = y1, i1 = i + 1) => { quad(E(i, o, y), E(i1, o, y), E(i1, o, ya), E(i, o, y1), mid(i, inward ? o - 1 : o + 9, y)); flush(m) }
  /** A moulding or floor that runs from bay a to bay b. */
  const band = (a: number, b: number, o0: number, o1: number, y0: number, y1: number, m: M, under = true) => {
    for (let i = a; i < b; i++) { const up = mid(i, o0, 99), dn = mid(i, o0, -99), ou = mid(i, 30, y0); quad(E(i, o1, y0), E(i + 1, o1, y0), E(i + 1, o1, y1), E(i, o1, y1), ou); quad(E(i, o0, y1), E(i + 1, o0, y1), E(i + 1, o1, y1), E(i, o1, y1), up); if (under) quad(E(i, o0, y0), E(i + 1, o0, y0), E(i + 1, o1, y0), E(i, o1, y0), dn) }
    flush(m)
  }
  const slab = (a: number, b: number, o0: number, o1: number, y: number) => { for (let i = a; i < b; i++) quad(E(i, o0, y), E(i + 1, o0, y), E(i + 1, o1, y), E(i, o1, y), mid(i, o0, 99)); flush('#a5845c') }
  /** Half column on the wall at bay line s. */
  const column = (s: number, o: number, y: number, h: number, w: number, out: number, m: M, cap = true) => {
    const e = (u: number, d: number, yy: number) => E(s + u, o + d, yy), far = E(s, o + 9, y), pr: [number, number][] = [[-w, 0], [-w * 0.55, out], [w * 0.55, out], [w, 0]]
    for (let i = 0; i < 3; i++) quad(e(pr[i][0], pr[i][1], y), e(pr[i + 1][0], pr[i + 1][1], y), e(pr[i + 1][0] * 0.9, pr[i + 1][1], y + h), e(pr[i][0] * 0.9, pr[i][1], y + h), far)
    if (cap) for (const [yy, hh, g] of [[y + h - 0.045, 0.045, 1.45]]) { const q: [number, number][] = [[-w * g, 0], [-w * g, out + 0.02], [w * g, out + 0.02], [w * g, 0]]; for (let i = 0; i < 3; i++) quad(e(q[i][0], q[i][1], yy), e(q[i + 1][0], q[i + 1][1], yy), e(q[i + 1][0], q[i + 1][1], yy + hh), e(q[i][0], q[i][1], yy + hh), i === 1 ? far : i ? e(9, 0, yy) : e(-9, 0, yy)); quad(e(-w * g, 0, yy + hh), e(-w * g, out + 0.02, yy + hh), e(w * g, out + 0.02, yy + hh), e(w * g, 0, yy + hh), E(s, o, 99)) }
    flush(m)
  }
  const stone = (v = 0.1, pale = 0): M => ({ color: mix(mix(STONE, k.pick(['#b3966e', '#d8c19c', '#c0a27e', '#ab9172']), k.rnd(0.55)), '#e0d2b8', pale), grain: 0.62, moss: 0.06, vary: v })
  const brick = (): M => ({ color: mix(BRICK, k.pick(['#8c5a3e', '#b9835c', '#a88562']), k.rnd(0.6)), grain: 1, moss: 0.25, vary: 0.12 })

  // ---------- the outer ring: 22 bays, three storeys of arches and the attic
  const G = 0.06, F = [G, G + 0.62, G + 1.24, G + 1.84], H = [0.62, 0.62, 0.6, 0.7], a0 = -11, a1 = 11, DEP = 0.13
  const reach = [4, 2, 1] // how many brick buttress bays go on past the west end, by storey
  for (let f = 0; f < 3; f++) {
    for (let i = a0; i < a1; i++) archBay(i, 0, F[f], H[f], DEP, 0.62, 0.72, stone())
    for (let i = a0; i <= a1; i++) column(i, 0, F[f] + 0.02, H[f] - 0.1, 0.095, 0.045, stone(0.05))
    band(a0, a1, 0, 0.075, F[f] + H[f] - 0.075, F[f] + H[f] + 0.01, stone(0))
    // Valadier's buttress: brick arches in steps
    for (let j = 0; j < reach[f]; j++) { archBay(a1 + j, 0, F[f], H[f], DEP, 0.52, 0.66, brick(), 5); column(a1 + j + 1, 0, F[f], H[f] - 0.04, 0.16, 0.03, brick(), false) }
    band(a1, a1 + reach[f], -0.34, 0.045, F[f] + H[f] - 0.06, F[f] + H[f], { color: '#c0a27a', grain: 0.8 })
    for (let j = 0.5; j < reach[f]; j += 1.5) { const p = E(a1 + j, -0.2, F[f] + 0.16); k.lamp(p[0], p[1], p[2], { power: 1.3, reach: 0.36, color: '#FFB24A' }) }
    { const s = a1 + reach[f]; quad(E(s, 0, F[f]), E(s, -0.36, F[f]), E(s, -0.36, F[f] + H[f]), E(s, 0, F[f] + H[f]), E(s + 5, 0, F[f])); flush(brick()) }
    // Stern's plain brick wedge at the east end
    const e = a0 - (3 - f) * 0.55; wall(e, 0.03, F[f], F[f] + H[f], brick(), false, F[f] + H[f], a0); quad(E(e, 0.03, F[f]), E(e, -0.36, F[f]), E(e, -0.36, F[f] + H[f]), E(e, 0.03, F[f] + H[f]), E(e - 5, 0, F[f])); quad(E(e, 0.03, F[f] + H[f]), E(a0, 0.03, F[f] + H[f]), E(a0, -0.36, F[f] + H[f]), E(e, -0.36, F[f] + H[f]), E(e, 0, 99)); flush(brick())
  }
  // attic: flat pilasters, small square windows in every other bay, brackets under the crown
  const aty = F[3], ath = H[3]
  for (let i = a0; i < a1; i++) {
    const m = stone(0.08, 0.5), win = (i & 1) === 0
    if (!win) wall(i, 0, aty, aty + ath, m)
    else { const o = mid(i, 9, aty), w0 = 0.36, w1 = 0.64, h0 = aty + 0.24, h1 = aty + 0.4; for (const [p, q, y, z] of [[0, w0, aty, aty + ath], [w1, 1, aty, aty + ath], [w0, w1, aty, h0], [w0, w1, h1, aty + ath]]) quad(P(i, p, 0, y), P(i, q, 0, y), P(i, q, 0, z), P(i, p, 0, z), o); const c = mid(i, -0.04, (h0 + h1) / 2); quad(P(i, w0, 0, h0), P(i, w1, 0, h0), P(i, w1, -0.1, h0), P(i, w0, -0.1, h0), c); quad(P(i, w0, 0, h0), P(i, w0, 0, h1), P(i, w0, -0.1, h1), P(i, w0, -0.1, h0), c); quad(P(i, w1, 0, h0), P(i, w1, 0, h1), P(i, w1, -0.1, h1), P(i, w1, -0.1, h0), c); flush(m); wall(i, -0.1, h0 - 0.02, h1 + 0.02, { color: '#1c1511', grain: 0.4 }) }
    wall(i, -0.13, aty - 0.5, aty + ath, stone(), true)
    for (const u of [0.3, 0.7]) { const w = 0.06, b0 = aty + ath * 0.68, b1 = b0 + 0.055; quad(P(i, u - w, 0.05, b0), P(i, u + w, 0.05, b0), P(i, u + w, 0.05, b1), P(i, u - w, 0.05, b1), mid(i, 9, b0)); quad(P(i, u - w, 0, b1), P(i, u + w, 0, b1), P(i, u + w, 0.05, b1), P(i, u - w, 0.05, b1), mid(i, 0, 99)); quad(P(i, u - w, 0, b0), P(i, u + w, 0, b0), P(i, u + w, 0.05, b0), P(i, u - w, 0.05, b0), mid(i, 0, -99)); flush(stone()) }
  }
  for (let i = a0; i <= a1; i++) column(i, 0, aty + 0.02, ath - 0.1, 0.1, 0.028, stone(0.05, 0.5), false)
  band(a0, a1, -0.13, 0.07, aty + ath - 0.075, aty + ath, stone(0, 0.6))
  for (const s of [a0, a1]) { quad(E(s, 0, aty - 0.02), E(s, -0.13, aty - 0.02), E(s, -0.13, aty + ath), E(s, 0, aty + ath), E(s + (s > 0 ? 5 : -5), 0, aty)); flush(stone()) }

  // ---------- floors and the wall behind the outer ring, which catches the lamplight
  const o2 = -0.34, W2 = [0.6, 0.6]
  for (let f = 0; f < 3; f++) { slab(a0, a1, -0.36, -0.02, F[f] + H[f] - 0.055); for (let i = a0; i < a1; i++) wall(i, o2, F[f], F[f] + H[f] - 0.05, { color: '#b08a62', grain: 0.8 }) }
  // ---------- the inner ring: two storeys of arches where the outer ring has fallen, with a ragged third
  const rag = (i: number) => 0.16 + 0.3 * smooth(-0.5, 0.6, k.noise(i * 0.55, 3)) + (i % 5 === 0 ? 0.08 : 0) + 0.35 * smooth(a1 + 7, a1, i) + 0.35 * smooth(N + a0 - 6, N + a0, i)
  for (let i = a1; i < N + a0; i++) {
    const m = stone()
    for (let f = 0; f < 2; f++) { archBay(i, o2, F[f], W2[f] + 0.02, 0.12, 0.56, 0.7, f ? m : stone(), 5); column(i, o2, F[f], W2[f] - 0.04, 0.11, 0.03, stone(), false) }
    wall(i, o2, F[2] - 0.02, F[2] + rag(i), brick(), false, F[2] + rag(i + 1)); wall(i, o2 - 0.12, F[1], F[2] + rag(i), brick(), true, F[2] + rag(i + 1))
    quad(E(i, o2, F[2] + rag(i)), E(i + 1, o2, F[2] + rag(i + 1)), E(i + 1, o2 - 0.12, F[2] + rag(i + 1)), E(i, o2 - 0.12, F[2] + rag(i)), E(i, o2, 99)); flush(brick())
  }
  for (const f of [0, 1]) { band(a1, N + a0, o2, o2 + 0.05, F[f] + 0.555, F[f] + 0.6, stone(0)); slab(a1, N + a0, o2 - 0.3, o2 - 0.02, F[f] + 0.575) }
  const o3 = -0.62
  for (let i = a1; i < N + a0; i++) wall(i, o3, G, F[2] - 0.04, { color: '#a87c56', grain: 0.9 })

  // ---------- inside: broken seating banks that fall to the arena, radial walls, and the cells under the floor
  const tiers = [[-0.62, 1.5], [-0.9, 1.22], [-1.14, 0.92], [-1.36, 0.6], [-1.52, 0.3]]
  for (let i = 0; i < N; i += 2) {
    const n = k.noise(i * 0.5, 9)
    for (let j = 0; j < tiers.length - 1; j++) { const [o, y] = tiers[j], [p, z] = tiers[j + 1], w = 0.1 * k.noise(i * 0.9, j * 3), gone = n > 0.35 && j < 2 ? -0.32 : 0, yy = y + w + gone; quad(E(i, o, yy), E(i + 2, o, yy), E(i + 2, p, yy), E(i, p, yy), mid(i, o, 99)); quad(E(i, p, yy), E(i + 2, p, yy), E(i + 2, p, z - 0.35), E(i, p, z - 0.35), mid(i, -9, yy)) }
    flush(j3(k, brick, stone))
  }
  for (let i = 0; i < N; i += 3) { const h = k.rnd(1.45, 1.85), a = E(i + 0.5, -0.62, 0), b = E(i + 0.5, -1.0, 0); k.add(k.hull([[a[0] - 0.03, 0.9, a[2] - 0.03], [a[0] + 0.03, 0.9, a[2] + 0.03], [b[0] - 0.03, 0.8, b[2] - 0.03], [b[0] + 0.03, 0.8, b[2] + 0.03], [a[0] - 0.03, h, a[2] - 0.03], [a[0] + 0.03, h, a[2] + 0.03], [b[0], h - 0.45, b[2]]]), brick()) }
  const arena: P3[] = []; for (let i = 0; i < N; i += 2) arena.push([0, 0.24, 0], E(i, -1.5, 0.24), E(i + 2, -1.5, 0.24)); k.add(k.soup(arena.map((_, i) => arena[i - (i % 3) + [0, 2, 1][i % 3]])), { color: '#b8986a', grain: 0.8 })
  for (let j = -4; j <= 4; j++) { const v = j * 0.14, L = 1.25 * Math.sqrt(Math.max(0.05, 1 - (v / 0.95) ** 2)); k.add(k.box(L * 1.5, 0.14, 0.05, 0), brick(), { x: ES[0] * v, z: ES[1] * v, y: 0.24, ry: -Math.atan2(EL[1], EL[0]) }) }

  // ---------- light: every gallery glows from within
  for (let f = 0; f < 3; f++) for (let i = a0 + 0.95; i < a1; i += 2.02) { const p = E(i, -0.2, F[f] + 0.13); k.lamp(p[0], p[1], p[2], { power: [2.3, 1.9, 1.4][f], reach: 0.36, color: f === 0 ? '#FFB24A' : '#FFBE66' }) }
  for (let f = 0; f < 2; f++) for (let i = a1 + 0.9; i < N + a0; i += 2.4) { const p = E(i, -0.52, F[f] + 0.14); k.lamp(p[0], p[1], p[2], { power: 1.9, reach: 0.36, color: '#FFB85A' }) }
  for (let i = 0; i < 9; i++) { const p = E((i * N) / 9, -1.35, 0.95); k.lamp(p[0], p[1], p[2], { power: 1.5, reach: 0.8, color: '#FFB765' }) }
  k.lamp(0, 0.7, 0, { power: 0.8, reach: 0.9, color: '#ffc98a' })
  for (let i = 0; i < 14; i++) { const p = E(i * 4 + 1, 0.42, 0.13); k.lamp(p[0], p[1], p[2], { power: 0.6, reach: 0.5, color: '#FFB765' }) }
  for (let i = a0 + 1.5; i < a1; i += 3) { const p = E(i, 0.2, aty + 0.02); k.lamp(p[0], p[1], p[2], { power: 0.8, reach: 0.45, color: '#FFC98f' }) }
  for (let i = a0 + 2; i < a1; i += 5) { const p = E(i, 1.1, aty + 0.75); k.lamp(p[0], p[1], p[2], { power: 0.55, reach: 1.1, color: '#a9c6e4' }) }
  for (const i of [a1 + 3.2, a1 + 6.5, a1 + 10, a1 + 15, a1 + 20, a1 + 25]) { const p = E(i, -0.1, F[2] + 0.05); k.lamp(p[0], p[1], p[2], { power: 1.2, reach: 0.5, color: '#FFB24A' }) }

  // ---------- the piazza
  const T = (x: number, z: number) => Math.hypot(x, z)
  k.island({ rings: 20, height: (x, z) => 0.05 + 0.1 * smooth(3.6, 4.2, T(x, z)) * Math.max(0, k.noise(x * 0.8, z * 0.8 + 4)), grain: 0.55, moss: 0.15, color: (x, z) => { const g = smooth(3.7, 4.1, T(x, z) + 0.7 * k.noise(x * 0.9, z * 0.9)) * 0.85; return mix(mix('#7d6f5c', '#a58f70', 0.5 + 0.5 * k.noise(x * 4, z * 4)), mix('#3c5230', '#566a3a', 0.5 + 0.5 * k.noise(x * 2, z * 2)), g) } })
  const at = (b: number, r: number): [number, number] => [Math.sin(b * D) * r, -Math.cos(b * D) * r]
  // stone pines: bare trunk, flat cloud of needles
  const pine = (b: number, r: number, s: number) => { const [x, z] = at(b, r), l = k.rnd(-0.12, 0.12); k.in({ x, z, y: 0.03, s, ry: k.rnd(6) }, () => { k.add(k.tube([[0, 0, 0], [l * 0.4, 0.6, 0], [l, 1.15, 0]], 0.045, 5, true, 4), { color: '#6a4a35', grain: 0.9 }); for (let i = 0; i < 5; i++) { const a = i * 1.57, q = i ? 0.28 : 0; k.add(blob(k, k.rnd(0.27, 0.33), 0.5), { color: k.pick(['#2b5233', '#34603a', '#28492f']), grain: 0.8, anim: 'sway' }, { x: l + Math.cos(a) * q, y: 1.18 + k.rnd(0.08), z: Math.sin(a) * q }) } }) }
  for (const [b, r, s] of [[20, 3.8, 0.95], [31, 4.0, 0.75], [258, 3.95, 0.9], [60, 3.8, 0.9], [150, 3.8, 1], [200, 3.75, 0.9], [283, 3.95, 0.92], [290, 4.08, 0.68], [351, 3.98, 0.8]]) pine(b, r, s)
  for (const b of [36, 44, 100, 134, 180, 188, 250]) { const [x, z] = at(b, k.rnd(3.8, 4)); const h = k.rnd(0.75, 1); k.add(blob(k, 0.5, 1, 0.2), { color: k.pick(['#234a35', '#2a5239']), grain: 0.8, anim: 'sway' }, { x, z, y: h * 0.48, sx: 0.2, sz: 0.2, sy: h }) }
  // the Arch of Constantine, south-west
  { const [x, z] = at(228, 3.62); k.in({ x, z, y: 0.05, ry: Math.PI - 228 * D, s: 1 }, () => { const m = { color: '#cbb596', grain: 0.8 }; k.add(k.extrude([[-0.42, 0], [0.42, 0], [0.42, 0.72], [-0.42, 0.72]], 0.24, [k.archPoints(0, 0.0001, 0.2, 0.46, 6), k.archPoints(-0.27, 0.0001, 0.12, 0.3, 5), k.archPoints(0.27, 0.0001, 0.12, 0.3, 5)]), m); k.add(k.box(0.9, 0.035, 0.32, 0), m, { y: 0.52 }); k.add(k.box(0.88, 0.03, 0.3, 0), m, { y: 0.72 }); for (const s of [-1, 1]) for (const c of [-0.38, -0.155, 0.155, 0.38]) k.add(k.cyl(0.017, 0.02, 0.5, 6, true), m, { x: c, z: s * 0.145, y: 0.02 }); for (const s of [-1, 1]) k.lamp(0, 0.1, s * 0.32, { power: 0.8, reach: 0.5 }) }) }
  // the Colosseum is famous for its wild plants: grass and capers on the ledges, laurel, oleander and long grass round the piazza
  const wild = { leaf: ['#3f6238', '#587844', '#2f5236', '#7a8048'], blossom: ['#d8566a', '#e8e0d0', '#c06aa8'] }
  k.foliage(620, () => { const a = k.rnd() < 0.6 ? k.rnd(250, 382) : k.rnd(360), r = k.rnd(3.5, 4.12), [x, z] = at(a, r); return smooth(3.6, 4.0, T(x, z) + 0.7 * k.noise(x * 0.9, z * 0.9)) < 0.45 || k.noise(x * 1.8 + 4, z * 1.8) < -0.12 ? null : [x, z, 0.05 - 0.16 * smooth(3.6, 4.5, r), k.rnd(0.08, 0.17)] }, { ...wild, kinds: ['bush', 'bush', 'tuft', 'tuft', 'fern'] })
  k.foliage(90, () => { const i = k.rnd(a1 + 0.5, N + a0 - 0.5), f = k.pick([1, 2]), p = E(i, k.pick([-0.32, -0.4]), 0); return k.noise(i * 0.9, f * 5) < 0 ? null : [p[0], p[2], f === 1 ? F[0] + 0.6 : F[2] + rag(Math.floor(i)) * 0.7, k.rnd(0.06, 0.13)] }, { ...wild, kinds: ['bush', 'tuft', 'fern'] })
  // fallen column drums and blocks, street lanterns, late walkers
  for (let i = 0; i < 12; i++) { const [x, z] = at(k.rnd(360), k.rnd(3.35, 3.75)); if (k.rnd() < 0.5) k.add(k.cyl(0.05, 0.055, k.rnd(0.07, 0.22), 8), stone(), { x, z, y: 0.04 }); else k.add(k.box(k.rnd(0.1, 0.18), 0.08, 0.1, 0.01), stone(), { x, z, y: 0.04, ry: k.rnd(6) }) }
  for (const b of [278, 304, 328, 352, 80, 130, 190]) { const [x, z] = at(b, 3.72); post(k, x, z, 0.04, 0.34); k.lamp(x, 0.42, z, { power: 0.6, reach: 1.3 }) }
  for (const b of [286, 300, 316, 332, 348]) { const [x, z] = at(b, 3.5); k.lamp(x, 0.16, z, { power: 0.7, reach: 0.6, color: '#FFB765' }) }
  for (const [b, r] of [[309, 3.65], [311, 3.6], [334, 3.6]]) { const [x, z] = at(b, r); k.figure(x, z, { y: 0.045, s: 0.62 }) }
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-1.2, 1.2), 0.8, k.rnd(-1.2, 1.2), 0.8, 0.12, '#d9b48a')
}
const j3 = (k: Kit, a: () => M, b: () => M) => (k.rnd() < 0.55 ? b() : a())
