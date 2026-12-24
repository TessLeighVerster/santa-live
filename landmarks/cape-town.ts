import { type Kit, mix, smooth, lerp } from '../tools/kit.ts'

// Table Mountain seen from Table Bay (north). Flat top about 3 km wide, Devil's Peak to the east, Lion's Head and Signal Hill to the west.
export const meta = { viewFrom: 0, height: 2.3, radius: 4.5 }
const LOW = 0.66 // Tessa: a bit less tall. The real one is about three times as wide as it is high.
export function build(k: Kit) {
  const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2)
  const height = (x: number, z: number) => {
    const wob = k.fbm(x * 1.3 + 3, z * 1.3, 4), gully = Math.abs(k.fbm(x * 3.1, 2.2, 4)) * 0.62 + 0.09 * Math.abs(Math.sin(x * 11 + 2 * k.noise(x * 2, 4)))
    // the table: a steep front cliff facing north (-z), level top
    const front = z + 0.35 + 0.22 * wob + gully * 0.5, side = Math.abs(x) - 2.35 + 0.2 * k.fbm(z * 2, 9, 2)
    const wall = smooth(-0.35, 0.28, front) * smooth(0.45, -0.2, side) * smooth(3.4, 1.6, z)
    let y = 2.55 * wall * (1 + 0.012 * k.noise(x * 5, z * 5)) + 0.75 * smooth(-1.9, 0.1, z) * smooth(3.7, 1.8, Math.abs(x) + Math.max(0, z) * 0.4) * (1 - wall) * (0.85 + 0.5 * wob)
    y = Math.max(y, 2.35 * bump(x, z, 2.95, 0.15, 0.62, 0.9) * (0.9 + 0.35 * wob) + 0.35 * bump(x, z, 2.85, -0.2, 1.1, 1.2)) // Devil's Peak
    y = Math.max(y, 1.75 * bump(x, z, -2.95, -0.55, 0.36, 0.42) * (0.95 + 0.25 * wob) + 0.55 * bump(x, z, -2.9, -0.6, 0.8, 0.95)) // Lion's Head
    y = Math.max(y, 0.62 * bump(x, z, -2.35, -1.85, 0.42, 0.75)) // Signal Hill
    const coast = smooth(-3.05, -2.55, z + 0.25 * Math.sin(x * 1.7) + 0.2 * wob) * smooth(4.35, 3.7, Math.hypot(x, z))
    return lerp(-0.12, y * LOW + 0.07, coast)
  }
  k.island({ radius: 4.5, rings: 38, height, grain: 0.95, moss: 0.55, color: (x, z, y, steep) => {
    const cliff = smooth(0.62, 1.4, steep), band = 0.5 + 0.5 * Math.sin(y * 24 + k.noise(x * 2, z * 2) * 2)
    const rock = mix('#5b5750', '#a39c90', band * 0.6 + 0.2), green = mix('#2c4a2f', '#4e6a39', 0.5 + 0.5 * k.noise(x * 2.5, z * 2.5))
    return y < 0.05 ? '#8d7f63' : mix(green, rock, Math.max(cliff, smooth(1.6, 1.72, y) * 0.55))
  } })
  // Table Bay
  k.water(k.sea(4.4, 0.045), { color: '#0d3f58', foam: 0.12 })
  // the city bowl: hundreds of small lit houses between the mountain and the sea
  for (let i = 0; i < 320; i++) {
    const x = k.rnd(-2.3, 2.9), z = k.rnd(-2.6, -0.75), y = height(x, z)
    if (y < 0.06 || y > 0.56 || k.rnd() > 1.15 - y * 1.4) continue
    const tall = z < -1.75 && Math.abs(x - 0.3) < 0.9 && k.rnd() < 0.5, h = tall ? k.rnd(0.18, 0.42) : k.rnd(0.05, 0.1), w = k.rnd(0.06, 0.11)
    k.in({ x, y: y - 0.02, z, ry: k.rnd(-0.3, 0.3) }, () => {
      k.add(k.box(w, h, w, 0), { color: k.pick(['#cfc3b0', '#b9a58c', '#8f9aa6', '#d8b48a', '#a56b57']), grain: 0.15 })
      const rows = tall ? Math.floor(h / 0.055) : 1
      for (let r = 0; r < rows; r++) if (k.rnd() < 0.72) k.window(0, 0.03 + r * 0.055, -w / 2, w * 0.6, 0.022, { ry: Math.PI, emit: k.rnd(0.3, 0.8), color: k.pick(['#FFB24A', '#FFD08A', '#FFE3B8', '#ff9a4a']) })
    })
    if (i % 5 === 0) k.lamp(x, y + 0.13, z - 0.06, { power: 0.42, reach: 0.42, color: '#FFAA45' })
  }
  // floodlights on the cliff face, as on a festive night
  for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) k.lamp(x, 0.66, -1.1, { power: 1.25, reach: 0.72, color: '#ffb765' })
  k.lamp(2.8, 0.5, -1.0, { power: 1.0, reach: 0.7, color: '#ffb765' }); k.lamp(-2.9, 0.5, -1.35, { power: 0.8, reach: 0.55, color: '#ffb765' })
  // upper cable station
  k.in({ x: -1.55, y: height(-1.55, 0.35), z: 0.3 }, () => { k.add(k.cyl(0.09, 0.1, 0.08, 10), '#cbb89a'); k.lamp(0, 0.16, -0.1, { power: 0.6, reach: 0.5 }) ; k.window(0, 0.02, -0.1, 0.12, 0.035, { ry: Math.PI, emit: 0.9 }) })
  // harbour lights and pines
  for (let i = 0; i < 26; i++) { const x = k.rnd(-1.6, 2.4), z = -2.62 + k.rnd(-0.06, 0.1); k.lantern(x, z, { y: Math.max(0, height(x, z)), h: 0.09, power: 0.35 }) }
  for (let i = 0; i < 90; i++) { const x = k.rnd(-3.6, 3.6), z = k.rnd(-1.6, 0), y = height(x, z); if (y > 0.28 && y < 0.75) k.tree(k.pick(['broadleaf', 'pine'] as const), x, z, k.rnd(0.09, 0.16), y - 0.02) }
  // fynbos on the slopes, silver trees, proteas; gardens between the houses; milkwoods by the shore
  const plant = (x: number, z: number, lo: number, hi: number, s: number): [number, number, number, number] | null => { const y = height(x, z); return y < lo || y > hi || k.noise(x * 2.4 + 7, z * 2.4) < -0.12 ? null : [x, z, y - 0.01, s] }
  k.foliage(330, () => plant(k.rnd(-3.6, 3.6), k.rnd(-2.4, 0.1), 0.3, 1.0, k.rnd(0.09, 0.18)), { kinds: ['bush', 'bush', 'tuft', 'flower', 'tree'], leaf: ['#3f6b45', '#5a7f52', '#2f5a38', '#7d9a78'], blossom: ['#e07a5f', '#e8a0a8', '#f0c55a'] })
  k.foliage(185, () => plant(k.rnd(-2.4, 2.9), k.rnd(-2.65, -0.9), 0.07, 0.42, k.rnd(0.09, 0.17)), { kinds: ['tree', 'tree', 'bush', 'flower'], blossom: ['#d8468a', '#e8b04a'] })
  k.foliage(90, () => plant(k.rnd(-1.8, 1.9), k.rnd(0.1, 1.4), 1.5, 2, k.rnd(0.07, 0.12)), { kinds: ['bush', 'tuft'], leaf: ['#4d6b48', '#6c8560'] })
  // the tablecloth: cloud pouring over the edge
  for (let i = 0; i < 26; i++) { const x = k.rnd(-2.0, 2.1); k.mist(x, 1.83 + k.rnd(-0.12, 0.12), k.rnd(-0.15, 0.9), k.rnd(0.35, 0.7), 0.34, '#c9dcea') }
  for (let i = 0; i < 14; i++) k.mist(k.rnd(-1.9, 2), 1.56 - k.rnd(0.25), -0.42, k.rnd(0.25, 0.4), 0.2, '#c9dcea')
  for (let i = 0; i < 26; i++) { const a = k.rnd(6.283); k.mist(Math.cos(a) * 4.1, 0.12, Math.sin(a) * 4.1, k.rnd(0.6, 1.1), 0.18) }
}
