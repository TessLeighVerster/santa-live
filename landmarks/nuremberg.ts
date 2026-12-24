import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// The Imperial Castle from the old town to the south: Palas and Heathens' Tower on the left, the round Sinwell Tower in the middle,
// Pentagonal Tower, imperial stables and the turreted Luginsland on the right. Timbered houses climb the hill, dusted with snow.
export const meta = { viewFrom: 180, height: 4.95, radius: 4.5 }
export const bakeOptions = { fine: 0.4, coarse: 1.4 }

// ---------- small tools shared by my files: few points, soft shading
const D = Math.PI / 180
/** A lumpy rounded mass with shared, smooth points: about 42 instead of the 240 of k.rock. */
const blob = (k: Kit, r: number, squash = 1, rough = 0.3, detail = 1): Geo => {
  const g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('normal'); g.deleteAttribute('uv')
  const w = mergeVertices(g, 1e-4), p = w.getAttribute('position'), o = k.rnd(90)
  for (let i = 0; i < p.count; i++) { const f = 1 + rough * k.noise((p.getX(i) / r) * 1.7 + o, (p.getY(i) / r) * 1.7, (p.getZ(i) / r) * 1.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * squash, p.getZ(i) * f) }
  w.computeVertexNormals(); return w
}
/** Turned shape with smooth shading. */
const turn = (pts: P2[], seg = 8): Geo => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg)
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
/** Fir in about 70 points; snow lies on the upper tiers. */
const fir = (k: Kit, x: number, z: number, y: number, s: number, snow = 0) => k.in({ x, y, z, s, ry: k.rnd(6), rz: k.rnd(-0.04, 0.04) }, () => {
  k.add(pipe(0.05, 0.04, 0.2, 4), { color: '#4a3526', grain: 0.8 }); const c = k.pick(['#1f4d38', '#25573c', '#1b4534'])
  for (let i = 0; i < 4; i++) { const r = 0.4 - i * 0.085; k.add(turn([[r * 0.55, 0.03], [r, 0], [r * 0.55, 0.2], [0.01, 0.46]], 7), { color: mix(c, '#c4d5e0', k.rnd() < snow ? k.rnd(0.35, 0.8) : 0), grain: 0.7, anim: 'sway' }, { y: 0.14 + i * 0.25, ry: i * 0.5 }) }
})
/** Leafless tree. */
const bareTree = (k: Kit, x: number, z: number, y: number, s: number, color = '#5d4836') => k.in({ x, y, z, s, ry: k.rnd(6) }, () => { const b = { color, grain: 0.6 }; k.add(pipe(0.05, 0.028, 0.5, 4), b); for (let i = 0; i < 7; i++) { const a = i * 0.9 + k.rnd(0.4), h = 0.42 + 0.05 * i; k.add(k.at(pipe(0.022, 0.006, k.rnd(0.35, 0.55), 3), { ry: a, rx: k.rnd(0.35, 0.8) }), b, { y: h - 0.05 }) } })
/** Small bulbs on a sagging wire: 6 points a bulb. */
const garland = (k: Kit, a: P3, b: P3, n: number, o: { colors?: string[]; sag?: number; size?: number } = {}) => {
  const sag = o.sag ?? 0.1, f = (t: number): P3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)], c = o.colors ?? ['#FFD27A']
  for (let i = 0; i < 6; i++) k.add(k.at(new THREE.PlaneGeometry(1, 0.006), {}), '#1a1a1f', (() => { const p = f(i / 6), q = f((i + 1) / 6), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dz); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, ry: -Math.atan2(dz, dx), rz: Math.atan2(dy, L), sx: Math.hypot(L, dy) } })())
  for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n); k.add(bulb(o.size ?? 0.016), { color: c[i % c.length], emit: 0.9, anim: 'twinkle' }, { x: p[0], y: p[1] - 0.012, z: p[2] }) }
}
/** Snow lying on a slope from the ridge (a to b) towards the eaves (c to d), with an uneven lower edge. */
const snowPatch = (k: Kit, a: P3, b: P3, c: P3, d: P3, cover = 0.7, n = 4, color = '#d3dfe8') => {
  const l: P3[] = [], at = (u: number, v: number): P3 => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], u), lerp(c[i], d[i], u), v)) as P3, e = Array.from({ length: n + 1 }, () => Math.min(0.97, cover * k.rnd(0.72, 1.3)))
  for (let i = 0; i < n; i++) { const p = at(i / n, 0), q = at((i + 1) / n, 0), r = at((i + 1) / n, e[i + 1]), s = at(i / n, e[i]); l.push(p, s, r, p, r, q) }
  k.add(k.soup(l), { color, grain: 0.35, vary: 0.04 }, { y: 0.014 })
}

