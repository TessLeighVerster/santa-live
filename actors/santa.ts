import { type Kit, type P3 } from '../tools/kit.ts'
// Santa from the waist up, sitting at the origin of the seat, faces +z. Right arm and hat are separate files (they move).
// His legs are part of the sleigh (sleigh.ts calls legs()): when he turns to wave or nods off, his knees and boots stay where they are.
export const meta = { viewFrom: 180, height: 1.1, radius: 0.5 }
export const bakeOptions = { aoDist: 0.3, fine: 0.08, coarse: 0.2 }
export const BOOT = { color: '#231712', grain: 0.4 }, MITTEN = { color: '#2c4a3a', grain: 0.4 }
export const COAT = { color: '#b3202f', grain: 0.45, vary: 0 }, TRIM = { color: '#e9e2d4', grain: 0.7, vary: 0 }, SKIN = { color: '#d9966f', grain: 0.05, vary: 0 }, BEARD = { color: '#e6e1d8', grain: 0.55, vary: 0 }
export function build(k: Kit) {
  k.add(k.lathe([[0.02, 0], [0.24, 0.0], [0.275, 0.12], [0.265, 0.26], [0.2, 0.4], [0.12, 0.47], [0.02, 0.49]], 18), COAT, { sz: 0.88 })
  k.add(k.at(k.torus(0.268, 0.026, 22), { rx: Math.PI / 2, sz: 0.88 }), { color: '#2a1a14', grain: 0.4, vary: 0 }, { y: 0.17 }); k.add(k.box(0.09, 0.075, 0.03, 0.008), { color: '#dca544', metal: 0.95, grain: 0.1 }, { y: 0.135, z: 0.245 })
  k.add(k.box(0.055, 0.3, 0.02, 0.006), TRIM, { y: 0.2, z: 0.222, rx: -0.2 })
  // left arm holds the reins, between his knees. The ball closes the sleeve at the shoulder
  k.add(k.tube([[0.2, 0.38, 0.02], [0.275, 0.27, 0.13], [0.145, 0.222, 0.305]], 0.067, 9), COAT); k.add(k.sphere(0.066, 9, 6), COAT, { x: 0.2, y: 0.314, z: 0.02 }); k.add(k.at(k.torus(0.058, 0.022, 12), { ry: -0.66, rx: 0.12 }), TRIM, { x: 0.137, y: 0.22, z: 0.319 }); k.add(k.sphere(0.056, 9, 7), MITTEN, { x: 0.115, y: 0.157, z: 0.36 })
  k.add(k.at(k.torus(0.125, 0.042, 16), { rx: Math.PI / 2 - 0.15 }), TRIM, { y: 0.45 })
  // head
  k.add(k.sphere(0.15, 16, 12), SKIN, { y: 0.47, sz: 0.95 })
  k.add(k.lathe([[0.01, 0], [0.05, 0.02], [0.13, 0.13], [0.165, 0.25], [0.155, 0.32], [0.1, 0.355], [0.02, 0.36]], 16), BEARD, { y: 0.27, z: 0.115, rx: -0.12, sz: 0.72 })
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.27; k.add(k.tube([[Math.sin(a) * 0.14, 0.53, 0.1 + Math.cos(a) * 0.1], [Math.sin(a) * 0.12, 0.4, 0.13 + Math.cos(a) * 0.105], [Math.sin(a) * 0.055, 0.28, 0.187 + Math.cos(a) * 0.04]], 0.026, 5), BEARD) }
  for (const s of [-1, 1]) { k.add(k.tube([[0, 0.592, 0.172], [s * 0.06, 0.568, 0.18], [s * 0.115, 0.588, 0.14]], 0.026, 6), BEARD); k.add(k.sphere(0.0155, 8, 6), { color: '#1b120e', grain: 0, metal: 0.5, vary: 0 }, { x: s * 0.052, y: 0.645, z: 0.13 }); k.add(k.tube([[s * 0.028, 0.692, 0.134], [s * 0.056, 0.7, 0.13], [s * 0.083, 0.688, 0.115]], 0.011, 5), BEARD); k.add(k.sphere(0.03, 8, 6), { color: '#cf6a58', grain: 0, vary: 0 }, { x: s * 0.082, y: 0.592, z: 0.103, sz: 0.5 }); k.add(k.sphere(0.055, 8, 6), BEARD, { x: s * 0.13, y: 0.54, z: 0.0, sy: 1.5 }) }
  k.add(k.sphere(0.032, 9, 7), { color: '#d47c62', grain: 0, vary: 0 }, { y: 0.592, z: 0.158 })
  k.add(k.sphere(0.135, 12, 9), BEARD, { y: 0.5, z: -0.035 })
  k.lamp(0, 0.45, 0.75, { power: 0.8, reach: 0.5, color: '#ffc58a' }); for (const s of [-1, 1]) k.lamp(s * 0.6, 0.6, 0.35, { power: 0.45, reach: 0.5, color: '#ffb765' })
}
/** His legs, in the space of the sleigh: he sits with his knees apart, as a man with a belly does, and his boots stand on the floor (y = 0.3). */
export function legs(k: Kit) {
  for (const s of [-1, 1]) {
    k.add(k.tube([[s * 0.1, 0.57, 0], [s * 0.205, 0.537, 0.15], [s * 0.272, 0.47, 0.262], [s * 0.268, 0.39, 0.29]], 0.076, 9, true, 11), COAT)
    k.in({ x: s * 0.268, z: 0.29, ry: s * 0.1 }, () => { k.add(k.cyl(0.066, 0.068, 0.13, 9), BOOT, { y: 0.305 }); k.add(k.sphere(0.068, 9, 6), BOOT, { y: 0.3, z: 0.05, sz: 1.35, sy: 0.75 }); k.add(k.at(k.torus(0.068, 0.02, 12), { rx: Math.PI / 2 }), TRIM, { y: 0.44 }) })
  }
}
