import { type Kit, type P3 } from '../tools/kit.ts'
// One reindeer, faces +z. anim 20..27: legs (front left/right, back left/right, each upper then lower). 30: head and neck.
export const meta = { viewFrom: 90, height: 1.5, radius: 0.8 }
export const bakeOptions = { aoDist: 0.35, fine: 0.14, coarse: 0.3 }
export function build(k: Kit) {
  const fur = { color: '#8a6040', grain: 0.5, vary: 0 }, pale = { color: '#d9c4a4', grain: 0.4, vary: 0 }, dark = { color: '#3a261a', grain: 0.2, vary: 0 }
  const body = k.at(k.lathe([[0.02, -0.44], [0.12, -0.42], [0.172, -0.3], [0.158, -0.08], [0.172, 0.14], [0.17, 0.3], [0.11, 0.42], [0.02, 0.46]], 14), { rx: Math.PI / 2 })
  k.add(k.at(body, { sy: 1.12 }), fur, { y: 0.78 })
  k.add(k.sphere(0.145, 12, 9), pale, { y: 0.55, z: 0.27, sx: 0.92, sz: 1.1 }) // chest ruff
  k.add(k.sphere(0.06, 8, 6), pale, { y: 0.83, z: -0.47, sy: 1.2 }) // tail
  // harness: worn red leather, brass bells
  const strap = { color: '#8e1f2c', grain: 0.4, vary: 0 }, brass = { color: '#d9a441', metal: 0.9, grain: 0.1, vary: 0 }
  k.add(k.at(k.torus(0.176, 0.017, 18), { sy: 1.13 }), strap, { y: 0.78, z: 0.17 }); k.add(k.at(k.torus(0.17, 0.014, 18), { sy: 1.13 }), strap, { y: 0.78, z: -0.14 })
  k.add(k.box(0.13, 0.012, 0.3), { color: '#a3202f', grain: 0.4, vary: 0 }, { y: 0.965, z: 0.0 })
  for (const s of [-1, 1]) { k.add(k.bar([s * 0.17, 0.8, 0.17], [s * 0.165, 0.8, -0.14], 0.012, 5), strap); for (const z of [0.12, 0.02, -0.08]) k.add(k.sphere(0.02, 7, 5), brass, { x: s * 0.186, y: 0.76, z }) }
  // legs
  const leg = (x: number, z: number, a: number, back: boolean) => {
    k.add(k.lathe([[0.024, 0], [0.034, 0.1], [back ? 0.075 : 0.058, 0.3], [back ? 0.085 : 0.06, 0.4], [0.02, 0.46]], 8), { ...fur, anim: a }, { x, y: 0.36, z })
    k.add(k.lathe([[0.03, 0], [0.034, 0.05], [0.02, 0.08], [0.018, 0.26], [0.03, 0.4]], 7), { ...pale, anim: a + 1 }, { x, y: 0.0, z })
    k.add(k.cyl(0.03, 0.038, 0.06, 7), { ...dark, anim: a + 1 }, { x, y: -0.005, z: z + 0.008 })
  }
  leg(-0.09, 0.27, 20, false); leg(0.09, 0.27, 22, false); leg(-0.095, -0.3, 24, true); leg(0.095, -0.3, 26, true)
  // neck, head, antlers
  const h = 30, F = { ...fur, anim: h }, P = { ...pale, anim: h }
  k.add(k.tube([[0, 0.8, 0.3], [0, 0.95, 0.43], [0, 1.12, 0.5]], 0.092, 9), P)
  k.add(k.at(k.lathe([[0.01, 0], [0.05, 0.015], [0.058, 0.07], [0.07, 0.16], [0.092, 0.26], [0.082, 0.34], [0.01, 0.38]], 10), { rx: Math.PI / 2 + Math.PI - 0.28 }), F, { y: 1.1, z: 0.83 })
  k.add(k.sphere(0.056, 9, 7), P, { y: 1.02, z: 0.79 })
  for (const s of [-1, 1]) {
    k.add(k.sphere(0.017, 8, 6), { color: '#120c0a', grain: 0, metal: 0.6, anim: h, vary: 0 }, { x: s * 0.073, y: 1.165, z: 0.655 })
    k.add(k.at(k.cone(0.034, 0.13, 6), { rz: s * -1.15, rx: -0.35, sz: 0.5 }), F, { x: s * 0.06, y: 1.23, z: 0.5 })
    const A = { color: '#c7a878', grain: 0.6, anim: h, vary: 0 }, B: P3 = [s * 0.045, 1.25, 0.53]
    k.add(k.tube([B, [s * 0.15, 1.38, 0.44], [s * 0.25, 1.55, 0.44], [s * 0.22, 1.72, 0.52]], 0.016, 6), A)
    k.add(k.tube([[s * 0.09, 1.31, 0.48], [s * 0.1, 1.4, 0.6], [s * 0.08, 1.46, 0.68]], 0.012, 5), A)
    k.add(k.tube([[s * 0.19, 1.45, 0.435], [s * 0.3, 1.52, 0.36], [s * 0.33, 1.62, 0.34]], 0.011, 5), A)
    k.add(k.tube([[s * 0.25, 1.56, 0.44], [s * 0.17, 1.64, 0.4], [s * 0.15, 1.73, 0.4]], 0.01, 5), A)
  }
  k.add(k.at(k.torus(0.1, 0.013, 14), { rx: 0.75 }), { ...strap, anim: h }, { y: 0.97, z: 0.44 }); k.add(k.sphere(0.03, 8, 6), { ...brass, anim: h }, { y: 0.83, z: 0.5 })
  k.add(k.sphere(0.036, 10, 8), { color: '#241512', grain: 0, metal: 0.4, anim: 31, vary: 0 }, { y: 1.02, z: 0.835 }) // nose (31): glows on Rudolph
}
