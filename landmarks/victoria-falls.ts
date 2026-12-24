import * as THREE from 'three'
import { type Kit, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Victoria Falls, Mosi-oa-Tunya, seen from the south, looking north across the First Gorge.
// West to east: Devil's Cataract, Cataract Island, Main Falls, Livingstone Island, Horseshoe Falls, Rainbow Falls, Eastern Cataract.
// The 1905 steel arch bridge stands in front, over the gorge where the river leaves. A lunar rainbow is really seen here at full moon.
export const meta = { viewFrom: 180, height: 3.7, radius: 4.5 }
export const bakeOptions = { fine: 0.3, coarse: 1.4 }

const LIP = 2.85
const snap = (v: number) => Math.round(v * 1024) / 1024 // short numbers pack smaller
// x, half width, how far it sticks out, and the stretch of the wall (0 foot, 1 lip) where it breaks through the water
const NOSES: [number, number, number, number, number][] = [[-2.4, 0.2, 0.5, 0, 1.2], [-0.05, 0.23, 0.56, 0, 1.2], [1.12, 0.12, 0.44, 0, 1.2], [2.28, 0.14, 0.46, 0, 1.2], [-1.52, 0.1, 0.36, 0.52, 1.2], [-0.86, 0.13, 0.42, 0, 0.42], [0.55, 0.09, 0.36, 0, 0.3], [1.72, 0.1, 0.38, 0.0, 0.5], [-1.95, 0.1, 0.36, 0, 0.35], [-3.5, 0.3, 0.45, 0, 1.2], [3.5, 0.3, 0.45, 0, 1.2]]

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
  const ease = (x: number, z: number) => smooth(1, 0.8, Math.hypot(x, z) / 4.5)
  const nose = (x: number, v = 1) => {
    let s = 0
    for (const [c, w, d, a, b] of NOSES) { const wide = w * (1.45 - 0.5 * v + 0.55 * k.noise(v * 5 + c * 9, 2)); s = Math.max(s, d * smooth(wide * 1.4, wide * 0.45, Math.abs(x - c + 0.09 * k.noise(v * 4, c * 7))) * smooth(a - 0.12, a + 0.02, v) * smooth(b + 0.12, b - 0.02, v)) }
    return s
  }
  const edge = (x: number) => -0.42 + 0.15 * Math.sin(x * 1.5 + 0.8) + 0.12 * k.noise(x * 1.9, 3.3) - 0.22 * smooth(0.45, 0, Math.abs(x - 0.6))
  const lip = (x: number) => LIP - 0.2 * smooth(-2.5, -2.75, x) + 0.03 * k.noise(x * 3, 1)
  const chan = (z: number) => 0.16 * Math.sin(z * 1.6)
  const isle = (x: number, z: number) => { let s = 0; for (const [cx, cz, rx, rz] of ISLES) s = Math.max(s, smooth(1, 0.55, Math.hypot((x - cx) / rx, (z - cz) / rz))); return s }
  const ISLES: [number, number, number, number][] = [[-2.4, -1.0, 0.3, 0.75], [-0.05, -1.05, 0.34, 0.8], [1.09, -0.95, 0.15, 0.4], [2.26, -1.0, 0.2, 0.5], [-1.3, -1.9, 0.42, 0.3], [1.5, -2.1, 0.5, 0.32], [0.3, -2.7, 0.5, 0.3], [-2.2, -2.5, 0.4, 0.3]]
  const height = (x: number, z: number) => {
    const wob = k.fbm(x * 1.7, z * 1.7, 3)
    const back = smooth(edge(x) - 0.12, edge(x) - 0.34, z) * (lip(x) - 0.1 + isle(x, z) * 0.2)
    const rim = smooth(1.35, 1.75, z + 0.35 * wob) * smooth(0.98, 1.32, Math.abs(x - chan(z)) + 0.25 * wob)
    return Math.max(back, 0.02 + rim * (0.98 + 0.14 * wob + 0.12 * smooth(1.3, 2.6, Math.abs(x))))
  }
  k.island({ rings: 30, height, grain: 1, moss: 0.35, color: (x, z, y, steep) => {
    const rock = mix('#3c3029', '#7c5f49', 0.5 + 0.5 * Math.sin(y * 15 + 3 * k.noise(x * 3, z * 3))), green = mix('#25502c', '#4c7434', 0.5 + 0.5 * k.noise(x * 3, z * 3))
    return y < 0.06 ? '#2e3a36' : mix(green, rock, smooth(0.7, 1.5, steep + 0.4 * k.noise(x * 4, z * 4)))
  } })

  // the basalt face, cracked into upright columns, with the island noses standing forward
  const faceZ = (x: number, v: number) => {
    const crack = Math.abs(k.noise(x * 7.5, 5)) * 0.1 + Math.abs(k.noise(x * 17, 9, v * 2)) * 0.045, ledge = 0.05 * k.noise(x * 2.5, v * 6, 4)
    return edge(x) + 0.13 * (1 - v) + nose(x, v) * (1.15 - 0.3 * v) - crack + ledge
  }
  k.add(sheet(112, 11, (u, v) => {
    const x = lerp(-3.75, 3.75, u), w = Math.min(1, v / 0.86), z = v > 0.86 ? faceZ(x, 1) - (v - 0.86) * 3.6 : faceZ(x, w)
    return [x, (w * lip(x) + (v > 0.86 ? 0.02 + nose(x) * 0.12 : 0)) * ease(x, z), z]
  }, ([x, y]) => { return mix(mix('#352b26', '#8a6448', 0.5 + 0.5 * Math.sin(y * 13 + 3 * k.noise(x * 4, y * 2))), '#3f6a35', smooth(LIP * 0.88, LIP * 1.01, y + 0.15 * k.noise(x * 8, 3)) * smooth(0.1, 0.3, nose(x))) }), { color: '#ffffff', grain: 1, moss: 0.3, vary: 0 })

  // the curtains
  const fall = (a: number, b: number, off: number, foot: number) => k.water(sheet(Math.round((b - a) * 12), 6, (u, v) => {
    const x = lerp(a, b, u), z0 = edge(x) + off, fold = 0.075 * k.noise(x * 5.5, 2) + 0.04 * k.noise(x * 14, 6)
    const d = Math.max(0, (v - 0.14) / 0.86), y = v < 0.14 ? lip(x) + 0.035 - 0.03 * (v / 0.14) ** 2 : lerp(lip(x) + 0.005, foot, d)
    const z = v < 0.14 ? lerp(z0 - 0.4, z0 + 0.06, v / 0.14) : z0 + 0.06 + 0.24 * Math.sqrt(d) + fold * smooth(0, 0.35, d)
    return [x, y * ease(x, z), z]
  }, undefined, (u, v) => { const x = lerp(a, b, u); return [snap(x * 0.42 + 0.06 * k.noise(x * 2, v * 2.5)), snap((1 - v) * -LIP * 0.8 + 0.5 * k.noise(x * 3, 8))] }), { color: '#86b4c6', foam: 1, fall: 1 })
  fall(-3.35, 3.35, 0, 0.08)
  // the wide river above, sliding between its palm islands
  // (a solid, wet surface: the water shader would mirror the floodlights that stand below the cliff)
  k.add(sheet(16, 8, (u, v) => { const x = lerp(-3.6, 3.6, u), z = lerp(edge(x) - 0.3, -Math.sqrt(Math.max(0.2, 3.72 ** 2 - x * x)), v); return [x, LIP * ease(x, z) + 0.012 - 0.16 * smooth(3.45, 3.72, Math.hypot(x, z)), z] }), { color: '#2b6480', metal: 0.45, grain: 0.35, vary: 0 })
  // the gorge: white water, then the river turning south
  k.water(seaDisc(4.38, 0.1, 26), { color: '#0d4852', foam: 0.14 })
  k.water(sheet(34, 3, (u, v) => { const x = lerp(-3.4, 3.4, u); return [x, (0.24 - 0.13 * v + 0.05 * k.noise(x * 5, v * 3)) * ease(x, 0), edge(x) + 0.15 + v * 0.75] }), { color: '#5d8d9c', foam: 1 })
  for (let i = 0; i < 26; i++) { const x = k.rnd(-3, 3), z = edge(x) + k.rnd(0.35, 0.75) + nose(x) * 0.5; k.add(lump(k, k.rnd(0.07, 0.17), 0.8, 0.7, 6, 4), { color: k.pick(['#4b3c33', '#5b483b', '#3a322d']), grain: 1, moss: 0.25 }, { x, z, y: 0.09, ry: k.rnd(6) }) }
  for (let i = 0; i < 12; i++) { const z = k.rnd(1.5, 3.6), s = k.pick([-1, 1]); k.add(lump(k, k.rnd(0.07, 0.14), 0.8, 0.7, 6, 4), { color: '#4d4038', grain: 1, moss: 0.25 }, { x: chan(z) + s * k.rnd(0.85, 1.05), z, y: 0.09, ry: k.rnd(6) }) }

  // cheap leafy crowns: rainforest on the rim, fed all year by the spray
  const bush = (x: number, z: number, s: number, y: number) => {
    k.add(k.cyl(0.02 * s, 0.035 * s, 0.6 * s, 3, true), { color: '#4a3828', grain: 0.6 }, { x, y, z })
    for (let i = 0; i < 3; i++) { k.add(lump(k, s * k.rnd(0.26, 0.4), 0.75, 0.45, 6, 4), { color: k.pick(['#2b6136', '#38743a', '#234f30', '#4a7d3a']), grain: 0.8, anim: 'sway' }, { x: x + k.rnd(-0.2, 0.2) * s, y: y + s * k.rnd(0.5, 0.85), z: z + k.rnd(-0.2, 0.2) * s }) }
  }
  for (let i = 0; i < 26; i++) { const x = k.rnd(-3.3, 3.3), z = k.rnd(1.6, 3.2), y = height(x, z); if (y > 0.8 && Math.hypot(x, z) < 3.55 && Math.abs(z - 2.62) > 0.16) bush(x, z, k.rnd(0.3, 0.5) * (Math.abs(x) < 1.7 ? 0.75 : 1), y - 0.02) }
  for (const [cx, cz, rx, rz] of ISLES) for (let i = 0; i < Math.ceil(rx * rz * 8); i++) { const a = k.rnd(6.28), r = Math.sqrt(k.rnd(0.4)); const x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz; bush(x, z, k.rnd(0.28, 0.46), LIP * ease(x, z) + 0.05) }
  // undergrowth: ferns, creepers and flowers in clumps on the wet rim, the islands and down the gorge walls
  const lush = { leaf: ['#2f6b3a', '#4a7d3a', '#255236', '#5f8f45'], blossom: ['#e8a04a', '#d8566a', '#f0e2c0'] }
  k.foliage(300, () => { const x = k.rnd(-3.7, 3.7), z = k.rnd(1.45, 3.7), y = height(x, z) * ease(x, z), r = Math.hypot(x, z); return r > 3.95 || y < 0.3 || Math.abs(z - 2.62) < 0.15 && Math.abs(x) < 1.7 || k.noise(x * 2.3, z * 2.3, 5) < -0.15 ? null : [x, z, y - 0.02, k.rnd(0.11, 0.25)] }, { ...lush, kinds: ['bush', 'fern', 'fern', 'flower', 'tree'] })
  k.foliage(80, () => { const [cx, cz, rx, rz] = k.pick(ISLES), a = k.rnd(6.28), q = Math.sqrt(k.rnd()) * 0.95, x = cx + Math.cos(a) * q * rx, z = cz + Math.sin(a) * q * rz; return [x, z, LIP * ease(x, z) + 0.02, k.rnd(0.12, 0.26)] }, { ...lush, kinds: ['bush', 'fern', 'tree'] })
  k.foliage(60, () => { const [x0, w, , a0] = k.pick(NOSES), v = k.rnd(0.25, 0.95), x = x0 + k.rnd(-w, w) * 0.8; return a0 > 0.1 || Math.abs(x0) > 3 || nose(x, v) < 0.2 ? null : [x, faceZ(x, v) - 0.01, v * lip(x), k.rnd(0.07, 0.15)] }, { ...lush, kinds: ['bush', 'fern', 'tuft'] })
  for (const [x, z, s] of [[-2.32, -0.8, 0.36], [-0.12, -0.75, 0.42], [0.1, -1.1, 0.34], [2.3, -0.85, 0.3], [-1.2, -1.85, 0.36], [1.5, -2.0, 0.36], [-1.75, 1.95, 0.34], [2.0, 2.0, 0.36]] as P3[]) palm(k, x, z, z < 0 ? LIP + 0.04 : height(x, z) - 0.02, s)

  // the bridge: one trussed steel arch from wall to wall, the road and the railway on top
  k.in({ x: chan(2.62), z: 2.62 }, () => {
    const D = 1.13, S = 1.12, N = 12, steel = { color: '#93a0a2', metal: 0.55, grain: 0.2 }, low = (t: number) => 0.33 + (0.86 - 0.33) * (1 - (2 * t - 1) ** 2), X = (t: number) => lerp(-S, S, t), up = (t: number) => 0.62 + (0.99 - 0.62) * (1 - (2 * t - 1) ** 2)
    k.add(k.box(3.1, 0.045, 0.24, 0), { color: '#6f6a62', grain: 0.4 }, { y: D })
    for (const z of [-0.1, 0.1]) for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N
      k.add(k.bar([X(a), low(a), z], [X(b), low(b), z], 0.02), steel); k.add(k.bar([X(a), up(a), z], [X(b), up(b), z], 0.016), steel)
      k.add(k.bar([X(a), low(a), z], [X(a), D, z], 0.009, 3), steel); k.add(k.bar(i < N / 2 ? [X(a), up(a), z] : [X(a), low(a), z], i < N / 2 ? [X(b), low(b), z] : [X(b), up(b), z], 0.009, 3), steel)
    }
    for (const z of [-0.125, 0.125]) k.add(k.box(3.0, 0.012, 0.01, 0), steel, { y: D + 0.1, z })
    // the evening train, crossing slowly
    k.in({ y: D + 0.045, x: -0.1 }, () => k.row(4, 0.27, i => {
      k.add(k.box(0.25, 0.1, 0.09, 0), { color: i === 3 ? '#1f4a44' : '#7c3a24', grain: 0.15 }, { y: 0.02 }); k.add(k.box(0.255, 0.014, 0.1, 0), '#d6c39a', { y: 0.12 })
      for (const s of [0, Math.PI]) for (const x of [-0.08, 0, 0.08]) k.window(x * (s ? -1 : 1), 0.055, s ? -0.045 : 0.045, 0.05, 0.036, { ry: s, emit: 0.85, color: '#FFC070' })
      if (i === 3) k.lamp(0.24, 0.08, 0, { power: 0.8, reach: 0.4, color: '#FFD9A0' })
    }))
    for (const x of [-0.8, 0, 0.8]) k.lamp(x, 0.45, 0.3, { power: 0.7, reach: 0.55, color: '#FFB765' })
    for (const x of [-1.25, 1.25]) { k.lamp(x, 1.35, 0.28, { power: 0.8, reach: 0.6 }); k.lamp(x * 0.86, 0.35, 0.35, { power: 0.9, reach: 0.6, color: '#FFA04a' }) }
  })
  // lanterns along the rainforest path, and a few thatched roofs on either side
  for (const [x, z] of [[-1.55, 1.75], [-2.2, 1.72], [-2.85, 1.7], [1.7, 1.78], [2.4, 1.75], [-1.6, 3.0], [1.7, 3.0]]) k.lantern(x, z, { y: height(x, z) - 0.01, h: 0.2, power: 0.8 })
  for (const [x, z] of [[-1.75, 2.35], [-2.15, 2.75], [1.8, 2.3], [2.2, 2.85]]) k.in({ x, z, y: height(x, z) - 0.02, ry: k.rnd(-0.4, 0.4) }, () => {
    k.add(k.cyl(0.12, 0.12, 0.14, 9), { color: '#b08d64', grain: 0.6 }); k.add(k.cone(0.2, 0.17, 9), { color: '#8f7443', grain: 0.9 }, { y: 0.13 }); k.window(0, 0.02, 0.115, 0.06, 0.09, { emit: 0.9 }); k.lamp(0, 0.1, 0.24, { power: 0.6, reach: 0.4 })
  })

  for (const [x, z] of [[-1.05, 3.45], [1.2, 3.4], [-2.2, 3.75], [2.3, 3.7]]) k.lamp(x, 0.3, z, { power: 1.1, reach: 0.7, color: '#FFA550' })
  // floodlights at the foot of the falls: gold at the bottom, moonlight at the top
  for (const [x, p] of [[-1.75, 2.3], [-0.6, 2.2], [1.75, 2.3], [0.62, 2.2]]) k.lamp(x, 0.28, edge(x) + 0.62, { power: p * 0.62, reach: 1.1, color: '#FFAE55' })
  for (const x of [-2.9, -2.4, -0.05, 1.09, 2.26, 2.9]) k.lamp(x, 0.35, edge(x) + 0.85, { power: 1.9, reach: 0.75, color: '#FF9C46' })

  // the smoke that thunders: spray standing above the lip, and a lunar rainbow in it
  for (let i = 0; i < 9; i++) { const x = -2.7 + i * 0.67; k.mist(x, 0.62 + k.rnd(0.25), edge(x) + 0.85, k.rnd(0.55, 0.8), 0.55, '#f3e3cd') }
  for (const [x, y, s, a] of [[-1.6, 2.95, 0.9, 0.42], [-1.0, 3.45, 1.0, 0.36], [-1.5, 4.0, 0.9, 0.2], [0.55, 2.95, 0.8, 0.42], [0.95, 3.5, 0.95, 0.32], [1.9, 3.0, 0.85, 0.36], [-2.7, 2.9, 0.7, 0.3]]) k.mist(x, y, -0.3, s, a, '#dbe8f0')
  for (let i = 0; i < 11; i++) { const a = lerp(0.5, 2.2, i / 10); for (const [r, c] of [[2.72, '#ffb08c'], [2.5, '#9cc0ff']] as [number, string][]) k.mist(0.1 + Math.cos(a) * r, 1.3 + Math.sin(a) * r, 0.2, 0.36, 0.3 * Math.sin((Math.PI * (i + 0.7)) / 11.4), c) }
  for (const [x, y] of [[-1.4, 2.3], [0.2, 2.45], [1.7, 2.2]]) k.mist(x, y, -3.75, 0.95, 0.3, '#b8d0e0')
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.0), 0.18) }
}
