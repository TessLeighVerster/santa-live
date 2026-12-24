import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'
import { beam, blob, cottage, leafy, palmy, post, rim, sheets, spark, strip } from './eiffel-tower.ts'

// Notre-Dame Cathedral Basilica of Saigon. Red Marseille brick, 1880; the two square bell towers got their plated spires in 1895: 58 m to the crosses.
// The front looks south-east over a small round garden (Paris Commune Square), so the best view is from the south-south-east.
export const meta = { viewFrom: 152, height: 4.9, radius: 4.5, sacred: true }

export const bakeOptions = { fine: 0.27, coarse: 1.2 }

const BRICK = { color: '#a8523a', grain: 0.45, vary: 0.05 }, PALE = { color: '#cdb692', grain: 0.4, vary: 0.05 }, DARK = '#2a1c1c'

export function build(k: Kit) {
  k.in({ ry: Math.PI / 4 }, () => { church(k); square(k) }) // local +z is the south-east front
  rim(k, 24)
}

/** An arched panel on a wall facing +z: pale surround, dark or lit opening. */
function arch(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { lit?: number; color?: string; frame?: number; pointed?: number } = {}) {
  const f = o.frame ?? 0.03, face = (g: number, dz: number): Geo => { const p = k.archPoints(0, 0, w + g * 2, h + g, 5), l: P3[] = []; for (let i = 1; i < p.length - 1; i++) l.push([p[0][0], p[0][1], dz], [p[i][0], p[i][1], dz], [p[i + 1][0], p[i + 1][1], dz]); return k.soup(l) }
  k.in({ x, y, z }, () => { if (f) k.add(face(f, 0.008), PALE); k.add(face(0, 0.016), o.lit ? { color: o.color ?? '#f09a3e', emit: o.lit, anim: 'window' } : { color: o.color ?? DARK, grain: 0.2 }) })
}
/** A round window on a wall facing +z. */
function rose(k: Kit, x: number, y: number, z: number, r: number, lit: number) {
  const disc = (q: number, dz: number, n = 14): Geo => k.soup(Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; return [[0, 0, dz], [Math.cos(a) * q, Math.sin(a) * q, dz], [Math.cos(b) * q, Math.sin(b) * q, dz]] as P3[] }).flat())
  k.in({ x, y, z }, () => { k.add(disc(r * 1.28, 0.008), PALE); k.add(disc(r, 0.014), { color: '#f0913c', emit: lit }); k.add(sheets(k, [0, 1, 2, 3].map(i => { const a = (i * Math.PI) / 4; return strip([Math.cos(a) * r, Math.sin(a) * r, 0.02], [-Math.cos(a) * r, -Math.sin(a) * r, 0.02], r * 0.12, [0, 0, 1]) })), PALE); k.add(disc(r * 0.3, 0.024, 8), { color: '#ffdf9a', emit: lit }) })
}
const band = (k: Kit, w: number, d: number, y: number, h = 0.035, z = 0, x = 0) => k.add(k.box(w, h, d, 0), PALE, { x, y, z })

