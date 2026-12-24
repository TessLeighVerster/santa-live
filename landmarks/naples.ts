import { type Geo, type Kit, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Vesuvius over the Bay of Naples, from Posillipo in the west-north-west: the old rim of Monte Somma on the left, the Great Cone on
// the right, towns glittering round its foot, Castel dell'Ovo on its rock in the bay, and an umbrella pine in the foreground.
export const meta = { viewFrom: 290, height: 3.5, radius: 4.5 }
export const bakeOptions = { fine: 0.24, coarse: 1.3 }

const WALLS = ['#d2a15c', '#c98767', '#d8bf90', '#b96f55', '#d9ac86', '#c7b9a4', '#bf9a6a'], WARM = ['#FFB24A', '#FFC878', '#FFD9A0', '#ff9f4a']
const cull = (k: Kit, g0: Geo, keep: (x: number, y: number, z: number) => boolean): Geo => {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = g.getAttribute('normal'), P: P3[] = [], N: P3[] = []
  for (let i = 0; i < p.count; i += 3) if (keep(n.getX(i), n.getY(i), n.getZ(i))) for (let j = i; j < i + 3; j++) { P.push([p.getX(j), p.getY(j), p.getZ(j)]); N.push([n.getX(j), n.getY(j), n.getZ(j)]) }
  const o = k.soup(P), q = o.getAttribute('normal'); N.forEach((v, i) => q.setXYZ(i, ...v)); return o
}
const block = (k: Kit, w: number, h: number, d: number) => cull(k, k.box(w, h, d, 0), (_x, y) => y > -0.5)
const pane = (k: Kit, o: P2[]) => { const l: P3[] = []; for (let i = 1; i < o.length - 1; i++) l.push([o[0][0], o[0][1], 0], [o[i][0], o[i][1], 0], [o[i + 1][0], o[i + 1][1], 0]); return k.soup(l) }
const rect = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

export function build(k: Kit) { k.in({ ry: Math.PI - (meta.viewFrom * Math.PI) / 180 }, () => scene(k)) }

function scene(k: Kit) {
  const VX = 1.02, VZ = -1.75
  // two summits side by side, as Naples sees them: the old one long and broken, the young one a clean cone with a crater
  const volcano = (x: number, z: number) => {
    const dx = x - VX, dz = z - VZ, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz)
    const rib = 0.55 * Math.abs(Math.sin(a * 9 + 1.8 * k.noise(a * 3, d * 1.3))) + 0.45 * Math.abs(k.noise(a * 8, d * 0.8, 4))
    let c = 3.2 * Math.pow(Math.max(0, 1 - d / 3.9), 2.5) - 0.17 * rib * smooth(0.2, 0.75, d) * smooth(2.4, 1.1, d)
    if (d < 0.33) c = Math.min(c, 2.62 + 0.05 * k.noise(a * 1.1, 2)) - 0.2 * smooth(0.21, 0.04, d)
    const sx = x + 0.42 + 0.16 * (z + 1.75), sz = z + 1.75, e = Math.hypot(sx / (sx < 0 ? 1.25 : 0.72), sz / 1.35), q = Math.atan2(sx, sz)
    const s = (2.95 + 0.1 * k.noise(x * 4, z * 4)) * Math.pow(Math.max(0, 1 - e / 2.5), 2.05) - 0.16 * Math.abs(k.noise(q * 6, e * 1.5, 2)) * smooth(0.15, 0.6, e) * smooth(2, 1, e)
    const ridge = 1.98 + 0.34 * Math.min(0, sx + 0.1) + 0.07 * k.noise(x * 5, 3) + 0.05 * k.noise(x * 11, z * 3), old = Math.min(s, ridge) + 0.06 * smooth(ridge, ridge + 0.4, s)
    const m = Math.max(c, old), t = Math.min(c, old); return m + 0.12 * Math.exp(-(((m - t) / 0.18) ** 2)) * smooth(0.3, 1, m)
  }
  const shore = (x: number) => 0.22 + 1.0 * smooth(-1.2, -3.1, x) + 0.42 * smooth(1.6, 3.4, x) + 0.1 * Math.sin(x * 2.6 + 1)
  const cape = (x: number, z: number) => { const u = (x + 2.2) / 1.6, v = (z - 3.3) / 0.92; return Math.hypot(u, v) + 0.14 * k.noise(x * 2.6, z * 2.6) }
  const land = (x: number, z: number) => {
    const n = k.fbm(x * 1.5 + 2, z * 1.5, 3), hill = 0.95 * Math.exp(-(((x + 3.1) / 0.75) ** 2) - ((z - 0.15) / 0.8) ** 2) * (1 + 0.3 * n)
    const main = lerp(-0.2, Math.max(0.12 + 0.05 * n, volcano(x, z), hill + 0.1), smooth(0.14, -0.12, z - shore(x)))
    return Math.max(main, lerp(-0.2, (0.62 + 0.1 * n) * (1 - 0.5 * smooth(2.95, 3.4, z)), smooth(1.02, 0.62, cape(x, z))))
  }
  const G = (x: number, z: number) => { const r = Math.hypot(x, z) / 4.5; return land(x, z) * smooth(1, 0.8, r) - 0.16 * smooth(0.8, 1, r) }
  k.island({ radius: 4.5, rings: 45, height: land, grain: 0.85, moss: 0.2, color: (x, z, y, steep) => {
    const n = 0.5 + 0.5 * k.noise(x * 2.3, z * 2.3)
    let c = mix(mix('#46563a', '#666b45', n), mix('#6b574c', '#8d7364', n), smooth(0.8, 1.6, y + 0.35 * k.noise(x * 3, z * 3)))
    c = mix(c, '#c3ced6', 0.7 * smooth(2.05, 2.6, y + 0.3 * k.noise(x * 6, z * 6)))
    if (z > 1.9) c = mix(c, mix('#a88a58', '#c2a26c', 0.5 + 0.5 * Math.sin(y * 34 + 2 * n)), smooth(0.6, 1.3, steep)); if (y < 0.06) c = '#8b7a5e'
    return mix(c, '#14252c', 0.9 * smooth(3.9, 4.45, Math.hypot(x, z)))
  } })
  // the bay, only where there is no land
  const sea = k.sea(4.42, 0.045, 44), sp = sea.getAttribute('position'), wet: P3[] = []
  for (let i = 0; i < sp.count; i += 3) { const t = [i, i + 1, i + 2].map((j): P3 => [sp.getX(j), sp.getY(j), sp.getZ(j)]); if (t.some(p => G(p[0], p[2]) < 0.07 && p[2] > -0.6)) wet.push(...t) }
  k.water(k.soup(wet), { color: '#0d3d58', foam: 0.04 })
  for (let i = 0; i < 4; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 12 }) // they hold the four mirror places in the water, so that the bay stays blue
  const glint = (x: number, z: number, w: number, c: string, e: number) => { if (G(x, z) > 0.02 || Math.hypot(x, z) > 4.05) return; const d = k.rnd(0.008, 0.018); k.add(k.soup([[x - w / 2, 0.052, z], [x - w / 2, 0.052, z + d], [x + w / 2, 0.052, z + d], [x - w / 2, 0.052, z], [x + w / 2, 0.052, z + d], [x + w / 2, 0.052, z]]), { color: c, emit: e, anim: 'twinkle' }) }
  for (let i = 0; i < 120; i++) { const x = k.rnd(-2.6, 3.4), z = shore(x) + 0.12 + k.rnd() ** 2 * 1.5; glint(x, z, k.rnd(0.04, 0.13), k.pick(['#e09a4c', '#f0b56a']), k.rnd(0.09, 0.2)) }
  for (let i = 0; i < 60; i++) { const z = k.rnd(0.9, 4.0); glint(1.9 + k.rnd(-0.5, 0.5) * (0.35 + z * 0.2), z, k.rnd(0.06, 0.2), '#9fc6de', k.rnd(0.07, 0.15)) }

  // ---------- the city: flat-roofed houses crowding the shore and the hill of Vomero
  const house = (x: number, z: number, w: number, h: number) => {
    const y = G(x, z); k.in({ x, y: y - 0.05, z, ry: k.rnd(-0.3, 0.3) }, () => {
      k.add(block(k, w, h + 0.05, w * 0.85), { color: k.pick(WALLS), grain: 0.35, vary: 0.12 })
      const n = Math.max(1, Math.round(w / 0.075)), f = Math.max(1, Math.floor(h / 0.075))
      for (let i = 0; i < n; i++) for (let j = 0; j < f; j++) if (k.rnd() < 0.5) k.add(pane(k, rect(-0.014, 0.014, 0, 0.034)), { color: k.pick(WARM), emit: k.rnd(0.3, 0.75), anim: 'window' }, { x: -w / 2 + (w * (i + 0.5)) / n, y: 0.075 + j * 0.072, z: w * 0.425 + 0.005 })
    })
  }
  for (let i = 0, made = 0; i < 700 && made < 112; i++) {
    const x = k.rnd(-3.7, 0.4), z = k.rnd(-1.0, 1.3), y = G(x, z), steep = Math.hypot(G(x + 0.08, z) - G(x - 0.08, z), G(x, z + 0.08) - G(x, z - 0.08)) / 0.16; if (y < 0.08 || y > (x > -1.7 ? 0.5 : 0.95) || steep > 0.95 || z > shore(x) - 0.05 || k.rnd() < 0.55 * smooth(-1.4, 0.4, x)) continue
    house(x, z, k.rnd(0.11, 0.18), k.rnd(0.1, 0.26) * (1 - 0.45 * smooth(0.3, 0.6, y))); if (made++ % 5 === 0) k.lamp(x, y + 0.2, z + 0.2, { power: 0.75, reach: 0.45, color: '#ffae52' })
  }
  // Sant'Elmo on the hill above
  { const x = -3.05, z = 0.1, y = G(x, z) - 0.05; k.in({ x, y, z, ry: 0.3 }, () => { k.add(k.frustum(0.72, 0.5, 0.62, 0.42, 0.3), { color: '#c19a62', grain: 0.8 }); k.add(block(k, 0.3, 0.12, 0.24), { color: '#cda870', grain: 0.6 }, { y: 0.3 }); k.lamp(-0.2, 0.1, 0.48, { power: 1.4, reach: 0.5, color: '#ffbd6c' }); k.lamp(0.25, 0.1, 0.48, { power: 1.4, reach: 0.5, color: '#ffbd6c' }) }) }
  // a church with a tiled dome by the water
  { const x = -1.62, z = 0.2, y = G(x, z) - 0.03; k.in({ x, y, z }, () => { k.add(block(k, 0.42, 0.26, 0.34), { color: '#d9c7a2', grain: 0.4 }); k.add(k.cyl(0.13, 0.13, 0.12, 12), { color: '#d9c7a2', grain: 0.4 }, { y: 0.26 }); k.add(k.lathe([[0.145, 0], [0.142, 0.06], [0.11, 0.13], [0.06, 0.18], [0.025, 0.2], [0.02, 0.25], [0, 0.29]], 14), { color: '#4f8a5c', grain: 0.2, metal: 0.25 }, { y: 0.38 }); for (const q of [-0.12, 0, 0.12]) k.add(pane(k, k.archPoints(0, 0, 0.05, 0.13, 3)), { color: '#FFC070', emit: 0.5, anim: 'window' }, { x: q, y: 0.05, z: 0.176 }); k.lamp(0, 0.12, 0.42, { power: 1.0, reach: 0.45 }); k.lamp(0.2, 0.36, 0.2, { power: 0.5, reach: 0.25 }) }) }
  // the towns round the foot of the volcano: many small sparks, thinning out uphill
  for (let i = 0, n = 0; i < 2600 && n < 340; i++) { const x = k.rnd(-1.2, 3.9), z = k.rnd(-1.5, 0.6), y = G(x, z); if (y < 0.07 || z > shore(x) || k.rnd() < smooth(0.12, 0.95, y) || Math.hypot(x, z) > 4) continue; n++; const s = k.rnd(0.014, 0.026); k.add(k.soup([[x - s, y + 0.02, z], [x + s, y + 0.02, z], [x, y + 0.02 + s * 1.5, z - s * 0.4]]), { color: k.pick([...WARM, '#ffe9c8']), emit: k.rnd(0.45, 0.95), anim: 'twinkle' }) }
  for (const [x, z, p] of [[-0.75, -0.1, 0.9], [-0.15, -0.02, 1.0], [0.45, 0.0, 1.1], [1.05, 0.0, 1.1], [1.65, 0.1, 1.1], [2.25, 0.2, 1.1], [2.85, 0.35, 1.0], [3.4, 0.35, 0.8]]) k.lamp(x, G(x, z) + 0.17, z, { power: p, reach: 0.62, color: '#ffb765' })
  for (let i = 0; i < 40; i++) { const x = k.rnd(-0.9, 3.6), z = shore(x) - k.rnd(0.1, 0.5), y = G(x, z); if (y > 0.08 && y < 0.5) house(x, z, k.rnd(0.1, 0.15), k.rnd(0.09, 0.17)) }

  castle(k, G)

  // ---------- Posillipo: the terrace with its umbrella pines
  k.in({ x: -1.62, y: 0.6, z: 2.86 }, () => {
    const stone = { color: '#cbb489', grain: 0.5 }
    k.add(block(k, 1.15, 0.62, 0.62), { color: '#bfa06a', grain: 0.85 }, { y: -0.58 }); for (const x of [-0.32, 0, 0.32]) k.add(pane(k, k.archPoints(0, 0, 0.2, 0.3, 5)), { color: x ? '#5f4a30' : '#FFB24A', emit: x ? 0 : 0.4 }, { x, y: -0.44, z: 0.316 }); k.lamp(0.2, -0.1, 0.62, { power: 1.2, reach: 0.6 }); k.lamp(-0.4, -0.08, 0.62, { power: 0.9, reach: 0.5 })
    k.add(block(k, 1.2, 0.035, 0.67), stone, { y: 0.01 }); k.add(block(k, 1.18, 0.022, 0.05), stone, { y: 0.17, z: -0.29 }); k.add(block(k, 1.18, 0.02, 0.05), stone, { y: 0.04, z: -0.29 })
    for (let i = 0; i < 15; i++) k.add(cull(k, k.lathe([[0.01, 0.05], [0.02, 0.085], [0.009, 0.15], [0.012, 0.172]], 5), () => true), stone, { x: -0.55 + i * 0.0786, z: -0.29 })
    for (const x of [-0.58, 0.58]) { k.add(block(k, 0.07, 0.22, 0.07), stone, { x, z: -0.29 }); k.add(k.lathe([[0.03, 0], [0.05, 0.04], [0.045, 0.07], [0, 0.075]], 8), { color: '#b0603f', grain: 0.4 }, { x, y: 0.22, z: -0.29 }) }
    k.lantern(0.36, 0.1, { y: 0.04, h: 0.36, power: 1.5 }); k.lamp(-0.3, 0.3, 0.05, { power: 1.0, reach: 0.9, color: '#ffbd70' })
    k.add(block(k, 0.28, 0.02, 0.09), { color: '#7a4e30', grain: 0.6 }, { x: 0.05, y: 0.11, z: -0.05 }); for (const x of [-0.05, 0.15]) k.add(block(k, 0.02, 0.08, 0.08), { color: '#3b3330' }, { x, y: 0.04, z: -0.05 })
  })
  k.in({ x: -2.62, y: G(-2.62, 2.75) - 0.04, z: 2.72, ry: 0.35 }, () => { k.add(block(k, 0.55, 0.42, 0.4), { color: '#c97f62', grain: 0.4 }); k.add(k.frustum(0.64, 0.5, 0.3, 0.04, 0.13), { color: '#a5583c', grain: 0.5 }, { y: 0.42 }); for (const [x, y] of [[-0.15, 0.08], [0.15, 0.08], [-0.15, 0.25], [0, 0.25], [0.15, 0.25]]) k.add(pane(k, k.archPoints(0, 0, 0.075, 0.12, 3)), { color: k.pick(WARM), emit: 0.5, anim: 'window' }, { x, y, z: 0.206 }); k.lamp(0.1, 0.2, 0.42, { power: 0.8, reach: 0.5 }) })
  pine(k, -1.98, G(-1.98, 2.62) - 0.05, 2.62, 1.0, 0.16); pine(k, -2.75, G(-2.75, 2.2) - 0.03, 2.3, 0.72, -0.12)
  for (const [x, z, s] of [[3.15, -0.1, 0.36], [2.8, -0.3, 0.3], [3.5, 0.2, 0.3], [-3.55, 0.75, 0.32], [-2.4, 0.15, 0.3], [0.2, 0.0, 0.24], [1.5, 0.12, 0.22]]) pine(k, x, G(x, z) - 0.02, z, s, k.rnd(-0.12, 0.12), true)

  for (let i = 0; i < 0; i++) { const x = k.rnd(-3.6, -0.7), z = k.rnd(2.3, 3.95), y = G(x, z); if (y < 0.12 || (Math.abs(x + 1.62) < 0.72 && z > 2.5 && z < 3.27)) continue; const g = k.sphere(k.rnd(0.06, 0.13), 6, 4), p = g.getAttribute('position'), o = k.rnd(60); for (let j = 0; j < p.count; j++) { const f = 1 + 0.5 * k.noise(p.getX(j) * 14 + o, p.getY(j) * 14, p.getZ(j) * 14); p.setXYZ(j, p.getX(j) * f, p.getY(j) * 0.75, p.getZ(j) * f) } g.computeVertexNormals(); k.add(g, { color: k.pick(['#4c6b3e', '#5d7748', '#3f5f3c', '#7d7a4a']), grain: 1, anim: 'sway' }, { x, y: y - 0.04, z }) }
  // maquis, broom and prickly bushes on the cape; vineyards, chestnut woods and gardens up the lower slopes
  const green = { leaf: ['#4c6b3e', '#5d7748', '#3f5f3c', '#7d7a4a'], blossom: ['#e8b83c', '#d8566a', '#c06ad0'] }
  k.foliage(330, () => { const x = k.rnd(-3.8, -0.5), z = k.rnd(2.0, 3.98), y = G(x, z); return y < 0.08 || Math.hypot(x, z) > 4.1 || (Math.abs(x + 1.62) < 0.66 && z > 2.5 && z < 3.2) || k.noise(x * 2.6, z * 2.6, 2) < -0.22 ? null : [x, z, y - 0.02, k.rnd(0.12, 0.26)] }, { ...green, kinds: ['bush', 'bush', 'tuft', 'fern', 'flower'] })
  k.foliage(560, () => { const x = k.rnd(-2.6, 3.7), z = k.rnd(-1.4, 0.8), y = G(x, z); return y < 0.1 || y > 1.15 || z > shore(x) - 0.03 || Math.hypot(x, z) > 4 || k.noise(x * 2.2 + 3, z * 2.2) < 0.02 + 0.25 * smooth(0.6, 1.1, y) ? null : [x, z, y - 0.015, k.rnd(0.08, 0.17)] }, { ...green, kinds: ['tree', 'bush', 'bush', 'tuft'], leaf: ['#3f6a3c', '#557a42', '#2f5638', '#6f7d45'] })
  // ---------- fishing boats, each with its lamp
  for (const [x, z, a, c] of [[0.55, 2.55, 0.4, '#3f7f9a'], [1.35, 3.15, -0.5, '#b5463a'], [2.35, 1.75, 0.9, '#d8c9a4']] as [number, number, number, string][]) k.in({ x, y: 0.035, z, ry: a, s: 1.35 }, () => {
    const m = { color: c, grain: 0.3, anim: 'bobbing' as const }
    k.add(k.hull([1, -1].flatMap((q): P3[] => [[-0.21, 0.09, 0.05 * q], [-0.1, 0.082, 0.085 * q], [0.05, 0.085, 0.082 * q], [0.16, 0.1, 0.045 * q], [0.25, 0.13, 0], [-0.17, 0, 0.035 * q], [0.02, 0, 0.045 * q], [0.15, 0.02, 0]])), m)
    k.add(pane(k, [[-0.1, -0.055], [0.1, -0.05], [0.18, 0], [0.1, 0.05], [-0.1, 0.055], [-0.18, 0]]), { color: '#8a6442', grain: 0.5, anim: 'bobbing' }, { y: 0.108, rx: -Math.PI / 2, rz: 0 })
    k.add(k.cyl(0.006, 0.008, 0.26, 4, true), { color: '#6b4a30', anim: 'bobbing' }, { x: -0.13, y: 0.07 }); k.add(k.hull([[-0.13, 0.34, 0.025], [-0.13, 0.34, -0.025], [-0.105, 0.34, 0], [-0.155, 0.34, 0], [-0.13, 0.375, 0], [-0.13, 0.3, 0]]), { color: '#FFC060', emit: 0.95, anim: 'bobbing' })
    k.lamp(-0.13, 0.36, 0.08, { power: 0.7, reach: 0.45 }); for (let i = 0; i < 6; i++) k.add(pane(k, rect(-0.05 + i * 0.005, 0.05 - i * 0.005, 0, 0.014)), { color: '#f0b056', emit: 0.22 - i * 0.02, anim: 'twinkle' }, { x: -0.13 + k.rnd(-0.03, 0.03), y: 0.018, z: 0.14 + i * 0.07, rx: -Math.PI / 2 })
  })

  // a breath of steam from the crater, haze on the slopes, mist round the rim
  for (let i = 0; i < 6; i++) k.mist(VX + 0.03 + i * 0.09, 2.62 + i * 0.1, VZ, 0.2 + i * 0.06, 0.26 - i * 0.03, '#d5dfe6')
  for (let i = 0; i < 8; i++) k.mist(k.rnd(-1.2, 3.2), k.rnd(0.75, 1.15), k.rnd(-0.75, -0.3), k.rnd(0.5, 0.85), 0.13, '#a9c0d0')
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.12, 0.12, Math.sin(a) * 4.12, k.rnd(0.6, 1.05), 0.22) }
}

