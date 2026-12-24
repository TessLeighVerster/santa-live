import type { Kit } from '../tools/kit.ts'
import { COAT, TRIM } from './santa.ts'
// Right arm hanging down from the shoulder at the origin. The browser swings it up to wave.
export const meta = { viewFrom: 180, height: 0.5, radius: 0.2 }
export const bakeOptions = { aoDist: 0.15, fine: 0.08, coarse: 0.2 }
export function build(k: Kit) {
  k.add(k.tube([[0, 0.03, 0], [-0.04, -0.14, 0.01], [-0.03, -0.28, 0.02]], 0.07, 9), COAT); k.add(k.at(k.torus(0.066, 0.024, 12), { rx: Math.PI / 2 }), TRIM, { x: -0.03, y: -0.28, z: 0.02 })
  k.add(k.sphere(0.058, 9, 7), { color: '#2c4a3a', grain: 0.4 }, { x: -0.03, y: -0.395, z: 0.02 }); k.add(k.sphere(0.024, 7, 5), { color: '#2c4a3a', grain: 0.4 }, { x: 0.02, y: -0.34, z: 0.035 })
  k.lamp(-0.4, 0, 0.4, { power: 0.7, reach: 0.5, color: '#ffc58a' })
}