function church(k: Kit) {
  const y0 = 0.16, zf = 1.15 // the front wall stands at z = zf
  k.add(k.box(2.7, 0.08, 4.3, 0), { color: '#a89a82', grain: 0.7, moss: 0.15 }, { y: 0.06, z: -0.72 }); k.add(k.box(1.5, 0.05, 0.3, 0), { color: '#b5a78e', grain: 0.6 }, { y: 0.06, z: zf + 0.42 })
  // nave, aisles, transept and the round east end with its chapels
  k.in({ y: y0 }, () => {
    k.add(k.box(1.02, 1.55, 3.1, 0), BRICK, { z: -0.6 }); k.add(k.at(k.gable(3.1, 0.42, 1.12), { ry: Math.PI / 2 }), { color: '#8c4a34', grain: 0.5 }, { y: 1.55, z: -0.6 })
    for (const s of [-1, 1]) {
      k.add(k.box(0.46, 0.82, 2.7, 0), BRICK, { x: s * 0.72, z: -0.5 })
      k.add(k.hull([[s * 0.5, 0.82, 0.85], [s * 0.5, 0.82, -1.85], [s * 0.99, 0.82, 0.85], [s * 0.99, 0.82, -1.85], [s * 0.5, 1.1, 0.85], [s * 0.5, 1.1, -1.85]]), { color: '#8c4a34', grain: 0.5 })
      for (let i = 0; i < 7; i++) { const z = 0.5 - i * 0.37; k.in({ x: s * 0.95, z, ry: s * Math.PI / 2 }, () => { if (Math.abs(z + 0.98) > 0.3) { arch(k, 0, 0.2, 0, 0.15, 0.42, { lit: i % 2 ? 0.18 : 0.3, color: ['#f09a3e', '#e8703a', '#5a9ad0', '#f0b04a'][i % 4] }); k.add(k.box(0.05, 0.8, 0.07, 0), BRICK, { x: 0.185, z: 0.02 }) } }); k.in({ x: s * 0.51, z, ry: s * Math.PI / 2 }, () => arch(k, 0, 1.18, 0, 0.12, 0.25, { lit: 0.3 })) }
      band(k, 0.03, 2.7, 0.79, 0.04, -0.5, s * 0.96); band(k, 0.03, 3.1, 1.5, 0.05, -0.6, s * 0.52)
      // transept arm
      k.add(k.box(0.72, 1.3, 0.66, 0), BRICK, { x: s * 0.84, z: -0.98 }); k.add(k.gable(1.4, 0.3, 0.74), { color: '#8c4a34', grain: 0.5 }, { x: s * 0.52, y: 1.3, z: -0.98 }); k.in({ x: s * 1.2, z: -0.98, ry: s * Math.PI / 2 }, () => { rose(k, 0, 0.95, 0, 0.13, 0.35); arch(k, 0, 0.1, 0, 0.2, 0.42, {}) })
    }
    k.add(k.cyl(0.52, 0.52, 1.25, 14), BRICK, { z: -2.1 }); k.add(k.cone(0.58, 0.4, 14), { color: '#8c4a34', grain: 0.5 }, { y: 1.25, z: -2.1 })
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * 0.62; k.in({ x: Math.sin(a) * 0.58, z: -2.1 + Math.cos(a) * 0.58, ry: a }, () => { k.add(k.cyl(0.2, 0.2, 0.6, 8), BRICK); k.add(k.cone(0.24, 0.22, 8), { color: '#8c4a34', grain: 0.5 }, { y: 0.6 }); arch(k, 0, 0.15, 0.19, 0.09, 0.3, { lit: 0.35 }) }) }
    // ---------- the front between the towers
    const cw = 0.86
    k.add(k.box(cw, 1.72, 0.2, 0), BRICK, { z: zf - 0.1 }); k.add(k.at(k.extrude([[-cw / 2, 0], [cw / 2, 0], [0, 0.36]], 0.18), {}), BRICK, { y: 1.72, z: zf - 0.09 })
    for (const s of [-1, 1]) k.add(beam(k, [s * (cw / 2 + 0.02), 1.73, zf + 0.01], [0, 2.12, zf + 0.01], 0.055), PALE)
    k.add(beam(k, [0, 2.05, zf - 0.02], [0, 2.34, zf - 0.02], 0.028), PALE); k.add(beam(k, [-0.07, 2.24, zf - 0.02], [0.07, 2.24, zf - 0.02], 0.026), PALE)
    // porch: three round doorways, the middle one larger
    k.add(k.box(cw, 0.72, 0.14, 0), BRICK, { z: zf + 0.06 }); band(k, cw + 0.02, 0.2, 0.72, 0.045, zf + 0.06)
    arch(k, 0, 0.0, zf + 0.13, 0.26, 0.58, { lit: 0.45, frame: 0.05 }); for (const s of [-1, 1]) arch(k, s * 0.29, 0, zf + 0.13, 0.15, 0.42, { lit: 0.3, frame: 0.035 })
    rose(k, 0, 1.2, zf, 0.21, 0.34); for (let i = 0; i < 5; i++) arch(k, (i - 2) * 0.155, 0.78, zf, 0.075, 0.18, { lit: 0.22, frame: 0.018 })
    band(k, cw, 0.22, 1.62, 0.05, zf - 0.1)
    for (let i = 0; i < 7; i++) arch(k, (i - 3) * 0.11, 1.45, zf, 0.055, 0.13, { frame: 0.012 })
    // ---------- the two bell towers
    for (const s of [-1, 1]) k.in({ x: s * 0.76, z: zf - 0.24 }, () => tower(k, 0.62))
  })
}

