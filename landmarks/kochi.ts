import * as THREE from 'three'
import { type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The cantilevered fishing nets (cheena vala) of Fort Kochi, on the harbour mouth, seen from the water to the north-west.
// Each one pivots on a timber stage: two leaning legs, four bowed arms that hold the corners of the net, and stones on ropes as counterweight.
// Paper star lanterns hang in the trees and on the stage, as they do here in December.
export const meta = { viewFrom: 333, height: 4.2, radius: 4.5 }
export const bakeOptions = { fine: 0.34, coarse: 1.5 }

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
  // inside this space +z is north, out to sea, and +x is west
  k.in({ ry: Math.PI }, () => shore(k))
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.17) }
}

function shore(k: Kit) {
  const coast = (x: number) => -0.45 + 0.22 * Math.sin(x * 1.1 + 0.5) + 0.12 * k.noise(x * 1.6, 2)
  const height = (x: number, z: number) => { const d = coast(x) - z; return lerp(-0.12, 0.2 + 0.05 * k.noise(x * 1.5, z * 1.5) + 0.12 * smooth(0.6, 2, d), smooth(-0.35, 0.3, d)) }
  k.island({ rings: 20, height, grain: 0.95, moss: 0.35, color: (x, z, y) => mix('#a98a5e', mix('#4c6a33', '#6d5a3a', 0.5 + 0.5 * k.noise(x * 2.2, z * 2.2)), smooth(0.45, 0.95, coast(x) - z)) })
  k.water(seaDisc(), { color: '#0d4250', foam: 0.1 })
  const wood = (c = '#7a5b3c') => ({ color: k.pick([c, '#6b4d32', '#86684a']), grain: 0.7, moss: 0.08 }), rope = { color: '#b09a74', grain: 0.3 }
  /** a five-pointed paper star, lit from inside */
  const star = (x: number, y: number, z: number, r: number, color: string, power = 0.7) => {
    const p: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; p.push([Math.cos(a) * q, Math.sin(a) * q]) }
    const l: P3[] = []; for (let i = 0; i < 10; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % 10]; l.push([0, 0, r * 0.3], [a, b, 0], [c, d, 0], [0, 0, -r * 0.3], [c, d, 0], [a, b, 0]) }
    k.add(k.soup(l), { color, emit: 0.8, anim: 'twinkle' }, { x, y, z, ry: k.rnd(0.2, 1.1) }); k.lamp(x, y - 0.02, z, { color, power, reach: 0.75 })
  }

  /** One net. lift 1 = raised, 0 = the net resting in the water. */
  const net = (lift: number, lines: number, full: boolean) => {
    const leanF = lerp(1.05, 0.38, lift), Lm = 3.55, A: P3 = [0, 0.4 + Math.cos(leanF) * Lm, 0.15 + Math.sin(leanF) * Lm], leanB = lerp(0.12, 0.62, lift), B: P3 = [0, 0.4 + Math.cos(leanB) * 2.7, -0.15 - Math.sin(leanB) * 2.7]
    // stage of split timber on piles
    for (let i = 0; i < 9; i++) k.add(k.box(1.25, 0.035, 0.13, 0), wood('#8a6a48'), { y: 0.34, z: 0.55 - i * 0.145, ry: k.rnd(-0.03, 0.03) })
    for (const x of [-0.52, 0.52]) { for (const z of [0.5, 0, -0.5]) k.add(k.bar([x, -0.12, z], [x * 0.95, 0.36, z], 0.035, 5), wood('#5b432e')); k.add(k.bar([x, 0.31, 0.65], [x, 0.31, -0.7], 0.026, 4), wood()) }
    k.add(k.bar([-0.72, 0.42, 0.1], [0.72, 0.42, 0.1], 0.045, 6), wood('#5b432e'))
    // leaning legs with cross pieces, and the back mast that carries the stones
    for (const s of [-1, 1]) {
      k.add(k.tube([[s * 0.5, 0.4, 0.12], [s * 0.3, lerp(0.4, A[1], 0.45) + 0.03, lerp(0.15, A[2], 0.45)], [s * 0.03, A[1] + 0.12, A[2] + 0.04]], 0.058, 5, true, 6), wood('#8a6a48'))
      k.add(k.tube([[s * 0.42, 0.4, -0.1], [s * 0.24, lerp(0.4, B[1], 0.5), lerp(-0.15, B[2], 0.5) - 0.05], [s * 0.03, B[1] + 0.08, B[2] - 0.03]], 0.047, 5, true, 5), wood())
    }
    for (const t of [0.22, 0.44, 0.64]) k.add(k.bar([-0.5 * (1 - t) - 0.04, lerp(0.4, A[1], t), lerp(0.15, A[2], t)], [0.5 * (1 - t) + 0.04, lerp(0.4, A[1], t), lerp(0.15, A[2], t)], 0.02, 4), wood())
    for (const t of [0.3, 0.6]) k.add(k.bar([-0.42 * (1 - t), lerp(0.4, B[1], t), lerp(-0.15, B[2], t)], [0.42 * (1 - t), lerp(0.4, B[1], t), lerp(-0.15, B[2], t)], 0.017, 4), wood())
    for (const s of [-1, 1]) k.add(k.tube([[s * 0.03, A[1], A[2]], [s * 0.05, lerp(A[1], B[1], 0.5) - 0.1, lerp(A[2], B[2], 0.5)], [s * 0.03, B[1], B[2]]], 0.011, 3, true, 5), rope)
    for (let i = 0; i < 6; i++) {
      const x = (i % 2 ? 1 : -1) * (0.07 + 0.05 * i), y = B[1] - 0.35 - i * 0.24, z = B[2] - 0.05 + (i % 3) * 0.1, top: P3 = [x * 0.3, B[1] - 0.02, B[2]]
      k.add(k.bar(top, [x, y + 0.07, z], 0.009, 3), rope); k.add(lump(k, k.rnd(0.085, 0.12), 0.9, 0.5, 7, 5), { color: k.pick(['#8f8778', '#a0937d', '#7d776c']), grain: 1, moss: 0.25 }, { x, y, z })
    }
    // four bowed arms and the net
    const half = 1.42, cz = A[2] + 0.42, cy = lerp(0.12, 2.12, lift), C = (a: number, b: number): P3 => [a * half, cy + b * 0.1 * lift, cz + b * half]
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const c = C(a, b), m = (t: number, up: number): P3 => [lerp(A[0], c[0], t), lerp(A[1], c[1], t) + up, lerp(A[2], c[2], t)]; k.add(k.tube([[0, A[1] + 0.06, A[2]], m(0.3, 0.22), m(0.62, 0.3), m(0.86, 0.17), [c[0] * 1.03, c[1] - 0.03, c[2]]], 0.038, 5, true, 9), wood('#a5814f')); if (full) k.add(k.bar([0, A[1] + 0.4, A[2] + 0.1], m(0.62, 0.3), 0.007, 3), rope) }
    if (full) k.add(k.bar([0, A[1], A[2]], [0, A[1] + 0.46, A[2] + 0.1], 0.02, 4), wood())
    const N = (u: number, v: number): P3 => {
      const a = u * 2 - 1, b = v * 2 - 1, pinch = 1 - 0.16 * ((1 - a * a) * Math.abs(b) ** 3 + (1 - b * b) * Math.abs(a) ** 3), bag = (1 - a * a) * (1 - b * b)
      return [a * half * pinch, Math.max(0.03, cy + b * 0.1 * lift - lift * (0.13 * (2 - a * a - b * b) + 0.62 * bag ** 0.8)), cz + b * half * pinch]
    }
    const seg = full ? 10 : 6
    for (let i = 0; i <= lines; i++) for (const w of [0, 1]) { const t = i / lines, edge = i === 0 || i === lines; k.add(k.tube(Array.from({ length: seg + 1 }, (_, j) => (w ? N(t, j / seg) : N(j / seg, t))), edge ? 0.016 : 0.0065, 3, true, seg), { color: edge ? '#d2bb8c' : '#c3cfc6', grain: 0.1, anim: 'sway' }) }
    return { A, B, cz, cy }
  }

  // the raised net in front, one dipping into the tide, two more down the shore
  k.in({ x: 0.85, z: 0.1 }, () => {
    const n = net(1, 15, true)
    for (const [x, z, c, arms, skirt] of [[-0.3, -0.12, '#d8d2c4', 'up'], [0.28, -0.3, '#3a7d8c', 'forward'], [0.05, -0.55, '#c9643c', 'up']] as [number, number, string, 'up' | 'forward', boolean?][]) k.figure(x, z, { y: 0.375, ry: Math.PI + k.rnd(-0.4, 0.4), s: 1.5, coat: c, arms, skirt: true, legs: '#d8d2c4' })
    // warm light under the net, so the mesh glows and the arms stand out
    k.lamp(0, 0.75, n.cz - 0.2, { power: 1.5, reach: 1.1, color: '#FFB765' }); k.lamp(-0.7, 1.0, n.cz + 0.5, { power: 0.9, reach: 0.9, color: '#FFB765' }); k.lamp(0.7, 1.0, n.cz + 0.6, { power: 0.9, reach: 0.9, color: '#FFB765' }); k.lamp(0.2, 2.75, 1.1, { power: 1.1, reach: 0.9, color: '#FFC27a' })
    for (const x of [-0.6, 0.6]) { k.add(k.bar([x, 0.36, 0.52], [x, 0.86, 0.52], 0.013, 4), wood()); k.add(k.box(0.07, 0.1, 0.07, 0), { color: '#FFB24A', emit: 0.9, anim: 'flicker' }, { x, y: 0.72, z: 0.58 }); k.lamp(x, 0.76, 0.62, { power: 1.3, reach: 0.8 }) }
    k.lamp(0.1, 0.8, -0.75, { power: 1.2, reach: 0.8, color: '#FFA850' })
    star(n.A[0], n.A[1] + 0.62, n.A[2] + 0.12, 0.17, '#FFD27a', 1.0)
  })
  k.in({ x: -1.75, z: 0.0, s: 0.74 }, () => { net(0.12, 7, false); k.lamp(0, 0.8, 0.9, { power: 1.1, reach: 0.9, color: '#FFB060' }); k.lamp(0, 0.7, -0.6, { power: 1.0, reach: 0.7 }) })
  k.in({ x: -3.05, z: 0.05, s: 0.56 }, () => { net(0.95, 8, false); k.lamp(0, 0.8, 0.9, { power: 1.2, reach: 0.9, color: '#FFB060' }) })

  // rain trees: short trunk, wide level branches, a broad umbrella of leaves
  const rainTree = (x: number, z: number, h: number, R: number) => k.in({ x, z, y: height(x, z) - 0.03 }, () => {
    k.add(k.tube([[0, 0, 0], [0.05, h * 0.2, 0.02], [0, h * 0.42, 0]], 0.13 * h * 0.5, 7, true, 4), { color: '#6a523d', grain: 1, moss: 0.4 })
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + k.rnd(0.3), r = R * k.rnd(0.55, 0.8); k.add(k.tube([[0, h * 0.38, 0], [Math.cos(a) * r * 0.4, h * 0.6, Math.sin(a) * r * 0.4], [Math.cos(a) * r, h * 0.8, Math.sin(a) * r]], 0.035 * h * 0.5, 4, true, 4), { color: '#5d4836', grain: 0.9, moss: 0.3 }) }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.3) / 26), r = q * R; k.add(lump(k, R * k.rnd(0.27, 0.4), 0.5, 0.9, 8, 5), { color: k.pick(['#2f6a3a', '#3f7d3c', '#2c6138', '#4f8640', '#5b8a44']), grain: 0.9, anim: 'sway' }, { x: Math.cos(a) * r, y: h * (1.0 - 0.2 * q * q) + k.rnd(-0.05, 0.05), z: Math.sin(a) * r }) }
  })
  rainTree(-1.05, -1.95, 2.1, 1.25); rainTree(1.9, -2.0, 1.75, 1.05)
  for (const [x, y, z, r, c] of [[-1.75, 1.2, -1.35, 0.15, '#ff5a48'], [-0.95, 1.05, -1.1, 0.17, '#FFC35a'], [-0.3, 1.25, -1.5, 0.14, '#ff7ab0'], [1.35, 1.0, -1.45, 0.14, '#FFC35a'], [2.0, 0.95, -1.25, 0.15, '#ff5a48'], [2.6, 1.05, -1.7, 0.13, '#7fd0ff']] as [number, number, number, number, string][]) { k.add(k.bar([x, y + r, z], [x, y + 0.75, z], 0.005, 3), rope); star(x, y, z, r, c, 0.8) }

  // old trading houses with tiled roofs, verandas lit
  for (const [x, z, w, d, h, ry, c] of [[-2.55, -1.7, 0.8, 0.5, 0.42, 0.15, '#d9c49a'], [0.35, -1.95, 1.0, 0.55, 0.5, -0.05, '#c98f62'], [-0.1, -3.0, 0.8, 0.5, 0.55, 0.1, '#d8cbb0'], [2.95, -1.15, 0.6, 0.45, 0.36, -0.4, '#b9c0a4'], [1.1, -3.05, 0.7, 0.45, 0.42, -0.2, '#caa46c']] as number[][] as [number, number, number, number, number, number, string][]) k.in({ x, z, ry, y: height(x, z) - 0.03 }, () => {
    k.add(k.box(w, h, d, 0), { color: c, grain: 0.5, moss: 0.15 }); k.add(k.frustum(w * 1.22, d * 1.35, w * 0.6, 0.02, h * 0.62), { color: '#a04a2c', grain: 0.85, moss: 0.25 }, { y: h })
    k.add(k.hull([[-w * 0.58, h * 0.62, d * 0.5], [w * 0.58, h * 0.62, d * 0.5], [w * 0.62, h * 0.48, d * 0.5 + 0.16], [-w * 0.62, h * 0.48, d * 0.5 + 0.16], [w * 0.58, h * 0.65, d * 0.5], [-w * 0.58, h * 0.65, d * 0.5]]), { color: '#8f4229', grain: 0.8, moss: 0.2 })
    const n = Math.round(w * 5); for (let i = 0; i < n; i++) { const X = (i + 0.5) / n * w - w / 2; k.window(X, h * 0.06, d / 2, w / n * 0.48, h * 0.36, { emit: k.rnd(0.35, 0.7) }); k.add(k.bar([X + w / n / 2, 0, d / 2 + 0.14], [X + w / n / 2, h * 0.5, d / 2 + 0.14], 0.01, 4), '#d8cbb0') }
    k.lamp(0, h * 0.3, d / 2 + 0.3, { power: 0.9, reach: 0.6 })
  })
  for (const [x, z, s] of [[-3.25, -1.2, 0.85], [-1.9, -2.9, 0.95], [2.65, -2.45, 0.9], [3.3, -0.95, 0.75], [0.75, -3.4, 0.85], [-2.95, -2.2, 0.8]] as P3[]) palm(k, x, z, height(x, z) - 0.02, s, 9)
  // laterite boulders of the sea wall, the promenade lamps, fishing boats
  for (let i = 0; i < 34; i++) { const x = lerp(-3.7, 3.7, (i + k.rnd(0.8)) / 34), z = coast(x) + k.rnd(-0.02, 0.24); if (Math.hypot(x, z) < 4) k.add(lump(k, k.rnd(0.09, 0.17), 0.75, 0.7, 6, 4), { color: k.pick(['#6d5444', '#7b5c47', '#5c4c42']), grain: 1, moss: 0.35 }, { x, z, y: 0.06, ry: k.rnd(6) }) }
  for (const x of [-3.1, -2.4, -1.25, -0.6, 1.35, 1.95, 2.6, 3.2]) k.lantern(x, coast(x) - 0.42, { y: height(x, coast(x) - 0.42) - 0.02, h: 0.34, power: 0.9 })
  const boat = (x: number, z: number, ry: number, s: number, c: string) => k.in({ x, z, ry, s, y: 0.02 }, () => {
    const side = (u: number, v: number): P3 => { const t = 1 - u * 2, w = 0.15 * (1 - Math.abs(t) ** 2.6), a = (v - 0.5) * 2; return [t * 0.62, 0.02 + 0.13 * Math.abs(a) ** 1.6 + 0.2 * Math.abs(t) ** 4, a * w] }
    k.add(sheet(12, 4, side), { color: c, grain: 0.5, anim: 'bobbing' }); for (const t of [-0.25, 0.1, 0.35]) k.add(k.box(0.04, 0.015, 0.24, 0), { color: '#8a6a48', anim: 'bobbing' }, { x: t, y: 0.11 })
    k.add(k.bar([0.45, 0.12, 0], [0.45, 0.4, 0], 0.01, 4), { color: '#6b4d32', anim: 'bobbing' }); k.add(k.box(0.05, 0.07, 0.05, 0), { color: '#FFB24A', emit: 0.9, anim: 'flicker' }, { x: 0.45, y: 0.36 }); k.lamp(0.42, 0.34, 0, { power: 0.8, reach: 0.6 })
  })
  boat(2.75, 0.75, 0.4, 0.95, '#2f7f88'); boat(3.2, 0.1, 0.2, 0.75, '#a5432e'); boat(-0.9, 2.6, -0.2, 0.9, '#3d7a4a')
  // the four lights the water mirrors: low, dim and spread out, so that the sea stays dark between them
  for (const [x, z, c] of [[0.85, 0.7, '#a86a2c'], [-1.2, -1.0, '#8a4a2a'], [1.95, -1.2, '#80502a'], [-2.6, 0.2, '#7a4c22']] as [number, number, string][]) k.lamp(x, -1.7, z, { power: 3.2, reach: 1.4, color: c })
  for (let i = 0; i < 9; i++) k.mist(k.rnd(-3.4, 3.4), k.rnd(0.1, 0.25), k.rnd(0.6, 3.2), k.rnd(0.4, 0.7), 0.13, '#a9c8d8')
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-3, 3), k.rnd(0.6, 1.2), -3.0, k.rnd(0.7, 1.0), 0.2, '#9fc4dc')
  // the gardens of Fort Kochi: ferns and grass behind the sea wall, crotons and hibiscus at the verandas, banana clumps
  const houses: [number, number, number][] = [[-2.55, -1.7, 0.52], [0.35, -1.95, 0.62], [-0.1, -3, 0.5], [2.95, -1.15, 0.42], [1.1, -3.05, 0.46]], leaf = ['#2f6b3a', '#3f7d3c', '#4f8640', '#2c6138', '#6a9444']
  const bed = (x: number, z: number, s: number, cut: number): [number, number, number, number] | null => z > coast(x) - 0.24 || Math.hypot(x, z) > 4 || houses.some(h => Math.hypot(h[0] - x, (h[1] - z) * 1.3) < h[2]) || k.noise(x * 2 + 5, z * 2) < cut ? null : [x, z, height(x, z) - 0.03, s]
  k.foliage(130, () => { const x = k.rnd(-3.8, 3.8); return bed(x, coast(x) - k.rnd(0.26, 0.62), k.rnd(0.12, 0.22), -0.15) }, { kinds: ['tuft', 'fern', 'bush', 'tuft', 'flower'], leaf, blossom: ['#e8468a', '#f0c03e', '#e8603e'] })
  k.foliage(180, () => bed(k.rnd(-3.8, 3.8), k.rnd(-3.7, -0.9), k.rnd(0.15, 0.32), -0.1), { kinds: ['bush', 'fern', 'fern', 'bush', 'flower'], leaf, blossom: ['#e8468a', '#f0c03e', '#e9e2d4', '#e8603e'] })
}