/** Umbrella pine: a bare leaning trunk, boughs that open like ribs, and a wide flat crown. */
function pine(k: Kit, x: number, y: number, z: number, s: number, lean: number, small = false) {
  k.in({ x, y, z, s, ry: k.rnd(-0.3, 0.3) }, () => {
    const H = 1.75, T: P3 = [lean * H * 1.3, H, 0], bark = { color: '#7a5038', grain: 0.9, vary: 0.05 }
    k.add(k.tube([[0, 0, 0], [lean * 0.35, H * 0.4, 0.02], T], small ? 0.075 : 0.06, small ? 4 : 7, true, small ? 3 : 8), bark)
    const n = small ? 0 : 7
    for (let i = 0; i < n; i++) { const a = i * 0.898, r = i % 2 ? 0.5 : 0.32; k.add(k.tube([[T[0], H - 0.06 - 0.05 * (i % 3), 0], [T[0] + Math.sin(a) * r * 0.5, H + 0.13, Math.cos(a) * r * 0.5], [T[0] + Math.sin(a) * r, H + 0.32, Math.cos(a) * r]], 0.022, 4, true, 4), bark) }
    const puff = (r: number, seg: number) => { const g = k.sphere(1, seg, small ? 4 : 6), p = g.getAttribute('position'), o = k.rnd(90); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i) - 1, c = p.getZ(i), f = 1 + 0.32 * k.noise(a * 2.2 + o, b * 2, c * 2.2); p.setXYZ(i, a * f * r, (b < 0 ? b * 0.22 : b * 0.5) * f * r, c * f * r) } g.computeVertexNormals(); return g }
    const list: [number, number, number, number][] = small ? [[0, 0.22, 0, 0.8]] : [[0, 0.42, 0, 0.5], [0.44, 0.34, 0.06, 0.36], [-0.42, 0.34, 0.1, 0.38], [0.1, 0.33, 0.44, 0.36], [-0.08, 0.35, -0.42, 0.36], [0.32, 0.36, -0.34, 0.3], [-0.36, 0.36, -0.28, 0.3], [-0.26, 0.34, 0.4, 0.27], [0.38, 0.33, 0.36, 0.27]]
    for (const [a, b, c, r] of list) k.add(puff(r, small ? 8 : 10), { color: k.pick(['#3a6b3c', '#437544', '#315d38']), grain: 1, anim: 'sway' }, { x: T[0] + a, y: H + b, z: c, ry: k.rnd(6) })
  })
}

