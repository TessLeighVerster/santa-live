import * as THREE from 'three'
import { type Kit, type P3 } from '../tools/kit.ts'
/**
 * One reindeer, faces +z, standing square with its hooves on y = 0.
 * The coat is a single skin: soft shapes melted together, covered with even triangles that are smaller where it bends.
 * anim 20: coat, 0: harness (src/world/team.ts works out from the position how much each point follows a leg or the neck).
 * 10..13: hooves (front left, front right, back left, back right). 14, 15: ears. 30: head. 31: nose. 36: eyelids. 37: a tuft of hair on the forehead. 38: eyes. The joints are listed in team.ts.
 * 32..35: four kinds of antlers (classic, grand, lyre, young). Each animal wears one kind and the others are folded away, see src/world/herd.ts, which
 * also gives every animal its own proportions and repaints the coat: the tones painted here only say what is fur, what is pale and what is dark.
 */
/** parts: raise it here and in team.ts when the anim numbers change, so that no browser mixes an old file with new code. apart: the kinds of antlers and the tuft are baked this far from each other, so that they do not shade one another or a head without them. */
export const meta = { viewFrom: 90, height: 1.5, radius: 0.8, parts: 3, apart: 1 }
export const bakeOptions = { aoDist: 0.32, aoRays: 48, fine: 0.4, coarse: 0.5 }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---------- the shape: distance to the coat, negative inside
const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const egg = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.hypot(a, b, c), q = Math.hypot(a / rx, b / ry, c / rz); return q < 1e-9 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / q }
/** A rounded bar from one point to another that changes thickness on the way. */
const limb = (x: number, y: number, z: number, a: P3, b: P3, ra: number, rb: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t) }

function torso(x: number, y: number, z: number) {
  let d = egg(x, y, z, 0, 0.765, 0.13, 0.152, 0.198, 0.27) // ribs
  d = melt(d, limb(x, y, z, [0, 0.785, 0.06], [0, 0.808, -0.24], 0.15, 0.134), 0.1) // loin
  d = melt(d, egg(x, y, z, 0, 0.805, -0.315, 0.128, 0.148, 0.165), 0.08) // croup
  d = melt(d, egg(x, y, z, 0, 0.905, 0.2, 0.055, 0.075, 0.15), 0.1) // withers
  d = melt(d, egg(x, y, z, 0, 0.695, 0.315, 0.11, 0.145, 0.125), 0.09) // breast
  return d
}
function neck(x: number, y: number, z: number) {
  const d = limb(x * 1.08, y, z, [0, 0.85, 0.3], [0, 1.12, 0.505], 0.132, 0.072)
  // the mane hangs below the neck in soft locks
  const lock = 0.007 * Math.sin(x * 95 + Math.sin(y * 21) * 1.3) * st(0.06, -0.02, y - 1.02 + (0.5 - z) * 0.6) * st(0.36, 0.44, z)
  let m = limb(x, y, z, [0, 1.03, 0.515], [0, 0.8, 0.475], 0.058, 0.09); m = melt(m, limb(x, y, z, [0, 0.8, 0.47], [0, 0.665, 0.43], 0.085, 0.034), 0.05)
  return melt(d, m + lock, 0.06)
}
function head(x: number, y: number, z: number) {
  const X = Math.abs(x)
  let d = egg(x, y, z, 0, 1.172, 0.565, 0.072, 0.078, 0.092) // skull
  d = melt(d, limb(x, y, z, [0, 1.148, 0.61], [0, 1.092, 0.775], 0.06, 0.041), 0.05) // bridge of the nose
  d = melt(d, egg(x, y, z, 0, 1.072, 0.782, 0.05, 0.041, 0.048), 0.035) // soft broad muzzle
  d = melt(d, egg(X, y, z, 0.03, 1.115, 0.6, 0.036, 0.05, 0.075), 0.04) // cheeks
  d = melt(d, egg(X, y, z, 0.05, 1.203, 0.6, 0.02, 0.018, 0.034), 0.03) // brows
  d = melt(d, limb(X, y, z, [0.034, 1.215, 0.55], [0.045, 1.262, 0.532], 0.026, 0.021), 0.03) // the bases that the antlers grow from
  return d
}
/** Bones of the standing legs, for the right side. */
const FRONT: P3[] = [[0.078, 0.86, 0.2], [0.098, 0.705, 0.285], [0.092, 0.575, 0.235], [0.086, 0.315, 0.258], [0.086, 0.1, 0.255], [0.086, 0.045, 0.282]]
const BACK: P3[] = [[0.068, 0.815, -0.315], [0.1, 0.605, -0.215], [0.092, 0.35, -0.4], [0.09, 0.1, -0.378], [0.09, 0.045, -0.352]]
function legFront(X: number, y: number, z: number) {
  let d = limb(X, y, z, FRONT[0], FRONT[1], 0.06, 0.082)
  d = melt(d, limb(X, y, z, FRONT[1], FRONT[2], 0.076, 0.056), 0.05)
  let l = limb(X, y, z, FRONT[2], FRONT[3], 0.053, 0.0285)
  l = melt(l, egg(X, y, z, 0.086, 0.318, 0.262, 0.031, 0.042, 0.032), 0.02) // knee
  l = melt(l, limb(X, y, z, FRONT[3], FRONT[4], 0.0245, 0.0215), 0.02)
  l = melt(l, egg(X, y, z, 0.086, 0.102, 0.252, 0.027, 0.03, 0.029), 0.02) // fetlock
  l = melt(l, limb(X, y, z, FRONT[4], FRONT[5], 0.0235, 0.029), 0.015)
  return melt(d, l, 0.045)
}
function legBack(X: number, y: number, z: number) {
  let d = limb(X, y, z, BACK[0], BACK[1], 0.112, 0.078)
  d = melt(d, limb(X, y, z, [0.085, 0.74, -0.4], [0.094, 0.56, -0.325], 0.075, 0.045), 0.07) // back of the thigh
  d = melt(d, limb(X, y, z, [0.05, 0.715, -0.05], [0.094, 0.635, -0.19], 0.04, 0.066), 0.08) // flank: the fold of skin from the belly to the stifle
  let l = limb(X, y, z, BACK[1], BACK[2], 0.07, 0.028)
  l = melt(l, limb(X, y, z, [0.092, 0.372, -0.42], [0.092, 0.322, -0.402], 0.0205, 0.025), 0.03) // point of the hock
  l = melt(l, limb(X, y, z, BACK[2], BACK[3], 0.0265, 0.022), 0.02)
  l = melt(l, egg(X, y, z, 0.09, 0.102, -0.382, 0.027, 0.03, 0.029), 0.02)
  l = melt(l, limb(X, y, z, BACK[3], BACK[4], 0.0235, 0.029), 0.015)
  return melt(d, l, 0.05)
}
const tail = (x: number, y: number, z: number) => melt(limb(x, y, z, [0, 0.872, -0.43], [0, 0.884, -0.492], 0.03, 0.036), limb(x * 0.92, y, z, [0, 0.878, -0.5], [0, 0.816, -0.53], 0.04, 0.024), 0.04)
export function coat(x: number, y: number, z: number) {
  let d = torso(x, y, z)
  d = melt(d, neck(x, y, z), 0.07)
  if (z > 0.35 && y > 0.9) d = melt(d, head(x, y, z), 0.055)
  if (z < -0.36 && y > 0.6) d = melt(d, tail(x, y, z), 0.035)
  const k = 0.055 // both sides are melted in, so that the middle stays smooth
  if (z > -0.05) d = melt(melt(d, legFront(x, y, z), k), legFront(-x, y, z), k)
  if (z < 0.08) d = melt(melt(d, legBack(x, y, z), k), legBack(-x, y, z), k)
  return d
}
const slope = (p: THREE.Vector3, e = 0.003) => V(coat(p.x + e, p.y, p.z) - coat(p.x - e, p.y, p.z), coat(p.x, p.y + e, p.z) - coat(p.x, p.y - e, p.z), coat(p.x, p.y, p.z + e) - coat(p.x, p.y, p.z - e)).divideScalar(2 * e)
const settle = (p: THREE.Vector3, times = 2) => { for (let i = 0; i < times; i++) { const g = slope(p), l = g.lengthSq(); if (l > 1e-6) p.addScaledVector(g, -Math.max(-0.02, Math.min(0.02, coat(p.x, p.y, p.z) / l))) } return p }

