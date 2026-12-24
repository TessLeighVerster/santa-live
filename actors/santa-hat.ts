import type { Kit } from '../tools/kit.ts'
import { COAT, TRIM } from './santa.ts'
// The hat, resting on the top of the head at the origin.
export const meta = { viewFrom: 180, height: 0.4, radius: 0.3 }
export const bakeOptions = { aoDist: 0.12, fine: 0.08, coarse: 0.2 }
export function build(k: Kit) {
  k.add(k.at(k.torus(0.137, 0.038, 18), { rx: Math.PI / 2 }), TRIM, {}); k.add(k.lathe([[0.137, 0], [0.13, 0.08], [0.095, 0.17], [0.06, 0.23], [0.035, 0.243]], 14), COAT)
  k.add(k.tube([[0, 0.2, 0], [-0.05, 0.27, -0.03], [-0.13, 0.26, -0.07], [-0.2, 0.17, -0.1]], 0.05, 8), COAT); k.add(k.sphere(0.05, 10, 8), TRIM, { x: -0.215, y: 0.09, z: -0.105 })
  k.lamp(0.1, 0.1, 0.5, { power: 0.8, reach: 0.5, color: '#ffc58a' })
}
