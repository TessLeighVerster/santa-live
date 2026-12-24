import { type Kit } from '../tools/kit.ts'
import { DANCERS, PRINT, STREET_LIGHT, person } from '../places/lagos.ts'
// The people dancing in the road, standing where they stand in the scene. Dancer i has anim numbers 100 + 4i (legs), + 1 (body), + 2 (left arm), + 3 (right arm); src/scenes/lagos.ts makes them move.
export const meta = { viewFrom: 180, height: 0.35, radius: 1 }
export const bakeOptions = { aoDist: 0.16, fine: 0.09, coarse: 0.3, maxTris: 7000 }
export function build(k: Kit) {
  DANCERS.forEach((d, i) => person(k, { x: d.x, z: d.z, y: 0.003, ry: d.ry, s: d.s, wear: d.wear, print: PRINT[d.print], arms: d.arms, head: d.head, code: 100 + i * 4 }))
  for (const l of STREET_LIGHT) k.lamp(...l.p, { ...l, power: l.power * 1.1 }); k.lamp(-0.1, 0.35, 2.3, { power: 0.7, reach: 0.7, color: '#ffbf80' }); k.lamp(-0.1, 0.2, 0.75, { power: 0.6, reach: 0.4, color: '#ffe2ae' })
}