// ---------- even triangles over that shape
const CUT = 0.052 // the coat ends inside the hooves
/** Distance to the nearest leg bone below the body, its direction, and the wanted edge length there. */
function wanted(p: THREE.Vector3): { l: number; u: THREE.Vector3 | null; s: number } {
  const X = Math.abs(p.x)
  if (p.y < 0.56) {
    const B = p.z > -0.05 ? FRONT : BACK; let best = 9, u = V(0, 1, 0), near = 9
    for (let i = p.z > -0.05 ? 2 : 1; i < B.length - 1; i++) { const d = limb(X, p.y, p.z, B[i], B[i + 1], 0, 0); if (d < best) { best = d; u = V((B[i + 1][0] - B[i][0]) * Math.sign(p.x), B[i + 1][1] - B[i][1], B[i + 1][2] - B[i][2]).normalize() } if (i > (p.z > -0.05 ? 2 : 1)) near = Math.min(near, Math.abs(p.y - B[i][1])) }
    const bend = st(0.1, 0.04, near); return { l: Math.max(0.016, Math.min(0.034, best * (0.8 - 0.09 * bend))), u, s: 0.42 + 0.72 * bend }
  }
  if (p.z > 0.44 && p.y > 1.0) return { l: p.z > 0.55 ? 0.0225 : 0.028, u: null, s: 1 }
  if (p.z < -0.44 && X < 0.06) return { l: p.z < -0.485 ? 0.0185 : 0.028, u: null, s: 1 }
  return { l: p.z < -0.3 ? 0.045 : 0.043 + 0.014 * st(0.05, 0.16, Math.min(Math.abs(p.z - 0.24), Math.abs(p.z + 0.28))), u: null, s: 1 }
}
function skin(): { P: THREE.Vector3[]; F: number[][] } {
  // a first rough cover: one point in every small cube that the surface passes through
  const h = 0.0125, lo = [-0.225, CUT - h, -0.615], n = [37, 104, 123], at = (i: number, j: number, k: number) => (i * n[1] + j) * n[2] + k
  const val = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(val.length).fill(-1), P: THREE.Vector3[] = []; let F: number[][] = []
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) { const y = lo[1] + j * h; val[at(i, j, k)] = Math.max(coat(lo[0] + i * h, y, lo[2] + k * h), CUT - y) }
  for (let i = 0; i < n[0] - 1; i++) for (let j = 0; j < n[1] - 1; j++) for (let k = 0; k < n[2] - 1; k++) {
    let c = 0, x = 0, y = 0, z = 0
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const A = [i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2)], q = a | b, B = [i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)], u = val[at(A[0], A[1], A[2])], v = val[at(B[0], B[1], B[2])]; if (u < 0 === v < 0) continue; const t = u / (u - v); c++; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t }
    if (c) { id[at(i, j, k)] = P.length; P.push(V(lo[0] + (x / c) * h, lo[1] + (y / c) * h, lo[2] + (z / c) * h)) }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) < 0) return; F.push(...(flip ? [[a, c, b], [a, d, c]] : [[a, b, c], [a, c, d]])) }
  for (let i = 1; i < n[0] - 1; i++) for (let j = 1; j < n[1] - 1; j++) for (let k = 1; k < n[2] - 1; k++) {
    const v = val[at(i, j, k)] < 0
    if (v !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v)
    if (v !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v)
    if (v !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v)
  }
  // then split long edges, close short ones, swap crooked ones, and even everything out
  const floor = (p: THREE.Vector3) => p.y < CUT + 0.004, place = (p: THREE.Vector3) => { if (floor(p)) { p.y = CUT; const g = slope(p); g.y = 0; const l = g.lengthSq(), d = coat(p.x, p.y, p.z); if (d > 0 && l > 1e-6) p.addScaledVector(g, -d / l) } else { settle(p); if (p.y < CUT) p.y = CUT } return p }
  const len = (a: number, b: number) => { const A = P[a], B = P[b], w = wanted(A.clone().add(B).multiplyScalar(0.5)), d = B.clone().sub(A); if (w.u) d.addScaledVector(w.u, -(1 - w.s) * d.dot(w.u)); return d.length() / w.l }
  const nrm = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => b.clone().sub(a).cross(c.clone().sub(a)), key = (a: number, b: number) => (a < b ? a * 1e6 + b : b * 1e6 + a)
  const edges = () => { const m = new Map<number, number[]>(); F.forEach((f, i) => { for (let e = 0; e < 3; e++) { const k = key(f[e], f[(e + 1) % 3]), l = m.get(k); if (l) l.push(i); else m.set(k, [i]) } }); return m }
  for (let round = 0; round < 14; round++) {
    for (let s = 0; s < 2; s++) { // split
      const used = new Set<number>(), list = [...edges()].map(([k, f]) => ({ a: Math.floor(k / 1e6), b: k % 1e6, f, l: 0 })); for (const e of list) e.l = len(e.a, e.b); list.sort((p, q) => q.l - p.l)
      for (const e of list) { if (e.l < 1.36) break; if (e.f.some(f => used.has(f))) continue; const m = P.push(place(P[e.a].clone().add(P[e.b]).multiplyScalar(0.5))) - 1; for (const f of e.f) { used.add(f); used.add(F.length); const g = F[f], j = g.findIndex((v, i) => key(v, g[(i + 1) % 3]) === key(e.a, e.b)), [u, v, w] = [g[j], g[(j + 1) % 3], g[(j + 2) % 3]]; F[f] = [u, m, w]; F.push([m, v, w]) } }
    }
    { // close
      const ring = new Map<number, Set<number>>(); F.forEach((f, i) => f.forEach(v => { let s = ring.get(v); if (!s) ring.set(v, (s = new Set())); s.add(i) }))
      const around = (v: number) => { const s = new Set<number>(); for (const f of ring.get(v)!) for (const w of F[f]) if (w !== v) s.add(w); return s }
      const list = [...edges().keys()].map(k => ({ a: Math.floor(k / 1e6), b: k % 1e6, l: 0 })); for (const e of list) e.l = len(e.a, e.b); list.sort((p, q) => p.l - q.l); const gone = new Set<number>()
      for (const e of list) {
        if (e.l > 0.74) break; if (gone.has(e.a) || gone.has(e.b) || floor(P[e.a]) !== floor(P[e.b])) continue
        const A = around(e.a), B = around(e.b); if (!A.has(e.b)) continue; let both = 0; for (const v of A) if (B.has(v)) both++; if (both !== 2) continue
        const m = place(P[e.a].clone().add(P[e.b]).multiplyScalar(0.5)), old = [P[e.a], P[e.b]]; let ok = true
        for (const v of [e.a, e.b]) for (const f of ring.get(v)!) { const g = F[f]; if (g.includes(e.a) && g.includes(e.b)) continue; const o = nrm(P[g[0]], P[g[1]], P[g[2]]), q = g.map(w => (w === v ? m : P[w])), r = nrm(q[0], q[1], q[2]); if (o.dot(r) < 0.5 * o.length() * r.length() || r.length() < 1e-8) ok = false }
        if (!ok) continue; P[e.a] = m; for (const v of [...A, ...B]) if (v !== e.a && v !== e.b && len(e.a, v) > 1.34) { ok = false; break } if (!ok) { P[e.a] = old[0]; continue }
        for (const f of [...ring.get(e.b)!]) { const g = F[f]; if (g.includes(e.a)) { for (const w of g) ring.get(w)!.delete(f); F[f] = [] } else { F[f] = g.map(w => (w === e.b ? e.a : w)); ring.get(e.a)!.add(f) } } gone.add(e.b)
      }
      F = F.filter(f => f.length)
    }
    { // swap
      const deg = new Map<number, number>(), m = edges(); for (const k of m.keys()) for (const v of [Math.floor(k / 1e6), k % 1e6]) deg.set(v, (deg.get(v) ?? 0) + 1); const used = new Set<number>()
      for (const [k, f] of m) { if (f.length !== 2 || used.has(f[0]) || used.has(f[1])) continue; const g = F[f[0]], j = g.findIndex((v, i) => key(v, g[(i + 1) % 3]) === k), a = g[j], b = g[(j + 1) % 3], c = g[(j + 2) % 3], d = F[f[1]].find(v => v !== a && v !== b)!; if (c === d || m.has(key(c, d))) continue
        const D = (v: number, o: number) => Math.abs((deg.get(v) ?? 0) + o - 6), gain = D(a, 0) + D(b, 0) + D(c, 0) + D(d, 0) - D(a, -1) - D(b, -1) - D(c, 1) - D(d, 1), l0 = len(a, b), l1 = len(c, d); if (!(gain > 0 && l1 < 1.5) && !(gain === 0 && l1 < l0 * 0.85)) continue
        const n0 = nrm(P[a], P[b], P[c]).normalize().add(nrm(P[b], P[a], P[d]).normalize()).normalize(), n1 = nrm(P[a], P[d], P[c]), n2 = nrm(P[d], P[b], P[c]); if (n1.clone().normalize().dot(n0) < 0.7 || n2.clone().normalize().dot(n0) < 0.7) continue
        F[f[0]] = [a, d, c]; F[f[1]] = [d, b, c]; f.forEach(q => used.add(q)); m.set(key(c, d), [-1]); deg.set(a, deg.get(a)! - 1); deg.set(b, deg.get(b)! - 1); deg.set(c, deg.get(c)! + 1); deg.set(d, deg.get(d)! + 1) }
    }
    for (let s = 0; s < 3; s++) { // even out
      const sum = P.map(() => V(0, 0, 0)), w = new Float32Array(P.length), rim = new Set<number>(); for (const f of F) for (let e = 0; e < 3; e++) { const a = f[e], b = f[(e + 1) % 3], fa = floor(P[a]), fb = floor(P[b]); if (!fa || fb) { sum[a].add(P[b]); w[a]++ } if (!fb || fa) { sum[b].add(P[a]); w[b]++ } if (fa !== fb) rim.add(fa ? a : b) }
      P.forEach((p, i) => { if (!w[i] || rim.has(i)) return; const c = sum[i].multiplyScalar(1 / w[i]).sub(p), g = floor(p) ? V(0, 1, 0) : slope(p).normalize(); c.addScaledVector(g, -c.dot(g)); p.addScaledVector(c, 0.55); place(p) })
    }
  }
  F = F.filter(f => !f.every(v => floor(P[v]))) // the ends inside the hooves need no lid
  const map = new Map<number, number>(), Q: THREE.Vector3[] = []; F = F.map(f => f.map(v => { let i = map.get(v); if (i === undefined) { i = Q.push(P[v]) - 1; map.set(v, i) } return i })); return { P: Q, F }
}