function tower(k: Kit, w: number) {
  const h1 = 0.72, h2 = 1.62, h3 = 2.5, inset = 0.03
  k.add(k.box(w, h2, w, 0), BRICK); k.add(k.box(w - inset, h3 - h2, w - inset, 0), BRICK, { y: h2 })
  for (const [y, h] of [[h1, 0.05], [h2, 0.06], [2.36, 0.04]]) band(k, w + 0.05, w + 0.05, y, h)
  for (let f = 0; f < 4; f++) k.in({ ry: (f * Math.PI) / 2 }, () => {
    const z = w / 2, z2 = (w - inset) / 2
    for (const s of [-1, 1]) k.add(k.box(0.085, h2, 0.05, 0), BRICK, { x: s * (w / 2 - 0.03), z: z + 0.015 })
    arch(k, 0, 0.02, z, 0.2, 0.5, { lit: f === 0 ? 0.34 : 0.2, frame: 0.04 }); arch(k, 0, 0.88, z, 0.17, 0.42, { lit: 0.2, frame: 0.032 })
    for (let i = 0; i < 4; i++) arch(k, (i - 1.5) * 0.115, 1.42, z, 0.06, 0.13, { frame: 0.012 })
    // the open belfry: two tall arches a side
    for (const s of [-1, 1]) arch(k, s * 0.135, 1.72, z2, 0.15, 0.52, { frame: 0.032, lit: 0.09, color: '#7a3a18' }); for (const s of [-1, 1]) k.add(sheets(k, [0, 1, 2, 3].map(i => strip([s * 0.135 - 0.07, 1.8 + i * 0.085, z2 + 0.024], [s * 0.135 + 0.07, 1.8 + i * 0.085, z2 + 0.024], 0.022, [0, 0, 1]))), { color: '#4a2a20', grain: 0.2 })
    for (const s of [-1, 1]) k.add(k.box(0.07, h3 - h2, 0.04, 0), BRICK, { x: s * (w / 2 - 0.045), z: z2 + 0.01 })
    // cornice brackets, then a small gable at the foot of the spire
    for (let i = 0; i < 7; i++) k.add(sheets(k, [strip([(i - 3) * 0.085, 2.4, z2 + 0.03], [(i - 3) * 0.085, 2.49, z2 + 0.03], 0.035, [0, 0, 1])]), PALE)
    k.add(k.extrude([[-0.13, 0], [0.13, 0], [0, 0.26]], 0.05), { color: '#7f8f9c', grain: 0.3, metal: 0.35 }, { y: h3 + 0.05, z: z2 - 0.03 }); k.add(k.soup([[-0.05, 0.03, 0.026], [0.05, 0.03, 0.026], [0, 0.15, 0.026]]), DARK, { y: h3 + 0.05, z: z2 - 0.03 })
    k.add(k.cone(0.045, 0.2, 4), { color: '#7f8f9c', metal: 0.35 }, { x: z2 - 0.01, y: h3 + 0.05, z: z2 - 0.01, ry: 0.785 })
    k.lamp(0, 1.68, z + 0.2, { power: 1.0, reach: 0.46, color: '#ffb868' })
  })
  band(k, w + 0.09, w + 0.09, h3, 0.055)
  // plated eight-sided spire, a cross on top
  const r = (w / 2) * 0.93, sp = 1.55
  k.add(k.cyl(0.012, r, sp, 8, true), { color: '#8797a5', grain: 0.25, metal: 0.4 }, { y: h3 + 0.05, ry: Math.PI / 8 }); for (let i = 1; i < 5; i++) { const t = i / 5.4; k.add(k.cyl(lerp(r, 0.012, t) + 0.004, lerp(r, 0.012, t) + 0.01, 0.014, 8, true), { color: '#667684', metal: 0.4 }, { y: h3 + 0.05 + sp * t, ry: Math.PI / 8 }) }
  const t = h3 + 0.05 + sp; k.add(beam(k, [0, t - 0.03, 0], [0, t + 0.3, 0], 0.026), { color: '#d8c9a0', metal: 0.3 }); k.add(beam(k, [-0.085, t + 0.19, 0], [0.085, t + 0.19, 0], 0.024), { color: '#d8c9a0', metal: 0.3 })
  k.lamp(0, h3 + 0.18, w / 2 + 0.2, { power: 0.8, reach: 0.42, color: '#ffd09a' })
}

