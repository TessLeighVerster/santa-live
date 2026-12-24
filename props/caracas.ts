import { type Kit, type P3 } from '../tools/kit.ts'
import { type Body, clump, faces, person, stick, turned } from './buenos-aires.ts'
// A patinata: five friends on old-style quad skates roll through the street hand in hand, under strings of warm bulbs.
export const meta = { r: 0.9, h: 0.98, hot: [
  { id: 'skaters', label: 'Five friends skating hand in hand', p: [-0.05, 0.075, 0.02] as P3, r: 0.45 }, { id: 'laces', label: 'Lacing up her skates', p: [-0.63, 0.075, 0.42] as P3, r: 0.15 },
] }

/** One quad skate: leather boot, sole plate, four chunky cream wheels, a stopper at the toe. Its wheels touch y = 0. */
function skate(k: Kit, p: P3, boot: string, tilt = 0) {
  const a = 'people' as const; k.in({ x: p[0], y: p[1], z: p[2], rx: tilt }, () => {
    k.add(turned([[0.0125, 0], [0.0115, 0.012], [0.0135, 0.026], [0.0105, 0.027]], 8), { color: boot, grain: 0.15, anim: a }, { y: 0.0165, z: -0.004 }); k.add(k.sphere(0.0105, 7, 4), { color: boot, grain: 0.15, anim: a }, { y: 0.0135, z: 0.013, sz: 1.35, sy: 0.75 })
    k.add(faces(0.019, 0.004, 0.046, 'RLTF'), { color: '#e8dcc4', grain: 0.2, anim: a }, { y: 0.0125, z: 0.004 }); for (let i = 0; i < 3; i++) k.add(stick([-0.007, 0.022 + i * 0.006, 0.0118 - i * 0.002], [0.007, 0.022 + i * 0.006, 0.0118 - i * 0.002], 0.0013), { color: '#f4ead6', anim: a })
    for (const s of [-1, 1]) for (const z of [-0.011, 0.02]) k.add(k.at(turned([[0, 0], [0.0068, 0.0008], [0.0068, 0.0064], [0, 0.0072]], 8), { rz: Math.PI / 2 }), { color: '#f0dfb4', grain: 0.05, anim: a, vary: 0.02 }, { x: s * 0.0095 + 0.0036, y: 0.0068, z })
    k.add(k.sphere(0.0045, 5, 3), { color: '#c4473a', anim: a }, { y: 0.006, z: 0.031 })
  })
}