// ---------- paint
const C = (h: string) => new THREE.Color(h), FUR = C('#8a6040'), BACKFUR = C('#6a452c'), PALE = C('#d9c4a4'), CREAM = C('#e6d6bb'), SHIN = C('#b7946c'), DARK = C('#3a261a')
function paint(p: THREE.Vector3, n: THREE.Vector3): THREE.Color {
  const X = Math.abs(p.x), c = FUR.clone(), wob = 0.012 * Math.sin(p.x * 41 + p.z * 23) + 0.01 * Math.sin(p.y * 47 - p.z * 31)
  c.lerp(BACKFUR, 0.75 * st(0.86, 0.95, p.y + wob) * st(0.4, 0.2, p.z)) // darker along the spine
  c.lerp(PALE, 0.55 * st(0.66, 0.59, p.y + wob) * st(0.1, 0.04, X) * st(0.52, 0.56, p.y)) // belly
  c.lerp(CREAM, 0.8 * st(0.098, 0.05, Math.hypot(X, (p.y - 0.8) * 0.68) + wob * 0.6) * st(-0.385, -0.425, p.z) * st(0.9, 0.86, p.y)) // rump patch
  if (p.z < -0.45 && tail(p.x, p.y, p.z) < 0.006) c.lerp(CREAM, st(-0.462, -0.482, p.z) * (1 - 0.85 * st(0.02, 0.008, X + wob * 0.4) * st(0.3, 0.75, n.y))) // the tail is white, with a brown line along the top
  if (p.y < 0.6) { c.lerp(SHIN, 0.8 * st(0.42, 0.22, p.y + wob)); c.lerp(CREAM, 0.95 * st(0.15, 0.115, p.y + wob * 0.6)); c.lerp(DARK, st(0.07, 0.06, p.y)) } // stockings
  // neck and mane
  const along = (p.y - 0.86) * 0.80 + (p.z - 0.33) * 0.6, front = st(0.34, 0.43, p.z - Math.max(0, 0.8 - p.y) * 0.25 + wob), m = Math.max(front * st(0.6, 0.68, p.y), st(-0.02, 0.08, along + wob)); c.lerp(PALE, 0.95 * m)
  // face: brown mask, pale muzzle and chin, pale rings round the eyes
  const f = st(0.5, 0.565, p.z + (p.y - 1.13) * 0.55 + wob * 0.6); if (p.y > 1.0) { c.lerp(FUR, f); c.lerp(BACKFUR, 0.5 * f * st(1.15, 1.2, p.y) * st(0.045, 0.02, X)); c.lerp(CREAM, 0.95 * f * Math.max(st(0.745, 0.775, p.z + wob * 0.5), st(-0.35, -0.75, n.y) * 0.8)); c.lerp(CREAM, 0.55 * f * st(0.042, 0.026, Math.hypot(p.y - 1.178, p.z - 0.628)) * st(0.03, 0.05, X)) }
  return c
}

