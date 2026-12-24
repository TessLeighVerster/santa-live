import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type Geo, type Kit, type P2, type P3, type M, mix, smooth, lerp } from '../tools/kit.ts'

// Wawel seen from across the Vistula, from the south-west: cathedral with its three towers and two domed chapels on the left,
// the royal palace and the Senatorska and Sandomierska towers on the right. The cathedral is an active church, so the hill is marked sacred.
export const meta = { viewFrom: 235, height: 4.6, radius: 4.5, sacred: true }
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

export function build(k: Kit) {
  k.push({ ry: Math.PI - meta.viewFrom * D }) // from here on: +z faces the viewer across the river, +x is to the right (south-east)
  const brick = (v = 0.1): M => ({ color: k.pick(['#a0644a', '#ac7052', '#94593f']), grain: 0.85, moss: 0.1, vary: v })
  const pale: M = { color: '#d3c2a4', grain: 0.45, moss: 0.05 }, tile: M = { color: '#a34a34', grain: 0.75, vary: 0.12 }, copper: M = { color: '#7fa593', grain: 0.55, metal: 0.15 }, gold: M = { color: '#f0b545', metal: 0.45, grain: 0.1 }, lime: M = { color: '#c2b79d', grain: 0.7 }

  // ---------- the hill, the boulevard and the Vistula
  const TOP = 1.2, q = (x: number, z: number) => Math.hypot((x - 0.1) / 3.15, (z + 0.72) / 1.95), shore = (x: number) => 2.1 + 0.22 * Math.sin(x * 0.55 + 0.6)
  const H = (x: number, z: number) => {
    const n = k.fbm(x * 1.4, z * 1.4 + 3, 3), hill = TOP * smooth(1.17, 0.93, q(x, z) + 0.1 * n)
    return lerp(Math.max(0.1, hill), -0.14, smooth(shore(x) - 0.07, shore(x) + 0.07, z))
  }
  k.island({ rings: 34, height: H, grain: 0.8, moss: 0.35, color: (x, z, y, steep) => {
    const g = mix('#3f5634', '#5d6b41', 0.5 + 0.5 * k.noise(x * 2.4, z * 2.4)), rock = mix('#8f8671', '#b9ae94', 0.5 + 0.5 * k.noise(x * 5, z * 5 + y * 6))
    if (z > shore(x) - 0.45 && z < shore(x) + 0.1 && y < 0.2) return '#8d8069'
    if (y > TOP - 0.05) return mix('#7d7058', g, smooth(-0.1, 0.35, k.noise(x * 1.2 + 5, z * 1.2)))
    return mix(g, rock, smooth(0.85, 1.5, steep) * smooth(-0.35, 0.2, k.noise(x * 1.6, 7)))
  } })
  k.water(k.sea(4.42, 0.03, 40), { color: '#0f3a4c', foam: 0.05 })
  // embankment wall and steps
  const W: P3[] = []; for (let i = 0; i < 16; i++) { const a = -3.9 + i * 0.49, b = a + 0.49, za = shore(a) + 0.03, zb = shore(b) + 0.03, ya = 0.17 - 0.25 * smooth(3.95, 4.45, Math.hypot(a, za)), yb = 0.17 - 0.25 * smooth(3.95, 4.45, Math.hypot(b, zb)); W.push([a, -0.1, za], [b, -0.1, zb], [b, yb, zb], [a, -0.1, za], [b, yb, zb], [a, ya, za], [a, ya, za], [b, yb, zb], [b, yb, zb - 0.09], [a, ya, za], [b, yb, zb - 0.09], [a, ya, za - 0.09]) }
  k.add(k.soup(W), { color: '#a59a84', grain: 0.8 })

  // ---------- brick walls round the edge of the hill
  const rim = (a: number, f = 0.95): [number, number] => [0.1 + 3.15 * f * Math.sin(a), -0.72 + 1.95 * f * Math.cos(a)]
  const n = 30; for (let i = 0; i < n; i++) {
    const a = -1.95 + (i / n) * 3.9, b = -1.95 + ((i + 1) / n) * 3.9, [x0, z0] = rim(a), [x1, z1] = rim(b), [x2, z2] = rim(a, 0.92), [x3, z3] = rim(b, 0.92), y0 = 0.72, y1 = TOP + 0.2 + (i % 7 === 3 ? 0.06 : 0)
    k.add(k.soup([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y0, z0], [x1, y1, z1], [x0, y1, z0], [x0, y1, z0], [x1, y1, z1], [x3, y1, z3], [x0, y1, z0], [x3, y1, z3], [x2, y1, z2]]), brick(0.07))
    if (i % 3 === 1) { const [cx, cz] = rim(a + 0.02, 0.965); k.add(k.frustum(0.13, 0.2, 0.1, 0.06, 0.62), brick(), { x: cx, z: cz, y: 0.68, ry: a }) } // buttress
  }

  // ---------- a square brick tower with a tiled cap
  const tower = (x: number, z: number, w: number, h: number, rh: number, o: { roof?: M; y?: number; ry?: number; top?: boolean } = {}) => k.in({ x, z, y: o.y ?? TOP - 0.1, ry: o.ry ?? -0.4 }, () => {
    k.add(walls(w, h, w), brick(0.04)); k.add(k.box(w + 0.05, 0.04, w + 0.05, 0), lime, { y: h * 0.7 }); k.add(k.box(w + 0.07, 0.05, w + 0.07, 0), lime, { y: h - 0.02 })
    k.add(k.frustum(w + 0.1, w + 0.1, 0.05, 0.05, rh), o.roof ?? tile, { y: h + 0.03 }); k.add(k.bar([0, h + rh, 0], [0, h + rh + 0.2, 0], 0.008, 3), gold)
    for (const s of [0, 1, 3]) k.in({ ry: s * 1.5708 }, () => panes(k, w * 0.8, h * 0.8, h * 0.8, w / 2, 2, 1, 0.06, 0.12, { on: 0.9 })); panes(k, w * 0.6, h * 0.36, h * 0.56, w / 2, 1, 2, 0.05, 0.1, { on: 0.7 })
  })
  tower(2.28, 0.48, 0.5, 1.35, 0.55) // Sandomierska
  tower(2.72, -0.72, 0.52, 1.75, 0.5) // Senatorska
  tower(0.78, 0.9, 0.42, 0.7, 0.38) // Zlodziejska

  // ---------- the cathedral: west front half turned to the left, three different towers, two domed chapels
  k.in({ x: -1.05, z: -0.35, y: TOP - 0.02, ry: -0.5 }, () => {
    const nave = (w: number, h: number, d: number, z: number, rh: number, m: M) => { k.add(walls(w, h, d), m, { z }); k.add(k.gable(d + 0.03, rh, w + 0.08), copper, { y: h, z, ry: Math.PI / 2 }) }
    nave(0.6, 1.12, 1.7, -0.75, 0.52, lime); nave(1.5, 0.95, 0.42, -0.85, 0.36, lime)
    for (const s of [-1, 1]) { k.add(walls(0.3, 0.62, 1.5), brick(), { x: s * 0.42, z: -0.75 }); k.add(k.hull([[s * 0.29, 0.6, 0.03], [s * 0.29, 0.6, -1.5], [s * 0.6, 0.6, 0.03], [s * 0.6, 0.6, -1.5], [s * 0.29, 0.78, 0.03], [s * 0.29, 0.78, -1.5]]), copper) }
    // west front
    k.add(k.extrude([[-0.33, 0], [0.33, 0], [0.33, 1.14], [0, 1.78], [-0.33, 1.14]], 0.08), lime, { z: 0.12 })
    k.add(new THREE.CircleGeometry(0.13, 14), { color: '#FFC777', emit: 0.55 }, { y: 0.98, z: 0.175 }); for (let i = 0; i < 4; i++) k.add(k.bar([-0.13, 0, 0], [0.13, 0, 0], 0.008, 3), lime, { y: 0.98, z: 0.18, rz: (i * Math.PI) / 4 })
    k.add(k.extrude(k.archPoints(0, 0, 0.17, 0.42, 6, 0.4), 0.01), { color: '#FFB24A', emit: 0.45 }, { z: 0.168 })
    for (const s of [-1, 1]) { k.add(walls(0.3, 0.55, 0.34), lime, { x: s * 0.36, z: 0.22 }); k.add(turn([[0.2, 0], [0.19, 0.08], [0.1, 0.17], [0.03, 0.2], [0.0, 0.32]], 8), copper, { x: s * 0.36, z: 0.22, y: 0.55 }); k.add(k.extrude(k.archPoints(0, 0.18, 0.09, 0.24, 5, 0.4), 0.01), { color: '#FFC070', emit: 0.5 }, { x: s * 0.36, z: 0.392 }) }
    // clock tower: the tall one with the rich helmet
    k.in({ x: -0.62, z: -0.42 }, () => {
      k.add(walls(0.52, 1.95, 0.52), brick(0.03)); for (const y of [0.75, 1.45, 1.93]) k.add(k.box(0.58, 0.05, 0.58, 0), lime, { y })
      for (const s of [-1, 1]) for (const t of [-1, 1]) k.add(walls(0.08, 1.95, 0.08), lime, { x: s * 0.24, z: t * 0.24 })
      for (const s of [0, 1, 3]) k.in({ ry: s * 1.5708 }, () => { k.add(new THREE.CircleGeometry(0.16, 16), { color: '#FFE2A8', emit: 0.62 }, { y: 1.7, z: 0.285 }); k.add(k.bar([0, 1.7, 0.3], [0, 1.81, 0.3], 0.009, 3), '#2a2018'); k.add(k.bar([0, 1.7, 0.3], [0.08, 1.67, 0.3], 0.009, 3), '#2a2018'); k.add(k.extrude(k.archPoints(0, 0.95, 0.13, 0.36, 5, 0.4), 0.01), { color: '#FFC070', emit: 0.42 }, { z: 0.262 }) })
      k.add(turn([[0.33, 0], [0.31, 0.07], [0.22, 0.16], [0.2, 0.22], [0.22, 0.36], [0.27, 0.42], [0.25, 0.52], [0.13, 0.64], [0.1, 0.7], [0.1, 0.84], [0.14, 0.88], [0.1, 0.97], [0.03, 1.06], [0.02, 1.3], [0, 1.45]], 8), copper, { y: 1.97 })
      for (const s of [-1, 1]) for (const t of [-1, 1]) { k.add(turn([[0.05, 0], [0.04, 0.12], [0.055, 0.17], [0.0, 0.34]], 5), copper, { x: s * 0.25, z: t * 0.25, y: 1.97 }); k.add(blob(k, 0.018, 1, 0), gold, { x: s * 0.25, z: t * 0.25, y: 2.33 }) }
      k.add(blob(k, 0.045, 1, 0), gold, { y: 3.36 }); k.add(turn([[0.225, 0], [0.225, 0.02]], 8), gold, { y: 2.31 })
    })
    // Sigismund tower: broad and plain, home of the great bell
    k.in({ x: -0.66, z: -1.42 }, () => { k.add(walls(0.62, 1.7, 0.62), brick(0.03)); for (const y of [0.9, 1.68]) k.add(k.box(0.68, 0.05, 0.68, 0), lime, { y }); k.add(turn([[0.42, 0], [0.38, 0.08], [0.24, 0.2], [0.17, 0.26], [0.16, 0.38], [0.2, 0.42], [0.09, 0.54], [0.02, 0.62], [0, 0.85]], 8), copper, { y: 1.72, ry: 0.39 }); for (const s of [0, 1, 3]) k.in({ ry: s * 1.5708 }, () => { for (const x of [-0.13, 0.13]) k.add(k.extrude(k.archPoints(x, 1.12, 0.12, 0.36, 5, 0.4), 0.01), { color: '#FFB24A', emit: 0.4 }, { z: 0.313 }) }) })
    // Silver Bells tower
    k.in({ x: 0.62, z: -1.5 }, () => { k.add(walls(0.4, 1.35, 0.4), brick(0.03)); k.add(k.box(0.46, 0.05, 0.46, 0), lime, { y: 1.32 }); k.add(turn([[0.27, 0], [0.24, 0.08], [0.13, 0.2], [0.15, 0.3], [0.06, 0.42], [0, 0.66]], 8), copper, { y: 1.36 }); for (const s of [0, 1]) k.in({ ry: s * 1.5708 }, () => k.add(k.extrude(k.archPoints(0, 0.95, 0.13, 0.28, 5, 0.4), 0.01), { color: '#FFB24A', emit: 0.4 }, { z: 0.203 })) })
    // the two chapels: Vasa in dark copper, Sigismund in gold
    for (const [z, m] of [[-0.12, copper], [-0.72, gold]] as [number, M][]) k.in({ x: 0.82, z }, () => { k.add(walls(0.5, 0.62, 0.5), pale); k.add(k.box(0.56, 0.05, 0.56, 0), pale, { y: 0.6 }); k.add(pipe(0.23, 0.23, 0.2, 10), pale, { y: 0.64 }); k.add(turn([[0.26, 0], [0.25, 0.03], [0.23, 0.14], [0.16, 0.25], [0.06, 0.31], [0.05, 0.42], [0.06, 0.44], [0.015, 0.5], [0, 0.6]], 12), m, { y: 0.84 }); for (let i = 0; i < 8; i++) k.in({ ry: i * 0.785 }, () => k.add(pane(0.05, 0.09), { color: '#FFD08A', emit: 0.6 }, { z: 0.232, y: 0.7 })); k.add(pane(0.22, 0.26), { color: '#b8a585', grain: 0.4 }, { y: 0.2, z: 0.256 }) })
  })

  // ---------- the royal palace round its courtyard, red roofs, green helmets behind
  k.in({ x: 1.35, z: -1.12, y: TOP - 0.05, ry: -0.4 }, () => {
    const wing = (x: number, z: number, ry: number, w: number, h: number, d: number, cols: number) => k.in({ x, z, ry }, () => {
      k.add(walls(w, h, d), pale); k.add(k.box(w + 0.05, 0.045, d + 0.05, 0), lime, { y: h - 0.03 }); k.add(k.frustum(w + 0.1, d + 0.1, w - d * 0.7, 0.04, d * 0.72), tile, { y: h })
      panes(k, w * 0.94, 0.15, h - 0.24, d / 2, cols, 3, 0.055, 0.12, { on: 0.72, dark: '#3b3128' })
      for (const u of [-0.32, 0.05, 0.36]) k.add(walls(0.06, 0.22, 0.06), brick(), { x: u * w, y: h + d * 0.45, z: -0.05 })
    })
    wing(0, 0.62, 0, 2.0, 0.92, 0.42, 11); wing(0.9, -0.1, Math.PI / 2, 1.6, 1.0, 0.42, 8); wing(0, -0.8, 0, 2.0, 1.05, 0.42, 9); wing(-0.9, -0.1, -Math.PI / 2, 1.5, 0.95, 0.4, 7)
    for (const [x, z, h] of [[-0.72, -0.98, 1.5], [0.72, -1.0, 1.62]]) { k.add(walls(0.4, h, 0.4), pale, { x, z }); k.add(turn([[0.29, 0], [0.26, 0.08], [0.15, 0.2], [0.13, 0.28], [0.18, 0.36], [0.1, 0.48], [0.02, 0.56], [0, 0.8]], 8), copper, { x, z, y: h }); k.in({ x, z }, () => panes(k, 0.3, h - 0.3, h - 0.3, 0.2, 2, 1, 0.06, 0.14, { on: 1 })) }
  })
  // low houses of the canons on the left of the hill
  house(k, -2.35, -0.25, TOP - 0.05, 0.12, 0.62, 0.42, 0.34, '#cfb487', '#a34a34'); house(k, -2.45, -0.95, TOP - 0.05, 0.3, 0.7, 0.45, 0.36, '#c99a76', '#94432f'); house(k, 1.55, 0.62, TOP - 0.05, -0.18, 0.72, 0.36, 0.32, '#d6c39b', '#a34a34')

  // ---------- the old town behind and beside the hill
  for (let i = 0; i < 26; i++) { const a = lerp(1.75, 4.55, i / 25) + k.rnd(-0.03, 0.03), r = k.rnd(3.35, 3.85), x = Math.sin(a) * r, z = Math.cos(a) * r; if (H(x, z) > 0.3) continue; house(k, x, z, 0.06, a + k.rnd(-0.15, 0.15), k.rnd(0.3, 0.46), k.rnd(0.26, 0.46), 0.28, k.pick(['#d1b384', '#c48f6c', '#cdbfa2', '#b9846a', '#d8c08e']), k.pick(['#a34a34', '#94432f', '#7d4a3c']), { rows: 2 }) }

  // ---------- the dragon's den: a cave mouth at the foot of the rock, and its fire
  const dz = shore(-1.2) - 0.62
  k.in({ x: -1.2, z: dz, y: 0.06 }, () => {
    for (const [x, y, s] of [[-0.24, 0.08, 0.17], [0.24, 0.07, 0.16], [-0.15, 0.27, 0.15], [0.13, 0.29, 0.16], [0, 0.36, 0.15], [0.42, 0.04, 0.12], [-0.42, 0.04, 0.13]]) k.add(blob(k, s, 0.9, 0.5), { color: k.pick(['#a99f88', '#978d76']), grain: 0.9, moss: 0.4 }, { x, y, z: -0.03 })
    k.add(k.extrude(k.archPoints(0, 0, 0.3, 0.3, 6), 0.02), { color: '#3a1a10', grain: 0.6 }, { z: 0.02 })
    for (const [x, h, c] of [[0, 0.2, '#FFB24A'], [-0.05, 0.13, '#ff8a3a'], [0.055, 0.12, '#ffd27a']] as [number, number, string][]) k.add(turn([[0.02, 0], [0.04, h * 0.3], [0.02, h * 0.7], [0, h]], 6), { color: c, emit: 0.95, anim: 'flicker' }, { x, z: 0.09 })
    k.lamp(0, 0.14, 0.2, { power: 1.6, reach: 0.65, color: '#ff9640' })
  })

  // ---------- trees: winter crowns and a few firs on the slope, a row of limes on the boulevard
  const bare = (x: number, z: number, y: number, s: number) => k.in({ x, y, z, s, ry: k.rnd(6) }, () => { const b = { color: '#5d4836', grain: 0.6 }; k.add(pipe(0.05, 0.028, 0.5, 4), b); for (let i = 0; i < 7; i++) { const a = i * 0.9 + k.rnd(0.4), h = 0.42 + 0.05 * i; k.add(k.at(pipe(0.022, 0.006, k.rnd(0.35, 0.55), 3), { ry: a, rx: k.rnd(0.35, 0.8) }), b, { y: h - 0.05 }) } })
  for (let i = 0, c = 0; i < 400 && c < 36; i++) { const a = k.rnd(-1.7, 1.7), f = k.rnd(1.02, 1.2), [x, z] = rim(a, f), y = H(x, z); if (y < 0.2 || y > 0.95 || Math.abs(x + 1.2) < 0.5 || z > shore(x) - 0.4) continue; c++; if (k.rnd() < 0.6) k.add(blob(k, k.rnd(0.09, 0.17), 0.9, 0.4), { color: k.pick(['#4c5a33', '#5e5636', '#3c5233']), grain: 0.9, anim: 'sway' }, { x, z, y: y + 0.08 }); else bare(x, z, y - 0.03, k.rnd(0.45, 0.65)) }
  for (let i = 0; i < 7; i++) { const x = -2.7 + i * 0.93; if (Math.abs(x + 1.2) > 0.35) bare(x + k.rnd(-0.06, 0.06), shore(x) - 0.33, 0.08, 0.62) }
  // limestone ledges in the slope
  for (let i = 0; i < 22; i++) { const a = k.rnd(-1.1, 1.2), [x, z] = rim(a, k.rnd(1.0, 1.12)), y = H(x, z); if (y > 0.25 && y < 1) k.add(blob(k, k.rnd(0.09, 0.2), 0.7, 0.6), { color: k.pick(['#a99f88', '#b8ad93', '#968c75']), grain: 0.9, moss: 0.45 }, { x, z, y: y - 0.01, ry: a, sx: 1.5 }) }
  // a restaurant barge moored under the walls
  k.in({ x: 1.75, z: shore(1.75) + 0.32, y: 0.0, ry: -0.05 }, () => { k.add(k.hull([[-0.62, 0.13, -0.13], [-0.62, 0.13, 0.13], [0.62, 0.13, -0.13], [0.62, 0.13, 0.13], [-0.55, 0, -0.1], [-0.55, 0, 0.1], [0.55, 0, -0.1], [0.55, 0, 0.1], [0.75, 0.15, 0], [-0.7, 0.15, 0]]), { color: '#3f5868', grain: 0.3 }); k.in({ y: 0.13 }, () => { k.add(walls(0.8, 0.15, 0.2), '#c9b48c'); k.add(k.box(0.88, 0.02, 0.26, 0), '#6b4a35', { y: 0.15 }); panes(k, 0.78, 0.035, 0.035, 0.1, 8, 1, 0.065, 0.08, { on: 1, emit: [0.55, 0.75] }) }); k.lamp(0, 0.2, 0.3, { power: 1.2, reach: 0.6 }) })

  // ---------- light
  const lampAt = (a: number, f: number, y: number, power: number, reach: number, color = '#FFB765') => { const [x, z] = rim(a, f); k.lamp(x, y, z, { power, reach, color }) }
  for (let i = 0; i < 11; i++) lampAt(-1.55 + i * 0.31, 1.04, 0.78, 1.25, 0.5) // the brick walls
  for (const [x, z, y, p, r] of [[-1.55, 0.35, 0.12, 1.8, 0.8], [-1.95, -0.35, 0.12, 1.5, 0.8], [-1.0, 0.5, 0.1, 2.2, 0.8], [-0.2, 0.25, 0.1, 1.6, 0.6], [0.1, -0.2, 0.12, 1.3, 0.6], [1.0, -0.15, 0.1, 1.6, 0.6], [1.7, -0.1, 0.1, 1.6, 0.6], [2.25, 0.05, 0.15, 1.2, 0.6], [2.6, -0.3, 0.2, 1.7, 0.7], [3.05, -0.75, 0.2, 1.3, 0.7], [2.35, 0.95, 0.1, 1.7, 0.65], [1.9, 0.6, 0.12, 1, 0.5], [0.15, 1.12, 0.1, 1.2, 0.5], [0.45, 0.7, 0.1, 1, 0.5], [1.2, 0.92, 0.1, 1.0, 0.45], [-2.4, 0.1, 0.12, 0.9, 0.5], [1.3, -1.15, 0.3, 1.8, 0.9], [-1.2, -1.9, 0.15, 1.6, 0.8], [0.9, -2.35, 0.1, 1.6, 0.8], [2.0, -2.05, 0.1, 1.4, 0.8]]) k.lamp(x, TOP + y, z, { power: p, reach: r, color: '#FFB765' })
  k.lamp(-0.02, TOP + 0.95, 0.12, { power: 1.0, reach: 0.4, color: '#FFC97a' }); k.lamp(-0.3, TOP + 0.9, 0.62, { power: 0.7, reach: 0.35, color: '#FFC97a' }) // chapel domes
  for (const a of [-0.9, -0.1, 0.35, 0.95]) { const [x, z] = rim(a, 1.24); k.lamp(x, 0.4, z, { power: 0.8, reach: 0.6, color: '#FFB765' }) }
  // tower heads: a little cool-warm light from their own ledges
  for (const [x, z, y, p] of [[-1.72, -0.22, 1.98, 0.7], [-1.32, 0.02, 1.98, 0.7], [-1.35, -1.0, 1.78, 0.7]]) k.lamp(x, TOP + y, z + 0.08, { power: p, reach: 0.4, color: '#ffcf93' })
  for (let i = 0; i < 9; i++) { const x = -3.1 + i * 0.77; post(k, x, shore(x) - 0.1, 0.12, 0.3, 0.75, 1.15) }
  for (let i = 0; i < 9; i++) { const a = lerp(1.7, 4.6, i / 8); k.lamp(Math.sin(a) * 3.15, 0.3, Math.cos(a) * 3.15, { power: 0.9, reach: 0.7 }) }
  for (const [x, z] of [[-1.9, 1.86], [-1.83, 1.9], [0.7, 1.75], [2.6, 1.7]]) k.figure(x, z + (shore(x) - 2.1), { y: 0.12, s: 0.6 })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.17) }
  for (let i = 0; i < 14; i++) k.mist(k.rnd(-3.2, 3.2), 0.12, k.rnd(2.3, 3.6), k.rnd(0.5, 0.9), 0.13)
}
