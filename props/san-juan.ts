import { type Kit, type P2, type P3 } from '../tools/kit.ts'
import { type Body, clump, faces, person, stick, turned } from './buenos-aires.ts'
// A parranda: friends turn up at a blue door in Old San Juan late at night with a cuatro, a guiro, maracas and a guitar, and wake the house.
export const meta = { r: 0.9, h: 1.12, hot: [
  { id: 'cuatro', label: 'The cuatro, a small guitar', p: [-0.21, 0.072, 0.2] as P3, r: 0.13 }, { id: 'guiro', label: 'The güiro, a gourd you scrape', p: [0.24, 0.072, 0.21] as P3, r: 0.13 }, { id: 'door', label: 'Woken up by a song', p: [0.0, 0.1, -0.1] as P3, r: 0.12 },
] }
type Paint = (color: string, grain?: number, metal?: number) => { color: string; grain: number; metal: number; anim: 'people'; vary: number }

/** A plucked instrument across the body, neck towards the player's left hand (+x). The cuatro has pointed corners like a violin; the guitar is rounder and longer. */
function strung(k: Kit, p: Paint, kind: 'cuatro' | 'guitar', hip: number) {
  const g = kind === 'guitar', half: P2[] = g ? [[-0.046, 0], [-0.043, 0.02], [-0.026, 0.028], [-0.008, 0.021], [0.004, 0.018], [0.018, 0.022], [0.03, 0.012]] : [[-0.036, 0], [-0.034, 0.016], [-0.02, 0.024], [-0.011, 0.021], [-0.009, 0.013], [0.004, 0.013], [0.006, 0.02], [0.018, 0.019], [0.026, 0.009]]
  k.in({ x: -0.006, y: hip + 0.024, z: 0.043, rz: 0.36, ry: -0.1 }, () => {
    k.add(k.extrude([...half, ...half.slice(1).reverse().map(([x, y]) => [x, -y] as P2)].reverse(), 0.015), p(g ? '#c4803e' : '#e0a040', 0.3)); k.add(turned([[0.0078, 0], [0.0078, 0.0012], [0, 0.0012]], 8), p('#2a1710'), { x: g ? 0.004 : 0.001, z: 0.0072, rx: Math.PI / 2 })
    k.add(faces(g ? 0.082 : 0.066, 0.0075, 0.007, 'RTBF'), p('#3d2417', 0.2), { x: g ? 0.055 : 0.048, y: -0.0037, z: 0.006 }); k.add(faces(0.02, 0.0125, 0.006, 'RLTBF'), p('#5a3520', 0.2), { x: g ? 0.104 : 0.089, y: -0.006, z: 0.004 }); k.add(faces(0.004, 0.016, 0.004, 'RLTF'), p('#3d2417'), { x: g ? -0.026 : -0.021, y: -0.008, z: 0.0085 })
    for (const s of [-1, 0, 1]) k.add(stick([g ? -0.026 : -0.021, s * 0.0018, 0.0128], [g ? 0.1 : 0.085, s * 0.0014, 0.0108], 0.0004), p('#f3e7c8', 0, 0.5))
  })
}