/** Castel dell'Ovo: tufa blocks on a rock, tied to the shore by a low bridge. */
function castle(k: Kit, G: (x: number, z: number) => number) {
  k.in({ x: -0.5, y: 0.03, z: 1.32, ry: -0.18 }, () => {
    const tufa = (c = '#caa468') => ({ color: c, grain: 0.75, vary: 0.05 })
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; k.add(k.hull(Array.from({ length: 8 }, (_, j): P3 => { const q = k.rnd(0.09, 0.15); return [Math.cos(j * 2.4) * q, (j % 3) * 0.05 - 0.04, Math.sin(j * 2.4) * q] })), { color: '#7d6c52', grain: 0.9 }, { x: Math.cos(a) * 0.6, z: Math.sin(a) * 0.34 }) }
    k.add(block(k, 1.12, 0.36, 0.52), tufa()); k.add(block(k, 0.72, 0.56, 0.4), tufa('#c49c60'), { x: 0.14, z: -0.05 }); k.add(block(k, 0.34, 0.7, 0.32), tufa('#d0ab70'), { x: 0.3, z: -0.06 }); k.add(block(k, 0.26, 0.48, 0.3), tufa('#be975c'), { x: -0.4, z: -0.02 }); k.add(k.cyl(0.13, 0.15, 0.42, 10), tufa('#c8a166'), { x: -0.55, z: 0.18 }); k.add(k.cyl(0.12, 0.14, 0.4, 10), tufa('#c8a166'), { x: 0.56, z: 0.18 })
    for (let i = 0; i < 9; i++) k.add(block(k, 0.06, 0.045, 0.05), tufa(), { x: -0.48 + i * 0.12, y: 0.355, z: 0.235 })
    for (const [x, y, z] of [[-0.3, 0.12, 0.266], [-0.1, 0.12, 0.266], [0.1, 0.12, 0.266], [0.3, 0.12, 0.266], [0.0, 0.42, 0.156], [0.18, 0.42, 0.156], [0.3, 0.58, 0.106], [0.36, 0.42, 0.156], [-0.4, 0.38, 0.136]] as P3[]) k.add(pane(k, k.archPoints(0, 0, 0.055, 0.11, 3)), { color: k.pick(WARM), emit: k.rnd(0.35, 0.6), anim: 'window' }, { x, y, z })
    for (const x of [-0.62, -0.2, 0.22, 0.64]) k.lamp(x, 0.07, 0.56, { power: 1.55, reach: 0.55, color: '#ffbd6c' }); k.lamp(0.62, 0.3, -0.35, { power: 1.0, reach: 0.5 }); k.lamp(-0.6, 0.2, -0.42, { power: 1.0, reach: 0.5 })
    for (let i = 0; i < 34; i++) { const z = 0.5 + k.rnd() ** 1.4 * 1.1, w = k.rnd(0.06, 0.2), x = k.rnd(-0.6, 0.6) * (1 - z * 0.3); k.add(pane(k, rect(-w / 2, w / 2, 0, k.rnd(0.01, 0.02))), { color: '#efae58', emit: k.rnd(0.1, 0.22), anim: 'twinkle' }, { x, y: 0.024, z, rx: -Math.PI / 2 }) }
  })
  // the bridge to the city
  const A: P2 = [-1.12, 1.18], B: P2 = [-1.95, 0.72], len = Math.hypot(B[0] - A[0], B[1] - A[1])
  k.in({ x: (A[0] + B[0]) / 2, y: 0.0, z: (A[1] + B[1]) / 2, ry: -Math.atan2(B[1] - A[1], B[0] - A[0]) }, () => { k.add(k.arcade(len, 0.17, 0.12, 5, 0.13, 0.12), { color: '#b8955f', grain: 0.7 }); for (const x of [-0.3, 0.05, 0.36]) k.lantern(x, 0, { y: 0.17, h: 0.13, power: 0.5 }) })
  void G
}