function square(k: Kit) {
  const gz = 2.72, ring = (x: number, z: number) => Math.hypot(x / 1.05, (z - gz) / 0.85)
  const inChurch = (x: number, z: number, m = 0.15) => Math.abs(x) < 1.35 + m && z > -2.95 - m && z < 1.5 + m
  k.island({ rings: 24, height: (x, z) => 0.06 + (ring(x, z) < 0.98 ? 0.03 : 0), grain: 0.6, moss: 0.05, color: (x, z) => {
    const r = Math.hypot(x, z), g = ring(x, z), n = 0.5 + 0.5 * k.noise(x * 4, z * 4)
    if (g < 0.98) return mix('#3c6e38', '#5d8b45', n)
    return inChurch(x, z, 0.35) ? mix('#9b8a72', '#b19f84', n) : r > 2.9 && Math.abs(x) > 1.5 ? '#7a7064' : mix('#3d4048', '#4c4e54', n)
  } })
  // floodlights in the paving, low and close to the brick
  for (const s of [-1, 1]) { k.lamp(s * 0.76, 0.16, 1.92, { power: 2, reach: 0.72, color: '#ffb35a' }); k.lamp(s * 1.5, 0.2, 0.7, { power: 1.5, reach: 0.62, color: '#ffb35a' }); for (const z of [-0.1, -1.7]) k.lamp(s * 1.45, 0.2, z, { power: 1.2, reach: 0.6, color: '#ffac55' }) }
  k.lamp(0, 0.3, 1.95, { power: 1.6, reach: 0.65, color: '#ffbd6a' }); k.lamp(0, 1.02, 1.62, { power: 0.8, reach: 0.4, color: '#ffc070' }); k.lamp(0, 0.4, -3.1, { power: 1.2, reach: 0.6, color: '#ffac55' })
  // the garden: hedge ring, flower beds and the pale statue on its plinth
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; if (Math.abs(Math.sin(a)) > 0.16) k.add(blob(k, 0.085, 0, 0.75), { color: '#2f6136', grain: 0.8, vary: 0.15 }, { x: Math.sin(a) * 1.0, y: 0.13, z: gz + Math.cos(a) * 0.8 }) }
  for (let i = 0; i < 30; i++) { const a = k.rnd(6.283), q = k.rnd(0.42, 0.62); k.add(spark(0.04), { color: k.pick(['#d8465a', '#e8b23c', '#e27aa8', '#f0e0c8']), grain: 0.3 }, { x: Math.sin(a) * q, y: 0.11, z: gz + Math.cos(a) * q * 0.8 }) }
  k.add(k.cyl(0.15, 0.19, 0.07, 8), PALE, { y: 0.08, z: gz }); k.add(k.box(0.2, 0.16, 0.2, 0), PALE, { y: 0.15, z: gz })
  k.add(k.lathe([[0.075, 0], [0.066, 0.12], [0.058, 0.22], [0.062, 0.28], [0.018, 0.33], [0.034, 0.365], [0.026, 0.4], [0.0, 0.42]], 8), { color: '#d9d4c6', grain: 0.2 }, { y: 0.31, z: gz, s: 1.15, sx: 1.3 }); for (const s of [-1, 1]) k.lamp(s * 0.28, 0.16, gz + 0.3, { power: 0.7, reach: 0.38, color: '#ffd9a8' })
  // tall dipterocarps and tamarinds round the square, fairy lights in some
  for (const [x, z, s] of [[-1.95, 1.6, 0.85], [1.95, 1.55, 0.8], [-2.1, 0.5, 0.95], [2.1, 0.45, 0.95], [-2.05, -0.65, 0.9], [2.1, -0.7, 0.9], [-2, -1.8, 0.95], [2, -1.85, 0.85], [-1.2, -3.35, 0.9], [0.1, -3.5, 0.85], [1.25, -3.3, 0.9], [-2.0, 2.65, 0.75], [2.0, 2.7, 0.72]]) {
    leafy(k, x, z, s * k.rnd(0.92, 1.12), 0.06, { n: 4, detail: 1, leaf: k.pick(['#2f6a3a', '#3f7a3e', '#2c5c3c', '#4a7a3a']) }); for (let i = 0; i < 6; i++) { const a = k.rnd(6.28), q = k.rnd(0.25, 0.42) * s; k.add(spark(0.018), { color: k.pick(['#FFC873', '#ffe6b0', '#ff8a5a', '#7fd0a0']), emit: 0.95, anim: 'twinkle' }, { x: x + Math.cos(a) * q, y: 0.06 + s * k.rnd(0.55, 0.98), z: z + Math.sin(a) * q }) }
  }
  // small festive lights along the gable and the cornices
  const lights = (a: P3, b: P3, n: number) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.add(spark(0.016), { color: '#FFE2A8', emit: 1, anim: 'twinkle' }, { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), z: lerp(a[2], b[2], t) }) } }
  for (const s of [-1, 1]) { lights([s * 0.43, 1.93, 1.19], [0, 2.32, 1.19], 6); lights([s * 0.43, 2.72, 1.28], [s * 1.09, 2.72, 1.28], 7) }
  // neighbours: ochre colonial houses and tall narrow shophouses
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * (2.95 + k.rnd(-0.06, 0.12)), z = 1.75 - i * 0.62, tall = k.rnd() < 0.5; if (Math.hypot(x, z) > 3.9) continue; cottage(k, x, z, 0.07, { w: 0.42, d: 0.36, h: tall ? k.rnd(0.5, 0.75) : k.rnd(0.3, 0.38), rows: tall ? 4 : 2, ry: -s * Math.PI / 2, flat: tall, roof: tall ? '#5b5650' : '#9a4a32', wall: k.pick(['#d9ae5c', '#c7a878', '#8fae9a', '#d39a6a', '#a9b4b8']), sides: [0, 1, 3], lit: 0.7, rise: 0.14 }) }
  // scooters: a river of white and red lights round the garden
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * 6.283 + k.rnd(0.07), q = i % 2 ? 1.28 : 1.46, x = Math.sin(a) * q * 1.05, z = gz + Math.cos(a) * q * 0.85, dir = Math.atan2(Math.cos(a) * 1.05, -Math.sin(a) * 0.85)
    if (z < 1.8 && Math.abs(x) < 1.35 || Math.hypot(x, z) > 4.1) continue; scooter(k, x, z, dir, i % 5 === 0)
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) scooter(k, s * (2.42 + (i % 2) * 0.16), 1.5 - i * 0.7 + k.rnd(-0.12, 0.12), i % 2 ? 0 : Math.PI, i % 4 === 0)
  // planted beds: ferns and ixora under the trees and along the walls, more flowers round the statue
  const LEAF = ['#2f6a3a', '#3f7a3e', '#4f8a46', '#5d8a42'], BLOOM = ['#e8465a', '#f0b03e', '#e27aa8', '#f0e0c8']
  k.foliage(102, () => { const s = k.pick([-1, 1]), z = k.rnd(-3.2, 2.9), x = s * (2.02 + k.rnd(-0.17, 0.17)); return Math.hypot(x, z) > 4 || k.noise(x, z * 1.9 + 3) < -0.25 ? null : [x, z, 0.04, k.rnd(0.12, 0.23)] }, { kinds: ['fern', 'bush', 'fern', 'flower', 'tuft'], leaf: LEAF, blossom: BLOOM })
  k.foliage(56, () => { const s = k.pick([-1, 1]), z = k.rnd(-2.9, 1.15), x = s * k.rnd(1.37, 1.5); return k.noise(x * 3, z * 2.2) < -0.2 ? null : [x, z, 0.05, k.rnd(0.1, 0.17)] }, { kinds: ['flower', 'bush', 'fern'], leaf: LEAF, blossom: BLOOM })
  k.foliage(40, () => { const a = k.rnd(6.283), q = k.rnd(0.32, 0.85); return [Math.sin(a) * q, gz + Math.cos(a) * q * 0.78, 0.08, k.rnd(0.08, 0.14)] }, { kinds: ['flower', 'tuft', 'flower'], leaf: LEAF, blossom: BLOOM })
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) post(k, s * 2.28, 1.95 - i * 1.05, 0.06, 0.42, 0.55); post(k, s * 1.22, 3.45, 0.06, 0.4, 0.55); post(k, s * 0.5, 3.75, 0.06, 0.4, 0.5) }
}

