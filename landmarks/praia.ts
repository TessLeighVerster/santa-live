import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Praia, on Santiago, looking west: the flat-topped Plateau with its old pastel houses, the sea, and Pico do Fogo standing on the horizon.
// Fogo is a broad shield; its caldera wall (the Bordeira) is broken open to the east, towards us, and the young cone rises out of the gap. No eruption is going on, only a wisp of steam.
export const meta = { viewFrom: 90, height: 3.4, radius: 4.5 }
export const bakeOptions = { fine: 0.32, coarse: 1.5 }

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
/** A palm with few points. */
function palm(k: Kit, x: number, z: number, y: number, s: number, fronds = 9) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const bend = k.rnd(0.1, 0.3); k.add(k.tube([[0, 0, 0], [bend * 0.25, 0.7, 0], [bend, 1.5, 0]], 0.04, 5, true, 4), { color: '#6b553e', grain: 0.9 })
    for (let i = 0; i < fronds; i++) {
      const a = (i / fronds) * 6.283 + k.rnd(0.4), d = k.rnd(0.55, 0.8), l = k.rnd(0.1, 0.36), c = Math.cos(a), n = Math.sin(a)
      k.add(sheet(2, 4, (u, v) => { const w = 0.11 * Math.sin(Math.PI * (0.1 + 0.88 * v)) * (u - 0.5) * 2, r = d * v; return [bend + c * r - n * w, 1.5 + l * Math.sin(v * 2.2) - 0.55 * v * v * d - Math.abs(w) * 0.6, n * r + c * w] }), { color: k.pick(['#2f6b3a', '#3b7d41', '#285c38']), anim: 'sway', grain: 0.3 })
    }
  })
}
/** Flat sea with a narrow dipping rim; few triangles. */
function seaDisc(R = 4.4, y = 0.045, seg = 30) {
  const d = [0.0001, 0.45, 0.8, 0.94, 1], h = [y, y, y, y - 0.015, -0.07]
  return sheet(seg, 4, (u, v) => { const i = Math.round(v * 4), a = u * 6.28319; return [Math.cos(a) * d[i] * R, h[i], Math.sin(a) * d[i] * R] })
}

export function build(k: Kit) {
  // inside this space +z is east, towards the viewer, and +x is north
  k.in({ ry: Math.PI / 2 }, () => praia(k))
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.17) }
}