// ---------- four kinds of antlers, for the side with x > 0
type Horn = [r0: number, r1: number, seg: number, steps: number, pts: P3[], flat?: number]
const HORN = C('#b8966a'), TIP = C('#d6bf97')
const ANTLERS: Horn[][] = [
  [ // classic
    [0.0185, 0.0075, 6, 12, [[0.043, 1.25, 0.536], [0.078, 1.325, 0.478], [0.158, 1.43, 0.418], [0.232, 1.55, 0.428], [0.238, 1.66, 0.505], [0.2, 1.73, 0.585]]],
    [0.0125, 0.006, 5, 5, [[0.056, 1.285, 0.512], [0.062, 1.322, 0.58], [0.05, 1.352, 0.655], [0.03, 1.4, 0.69]]],
    [0.012, 0.006, 5, 4, [[0.118, 1.38, 0.444], [0.142, 1.43, 0.51], [0.135, 1.49, 0.565]]],
    [0.011, 0.0055, 5, 4, [[0.2, 1.49, 0.416], [0.262, 1.52, 0.352], [0.285, 1.585, 0.318]]],
    [0.011, 0.0055, 5, 4, [[0.236, 1.57, 0.44], [0.29, 1.64, 0.448], [0.305, 1.715, 0.485]]],
    [0.0105, 0.005, 5, 3, [[0.24, 1.655, 0.5], [0.245, 1.715, 0.502], [0.228, 1.77, 0.53]]]],
  [ // grand: wide, with many points and a shovel over the brow
    [0.023, 0.0095, 6, 14, [[0.043, 1.25, 0.536], [0.1, 1.32, 0.455], [0.2, 1.39, 0.385], [0.305, 1.48, 0.385], [0.362, 1.6, 0.45], [0.345, 1.71, 0.55], [0.29, 1.775, 0.64]]],
    [0.0145, 0.006, 6, 6, [[0.058, 1.28, 0.505], [0.066, 1.325, 0.585], [0.055, 1.355, 0.665], [0.03, 1.415, 0.72]]],
    [0.0105, 0.005, 5, 3, [[0.062, 1.342, 0.63], [0.078, 1.4, 0.66], [0.076, 1.46, 0.665]]],
    [0.0135, 0.006, 5, 4, [[0.135, 1.345, 0.425], [0.14, 1.43, 0.46], [0.115, 1.5, 0.53]]],
    [0.013, 0.0055, 5, 4, [[0.235, 1.415, 0.38], [0.232, 1.53, 0.365], [0.2, 1.625, 0.385]]],
    [0.013, 0.0055, 5, 4, [[0.31, 1.49, 0.39], [0.375, 1.56, 0.345], [0.4, 1.65, 0.33]]],
    [0.0125, 0.0055, 5, 4, [[0.36, 1.595, 0.45], [0.425, 1.68, 0.45], [0.43, 1.77, 0.48]]],
    [0.012, 0.0055, 5, 4, [[0.35, 1.69, 0.53], [0.365, 1.79, 0.55], [0.34, 1.87, 0.59]]]],
  [ // lyre: tall and narrow
    [0.0175, 0.0065, 6, 12, [[0.043, 1.25, 0.536], [0.082, 1.35, 0.49], [0.128, 1.49, 0.452], [0.142, 1.64, 0.452], [0.115, 1.79, 0.488], [0.092, 1.92, 0.52]]],
    [0.0115, 0.0055, 5, 4, [[0.052, 1.285, 0.518], [0.057, 1.32, 0.585], [0.04, 1.38, 0.635]]],
    [0.011, 0.005, 5, 4, [[0.118, 1.455, 0.46], [0.128, 1.51, 0.53], [0.11, 1.59, 0.575]]],
    [0.011, 0.005, 5, 4, [[0.142, 1.61, 0.45], [0.188, 1.7, 0.41], [0.196, 1.8, 0.4]]],
    [0.01, 0.005, 5, 3, [[0.121, 1.76, 0.48], [0.158, 1.84, 0.5], [0.165, 1.92, 0.53]]]],
  [ // young: short and thick, one fork
    [0.0195, 0.0115, 6, 7, [[0.043, 1.25, 0.536], [0.072, 1.32, 0.498], [0.118, 1.405, 0.475], [0.142, 1.5, 0.488], [0.128, 1.58, 0.53]]],
    [0.0135, 0.01, 5, 3, [[0.118, 1.4, 0.475], [0.168, 1.455, 0.445], [0.19, 1.525, 0.445]]],
    [0.0125, 0.0095, 5, 3, [[0.052, 1.28, 0.522], [0.058, 1.312, 0.57], [0.048, 1.345, 0.6]]]],
]

