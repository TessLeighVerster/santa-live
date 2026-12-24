import { type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Lions Gate Bridge over the First Narrows, seen from the west. Stanley Park and its bluff on the right (south), West and North Vancouver on the left (north),
// the North Shore mountains behind with the twin peaks of the Lions. Real sizes: towers 111 m, main span 473 m; the towers are made taller here.
export const meta = { viewFrom: 240, height: 3.7, radius: 4.5 }
export const bakeOptions = { fine: 0.36, coarse: 1.4 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** A conifer for 18 points: three open cones with soft normals, paler towards the tips. */
function fir(k: Kit, x: number, z: number, y: number, s: number, leaf: string, tip: string, slim = 1) {
  const p: P3[] = [], n: P3[] = [], c: number[][] = [], a0 = k.rnd(6.283), dark = lin(leaf), pale = lin(tip), lean = k.rnd(-0.03, 0.03)
  for (let t = 0; t < 3; t++) { const r = (0.34 - t * 0.085) * slim * k.rnd(0.88, 1.12), b = 0.1 + t * 0.27, h = 0.46; for (let j = 0; j < 5; j++) { const A = a0 + t + (j / 5) * 6.28319, B = A + 1.25664; p.push([Math.sin(A) * r, b, Math.cos(A) * r], [Math.sin(B) * r, b, Math.cos(B) * r], [lean * (b + h), b + h, 0]); n.push([Math.sin(A) * 0.86, 0.5, Math.cos(A) * 0.86], [Math.sin(B) * 0.86, 0.5, Math.cos(B) * 0.86], [0, 1, 0]); c.push(dark, dark, pale) } }
  const g = k.soup(p), N = g.getAttribute('normal'), K = N.clone(); n.forEach((v, i) => { N.setXYZ(i, ...v); K.setXYZ(i, c[i][0], c[i][1], c[i][2]) }); g.setAttribute('color', K)
  k.add(g, { color: '#ffffff', grain: 0.75, anim: 'sway', vary: 0.18 }, { x, y, z, s })
}

const AXIS = 1.309 // turns +x to compass bearing 15 degrees, the line of the bridge
export function build(k: Kit) {
  const U = (x: number, z: number) => x * Math.cos(AXIS) - z * Math.sin(AXIS), W = (x: number, z: number) => x * Math.sin(AXIS) + z * Math.cos(AXIS) // along the bridge (north +), across it (east +)
  const peaks: [number, number, number, number][] = [[-22, 3.45, 1.7, 1.2], [-3.5, 3.5, 2.6, 0.92], [7, 3.6, 2.7, 0.86], [27, 3.5, 2.25, 1.35], [46, 3.65, 1.95, 1.2], [64, 3.5, 2.3, 1.3], [85, 3.7, 1.6, 1.1]]
  const height = (x: number, z: number) => {
    const u = U(x, z), w = W(x, z), r = Math.hypot(x, z), rid = 1 - Math.abs(k.noise(x * 1.7 + 3, z * 1.7)) * 1.1, fine = 1 - Math.abs(k.noise(x * 4.2, z * 4.2 + 7))
    // Stanley Park: a wooded headland with a bluff at the bridge
    const park = smooth(-1.95, -2.55, u + 0.18 * k.noise(w * 1.5, 2) + 0.16 * Math.max(0, Math.abs(w) - 0.8)), bluff = park * (0.24 + 0.72 * smooth(-1.95, -2.7, u) * smooth(1.9, 0.3, Math.abs(w + 0.1)))
    const shore = smooth(1.95, 2.3, u - 0.32 * Math.max(0, w - 0.4) * 0.6 + 0.14 * k.noise(w * 1.8, 5))
    let y = -0.14 + shore * (0.24 + 0.2 * smooth(2.4, 3.4, u))
    let m = 0
    for (const [b, d, h, wd] of peaks) { const px = Math.sin(b / 57.3) * d, pz = -Math.cos(b / 57.3) * d, q = Math.hypot(x - px, z - pz) / wd; if (q < 1.3) { const spur = Math.abs(Math.sin(Math.atan2(x - px, z - pz) * 2.5 + b + 1.6 * k.noise(x * 1.3, z * 1.3))); m = Math.max(m, h * 1.14 * Math.pow(Math.max(0, 1 - q / 1.3), 1.22) * (1 + smooth(0.05, 0.5, q) * (0.4 * (1 - spur) - 0.14 + 0.3 * (rid - 0.6) + 0.28 * (fine - 0.7)))) } }
    y = Math.max(y, m * smooth(2.0, 2.5, u + 0.35 * Math.max(0, w)) + shore * 0.1, -0.14 + (bluff + 0.14) * Math.min(1, park * 1.2) + 0.03 * k.noise(x * 3, z * 3) * park)
    return r > 3.6 ? y * lerp(1, 1.5, smooth(3.6, 4.1, r) * (m > 0.5 ? 1 : 0)) : y
  }
  k.island({ radius: 4.5, rings: 42, height, grain: 0.95, moss: 0.06, hole: (x, z) => height(x, z) < -0.1 && Math.hypot(x, z) < 4.35, color: (x, z, y, steep) => {
    const snow = smooth(0.92, 1.25, y + 0.3 * k.noise(x * 3, z * 3) - 0.1 * steep), wood = mix('#24503a', '#3d6a45', 0.5 + 0.6 * k.noise(x * 4, z * 4)), rock = '#5f6670'
    const bluff = U(x, z) < 0 ? smooth(1.3, 2.4, steep) : 0
    return y < 0.07 ? '#77705f' : mix(mix(wood, mix(rock, wood, 0.35), bluff), mix('#dde7ee', '#5d6a7c', smooth(1.7, 2.9, steep + 0.5 * k.noise(x * 6, z * 6)) * 0.75), snow)
  } })
  k.water(k.sea(4.42, 0.05), { color: '#0e4256', foam: 0.08 })

  // ---- the bridge
  const green = { color: '#6aa38d', grain: 0.2, metal: 0.2, vary: 0.05 }, dark = { ...green, color: '#548b75' }, concrete = { color: '#a39c8e', grain: 0.8, moss: 0.35 }
  const S = -1.95, N = 1.95, TOP = 2.72, half = 0.19
  const deck = (u: number) => 1.12 - 0.028 * u * u - 0.03 * u - 0.24 * smooth(2.3, 4.1, u)
  const cable = (u: number) => u < S ? lerp(TOP, deck(-3.2) + 0.03, ((S - u) / 1.25) ** 0.92) : u > N ? lerp(TOP, deck(3.2) + 0.03, ((u - N) / 1.25) ** 0.92) : deck(0) + 0.13 + (TOP - deck(0) - 0.13) * (u / N) ** 2
  const quad = (l: P3[], a: P3, b: P3, c: P3, d: P3) => l.push(a, b, c, a, c, d)
  k.in({ ry: AXIS }, () => {
    // towers: tapering legs that lean together, crossed bracing, stepped portal tops, concrete piers
    for (const u of [S, N]) k.in({ x: u }, () => {
      k.add(k.hull([[-0.3, -0.12, -0.5], [0.3, -0.12, -0.5], [-0.3, -0.12, 0.5], [0.3, -0.12, 0.5], [-0.26, 0.24, -0.46], [0.26, 0.24, -0.46], [-0.26, 0.24, 0.46], [0.26, 0.24, 0.46]]), concrete)
      const z = (y: number) => lerp(0.35, 0.235, (y - 0.24) / (TOP - 0.24)), wd = (y: number) => lerp(0.085, 0.052, (y - 0.24) / (TOP - 0.24))
      for (const s of [-1, 1]) {
        const a = 0.24, b = TOP; k.add(k.hull(([[a, 1.25], [b, 0.95]] as P2[]).flatMap(([y, f]) => [[-wd(y) * f, y, s * (z(y) - 0.05)], [wd(y) * f, y, s * (z(y) - 0.05)], [-wd(y) * f, y, s * (z(y) + 0.05)], [wd(y) * f, y, s * (z(y) + 0.05)]] as P3[])), green)
        k.add(k.box(0.15, 0.05, 0.14, 0.008), green, { y: TOP, z: s * 0.235 }); k.add(k.box(0.09, 0.07, 0.09, 0), dark, { y: TOP + 0.05, z: s * 0.235 }); k.add(k.cone(0.04, 0.12, 4), green, { y: TOP + 0.12, z: s * 0.235 })
        k.add(k.sphere(0.022, 6, 4), { color: '#ff5a40', emit: 0.9, anim: 'beacon' }, { y: TOP + 0.235, z: s * 0.235 })
      }
      const lv = [0.3, 0.92, 1.36, 1.8, 2.22, 2.62]
      for (let i = 0; i < 5; i++) { const a = lv[i] + (i === 1 ? 0.24 : 0.03), b = lv[i + 1] - 0.03; for (const s of [-1, 1]) k.add(k.bar([0, a, -s * z(a)], [0, b, s * z(b)], 0.021, 4), dark); k.add(k.box(0.07, 0.06, z(lv[i + 1]) * 2, 0), green, { y: lv[i + 1] - 0.03 }) }
      k.add(k.box(0.09, 0.13, 0.42, 0), green, { y: TOP - 0.14 })
      for (const [x, zz, p] of [[-0.34, 0.3, 1.25], [-0.34, -0.3, 1.25], [0.34, 0.3, 1.0], [0.34, -0.3, 1.0]]) k.lamp(x, 0.34, zz, { color: '#ffd9a8', power: p, reach: 0.95 })
      for (const s of [-1, 1]) for (const x of [-0.24, 0.24]) k.lamp(x, 1.24, s * 0.42, { color: '#ffdfb4', power: 0.8, reach: 0.8 })
    })
    // deck with stiffening truss
    const road: P3[] = [], side: P3[] = [], lat: P3[] = [], n = 46, u0 = -3.55, u1 = 4.25
    for (let i = 0; i < n; i++) {
      const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), ya = deck(a), yb = deck(b)
      quad(road, [a, ya, half], [b, yb, half], [b, yb, -half], [a, ya, -half]); quad(road, [a, ya - 0.05, -half], [b, yb - 0.05, -half], [b, yb - 0.05, half], [a, ya - 0.05, half])
      for (const s of [-1, 1]) { const z = s * half; if (s > 0) quad(side, [a, ya - 0.05, z], [b, yb - 0.05, z], [b, yb + 0.012, z], [a, ya + 0.012, z]); else quad(side, [b, yb - 0.05, z], [a, ya - 0.05, z], [a, ya + 0.012, z], [b, yb + 0.012, z]); if (a > -3.1 && b < 3.2) { const m = (a + b) / 2, ym = deck(m), q = (p: number, yp: number, r: number, yr: number) => quad(lat, [p - 0.009, yp, z], [p + 0.009, yp, z], [r + 0.009, yr, z], [r - 0.009, yr, z]); q(a, ya + 0.01, m, ym + 0.1); q(m, ym + 0.1, b, yb + 0.01); quad(lat, [a, ya + 0.09, z], [b, yb + 0.09, z], [b, yb + 0.112, z], [a, ya + 0.112, z]) } }
    }
    k.add(k.soup(road), { color: '#6b665f', grain: 0.4 }); k.add(k.soup(side), green); k.add(k.soup(lat), green)
    // cables, hangers and the necklace of lights that hangs on them every night
    const bulbs: P3[][] = [[], [], []], hang: P3[] = []
    for (const s of [-1, 1]) {
      const z = (u: number) => s * lerp(0.235, half, Math.min(1, Math.abs(Math.abs(u) - 1.95) / 0.5))
      for (const [a, b, m] of [[-3.2, S, 7], [S, N, 22], [N, 3.2, 7]] as number[][]) k.add(k.tube(Array.from({ length: m + 1 }, (_, i) => { const u = lerp(a, b, i / m); return [u, cable(u), z(u)] as P3 }), 0.017, 4, true, Math.round(m * 1.4)), { color: '#7fb59b', grain: 0.1, metal: 0.4 })
      for (let i = 0; i < 36; i++) { const u = lerp(-2.95, 2.95, i / 35); if (Math.abs(Math.abs(u) - 1.95) < 0.09) continue; quad(hang, [u - 0.0055, deck(u) + 0.1, z(u)], [u + 0.0055, deck(u) + 0.1, z(u)], [u + 0.0055, cable(u), z(u)], [u - 0.0055, cable(u), z(u)]) }
      for (let i = 0; i < 49; i++) { const u = lerp(-3.12, 3.12, i / 48), y = cable(u) + 0.028, r = 0.024, o = bulbs[i % 3]; quad(o, [u, y - r, z(u)], [u + r, y, z(u)], [u, y + r, z(u)], [u - r, y, z(u)]); quad(o, [u, y - r, z(u)], [u, y, z(u) + r], [u, y + r, z(u)], [u, y, z(u) - r]) }
      for (let i = 0; i < 9; i++) { const u = lerp(-2.9, 2.9, i / 8); k.lamp(u, cable(u) + 0.02, z(u) + s * 0.1, { color: '#FFE2B0', power: 0.22, reach: 0.4 }) }
    }
    k.add(k.soup(hang), { color: '#7fb39a', grain: 0 }); for (const b of bulbs) k.add(k.soup(b), { color: '#FFE3B4', emit: 0.95, anim: 'twinkle' })
    // roadway lamps, and the evening traffic
    for (let i = 0; i < 13; i++) { const u = lerp(-3.4, 3.9, i / 12), s = i % 2 ? 1 : -1, y = deck(u); k.add(k.bar([u, y, s * half], [u, y + 0.24, s * half * 0.8], 0.007, 3), dark); k.add(k.box(0.035, 0.018, 0.035, 0), { color: '#FFC070', emit: 0.95 }, { x: u, y: y + 0.235, z: s * half * 0.76 }); k.lamp(u, y + 0.2, 0, { color: '#FFB860', power: 0.5, reach: 0.42 }) }
    for (let i = 0; i < 17; i++) { const u = lerp(-3.2, 3.7, (i + k.rnd(0.2, 0.8)) / 17), lane = k.pick([-1, 0, 1]), dir = lane > 0 ? 1 : -1; k.in({ x: u, y: deck(u) + 0.002, z: lane * 0.105, ry: dir > 0 ? 0 : Math.PI }, () => { k.add(k.box(0.085, 0.036, 0.046, 0), { color: k.pick(['#8b9aa8', '#4c6a86', '#a4453c', '#c9c2b2', '#3c4a48']), grain: 0 }); k.add(k.box(0.008, 0.014, 0.04, 0), { color: '#FFF0CC', emit: 1 }, { x: 0.044, y: 0.01 }); k.add(k.box(0.008, 0.012, 0.04, 0), { color: '#ff3b28', emit: 0.8 }, { x: -0.044, y: 0.012 }) }) }
    // piers of the north viaduct, and the south anchorage in the bluff
    for (let i = 0; i < 6; i++) { const u = 2.5 + i * 0.3; for (const s of [-1, 1]) k.add(k.box(0.04, deck(u) - 0.05, 0.045, 0), concrete, { x: u, z: s * 0.13 }); k.add(k.box(0.05, 0.04, 0.34, 0), concrete, { x: u, y: deck(u) - 0.09 }) }
    k.add(k.box(0.5, 0.75, 0.5, 0.015), concrete, { x: -3.2, y: 0.32 })
  })

  // ---- lights of the North Shore, and the floodlit ski run on Grouse Mountain
  const at = (u: number, w: number): P2 => [u * Math.cos(AXIS) + w * Math.sin(AXIS), -u * Math.sin(AXIS) + w * Math.cos(AXIS)]
  for (let i = 0; i < 190; i++) {
    const [x, z] = at(k.rnd(2.05, 3.3), k.rnd(-2.9, 2.6)), y = height(x, z), w = W(x, z); if (y < 0.07 || y > 0.62 || Math.hypot(x, z) > 4.1 || Math.abs(w) < 0.3) continue
    const tall = y < 0.24 && k.rnd() < 0.2, a = k.rnd(0.09, 0.14), h = tall ? k.rnd(0.24, 0.42) : k.rnd(0.07, 0.11)
    k.in({ x, y: y - 0.02, z, ry: AXIS + Math.PI / 2 * k.pick([0, 1, 2, 3]) + k.rnd(-0.2, 0.2) }, () => { k.add(k.box(a, h, a, 0), { color: k.pick(['#a9b0b2', '#b59d84', '#7f93a3', '#c2a67c', '#8c6f62']), grain: 0.2 }); if (!tall) k.in({ y: h }, () => k.add(k.gable(a * 1.15, a * 0.42, a * 1.2), { color: '#4b4f58', grain: 0.4 })); for (let r = 0; r < (tall ? Math.floor(h / 0.075) : 1); r++) for (const f of [0, 1, 2, 3]) if (k.rnd() < 0.55) k.in({ ry: f * Math.PI / 2 }, () => k.window(0, 0.028 + r * 0.075, a / 2, a * 0.6, 0.032, { emit: k.rnd(0.45, 0.85), color: k.pick(['#FFB24A', '#FFD08A', '#FFE0B0', '#ff9a4a']) })) })
    if (i % 6 === 0) { const s = -0.1 / Math.hypot(x, z); k.lamp(x + x * s, y + 0.12, z + z * s, { color: '#FFAA45', power: 0.5, reach: 0.42 }) }
  }
  for (let i = 0; i < 8; i++) { const t = i / 7, b = lerp(23, 28, t) / 57.3 + 0.02 * Math.sin(i * 2), r = lerp(2.75, 3.35, t), x = Math.sin(b) * r, z = -Math.cos(b) * r, y = height(x, z) + 0.05; k.add(k.box(0.026, 0.026, 0.026, 0), { color: '#FFF0D0', emit: 1 }, { x, y, z }); if (i % 2) k.lamp(x * 0.985, y + 0.08, z * 0.985, { color: '#FFE6BE', power: 0.55, reach: 0.4 }) }

  // ---- forest: great cedars and firs in Stanley Park, a dark skirt of trees under the snow
  const leafs = ['#1f4a36', '#2a5a3e', '#1a4030', '#33643f']
  let made = 0; for (let i = 0; i < 900 && made < 175; i++) { const [x, z] = at(k.rnd(-4.2, -2.0), k.rnd(-3.6, 2.8)), y = height(x, z), w = W(x, z); if (y < 0.05 || Math.hypot(x, z) > 4.25 || (Math.abs(w) < 0.3) || k.noise(x * 1.8, z * 1.8 + 3) < -0.3) continue; made++; fir(k, x, z, y - 0.04, k.rnd(0.36, 0.72) * (w < -0.6 ? 0.8 : 1), k.pick(leafs), '#4f8258', 0.85) }
  made = 0; for (let i = 0; i < 1600 && made < 120; i++) { const a = k.rnd(-0.75, 1.65), r = k.rnd(2.2, 3.9), x = Math.sin(a) * r, z = -Math.cos(a) * r, y = height(x, z); if (y < 0.32 || y > 1.15 || Math.abs(W(x, z)) < 0.25 && y < 0.5) continue; made++; fir(k, x, z, y - 0.04, k.rnd(0.18, 0.34), k.pick(leafs), y > 0.85 ? '#b7c9d4' : '#47765a') }
  k.foliage(170, () => { const [x, z] = at(k.rnd(-3.6, -1.9), k.rnd(-2.9, 2.0)), y = height(x, z); return y < 0.05 || Math.abs(W(x, z)) < 0.25 || Math.hypot(x, z) > 4.1 ? null : [x, z, y - 0.01, k.rnd(0.1, 0.22)] }, { kinds: ['bush', 'bush', 'fern', 'tuft'], leaf: ['#2f5f3a', '#3f7044', '#28523a'] })
  // the seawall path round the headland
  for (let i = 0; i < 9; i++) { const w = -2.0 + i * 0.42; for (let u = -1.8; u > -3; u -= 0.05) { const [x, z] = at(u, w), y = height(x, z); if (y > 0.07) { if (Math.abs(w) > 0.4 && Math.hypot(x, z) < 4.1) k.lantern(x, z, { y: y - 0.02, h: 0.17, power: 0.6 }); break } } }

  // ---- a boat of the carol ships parade, strung with coloured lights
  { const [x, z] = at(-0.35, -1.75); k.in({ x, y: 0.03, z, ry: AXIS + Math.PI / 2 + 0.5, s: 1.3 }, () => {
    k.add(k.hull([[-0.26, 0, -0.06], [0.2, 0, -0.06], [-0.26, 0, 0.06], [0.2, 0, 0.06], [-0.28, 0.1, -0.085], [0.24, 0.1, -0.085], [-0.28, 0.1, 0.085], [0.24, 0.1, 0.085], [0.37, 0.12, 0], [0.3, 0, 0]]), '#27475e')
    k.add(k.box(0.5, 0.012, 0.15, 0), '#b99a70', { x: -0.02, y: 0.1 }); k.add(k.box(0.27, 0.07, 0.11, 0.008), '#d8cdb8', { x: -0.05, y: 0.11 }); k.add(k.box(0.13, 0.055, 0.09, 0), '#c9bda6', { x: 0.01, y: 0.18 })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.window(-0.14 + i * 0.06, 0.13, s * 0.043, 0.036, 0.03, { emit: 0.9, ry: s > 0 ? 0 : Math.PI }); k.add(k.bar([0, 0.2, 0], [0, 0.52, 0], 0.006, 4), '#d8cdb8')
    const cols = ['#FFB24A', '#ff5a4a', '#5fd08a', '#5aa8ff', '#FFD98A']; k.string([0.35, 0.13, 0], [0, 0.52, 0], 7, { colors: cols, sag: 0.03, size: 0.014, power: 0.3 }); k.string([0, 0.52, 0], [-0.28, 0.12, 0], 7, { colors: cols, sag: 0.03, size: 0.014, power: 0.3 })
    for (const s of [-1, 1]) k.lamp(0.05, 0.14, s * 0.2, { power: 0.5, reach: 0.4 })
  }) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
  for (let i = 0; i < 12; i++) { const a = k.rnd(-0.5, 1.5), r = k.rnd(2.5, 3.0); k.mist(Math.sin(a) * r, k.rnd(0.45, 0.85), -Math.cos(a) * r, k.rnd(0.45, 0.85), 0.14) }
}