const SNOW = '#d3dfe8'
export function build(k: Kit) { // the viewer stands to the south, which is +z; east is +x
  const sand = (v = 0.08): M => ({ color: k.pick(['#b58f6b', '#bd9873', '#a98462']), grain: 0.8, moss: 0.05, vary: v })
  const tile = (): M => ({ color: k.pick(['#9c4a36', '#8c4030', '#a4553c']), grain: 0.75, vary: 0.1 }), wood: M = { color: '#5a3322', grain: 0.4, vary: 0.05 }, trim: M = { color: '#cdb08a', grain: 0.5 }
  const TOP = 1.55, lane = (z: number) => 0.16 * Math.sin(z * 1.5 + 0.4)
  const H = (x: number, z: number) => {
    const n = k.fbm(x * 1.5, z * 1.5 + 8, 3), q = Math.hypot(x / 3.72, (z + 0.8) / 1.25), rock = smooth(1.12, 0.94, q + 0.12 * n)
    const town = 0.06 + 0.62 * smooth(3.2, 0.5, z) * smooth(4.1, 2.9, Math.abs(x)) * (z > -0.8 ? 1 : smooth(-2.6, -1.4, z))
    return lerp(town, TOP, rock)
  }
  k.island({ rings: 32, height: H, grain: 0.75, moss: 0.05, color: (x, z, y, steep) => {
    const s = smooth(-0.25, 0.3, k.noise(x * 2.1, z * 2.1) + 0.25 * k.noise(x * 6, z * 6)), cob = mix('#6f665b', '#8a7d6c', 0.5 + 0.5 * k.noise(x * 6, z * 6))
    if (Math.abs(x - lane(z)) < 0.22 && z > 0.4) return mix(cob, SNOW, 0.12)
    const rock = mix('#96714f', '#c09a72', 0.5 + 0.5 * Math.sin(y * 16 + 2 * k.noise(x * 3, z * 3)))
    return mix(mix(cob, SNOW, 0.25 + 0.6 * s), rock, smooth(0.8, 1.4, steep))
  } })

  const patch = (a: P3, b: P3, c: P3, d: P3, cover = 0.7, n = 5) => snowPatch(k, a, b, c, d, cover, n)
  /** Pitched roof with ridge along x and snow on both sides. */
  const roof = (w: number, h: number, d: number, rh: number, cover = 0.65, e = 0.04, m: M = tile(), hip = 0) => {
    const E = h - e * (rh / (d / 2)), A: P3 = [-w / 2 - e, E, d / 2 + e], B: P3 = [w / 2 + e, E, d / 2 + e], C: P3 = [w / 2 + e, E, -d / 2 - e], F: P3 = [-w / 2 - e, E, -d / 2 - e], R: P3 = [w / 2 + e - hip, h + rh, 0], L: P3 = [-w / 2 - e + hip, h + rh, 0]
    k.add(k.soup([A, B, R, A, R, L, C, F, L, C, L, R, ...(hip ? [B, C, R, F, A, L] : [])]), m); patch(L, R, A, B, cover); patch(R, L, C, F, cover, 3)
  }
  const strip = (l: P3[], x0: number, y0: number, x1: number, y1: number, z: number, t = 0.024) => { const L = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / L) * t * 0.5, ny = ((x1 - x0) / L) * t * 0.5; const a: P3 = [x0 - nx, y0 - ny, z], b: P3 = [x1 - nx, y1 - ny, z], c: P3 = [x1 + nx, y1 + ny, z], d: P3 = [x0 + nx, y0 + ny, z]; l.push(a, b, c, a, c, d) }
  /** Timbered house with its gable to the front. */
  const timbered = (x: number, z: number, ry: number, w: number, fl: number, d: number, rh: number, o: { y?: number; detail?: boolean; lamp?: number } = {}) => k.in({ x, z, y: o.y ?? H(x, z + d * 0.3) - 0.05, ry }, () => {
    const fh = 0.235, h = fl * fh + 0.05, face = w * 0.5, wallC = k.pick(['#d9c7a2', '#cdb287', '#d8b98d', '#c9a07a', '#d6cdb6'])
    k.add(walls(w, h, d), { color: wallC, grain: 0.35, vary: 0.08 }); k.add(k.soup([[-w / 2, h, d / 2], [w / 2, h, d / 2], [0, h + rh, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], [0, h + rh, -d / 2]]), { color: wallC, grain: 0.35 })
    k.in({ ry: Math.PI / 2 }, () => roof(d, h, w, rh, k.rnd(0.5, 0.85), 0.035))
    const l: P3[] = [], z0 = d / 2 + 0.008
    for (let f = 1; f <= fl; f++) strip(l, -face, f * fh + 0.03, face, f * fh + 0.03, z0, 0.03)
    for (let f = 1; f < fl; f++) { const y0 = f * fh + 0.03, y1 = y0 + fh; for (const u of [-0.98, -0.34, 0.34, 0.98]) strip(l, u * face, y0, u * face, y1, z0); strip(l, -0.96 * face, y1, -0.62 * face, y0, z0); strip(l, 0.96 * face, y1, 0.62 * face, y0, z0) }
    const y0 = fl * fh + 0.03, g = rh * 0.52; strip(l, -face * 0.48, y0 + g, face * 0.48, y0 + g, z0); strip(l, 0, y0 + g, 0, h + rh * 0.95, z0); for (const s of [-1, 1]) { strip(l, s * face * 0.4, y0, s * face * 0.4, y0 + g, z0); strip(l, s * face * 0.98, h, 0, h + rh, z0, 0.035); strip(l, s * face * 0.75, y0, s * face * 0.42, y0 + g * 0.7, z0) }
    k.add(k.soup(l), wood)
    const cols = w > 0.5 ? 3 : 2, step = (w * 0.9) / 3
    for (let f = 0; f < fl; f++) for (let c = 0; c < 3; c++) { if (cols === 2 && c === 1 && f) continue; if (f === 0 && c === 1) { k.add(k.extrude(k.archPoints(0, 0, 0.09, 0.17, 4), 0.004), { color: '#6d3f26', grain: 0.5 }, { y: 0.03, z: z0 }); continue } if (k.rnd() < 0.82) k.add(pane(0.07, 0.105), { color: k.pick(['#FFC070', '#FFB24A', '#FFD493']), emit: k.rnd(0.35, 0.7), anim: 'window' }, { x: (c - 1) * step, y: f * fh + 0.09, z: z0 + 0.006 }) }
    k.add(pane(0.065, 0.09), { color: '#FFB24A', emit: 0.5, anim: 'window' }, { y: y0 + g * 0.32, z: z0 + 0.006 })
    for (const t of [-1, 1]) k.in({ ry: t * 1.5708 }, () => panes(k, d * 0.9, 0.1, 0.1 + fh * (fl - 1), w / 2, 2, fl, 0.065, 0.1, { on: 0.55, dark: '#3b2a20' }))
    if (o.lamp) k.lamp(0, 0.24, d / 2 + 0.22, { power: o.lamp, reach: 0.62 })
  })

  // ---------- the castle
  const Y = TOP - 0.06
  // Palas with the double chapel and the square Heathens' Tower
  k.in({ x: -2.25, z: -0.6, y: Y, ry: 0.1 }, () => { k.add(walls(1.45, 0.78, 0.55), sand()); roof(1.45, 0.78, 0.55, 0.55, 0.6); panes(k, 1.35, 0.16, 0.5, 0.275, 7, 2, 0.07, 0.15, { on: 0.75, dark: '#33261f' }); for (const u of [-0.45, 0, 0.45]) { k.in({ x: u, y: 0.9, z: 0.2 }, () => { k.add(walls(0.12, 0.12, 0.14), trim); k.add(k.gable(0.16, 0.08, 0.16), tile(), { y: 0.12, ry: Math.PI / 2 }); k.add(pane(0.06, 0.07), { color: '#FFC070', emit: 0.55 }, { y: 0.02, z: 0.075 }) }) } })
  k.in({ x: -1.12, z: -0.52, y: Y }, () => {
    k.add(walls(0.46, 1.5, 0.46), sand()); for (const y of [0.62, 1.05, 1.47]) k.add(k.box(0.5, 0.035, 0.5, 0), trim, { y }); k.add(k.frustum(0.54, 0.54, 0.03, 0.03, 0.46), tile(), { y: 1.5 }); patch([0, 1.94, 0.02], [0, 1.94, 0.02], [-0.27, 1.5, 0.27], [0.27, 1.5, 0.27], 0.6, 4)
    for (const s of [0, 1, 3]) k.in({ ry: s * 1.5708 }, () => { for (const x of [-0.08, 0.08]) k.add(k.extrude(k.archPoints(x, 1.14, 0.09, 0.2, 5), 0.01), { color: '#FFB24A', emit: 0.42 }, { z: 0.233 }) })
    for (const x of [-0.12, 0.02, 0.16]) k.add(k.extrude(k.archPoints(x, 0.74, 0.07, 0.2, 5), 0.01), { color: '#FFB24A', emit: 0.35 }, { z: 0.233 })
    k.add(turn([[0.2, 0], [0.2, 0.42], [0.21, 0.44], [0.02, 0.6]], 10), sand(), { z: 0.24 }) // the chapel apse
  })
  // Sinwell Tower on its own rock
  k.in({ x: 0.22, z: -0.62, y: Y - 0.02 }, () => {
    k.add(blob(k, 0.66, 0.5, 0.35, 2), { color: '#ad8660', grain: 1, moss: 0.1 }, { y: 0.02 })
    k.add(pipe(0.4, 0.355, 2.0, 18), { color: '#bf9b76', grain: 0.85 }, { y: 0.1 })
    for (let c = 0; c < 9; c++) for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.35 + (c % 2) * 0.17, r = lerp(0.4, 0.355, c / 9) + 0.004; if (k.rnd() < 0.45) k.add(k.box(0.09, 0.06, 0.012, 0), sand(0.16), { x: Math.sin(a) * r, z: Math.cos(a) * r, ry: a, y: 0.32 + c * 0.19 }) } // rough blocks
    k.add(turn([[0.355, 0], [0.45, 0.1], [0.45, 0.15], [0.4, 0.16]], 18), trim, { y: 2.06 }); for (let i = 0; i < 18; i++) k.in({ ry: i * 0.349 }, () => k.add(k.box(0.045, 0.09, 0.05, 0), trim, { y: 2.06, z: 0.385 }))
    k.add(pipe(0.4, 0.4, 0.34, 18), { color: '#cfae86', grain: 0.5 }, { y: 2.2 }); for (let i = 0; i < 10; i++) k.in({ ry: i * 0.628 }, () => k.add(pane(0.085, 0.15), { color: '#FFC46E', emit: 0.62 }, { y: 2.29, z: 0.405 }))
    k.add(turn([[0.5, 0], [0.44, 0.07], [0.27, 0.36], [0.13, 0.68], [0.03, 0.98], [0, 1.02]], 18), tile(), { y: 2.52 })
    for (let i = 0; i < 9; i++) { const a = i * 0.7, w = k.rnd(0.18, 0.3), c = k.rnd(0.35, 0.85), P = (r: number, y: number, b: number): P3 => [Math.sin(b) * (r + 0.012), 2.53 + y, Math.cos(b) * (r + 0.012)]; const r0 = lerp(0.27, 0.45, c), y0 = lerp(0.36, 0.06, c); k.add(k.soup([P(0.13, 0.68, a - w * 0.8), P(0.27, 0.36, a - w), P(0.27, 0.36, a + w), P(0.13, 0.68, a - w * 0.8), P(0.27, 0.36, a + w), P(0.13, 0.68, a + w * 0.8), P(0.27, 0.36, a - w), P(r0, y0, a - w * 0.5), P(r0, y0, a + w * 0.7), P(0.27, 0.36, a - w), P(r0, y0, a + w * 0.7), P(0.27, 0.36, a + w), P(0.03, 0.98, a), P(0.13, 0.68, a - w * 0.8), P(0.13, 0.68, a + w * 0.8)]), { color: SNOW, grain: 0.35 }) }
    k.add(turn([[0.02, 0], [0.035, 0.03], [0.012, 0.07], [0.008, 0.22], [0, 0.26]], 6), { color: '#d9a441', metal: 0.7 }, { y: 3.5 })
    for (const y of [0.75, 1.3, 1.75]) k.add(pane(0.05, 0.13), { color: '#FFB24A', emit: 0.5 }, { x: 0.05, y, z: 0.393 })
  })
  // well house and castellan's house, both timbered
  timbered(0.98, -0.3, -0.12, 0.5, 2, 0.5, 0.34, { y: Y }); timbered(-0.55, -0.2, 0.15, 0.46, 2, 0.45, 0.34, { y: Y })
  // Pentagonal Tower
  k.in({ x: 1.62, z: -0.75, y: Y }, () => { const p: P2[] = [[-0.27, 0.22], [0, 0.34], [0.27, 0.22], [0.25, -0.25], [-0.25, -0.25]], l: P3[] = [], h = 1.12; for (let i = 0; i < 5; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % 5]; l.push([a, 0, b], [c, 0, d], [c, h, d], [a, 0, b], [c, h, d], [a, h, b]) } k.add(k.soup(l), { color: '#a07a58', grain: 1 }); k.add(k.frustum(0.64, 0.66, 0.2, 0.03, 0.5), tile(), { y: h - 0.02, z: 0.02 }); patch([-0.1, h + 0.48, 0.03], [0.1, h + 0.48, 0.03], [-0.32, h, 0.35], [0.32, h, 0.35], 0.6, 4); for (const s of [-1, 1]) k.add(pane(0.05, 0.13), { color: '#FFB24A', emit: 0.5 }, { x: s * 0.13, y: 0.78, z: 0.295, ry: s * 0.42 }) })
  // imperial stables: the long building under a huge roof with rows of dormers
  k.in({ x: 2.36, z: -0.5, y: Y - 0.02, ry: -0.06 }, () => {
    const w = 1.2, h = 0.66, d = 0.6, rh = 0.8; k.add(walls(w, h, d), sand()); k.add(k.soup([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + rh, 0], [-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + rh, 0]]), sand()); roof(w, h, d, rh, 0.42); panes(k, w * 0.95, 0.12, 0.42, d / 2, 7, 2, 0.06, 0.13, { on: 0.75, dark: '#33261f' })
    for (const [n, v] of [[5, 0.17], [4, 0.45], [2, 0.7]]) for (let i = 0; i < n; i++) k.in({ x: ((i + 0.5) / n - 0.5) * w * 0.92, y: h + rh * v - 0.05, z: (d / 2) * (1 - v) + 0.0 }, () => { k.add(k.box(0.09, 0.09, 0.09, 0), trim); k.add(k.soup([[-0.065, 0.085, 0.06], [0, 0.15, 0.06], [0, 0.15, -0.08], [-0.065, 0.085, 0.06], [0, 0.15, -0.08], [-0.065, 0.085, -0.03], [0.065, 0.085, 0.06], [0, 0.15, -0.08], [0, 0.15, 0.06], [0.065, 0.085, 0.06], [0.065, 0.085, -0.03], [0, 0.15, -0.08]]), k.rnd() < 0.6 ? SNOW : tile()); k.add(pane(0.045, 0.055), { color: '#FFC070', emit: k.rnd(0.35, 0.7), anim: 'window' }, { y: 0.02, z: 0.047 }) })
  })
  // Luginsland with its four corner turrets
  k.in({ x: 3.1, z: -0.9, y: Y - 0.1 }, () => {
    const h = 1.6; k.add(walls(0.42, h, 0.42), sand()); for (const y of [0.8, h - 0.02]) k.add(k.box(0.47, 0.04, 0.47, 0), trim, { y }); k.add(k.frustum(0.44, 0.44, 0.02, 0.02, 0.62), tile(), { y: h }); patch([0, h + 0.6, 0.01], [0, h + 0.6, 0.01], [-0.21, h, 0.22], [0.21, h, 0.22], 0.6, 3)
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.in({ x: s * 0.2, z: t * 0.2, y: h - 0.16 }, () => { k.add(turn([[0.03, -0.08], [0.08, 0], [0.08, 0.22]], 8), trim); k.add(turn([[0.1, 0], [0, 0.3]], 8), { color: s * t > 0 ? '#9c4a36' : SNOW, grain: 0.5 }, { y: 0.22 }) })
    for (const s of [0, 1, 3]) k.in({ ry: s * 1.5708 }, () => panes(k, 0.3, 1.25, 1.25, 0.21, 2, 1, 0.055, 0.13, { on: 1 }))
  })
  // curtain wall along the front of the rock, with a gate at the head of the lane
  { const pts: P2[] = [[-3.35, -0.45], [-2.9, 0.02], [-2.1, 0.24], [-1.3, 0.34], [-0.42, 0.42], [0.42, 0.42], [1.3, 0.3], [2.1, 0.2], [2.9, 0.02], [3.45, -0.5]]
    for (let i = 0; i < pts.length - 1; i++) { if (i === 4) continue; const [a, b] = pts[i], [c, d] = pts[i + 1], L = Math.hypot(c - a, d - b), ry = -Math.atan2(d - b, c - a); k.in({ x: (a + c) / 2, z: (b + d) / 2, y: TOP - 0.55, ry }, () => { k.add(walls(L + 0.03, 0.72, 0.1), sand()); k.add(k.box(L + 0.05, 0.035, 0.15, 0), SNOW, { y: 0.72 }); for (let j = 0; j < Math.floor(L / 0.24); j++) k.add(pane(0.03, 0.09), { color: '#2a1d16' }, { x: (j + 0.5) * 0.24 - L / 2, y: 0.52, z: 0.055 }) }) }
    k.in({ x: 0, z: 0.42, y: TOP - 0.62 }, () => { k.add(k.extrude([[-0.44, 0], [0.44, 0], [0.44, 0.92], [-0.44, 0.92]], 0.26, [k.archPoints(0, 0.0001, 0.34, 0.6, 8)]), sand()); k.in({ y: 0 }, () => roof(0.88, 0.92, 0.26, 0.26, 0.7)); k.lamp(0, 0.34, 0.02, { power: 1.5, reach: 0.4 }); for (const s of [-1, 1]) post(k, s * 0.3, 0.2, 0.32, 0.12, 0.5, 0.5) }) }

  // ---------- the old town below
  for (const [x, z, ry, w, f, d, r, l] of [
    [-0.72, 1.12, 0.12, 0.56, 3, 0.5, 0.52, 0.8], [0.72, 1.08, -0.12, 0.54, 2, 0.5, 0.5, 0.8], [-1.42, 1.02, 0.1, 0.6, 2, 0.5, 0.55, 0], [1.4, 1.02, -0.1, 0.58, 3, 0.5, 0.5, 0], [-2.15, 0.88, 0.2, 0.62, 2, 0.5, 0.5, 0.7], [2.15, 0.9, -0.2, 0.6, 2, 0.5, 0.52, 0.7], [2.82, 0.6, -0.4, 0.56, 2, 0.5, 0.5, 0], [-2.8, 0.55, 0.4, 0.56, 2, 0.5, 0.5, 0],
    [-1.0, 1.98, 0.2, 0.66, 3, 0.55, 0.62, 1.1], [1.08, 1.95, -0.22, 0.68, 3, 0.55, 0.6, 1.1], [-1.82, 1.85, 0.25, 0.6, 2, 0.52, 0.56, 0.9], [1.88, 1.8, -0.3, 0.6, 3, 0.52, 0.54, 0.9], [-2.6, 1.55, 0.42, 0.62, 2, 0.5, 0.54, 0.8], [2.62, 1.5, -0.45, 0.6, 2, 0.5, 0.52, 0.8],
    [-1.62, 2.72, 0.45, 0.62, 2, 0.52, 0.56, 1], [1.72, 2.68, -0.48, 0.64, 2, 0.52, 0.58, 1], [-2.45, 2.42, 0.6, 0.58, 2, 0.5, 0.52, 0], [2.5, 2.35, -0.62, 0.58, 2, 0.5, 0.52, 0]] as number[][]) timbered(x + (z > 1.5 ? 0 : lane(z)), z, ry, w, f, d, r, { lamp: l })
  // square with a fir tree full of small lights
  k.in({ x: 0.02, z: 2.85, y: H(0.02, 2.85) - 0.02 }, () => { fir(k, 0, 0, 0, 0.82, 0); for (let i = 0; i < 46; i++) { const h = Math.sqrt((i + 0.5) / 46), a = i * 2.4, r = 0.33 * h + 0.02; k.add(bulb(0.017), { color: k.pick(['#FFD27A', '#FFB24A', '#FFE3B0']), emit: 0.9, anim: 'twinkle' }, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0.96 - 0.8 * h }) } k.add(bulb(0.04), { color: '#FFE3B0', emit: 1 }, { y: 1.0 }); k.lamp(0.1, 0.3, 0.55, { power: 0.55, reach: 0.7, color: '#FFC46E' }); k.lamp(0, 0.35, -0.5, { power: 0.5, reach: 0.6 }) })
  for (const [x, z] of [[-0.42, 2.45], [0.45, 2.42], [-0.34, 1.6], [0.36, 1.52], [-0.95, 3.25], [0.95, 3.25]]) post(k, x + (z < 2 ? lane(z) : 0), z, H(x, z) - 0.01, 0.34, 0.85, 1.1)
  for (const [x, z, a] of [[-0.42, 3.15, 0.6], [-0.33, 3.2, -1], [0.5, 3.05, 2.4], [0.08, 2.1, 3], [0.62, 3.1, -0.8]]) k.figure(x, z, { y: H(x, z), s: 0.72, ry: a })
  for (const [x, z, s] of [[-3.3, 1.35, 0.8], [3.35, 1.3, 0.75], [-3.15, 2.05, 0.62], [3.2, 1.95, 0.66], [-3.75, 0.5, 0.8], [3.8, 0.45, 0.8], [-3.4, -1.6, 0.7], [3.3, -1.75, 0.8], [2.4, -2.5, 0.75], [-2.4, -2.6, 0.8], [0.4, -2.9, 0.8], [-0.9, -2.7, 0.65], [1.4, -3.0, 0.7], [-1.6, -3.2, 0.75]]) fir(k, x, z, H(x, z) - 0.03, s, 0.7)
  for (const [x, z, s] of [[-3.0, 1.0, 0.7], [3.1, 1.0, 0.7], [-0.25, 0.75, 0.5], [-1.95, 0.42, 0.55], [1.75, 0.45, 0.55]]) bareTree(k, x, z, H(x, z) - 0.03, s)
  for (let i = 0; i < 9; i++) { const a = lerp(2.0, 4.3, i / 8), x = Math.sin(a) * 3.4, z = Math.cos(a) * 3.4; k.in({ x, z, ry: a }, () => timbered(0, 0, 0, 0.55, 2, 0.45, 0.5, { y: 0.04, lamp: i % 2 ? 0.7 : 0 })) }

  // ---------- light on the castle: pools on the walls, the roofs stay in moonlight
  for (const [x, y, z, p, r] of [[-2.75, 0.12, -0.05, 1.5, 0.6], [-2.05, 0.12, 0.0, 1.5, 0.6], [-1.45, 0.12, 0.1, 1.2, 0.55], [-0.95, 0.12, 0.15, 1.3, 0.6], [-0.18, 0.32, 0.08, 2.2, 0.75], [0.55, 0.32, 0.08, 2.2, 0.75], [0.22, 0.3, -1.4, 1.8, 0.8], [0.85, 0.35, -0.9, 1.4, 0.7], [1.35, 0.12, -0.15, 1.3, 0.55], [1.75, 0.12, -0.1, 1.6, 0.6], [2.2, 0.12, 0.1, 1.5, 0.55], [2.75, 0.12, 0.05, 1.5, 0.55], [3.2, 0.12, -0.35, 1.8, 0.65], [3.72, 0.1, -0.85, 1.3, 0.6], [-2.3, 0.15, -1.25, 1.5, 0.7], [-1.1, 0.15, -1.1, 1.4, 0.7], [2.4, 0.15, -1.2, 1.5, 0.7], [1.6, 0.15, -1.4, 1.3, 0.6]]) k.lamp(x, TOP + y, z, { power: p, reach: r, color: '#FFB765' })
  k.lamp(0.0, TOP + 1.85, 0.0, { power: 0.9, reach: 0.5, color: '#FFC98A' })
  for (const [x, z] of [[-2.9, 0.4], [-1.75, 0.62], [-1.05, 0.68], [1.05, 0.62], [1.78, 0.6], [2.5, 0.48], [3.3, 0.1], [-0.55, 0.72], [0.55, 0.72]]) k.lamp(x, H(x, z) + 0.12, z, { power: 1.3, reach: 0.6, color: '#FFAE58' })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18, '#b4cbdc') }
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-2.8, 2.8), k.rnd(1.0, 1.5), k.rnd(0.3, 0.9), k.rnd(0.5, 0.8), 0.05, '#c4d4e0') // chimney haze below the walls
}
