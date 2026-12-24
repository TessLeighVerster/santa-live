import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// Suva from the south, from out beyond the reef: surf on the barrier reef, the turquoise lagoon and harbour, the town on its peninsula to the
// right (east) with the old seafront hotel, and the forested ranges behind with the thumb-shaped volcanic plug that looks over the bay on the left.
export const meta = { viewFrom: 190, height: 3.5, radius: 5.2 }
export const bakeOptions = { fine: 0.5, coarse: 1.5 }

/** A lumpy rounded mass with shared, smooth points: about 42 instead of the 240 of k.rock. */
const blob = (k: Kit, r: number, squash = 1, rough = 0.3, detail = 1): Geo => {
  const g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv')
  const w = mergeVertices(g, 1e-4), p = w.getAttribute('position'), o = k.rnd(90)
  for (let i = 0; i < p.count; i++) { const f = 1 + rough * k.noise((p.getX(i) / r) * 1.7 + o, (p.getY(i) / r) * 1.7, (p.getZ(i) / r) * 1.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f) }
  w.computeVertexNormals(); return w
}
const pipe = (r0: number, r1: number, h: number, seg = 5): Geo => new THREE.CylinderGeometry(r1, r0, h, seg, 1, true).translate(0, h / 2, 0)
/** Four walls without top or bottom. */
const walls = (w: number, h: number, d: number): Geo => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.getAttribute('position'), n = g.getAttribute('normal'), a: P3[] = []; for (let i = 0; i < p.count; i++) if (Math.abs(n.getY(i)) < 0.5) a.push([p.getX(i), p.getY(i) + h / 2, p.getZ(i)]); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); s.computeVertexNormals(); return s }
const pane = (w: number, h: number): Geo => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)
/** A street lantern in 60 points, with its light if power is given. */
const post = (k: Kit, x: number, z: number, y: number, h: number, power = 0, reach = 1.2, color = '#FFB24A') => {
  const c = { color: '#23262c', metal: 0.5 }
  k.add(pipe(0.014, 0.01, h, 4), c, { x, y, z }); k.add(k.box(0.05, 0.065, 0.05, 0), { color, emit: 0.9, anim: 'flicker' }, { x, y: y + h, z }); k.add(new THREE.ConeGeometry(0.045, 0.035, 4, 1, true).translate(0, 0.017, 0), c, { x, y: y + h + 0.065, z, ry: 0.785 })
  if (power) k.lamp(x, y + h + 0.03, z, { power, reach, color })
}
/** Rows of lit panes on a wall that faces +z at depth z. */
const panes = (k: Kit, w: number, y0: number, y1: number, z: number, cols: number, rows: number, pw: number, ph: number, o: { on?: number; color?: string[]; emit?: [number, number]; dark?: string } = {}) => {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lit = k.rnd() < (o.on ?? 0.7), x = (c + 0.5 - cols / 2) * (w / cols), y = rows > 1 ? lerp(y0, y1, r / (rows - 1)) : y0
    if (lit) k.add(pane(pw, ph), { color: k.pick(o.color ?? ['#FFC070', '#FFB24A', '#FFD493']), emit: k.rnd(...(o.emit ?? [0.3, 0.65])), anim: 'window' }, { x, y, z: z + 0.012 })
    else if (o.dark) k.add(pane(pw, ph), { color: o.dark, grain: 0.1 }, { x, y, z: z + 0.012 })
  }
}
/** A small house, ridge along x, front to +z. */
const house = (k: Kit, x: number, z: number, y: number, ry: number, w: number, h: number, d: number, wall: string, roof: string, o: { rh?: number; cols?: number; rows?: number; on?: number; snow?: string; back?: boolean } = {}) => k.in({ x, y, z, ry }, () => {
  const rh = o.rh ?? 0.5 * d, e = 0.02; k.add(walls(w, h, d), { color: wall, grain: 0.4, vary: 0.1 })
  const a: P3 = [-w / 2 - e, h - e, d / 2 + e], b: P3 = [w / 2 + e, h - e, d / 2 + e], c: P3 = [w / 2 + e, h + rh, 0], f: P3 = [-w / 2 - e, h + rh, 0], g: P3 = [w / 2 + e, h - e, -d / 2 - e], i: P3 = [-w / 2 - e, h - e, -d / 2 - e]
  k.add(k.soup([a, b, c, a, c, f, g, i, f, g, f, c]), { color: o.snow ?? roof, grain: 0.6, vary: 0.12 })
  k.add(k.soup([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + rh, 0], [-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + rh, 0]]), { color: wall, grain: 0.4 })
  const cols = o.cols ?? Math.max(1, Math.round(w / 0.13)), rows = o.rows ?? Math.max(1, Math.round(h / 0.16)), step = h / rows
  for (const s of o.back ? [0, Math.PI] : [0]) k.in({ ry: s }, () => panes(k, w * 0.92, step * 0.35, step * 0.35 + step * (rows - 1), d / 2, cols, rows, Math.min(0.05, (w / cols) * 0.45), step * 0.42, { on: o.on ?? 0.6 }))
})
/** Six-point bulb. */
const bulb = (r: number): Geo => { const g = new THREE.OctahedronGeometry(r, 0); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const w = mergeVertices(g, 1e-5); w.computeVertexNormals(); return w }
/** Small bulbs on a sagging wire: 6 points a bulb. */
const garland = (k: Kit, a: P3, b: P3, n: number, o: { colors?: string[]; sag?: number; size?: number } = {}) => {
  const sag = o.sag ?? 0.1, f = (t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)], c = o.colors ?? ['#FFD27A']
  for (let i = 0; i < 6; i++) k.add(k.at(new THREE.PlaneGeometry(1, 0.006), {}), '#1a1a1f', (() => { const p = f(i / 6), q = f((i + 1) / 6), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, ry: -Math.atan2(dz, dx), rz: Math.atan2(dy, L), sx: Math.hypot(L, dy) } })())
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n); k.add(bulb(o.size ?? 0.016), { color: c[i % c.length], emit: 0.9, anim: 'twinkle' }, { x: p[0], y: p[1] - 0.012, z: p[2] }) }
}
/** Palm in about 110 points: curved trunk, drooping folded fronds. */
const palm = (k: Kit, x: number, z: number, y: number, s: number, o: { leaf?: string[]; n?: number } = {}) => k.in({ x, y, z, s, ry: k.rnd(6.28) }, () => {
  const lean = k.rnd(0.12, 0.36), h = k.rnd(1.25, 1.6), tr = (t: number): P3 => [lean * t * t, h * t, 0], c = k.pick(o.leaf ?? ['#2f6b3a', '#3b7d41', '#2a6040'])
  const P: number[] = [], I: number[] = [], seg = 4; for (let i = 0; i <= seg; i++) { const [cx, cy] = tr(i / seg), r = lerp(0.055, 0.03, i / seg); for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283; P.push(cx + Math.cos(a) * r, cy, Math.sin(a) * r); if (i < seg) { const p = i * 5 + j, q = i * 5 + ((j + 1) % 5); I.push(p, p + 5, q, q, p + 5, q + 5) } } }
  const mk = (p: number[], ix: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g }
  k.add(mk(P, I), { color: '#7a6248', grain: 0.8 }); const top = tr(1), n = o.n ?? 9
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k.rnd(0.4), d = k.rnd(0.55, 0.78), lift = i % 3 === 0 ? k.rnd(0.3, 0.45) : k.rnd(0.05, 0.25), p: number[] = [], ix: number[] = [], m = 4, ca = Math.cos(a), sa = Math.sin(a)
    for (let j = 0; j <= m; j++) { const t = j / m, u = d * t, yy = top[1] + lift * Math.sin(t * 2.3) - 0.62 * t * t * d, w = 0.1 * Math.sin(Math.PI * (0.1 + 0.88 * t)); for (const e of [-1, 0, 1]) p.push(top[0] + ca * u - sa * w * e, yy - Math.abs(e) * w * 0.7, sa * u + ca * w * e); if (j < m) for (const e of [0, 1]) { const q = j * 3 + e; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3) } }
    k.add(mk(p, ix), { color: c, anim: 'sway', grain: 0.25, vary: 0.14 })
  }
})
/** A rib on a wall facing +z: front and two sides only, 12 points. */
const rib = (w: number, h: number, d: number): Geo => { const a: P3[] = [], q = (p: P3, r: P3, s: P3, t: P3) => a.push(p, r, s, p, s, t), x = w / 2; q([-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]); q([x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]); q([-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.flat(), 3)); g.computeVertexNormals(); return g }

