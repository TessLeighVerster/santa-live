import { type Kit, type P3, mix, smooth } from '../tools/kit.ts'
// Christmas Eve on a painted, sloping street under Table Mountain. A Christmas band plays its way down the hill; neighbours come out to listen.
const BAND: { id: string; label: string; x: number; z: number; ry: number; play: 'banjo' | 'guitar' | 'cello' | 'sax' | 'trumpet' | 'drum' }[] = [
  { id: 'banjo', label: 'Banjo', x: -0.5, z: 1.3, ry: 0.22, play: 'banjo' }, { id: 'sax', label: 'Saxophone', x: 0.02, z: 1.5, ry: 0, play: 'sax' }, { id: 'guitar', label: 'Guitar', x: 0.5, z: 1.32, ry: -0.22, play: 'guitar' },
  { id: 'cello', label: 'Cello', x: -0.26, z: 0.84, ry: 0.12, play: 'cello' }, { id: 'trumpet', label: 'Trumpet', x: 0.27, z: 0.86, ry: -0.1, play: 'trumpet' }, { id: 'drum', label: 'Drum', x: 0.72, z: 0.86, ry: -0.3, play: 'drum' },
]
const street = (z: number) => 0.085 * Math.max(0, 1.2 - z) // the hill climbs away from us
export const meta = {
  viewFrom: 0, height: 2.4, radius: 7, focus: [0, 0.56, -0.1], dist: 4.1, pitch: 0.12, fov: 34, land: [-0.86, street(-0.55) + 0.03, -0.6, 1.36],
  landmark: { x: 0.2, y: -0.55, z: -14.5, s: 2.15 }, circle: { x: 0, y: 4.3, z: -8.5, r: 4.6 }, palette: ['#FFB24A', '#ff7a59', '#4fd0c0'], hot: BAND.map(b => ({ id: b.id, label: b.label, p: [b.x, street(b.z), b.z], r: 0.2 })), teamScale: 0.215,
}
export const bakeOptions = { aoDist: 0.7, fine: 0.13, coarse: 0.8, maxTris: 78000 }

