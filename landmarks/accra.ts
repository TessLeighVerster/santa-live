import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The Black Star Gate, Accra. The coast road runs through it, so its long faces look roughly west and east; the sea is to the south, on the right.
// Two broad stone piers, two slim pillars, three openings, a deep cornice, and a black star on each side of the white crown. Behind it, by the sea, the Independence Arch.
export const meta = { viewFrom: 276, height: 4.0, radius: 4.5 }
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
function palm(k: Kit, x: number, z: number, y: number, s: number, fronds = 9, bulbs: string[] = []) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const bend = k.rnd(0.1, 0.3); k.add(k.tube([[0, 0, 0], [bend * 0.25, 0.7, 0], [bend, 1.5, 0]], 0.04, 5, true, 4), { color: '#6b553e', grain: 0.9 })
    if (bulbs.length) { const l: P3[][] = bulbs.map(() => []); for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 13, a = i * 1.9, c = [bend * t ** 1.8 + Math.cos(a) * 0.06, 0.1 + 1.4 * t, Math.sin(a) * 0.06], g = 0.026, P = (X: number, Y: number, Z: number): P3 => [c[0] + X * g, c[1] + Y * g, c[2] + Z * g]; for (const [X, Z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) l[i % bulbs.length].push(P(X, 0, 0), P(0, 1, 0), P(0, 0, Z), P(X, 0, 0), P(0, 0, Z), P(0, -1, 0)) } l.forEach((q, i) => k.add(k.soup(q), { color: bulbs[i], emit: 0.95, anim: 'twinkle' })); k.lamp(0.1, 0.5, 0.2, { power: 0.6, reach: 0.45, color: bulbs[0] }) }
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
  // inside this space +z is the west face (compass 255) and +x is towards the sea
  k.in({ ry: -1.309 }, () => square(k))
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.18) }
}

