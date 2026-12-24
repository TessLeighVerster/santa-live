import type { Kit } from '../tools/kit.ts'
import { COAT, MITTEN, TRIM } from './santa.ts'
// Right arm, from the shoulder at the origin. The browser swings it up to wave (setArm in src/world/team.ts).
// Built the way it is seen when he drives, the mirror of the left arm with its mitten on the rein, and then turned back by the angles setArm(0) gives it.
export const meta = { viewFrom: 180, height: 0.5, radius: 0.2 }
export const bakeOptions = { aoDist: 0.15, fine: 0.08, coarse: 0.2 }
export function build(k: Kit) {
  k.in({ rz: 0.28 }, () => k.in({ rx: 0.5 }, () => {
    k.add(k.tube([[0.02, 0, 0], [-0.05, -0.108, 0.113], [0.075, -0.158, 0.285]], 0.067, 9), COAT); k.add(k.sphere(0.066, 9, 6), COAT, { x: 0.02, y: -0.066 }); k.add(k.at(k.torus(0.058, 0.022, 12), { ry: 0.66, rx: 0.12 }), TRIM, { x: 0.083, y: -0.16, z: 0.299 })
    k.add(k.sphere(0.056, 9, 7), MITTEN, { x: 0.105, y: -0.223, z: 0.34 }); k.add(k.sphere(0.024, 7, 5), MITTEN, { x: 0.07, y: -0.142, z: 0.368 })
  }))
  k.lamp(-0.4, 0, 0.4, { power: 0.7, reach: 0.5, color: '#ffc58a' })
}