/** A tiny scooter with its rider; every few throw real light on the road. */
function scooter(k: Kit, x: number, z: number, ry: number, lit: boolean) {
  k.in({ x, y: 0.065, z, ry, s: 1.25 }, () => {
    k.add(k.at(spark(0.045), { sz: 1.5, sx: 0.8 }), { color: k.pick(['#b23a48', '#2f6690', '#d8d2c4', '#3a7d5c', '#2b2f38']), metal: 0.3, grain: 0 }, { y: 0.032 }); k.add(k.at(spark(0.036), { sy: 1.3, sx: 0.8 }), { color: k.pick(['#c8553d', '#3f7cac', '#e0b04a', '#7a4b8c', '#d8d2c4']), grain: 0.1 }, { y: 0.085, z: -0.012 }); k.add(spark(0.017), { color: k.pick(['#e8e2d4', '#b23a48', '#3a5a8c']), grain: 0 }, { y: 0.13, z: -0.008 })
    k.add(spark(0.017), { color: '#FFF0CE', emit: 1 }, { y: 0.06, z: 0.06 }); k.add(spark(0.012), { color: '#ff3a2a', emit: 0.9 }, { y: 0.05, z: -0.06 }); if (lit) k.lamp(0, 0.07, 0.13, { power: 0.35, reach: 0.3, color: '#ffe2b0' })
  })
}