export function build(k: Kit) {
  // a smooth grey street with a pale kerb at the back, and wide painted lines worn by wheels
  k.add(turned([[0.86, 0], [0.848, 0.018], [0.6, 0.0225], [0.3, 0.0235], [0.0, 0.024]], 40), { color: '#74706e', grain: 0.4, metal: 0.24, vary: 0 }); const G = 0.022
  for (let i = 0; i < 6; i++) { const x = -0.62 + i * 0.25; k.add(k.soup([[-0.07, 0, -0.012], [-0.07, 0, 0.012], [0.07, 0, 0.012], [-0.07, 0, -0.012], [0.07, 0, 0.012], [0.07, 0, -0.012]]), { color: '#d9c98f', grain: 0.9, vary: 0.15 }, { x, y: G + 0.0035, z: 0.3 + 0.16 * Math.sin(x * 2.2), ry: -0.34 * Math.cos(x * 2.2) }) }
  k.ring(15, 0.8, (i) => { k.add(faces(0.2, 0.04, 0.085, 'RLTFK'), { color: i % 2 ? '#c9bfae' : '#b8ad9b', grain: 0.6 }, { y: G - 0.012 }) }, Math.PI * 0.62, Math.PI * 1.44)

  // the chain. Each pair shares one grip, worked out in the street's own space and handed to both of them
  const S = 2, line = [[-0.58, 0.0, 0.3], [-0.31, -0.13, 0.12], [-0.01, -0.09, -0.08], [0.26, 0.1, -0.28], [0.48, 0.34, -0.36]] as const
  const look: Body[] = [
    { skin: '#8d5a3a', hair: '#1a1310', style: 'curls', top: '#e8b04a', legs: '#3f5f8f' }, { skin: '#c98f66', hair: '#3a261a', style: 'long', top: '#d9476b', legs: '#34517e' }, { skin: '#7d4c30', hair: '#15100e', style: 'short', top: '#3aa7a0', legs: '#4a6896' },
    { skin: '#d9a07a', hair: '#5a3420', style: 'bun', top: '#ef7d3a', legs: '#2f4a75' }, { skin: '#a8714a', hair: '#1f1713', style: 'short', top: '#5b7fd6', legs: '#4a5f86' },
  ]
  const boots = ['#c8323c', '#efe7d6', '#2f62b8', '#efe7d6', '#c8323c'], stripes = ['#f7ead0', '#ffd24a', '#f7ead0', '#7a2f5a', '#ffd24a']
  const stride: { feet: [P3, P3]; tilt: [number, number] }[] = [
    { feet: [[-0.03, 0.042, -0.052], [0.016, 0, 0.022]], tilt: [0.75, 0] }, { feet: [[-0.02, 0, 0.034], [0.03, 0.002, -0.028]], tilt: [0, 0.12] }, { feet: [[-0.016, 0, 0.018], [0.04, 0.03, -0.04]], tilt: [0, 0.6] }, { feet: [[-0.034, 0.012, -0.036], [0.018, 0, 0.034]], tilt: [0.35, 0] }, { feet: [[-0.016, 0, 0.026], [0.032, 0.045, -0.05]], tilt: [0, 0.8] },
  ]
  const grip = (i: number): P3 => { const a = line[i], b = line[i + 1]; return [(a[0] + b[0]) / 2, G + 0.088 * S - 0.012 * (i % 2), (a[1] + b[1]) / 2 + 0.03] }
  line.forEach(([x, z, ry], i) => {
    const local = (p: P3): P3 => { const dx = (p[0] - x) / S, dz = (p[2] - z) / S; return [dx * Math.cos(ry) - dz * Math.sin(ry), (p[1] - G) / S, dx * Math.sin(ry) + dz * Math.cos(ry)] }
    const L: P3 = i ? local(grip(i - 1)) : [-0.074, 0.128, 0.02], R: P3 = i < 4 ? local(grip(i)) : [0.05, 0.182, 0.018], st = stride[i], f = st.feet.map(q => [q[0], q[1] + 0.013, q[2]] as P3) as [P3, P3]
    person(k, { ...look[i], x, y: G, z, ry, s: S, hip: 0.079, lean: 0.2, feet: f, shoe: boots[i], hands: [L, R], mouth: i === 1 || i === 4 ? 'sing' : 'smile', look: [-0.22, [0.25, -0.2, 0.3, 0.15, 0.45][i]], more: p => {
      st.feet.forEach((q, j) => skate(k, q, boots[i], st.tilt[j]))
      k.in({ y: 0.079, rx: 0.2 }, () => { for (const y of [0.017, 0.027]) k.add(turned([[0.0292 + y * 0.03, 0], [0.0296 + y * 0.03, 0.0048]], 10), p(stripes[i], 0.3), { y }) }) // knitted stripes
    } })
  })

  // on the kerb: one more friend lacing up, her brother cheering them on
  k.add(k.box(0.26, 0.062, 0.1, 0.008), { color: '#b98f63', grain: 0.6 }, { x: -0.65, y: G - 0.01, z: 0.39, ry: 0.75 })
  person(k, { x: -0.63, y: G, z: 0.41, ry: 0.8, s: 1.6, hip: 0.044, lean: 0.55, skin: '#b97f55', hair: '#2a1c14', style: 'bun', top: '#8f6ac0', legs: '#3f5f8f', shoe: '#2f62b8', feet: [[-0.018, 0.013, 0.05], [0.018, 0.013, 0.05]], hands: [[-0.01, 0.052, 0.056], [0.02, 0.054, 0.054]], look: [-0.35, 0.2], more: () => { skate(k, [-0.018, 0, 0.05], '#2f62b8'); skate(k, [0.018, 0, 0.05], '#2f62b8') } })
  person(k, { x: -0.78, y: G + 0.02, z: 0.02, ry: 1.0, s: 1.3, skin: '#a8714a', hair: '#1f1713', top: '#59b36a', legs: '#5a4a3a', bareArms: true, hands: [[-0.045, 0.18, 0.02], [0.045, 0.18, 0.02]], mouth: 'sing' })
  person(k, { x: 0.71, y: G + 0.022, z: -0.24, ry: -0.7, s: 1.72, skin: '#c98f66', hair: '#cfc9c0', style: 'bun', top: '#d8d2c4', dress: [0.03, '#4fa3a5'], bareLegs: true, hands: [[-0.012, 0.108, 0.05], [0.012, 0.112, 0.05]] })
  person(k, { x: 0.6, y: G + 0.022, z: -0.42, ry: -0.5, s: 1.8, skin: '#8d5a3a', hair: '#1f1713', top: '#c9584a', legs: '#39485c', hands: [[-0.05, 0.165, 0.03], [0.012, 0.108, 0.05]] })
  // spare skates tied by their laces, over the end of the bench
  skate(k, [-0.42, G, 0.6], '#c8323c'); k.in({ x: -0.36, y: G, z: 0.625, ry: 0.7 }, () => skate(k, [0, 0, 0], '#c8323c')); for (let i = k.tris.length - 1; i >= 0 && k.tris[i].p[0].z > 0.5 && k.tris[i].p[0].x > -0.5; i--) k.tris[i].anim = 0

  // four painted poles and the strings of warm yellow bulbs, just above their heads
  const pole: P3[] = [[-0.79, 0, -0.32], [0.8, 0, -0.34], [-0.79, 0, 0.27], [0.75, 0, 0.42]], hi = [0.93, 0.95, 0.72, 0.76]
  pole.forEach(([x, , z], i) => { k.add(stick([x, 0, z], [x, hi[i], z], 0.013, 6, 0.009), { color: '#3d5a52', grain: 0.4, metal: 0.3 }); k.add(k.sphere(0.014, 6, 5), { color: '#d8a53e', metal: 0.6 }, { x, y: hi[i] - 0.006, z }) })
  const at = (i: number, dy = 0): P3 => [pole[i][0], hi[i] - 0.02 - dy, pole[i][2]], warm = ['#FFB13D', '#FFC86B', '#FFBE55']
  k.string(at(0), at(1), 13, { colors: warm, sag: 0.13, size: 0.0175, power: 0.5 }); k.string(at(0, 0.03), at(3), 13, { colors: warm, sag: 0.1, size: 0.0175, power: 0.45 }); k.string(at(2), at(1, 0.03), 13, { colors: warm, sag: 0.1, size: 0.0175, power: 0.45 })
  // their light on the road, and low light on the faces
  for (const [x, z] of [[-0.45, 0.26], [0.0, 0.22], [0.2, 0.5]]) k.lamp(x, 0.36, z, { color: '#ffbf6a', power: 0.75, reach: 0.42 })

  // pink and orange bushes along the kerb
  clump(k, 26, i => { const a = Math.PI * (0.66 + 0.76 * ((i + k.rnd()) / 26)), r = k.rnd(0.76, 0.81); return [Math.sin(a) * r, 0.03 + k.rnd(0.03), Math.cos(a) * r, k.rnd(0.07, 0.14)] }, ['#ff5fa0', '#ff8a3d', '#ffd24a'], { fern: true })
}
