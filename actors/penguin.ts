import type { Kit } from '../tools/kit.ts'
// A stowaway: a small African penguin holding on at the back of the sleigh. Faces -z (looks at the way they came).
export const meta = { viewFrom: 0, height: 0.4, radius: 0.2 }
export const bakeOptions = { aoDist: 0.12, fine: 0.06, coarse: 0.12 }
export function build(k: Kit) {
  const black = { color: '#1d232c', grain: 0.2, vary: 0 }, white = { color: '#e9e6dc', grain: 0.15, vary: 0 }
  k.add(k.lathe([[0.02, 0], [0.085, 0.02], [0.105, 0.1], [0.085, 0.2], [0.05, 0.25], [0.01, 0.27]], 14), black); k.add(k.lathe([[0.02, 0], [0.075, 0.02], [0.094, 0.1], [0.072, 0.19], [0.03, 0.23]], 12), white, { y: 0.004, z: -0.021, sx: 0.9 })
  k.add(k.at(k.torus(0.074, 0.007, 16, Math.PI), { sy: 1.5 }), black, { y: 0.09, z: -0.096 }); k.add(k.sphere(0.06, 12, 9), black, { y: 0.225, z: 0 }); for (const s of [-1, 1]) { k.add(k.sphere(0.026, 8, 6), white, { x: s * 0.034, y: 0.262, z: -0.034 }); k.add(k.sphere(0.0085, 7, 5), { color: '#0c0c0e', metal: 0.6, vary: 0 }, { x: s * 0.03, y: 0.286, z: -0.056 }); k.add(k.sphere(0.0075, 6, 4), { color: '#e79aa0', vary: 0 }, { x: s * 0.027, y: 0.305, z: -0.049 }); k.add(k.hull([[0, 0.2, 0.01], [0, 0.2, -0.02], [s * 0.012, 0.2, 0], [s * 0.055, 0.07, 0.012], [s * 0.05, 0.065, -0.014], [s * 0.062, 0.08, 0]]), { ...black, anim: 3 }, { x: s * 0.082 }); k.add(k.box(0.045, 0.014, 0.07, 0), { color: '#2a2a30' }, { x: s * 0.038, z: -0.03 }) }
  k.add(k.at(k.cone(0.014, 0.045, 7), { rx: -Math.PI / 2 }), { color: '#20242b', vary: 0 }, { y: 0.27, z: -0.055 })
  k.add(k.at(k.torus(0.058, 0.017, 14), { rx: Math.PI / 2 }), { color: '#2f7a6a', grain: 0.6, vary: 0 }, { y: 0.215 }); k.add(k.box(0.03, 0.11, 0.013, 0), { color: '#2f7a6a', grain: 0.6, anim: 4, vary: 0 }, { x: 0.045, y: 0.11, z: -0.088, rz: 0.15 })
  k.lamp(0.25, 0.35, -0.4, { power: 0.8, reach: 0.4 })
}
