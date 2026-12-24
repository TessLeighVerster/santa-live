import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Nairobi seen from the south, over the grassland of the national park that begins at the edge of the city.
// The round tower is the Kenyatta International Convention Centre, with its closed-bud amphitheatre beside it.
export const meta = { viewFrom: 184, height: 4.4, radius: 4.5 }
export const bakeOptions = { fine: 0.36, coarse: 1.5 }

/** Smooth grid surface from a function of u and v, both 0 to 1. */
function sheet(nu: number, nv: number, f: (u: number, v: number) => P3, col?: (p: P3, u: number, v: number) => string, uv?: (u: number, v: number, p: P3) => [number, number]) {
  const p: number[] = [], c: number[] = [], t: number[] = [], ix: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = f(u, v); p.push(...q)
    if (col) { const w = new THREE.Color(col(q, u, v)); c.push(w.r, w.g, w.b) }
    t.push(...(uv ? uv(u, v, q) : [u, v]))
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; ix.push(a, b, d + 1, a, d + 1, d) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2))
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.setIndex(ix); g.computeVertexNormals(); return g
}
/** A lumpy round thing with few points: leaf crowns and boulders. */
function lump(k: Kit, r: number, squash = 0.8, rough = 0.28, seg = 8, rows = 5) {
  const o = k.rnd(90)
  return sheet(seg, rows, (u, v) => { const a = (u % 1) * 6.28319, b = v * Math.PI, f = r * (1 + rough * k.noise(Math.sin(b) * Math.cos(a) * 1.7 + o, Math.cos(b) * 1.7, Math.sin(b) * Math.sin(a) * 1.7 + o)); return [Math.sin(b) * Math.cos(a) * f, -Math.cos(b) * f * squash, -Math.sin(b) * Math.sin(a) * f] })
}