function praia(k: Kit) {
  const TAU = 6.28319, FX = 0.25, FZ = -1.75, SX = 1.22
  // ---------- ground and sea
  const land = (x: number, z: number) => smooth(1.06, 0.93, Math.hypot((x + 0.05) / 2.95, (z - 1.95) / 1.5) + 0.07 * k.noise(x * 1.6, z * 1.6))
  const low = (x: number, z: number) => lerp(-0.12, 0.11 + 0.05 * k.noise(x * 1.5, z * 1.5) + 0.16 * smooth(1.7, 2.6, Math.abs(x + 0.05)) * smooth(3.1, 2.2, z), land(x, z))
  k.island({ rings: 24, height: low, grain: 0.85, moss: 0.05, color: (x, z, y) => mix('#c4a06a', mix('#8a6d49', '#6d7244', 0.5 + 0.7 * k.noise(x * 2, z * 2)), smooth(0.09, 0.16, y)) })
  k.water(seaDisc(), { color: '#0c3f58', foam: 0.08 })

  // ---------- Fogo
  const fogo = (x: number, z: number) => {
    const dx = (x - FX) / SX, dz = z - FZ, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx), c = Math.cos(a), n = Math.sin(a), rib = Math.abs(k.noise(c * 6, n * 6, r)), fine = Math.abs(k.noise(c * 15, n * 15, r * 2))
    const gap = smooth(0.35, 0.95, n), rim = 1.86 + 0.1 * k.noise(c * 3, n * 3, 2) - 0.62 * gap, s = Math.max(0, (r - 1.4) / 1.12)
    const shield = rim * Math.max(0, 1 - s) ** 1.35 - (rib * 0.24 + fine * 0.1) * smooth(0, 0.2, s) * smooth(1, 0.6, s), floor = lerp(1.18, 1.05, gap), bowl = lerp(floor, shield, smooth(1.24, 1.4, r + 0.05 * k.noise(c * 8, n * 8)))
    const q = Math.min(1, r / 1.22), cone = 1.02 + 2.3 * (1 - q) ** 1.16 - 9 * smooth(0.96, 1, q) - (0.09 * rib + 0.07 * fine) * smooth(0.1, 0.4, q) * smooth(1, 0.7, q) - 0.15 * smooth(0.1, 0.03, r) + 0.03 * k.noise(c * 2, n * 2, 9)
    return Math.max(bowl, Math.min(cone, 3.08 - 0.2 * smooth(0.17, 0.05, r) + 0.06 * c))
  }
  k.add(sheet(110, 32, (u, v) => { const a = u * TAU, r = v < 0.66 ? 1.5 * Math.max(0.002, v / 0.66) : lerp(1.5, 2.56, (v - 0.66) / 0.34), x = FX + Math.cos(a) * r * SX, z = FZ + Math.sin(a) * r; return [x, Math.max(-0.1, fogo(x, z) - 0.04), z] }, ([x, y, z]) => {
    const m = k.noise(x * 6, z * 6, y * 5), n = k.noise(x * 2.2, y * 3, z * 2.2), r = Math.hypot((x - FX) / SX, z - FZ)
    let c = mix('#5f5450', '#75615a', 0.5 + 0.5 * m); c = mix(c, '#8a4f3a', smooth(0.05, 0.5, n) * smooth(1.2, 2.2, y) * 0.8); c = mix(c, '#a5764c', smooth(2.6, 3.0, y + 0.12 * m)); return r > 1.36 ? mix(c, '#55603a', smooth(1.3, 0.35, y + 0.3 * n) * 0.75) : c
  }), { color: '#ffffff', grain: 0.95, moss: 0, vary: 0 })
  for (const [dx, dz, y, p, r] of [[-2.0, 1.45, 0.5, 1.6, 0.85], [-0.8, 2.2, 0.5, 1.6, 0.85], [0.6, 2.25, 0.5, 1.6, 0.85], [1.95, 1.5, 0.5, 1.6, 0.85], [-0.85, 1.25, 1.55, 1.5, 0.75], [0.05, 1.5, 1.6, 1.8, 0.9], [0.95, 1.15, 1.55, 1.4, 0.7]] as number[][]) k.lamp(FX + dx, y, FZ + dz, { power: p, reach: r, color: '#FF9148' })
  // the vineyard village inside the caldera
  for (let i = 0; i < 12; i++) { const x = FX + k.rnd(-0.6, 0.65), z = FZ + k.rnd(1.2, 1.4), y = fogo(x, z) - 0.05; k.add(k.box(0.05, 0.05, 0.05, 0), '#a58c74', { x, y, z }); k.window(x, y + 0.012, z + 0.018, 0.026, 0.026, { emit: 0.9 }) }

  // ---------- the Plateau: a table of brown rock with a town on it
  const PX = -0.15, PZ = 1.75, T = 0.92, edge = (a: number) => { const c = Math.cos(a), n = Math.sin(a); return 1 / Math.hypot(c / 1.95, n / 0.98) * (1 + 0.07 * k.noise(c * 2.5, n * 2.5, 4) + 0.035 * k.noise(c * 9, n * 9, 2)) }
  k.add(sheet(84, 7, (u, v) => { const a = u * TAU, i = Math.round(v * 7), R = edge(a), [q, y] = ([[0, T + 0.02], [-0.42, T + 0.015], [-0.05, T], [0.02, T - 0.07], [0.07, 0.62], [0.15, 0.34], [0.3, 0.16], [0.42, 0.02]] as P2[])[i], w = i > 3 ? 0.09 * k.noise(Math.cos(a) * 7, Math.sin(a) * 7, i) : 0, r = i === 0 ? 0.001 : R + q + w; return [PX + Math.cos(a) * r, y, PZ + Math.sin(a) * r] }, ([x, y, z], _, v) => v < 0.35 ? mix('#a08a68', '#7c7a4e', 0.5 + 0.7 * k.noise(x * 3, z * 3)) : mix(mix('#7d5a40', '#a67c55', 0.5 + 0.5 * Math.sin(y * 22 + 2 * k.noise(x * 3, z * 3))), '#6d7244', smooth(0.45, 0.15, y))), { color: '#ffffff', grain: 1, moss: 0.05, vary: 0 })
  const PASTEL = ['#e2b04c', '#d98a72', '#8fb6c4', '#e6d6b4', '#a9c08a', '#d8a0a0', '#cf7f4a', '#7fa8b8', '#efe0c0'], used: P3[] = []
  const quad = (l: P3[], x: number, y: number, z: number, w: number, h: number) => { l.push([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]) }
  const house = (x: number, y: number, z: number, w: number, d: number, h: number, ry: number, tiled: boolean) => k.in({ x, y, z, ry }, () => {
    k.add(k.box(w, h, d, 0), { color: k.pick(PASTEL), grain: 0.35 }); if (tiled) k.add(k.frustum(w * 1.12, d * 1.14, w * 0.62, 0.01, h * 0.42), { color: k.pick(['#a4492c', '#b3573a', '#934227']), grain: 0.7 }, { y: h }); else k.add(k.box(w * 1.02, 0.03, d * 1.02, 0), { color: '#b8a88e', grain: 0.4 }, { y: h })
    const n = Math.max(2, Math.round(w / 0.13)), fl = h > 0.3 ? 2 : 1, lit: P3[] = [], dark: P3[] = [], frame: P3[] = []
    for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * w, Y = 0.03 + f * h * 0.47, H = (h / fl) * 0.56; quad(frame, X, Y - 0.008, d / 2 + 0.004, w / n * 0.62, H + 0.022); quad(k.rnd() < 0.72 ? lit : dark, X, Y, d / 2 + 0.008, w / n * 0.42, H) }
    k.add(k.soup(frame), '#e8dfca'); if (lit.length) k.add(k.soup(lit), { color: k.pick(['#FFB24A', '#FFC878', '#FFD9A0']), emit: k.rnd(0.4, 0.7), anim: 'window' }); if (dark.length) k.add(k.soup(dark), '#3a4a4c')
  })
  for (const [z, y] of [[0.98, 0], [1.42, 0], [1.88, 0], [2.36, 0]] as P2[]) { let x = -1.95 + k.rnd(0.12); while (x < 1.75) { const w = k.rnd(0.24, 0.42), X = x + w / 2, a = Math.atan2(z - PZ, X - PX), room = edge(a) - Math.hypot(X - PX, z - PZ); if (room > 0.2 && !(Math.abs(X - 0.1) < 0.62 && z > 1.7)) { const h = k.rnd() < 0.45 ? k.rnd(0.32, 0.4) : k.rnd(0.18, 0.24); house(X, T + y, z + k.rnd(-0.03, 0.03), w, 0.24, h, k.rnd(-0.05, 0.05), k.rnd() < 0.8); used.push([X, 0, z]) } x += w + k.rnd(0.02, 0.06) } }
  for (const [x, z] of [[-1.55, 1.68], [-0.95, 1.67], [-0.55, 1.2], [0.5, 1.2], [1.05, 1.66], [-1.2, 2.13], [-0.75, 2.62], [1.05, 2.15], [0.1, 2.62], [0.8, 2.56]]) k.lamp(x, T + 0.16, z, { power: 1.0, reach: 0.5, color: '#FFB055' })
  // the square: the old church, a bandstand where someone is playing, lights strung between the palms
  k.in({ x: 0.1, y: T, z: 1.72 }, () => {
    const w = { color: '#e0d6c0', grain: 0.35 }; k.add(k.box(0.44, 0.44, 0.5, 0), w, { z: -0.12 }); k.add(k.gable(0.56, 0.17, 0.5), { color: '#a4492c', grain: 0.7 }, { y: 0.44, z: -0.12, ry: Math.PI / 2 }); k.add(k.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.05], [0.09, 0.13], [0, 0.2], [-0.09, 0.13], [-0.2, 0.05]], 0.03), w, { y: 0.44, z: 0.13 })
    for (const s of [-1, 1]) { k.add(k.box(0.16, 0.62, 0.16, 0), w, { x: s * 0.27, z: 0.06 }); k.add(k.frustum(0.18, 0.18, 0.02, 0.02, 0.14), { color: '#a4492c', grain: 0.6 }, { x: s * 0.27, y: 0.62, z: 0.06 }); k.add(k.extrude(k.archPoints(0, 0, 0.07, 0.11, 4), 0.01), { color: '#FFC878', emit: 0.6 }, { x: s * 0.27, y: 0.46, z: 0.143 }) }
    k.add(k.extrude(k.archPoints(0, 0, 0.12, 0.22, 5), 0.01), { color: '#FFB24A', emit: 0.7, anim: 'flicker' }, { z: 0.134 }); k.add(k.at(new THREE.CircleGeometry(0.04, 10), { z: 0.137, y: 0.34 }), { color: '#FFD9A0', emit: 0.6 }); for (const s of [-1, 1]) k.lamp(s * 0.22, 0.08, 0.34, { power: 1.2, reach: 0.55, color: '#FFC070' })
  })
  k.in({ x: 0.1, y: T, z: 2.34 }, () => {
    k.add(k.cyl(0.17, 0.18, 0.05, 8), '#b39a78'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; k.add(k.bar([Math.cos(a) * 0.145, 0.05, Math.sin(a) * 0.145], [Math.cos(a) * 0.145, 0.27, Math.sin(a) * 0.145], 0.008, 4), '#e0d6c0') } k.add(k.cone(0.2, 0.1, 8), { color: '#3f7a72', grain: 0.4 }, { y: 0.27 }); k.lamp(0, 0.22, 0.05, { power: 1.3, reach: 0.55 })
    k.figure(-0.05, 0.02, { y: 0.05, s: 0.85, ry: 0.2, coat: '#d8d2c4', arms: 'forward' }); k.figure(0.06, 0, { y: 0.05, s: 0.85, ry: -0.2, coat: '#b23a48', skirt: true }); for (const [x, z, c] of [[-0.3, 0.2, '#2f6690'], [-0.22, 0.26, '#e09f3e'], [0.3, 0.2, '#3a7d5c'], [0.37, 0.14, '#7a4b8c']] as [number, number, string][]) k.figure(x, z, { s: 0.85, ry: 3.4 + x, coat: c })
    for (const [a, b] of [[[-0.52, 0.42, 0.05], [0, 0.4, 0]], [[0, 0.4, 0], [0.52, 0.42, 0.05]]] as [P3, P3][]) k.string(a, b, 6, { colors: ['#FFD27A', '#FF6A4A', '#7FE0A0'], sag: 0.05, size: 0.016, power: 0.3 })
  })
  for (const [x, z, s] of [[-0.44, 2.38, 0.44], [0.64, 2.38, 0.42], [-1.72, 1.2, 0.34], [1.5, 1.5, 0.36]] as P3[]) palm(k, x, z, T, s, 8)
  // the road that climbs the front of the rock, with its lamps
  const road = (t: number): P3 => { const a = lerp(2.55, 1.12, t), r = edge(a) + lerp(0.42, 0.0, t ** 0.8); return [PX + Math.cos(a) * r, lerp(0.16, T + 0.005, t), PZ + Math.sin(a) * r] }
  k.add(sheet(22, 1, (u, v) => { const p = road(u), a = lerp(2.55, 1.12, u), q = (v - 0.5) * 0.17; return [p[0] - Math.cos(a) * q, p[1] + 0.02, p[2] - Math.sin(a) * q] }), { color: '#94826a', grain: 0.5 }); k.add(sheet(22, 1, (u, v) => { const p = road(u), a = lerp(2.55, 1.12, u); return [p[0] + Math.cos(a) * 0.085, p[1] + 0.06 - v * 0.2, p[2] + Math.sin(a) * 0.085] }), { color: '#b89a72', grain: 0.8 })
  for (let i = 0; i < 6; i++) { const p = road(0.08 + i * 0.165); k.lantern(p[0], p[2] + 0.02, { y: p[1], h: 0.17, power: 0.7 }) }

  // ---------- the lower town, the beach and the boats
  for (let i = 0; i < 60; i++) { const s = k.rnd() < 0.5 ? -1 : 1, x = -0.05 + s * k.rnd(1.3, 2.75), z = k.rnd(0.9, 3.1), a = Math.atan2(z - PZ, x - PX); if (land(x, z) < 0.98 || Math.hypot(x - PX, z - PZ) < edge(a) + 0.42 || used.some(p => p[1] > 0 && Math.hypot(p[0] - x, p[2] - z) < 0.3)) continue; used.push([x, 1, z]); house(x, low(x, z) - 0.02, z, k.rnd(0.18, 0.28), 0.2, k.rnd(0.13, 0.3), k.rnd(-0.25, 0.25), k.rnd() < 0.3); if (k.rnd() < 0.55) k.lamp(x, low(x, z) + 0.12, z + 0.24, { power: 0.8, reach: 0.4 }) }
  for (const [x, z, s] of [[-2.45, 2.2, 0.5], [2.4, 2.35, 0.5], [-0.75, 3.1, 0.44], [0.95, 3.08, 0.48], [1.35, 2.98, 0.4], [-1.55, 2.92, 0.42]] as P3[]) palm(k, x, z, low(x, z) - 0.02, s, 8)
  for (const x of [-1.15, -0.35, 0.4, 1.7]) k.lantern(x, 3.02 - 0.1 * x * x * 0.3, { y: low(x, 3.0), h: 0.24, power: 0.55 })
  k.foliage(150, () => { const a = k.rnd(0.25, 2.95), R = edge(a), q = k.rnd(0.06, 0.62), r = R + q, x = PX + Math.cos(a) * r, z = PZ + Math.sin(a) * r, y = q < 0.42 ? lerp(T - 0.12, 0.1, smooth(0.04, 0.36, q)) : low(x, z), t = (2.55 - a) / 1.43; return k.noise(x * 2.3 + 4, z * 2.3) < 0 || (t > 0 && t < 1.05 && Math.abs(q - lerp(0.42, 0, t ** 0.8)) < 0.16) || land(x, z) < 0.9 ? null : [x, z, y - 0.03, k.rnd(0.1, 0.19)] }, { kinds: ['bush', 'tuft', 'bush', 'fern'], leaf: ['#6d7a44', '#4f6c3c', '#87864c'] })
  k.foliage(46, () => { const a = k.rnd(0.3, 2.9), r = edge(a) - k.rnd(0.03, 0.12), x = PX + Math.cos(a) * r, z = PZ + Math.sin(a) * r; return Math.abs(x - 0.35) < 0.4 || k.noise(x * 3, z * 3 + 5) < -0.1 ? null : [x, z, T - 0.01, k.rnd(0.12, 0.2)] }, { kinds: ['flower', 'bush', 'flower'], leaf: ['#4f6c3c', '#3f6a3c'], blossom: ['#d8468a', '#e0603a', '#c84fb0'] })
  const boat = (x: number, z: number, ry: number, s: number, c: string, y = 0.02, lit = true) => k.in({ x, z, ry, s, y }, () => {
    const hull = (u: number, v: number): P3 => { const t = 1 - u * 2, w = 0.14 * (1 - Math.abs(t) ** 2.4), a = (v - 0.5) * 2; return [t * 0.42, 0.02 + 0.13 * Math.abs(a) ** 1.6 + 0.08 * Math.abs(t) ** 4, a * w] }
    k.add(sheet(10, 4, hull), { color: c, grain: 0.3 }); for (const q of [-1, 1]) k.add(sheet(10, 1, (u, v) => { const p = hull(q > 0 ? u : 1 - u, q > 0 ? 1 : 0); return [p[0], p[1] - (1 - v) * 0.04 + 0.006, p[2] + q * 0.006] }), '#e8dfca'); if (lit) { k.add(k.bar([0.24, 0.06, 0], [0.24, 0.34, 0], 0.009, 3), '#6b4d32'); k.add(k.box(0.05, 0.065, 0.05, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x: 0.24, y: 0.3 }); k.lamp(0.2, 0.34, 0.03, { power: 0.9, reach: 0.55 }) }
  })
  boat(-0.95, 3.72, 0.3, 0.8, '#2f7f9a'); boat(0.75, 3.8, -0.25, 0.85, '#c9402f'); boat(0.05, 3.4, 0.9, 0.62, '#e0a030', 0.05, false); boat(-0.35, 3.36, 1.1, 0.6, '#3a8a5c', 0.05, false); boat(2.35, 0.1, 0.2, 0.7, '#c9402f'); boat(-2.5, 0.0, -0.15, 0.7, '#2f7f9a'); boat(1.95, 3.35, 0.5, 0.7, '#3a8a5c')
  // what the sea mirrors: the town in front, the mountain's warm foot behind
  for (const [x, z, c] of [[0.1, 1.6, '#8a5626'], [-1.3, 1.6, '#5e3a18'], [0.25, -1.4, '#6a3818'], [1.5, 1.7, '#5e3a18']] as [number, number, string][]) k.lamp(x, -1.8, z, { power: 3.4, reach: 1.4, color: c })
  // haze on the horizon at the foot of Fogo, and steam at the top
  for (let i = 0; i < 13; i++) { const a = lerp(-0.35, 3.5, i / 12); k.mist(FX + Math.cos(a) * 2.5, 0.42 + k.rnd(-0.1, 0.12), FZ + Math.sin(a) * 2.0, k.rnd(0.5, 0.75), 0.34, '#a8c6da') }
  for (let i = 0; i < 6; i++) k.mist(FX - 2.0 + i * 0.82, 1.7 + k.rnd(-0.15, 0.15), FZ + 1.2 - 0.3 * Math.abs(i - 2.5), k.rnd(0.35, 0.5), 0.26, '#bcd2e0')
  for (const [x, y, s, a] of [[0.05, 3.2, 0.22, 0.4], [0.2, 3.4, 0.3, 0.3], [0.45, 3.6, 0.4, 0.2], [0.8, 3.76, 0.5, 0.12]] as number[][]) k.mist(FX + x, y, FZ, s, a, '#e8c8b0')
}
