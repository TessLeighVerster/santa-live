import { type Kit, type P3 } from '../tools/kit.ts'
import { type Body, clump, faces, person, stick, turned } from './buenos-aires.ts'
// The Night of the Little Candles: two rows of thin candles and six paper lanterns on the kerb of a white house in Bogota, and two children crouching beside them.
export const meta = { r: 0.9, h: 1.18, hot: [
  { id: 'candles', label: 'Lighting the little candles', p: [-0.3, 0.103, 0.08] as P3, r: 0.17 }, { id: 'lantern', label: 'A paper lantern with cut-out stars', p: [0.42, 0.103, 0.2] as P3, r: 0.12 }, { id: 'bike', label: 'A bike for the night ride', p: [0.56, 0.103, -0.16] as P3, r: 0.13 },
] }
const star = (k: Kit, R: number, r = R * 0.45) => { const l: P3[] = [], P = (i: number): P3 => { const a = (i * Math.PI) / 5, q = i % 2 ? r : R; return [Math.sin(a) * q, Math.cos(a) * q, 0] }; for (let i = 0; i < 10; i++) l.push([0, 0, 0], P(i + 1), P(i)); return k.soup(l) }

export function build(k: Kit) {
  const F = -0.3, G = 0.05, white = { color: '#ece2cc', grain: 0.32, vary: 0.01 }, green = { color: '#2f7a4c', grain: 0.5, vary: 0.05 }, dark = { color: '#1f5636', grain: 0.5 }, clay = ['#b5532f', '#a84a2a', '#c26238', '#96432a']
  // street stones, the kerb and the pavement of worn slabs
  k.add(turned([[0.86, 0], [0.85, 0.01], [0, 0.0105]], 36), { color: '#4a4846', grain: 0.7, vary: 0 })
  for (let i = 0; i < 80; i++) { const c = i % 16, r = Math.floor(i / 16), x = -0.76 + c * 0.1 + (r % 2) * 0.05, z = 0.36 + r * 0.078; if (Math.hypot(x, z) > 0.8) continue; k.add(turned([[0.046, 0], [0.036, 0.008], [0, 0.011]], 6), { color: k.pick(['#77716b', '#8a8278', '#686461', '#7d7468']), grain: 0.7, metal: 0.14, vary: 0.14 }, { x, y: 0.007, z, ry: k.rnd(3), sz: 0.8 }) }
  for (let i = 0; i < 8; i++) { const x = -0.63 + i * 0.18; k.add(faces(0.176, G, 0.09, 'RLTF'), { color: k.pick(['#b0a695', '#a39a8b', '#bdb3a1']), grain: 0.7, vary: 0.08 }, { x, z: 0.255 }) }
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) k.add(faces(0.202, 0.004, 0.238, 'T'), { color: k.pick(['#8f877c', '#9c9387', '#857d74']), grain: 0.75, vary: 0.1 }, { x: -0.615 + i * 0.205, y: G - 0.006 + k.rnd(0.003), z: -0.18 + j * 0.241 })

  // the white house: painted base, green door, green wooden balcony under a clay-tiled roof
  const W = 1.42, H = 1.0; k.add(faces(W, H, 0.16, 'RLFK'), white, { y: G - 0.01, z: F - 0.08 }); k.add(faces(W + 0.012, 0.15, 0.02, 'RLTF'), { color: '#8a3a2c', grain: 0.5, vary: 0 }, { y: G - 0.01, z: F })
  const plank = (x: number, y: number, w: number, h: number, n: number, m = green) => { for (let i = 0; i < n; i++) k.add(faces(w / n - 0.003, h, 0.012, 'RLTF'), { ...m, vary: 0.14 }, { x: x - w / 2 + (w / n) * (i + 0.5), y, z: F + 0.01 }) }
  const door = -0.02; k.add(faces(0.27, 0.45, 0.02, 'RLTF'), dark, { x: door, y: G, z: F }); plank(door, G, 0.215, 0.41, 5); for (const y of [0.12, 0.33]) k.add(faces(0.215, 0.022, 0.008, 'TBF'), dark, { x: door, y: G + y, z: F + 0.02 }); k.add(k.torus(0.014, 0.003, 9), { color: '#d9a441', metal: 0.8 }, { x: door + 0.07, y: G + 0.215, z: F + 0.022 }); k.add(faces(0.34, 0.03, 0.09, 'RLTF'), { color: '#a39a8b', grain: 0.7 }, { x: door, y: G - 0.004, z: F + 0.04 })
  for (const x of [-0.46, 0.44]) { k.add(faces(0.22, 0.3, 0.02, 'RLTBF'), dark, { x, y: 0.215, z: F }); k.window(x, 0.24, F + 0.001, 0.165, 0.25, { emit: 0.42, color: '#ffbd6b' }); for (let i = 0; i < 5; i++) k.add(stick([x - 0.066 + i * 0.033, 0.232, F + 0.03], [x - 0.066 + i * 0.033, 0.5, F + 0.03], 0.0045, 4), green); k.add(faces(0.24, 0.022, 0.05, 'RLTBF'), dark, { x, y: 0.2, z: F + 0.014 }); k.lamp(x, 0.36, F + 0.12, { power: 0.3, reach: 0.3 }) }
  const by = 0.6, bz = F + 0.17; k.add(faces(1.02, 0.026, 0.19, 'RLTBF'), dark, { y: by, z: F + 0.09 }); for (let i = 0; i < 6; i++) k.add(k.hull([[-0.012, 0, 0], [0.012, 0, 0], [-0.012, -0.07, 0], [0.012, -0.07, 0], [-0.012, 0, 0.13], [0.012, 0, 0.13], [-0.012, -0.018, 0.13], [0.012, -0.018, 0.13]]), dark, { x: -0.46 + i * 0.184, y: by, z: F })
  for (let i = 0; i < 21; i++) k.add(turned([[0.0052, 0], [0.0098, 0.035], [0.004, 0.07], [0.0085, 0.1], [0.0045, 0.128]], 5), green, { x: -0.48 + i * 0.048, y: by + 0.026, z: bz }); k.add(faces(1.03, 0.022, 0.03, 'RLTBF'), dark, { y: by + 0.15, z: bz }); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) k.add(turned([[0.0052, 0], [0.0098, 0.035], [0.004, 0.07], [0.0085, 0.1], [0.0045, 0.128]], 5), green, { x: s * 0.495, y: by + 0.026, z: F + 0.03 + j * 0.048 })
  for (const x of [-0.5, -0.17, 0.17, 0.5]) k.add(stick([x, by, bz], [x, 1.02, bz], 0.0125, 4), green)
  for (const x of [-0.3, 0, 0.3]) { k.add(faces(0.17, 0.31, 0.015, 'RLTF'), dark, { x, y: by + 0.026, z: F }); k.window(x, by + 0.03, F - 0.003, 0.125, 0.275, { emit: x ? 0.4 : 0.55, color: '#ffc27a' }); k.add(faces(0.008, 0.275, 0.006, 'F'), green, { x, y: by + 0.03, z: F + 0.012 }); k.add(faces(0.125, 0.007, 0.006, 'F'), green, { x, y: by + 0.17, z: F + 0.012 }) } k.lamp(0, by + 0.25, F + 0.1, { power: 0.5, reach: 0.4 })
  k.add(k.hull([[-0.745, 1.0, bz + 0.05], [0.745, 1.0, bz + 0.05], [-0.745, 1.13, F - 0.16], [0.745, 1.13, F - 0.16], [-0.745, 1.03, bz + 0.05], [0.745, 1.03, bz + 0.05], [-0.745, 1.0, F - 0.16], [0.745, 1.0, F - 0.16]]), { color: '#6d3322', grain: 0.6 }); for (let i = 0; i < 26; i++) { const x = -0.73 + i * 0.0584; for (let j = 0; j < 2; j++) { const t0 = j * 0.5, t1 = t0 + 0.52, Z = (t: number) => bz + 0.066 - t * 0.385, Y = (t: number) => 1.036 + t * 0.105; k.add(stick([x, Y(t0) + 0.004, Z(t0)], [x, Y(t1), Z(t1)], 0.028, 7, 0.023), { color: k.pick(clay), grain: 0.6, moss: 0.25, vary: 0.12 }) } }

  // thirty thin candles, twelve to a hand's length, in two neat rows on a long board
  const bdz = 0.21, wax = ['#d8313c', '#f2c230', '#2f6fd0', '#2f9c56', '#ef6fa0', '#f2ead8']; k.add(k.box(1.3, 0.014, 0.088, 0.003), { color: '#a87544', grain: 0.75 }, { y: G, z: bdz }); for (const x of [-0.56, 0, 0.56]) k.add(faces(0.03, 0.012, 0.094, 'RLF'), { color: '#7d5430', grain: 0.6 }, { x, y: G - 0.003, z: bdz })
  let n = 0; const slots = Array.from({ length: 21 }, (_, i) => i).filter(i => ![2, 5, 9, 12, 15, 18].includes(i)) // the six gaps are for lanterns
  for (const row of [0, 1]) for (const i of slots) {
    const x = -0.61 + i * 0.061 + k.rnd(-0.003, 0.003), z = bdz - 0.024 + row * 0.048, h = k.rnd(0.06, 0.082), c = wax[(n + row * 2) % 6], y = G + 0.013; n++
    k.add(stick([x, y, z], [x + k.rnd(-0.002, 0.002), y + h, z], 0.0062, 5, 0.0056), { color: c, grain: 0, vary: 0.04 }); k.add(turned([[0.0095, 0], [0.006, 0.0045]], 5), { color: c, grain: 0 }, { x, y, z }); k.add(turned([[0.0006, 0], [0.0058, 0.0072], [0.0034, 0.0155], [0, 0.0265]], 5), { color: '#ffc040', emit: 1, anim: 'flicker' }, { x, y: y + h + 0.001, z })
  }
  for (let i = 0; i < 8; i++) k.lamp(-0.58 + i * 0.166, G + 0.14, bdz + (i % 2 ? 0.05 : -0.035), { color: '#ffb02e', power: 0.85, reach: 0.33 })
  // six folded paper lanterns with stars cut out of their sides
  const lantern = (x: number, z: number, y: number, ry: number, c: string, s = 1) => k.in({ x, y, z, ry, s }, () => {
    k.add(faces(0.068, 0.088, 0.068, 'RLFK'), { color: c, emit: 0.24, anim: 'flicker', vary: 0 }); for (const q of [0, 1, 2, 3]) k.in({ ry: (q * Math.PI) / 2 }, () => { k.add(star(k, 0.0195), { color: '#ffe08a', emit: 0.95, anim: 'flicker' }, { y: 0.05, z: 0.0352 }); for (const [u, v] of [[-0.023, 0.017], [0.023, 0.017], [-0.023, 0.077], [0.023, 0.077]]) k.add(star(k, 0.0062), { color: '#ffe08a', emit: 0.8 }, { x: u, y: v, z: 0.0351 }); k.add(stick([-0.035, 0.0885, 0.0345], [0.035, 0.0885, 0.0345], 0.003, 4), { color: c, grain: 0.1 }) })
    k.lamp(0, 0.07, 0.085, { color: c === '#2f8fe0' || c === '#38b36a' ? '#ffd27a' : '#ffab3a', power: 0.4, reach: 0.24 })
  })
  const paper = ['#ff5a3c', '#ffb02e', '#8a63ff', '#38b36a', '#ff6fa8', '#2f8fe0']; [2, 5, 9, 12, 15, 18].forEach((i, j) => lantern(-0.61 + i * 0.061, bdz, G + 0.013, k.rnd(-0.3, 0.3), paper[j], 0.92))

  // two children crouching, one with a long match, one cupping a flame; the grown-ups in ruanas behind
  const kid = (o: Body) => person(k, { y: G, s: 1.95, hip: 0.036, lean: 0.42, feet: [[-0.022, 0, 0.02], [0.022, 0, 0.024]], ...o })
  kid({ x: -0.29, z: 0.075, ry: 0.22, skin: '#c98f66', hair: '#2a1a12', style: 'bun', top: '#d9476b', legs: '#4a5f86', shoe: '#7c2f2a', scarf: '#f2c230', hands: [[-0.02, 0.05, 0.052], [0.026, 0.066, 0.062]], look: [0.02, 0.15], more: p => { k.add(stick([0.026, 0.066, 0.062], [0.05, 0.052, 0.078], 0.0012), p('#d9b884')); k.add(k.sphere(0.0026, 5, 4), { color: '#ffb040', emit: 1, anim: 'flicker' }, { x: 0.05, y: 0.05, z: 0.078 }) } })
  kid({ x: 0.21, z: 0.075, ry: -0.18, skin: '#a8714a', hair: '#1a1310', top: '#3f7f8c', legs: '#6b4a3a', shoe: '#d8d2c4', hat: 'beanie', hatColor: '#e0832f', hands: [[-0.022, 0.052, 0.058], [0.016, 0.05, 0.06]], look: [0.05, -0.1], mouth: 'smile' })
  const ruana = (c: string, band: string) => (p: (c: string, g?: number) => { color: string }) => { k.add(turned([[0.055, 0.052], [0.05, 0.075], [0.034, 0.116], [0.012, 0.132]], 11), p(c, 0.45), { sz: 0.8 }); for (const y of [0.056, 0.066]) k.add(turned([[0.0555 - (y - 0.052) * 0.2, 0], [0.0548 - (y - 0.052) * 0.2, 0.004]], 11), p(band, 0.3), { y, sz: 0.8 }) }
  person(k, { x: -0.17, y: G + 0.026, z: F + 0.09, ry: 0.15, s: 1.78, skin: '#b97f55', hair: '#a8a39a', style: 'bun', top: '#8d3b32', dress: [0.026, '#5a3b52'], hands: [[-0.03, 0.074, 0.052], [0.03, 0.074, 0.052]], look: [0.12, 0], more: ruana('#c9b79a', '#8d3b32') })
  person(k, { x: 0.11, y: G + 0.026, z: F + 0.09, ry: -0.1, s: 1.9, skin: '#c98f66', hair: '#3a2a20', top: '#4a5560', legs: '#39485c', hands: [[-0.034, 0.07, 0.05], [0.036, 0.074, 0.05]], look: [0.12, 0.1], mouth: 'sing', more: ruana('#5b6470', '#d9a441') })

  // a bike leaning on the wall, ready for the night ride
  k.in({ x: 0.56, y: G - 0.002, z: F + 0.075, rx: -0.2, ry: 0.06 }, () => {
    const t = { color: '#17191e', grain: 0.2 }, f = { color: '#e0483a', metal: 0.4, grain: 0.05 }, m = { color: '#aeb6bd', metal: 0.8 }, a: P3 = [-0.088, 0.06, 0], b: P3 = [0.088, 0.06, 0], c: P3 = [-0.012, 0.06, 0], seat: P3 = [-0.034, 0.135, 0], head: P3 = [0.064, 0.14, 0]
    for (const w of [a, b]) { k.add(k.torus(0.056, 0.0052, 18), t, { x: w[0], y: w[1] }); for (let i = 0; i < 5; i++) { const q = (i / 5) * Math.PI; k.add(stick([w[0] - Math.cos(q) * 0.054, w[1] - Math.sin(q) * 0.054, 0], [w[0] + Math.cos(q) * 0.054, w[1] + Math.sin(q) * 0.054, 0], 0.0008), m) } }
    for (const [u, v] of [[a, seat], [a, c], [c, seat], [c, head], [seat, head], [head, b]] as [P3, P3][]) k.add(stick(u, v, 0.0045, 5), f); k.add(stick(head, [0.058, 0.162, 0], 0.004, 4), m); k.add(stick([0.058, 0.162, -0.03], [0.058, 0.162, 0.03], 0.0042, 5), t); k.add(k.sphere(0.011, 6, 4), t, { x: -0.038, y: 0.136, sx: 1.7, sy: 0.55 }); k.add(k.sphere(0.0072, 6, 4), { color: '#fff1cf', emit: 0.95 }, { x: 0.078, y: 0.142, z: 0.006 }); k.add(k.sphere(0.005, 5, 4), { color: '#ff4030', emit: 0.8 }, { x: -0.056, y: 0.118 }); k.lamp(0.11, 0.14, 0.04, { color: '#ffe6b8', power: 0.16, reach: 0.2 })
  })

  // geraniums on the balcony and by the door
  clump(k, 20, i => [-0.47 + 0.94 * ((i + k.rnd(0.7)) / 20), by + 0.12 + k.rnd(0.035), bz + 0.024, k.rnd(0.05, 0.08)], ['#e8364a', '#ff6f8a', '#ff8a4a'], { every: 1 })
  for (const [x, s] of [[-0.22, 0.8], [-0.66, 1], [0.26, 0.72]]) k.in({ x, y: G, z: F + 0.07, s }, () => { k.add(turned([[0.028, 0], [0.043, 0.055], [0.048, 0.06], [0.044, 0.07], [0, 0.064]], 9), { color: k.pick(['#b9623c', '#a85535']), grain: 0.6, moss: 0.2 }); clump(k, 5, () => { const a = k.rnd(6.28), r = k.rnd(0.032); return [Math.cos(a) * r, 0.06 + k.rnd(0.05), Math.sin(a) * r, k.rnd(0.07, 0.11)] }, ['#e8364a', '#ff6f8a'], { every: 2, fern: true }) })
  k.foliage(12, () => [k.rnd(-0.7, 0.7), 0.31 + k.rnd(0.015), 0.012, k.rnd(0.03, 0.05)], { kinds: ['tuft'] })
}