export function build(k: Kit) {
  const white = { color: '#e9e5da', grain: 0.3, vary: 0.02 }, iron = { color: '#1d2229', metal: 0.5, grain: 0.1 }, F = -0.2, blue = { color: '#4a9fe6', grain: 0.36, vary: 0 }, coral = { color: '#e8694c', grain: 0.4, vary: 0 }, wood = { color: '#7a4526', grain: 0.6 }
  // the street of blue-grey glazed bricks that Old San Juan is known for, and a stone step along the wall
  k.add(turned([[0.88, 0], [0.87, 0.012], [0, 0.0125]], 36), { color: '#28323f', grain: 0.6, vary: 0 })
  for (let r = 0; r < 14; r++) for (let c = 0; c < 17; c++) { const x = -0.82 + c * 0.103 + (r % 2) * 0.05, z = -0.1 + r * 0.066; if (Math.hypot(x, z) > 0.82 || k.rnd() < 0.04) continue; const w = 0.047, d = 0.029; k.add(k.soup([[-w, 0, -d], [-w, 0, d], [w, 0, d], [-w, 0, -d], [w, 0, d], [w, 0, -d]]), { color: k.pick(['#5b7391', '#4c6583', '#6a7f98', '#587a8c', '#73809a']), grain: 0.55, metal: 0.28, vary: 0.14 }, { x, y: 0.0155 + k.rnd(0.003), z, ry: k.rnd(-0.04, 0.04) }) }
  k.add(faces(1.5, 0.045, 0.14, 'RLTF'), { color: '#a99f8e', grain: 0.7, moss: 0.1 }, { z: F + 0.05 })

  // the blue house, with an opening for the door, and its coral neighbour
  const hw = 1.06, hx = -0.19, H = 1.08, dw = 0.3, dh = 0.47, base = 0.03, wall = (x: number, y: number, w: number, h: number, m = blue) => k.add(faces(w, h, 0.03, 'RLTF'), m, { x, y, z: F - 0.015 })
  const dx = 0, left = hx - hw / 2, right = hx + hw / 2; wall((left + dx - dw / 2) / 2, base, dx - dw / 2 - left, dh); wall((right + dx + dw / 2) / 2, base, right - dx - dw / 2, dh); wall(hx, base + dh, hw, H - dh - base)
  k.add(faces(hw, H - base, 0.24, 'RLTK'), blue, { x: hx, y: base, z: F - 0.15 }); k.add(faces(0.4, 0.88, 0.26, 'RTFK'), coral, { x: right + 0.2, y: base, z: F - 0.13 })
  for (const [x, w, y, m] of [[hx, hw + 0.04, H, white], [right + 0.215, 0.41, 0.9, white]] as const) { k.add(faces(w, 0.03, 0.07, 'RLTBF'), m, { x, y: y - 0.05, z: F - 0.005 }); k.add(faces(w - 0.02, 0.05, 0.03, 'RLTFK'), m, { x, y: y - 0.02, z: F - 0.02 }) }
  k.add(faces(0.035, H - 0.08, 0.02, 'RLF'), white, { x: left + 0.018, y: base, z: F + 0.008 }); k.add(faces(0.035, H - 0.08, 0.02, 'RLF'), white, { x: right - 0.012, y: base, z: F + 0.008 }); k.add(faces(hw, 0.022, 0.025, 'TBF'), white, { x: hx, y: 0.6, z: F + 0.01 })

  // the tall double door: one leaf open, warm light behind, a sleepy face in a nightgown
  k.add(faces(dw + 0.02, dh + 0.02, 0.004, 'F'), { color: '#ffb862', emit: 0.28 }, { x: dx, y: base, z: F - 0.125 }); for (const s of [-1, 1]) k.add(faces(0.01, dh, 0.12, s < 0 ? 'R' : 'L'), { color: '#e9b36a', grain: 0.3 }, { x: dx + s * (dw / 2 + 0.005), y: base, z: F - 0.06 })
  for (const s of [-1, 1]) k.add(faces(0.036, dh + 0.02, 0.03, 'RLF'), white, { x: dx + s * (dw / 2 + 0.018), y: base, z: F + 0.012 }); k.add(faces(dw + 0.12, 0.04, 0.04, 'RLTBF'), white, { x: dx, y: base + dh, z: F + 0.016 }); k.add(k.gable(dw + 0.14, 0.045, 0.05), white, { x: dx, y: base + dh + 0.04, z: F + 0.012 })
  const leaf = (x: number, z: number, ry: number) => k.in({ x, y: base, z, ry }, () => { k.add(faces(0.145, dh, 0.014, 'RLTFK'), wood); for (const y of [0.03, 0.17, 0.32]) { k.add(faces(0.1, 0.115, 0.006, 'RLTF'), { color: '#935832', grain: 0.6 }, { y, z: 0.008 }); k.add(faces(0.07, 0.085, 0.006, 'RLTF'), wood, { y: y + 0.015, z: 0.011 }) } k.add(k.sphere(0.008, 6, 4), { color: '#e0b04a', metal: 0.9 }, { x: 0.052, y: 0.215, z: 0.014 }) })
  leaf(dx - 0.076, F - 0.012, 0); leaf(dx + 0.155, F - 0.075, -1.35)
  person(k, { x: 0.055, y: base + 0.02, z: F + 0.01, ry: 0.1, s: 1.66, skin: '#b97f55', hair: '#8c8782', style: 'bun', top: '#f3dfe4', dress: [0.02, '#f0cfd8'], bareLegs: true, shoe: '#e58fa6', hands: [[-0.036, 0.142, 0.026], [0.036, 0.14, 0.028]], mouth: 'sing', look: [0, -0.1] })
  k.lamp(dx + 0.04, 0.33, F - 0.02, { color: '#ffb661', power: 0.8, reach: 0.3 })

  // windows with louvred shutters below, glazed doors above
  const shutter = (x: number, y: number, w: number, h: number, ry: number, c: string) => k.in({ x, y, z: F + 0.012, ry }, () => { k.add(faces(w, h, 0.01, 'RLTFK'), { color: c, grain: 0.4 }); for (let i = 0; i < 7; i++) k.add(faces(w * 0.72, h * 0.055, 0.005, 'TF'), { color: '#f2ecdc', grain: 0.3 }, { y: h * (0.09 + i * 0.125), z: 0.006, rx: -0.35 }) })
  const win = (x: number, y: number, w: number, h: number, lit: number, c: string) => { k.add(faces(w + 0.05, h + 0.045, 0.02, 'RLTF'), white, { x, y: y - 0.02, z: F + 0.006 }); k.window(x, y, F + 0.006, w, h, { emit: lit, color: lit > 0.1 ? '#ffc271' : '#24405f' }); k.add(faces(0.008, h, 0.006, 'RLF'), white, { x, y, z: F + 0.021 }); for (const q of [0.35, 0.7]) k.add(faces(w, 0.006, 0.006, 'TF'), white, { x, y: y + h * q, z: F + 0.021 }); for (const s of [-1, 1]) shutter(x + s * (w / 2 + 0.047), y, w * 0.52, h, s * -0.35, c) }
  win(-0.5, 0.16, 0.13, 0.31, 0.45, '#e9e5da'); win(0, 0.66, 0.16, 0.3, 0.5, '#e9e5da'); win(-0.5, 0.67, 0.12, 0.25, 0.06, '#e9e5da'); win(0.55, 0.17, 0.12, 0.3, 0.45, '#2c8f86'); win(0.55, 0.58, 0.11, 0.2, 0.4, '#2c8f86')
  k.lamp(-0.5, 0.33, F + 0.13, { power: 0.35, reach: 0.35 }); k.lamp(0.55, 0.33, F + 0.13, { power: 0.35, reach: 0.35 }); k.lamp(0, 0.8, F + 0.09, { power: 0.45, reach: 0.35 })

  // the small iron balcony with ferns and coloured bulbs
  const by = 0.625, bw = 0.62, bz = F + 0.15; k.add(faces(bw, 0.02, 0.16, 'RLTBF'), { color: '#8a5a38', grain: 0.6 }, { y: by, z: F + 0.075 }); for (const x of [-0.26, -0.13, 0.13, 0.26]) k.add(k.tube([[x, by - 0.075, F + 0.004], [x, by - 0.05, F + 0.075], [x, by, F + 0.13]], 0.006, 4, true, 4), iron)
  for (const y of [0.028, 0.145]) { k.add(stick([-bw / 2, by + y, bz], [bw / 2, by + y, bz], 0.0048, 4), iron); for (const s of [-1, 1]) k.add(stick([s * bw / 2, by + y, F], [s * bw / 2, by + y, bz], 0.0048, 4), iron) }
  for (let i = 0; i < 17; i++) k.add(stick([-bw / 2 + (bw * i) / 16, by + 0.02, bz], [-bw / 2 + (bw * i) / 16, by + 0.145, bz], 0.0032), iron); for (let i = 0; i < 8; i++) k.add(k.torus(0.012, 0.0022, 8), iron, { x: -0.27 + i * 0.077, y: by + 0.086, z: bz })
  const cols = ['#ffc53d', '#ff5d6c', '#2fd6c3', '#ff9a3d', '#7fb8ff']; for (const [a, b] of [[-0.31, -0.105], [-0.105, 0.105], [0.105, 0.31]]) k.string([a, by + 0.01, bz + 0.012], [b, by + 0.01, bz + 0.012], 6, { colors: cols, sag: 0.055, size: 0.0125, power: 0.3 })
  k.string([-0.31, by + 0.14, bz + 0.004], [-0.71, 0.93, F + 0.03], 8, { colors: cols, sag: 0.05, size: 0.0125, power: 0.3 }); k.string([0.31, by + 0.14, bz + 0.004], [0.73, 0.83, F + 0.03], 8, { colors: cols, sag: 0.05, size: 0.0125, power: 0.3 })

  // yellow wall lanterns that light the faces from the side
  for (const [x, w] of [[-0.255, 1.05], [0.262, 0.85]]) { k.add(stick([x, 0.435, F], [x, 0.45, F + 0.06], 0.005, 4), iron); k.add(turned([[0.013, 0], [0.021, 0.045], [0, 0.046]], 6), { color: '#ffc248', emit: 0.95, anim: 'flicker' }, { x, y: 0.385, z: F + 0.062 }); k.add(turned([[0.026, 0], [0.012, 0.018], [0, 0.026]], 6), iron, { x, y: 0.43, z: F + 0.062 }); k.add(turned([[0.004, -0.01], [0.015, 0]], 6), iron, { x, y: 0.386, z: F + 0.062 }); k.lamp(x, 0.39, F + 0.13, { color: '#ffb547', power: w, reach: 0.48 }) }
  k.lamp(0, 0.42, 0.46, { color: '#ffb765', power: 0.85, reach: 0.45 }); k.lamp(-0.52, 0.34, 0.36, { color: '#ffb765', power: 0.4, reach: 0.34 }); k.lamp(0.55, 0.34, 0.34, { color: '#ffb765', power: 0.4, reach: 0.34 })

  // six singers, close together on both sides of the door
  const G = 0.018, sing = (o: Body) => person(k, { y: G, bareArms: true, look: [-0.12, 0], ...o })
  sing({ x: -0.21, z: 0.2, ry: 0.5, s: 1.72, skin: '#8d5a3a', hair: '#1a1310', top: '#f4efe0', legs: '#7d8b6a', hat: 'straw', mouth: 'sing', hands: [[-0.022, 0.1, 0.06], [0.062, 0.133, 0.042]], more: p => strung(k, p, 'cuatro', 0.075) })
  sing({ x: 0.24, z: 0.21, ry: -0.42, s: 1.72, skin: '#7d4c30', hair: '#15100e', top: '#ffc53d', legs: '#e6dcc6', hat: 'straw', hatColor: '#e6cf9a', hands: [[-0.026, 0.118, 0.072], [0.047, 0.092, 0.046]], more: p => {
    k.in({ x: 0.022, y: 0.088, z: 0.05, rz: 0.5 }, () => { k.add(turned([[0.001, -0.052], [0.012, -0.046], [0.0185, -0.024], [0.0175, 0.004], [0.0115, 0.03], [0.006, 0.05], [0.0015, 0.058]], 9), p('#8a5426', 0.35)); for (let i = 0; i < 9; i++) { const y = -0.03 + i * 0.0068, r = 0.0185 - Math.max(0, y) * 0.24; k.add(k.at(k.torus(r, 0.001, 7, Math.PI * 0.75), { rx: Math.PI / 2, ry: 0 }), p('#f1d9a4', 0.1), { y, ry: -0.25 * Math.PI / 2 }) } })
    k.add(faces(0.013, 0.005, 0.005, 'RLTBF'), p('#5a3520'), { x: -0.022, y: 0.117, z: 0.077 }); for (let i = 0; i < 4; i++) k.add(stick([-0.018, 0.1195, 0.0755 + i * 0.0018], [0.012, 0.106, 0.07 + i * 0.0018], 0.0006), p('#dfe3e6', 0, 0.9))
  } })
  sing({ x: -0.43, z: 0.06, ry: 0.72, s: 1.68, skin: '#c98f66', hair: '#3a261a', style: 'long', top: '#ff5d6c', dress: [0.03, '#ff5d6c'], bareLegs: true, shoe: '#e9d9b8', mouth: 'sing', hands: [[-0.05, 0.158, 0.034], [0.044, 0.148, 0.04]], more: p => maracas(k, p, [[-0.05, 0.158, 0.034], [0.044, 0.148, 0.04]]) })
  sing({ x: 0.46, z: 0.07, ry: -0.7, s: 1.7, skin: '#a8714a', hair: '#4a4440', top: '#2fb6a6', legs: '#4e5b6b', hat: 'straw', hatColor: '#cfa862', mouth: 'sing', hands: [[-0.024, 0.1, 0.06], [0.068, 0.136, 0.04]], more: p => strung(k, p, 'guitar', 0.075) })
  sing({ x: -0.58, z: 0.28, ry: 0.8, s: 1.62, skin: '#6b4229', hair: '#15100e', style: 'curls', top: '#f0954a', legs: '#d9cfb8', hands: [[-0.012, 0.12, 0.05], [0.014, 0.122, 0.052]] })
  sing({ x: 0.61, z: 0.27, ry: -0.85, s: 1.3, skin: '#c98f66', hair: '#1f1713', style: 'bun', top: '#b48ae0', dress: [0.036, '#b48ae0'], bareLegs: true, mouth: 'sing', hands: [[-0.046, 0.17, 0.03], [0.046, 0.165, 0.03]], more: p => maracas(k, p, [[-0.046, 0.17, 0.03], [0.046, 0.165, 0.03]]) })

  // pots by the wall, a creeper up the corner, ferns on the balcony, and one tiny coqui frog on a pot
  for (const [x, z, s, c] of [[-0.29, -0.06, 0.75, '#c4603c'], [0.33, -0.07, 0.62, '#b9573a'], [-0.7, -0.08, 1, '#c4603c']] as const) k.in({ x, y: 0.045, z, s }, () => { k.add(turned([[0.03, 0], [0.047, 0.058], [0.052, 0.064], [0.048, 0.074], [0, 0.068]], 9), { color: c, grain: 0.6, moss: 0.15 }); clump(k, 5, () => { const a = k.rnd(6.28), r = k.rnd(0.035); return [Math.cos(a) * r, 0.065 + k.rnd(0.05), Math.sin(a) * r, k.rnd(0.07, 0.11)] }, ['#e02b3f', '#ff4b57'], { fern: true }) })
  k.in({ x: -0.655, y: 0.112, z: -0.035, ry: 0.4, s: 0.9 }, () => { const f = { color: '#9a7a3a', grain: 0.2 }; k.add(k.sphere(0.012, 7, 5), f, { sz: 1.35, sy: 0.85 }); for (const s of [-1, 1]) { k.add(k.sphere(0.0052, 6, 4), { color: '#f0c65a', grain: 0 }, { x: s * 0.0075, y: 0.0135, z: 0.011 }); k.add(k.sphere(0.0024, 5, 3), '#1a1210', { x: s * 0.0082, y: 0.0165, z: 0.0155 }); k.add(k.sphere(0.0065, 5, 3), f, { x: s * 0.0125, y: 0, z: -0.004, sz: 1.5 }) } })
  clump(k, 30, i => { const u = i / 30; return [left + 0.03 + 0.17 * k.rnd() * (0.4 + u), 0.06 + u * 0.95, F + 0.03 + k.rnd(0.02), k.rnd(0.055, 0.095)] }, ['#e85aa0', '#d23a86', '#ff8fc0'], { every: 2 })
  clump(k, 12, i => [-0.29 + 0.58 * ((i + k.rnd(0.6)) / 12), by + 0.03 - k.rnd(0.035), bz - 0.02 + k.rnd(0.02), k.rnd(0.05, 0.075)], ['#ff5d6c', '#ffc53d'], { every: 3, fern: true })
}
function maracas(k: Kit, p: Paint, at: P3[]) { at.forEach(([x, y, z], i) => { const t = i ? 0.35 : -0.35; k.in({ x, y, z, rz: -t, rx: 0.3 }, () => { k.add(stick([0, -0.012, 0], [0, 0.024, 0], 0.003, 4), p('#6b4326')); k.add(k.sphere(0.0145, 8, 6), p(i ? '#d8432f' : '#e0a83a', 0.1), { y: 0.022, sy: 1.15 }); k.add(turned([[0.0147, 0], [0.0147, 0.004]], 8), p('#f4ead2'), { y: 0.036 }) }) }) }