function square(k: Kit) {
  const TAU = 6.28319, STONE = ['#c9b795', '#d2c1a0', '#bfac8a', '#cdbb9b', '#b9a683']
  const coast = (x: number, z: number) => smooth(3.05, 2.75, x - 1.0 * smooth(0.0, -0.7, z) + 0.18 * Math.sin(z * 1.4) + 0.1 * k.noise(z * 2, 1))
  k.island({ rings: 22, height: (x, z) => lerp(-0.12, 0.08, coast(x, z)), grain: 0.6, moss: 0.1, color: (x, z) => {
    const r = Math.hypot(x, z), road = Math.max(smooth(0.72, 0.6, Math.abs(x)) * smooth(0.5, 0.9, Math.abs(z)), smooth(0.34, 0.26, Math.abs(r - 3.42)) * smooth(-0.1, 0.5, z + 9 * smooth(1.2, 0.6, x))), lawn = mix('#3f6a34', '#5b7d3c', 0.5 + 0.5 * k.noise(x * 2, z * 2))
    return mix(mix(lawn, '#c7a873', smooth(2.55, 2.85, x)), '#57534e', road)
  } })
  k.water(seaDisc(), { color: '#0d3f52', foam: 0.16 })
  k.push({ y: 0.05 })
  k.add(sheet(30, 4, (u, v) => { const a = u * TAU, [r, y] = ([[2.72, 0], [2.68, 0.07], [2.0, 0.075], [1.0, 0.075], [0.01, 0.075]] as P2[])[Math.round(v * 4)]; return [Math.sin(a) * r, y, Math.cos(a) * r] }), { color: '#8d8272', grain: 0.6 })

  // ---------- masonry: walls laid in separate blocks, each a slightly different stone
  const wall = (o: P3, u: P3, w: number, h: number, nu: number, nv: number, tone = 1) => {
    const p: number[] = [], c: number[] = [], g = 0.0035
    for (let j = 0; j < nv; j++) { const shift = j % 2 ? 0.5 : 0; for (let i = 0; i < nu + (shift ? 1 : 0); i++) {
      const a = Math.max(0, (i - shift) / nu) * w + g, b = Math.min(1, (i + 1 - shift) / nu) * w - g, y = (j / nv) * h + g, t = ((j + 1) / nv) * h - g, P = (q: number, v: number): P3 => [o[0] + u[0] * q, o[1] + v, o[2] + u[2] * q]
      const C = new THREE.Color(k.pick(STONE)).multiplyScalar(tone * k.rnd(0.9, 1.06)); for (const v of [P(a, y), P(b, y), P(b, t), P(a, y), P(b, t), P(a, t)]) { p.push(...v); c.push(C.r, C.g, C.b) }
    } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.computeVertexNormals(); k.add(G, { color: '#ffffff', grain: 0.45, moss: 0, vary: 0 })
  }
  const block = (x0: number, x1: number, y0: number, h: number, D: number, nx: number, nz: number, ny: number) => {
    const w = x1 - x0
    wall([x0, y0, D / 2], [1, 0, 0], w, h, nx, ny); wall([x1, y0, -D / 2], [-1, 0, 0], w, h, nx, ny); wall([x1, y0, D / 2], [0, 0, -1], D, h, nz, ny); wall([x0, y0, -D / 2], [0, 0, 1], D, h, nz, ny)
  }
  const stone = { color: '#d0bf9e', grain: 0.45 }, bronze = { color: '#4a4334', metal: 0.5, grain: 0.3 }
  const B = 0.13, H = 1.86, D = 1.7
  k.add(k.box(4.5, 0.06, D + 0.6, 0.01), { color: '#a39680', grain: 0.6 }, { y: 0.07 })
  for (const s of [-1, 1]) { block(s > 0 ? 0.98 : -1.96, s > 0 ? 1.96 : -0.98, B, H, D, 3, 5, 9); block(s > 0 ? 0.53 : -0.79, s > 0 ? 0.79 : -0.53, B, H, D, 1, 5, 9); k.add(k.box(1.06, 0.1, D + 0.08, 0), { color: '#5c564c', grain: 0.4 }, { x: s * 1.47, y: B }); k.add(k.box(0.33, 0.1, D + 0.08, 0), { color: '#5c564c', grain: 0.4 }, { x: s * 0.66, y: B }) }
  block(-1.96, 1.96, B + H, 0.34, D, 13, 5, 1)
  // architrave line, cornice, attic with its long panel (left plain), coping
  const y1 = B + H + 0.34; k.add(k.box(4.0, 0.035, D + 0.08, 0), stone, { y: y1 - 0.05 }); k.add(k.frustum(4.02, D + 0.1, 4.34, D + 0.42, 0.07), stone, { y: y1 - 0.02 }); k.add(k.box(4.36, 0.055, D + 0.44, 0), { color: '#b98d5e', grain: 0.5 }, { y: y1 + 0.05 }); k.add(k.box(4.2, 0.03, D + 0.28, 0), stone, { y: y1 + 0.105 })
  block(-1.92, 1.92, y1 + 0.13, 0.47, D - 0.06, 11, 5, 2); const y2 = y1 + 0.6
  k.add(k.box(3.92, 0.06, D + 0.02, 0), stone, { y: y2 })
  for (const s of [-1, 1]) for (const [w, h, y, x] of [[1.5, 0.025, 0.17, 0], [1.5, 0.025, 0.5, 0], [0.025, 0.35, 0.17, -0.74], [0.025, 0.35, 0.17, 0.74]] as number[][]) k.add(k.box(w, h, 0.03, 0), stone, { x, y: y1 + y, z: s * (D / 2 - 0.02) })
  // bronze wreaths
  const wreath = (x: number, z: number, ry: number) => k.in({ x, y: B + H - 0.17, z, ry }, () => { k.add(sheet(14, 2, (u, v) => { const a = u * TAU, r = [0.052, 0.068, 0.084][Math.round(v * 2)]; return [Math.cos(a) * r, Math.sin(a) * r, v === 0.5 ? 0.028 : 0.006] }), bronze) })
  for (const s of [0, Math.PI]) for (const x of [-1.8, -1.14, -0.66, 0.66, 1.14, 1.8]) wreath(s ? -x : x, s ? -D / 2 : D / 2, s); for (const s of [-1, 1]) for (const z of [-0.68, 0.68]) wreath(s * 1.96, z, s * Math.PI / 2)

  // ---------- the crown: a white block with raised corners, and a faceted black star on every side
  k.in({ y: y2 + 0.06 }, () => {
    const white = { color: '#e2ddd0', grain: 0.15 }
    k.add(k.box(1.16, 0.18, 1.1, 0.01), white); k.add(k.box(0.52, 0.42, 0.52, 0), white, { y: 0.18 })
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(k.hull([[a * 0.42, 0.18, b * 0.42], [a * 0.12, 0.18, b * 0.42], [a * 0.42, 0.18, b * 0.12], [a * 0.1, 0.5, b * 0.1], [a * 0.43, 1.02, b * 0.43], [a * 0.18, 0.6, b * 0.42], [a * 0.42, 0.6, b * 0.18]]), white)
    const R = 0.56, pts: P2[] = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * 0.4 : R; return [Math.cos(a) * q, Math.sin(a) * q] })
    for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2, y: 0.18 + 0.46 }, () => k.in({ z: 0.45 }, () => {
      const l: P3[] = []; pts.forEach(([a, b], j) => { const [c, d] = pts[(j + 1) % 10]; l.push([0, 0, 0.11], [a, b, 0.03], [c, d, 0.03], [a, b, -0.03], [c, d, 0.03], [a, b, 0.03], [a, b, -0.03], [c, d, -0.03], [c, d, 0.03], [0, 0, -0.03], [c, d, -0.03], [a, b, -0.03]) })
      k.add(k.soup(l), { color: '#1e2128', grain: 0.1, metal: 0.5, vary: 0 })
    }))
    for (let i = 0; i < 4; i++) k.in({ ry: i * Math.PI / 2 }, () => { k.lamp(0.56, 0.5, 0.56, { power: 1.7, reach: 0.5, color: '#FFE0B0' }); k.lamp(0, 1.12, 0.3, { power: 0.9, reach: 0.4, color: '#FFE0B0' }); k.lamp(0, 0.25, 0.95, { power: 0.9, reach: 0.45, color: '#FFD9A0' }) })
    k.mist(0, 0.7, -0.6, 1.0, 0.42, '#ffb878')
  })

  // ---------- floodlights: low at the foot of every pier, a few on the cornice, warm light inside the openings
  for (const x of [-1.72, -1.2, 1.2, 1.72]) k.lamp(x, 0.2, D / 2 + 0.5, { power: 1.9, reach: 0.95, color: '#FFB45E' }); for (const x of [-0.66, 0.66]) k.lamp(x, 0.2, D / 2 + 0.42, { power: 1.5, reach: 0.85, color: '#FFB45E' })
  for (const z of [-0.55, 0.05, 0.6]) k.lamp(-2.42, 0.2, z, { power: 1.6, reach: 0.9, color: '#FFA550' }); for (const z of [-0.5, 0.5]) k.lamp(2.42, 0.2, z, { power: 1.6, reach: 0.9, color: '#FFA550' }); for (const x of [-1.5, 0, 1.5]) k.lamp(x, 0.2, -D / 2 - 0.5, { power: 1.6, reach: 0.9 })
  for (const x of [-0.89, 0, 0.89]) for (const z of [-0.45, 0.45]) k.lamp(x, 1.0, z, { power: x ? 0.7 : 1.3, reach: x ? 0.5 : 0.9, color: '#FFC070' })
  for (const x of [-1.5, -0.55, 0.55, 1.5]) k.lamp(x, y1 + 0.17, D / 2 + 0.2, { power: 0.8, reach: 0.4, color: '#FFC27a' }); for (const z of [-0.4, 0.4]) k.lamp(-2.13, y1 + 0.17, z, { power: 0.7, reach: 0.4, color: '#FFC27a' })

  // ---------- palms wound with small lights, flowering shrubs, white balustrade, lamps
  for (const [x, z, s] of [[-1.32, 1.75, 0.86], [1.28, 1.8, 0.92], [-1.95, 2.35, 0.8], [1.95, 2.3, 0.78], [-2.55, 1.0, 0.86], [-1.25, -1.9, 0.9], [1.35, -1.85, 0.86]] as P3[]) { palm(k, x, z, 0.06, s, 9, ['#FFD27A', '#FF6A4A', '#7FE0A0']) }
  const shrub = (x: number, z: number, r: number, c: string) => { k.add(lump(k, r, 0.75, 0.6, 7, 4), { color: '#3c6a34', grain: 1, anim: 'sway' }, { x, z, y: 0.07 + r * 0.55 }); const l: P3[] = []; for (let i = 0; i < 13; i++) { const a = k.rnd(TAU), b = k.rnd(0.1, 1.35), q = r * 1.06, X = Math.cos(a) * Math.cos(b) * q, Y = Math.sin(b) * q * 0.78, Z = Math.sin(a) * Math.cos(b) * q, g = 0.026; l.push([X - g, Y, Z], [X + g, Y, Z + g * 0.4], [X, Y + g * 1.5, Z]) } k.add(k.soup(l), { color: c, grain: 0.1, anim: 'sway' }, { x, z, y: 0.07 + r * 0.55 }) }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) shrub(s * k.rnd(0.86, 1.05) + s * i * 0.1, 1.42 + i * 0.17, k.rnd(0.11, 0.17), k.pick(['#e0406a', '#f0b02c', '#e0406a', '#d9583c']))
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, x = Math.sin(a) * 2.95, z = Math.cos(a) * 2.95; if (Math.abs(x) < 0.78 || x > 2.6) continue; const b = ((i + 1) / 26) * TAU, X = Math.sin(b) * 2.95, Z = Math.cos(b) * 2.95, w = { color: '#d3cdbf', grain: 0.3 }
    k.add(k.box(0.09, 0.2, 0.09, 0), w, { x, z, y: 0.03, ry: a }); if (Math.abs(X) < 0.78 || X > 2.6) continue; k.add(k.bar([x, 0.2, z], [X, 0.2, Z], 0.026, 4), w); k.add(k.bar([x, 0.06, z], [X, 0.06, Z], 0.022, 4), w); for (let j = 1; j < 5; j++) k.add(sheet(2, 1, (u, v) => [lerp(x, X, j / 5) * (1 + (u === 0.5 ? 0.005 : 0)) + (u - 0.5) * 0.03 * Math.cos(a), 0.06 + v * 0.14, lerp(z, Z, j / 5) * (1 + (u === 0.5 ? 0.005 : 0)) - (u - 0.5) * 0.03 * Math.sin(a)]), w) }
  for (const [x, z] of [[-0.8, 2.75], [0.8, 2.75], [-0.8, 3.7], [0.8, 3.7], [-2.7, -0.4], [-2.2, -1.8], [2.35, -0.6]]) k.lantern(x, z, { y: 0.03, h: 0.46, power: 0.9 })
  for (const [x, z, c, a] of [[-0.35, 1.75, '#e09f3e', 'one-up'], [-0.2, 1.68, '#b23a48', 'down'], [0.38, 2.2, '#3a7d5c', 'down'], [0.3, 1.35, '#d8d2c4', 'up'], [-0.45, 2.55, '#2f6690', 'down']] as [number, number, string, 'down' | 'up' | 'one-up'][]) k.figure(x, z, { y: 0.075, s: 1.35, coat: c, arms: a, skirt: k.rnd() < 0.5, ry: k.rnd(-0.6, 0.6) })

  // hedges, hibiscus and ground cover on the lawns
  const lawn = { leaf: ['#3c6a34', '#4f7f3c', '#2f5a34', '#648a45'], blossom: ['#e0406a', '#f0b02c', '#d9583c', '#f0d8e0'] }
  k.foliage(330, () => { const a = k.rnd(TAU), r = k.pick([k.rnd(2.76, 3.04), k.rnd(3.78, 4.02), k.rnd(3.78, 4.02)]), x = Math.sin(a) * r, z = Math.cos(a) * r; return Math.abs(x) < 0.8 || x > 2.5 || (z < -0.6 && x > 1.2) || k.noise(x * 2.1, z * 2.1, 3) < -0.12 ? null : [x, z, (0.08 * smooth(1, 0.8, r / 4.5) - 0.16 * smooth(0.8, 1, r / 4.5)) - 0.03, k.rnd(0.14, 0.28)] }, { ...lawn, kinds: ['bush', 'flower', 'tuft', 'fern'] })
  k.foliage(90, () => { const s = k.pick([-1, 1]), t = k.rnd(), x = s * lerp(0.95, 2.2, t) + k.rnd(-0.1, 0.1), z = lerp(1.35, 1.25, t) + k.rnd(-0.06, 0.1); return Math.hypot(x, z) > 2.6 || k.noise(x * 3, 7) < -0.15 ? null : [x, z, 0.07, k.rnd(0.12, 0.22)] }, { ...lawn, kinds: ['flower', 'bush', 'fern'] })

  // ---------- the Independence Arch by the sea, small in the distance: a parabola over a two-storey stand
  k.in({ x: 3.22, z: -1.05, ry: -0.35, s: 0.8 }, () => {
    const c = { color: '#dcc196', grain: 0.3 }, P = (t: number, r: number): P3 => { const a = Math.PI * t; return [Math.cos(a) * r * 0.92, Math.sin(a) ** 0.85 * r * 1.35, 0] }
    for (const z of [-0.11, 0.11]) k.add(k.tube(Array.from({ length: 9 }, (_, i) => { const p = P(i / 8, 0.8); return [p[0], p[1], z] as P3 }), 0.055, 5, true, 16), c)
    for (const y of [0.42, 0.68]) { k.add(k.box(1.75, 0.06, 0.4, 0), c, { y }); for (let i = 0; i < 9; i++) k.window(-0.74 + i * 0.185, y - 0.13, 0.13, 0.12, 0.1, { emit: 0.55 }) } k.add(k.box(1.6, 0.2, 0.24, 0), { color: '#8a6f4f', grain: 0.3 }, { y: 0.48 }); for (const x of [-0.7, -0.35, 0.35, 0.7]) k.add(k.box(0.08, 0.42, 0.2, 0), c, { x })
    k.lamp(-0.5, 0.15, 0.6, { power: 1.3, reach: 0.7 }); k.lamp(0.5, 0.15, 0.6, { power: 1.3, reach: 0.7 }); k.lamp(0, 0.85, 0.4, { power: 1.0, reach: 0.5 })
  })
  // town behind, lit; a tro-tro and cars circling; painted canoes drawn up to the beach
  for (let i = 0; i < 22; i++) { const a = k.rnd(2.0, 4.25), r = k.rnd(3.45, 3.95), x = -Math.cos(a) * r * 0.95 * (Math.cos(a) > 0 ? 1 : 0.62), z = -Math.abs(Math.sin(a)) * r; if (z > -1.9 || Math.hypot(x, z) > 3.95 || x > 1.7) continue; const h = k.rnd(0.24, 0.85), w = k.rnd(0.26, 0.42); k.in({ x, z, ry: k.rnd(-0.2, 0.2) }, () => { k.add(k.box(w, h, 0.28, 0), { color: k.pick(['#c0a582', '#9fb0b8', '#b98a66', '#cbb894']), grain: 0.3 }); for (let q = 0; q < Math.floor(h / 0.12); q++) for (const u of [-0.28, 0, 0.28]) if (k.rnd() < 0.7) k.window(u * w, 0.04 + q * 0.12, 0.142, w * 0.2, 0.06, { emit: k.rnd(0.35, 0.65), color: k.pick(['#FFB24A', '#FFD08A', '#FFE3B8']) }) }) }
  const car = (a: number, bus: boolean, c: string) => k.in({ x: Math.sin(a) * 3.42, z: Math.cos(a) * 3.42, y: 0.035, ry: a }, () => { const L = bus ? 0.17 : 0.13, h = bus ? 0.18 : 0.07; k.add(k.hull([[-L, 0.02, -0.06], [L, 0.02, -0.06], [-L, 0.02, 0.06], [L, 0.02, 0.06], [-L, h, -0.055], [L * 0.8, h, -0.055], [-L, h, 0.055], [L * 0.8, h, 0.055]]), { color: c, grain: 0.1, metal: 0.15 }); if (bus) k.window(-0.02, 0.1, 0.05, 0.24, 0.05, { emit: 0.4 }); else k.add(k.box(L, 0.05, 0.09, 0), { color: '#2a3038', metal: 0.4 }, { y: h, x: -0.02 }); for (const z of [-0.035, 0.035]) { k.add(k.box(0.012, 0.025, 0.025, 0), { color: '#FFF0CC', emit: 1 }, { x: L, y: 0.045, z }); k.add(k.box(0.012, 0.02, 0.025, 0), { color: '#FF3A28', emit: 1 }, { x: -L, y: 0.045, z }) } k.lamp(L + 0.18, 0.07, 0, { power: 0.6, reach: 0.3, color: '#FFE3B0' }) })
  car(-0.42, true, '#e0a030'); car(0.36, false, '#b23a48'); car(-0.95, false, '#d8d2c4'); car(0.85, true, '#3a7d8c'); car(-1.6, false, '#2f6690')
  for (const [x, z, ry, c] of [[2.98, 0.2, 1.2, '#c9402f'], [3.1, 0.85, 1.35, '#2f7f8f'], [3.15, -0.5, 1.1, '#e0a030']] as [number, number, number, string][]) k.in({ x, z, ry, y: -0.02 }, () => k.add(sheet(10, 4, (u, v) => { const t = 1 - u * 2, w = 0.09 * (1 - Math.abs(t) ** 2.4), a = (v - 0.5) * 2; return [t * 0.42, 0.02 + 0.09 * Math.abs(a) ** 1.6 + 0.1 * Math.abs(t) ** 4, a * w] }), { color: c, grain: 0.3 }))
  k.lamp(2.8, 0.35, 0.35, { power: 0.9, reach: 0.6 })
  for (const [x, z, c] of [[3.2, -1.0, '#7a4c1e'], [2.4, 0, '#5a3816'], [0, 0, '#20140a'], [1, 1, '#20140a']] as [number, number, string][]) k.lamp(x, -1.8, z, { power: 3.4, reach: 1.4, color: c })
  k.pop()
  for (let i = 0; i < 7; i++) k.mist(-3 + i * 0.95, k.rnd(0.3, 0.7), -3.1, k.rnd(0.7, 1.0), 0.2, '#d8a070')
}