export function build(k: Kit) {
  const tris = (F: number[][], P: THREE.Vector3[], N: THREE.Vector3[], col?: THREE.Color[]) => { const g = new THREE.BufferGeometry(), a: number[] = [], b: number[] = [], c: number[] = []; for (const f of F) for (const v of f) { a.push(...P[v].toArray()); b.push(...N[v].toArray()); if (col) c.push(col[v].r, col[v].g, col[v].b) } g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g }
  const start = k.tris.length, said = (what: string) => { if (process.argv.includes('--say')) console.log(what.padEnd(9), k.tris.length - start) }
  const s = skin(), N = s.P.map(p => slope(p, 0.005).normalize()); k.add(tris(s.F, s.P, N, s.P.map((p, i) => paint(p, N[i]))), { color: '#ffffff', grain: 0.36, anim: 20, vary: 0 }); said('coat')
  const brass = { color: '#d9a441', metal: 0.9, grain: 0.1, vary: 0 }, red = { color: '#8e1f2c', grain: 0.4, vary: 0 }, bright = { color: '#a3202f', grain: 0.4, vary: 0 }
  /** Where ring i of a tube sits along its curve. foot: how thick the end is that sinks into the head. first: the part that is hidden in the beam it grows from, so that the dark of the joint does not run up the whole point. */
  const along = (i: number, steps: number, first: number) => (first && i ? first + ((1 - first) * (i - 1)) / (steps - 1) : i / steps)
  /** A tube that gets thinner, closed at the tip. round: it stays thick and ends like an egg. */
  const horn = (pts: P3[], r: [number, number], seg: number, steps: number, flat = 1, round = false, first = 0, foot = 1) => {
    const cu = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), many = first ? 60 : steps, fine = cu.computeFrenetFrames(many, false), pick = (a: THREE.Vector3[]) => Array.from({ length: steps + 1 }, (_, i) => a[Math.round(along(i, steps, first) * many)]), fr = { tangents: pick(fine.tangents), normals: pick(fine.normals), binormals: pick(fine.binormals) }, P: THREE.Vector3[] = [], n: THREE.Vector3[] = [], F: number[][] = []
    for (let i = 0; i <= steps; i++) { const t = along(i, steps, first), c = cu.getPoint(t), R = round ? r[1] + (r[0] - r[1]) * Math.sqrt(1 - t * t) * (0.75 + 0.25 * st(0, 0.4, t)) : (r[0] + (r[1] - r[0]) * t) * (i ? 1 : foot); for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.28319, d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a) * flat); P.push(c.clone().addScaledVector(d, R)); n.push(d.normalize()) } }
    for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); F.push([a, b, b + seg], [a, b + seg, a + seg]) }
    const e = fr.tangents[steps], tip = P.push(cu.getPoint(1).addScaledVector(e, r[1] * 0.9)) - 1; n.push(e.clone()); for (let j = 0; j < seg; j++) F.push([steps * seg + j, steps * seg + ((j + 1) % seg), tip]); return tris(F, P, n)
  }
  // hooves: two toes each
  const dark = { color: '#3a261a', grain: 0.2, vary: 0 }
  ;[[-1, FRONT], [1, FRONT], [-1, BACK], [1, BACK]].forEach(([q, B], i) => {
    const b = (B as P3[])[(B as P3[]).length - 1], x = b[0] * (q as number), z = b[2]
    for (const t of [-1, 1]) {
      const ring = (y: number, w: number, a: number, f: number, gap: number): P3[] => [[t * gap, y, z + a], [t * w * 0.75, y, z + a + 0.006], [t * w, y, z + (a + f) * 0.42], [t * w * 0.72, y, z + f - 0.012], [t * (gap + 0.004), y, z + f]].map(p => [x + p[0], p[1], p[2]] as P3)
      k.add(k.hull([...ring(0, 0.037, -0.03, 0.048, 0.003), ...ring(0.018, 0.038, -0.031, 0.042, 0.002), ...ring(0.064, 0.03, -0.034, 0.015, -0.006)]), { ...dark, anim: 10 + i })
    }
  }); said('hooves')
  // eyes, mouth, nose
  for (const q of [-1, 1]) {
    const e = V(q * 0.0565, 1.178, 0.628)
    k.add(new THREE.SphereGeometry(0.0232, 12, 9), { color: '#0b0705', grain: 0, metal: 0.16, anim: 38, vary: 0 }, { x: e.x, y: e.y, z: e.z })
    k.add(new THREE.SphereGeometry(0.0052, 6, 4), { color: '#ffffff', grain: 0, emit: 0.16, anim: 38, vary: 0 }, { x: e.x + q * 0.0168, y: e.y + 0.0092, z: e.z + 0.0102 })
    k.add(k.at(new THREE.SphereGeometry(0.0256, 10, 3, 0, 6.28319, 0, 0.93), { rz: -q * 0.18, rx: -0.42 }), { color: '#6a452c', grain: 0.3, anim: 36, vary: 0 }, { x: e.x, y: e.y, z: e.z }) // lid
    const mouth: P3[] = [[0, 1.043, 0.822], [0.026, 1.052, 0.812], [0.047, 1.066, 0.783], [0.049, 1.081, 0.748]].map(([a, b, c]) => { const p = settle(V(a * q, b, c), 4); return [p.x, p.y, p.z] as P3 }); k.add(horn(mouth, [0.0034, 0.0022], 4, 6), { ...dark, anim: 30 })
    // ears: a cupped leaf, pale inside
    const L = 5, W = 4, base = V(q * 0.058, 1.212, 0.537), out = V(q * 0.86, 0.34, -0.38).normalize(), face = V(q * 0.28, 0.12, 0.95), side = V(0, 0, 0).crossVectors(out, face).normalize(), fwd = V(0, 0, 0).crossVectors(side, out).normalize()
    for (const inner of [false, true]) {
      const P: THREE.Vector3[] = [], n: THREE.Vector3[] = [], F: number[][] = []
      for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) { const u = i / L, v = (j / W) * 2 - 1, w = 0.034 * Math.pow(Math.sin(Math.PI * (0.13 + 0.87 * Math.pow(u, 0.85))), 0.75), cup = 0.026 * (1 - u * 0.6) * (1 - v * v) * (1 - u ** 6); P.push(base.clone().addScaledVector(out, u * 0.128).addScaledVector(side, v * w).addScaledVector(fwd, -cup + 0.012 * u + (inner ? 0.0035 : -0.0035) * (1 - Math.abs(v) ** 3) * (1 - u ** 3))); n.push(fwd.clone().multiplyScalar(inner ? 1 : -1).addScaledVector(side, (inner ? -1 : 1) * v * 0.75).normalize()) }
      for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + 1, c = a + W + 1, d = c + 1, t = [[a, b, d], [a, d, c]]; const g = b0(P, t[0]).dot(n[a]) < 0; F.push(...(g ? t.map(f => [f[0], f[2], f[1]]) : t)) }
      k.add(tris(F, P, n), { color: inner ? '#c79f82' : '#8a6040', grain: 0.35, anim: q < 0 ? 14 : 15, vary: 0 })
    }
    // antlers: [thickness at both ends, sides, steps, points], always the main beam first
    ANTLERS.forEach((set, kind) => {
      const A = { grain: 0.6, anim: 32 + kind, vary: 0 }, X = kind * meta.apart, at = (p: P3): P3 => [p[0] * q + X, 1.25 + (p[1] - 1.25) * 0.88, p[2]]
      const grown: { p: THREE.Vector3; r: number }[] = [] // the middle line of what has grown so far: every point starts inside the beam it grows from
      for (const [r0, r1, seg, steps, pts, flat] of set) {
        const P = pts.map(at); let r = r0, first = 0
        if (!grown.length) { const a = V(...P[0]), d = V(...P[1]).sub(a).normalize(); P[0] = a.addScaledVector(d, -0.018).toArray() as P3 } // the foot stays in the head when the antlers lean
        else { const o = V(...P[0]), b = grown.reduce((a, q) => (q.p.distanceToSquared(o) < a.p.distanceToSquared(o) ? q : a)); P[0] = [b.p.x, b.p.y, b.p.z]; r = Math.min(r0, b.r * 0.84); first = Math.min(0.3, (b.r * 1.5) / V(...P[0]).distanceTo(V(...P[P.length - 1]))) }
        const cu = new THREE.CatmullRomCurve3(P.map(p => V(...p)))
        for (let i = 0; i < steps; i++) { const s = along(i, steps, first), e = along(i + 1, steps, first), a = cu.getPoint(s), b = cu.getPoint(e); for (let j = 0; j < 8; j++) grown.push({ p: a.clone().lerp(b, j / 8), r: r + (r1 - r) * (s + ((e - s) * j) / 8) }) }
        const g = horn(P, [r, r1], seg, steps, flat, false, first, first ? 1 : 0.45), y = g.getAttribute('position'), c: number[] = []; for (let i = 0; i < y.count; i++) { const h = st(1.24, 1.62, y.getY(i)), C1 = HORN.clone().lerp(TIP, h); c.push(C1.r, C1.g, C1.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); k.add(g, { color: '#ffffff', ...A })
      }
      { const [a, b] = [grown[0].p, grown[8].p], d = b.clone().sub(a).normalize(), c = a.clone().addScaledVector(d, 0.033); k.add(new THREE.TorusGeometry(set[0][0] - 0.0005, 0.006, 4, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)).translate(c.x, c.y, c.z), { ...A, color: '#a98a5e' }) } // the burr, a ring round the foot of the beam
    })
  }
  // a tuft that falls over the forehead of the young ones: thick soft locks, combed to one side
  for (const [x0, x1, y1, z1, r] of [[-0.014, -0.033, 1.226, 0.622, 0.019], [-0.002, -0.012, 1.212, 0.647, 0.0225], [0.009, 0.013, 1.217, 0.638, 0.021], [0.015, 0.034, 1.23, 0.614, 0.018]]) k.add(horn([[x0 - meta.apart, 1.234, 0.536], [x0 + (x1 - x0) * 0.35 - meta.apart, 1.254, 0.566], [x0 + (x1 - x0) * 0.75 - meta.apart, 1.244, 0.606], [x1 - meta.apart, y1, z1]], [r, 0.0015], 6, 5, 0.8, true), { color: '#94704c', grain: 0.4, anim: 37, vary: 0 })
  k.add(k.at(new THREE.SphereGeometry(1, 12, 9), { sx: 0.034, sy: 0.027, sz: 0.024 }), { color: '#241512', grain: 0, metal: 0.4, anim: 31, vary: 0 }, { y: 1.083, z: 0.824 }); said('head')
  // ---------- harness: straps that lie on the coat
  const out = (o: THREE.Vector3, d: THREE.Vector3) => { let t = 0.02; while (coat(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) < 0 && t < 0.4) t += 0.004; for (let i = 0, s = 0.002; i < 8; i++, s /= 2) t += coat(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) < 0 ? s : -s; return o.clone().addScaledVector(d, t) }
  const strap = (path: THREE.Vector3[], w: number, thick: number, closed: boolean) => {
    const P: THREE.Vector3[] = [], n: THREE.Vector3[] = [], F: number[][] = [], m = path.length, sec: [number, number, number, number][] = [[-0.5, -0.006, -1, 0], [-0.5, thick * 0.6, -0.8, 0.6], [-0.3, thick, -0.25, 1], [0.3, thick, 0.25, 1], [0.5, thick * 0.6, 0.8, 0.6], [0.5, -0.006, 1, 0]]
    path.forEach((p, i) => { const a = path[closed ? (i + m - 1) % m : Math.max(0, i - 1)], b = path[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], T = b.clone().sub(a).normalize(), U = slope(p, 0.012); U.addScaledVector(T, -U.dot(T)).normalize(); const S = V(0, 0, 0).crossVectors(T, U); for (const [x, y, nx, ny] of sec) { P.push(p.clone().addScaledVector(S, x * w).addScaledVector(U, y)); n.push(S.clone().multiplyScalar(nx).addScaledVector(U, ny).normalize()) } })
    for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = a + 1, c = ((i + 1) % m) * 6 + j, d = c + 1; F.push([a, d, b], [a, c, d]) } return tris(F, P, n)
  }
  const loop = (o: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, m: number) => Array.from({ length: m }, (_, i) => { const t = (i / m) * 6.28319; return out(o, a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t))) })
  const collar = loop(V(0, 0.875, 0.345), V(1, 0, 0), V(0, 0.62, -0.785).normalize(), 28), girth = loop(V(0, 0.775, 0.045), V(1, 0, 0), V(0, 1, 0.05).normalize(), 26)
  k.add(strap(collar, 0.036, 0.013, true), bright); k.add(strap(girth, 0.03, 0.01, true), red)
  const line = (p: P3[], m: number) => { const c = new THREE.CatmullRomCurve3(p.map(q => V(...q))); return Array.from({ length: m }, (_, i) => { const q = c.getPoint(i / (m - 1)); return out(V(0, q.y, q.z), V(Math.sign(q.x), 0, 0)) }) }
  for (const q of [-1, 1]) k.add(strap(q < 0 ? line([[q, 0.878, 0.35], [q, 0.8, 0.18], [q, 0.775, 0.045], [q, 0.785, -0.083]], 9) : line([[q, 0.785, -0.083], [q, 0.775, 0.045], [q, 0.8, 0.18], [q, 0.878, 0.35]], 9), 0.022, 0.009, false), red)
  k.add(strap(loop(V(0, 0.79, -0.082), V(1, 0, 0), V(0, 1, -0.3).normalize(), 26), 0.026, 0.01, true), red)
  { // the back pad: a small blanket that lies on the back and is closed on every side
    const P: THREE.Vector3[] = [], n: THREE.Vector3[] = [], F: number[][] = [], across = [[-1, -0.004], [-1, 0.007], [-0.8, 0.013], [-0.4, 0.013], [0, 0.013], [0.4, 0.013], [0.8, 0.013], [1, 0.007], [1, -0.004]], down = [[0.205, -0.004], [0.205, 0.008], [0.185, 0.013], [0.12, 0.013], [0.05, 0.013], [-0.02, 0.013], [-0.08, 0.013], [-0.122, 0.013], [-0.138, 0.008], [-0.138, -0.004]]
    for (const [z, h] of down) for (const [u, g] of across) { const a = u * 0.42, d = V(Math.sin(a), Math.cos(a), 0), q = out(V(0, 0.79, z), d), m = slope(q, 0.02).normalize(); P.push(q.addScaledVector(m, Math.min(h, g))); n.push(m.clone().add(V(Math.abs(u) > 0.9 ? Math.sign(u) * 0.8 : 0, 0, z > 0.2 ? 0.8 : z < -0.13 ? -0.8 : 0)).normalize()) }
    const w = across.length; for (let i = 0; i < down.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1, t = [[a, b, d], [a, d, c]], f = b0(P, t[0]).dot(n[a].clone().add(n[d])) < 0; F.push(...(f ? t.map(v => [v[0], v[2], v[1]]) : t)) } k.add(tris(F, P, n), bright)
  }
  const on = (p: THREE.Vector3, off: number) => p.clone().addScaledVector(slope(p, 0.01).normalize(), off), bell = (p: THREE.Vector3, r: number) => k.add(new THREE.SphereGeometry(r, 7, 5), brass, { x: p.x, y: p.y, z: p.z })
  for (const i of [18, 19.5, 21, 22.5, 24]) { const a = collar[Math.floor(i)], b = collar[Math.ceil(i)]; bell(on(a.clone().add(b).multiplyScalar(0.5), 0.022), i === 21 ? 0.031 : 0.02) }
  for (const q of [-1, 1]) { for (const z of [0.115, -0.03]) bell(on(out(V(0, 0.752, z), V(q, 0, 0)), 0.014), 0.018); const r = on(out(V(0, 0.775, 0.045), V(q, 0, 0)), 0.014); k.add(new THREE.TorusGeometry(0.021, 0.006, 5, 10), brass, { x: r.x, y: r.y, z: r.z, ry: Math.PI / 2 }) }
  // halter
  const muz = loop(V(0, 1.102, 0.715), V(1, 0, 0), V(0, 0.93, 0.36).normalize(), 16), poll = [[0.044, 1.097, 0.715], [0.052, 1.125, 0.64], [0.062, 1.15, 0.585], [0.062, 1.19, 0.535]] as P3[]
  k.add(strap(muz, 0.016, 0.006, true), { ...red, anim: 30 }); for (const q of [-1, 1]) { const p = poll.map(v => settle(V(v[0] * q, v[1], v[2]), 5)); k.add(strap(q < 0 ? p : p.reverse(), 0.014, 0.006, false), { ...red, anim: 30 }) }
  said('harness')
}
const b0 = (P: THREE.Vector3[], f: number[]) => P[f[1]].clone().sub(P[f[0]]).cross(P[f[2]].clone().sub(P[f[0]]))