export function build(k: Kit) {
  const height = (x: number, z: number) => 0.1 * smooth(1.1, 2.4, z) * (1 + k.noise(x * 1.2, z * 1.2)) + 0.05 * smooth(1.0, 0.7, z)
  const POOL: P3 = [0.25, 2.55, 0.82]
  const pool = (x: number, z: number) => Math.hypot((x - POOL[0]) / 1.35, z - POOL[1]) / POOL[2] + 0.16 * k.noise(x * 2.4, z * 2.4)
  k.island({ rings: 24, height: (x, z) => height(x, z) - 0.17 * smooth(1.05, 0.7, pool(x, z)), grain: 0.6, moss: 0, color: (x, z) => {
    const grass = mix('#a8843f', '#7d7238', 0.5 + 0.7 * k.noise(x * 1.8, z * 1.8)), town = mix('#5a564f', '#4a5b3a', smooth(0.1, 0.5, k.noise(x * 2, z * 2)))
    return mix(mix(town, grass, smooth(0.95, 1.35, z)), '#6d5436', smooth(1.25, 0.95, pool(x, z)))
  } })
  k.water(sheet(26, 2, (u, v) => { const a = u * 6.28319, r = [0.001, 0.7, 1.05][Math.round(v * 2)] * POOL[2] * (1 - 0.13 * k.noise(Math.cos(a) * 2, Math.sin(a) * 2)); return [POOL[0] + Math.cos(a) * r * 1.35, 0.045, POOL[1] + Math.sin(a) * r] }), { color: '#123d52', foam: 0 })

  const quad = (l: P3[], a: P3, b: P3, c: P3, d: P3) => { l.push(a, b, c, a, c, d) }
  const GLOW = ['#FFB24A', '#FFD08A', '#FFE3B8', '#FF9A4A', '#BFE0FF']
  /** lit windows, gathered in a few groups so that they flicker on and off separately */
  const panes = (list: P3[][], emit = 0.5) => { const g: P3[][] = [[], [], [], [], [], []]; list.forEach(q => { const t = k.pick(g); quad(t, q[0], q[1], q[2], q[3]) }); g.forEach((l, i) => { if (l.length) k.add(k.soup(l), { color: GLOW[i % 5], emit: emit * k.rnd(0.7, 1.25), anim: 'window' }) }) }
  /** a slab building with window rows on the south, west and east sides */
  const slab = (x: number, z: number, w: number, d: number, h: number, color: string, o: { ry?: number; row?: number; col?: number; lit?: number; bands?: boolean; metal?: number } = {}) => k.in({ x, z, ry: o.ry ?? 0 }, () => {
    k.add(k.box(w, h, d, 0), { color, grain: 0.3, metal: o.metal ?? 0 })
    const row = o.row ?? 0.105, list: P3[][] = [], n = Math.floor((h - 0.12) / row)
    for (let r = 0; r < n; r++) for (const side of [0, 1, 2, 3]) {
      const L = side % 3 === 0 ? w : d, m = Math.max(2, Math.round(L / (o.col ?? 0.13)))
      for (let i = 0; i < m; i++) { if (k.rnd() > (o.lit ?? 0.55) * (side === 3 ? 0.55 : 1)) continue; const a = -L / 2 + (L / m) * (i + 0.18), b = a + (L / m) * (o.bands ? 0.9 : 0.62), y = 0.1 + r * row, t = y + row * 0.5, P = (u: number, v: number): P3 => side === 3 ? [-u, v, -d / 2 - 0.008] : side === 0 ? [u, v, d / 2 + 0.008] : side === 1 ? [w / 2 + 0.008, v, -u] : [-w / 2 - 0.008, v, u]; list.push([P(a, y), P(b, y), P(b, t), P(a, t)]) }
    }
    panes(list)
  })

  // ---------- the KICC tower
  k.in({ x: 0.0, z: -0.35 }, () => {
    const R = 0.54, H = 3.5, tan = { color: '#b9794f', grain: 0.55 }, pale = { color: '#d2a27a', grain: 0.45 }
    k.add(sheet(24, 9, (u, v) => { const a = u * 6.28319; return [Math.sin(a) * R, v * H, Math.cos(a) * R] }), { color: '#6b4632', grain: 0.4 })
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28319; k.add(sheet(2, 9, (u, v) => { const w = (u - 0.5) * 0.05, r = R + (u === 0.5 ? 0.06 : 0.0); return [Math.sin(a) * r + Math.cos(a) * w, v * H, Math.cos(a) * r - Math.sin(a) * w] }), pale) }
    const list: P3[][] = []
    for (let i = 0; i < 24; i++) for (let r = 0; r < 26; r++) { if (k.rnd() > 0.62) continue; const P = (t: number, y: number): P3 => { const a = ((i + t) / 24) * 6.28319, q = R + 0.004; return [Math.sin(a) * q * 1.004, y, Math.cos(a) * q * 1.004] }, y = 0.16 + r * 0.127; list.push([P(0.22, y), P(0.78, y), P(0.78, y + 0.07), P(0.22, y + 0.07)]) }
    panes(list, 0.55)
    // the flared crown: overhanging ring, restaurant windows, drum, flat landing disc
    k.add(k.lathe([[R + 0.04, H - 0.06], [R + 0.07, H], [R + 0.23, H + 0.13], [R + 0.23, H + 0.2]], 32), tan); k.add(k.lathe([[R + 0.23, H + 0.33], [R + 0.25, H + 0.37], [R + 0.23, H + 0.42], [0.42, H + 0.44], [0.42, H + 0.6], [0.5, H + 0.63], [0.5, H + 0.67], [0.02, H + 0.675]], 32), pale)
    for (let i = 0; i < 20; i++) { const P = (t: number, y: number): P3 => { const a = ((i + t) / 20) * 6.28319; return [Math.sin(a) * (R + 0.2), y, Math.cos(a) * (R + 0.2)] }, l: P3[] = []; quad(l, P(0.06, H + 0.2), P(0.94, H + 0.2), P(0.94, H + 0.335), P(0.06, H + 0.335)); k.add(k.soup(l), { color: '#FFC878', emit: 0.75, anim: 'window' }) }
    k.add(k.cyl(0.012, 0.02, 0.42, 5), { color: '#c9ccd0', metal: 0.4 }, { y: H + 0.67 }); k.add(k.sphere(0.026, 6, 4), { color: '#ff3a2a', emit: 1, anim: 'beacon' }, { y: H + 1.08 })
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.2; k.lamp(Math.sin(a) * (R + 0.42), 0.32, Math.cos(a) * (R + 0.42), { power: 2.4, reach: 1.05, color: '#FFA550' }); k.lamp(Math.sin(a) * (R + 0.5), H + 0.02, Math.cos(a) * (R + 0.5), { power: 1.1, reach: 0.45, color: '#FFC070' }); k.lamp(Math.sin(a) * 0.72, H + 0.5, Math.cos(a) * 0.72, { power: 0.8, reach: 0.35, color: '#FFC070' }) }
    // podium and the amphitheatre, a closed bud of twelve concrete petals
    k.add(k.box(2.5, 0.2, 1.3, 0.02), tan, { x: 0.35, z: 0.1 }); k.add(k.box(2.62, 0.05, 1.42, 0), pale, { x: 0.35, z: 0.1, y: 0.2 })
    for (let i = 0; i < 15; i++) if (i !== 7) k.window(-0.82 + i * 0.167, 0.03, 0.755, 0.1, 0.13, { emit: 0.6 })
    k.in({ x: 1.12, z: 0.22, y: 0.24 }, () => {
      const n = 12, pr: P2[] = [[0.3, 0], [0.52, 0.2], [0.5, 0.42], [0.3, 0.86], [0.1, 1.18]]
      k.add(k.soup(Array.from({ length: n }, (_, i) => { const l: P3[] = []; for (let j = 0; j < 4; j++) { const P = (t: number, q: number, o: number): P3 => { const a = ((i + t) / n) * 6.28319, [r, y] = pr[q]; return [Math.sin(a) * (r + o), y, Math.cos(a) * (r + o)] }; quad(l, P(0, j, 0), P(0.5, j, 0.05), P(0.5, j + 1, 0.03), P(0, j + 1, 0)); quad(l, P(0.5, j, 0.05), P(1, j, 0), P(1, j + 1, 0), P(0.5, j + 1, 0.03)) } return l }).flat()), pale)
      k.add(k.cone(0.12, 0.16, 12), tan, { y: 1.17 }); for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.7; k.lamp(Math.sin(a) * 0.8, 0.08, Math.cos(a) * 0.8, { power: 1.5, reach: 0.6, color: '#FFB060' }) }
    })
  })

  // ---------- its neighbours, kept lower than life so that the round tower leads
  slab(-1.25, -1.55, 0.62, 0.42, 3.15, '#a9b3bb', { row: 0.11, col: 0.105, lit: 0.6 }) // a tall pale office slab with a slim crown
  k.add(k.box(0.36, 0.22, 0.3, 0), '#a9b3bb', { x: -1.25, z: -1.55, y: 3.15 }); k.add(k.bar([-1.25, 3.35, -1.55], [-1.25, 3.85, -1.55], 0.014, 4), { color: '#c9ccd0', metal: 0.5 })
  // the tapering glass tower of Upper Hill with its tripod mast
  k.in({ x: -2.35, z: -0.75, ry: 0.35 }, () => {
    const h = 2.95, l: P3[] = [], b = 0.36, T = (i: number, y: number): P3 => { const t = y / h, a = (i / 4) * 6.28319 + 0.785, c = 1 - 0.3 * t; return [Math.sin(a) * b * 1.41 * c, y, Math.cos(a) * b * 1.41 * c] }
    for (let i = 0; i < 4; i++) quad(l, T(i, 0), T(i + 1, 0), T(i + 1, h - (i % 2) * 0.25), T(i, h - ((i + 1) % 2) * 0.25)); l.push(T(0, h), T(1, h - 0.25), T(2, h), T(0, h), T(2, h), T(3, h - 0.25)); k.add(k.soup(l), { color: '#4d7890', metal: 0.6, grain: 0.1 })
    const list: P3[][] = []; for (let i = 0; i < 4; i++) for (let r = 0; r < 24; r++) for (let c = 0; c < 4; c++) { if (k.rnd() > 0.55) continue; const y = 0.12 + r * 0.108, A = (t: number, v: number): P3 => { const p = T(i, v), q = T(i + 1, v); return [lerp(p[0], q[0], t) * 1.012, v, lerp(p[2], q[2], t) * 1.012] }; list.push([A((c + 0.12) / 4, y), A((c + 0.88) / 4, y), A((c + 0.88) / 4, y + 0.055), A((c + 0.12) / 4, y + 0.055)]) } panes(list, 0.5)
    for (let i = 0; i < 3; i++) { const a = i * 2.094; k.add(k.bar([Math.sin(a) * 0.2, h - 0.15, Math.cos(a) * 0.2], [0, h + 0.75, 0], 0.012, 3), { color: '#d5dade', metal: 0.4 }) } k.add(k.sphere(0.022, 6, 4), { color: '#ff3a2a', emit: 1, anim: 'beacon' }, { y: h + 0.75 })
    k.lamp(0, 0.2, 0.75, { power: 1.4, reach: 0.8, color: '#9fd0ff' }); k.lamp(0.35, h + 0.05, 0.35, { power: 0.6, reach: 0.4, color: '#cfe6ff' })
  })
  // twin round towers joined by a bridge
  k.in({ x: 2.05, z: -0.95 }, () => { for (const s of [-1, 1]) k.in({ x: s * 0.29 }, () => { k.add(sheet(16, 5, (u, v) => [Math.sin(u * 6.28319) * 0.25, v * 1.95, Math.cos(u * 6.28319) * 0.25]), { color: '#9a5e4a', grain: 0.4 }); k.add(k.lathe([[0.27, 1.9], [0.27, 1.99], [0.12, 2.02], [0.11, 2.18], [0, 2.2]], 16), '#c9a28a'); const list: P3[][] = []; for (let i = 0; i < 16; i++) for (let r = 0; r < 15; r++) if (k.rnd() < 0.6) { const P = (t: number, y: number): P3 => { const a = ((i + t) / 16) * 6.28319; return [Math.sin(a) * 0.256, y, Math.cos(a) * 0.256] }, y = 0.14 + r * 0.117; list.push([P(0.12, y), P(0.88, y), P(0.88, y + 0.06), P(0.12, y + 0.06)]) } panes(list, 0.55) }); k.add(k.box(0.2, 1.6, 0.16, 0), '#7a4a3a', { z: -0.04 }); k.lamp(0, 0.25, 0.6, { power: 1.5, reach: 0.8 }) })
  slab(0.98, -1.75, 0.6, 0.45, 2.55, '#b8a78e', { row: 0.12, lit: 0.5 }); slab(1.32, -1.65, 0.3, 0.4, 2.15, '#a5947c', { row: 0.12, lit: 0.5 })
  slab(-0.62, -2.1, 0.55, 0.42, 2.25, '#8fa0ab', { lit: 0.6, bands: true, metal: 0.3 }); slab(2.75, -1.55, 0.42, 0.42, 1.75, '#8b98a6', { lit: 0.55, bands: true, metal: 0.4 })
  slab(-1.75, -0.25, 0.46, 0.4, 1.3, '#c2a887', { lit: 0.5 }); slab(-3.05, -0.35, 0.44, 0.4, 1.05, '#b08f70', { lit: 0.5 }); slab(1.75, 0.1, 0.46, 0.36, 0.72, '#c9b08d', { lit: 0.6 }); slab(2.85, -0.35, 0.5, 0.36, 0.95, '#a8b0a2', { lit: 0.5 }); slab(-2.75, -1.75, 0.5, 0.4, 1.6, '#a7927c', { lit: 0.5 }); slab(0.3, -2.8, 0.7, 0.4, 1.5, '#9a9184', { lit: 0.5 })
  k.in({ x: -1.95, z: -1.15 }, () => { slab(0, 0, 0.42, 0.42, 1.7, '#c7bba6', { lit: 0.45 }); k.add(k.frustum(0.44, 0.44, 0.02, 0.02, 0.36), { color: '#6d8f8a', metal: 0.5, grain: 0.2 }, { y: 1.7 }) })
  // the clock tower of Parliament, just across the road
  k.in({ x: -1.12, z: 0.28 }, () => {
    k.add(k.box(0.2, 1.1, 0.2, 0.01), { color: '#cdb793', grain: 0.6 }); k.add(k.box(0.25, 0.04, 0.25, 0), '#dccaa8', { y: 1.08 }); k.add(k.frustum(0.24, 0.24, 0.02, 0.02, 0.2), { color: '#6f4a38', grain: 0.6 }, { y: 1.12 }); k.add(k.box(1.0, 0.24, 0.3, 0), { color: '#cdb793', grain: 0.6 }, { x: -0.1, z: -0.05 })
    for (const ry of [0, Math.PI / 2, -Math.PI / 2]) k.in({ ry }, () => k.add(k.at(new THREE.CircleGeometry(0.07, 14), { z: 0.106, y: 0.94 }), { color: '#FFE3B8', emit: 0.8 })); for (const x of [-0.5, -0.36, -0.22, 0.2, 0.34]) k.window(x, 0.05, 0.105, 0.07, 0.11, { emit: 0.55 }); k.lamp(0, 0.35, 0.42, { power: 1.2, reach: 0.6 })
  })
  for (let i = 0; i < 46; i++) { const x = k.rnd(-3.6, 3.6), z = k.rnd(-2.9, 0.62), h = k.rnd(0.12, 0.34); if (Math.hypot(x, z) > 3.7 || (Math.abs(x - 0.3) < 1.5 && z > -1.1)) continue; k.in({ x, z, ry: k.rnd(-0.2, 0.2) }, () => { const w = k.rnd(0.16, 0.28); k.add(k.box(w, h, w, 0), { color: k.pick(['#b59a7a', '#9d8570', '#c3ad8d', '#8a8f8c']), grain: 0.3 }); const list: P3[][] = []; for (let r = 0; r < Math.floor(h / 0.1); r++) for (const a of [-0.36, 0.06]) if (k.rnd() < 0.8) list.push([[a * w, 0.03 + r * 0.1, w / 2 + 0.006], [(a + 0.3) * w, 0.03 + r * 0.1, w / 2 + 0.006], [(a + 0.3) * w, 0.085 + r * 0.1, w / 2 + 0.006], [a * w, 0.085 + r * 0.1, w / 2 + 0.006]]); panes(list, 0.6) }); if (i % 4 === 0) k.lamp(x, 0.2, z + 0.25, { power: 0.7, reach: 0.45 }) }

  // ---------- the raised expressway with its evening traffic
  const road = (t: number): P3 => [lerp(-3.75, 3.75, t), 0.3 + 0.1 * Math.sin(t * Math.PI), 0.98 + 0.2 * Math.sin(t * 5.2 + 0.4)]
  k.add(sheet(26, 3, (u, v) => { const p = road(u), q = [[-0.13, 0.03], [-0.13, 0], [0.13, 0], [0.13, 0.03]][Math.round(v * 3)]; return [p[0], p[1] + q[1], p[2] + q[0]] }), { color: '#6d6a66', grain: 0.4 }); k.add(sheet(26, 1, (u, v) => { const p = road(u); return [p[0], p[1] - v * 0.05, p[2] + 0.132] }), { color: '#a49c90', grain: 0.4 })
  for (let i = 0; i < 12; i++) { const p = road((i + 0.5) / 12); k.add(k.cyl(0.07, 0.035, p[1] - 0.02, 5, true), '#8b857b', { x: p[0], z: p[2] }) }
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, p = road(k.rnd(0.03, 0.97)); k.add(k.box(0.05, 0.022, 0.035, 0), { color: k.pick(['#3c4a5a', '#a33b2e', '#c9c4b8', '#2f5f4c']), metal: 0.3 }, { x: p[0], y: p[1] + 0.004, z: p[2] + s * 0.06 }); k.add(k.box(0.014, 0.014, 0.036, 0), { color: s > 0 ? '#FFE9C0' : '#FF4030', emit: 0.95 }, { x: p[0] + 0.03, y: p[1] + 0.008, z: p[2] + s * 0.06 }) }
  for (let i = 0; i < 9; i++) { const p = road((i + 0.5) / 9); k.add(k.bar([p[0], p[1], p[2] - 0.14], [p[0], p[1] + 0.3, p[2] - 0.12], 0.008, 3), '#4a4d52'); k.add(k.box(0.05, 0.016, 0.03, 0), { color: '#FFC98A', emit: 1 }, { x: p[0], y: p[1] + 0.3, z: p[2] - 0.1 }); k.lamp(p[0], p[1] + 0.24, p[2], { power: 0.8, reach: 0.5, color: '#FFB765' }) }

  // ---------- the grassland: umbrella acacias, a pair of giraffes, a waterhole that catches the city lights
  const acacia = (x: number, z: number, h: number, R: number) => k.in({ x, z, y: height(x, z) - 0.02, ry: k.rnd(6.28) }, () => {
    const bark = { color: '#6b5637', grain: 0.9 }, f = h * 0.34; k.add(k.tube([[0, 0, 0], [0.03 * h, f * 0.6, 0], [0, f, 0.02]], 0.04 * h, 5, true, 3), bark)
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + k.rnd(0.5), r = R * k.rnd(0.45, 0.8); k.add(k.tube([[0, f * 0.92, 0], [Math.cos(a) * r * 0.42, h * 0.62, Math.sin(a) * r * 0.42], [Math.cos(a) * r, h * 0.9, Math.sin(a) * r]], 0.018 * h, 3, true, 3), bark) }
    for (let i = 0; i < 13; i++) { const q = Math.sqrt((i + 0.2) / 13), a = i * 2.4; k.add(lump(k, R * k.rnd(0.27, 0.36), 0.22, 0.6, 7, 4), { color: k.pick(['#4d6b30', '#5d7a38', '#3f5e2e']), grain: 1, anim: 'sway' }, { x: Math.cos(a) * R * q, z: Math.sin(a) * R * q, y: h * (0.97 - 0.07 * q) + k.rnd(-0.025, 0.025) }) }
  })
  acacia(-1.75, 1.95, 1.35, 0.85); acacia(2.15, 2.2, 1.05, 0.68); acacia(-2.95, 1.45, 0.85, 0.52); acacia(3.1, 1.35, 0.8, 0.5); acacia(1.95, 3.15, 0.55, 0.38); acacia(1.15, 1.45, 0.55, 0.36)
  const giraffe = (x: number, z: number, ry: number, s: number, bow = 0) => k.in({ x, z, ry, s, y: height(x, z) - 0.01 }, () => {
    const c = { color: '#d3a262', grain: 0.4 }, dark = { color: '#8a5528', grain: 0.4 }, coatm = { color: '#ffffff', grain: 0.3, vary: 0 }, patch = ([X, Y, Z]: P3) => (k.noise(X * 21 + 3, Y * 21, Z * 21) > -0.12 ? '#93592a' : '#e0b878')
    k.add(sheet(12, 9, (u, v) => { const a = -u * 6.28319, t = v * 2 - 1, r = 0.082 * Math.sqrt(Math.max(0, 1 - t * t)) ** 0.7; return [t * 0.15, 0.42 + 0.045 * t + Math.sin(a) * r, Math.cos(a) * r * 0.75] }, patch), coatm)
    for (const [lx, lz] of [[-0.11, 0.035], [-0.11, -0.035], [0.1, 0.035], [0.1, -0.035]]) k.add(k.tube([[lx, 0, lz], [lx + 0.012, 0.2, lz], [lx, 0.4, lz]], 0.014, 4, true, 3), c)
    const H: P3 = [0.27 + bow * 0.12, 1.02 - bow * 0.24, 0]
    k.add(sheet(7, 10, (u, v) => { const a = -u * 6.28319, r = lerp(0.052, 0.021, Math.pow(v, 0.7)), x = lerp(0.1, H[0], Math.pow(v, 1.25)), y = lerp(0.42, H[1], v); return [x + Math.cos(a) * r, y + 0.25 * r * Math.cos(a), Math.sin(a) * r * 0.8] }, patch), coatm); k.add(k.bar([0.1, 0.52, 0], [H[0] - 0.03, H[1] + 0.01, 0], 0.01, 3), dark)
    k.add(lump(k, 0.04, 0.8, 0.1, 6, 4), c, { x: H[0] + 0.015, y: H[1] + 0.01 }); k.add(k.bar([H[0] + 0.02, H[1], 0], [H[0] + 0.1, H[1] - 0.045, 0], 0.02, 5), c); for (const q of [-1, 1]) k.add(k.bar([H[0], H[1] + 0.03, q * 0.015], [H[0] - 0.01, H[1] + 0.085, q * 0.02], 0.006, 3), dark); k.add(k.bar([-0.14, 0.42, 0], [-0.175, 0.25, 0], 0.007, 3), dark)
  })
  giraffe(-1.02, 2.35, 0.25, 1.3); giraffe(-0.95, 3.0, 0.1, 1.0, 1)
  k.lamp(-0.55, 0.35, 3.3, { power: 1.5, reach: 0.8, color: '#FFB768' }); k.lamp(-1.2, 0.3, 2.95, { power: 1.0, reach: 0.6, color: '#FFB768' })
  for (let i = 0; i < 60; i++) { const x = k.rnd(-3.4, 3.4), z = k.rnd(1.35, 3.75); if (Math.hypot(x, z) > 3.9 || pool(x, z) < 1.1) continue; const l: P3[] = []; for (let j = 0; j < 4; j++) { const a = k.rnd(6.28), r = k.rnd(0.03, 0.07), h = k.rnd(0.06, 0.13); l.push([Math.cos(a) * 0.012, 0, Math.sin(a) * 0.012], [-Math.cos(a) * 0.012, 0, -Math.sin(a) * 0.012], [Math.sin(a) * r, h, Math.cos(a) * r]) } k.add(k.soup(l), { color: k.pick(['#a5883f', '#8c7a3a', '#6f7a3a']), grain: 0.3, anim: 'sway' }, { x, z, y: height(x, z) - 0.01 }) }
  // savanna thicket: croton and acacia scrub in clumps, dry grass between them, reeds round the water, gardens along the road
  const wild = { leaf: ['#5c6f35', '#74803f', '#48602f', '#8f8a45'] }, ez = (x: number, z: number) => smooth(1, 0.8, Math.hypot(x, z) / 4.5)
  k.foliage(420, () => { const x = k.rnd(-3.8, 3.8), z = k.rnd(1.35, 3.95), n = k.noise(x * 1.9 + 5, z * 1.9); return Math.hypot(x, z) > 4 || pool(x, z) < 1.3 || n < 0.02 || (Math.abs(x + 0.9) < 0.42 && Math.abs(z - 2.7) < 0.6) ? null : [x, z, height(x, z) * ez(x, z) - 0.01, k.rnd(0.1, 0.2) + 0.12 * Math.max(0, n)] }, { ...wild, kinds: ['bush', 'tuft', 'tuft', 'fern', 'tree'] })
  k.foliage(64, i => { const a = (i / 64) * 6.283, r = POOL[2] * k.rnd(1.02, 1.16) * (1 - 0.1 * k.noise(Math.cos(a) * 2, Math.sin(a) * 2)); return k.noise(a * 2.4, 4) < -0.2 ? null : [POOL[0] + Math.cos(a) * r * 1.35, POOL[1] + Math.sin(a) * r, 0.03, k.rnd(0.13, 0.24)] }, { kinds: ['tuft', 'tuft', 'fern', 'bush'], leaf: ['#5f7a3a', '#7f8a48', '#4a6a35'] })
  k.foliage(90, () => { const x = k.rnd(-3.4, 3.4), z = 0.98 + 0.2 * Math.sin(((x + 3.75) / 7.5) * 5.2 + 0.4) + k.pick([-0.32, 0.3]) + k.rnd(-0.08, 0.08); return k.noise(x * 3, z) < -0.1 ? null : [x, z, 0.04, k.rnd(0.12, 0.24)] }, { kinds: ['bush', 'flower', 'tree'], leaf: ['#3f6a38', '#527a3f'], blossom: ['#b86ad0', '#e0567a', '#f0b04a'] })
  for (const [x, z] of [[-1.6, 2.5], [1.75, 2.75], [2.5, 1.75], [-2.5, 2.0]]) k.lamp(x, 0.22, z, { power: 0.9, reach: 0.75, color: '#FFA850' })
  // what the waterhole mirrors: four dim lights under the floor, below the brightest towers
  for (const [x, z, c] of [[0.05, -0.35, '#a8702f'], [1.3, -0.9, '#2e1d0c'], [-1.2, -1.5, '#1c2836'], [-0.05, -0.5, '#3a240e']] as [number, number, string][]) k.lamp(x, -1.7, z, { power: 3.6, reach: 1.4, color: c })
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-3.2, 3.2), 0.18, k.rnd(1.3, 3.2), k.rnd(0.45, 0.8), 0.14, '#c9b99a')
  for (let i = 0; i < 7; i++) k.mist(-3 + i, k.rnd(0.3, 0.7), -2.4, k.rnd(0.8, 1.1), 0.24, '#d8a878')
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.18) }
}
