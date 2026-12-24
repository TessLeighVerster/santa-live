import * as THREE from 'three'
import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Nuuk, looking north-north-east over the old harbour and the fjord to Sermitsiaq, the mountain with the notched summit that stands over the town.
// Timber houses in strong colours, the red cathedral, lit paper stars in the gables, icebergs, northern lights.
export const meta = { viewFrom: 200, height: 3.7, radius: 4.5 }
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
/** Flat sea with a narrow dipping rim; few triangles. */
function seaDisc(R = 4.4, y = 0.045, seg = 30) {
  const d = [0.0001, 0.45, 0.8, 0.94, 1], h = [y, y, y, y - 0.015, -0.07]
  return sheet(seg, 4, (u, v) => { const i = Math.round(v * 4), a = u * 6.28319; return [Math.cos(a) * d[i] * R, h[i], Math.sin(a) * d[i] * R] })
}

export function build(k: Kit) {
  // inside this space +z is towards the viewer (south-south-west) and +x is east
  k.in({ ry: -0.349 }, () => fjord(k))
  for (let i = 0; i < 19; i++) { const a = (i / 19) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.65, 1.05), 0.18) }
}

function fjord(k: Kit) {
  const TAU = 6.28319, SNOW = '#d2dfe9', ICE = '#b9d8ea'
  // ---------- ground: bare grey rock and snow, rising to the church hill
  const land = (x: number, z: number) => smooth(1.07, 0.9, Math.hypot((x + 0.95) / 2.75, (z - 2.0) / 1.42) + 0.1 * k.noise(x * 1.5, z * 1.5) + 0.05 * k.noise(x * 4, z * 4))
  const low = (x: number, z: number) => { const l = land(x, z), hill = 0.55 * Math.exp(-(((x + 0.95) / 1.05) ** 2) - ((z - 1.35) / 0.75) ** 2) + 0.28 * Math.exp(-(((x + 2.5) / 0.8) ** 2) - ((z - 1.9) / 0.8) ** 2); return lerp(-0.14, 0.14 + hill + 0.09 * k.noise(x * 2.1, z * 2.1) + 0.05 * k.noise(x * 5, z * 5), l) }
  k.island({ rings: 34, height: low, grain: 0.75, moss: 0, color: (x, z, y, steep) => mix(SNOW, mix('#565a62', '#77716c', 0.5 + 0.5 * k.noise(x * 5, z * 5)), Math.max(smooth(0.13, 0.06, y), smooth(0.45, 0.95, steep + 0.25 * k.noise(x * 6, z * 6)))) })
  k.water(seaDisc(), { color: '#0b3448', foam: 0.06 })

  // ---------- Sermitsiaq
  const PK: [number, number, number, number, number][] = [[0.62, -1.95, 3.42, 2.35, 1.0], [-0.28, -1.95, 3.0, 1.9, 0.98], [-1.25, -1.9, 2.05, 2.1, 0.95], [1.65, -1.9, 2.2, 2.0, 0.95], [2.5, -1.75, 1.2, 1.5, 0.9], [-2.4, -1.7, 1.1, 1.5, 0.9]]
  const mount = (x: number, z: number) => {
    let y = -0.1; const rough = Math.abs(k.noise(x * 2.4, z * 2.0)) * 0.5 + Math.abs(k.noise(x * 6.5, z * 4, 3)) * 0.24
    for (const [px, pz, h, wx, wz] of PK) { const d = Math.hypot((x - px) / wx, (z - pz) / (wz * 1.45)); y = Math.max(y, h * Math.max(0, 1 - d ** 1.12) - rough * smooth(0.03, 0.3, d) * smooth(1.05, 0.7, d) * Math.min(1, h * 0.6)) }
    const st = 0.2; return y + 0.05 * Math.sin((y / st) * TAU) * smooth(0.3, 0.8, y) // ledges
  }
  k.add(sheet(118, 34, (u, v) => { const x = lerp(-3.55, 3.55, u), z = lerp(-0.42, -3.4, v ** 0.9); const X = x * Math.min(1, Math.sqrt(Math.max(0, 4.15 ** 2 - z * z)) / 3.55); return [X, Math.max(-0.1, mount(X, z)), z] }, ([x, y, z]) => {
    const e = 0.05, steep = Math.hypot(mount(x + e, z) - mount(x - e, z), mount(x, z + e) - mount(x, z - e)) / (2 * e), n = k.noise(x * 5, y * 6, z * 5), rock = mix('#4e525c', '#7a7674', 0.5 + 0.5 * Math.sin(y * 16 + 3 * k.noise(x * 2, z * 2)))
    return mix(SNOW, rock, smooth(1.5, 2.7, steep + 0.7 * n - 0.25 * y))
  }), { color: '#ffffff', grain: 0.85, moss: 0, vary: 0 })
  for (const [x, y, z, p, r] of [[-1.9, 0.4, -0.35, 1.2, 0.8], [-0.8, 0.42, -0.2, 1.5, 0.9], [0.4, 0.45, -0.15, 1.7, 0.95], [1.5, 0.42, -0.3, 1.3, 0.85]] as number[][]) k.lamp(x, y, z, { power: p, reach: r, color: '#FFB070' })
  for (const [x, y, z] of [[0.35, 2.1, -0.85], [-0.5, 1.75, -0.95], [1.1, 1.8, -0.95]] as P3[]) k.lamp(x, y, z, { power: 0.8, reach: 0.65, color: '#8affc8' })

  // ---------- icebergs, glowing blue from the water line
  const berg = (x: number, z: number, s: number, ry: number, kind: number) => k.in({ x, z, s, ry, y: -0.04 }, () => {
    const ice = () => ({ color: k.pick([ICE, '#c9e0ec', '#a9cee4']), grain: 0.3, metal: 0.1, vary: 0.05 }), piece = (cx: number, cz: number, w: number, d: number, h: number, lean: number, sharp: number) => {
      const p: P3[] = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + k.rnd(0.35), q = k.rnd(0.82, 1.08); p.push([cx + Math.cos(a) * w * q, 0, cz + Math.sin(a) * d * q], [cx + Math.cos(a) * w * q * 0.92, h * k.rnd(0.25, 0.5), cz + Math.sin(a) * d * q * 0.92]); if (i % 2 === 0) p.push([cx + lean + Math.cos(a) * w * sharp, h * k.rnd(0.78, 1), cz + Math.sin(a) * d * sharp]) } k.add(k.hull(p), ice())
    }
    if (kind === 0) { piece(-0.36, 0, 0.24, 0.26, 1.15, 0.06, 0.32); piece(0.36, 0.02, 0.22, 0.24, 0.8, -0.05, 0.45); k.add(k.hull([[-0.3, 0.62, -0.15], [-0.3, 0.62, 0.15], [-0.3, 0.9, -0.1], [-0.3, 0.9, 0.1], [0.36, 0.5, -0.14], [0.36, 0.5, 0.14], [0.36, 0.72, -0.1], [0.36, 0.72, 0.1], [0.02, 0.66, 0.15], [0.02, 0.86, 0.08], [0.02, 0.66, -0.15], [0.02, 0.86, -0.08]]), ice()) }
    else if (kind === 1) { piece(0, 0, 0.46, 0.34, 0.5, 0.05, 0.85); piece(-0.22, -0.04, 0.2, 0.2, 0.82, 0.04, 0.4) }
    else { piece(0, 0, 0.28, 0.24, 0.95, 0.12, 0.2); piece(0.26, 0.08, 0.2, 0.18, 0.42, 0.02, 0.5) }
    k.add(sheet(16, 1, (u, v) => { const a = u * TAU, r = (kind === 1 ? 0.52 : kind === 0 ? 0.68 : 0.42) * (1 + 0.12 * k.noise(Math.cos(a) * 2 + x, Math.sin(a) * 2)); return [Math.cos(a) * r * v, 0.09 - 0.01 * v, Math.sin(a) * r * 0.72 * v] }), { color: '#5fb0cc', grain: 0.4 })
    for (const [a, p] of [[0.5, 1.5], [1.6, 1.7], [2.7, 1.5]]) k.lamp(Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.56, { power: p, reach: 0.55, color: '#5fd4ff' })
  })
  berg(1.78, 1.35, 1.0, 0.2, 0); berg(1.2, 0.1, 0.75, -0.3, 1); berg(-1.75, 0.05, 0.62, 0.4, 2); berg(2.95, 0.35, 0.7, 0.5, 2); berg(2.35, 2.75, 0.5, -0.4, 1)
  for (let i = 0; i < 26; i++) { const x = k.rnd(0.3, 3.4), z = k.rnd(-0.1, 3.6); if (Math.hypot(x, z) > 4 || land(x, z) > 0.02) continue; k.add(lump(k, k.rnd(0.03, 0.08), 0.55, 0.6, 5, 3), { color: ICE, grain: 0.3, anim: 'bobbing' }, { x, z, y: 0.05 }) }

  // ---------- timber houses: stone footing, coloured boards, white trim, snow on the roof
  const COL = ['#b5302a', '#c23a2c', '#d99a26', '#2f6fa3', '#3d8a5a', '#a92c30', '#e0b23a', '#285a86', '#8f3a5a', '#4a9a94'], used: P3[] = []
  const quad = (l: P3[], x: number, y: number, z: number, w: number, h: number) => { l.push([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]) }
  const star = (x: number, y: number, z: number, r: number, c = '#FF8A3A') => { const l: P3[] = []; for (let i = 0; i < 10; i++) { const P = (j: number): P3 => { const a = Math.PI / 2 + (j * Math.PI) / 5, q = j % 2 ? r * 0.44 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z] }; l.push([x, y, z + r * 0.3], P(i), P(i + 1)) } k.add(k.soup(l), { color: c, emit: 0.9, anim: 'twinkle' }) }
  const house = (x: number, z: number, w: number, d: number, h: number, ry: number, c: string, o: { star?: boolean; side?: boolean; lamp?: number } = {}) => { const y = low(x, z); used.push([x, w, z]); k.in({ x, z, y: y - 0.05, ry }, () => {
    const r = w * 0.62, body = (): P3[] => { const l: P3[] = [], a = w / 2, b = d / 2, B = 0.06; for (const s of [1, -1]) l.push([-a * s, B, b * s], [a * s, B, b * s], [a * s, h, b * s], [-a * s, B, b * s], [a * s, h, b * s], [-a * s, h, b * s], [-a * s, h, b * s], [a * s, h, b * s], [0, h + r, b * s]); for (const s of [1, -1]) l.push([a * s, B, b * s], [a * s, B, -b * s], [a * s, h, -b * s], [a * s, B, b * s], [a * s, h, -b * s], [a * s, h, b * s]); return l }
    k.add(k.box(w * 1.04, 0.12, d * 1.04, 0), { color: '#6d6a68', grain: 0.8 }, { y: -0.05 }); k.add(k.soup(body()), { color: c, grain: 0.3 })
    for (const s of [1, -1]) { const a = w / 2 + 0.035, b = d / 2 + 0.035, e = h - 0.035 * 1.24, t = 0.035; k.add(k.hull([[0, h + r, b], [0, h + r, -b], [s * a, e, b], [s * a, e, -b], [0, h + r + t, b], [0, h + r + t, -b], [s * a, e + t, b], [s * a, e + t, -b]]), { color: SNOW, grain: 0.35 }) }
    const trim: P3[] = [], lit: P3[] = [], F = d / 2, n = w > 0.36 ? 3 : 2; for (let i = 0; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * w * 0.92, W = w / n * 0.5, H = (h - 0.06) * 0.5; quad(trim, X, 0.06 + H * 0.42, F + 0.005, W + 0.022, H + 0.022); quad(lit, X, 0.06 + H * 0.42 + 0.011, F + 0.009, W, H) }
    if (!o.star) { quad(trim, 0, h + r * 0.14, F + 0.005, w * 0.2 + 0.02, w * 0.22 + 0.02); quad(lit, 0, h + r * 0.14 + 0.01, F + 0.009, w * 0.2, w * 0.22) }
    k.add(k.soup(trim), '#e4e4de'); k.add(k.soup(lit), { color: k.pick(['#FFB24A', '#FFC878', '#FFD9A0']), emit: k.rnd(0.5, 0.75), anim: 'window' }); if (o.star) star(0, h + r * 0.34, F + 0.012, w * 0.17)
    const sd: P3[] = [], q = k.rnd() < 0.5 ? 1 : -1; for (const zz of [-0.24, 0.24]) { const A = (dz: number, yy: number): P3 => [q * (w / 2 + 0.006), yy, zz * d + dz * q], g = d * 0.12; sd.push(A(g, 0.12), A(-g, 0.12), A(-g, h - 0.05), A(g, 0.12), A(-g, h - 0.05), A(g, h - 0.05)) } k.add(k.soup(sd), { color: '#FFC070', emit: 0.55, anim: 'window' })
    k.add(k.box(0.045, 0.1, 0.045, 0), { color: '#8a5546', grain: 0.5 }, { x: w * 0.14, y: h + r * 0.78, z: -d * 0.2 }); if (o.lamp) k.lamp(0, h * 0.55, F + 0.24, { power: o.lamp, reach: 0.48, color: '#FFB257' })
  }) }
  // the cathedral: red boards, white trim, a dark spire
  const CX = -0.95, CZ = 1.32; used.push([CX, 0.9, CZ]); k.in({ x: CX, z: CZ, y: low(CX, CZ) - 0.05, ry: 0.35 }, () => {
    const red = { color: '#b02a26', grain: 0.3 }, white = { color: '#e4e4de', grain: 0.2 }, dark = { color: '#3a444c', grain: 0.4, metal: 0.15 }
    k.add(k.box(0.5, 0.12, 0.92, 0), { color: '#6d6a68', grain: 0.8 }, { z: -0.12 }); k.add(k.extrude([[-0.23, 0], [0.23, 0], [0.23, 0.3], [0, 0.6], [-0.23, 0.3]], 0.86), red, { y: 0.08, z: -0.12 })
    for (const s of [1, -1]) k.add(k.hull([[0, 0.68, 0.33], [0, 0.68, -0.58], [s * 0.27, 0.33, 0.33], [s * 0.27, 0.33, -0.58], [0, 0.72, 0.33], [0, 0.72, -0.58], [s * 0.27, 0.37, 0.33], [s * 0.27, 0.37, -0.58]]), { color: SNOW, grain: 0.35 })
    k.in({ z: 0.4, y: 0.06 }, () => { k.add(k.box(0.25, 0.86, 0.25, 0), red); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(k.box(0.028, 0.86, 0.028, 0), white, { x: x * 0.12, z: z * 0.12 }); k.add(k.box(0.3, 0.03, 0.3, 0), white, { y: 0.86 }); k.add(k.frustum(0.29, 0.29, 0.1, 0.1, 0.17), dark, { y: 0.89 }); k.add(k.frustum(0.12, 0.12, 0.004, 0.004, 0.52), dark, { y: 1.05 })
      for (const ry of [0, Math.PI / 2, -Math.PI / 2]) k.in({ ry }, () => { k.add(k.at(new THREE.CircleGeometry(0.068, 14), { z: 0.13, y: 0.72 }), { color: '#FFE3B8', emit: 0.7 }); k.add(k.extrude(k.archPoints(0, 0, 0.07, 0.15, 4), 0.008), { color: '#FFC070', emit: 0.65 }, { y: 0.42, z: 0.128 }) }); k.add(k.box(0.11, 0.21, 0.01, 0), { color: '#FFB24A', emit: 0.7, anim: 'flicker' }, { y: 0.03, z: 0.129 }) })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(k.extrude(k.archPoints(0, 0, 0.07, 0.18, 4), 0.008), { color: '#FFC070', emit: 0.65 }, { x: s * 0.233, y: 0.16, z: 0.16 - i * 0.19, ry: Math.PI / 2 })
    for (const [x, z] of [[-0.3, 0.75], [0.3, 0.75], [0.52, 0.1], [-0.52, 0.1]]) k.lamp(x, 0.18, z, { power: 1.5, reach: 0.62, color: '#FFC27a' }); k.lamp(0, 0.95, 0.85, { power: 0.9, reach: 0.5, color: '#FFC27a' })
  })
  // front row at the water, picked by hand; the rest scattered up the slope
  for (const [x, z, w, d, h, ry, c, st] of [[-1.75, 2.85, 0.4, 0.44, 0.3, 0.2, 0, 1], [-1.02, 2.95, 0.36, 0.42, 0.27, -0.08, 2, 0], [-0.3, 2.78, 0.4, 0.42, 0.3, -0.18, 3, 1], [0.4, 2.5, 0.36, 0.4, 0.27, -0.32, 4, 0], [0.98, 2.05, 0.38, 0.42, 0.28, -0.42, 1, 1], [-2.42, 2.55, 0.38, 0.42, 0.28, 0.35, 6, 0], [-0.62, 2.22, 0.34, 0.38, 0.26, 0.12, 0, 0], [0.12, 1.92, 0.34, 0.38, 0.26, -0.15, 6, 1], [-1.45, 2.2, 0.34, 0.38, 0.26, 0.05, 7, 0], [0.62, 1.52, 0.32, 0.36, 0.25, -0.3, 3, 0], [-2.05, 1.9, 0.34, 0.38, 0.26, 0.3, 4, 1], [-0.12, 1.3, 0.3, 0.36, 0.24, -0.1, 2, 0], [-1.75, 1.32, 0.3, 0.36, 0.24, 0.25, 0, 0], [-2.75, 1.85, 0.34, 0.36, 0.25, 0.4, 1, 0], [-2.4, 1.25, 0.3, 0.34, 0.24, 0.3, 3, 1], [-3.05, 2.35, 0.32, 0.36, 0.24, 0.5, 9, 0], [0.25, 0.92, 0.28, 0.32, 0.23, -0.2, 0, 0]] as number[][]) house(x, z, w, d, h, ry, COL[c], { star: !!st, lamp: 0.95 })
  for (let i = 0; i < 90; i++) { const x = k.rnd(-3.4, 1.2), z = k.rnd(0.8, 3.1); if (land(x, z) < 0.97 || used.some(p => Math.hypot(p[0] - x, p[2] - z) < 0.3 + p[1] * 0.45)) continue; house(x, z, 0.27, 0.32, 0.22, k.rnd(-0.35, 0.35), k.pick(COL), { lamp: k.rnd() < 0.4 ? 0.7 : 0 }) }

  // the town's Christmas tree, two people beside it, street lamps, boats at the jetty
  k.in({ x: -1.36, z: 2.52, y: low(-1.36, 2.52) - 0.02 }, () => {
    k.add(k.cyl(0.02, 0.03, 0.12, 5), '#4a3526'); for (let i = 0; i < 4; i++) { const r = 0.2 - i * 0.043; k.add(sheet(9, 1, (u, v) => { const a = u * TAU, q = v ? 0.02 : r * (Math.round(u * 9) % 2 ? 0.86 : 1.06); return [Math.sin(a) * q, 0.09 + i * 0.12 + v * 0.2, Math.cos(a) * q] }), { color: '#2c5c42', grain: 0.8 }) }
    for (let i = 0; i < 20; i++) { const t = (i + 0.5) / 20, a = i * 2.4, r = lerp(0.2, 0.03, t); k.add(new THREE.OctahedronGeometry(0.014), { color: k.pick(['#FFD27A', '#FFD27A', '#FF6A4A', '#8fd8ff']), emit: 0.95, anim: 'twinkle' }, { x: Math.cos(a) * r, y: 0.12 + t * 0.48, z: Math.sin(a) * r }) } star(0, 0.68, 0, 0.055, '#FFE09A'); k.lamp(0.05, 0.3, 0.3, { power: 1.1, reach: 0.5, color: '#FFC070' })
  })
  for (const [x, z, c] of [[-1.17, 2.62, '#d9713c'], [-1.1, 2.55, '#2f6690']] as [number, number, string][]) k.figure(x, z, { y: low(x, z) - 0.01, s: 1.0, coat: c, ry: -1.2, arms: 'one-up' })
  for (const [x, z] of [[-0.68, 2.6], [0.05, 2.35], [-2.05, 2.3], [-1.05, 1.98], [0.68, 1.95]]) k.lantern(x, z, { y: low(x, z) - 0.02, h: 0.26, power: 0.7 })
  k.in({ x: 0.62, z: 3.08, ry: -0.5 }, () => { for (let i = 0; i < 7; i++) k.add(k.box(0.13, 0.02, 0.26, 0), { color: k.pick(['#7a6148', '#8a6f52']), grain: 0.7 }, { x: i * 0.135 - 0.3, y: 0.13 }); for (const x of [-0.2, 0.1, 0.45]) for (const z of [-0.11, 0.11]) k.add(k.bar([x, -0.1, z], [x, 0.15, z], 0.016, 4), '#5a4634'); k.lantern(0.5, 0, { y: 0.14, h: 0.24, power: 0.9 }) })
  const boat = (x: number, z: number, ry: number, s: number, c: string) => k.in({ x, z, ry, s, y: 0.0 }, () => {
    k.add(sheet(10, 4, (u, v) => { const t = 1 - u * 2, w = 0.13 * (1 - Math.max(0, t) ** 2.4), a = (v - 0.5) * 2; return [t * 0.36, 0.02 + 0.15 * Math.abs(a) ** 1.5 + 0.06 * Math.max(0, t) ** 3, a * w] }), { color: c, grain: 0.25, anim: 'bobbing' }); k.add(k.box(0.68, 0.012, 0.2, 0), { color: '#b8a88c', anim: 'bobbing' }, { y: 0.115, x: -0.04 })
    k.add(k.box(0.2, 0.17, 0.16, 0), { color: '#e0e2de', grain: 0.2, anim: 'bobbing' }, { x: -0.1, y: 0.12 }); k.add(k.box(0.24, 0.018, 0.2, 0), { color: c, anim: 'bobbing' }, { x: -0.1, y: 0.29 }); k.window(-0.1, 0.2, 0.082, 0.13, 0.055, { emit: 0.8 }); k.add(k.bar([-0.1, 0.3, 0], [-0.1, 0.56, 0], 0.008, 3), '#c9ccd0'); k.add(new THREE.OctahedronGeometry(0.018), { color: '#FFE9C0', emit: 1 }, { x: -0.1, y: 0.56 }); k.lamp(0.02, 0.3, 0.22, { power: 0.9, reach: 0.5 })
  })
  boat(1.3, 2.85, 0.45, 0.95, '#c23a2c'); boat(0.05, 3.62, -0.2, 0.85, '#2f6fa3'); boat(0.35, 0.35, 0.3, 0.6, '#d99a26')
  // what the fjord mirrors
  for (const [x, z, c] of [[-0.4, 2.2, '#7a4c22'], [1.8, 1.2, '#2f6f8a'], [0.9, 1.8, '#6a4420'], [0.4, -1.4, '#1f5a48']] as [number, number, string][]) k.lamp(x, -1.8, z, { power: 3.4, reach: 1.4, color: c })

  // ---------- northern lights: two soft curtains behind the mountain, and sea smoke on the water
  for (let i = 0; i < 13; i++) { const t = i / 12, x = lerp(-2.9, 2.7, t), y = 2.95 + 0.7 * Math.sin(t * 3.0 + 0.3) + 0.12 * Math.sin(t * 9); k.mist(x, y, -2.9, 0.68, 0.36, '#4cffa0'); if (i % 2 === 0) k.mist(x + 0.12, y + 0.42, -3.0, 0.72, 0.22, i % 4 ? '#a080ff' : '#58ffc8'); else k.mist(x, y - 0.14, -2.85, 0.42, 0.3, '#c0ffd0') }
  for (let i = 0; i < 8; i++) k.mist(-2.6 + i * 0.75, 0.3 + k.rnd(-0.05, 0.12), -0.35 + k.rnd(-0.1, 0.2), k.rnd(0.4, 0.6), 0.24, '#b8d6e8')
  for (let i = 0; i < 3; i++) k.mist(k.rnd(0.8, 3), 0.14, k.rnd(0.8, 3), k.rnd(0.35, 0.55), 0.16, '#a8d4e8')
}