export function build(k: Kit) {
  const hill = (x: number, z: number) => street(z) + 0.1 * smooth(1.9, 4, Math.abs(x)) * (1 + k.fbm(x * 0.7, z * 0.7, 3)) - 0.9 * smooth(-4.2, -6.6, z)
  k.island({ radius: 7, rings: 44, height: (x, z) => hill(x, z), grain: 0.85, moss: 0.25, color: (x, z) => (Math.abs(x) < 0.98 ? mix('#6f6a66', '#8a8178', 0.5 + 0.5 * k.noise(x * 7, z * 7)) : Math.abs(x) < 1.32 ? '#9a8f82' : mix('#4c5a36', '#75683f', 0.5 + 0.5 * k.noise(x * 1.7, z * 1.7))) })
  // cobbles
  for (let r = 0; r < 58; r++) { const z = 3.0 - r * 0.098; for (let c = 0; c < 18; c++) { if (k.rnd() < 0.12) continue; const x = -0.92 + c * 0.106 + (r % 2) * 0.05; k.add(k.box(0.096, 0.02, 0.084, z > 0.6 ? 0.01 : 0), { color: k.pick(['#7d7570', '#8d837b', '#6a6664', '#938676']), grain: 0.8, metal: 0.18, vary: 0.12 }, { x, y: street(z) - 0.008 + k.rnd(0.006), z, ry: k.rnd(-0.08, 0.08), rx: 0.085 }) } }
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const z = 3 - i * 0.55; k.add(k.box(0.09, 0.06, 0.54, 0.012), { color: '#b4a894', grain: 0.7 }, { x: s * 1.0, y: street(z) - 0.012, z, rx: 0.085 }) }

  // the painted houses: flat parapets, tall sash windows, stoeps
  const paint = ['#e2574c', '#2f9fa8', '#f0b440', '#7fb86a', '#d9688f', '#4f7fc4', '#ef8a3d', '#9a78c2', '#e9dcc0', '#38a585']
  const house = (side: number, z: number, i: number, lit: number) => {
    const w = 0.86, h = k.rnd(0.78, 0.94), d = 1.1, y = street(z) + 0.03, c = paint[(i * 3 + (side > 0 ? 1 : 6)) % paint.length], trim = '#f1ead9'
    k.in({ x: side * 1.98, y, z, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => {
      k.add(k.box(w, h, d, 0.012), { color: c, grain: 0.4, vary: 0.03 }, { z: 0 }); const F = d / 2
      k.add(k.box(w + 0.03, 0.045, 0.06, 0.008), { color: trim, grain: 0.3 }, { y: h - 0.12, z: F }); k.add(k.box(w + 0.015, 0.04, 0.05, 0.006), { color: trim, grain: 0.3 }, { y: h - 0.005, z: F - 0.01 })
      if (i % 3 === 0) k.add(k.extrude([[-0.2, 0], [0.2, 0], [0.17, 0.08], [0.07, 0.12], [-0.07, 0.12], [-0.17, 0.08]], 0.05), { color: c, grain: 0.4, vary: 0 }, { y: h + 0.03, z: F - 0.02 })
      // stoep with steps
      k.add(k.box(w, 0.09, 0.2, 0.01), { color: '#a9543f', grain: 0.6 }, { z: F + 0.1, y: -0.03 }); k.add(k.box(0.26, 0.05, 0.09, 0.008), { color: '#b8ab98', grain: 0.6 }, { z: F + 0.24, y: -0.03, x: -0.17 })
      // door
      k.add(k.box(0.2, 0.42, 0.03, 0.006), { color: trim, grain: 0.3 }, { x: -0.17, y: 0.06, z: F }); k.add(k.box(0.155, 0.32, 0.03, 0.005), { color: k.pick(['#3b2a20', '#1f4f55', '#7c2230', '#27432f']), grain: 0.5 }, { x: -0.17, y: 0.06, z: F + 0.008 }); k.window(-0.17, 0.395, F + 0.008, 0.14, 0.06, { emit: 0.7 })
      // windows with shutters
      for (const wx of [0.16, 0.33].slice(0, 2)) { const on = k.rnd() < lit; k.add(k.box(0.125, 0.3, 0.02, 0.004), { color: trim, grain: 0.3 }, { x: wx, y: 0.17, z: F }); k.window(wx, 0.185, F + 0.001, 0.095, 0.265, { emit: on ? k.rnd(0.5, 0.85) : 0.06, color: on ? k.pick(['#FFB95A', '#FFCB7A', '#ff9f4d']) : '#20344e', lamp: on ? 0.45 : 0 }); k.add(k.box(0.1, 0.01, 0.012, 0), { color: trim }, { x: wx, y: 0.315, z: F + 0.012 }); k.add(k.box(0.01, 0.265, 0.012, 0), { color: trim }, { x: wx, y: 0.185, z: F + 0.012 }) }
      // lamp by the door
      k.add(k.box(0.035, 0.055, 0.035, 0), { color: '#FFC36B', emit: 0.9, anim: 'flicker' }, { x: -0.03, y: 0.42, z: F + 0.04 }); k.lamp(-0.03, 0.42, F + 0.11, { power: 0.85, reach: 0.55 })
      // pots and flowers
      for (let q = 0; q < 2; q++) { const px = k.rnd(-0.02, 0.4); k.add(k.lathe([[0.025, 0], [0.04, 0.06], [0.044, 0.065]], 7), { color: '#b4623c', grain: 0.6 }, { x: px, y: 0.06, z: F + 0.12 }); k.foliage(1, () => [px, F + 0.12, 0.12, 0.13], { kinds: ['flower'], blossom: ['#e8466b', '#ff8fb0', '#ffd24a'] }) }
      if (i % 2 === 0) for (let q = 0; q < 26; q++) { const u = k.rnd(); k.foliage(1, () => [-0.42 + 0.3 * u * u, F + 0.02, 0.1 + u * (h - 0.05), k.rnd(0.09, 0.15)], { kinds: ['flower', 'bush'], leaf: ['#2f6b3a', '#3f7d3d'], blossom: ['#d23a86', '#e85aa0', '#c02a72'] }) } // bougainvillea
    })
  }
  for (let i = 0; i < 6; i++) { house(-1, 1.95 - i * 0.98, i, 0.85); house(1, 1.6 - i * 0.98, i + 1, 0.85) }
  // roofs and houses stepping up behind, so the street belongs to a town
  for (let i = 0; i < 54; i++) { const s = k.rnd() < 0.5 ? -1 : 1, x = s * k.rnd(2.9, 5.6), z = k.rnd(-4.6, 2.2), y = hill(x, z), h = k.rnd(0.35, 0.7); k.in({ x, y: y - 0.05, z, ry: k.rnd(-0.2, 0.2) + (s > 0 ? -1.57 : 1.57) }, () => { k.add(k.box(k.rnd(0.5, 0.8), h, 0.6, 0), { color: k.pick(paint), grain: 0.35 }); k.window(k.rnd(-0.15, 0.15), h * 0.35, 0.301, 0.1, 0.14, { emit: 0.6 }); k.window(0.2, h * 0.35, 0.301, 0.09, 0.14, { emit: k.rnd(0.1, 0.6) }) }); if (i % 4 === 0) k.lamp(x - s * 0.5, y + 0.3, z, { power: 0.6, reach: 0.7 }) }

  // strings of lights and paper bunting across the street
  const cols = ['#FFB24A', '#ff7a59', '#4fd0c0', '#FFE0A0', '#ff8fb0']
  for (let i = 0; i < 6; i++) { const z = 1.7 - i * 0.95, y = street(z) + 0.98, A: P3 = [-1.13, y, z + 0.1], B: P3 = [1.13, y + 0.02, z - 0.12]; k.string(A, B, 17, { colors: cols, sag: 0.2, size: 0.0135, power: 0.45 }); for (const [q, px] of [A, B].entries()) { void q; k.add(k.cyl(0.011, 0.015, y - street(z) + 0.04, 6), { color: '#2a2d34', metal: 0.4 }, { x: px[0], y: street(px[2]), z: px[2] }) } }

  // palms and milkwoods
  for (const [x, z, s] of [[-1.28, 2.5, 0.85], [1.3, 2.35, 0.75], [-1.25, -2.9, 0.9], [1.28, -3.4, 1], [3.1, 1.4, 1.1], [-3.4, 0.6, 1.15]] as const) k.tree('palm', x, z, s, hill(x, z))
  k.foliage(170, () => { const s = k.rnd() < 0.5 ? -1 : 1, x = s * k.rnd(2.7, 6.2), z = k.rnd(-5, 4.6); return [x, z, hill(x, z) - 0.02, k.rnd(0.18, 0.42)] }, { kinds: ['bush', 'bush', 'tree', 'flower', 'fern'], leaf: ['#2f6240', '#3f7a45', '#5a7f52', '#2a5436'], blossom: ['#e07a5f', '#ffd24a', '#e85aa0'] })
  k.foliage(46, () => { const s = k.rnd() < 0.5 ? -1 : 1, z = k.rnd(-3.6, 3.4); return [s * k.rnd(1.06, 1.2), z, street(z), k.rnd(0.06, 0.12)] }, { kinds: ['tuft', 'flower', 'bush'] })

  // the band, all in the same uniform: black blazers, white trousers, yellow ties, white hats with a black and yellow band and a dark feather
  for (const m of BAND) k.in({ x: m.x, y: street(m.z) + 0.012, z: m.z, ry: m.ry, s: 1.85 }, () => {
    const a = 'people' as const, skin = { color: k.pick(['#8d5a3a', '#a8714a', '#6b4028', '#c08a5e']), grain: 0, anim: a, vary: 0 }, coat = { color: '#23242e', grain: 0.12, anim: a, vary: 0 }, white = { color: '#ece6d8', grain: 0.12, anim: a, vary: 0 }, yellow = { color: '#f2b92f', grain: 0.05, anim: a, vary: 0 }, brass = { color: '#e3ab45', metal: 0.9, grain: 0.05, anim: a, vary: 0 }, wood = { color: '#a5602f', grain: 0.3, anim: a, vary: 0 }, dark = { color: '#1b1d26', grain: 0.1, anim: a, vary: 0 }
    for (const s of [-1, 1]) { k.add(k.cyl(0.014, 0.012, 0.075, 6), white, { x: s * 0.017 }); k.add(k.box(0.022, 0.012, 0.036, 0), white, { x: s * 0.017, z: 0.006 }) }
    k.add(k.lathe([[0.034, 0.062], [0.037, 0.09], [0.031, 0.118], [0.013, 0.13]], 9), coat); k.add(k.box(0.024, 0.052, 0.004, 0), white, { y: 0.07, z: 0.033 }); k.add(k.box(0.0085, 0.046, 0.004, 0), yellow, { y: 0.074, z: 0.0355 }); k.add(k.sphere(0.0042, 6, 5), yellow, { x: 0.02, y: 0.102, z: 0.031 }); k.add(k.sphere(0.022, 10, 8), skin, { y: 0.128 })
    k.add(k.cyl(0.037, 0.037, 0.004, 14), white, { y: 0.158 }); k.add(k.cyl(0.021, 0.0235, 0.02, 12), white, { y: 0.16 }); k.add(k.cyl(0.0244, 0.0248, 0.004, 12), dark, { y: 0.161 }); k.add(k.cyl(0.0242, 0.0246, 0.003, 12), yellow, { y: 0.165 }); k.add(k.bar([0.024, 0.162, 0], [0.031, 0.192, -0.008], 0.0028, 4), dark)
    const arm = (s: number, e: P3, h: P3) => { k.add(k.tube([[s * 0.03, 0.118, 0], e, h], 0.0085, 5, true, 6), coat); k.add(k.sphere(0.009, 6, 4), skin, { x: h[0], y: h[1] - 0.009, z: h[2] }) }
    if (m.play === 'banjo' || m.play === 'guitar') { const g = m.play === 'guitar'; arm(1, [0.055, 0.085, 0.02], [0.02, 0.08, 0.052]); arm(-1, [-0.06, 0.09, 0.03], [-0.072, 0.115, 0.05]); k.in({ x: 0.018, y: 0.078, z: 0.045, rz: 0.35 }, () => { if (g) { k.add(k.at(k.cyl(0.026, 0.026, 0.016, 12), { rx: Math.PI / 2 }), wood, { x: 0.012 }); k.add(k.at(k.cyl(0.02, 0.02, 0.016, 12), { rx: Math.PI / 2 }), wood, { x: -0.016 }); k.add(k.at(k.cyl(0.008, 0.008, 0.001, 8), { rx: Math.PI / 2 }), dark, { z: 0.017 }) } else { k.add(k.at(k.cyl(0.026, 0.026, 0.011, 14), { rx: Math.PI / 2 }), white); k.add(k.torus(0.026, 0.0035, 14), brass, { z: 0.011 }) } k.add(k.box(0.09, 0.007, 0.006, 0), dark, { x: -0.06, y: -0.003, z: 0.008 }); k.add(k.box(0.02, 0.012, 0.006, 0), dark, { x: -0.11, y: -0.005, z: 0.008 }) }) }
    if (m.play === 'sax') { arm(1, [0.055, 0.09, 0.03], [0.02, 0.085, 0.058]); arm(-1, [-0.055, 0.1, 0.03], [0.0, 0.112, 0.055]); k.add(k.tube([[0, 0.142, 0.026], [0.004, 0.142, 0.045], [0.008, 0.11, 0.06], [0.016, 0.066, 0.062], [0.024, 0.054, 0.078], [0.03, 0.074, 0.094]], 0.0065, 7, true, 18), brass); k.add(k.at(k.cone(0.019, 0.028, 10), { rx: Math.PI - 0.5 }), brass, { x: 0.032, y: 0.094, z: 0.092 }) }
    if (m.play === 'trumpet') { arm(1, [0.05, 0.12, 0.03], [0.012, 0.14, 0.055]); arm(-1, [-0.05, 0.12, 0.03], [-0.01, 0.138, 0.062]); k.add(k.bar([0, 0.144, 0.026], [0, 0.152, 0.11], 0.0042, 6), brass); k.add(k.at(k.cone(0.018, 0.03, 10), { rx: -Math.PI / 2 - 0.1 }), brass, { y: 0.1535, z: 0.13 }); k.add(k.at(k.torus(0.012, 0.0032, 10), { ry: Math.PI / 2, sx: 1.8 }), brass, { y: 0.14, z: 0.066 }) }
    if (m.play === 'cello') { arm(1, [0.06, 0.085, 0.03], [0.03, 0.068, 0.066]); arm(-1, [-0.06, 0.1, 0.03], [-0.062, 0.125, 0.056]); k.in({ x: 0.03, y: 0.035, z: 0.05, rx: -0.08, rz: 0.72 }, () => { k.add(k.extrude([[-0.03, 0.01], [0.03, 0.01], [0.036, 0.03], [0.022, 0.048], [0.028, 0.072], [0.012, 0.086], [-0.012, 0.086], [-0.028, 0.072], [-0.022, 0.048], [-0.036, 0.03]], 0.018), wood); k.add(k.box(0.008, 0.075, 0.007, 0), dark, { y: 0.08, z: 0.004 }); k.add(k.sphere(0.007, 6, 5), wood, { y: 0.15 }) }); k.add(k.tube([[0.034, 0.06, 0.05], [0.036, 0.122, 0.012], [-0.02, 0.126, -0.01], [-0.045, 0.1, 0.03]], 0.0028, 4), dark) }
    if (m.play === 'drum') { arm(1, [0.055, 0.09, 0.02], [0.035, 0.095, 0.055]); arm(-1, [-0.055, 0.09, 0.02], [-0.03, 0.105, 0.055]); k.add(k.cyl(0.034, 0.034, 0.034, 14), { color: '#c43a3a', grain: 0.2, anim: a, vary: 0 }, { y: 0.05, z: 0.062 }); for (const y of [0.049, 0.082]) k.add(k.at(k.torus(0.034, 0.003, 14), { rx: Math.PI / 2 }), brass, { y, z: 0.062 }); k.add(k.cyl(0.032, 0.032, 0.002, 14), white, { y: 0.083, z: 0.062 }); for (const s of [-1, 1]) k.add(k.bar([s * 0.032, 0.1, 0.055], [s * 0.008, 0.088, 0.07], 0.002, 4), wood) }
  })
  // neighbours: on the stoeps, on the pavement, children dancing in front
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = k.rnd(-3.2, 2.0), on = k.rnd() < 0.45, x = s * (on ? k.rnd(1.24, 1.36) : k.rnd(1.02, 1.18)); k.figure(x, z, { y: street(z) + (on ? 0.09 : 0.03), ry: s > 0 ? -1.57 + k.rnd(-0.6, 0.6) : 1.57 + k.rnd(-0.6, 0.6), s: k.rnd(1.3, 1.75), arms: k.pick(['down', 'forward', 'up', 'one-up']), skirt: k.rnd() < 0.45 }) }
  for (const [x, z, r] of [[-0.8, 1.95, 0.4], [-0.62, 2.08, 1.2], [0.74, 2.0, -0.5], [0.9, 1.85, -1.1]] as const) k.figure(x, z, { y: street(z) + 0.015, ry: r + Math.PI, s: 1.15, arms: 'up', skirt: x > 0.8 })
  // folding table with food on the pavement
  k.in({ x: -1.13, y: street(1.25) + 0.03, z: 1.18, ry: 1.57 }, () => { k.add(k.box(0.42, 0.015, 0.16, 0), { color: '#e9e2d4', grain: 0.1 }, { y: 0.17 }); for (const s of [-1, 1]) k.add(k.box(0.012, 0.17, 0.12, 0), '#6b4a32', { x: s * 0.17 }); for (let i = 0; i < 6; i++) k.add(k.sphere(0.022, 7, 5), { color: k.pick(['#e8a23a', '#c4472f', '#7fb84f', '#d8c08a']), grain: 0.3 }, { x: -0.16 + i * 0.064, y: 0.185, z: k.rnd(-0.03, 0.03) }); k.lamp(0, 0.34, 0.02, { power: 0.5, reach: 0.4, bulb: 0.018 }) })
  // light on the street itself: pools, not a flood
  for (const [x, z] of [[-0.2, 1.6], [0.35, 0.9], [-0.3, -0.7], [0.4, -1.3], [0, -2.6]]) k.lamp(x, street(z) + 0.85, z, { power: 0.75, reach: 0.75, color: '#ffc27a' })
  k.lamp(0, 0.5, 1.9, { power: 0.8, reach: 0.8, color: '#ffb765' })
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283), r = k.rnd(5, 6.6); k.mist(Math.cos(a) * r, 0.15, Math.sin(a) * r, k.rnd(0.8, 1.5), 0.2) }
  for (let i = 0; i < 12; i++) k.mist(k.rnd(-4, 4), 0.1, k.rnd(-6.4, -4.8), k.rnd(0.9, 1.6), 0.24)
}