export function build(k: Kit) { // compass space: +x east, +z south
  const g2 = (x: number, z: number, cx: number, cz: number, r: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r))
  const LEAF = ['#2f7040', '#3c8447', '#276038', '#4a9150', '#1f5434']
  const H = (x: number, z: number) => {
    const n = k.fbm(x * 1.25 + 7, z * 1.25, 4), rd = 1 - Math.sqrt(k.noise(x * 1.35 + 3, z * 1.35 + 1) ** 2 + 0.03), rg = 0.68 + 0.42 * rd
    let m = 1.95 * g2(x, z, -1.75, -1.35, 0.95) + 1.55 * g2(x, z, -0.45, -2.1, 0.85) + 2.25 * g2(x, z, 0.75, -2.0, 0.92) + 1.5 * g2(x, z, 2.1, -1.75, 0.85) + 1.05 * g2(x, z, -2.95, -0.75, 0.75) + 0.9 * g2(x, z, 3.1, -0.9, 0.7)
    m *= rg * (1 + 0.3 * n)
    // the town's peninsula: low hills running south on the east side
    const p = smooth(0.18, -0.18, Math.hypot((x - 1.85 - 0.12 * z) / 1.0, (z - 0.05) / 1.32) - 1 + 0.12 * n), hill = 0.42 * g2(x, z, 2.35, 0.0, 0.75) + 0.3 * g2(x, z, 1.75, -0.6, 0.6)
    const west = smooth(0.15, -0.12, z + 0.32 + 0.3 * Math.sin(x * 1.3 + 0.5) + 0.25 * n) // north shore of the harbour
    const land = Math.max(p, west), isl = smooth(0.42, 0.2, Math.hypot(x + 2.25, (z - 2.55) * 1.35) + 0.08 * n) * 0.11
    return Math.max(lerp(-0.2, 0.1 + m * west + hill * p, land), -0.2 + (0.2 + isl) * (isl > 0.001 ? smooth(0, 0.05, isl) : 0))
  }
  k.island({ rings: 29, height: H, grain: 0.85, moss: 0.35, color: (x, z, y, steep) => {
    if (y < 0.085) return '#d2bd90'
    const g = mix(mix('#2c6a38', '#559248', 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4 + y)), '#234f30', smooth(0.8, 1.8, y) * 0.5)
    return mix(g, '#6d5a48', smooth(1.9, 2.8, steep) * 0.7)
  } })
  // the thumb
  k.in({ x: -1.78, z: -1.32, y: 1.3 }, () => {
    const prof: P2[] = [[0.95, -0.75], [0.66, -0.1], [0.5, 0.35], [0.42, 0.75], [0.4, 1.1], [0.41, 1.42], [0.36, 1.7], [0.22, 1.9], [0.0, 1.97]], n = 16, P: number[] = [], I: number[] = []
    prof.forEach(([r, y], i) => { for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, f = 1 + 0.2 * k.noise(Math.cos(a) * 1.7 + 4, Math.sin(a) * 1.7, y * 0.7) + 0.09 * Math.sin(a * 5 + y); P.push(Math.cos(a) * r * f + 0.13 * smooth(0.4, 1.9, y), y + 0.05 * k.noise(j, i), Math.sin(a) * r * f * 0.9); if (i < prof.length - 1) { const p = i * n + j, q = i * n + ((j + 1) % n); I.push(p, p + n, q, q, p + n, q + n) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); k.add(g, { color: '#77785f', grain: 1, moss: 0.7 })
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = i < 5 ? 1.84 : k.rnd(0.0, 0.7), R = i < 5 ? 0.13 : 0.56 - 0.12 * k.rnd(); k.add(blob(k, i < 5 ? k.rnd(0.06, 0.1) : k.rnd(0.08, 0.14), 0.75, 0.5, 0), { color: k.pick(LEAF), grain: 0.95, anim: 'sway' }, { x: Math.cos(a) * R + (i < 5 ? 0.13 : 0), z: Math.sin(a) * R, y }) }
  })

  // ---------- the sea in bands that follow the reef: lagoon, bright shallows, reef flat, surf, open ocean
  { const seg = 52, wob = (a: number) => 3.18 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7 + 2) + 0.05 * Math.sin(a * 13), pass = (a: number) => Math.min(1, Math.abs(Math.atan2(Math.sin(a - 1.18), Math.cos(a - 1.18))) / 0.13) // the ship channel
    const bands: [number, number, string, number, number][] = [[0, 0.45, '#15788c', 0.02, 2], [0.45, 0.66, '#1c96a0', 0.02, 1], [0.66, 0.8, '#35bdb8', 0.03, 1], [0.8, 0.9, '#62ddd0', 0.05, 1], [0.9, 0.99, '#98f2e4', 0.12, 1], [0.99, 1.045, '#b9f5ea', 0.9, 1], [1.045, 1.09, '#3aa7ae', 0.5, 1], [1.09, 1.17, '#11597a', 0.1, 1], [1.17, 9, '#0a3350', 0.05, 1]]
    // surf: broken lines of white water on the outer edge
    for (const [f, w, on] of [[1.0, 0.055, 0.8], [1.05, 0.03, 0.55], [1.115, 0.018, 0.4]]) for (let i = 0; i < 74; i++) { const a = -0.42 + i * 0.054, b = a + 0.058; if (pass((a + b) / 2) < 0.8 || k.rnd() > on) continue; const l: P3[] = [], e = [0.3, 1, 0.75, 0.25].map(v => v * k.rnd(0.7, 1.3) * w), Q = (t: number, o: number): P3 => { const r = wob(t) * f + o; return [Math.cos(t) * r, 0.048 + (Math.abs(o) < 0.004 ? 0.022 : 0) - 0.1 * smooth(3.75, 4.42, r), Math.sin(t) * r] }; for (let q = 0; q < 3; q++) { const t = lerp(a, b, q / 3), u = lerp(a, b, (q + 1) / 3); l.push(Q(t, -e[q]), Q(u, 0), Q(t, 0), Q(t, -e[q]), Q(u, -e[q + 1]), Q(u, 0), Q(t, 0), Q(u, e[q + 1]), Q(t, e[q]), Q(t, 0), Q(u, 0), Q(u, e[q + 1])) } const g = mergeVertices(k.soup(l).deleteAttribute('normal'), 1e-4); g.computeVertexNormals(); k.add(g, { color: '#dbe9ee', grain: 0.5 }) }
    for (const [f0, f1, c, foam, sub] of bands) { const out: P3[] = [], chan: P3[] = []; for (let i = 0; i < seg; i++) for (let j = 0; j < sub; j++) { const a = (i / seg) * 6.28319, b = ((i + 1) / seg) * 6.28319, R = (t: number, f: number) => Math.min(4.42, f > 5 ? 4.42 : wob(t) * f), P = (t: number, f: number): P3 => { const r = R(t, f); return [Math.cos(t) * r, 0.035 - 0.1 * smooth(3.75, 4.42, r), Math.sin(t) * r] }, p = lerp(f0, Math.min(f1, 9), j / sub), q = lerp(f0, Math.min(f1, 9), (j + 1) / sub); if (Math.sin(a) < -0.45) continue; (pass((a + b) / 2) < 0.6 && f0 > 0.8 ? chan : out).push(P(a, p), P(b, q), P(a, q), P(a, p), P(b, p), P(b, q)) } if (out.length) k.water(k.soup(out), { color: c, foam }); if (chan.length) k.water(k.soup(chan), { color: '#116078', foam: 0.04 }) }
    // coral heads on the flat
    for (let i = 0; i < 48; i++) { const a = k.rnd(-0.25, 3.4); if (pass(a) < 0.9) continue; const r = wob(a) * k.rnd(0.84, 0.985); if (Math.hypot(Math.cos(a) * r + 2.25, Math.sin(a) * r - 2.55) < 0.42) continue; k.add(blob(k, k.rnd(0.035, 0.085), 0.55, 0.5, 0), { color: k.pick(['#c98a6a', '#b7756e', '#c9a86a', '#8f7a9a', '#a8916c']), grain: 0.7 }, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.035 }) }
    // glowing channel markers
    for (const [a, c] of [[1.04, '#ff4a38'], [1.32, '#57e08a']] as [number, string][]) { const r = wob(a) * 1.0; k.add(pipe(0.022, 0.015, 0.3, 5), '#d9d4c6', { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0 }); k.add(bulb(0.032), { color: c, emit: 1, anim: 'beacon' }, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.33 }); k.lamp(Math.cos(a) * r, 0.36, Math.sin(a) * r, { power: 0.5, reach: 0.5, color: c }) } }

  // ---------- the old seafront hotel: white, two deep verandas, lights in every bay
  const white: M = { color: '#e3dccb', grain: 0.25, vary: 0.03 }
  k.in({ x: 1.35, z: 1.0, y: 0.1, ry: -0.1 }, () => {
    const part = (x: number, z: number, w: number, d: number, h: number, n: number, roof = 0.2) => k.in({ x, z }, () => {
      const fh = h / 2; k.add(walls(w - 0.08, h, d - 0.1), white); for (const y of [0.0, fh - 0.02, h - 0.03]) k.add(k.box(w + 0.04, 0.035, d + 0.06, 0), white, { y }); k.add(k.frustum(w + 0.1, d + 0.12, w - d * 0.75, 0.05, roof), { color: '#8a5a48', grain: 0.6 }, { y: h })
      for (let f = 0; f < 2; f++) for (let i = 0; i <= n; i++) { k.add(rib(0.026, fh - 0.03, 0.026), white, { x: (i / n - 0.5) * (w - 0.02), y: f * fh + 0.02, z: d / 2 }); if (i < n) { const x2 = ((i + 0.5) / n - 0.5) * (w - 0.02); k.add(pane((w / n) * 0.52, fh * 0.62), { color: k.pick(['#FFC777', '#FFD79A', '#FFBE66']), emit: k.rnd(0.42, 0.66), anim: 'window' }, { x: x2, y: f * fh + 0.035, z: d / 2 - 0.044 }); if (f) k.add(pane(w / n, 0.05), '#d5cdbb', { x: x2, y: fh + 0.02, z: d / 2 + 0.02 }) } }
    })
    part(-0.72, 0, 0.88, 0.46, 0.46, 6); part(0.72, 0, 0.88, 0.46, 0.46, 6); part(0, 0.06, 0.6, 0.62, 0.54, 4, 0.26)
    k.add(k.extrude([[-0.2, 0], [0.2, 0], [0, 0.13]], 0.05), white, { y: 0.54, z: 0.36 }); for (let i = 0; i < 3; i++) k.add(k.box(0.34 + i * 0.08, 0.03, 0.08 + i * 0.06, 0), white, { y: 0.03 - i * 0.03, z: 0.42 + i * 0.03 })
    for (const x of [-0.95, -0.5, 0, 0.5, 0.95]) k.lamp(x, 0.1, 0.48, { power: 1.3, reach: 0.55, color: '#FFC27A' })
  })
  // government buildings with the clock tower
  k.in({ x: 1.72, z: 0.12, y: H(1.72, 0.2) - 0.03, ry: -0.08 }, () => { const m = { color: '#cfc4ae', grain: 0.4 }; k.add(walls(1.1, 0.42, 0.36), m); k.add(k.box(1.16, 0.035, 0.42, 0), m, { y: 0.41 }); panes(k, 1.04, 0.07, 0.25, 0.18, 9, 2, 0.06, 0.12, { on: 0.75 }); k.in({ z: 0.05 }, () => { k.add(walls(0.27, 1.02, 0.27), m); k.add(k.box(0.32, 0.035, 0.32, 0), m, { y: 1.0 }); k.add(k.box(0.2, 0.1, 0.2, 0), m, { y: 1.03 }); k.add(k.frustum(0.2, 0.2, 0.02, 0.02, 0.14), { color: '#7f9a8c', grain: 0.4 }, { y: 1.13 }); for (const ry of [0, 1.5708, -1.5708]) k.in({ ry }, () => { k.add(new THREE.CircleGeometry(0.088, 14), { color: '#FFE8BE', emit: 0.65 }, { y: 0.84, z: 0.142 }); k.add(pane(0.05, 0.3), { color: '#FFC070', emit: 0.4 }, { y: 0.38, z: 0.142 }) }) }); for (const x of [-0.4, 0, 0.4]) k.lamp(x, 0.08, 0.42, { power: 1.2, reach: 0.6, color: '#FFBE74' }) })

  // ---------- bright timber houses on the hills
  const placed: [number, number, number][] = [[1.35, 1.0, 1.05], [0.75, 1.1, 0.6], [2.0, 0.95, 0.6], [1.72, 0.12, 0.62]]
  let made = 0; for (let i = 0; i < 1200 && made < 26; i++) { const x = k.rnd(-3, 3.4), z = k.rnd(-1.0, 1.4), y = H(x, z), e = 0.1; if (y < 0.1 || y > 0.72 || Math.hypot(x, z) > 3.75 || (x < 0.5 && k.rnd() < 0.55) || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] * 0.6 + 0.12)) continue; const gx = H(x + e, z) - H(x - e, z), gz = H(x, z + e) - H(x, z - e); if (Math.hypot(gx, gz) > 0.22) continue; const w = k.rnd(0.24, 0.34); house(k, x, z, y - 0.03, k.rnd(-0.4, 0.4) + (x < 0.5 ? 0.1 : -0.1), w, k.pick([0.15, 0.17, 0.28]), 0.22, k.pick(['#d9c08a', '#7fb8b0', '#d98f6a', '#c9d0b8', '#8fb4cc', '#dcae9c']), k.pick(['#a5483a', '#3f7f78', '#8b949a', '#4a6f94', '#b5623f']), { rh: 0.12, on: 0.75 }); placed.push([x, z, w]); if (made++ % 3 === 0) k.lamp(x, y + 0.14, z + 0.24, { power: 0.8, reach: 0.5, color: '#FFB24A' }) }

  for (const [x, z, a] of [[-0.55, -3.3, 3.2], [-0.1, -3.42, 3.1], [0.75, -3.35, 3.0]]) house(k, x, z, H(x, z) - 0.03, a, 0.3, 0.17, 0.22, k.pick(['#d9c08a', '#7fb8b0', '#d98f6a']), k.pick(['#a5483a', '#4a6f94']), { rh: 0.12, on: 1 })
  // ---------- seawall, palms, fairy lights
  const wall: P2[] = [[0.42, 1.22], [0.85, 1.42], [1.35, 1.5], [1.9, 1.48], [2.4, 1.3], [2.8, 0.98]]
  for (let i = 0; i < wall.length - 1; i++) { const [a, b] = wall[i], [c, d] = wall[i + 1], L = Math.hypot(c - a, d - b); k.in({ x: (a + c) / 2, z: (b + d) / 2, y: -0.08, ry: -Math.atan2(d - b, c - a) }, () => { k.add(k.box(L + 0.03, 0.22, 0.1, 0), { color: '#a59a86', grain: 0.8 }) }); post(k, a, b - 0.1, 0.1, 0.3, 0.8, 0.95) }
  for (let i = 0; i < wall.length - 2; i++) garland(k, [wall[i][0], 0.42, wall[i][1] - 0.1], [wall[i + 1][0], 0.42, wall[i + 1][1] - 0.1], 8, { colors: ['#FFD27A', '#ff7a5a', '#7fe0c0', '#FFE3B0'], sag: 0.07 })
  for (const [x, z, s] of [[0.5, 0.95, 0.62], [0.72, 1.28, 0.55], [1.62, 1.42, 0.55], [2.2, 1.22, 0.62], [2.62, 0.95, 0.6], [2.45, 0.6, 0.55], [0.62, 0.42, 0.6], [0.95, 0.42, 0.5], [2.95, 0.4, 0.55], [2.6, 0.12, 0.5], [-0.45, -0.32, 0.4], [-1.35, -0.38, 0.4], [-2.2, -0.3, 0.38]]) if (H(x, z) > 0.03) palm(k, x, z, H(x, z) - 0.02, s, { leaf: LEAF })

  // ---------- the islet on the reef: palms, sand, one thatched house with a lamp
  { const y = 0.09; for (const [x, z, s] of [[-2.4, 2.5, 0.68], [-2.12, 2.44, 0.6], [-2.28, 2.68, 0.52], [-2.5, 2.62, 0.5]]) palm(k, x, z, y - 0.03, s, { leaf: LEAF }); k.in({ x: -2.02, z: 2.6, y: y - 0.02, ry: 0.3 }, () => { k.add(walls(0.2, 0.1, 0.15), { color: '#a5835a', grain: 0.8 }); k.add(k.frustum(0.28, 0.24, 0.14, 0.02, 0.19), { color: '#9a7f50', grain: 1 }, { y: 0.09 }); k.add(pane(0.05, 0.08), { color: '#FFB24A', emit: 0.7 }, { z: 0.078, y: 0.005 }) }); k.lamp(-2.0, 0.2, 2.82, { power: 1.3, reach: 0.5, color: '#FFA94A' }) }

  // ---------- on the water: a double-hulled sailing canoe, the island ferry at the wharf, yachts
  k.in({ x: -0.62, z: 1.95, y: 0.04, ry: 0.35, s: 1.25 }, () => { // drua
    const w = { color: '#7a4f30', grain: 0.6 }; for (const [z, L] of [[-0.09, 0.42], [0.12, 0.33]]) k.add(k.hull([[-L, 0.07, z], [L, 0.07, z], [-L * 0.8, 0.0, z - 0.03], [L * 0.8, 0.0, z - 0.03], [-L * 0.8, 0.0, z + 0.03], [L * 0.8, 0.0, z + 0.03], [-L * 0.6, 0.08, z + 0.03], [L * 0.6, 0.08, z + 0.03], [-L * 0.6, 0.08, z - 0.03], [L * 0.6, 0.08, z - 0.03], [0, -0.03, z]]), w)
    k.add(k.box(0.34, 0.02, 0.28, 0), { color: '#9a7347', grain: 0.6 }, { y: 0.08 }); k.add(k.bar([-0.02, 0.09, 0], [0.06, 0.66, 0], 0.012, 4), w)
    const tack: P3 = [0.36, 0.1, 0], a: P3[] = [], up = (t: number): P3 => [lerp(0.36, -0.12, t) - 0.05 * Math.sin(t * 3.1), lerp(0.1, 1.12, t ** 0.92), 0.02], lo = (t: number): P3 => [lerp(0.36, -0.5, t), lerp(0.1, 0.42, t ** 1.6) + 0.02, 0.1 * Math.sin(t * 2)], N = 6
    for (let i = 0; i < N; i++) { const p = (i + 0.001) / N, q = (i + 1) / N, mid = (t: number): P3 => { const u = up(t), v = lo(t); return [(u[0] + v[0]) / 2 + 0.05 * t, (u[1] + v[1]) / 2, 0.13 * t] }; for (const [f, g] of [[up, mid], [mid, lo]] as [(t: number) => P3, (t: number) => P3][]) a.push(f(p), g(q), g(p), f(p), f(q), g(q)) } void tack
    k.add(k.soup(a), { color: '#ecca94', grain: 0.3 }); k.add(k.tube([up(0), up(0.5), up(1)], 0.012, 4, true, 5), w); k.add(k.tube([lo(0), lo(0.5), lo(1)], 0.01, 4, true, 5), w); k.add(bulb(0.025), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x: -0.15, y: 0.2, z: 0.1 }); k.lamp(-0.05, 0.34, 0.5, { power: 1.9, reach: 0.65, color: '#FFB24A' })
  })
  k.add(k.box(0.75, 0.05, 0.16, 0), { color: '#8a7660', grain: 0.8 }, { x: 0.28, z: 0.32, y: 0.07 }); for (const x of [-0.02, 0.22, 0.46]) k.add(pipe(0.02, 0.02, 0.2, 4), '#6b5844', { x, z: 0.42, y: -0.08 }); for (const x of [-0.05, 0.4]) post(k, x, 0.32, 0.12, 0.2, 0.7, 0.7)
  k.in({ x: -0.28, z: 0.02, y: 0.02, ry: 0.12, s: 0.95 }, () => { k.add(k.hull([[-0.5, 0.16, -0.12], [-0.5, 0.16, 0.12], [0.42, 0.17, -0.12], [0.42, 0.17, 0.12], [0.66, 0.2, 0], [-0.44, -0.02, -0.08], [-0.44, -0.02, 0.08], [0.42, -0.02, 0]]), { color: '#2f6f8c', grain: 0.25 }); k.add(walls(0.72, 0.12, 0.2), white, { x: -0.08, y: 0.16 }); k.add(k.box(0.78, 0.02, 0.24, 0), white, { x: -0.08, y: 0.28 }); k.add(walls(0.4, 0.1, 0.17), white, { x: 0.02, y: 0.3 }); k.add(k.box(0.44, 0.02, 0.2, 0), white, { x: 0.02, y: 0.4 }); k.add(pipe(0.045, 0.04, 0.13, 8), '#d98f3a', { x: -0.22, y: 0.3 }); k.in({ x: -0.08 }, () => panes(k, 0.7, 0.195, 0.195, 0.1, 8, 1, 0.055, 0.055, { on: 1, emit: [0.55, 0.75] })); k.in({ x: 0.02 }, () => panes(k, 0.38, 0.325, 0.325, 0.085, 5, 1, 0.05, 0.05, { on: 1, emit: [0.55, 0.75] })); k.lamp(0, 0.24, 0.32, { power: 1.2, reach: 0.55, color: '#FFC46E' }) })
  for (const [x, z, s, ry] of [[-1.35, 0.72, 0.62, 0.4], [-1.95, 0.35, 0.6, -0.5], [-1.7, 1.35, 0.68, 2.6], [-0.85, 0.95, 0.55, 0.1], [2.95, 1.75, 0.65, 0.5]]) k.in({ x, z, s, ry, y: 0.035 }, () => { k.add(k.hull([[-0.28, 0.1, -0.07], [-0.28, 0.1, 0.07], [0.15, 0.1, -0.08], [0.15, 0.1, 0.08], [0.4, 0.13, 0], [-0.22, -0.03, 0], [0.24, -0.03, 0]]), { color: k.pick(['#d9d5ca', '#35708a', '#b8553c', '#d9a441']), grain: 0.2 }); k.add(k.bar([0.02, 0.1, 0], [0.02, 0.85, 0], 0.01, 4), '#b9b2a2'); k.add(k.box(0.2, 0.06, 0.09, 0), '#d9d5ca', { x: -0.05, y: 0.1 }); k.add(bulb(0.026), { color: '#FFD27A', emit: 1, anim: 'flicker' }, { x: 0.02, y: 0.88 }); k.add(bulb(0.02), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { x: -0.2, y: 0.16 }); k.lamp(-0.1, 0.22, 0.12, { power: 0.5, reach: 0.4 }) })

  // ---------- rainforest: overlapping crowns on the slopes, a few emergent trees
  const free = (x: number, z: number, m: number) => Math.hypot(x, z) < 3.95 && !placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] * 0.6 + m)
  const wood = (cut: number, lo: number, hi: number, s0: number, s1: number) => (): [number, number, number, number] | null => {
    const x = k.rnd(-3.7, 3.6), z = k.rnd(-3.3, 1.0), y = H(x, z); if (y < lo || y > hi || !free(x, z, 0.02) || Math.hypot(x + 1.78, z + 1.32) < 0.5 || k.noise(x * 1.9 + 2, z * 1.9) < cut) return null
    return [x, z, y - 0.045, k.rnd(s0, s1) * lerp(1, 0.62, smooth(0.7, 1.9, y))] }
  k.foliage(940, wood(-0.14, 0.13, 2.6, 0.22, 0.38), { kinds: ['bush', 'tree', 'bush', 'fern', 'fern'], leaf: [...LEAF, '#5d8a42', '#3f6b45'] })
  k.foliage(300, wood(-0.45, 0.09, 0.6, 0.12, 0.24), { kinds: ['bush', 'flower', 'fern', 'tuft'], leaf: LEAF, blossom: ['#e8468a', '#f0c03e', '#e8603e', '#f2e6d0'] }) // hibiscus and ferns between the houses
  k.foliage(26, i => { const x = 0.55 + (i % 13) * 0.17 + k.rnd(-0.04, 0.04); return Math.abs(x - 1.35) < 0.2 ? null : [x, 1.29 + k.rnd(-0.03, 0.05), 0.09, k.rnd(0.1, 0.16)] }, { kinds: ['bush', 'flower', 'fern'], leaf: LEAF, blossom: ['#e8468a', '#f0c03e', '#f2e6d0'] }) // at the feet of the verandas
  k.foliage(30, () => { const a = k.rnd(6.283), q = k.rnd(0.08, 0.3); return [-2.3 + Math.cos(a) * q, 2.55 + Math.sin(a) * q * 0.75, 0.07, k.rnd(0.08, 0.15)] }, { kinds: ['tuft', 'fern', 'bush'], leaf: LEAF })

  // ---------- light: warm pools along the shore and in the valleys, moon on the peaks
  for (const [x, z, p, r] of [[-2.3, -0.2, 1.1, 0.7], [-1.3, -0.3, 1.1, 0.7], [-0.4, -0.45, 1.1, 0.7], [0.5, -0.6, 1.0, 0.7], [1.3, -0.75, 1.2, 0.8], [2.4, -0.7, 1.1, 0.8], [-1.55, -0.75, 1.4, 0.75], [0.55, -1.2, 1.4, 0.75], [-2.2, -2.5, 1.3, 0.75], [-1.0, -3.0, 1.3, 0.75], [0.3, -3.15, 1.3, 0.75], [1.6, -2.85, 1.3, 0.75], [2.7, -2.1, 1.2, 0.75]]) k.lamp(x, H(x, z) + 0.28, z, { power: p, reach: r, color: '#FFB24A' })
  for (const [x, y, z] of [[-1.25, 1.9, -0.62], [-2.15, 1.75, -0.72]]) k.lamp(x, y, z, { power: 1.3, reach: 0.75, color: '#ffb765' })
  for (const [x, z] of [[-1.15, 2.72], [0.35, 2.85]]) k.lamp(x, 0.32, z, { power: 2.4, reach: 0.9, color: '#46e6d4' }) // the shallows glow
  k.lamp(1.35, 0.42, 1.85, { power: 1.9, reach: 0.75, color: '#FFC27A' })
  for (const [x, z] of [[1.05, 1.42], [1.72, 1.46], [2.5, 1.12]]) k.figure(x, z - 0.06, { y: 0.1, s: 0.6 })
  for (let i = 0; i < 24; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.16) }
  for (const [x, y, z, s] of [[-1.05, 1.0, -1.35, 0.7], [-0.2, 1.15, -1.5, 0.75], [1.5, 1.05, -1.5, 0.75], [-2.5, 0.85, -1.0, 0.65], [0.3, 0.8, -1.05, 0.6], [2.6, 0.8, -1.2, 0.65], [-1.8, 1.75, -0.95, 0.5], [0.8, 1.9, -1.6, 0.6]]) k.mist(x, y, z, s, 0.2, '#bcd6e2')
}
