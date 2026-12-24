import { type Kit, type P3 } from '../tools/kit.ts'
// A girl with a scarf over her eyes and a ribboned stick. She faces +z. Anim 30 is everything that swings: both arms and the stick, turning about SHOULDER. Anim 33 trails behind.
export const meta = { viewFrom: 180, height: 0.24, radius: 0.12 }
export const bakeOptions = { aoDist: 0.12, fine: 0.06, coarse: 0.2 }
export const SHOULDER = 0.148
export function build(k: Kit) {
  const V = { vary: 0 }, a = 35, skin = { color: '#b0724a', grain: 0, anim: a, ...V }, hair = { color: '#1f1614', grain: 0.3, anim: a, ...V }, white = { color: '#f0e6d2', grain: 0.12, anim: a, ...V }
  for (const s of [-1, 1]) { k.add(k.cyl(0.0105, 0.0095, 0.05, 7), skin, { x: s * 0.018, y: 0.008 }); k.add(k.box(0.02, 0.014, 0.034, 0), { color: '#d81f77', grain: 0.1, anim: a, ...V }, { x: s * 0.018, z: 0.005 }) }
  // turquoise skirt with ribbons
  k.add(k.lathe([[0.056, 0.046], [0.052, 0.056]], 14), { color: '#ffb627', grain: 0.1, anim: a, ...V }); k.add(k.lathe([[0.052, 0.056], [0.036, 0.09], [0.027, 0.105]], 14), { color: '#19b7ac', grain: 0.12, anim: a, ...V }); k.add(k.lathe([[0.0475, 0.069], [0.0435, 0.078]], 14), { color: '#ff4fa3', grain: 0.1, anim: a, ...V })
  k.add(k.lathe([[0.028, 0.1], [0.034, 0.122], [0.033, 0.147], [0.012, 0.16]], 12), white); for (let i = 0; i < 5; i++) k.add(k.sphere(0.0036, 5, 4), { color: i % 2 ? '#e0303c' : '#ff4fa3', grain: 0, anim: a, ...V }, { x: (i - 2) * 0.0095, y: 0.137 - Math.abs(i - 2) * -0.002, z: 0.0325 - Math.abs(i - 2) * 0.002 })
  // head, hair, scarf over the eyes, a wide smile
  k.add(k.sphere(0.0345, 14, 11), skin, { y: 0.153 }); k.add(k.lathe([[0.0365, 0], [0.0372, 0.012], [0.028, 0.033], [0, 0.0395]], 14), hair, { y: 0.189, z: -0.004 }); k.add(k.sphere(0.0345, 10, 8), hair, { y: 0.156, z: -0.008 })
  k.add(k.lathe([[0.0352, 0], [0.0368, 0.0075], [0.0352, 0.0155]], 16), { color: '#e0303c', grain: 0.15, anim: a, ...V }, { y: 0.182, z: 0.0005 }); for (const s of [-1, 1]) k.add(k.bar([0, 0.189, -0.036], [s * 0.016, 0.165, -0.05], 0.0048, 4), { color: '#e0303c', grain: 0.15, anim: 33, ...V })
  k.add(k.tube([[-0.0115, 0.1755, 0.0315], [0, 0.171, 0.0345], [0.0115, 0.1755, 0.0315]], 0.0021, 4), { color: '#c02840', grain: 0, anim: a, ...V }); for (const s of [-1, 1]) k.add(k.sphere(0.005, 6, 5), { color: '#e07868', grain: 0, anim: a, ...V }, { x: s * 0.0195, y: 0.172, z: 0.0265, sz: 0.5 })
  for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) k.add(k.sphere(0.0088 - j * 0.0008, 6, 5), { ...hair, anim: 33 }, { x: s * 0.0345, y: 0.158 - j * 0.0125, z: -0.012 - j * 0.0015 }); k.add(k.sphere(0.0065, 6, 5), { color: '#ffb627', grain: 0.1, anim: 33, ...V }, { x: s * 0.0345, y: 0.108, z: -0.017 }) }
  // arms and stick, straight ahead; the scene code turns them
  const H: P3 = [0, SHOULDER - 0.012, 0.066]
  for (const s of [-1, 1]) { k.add(k.tube([[s * 0.031, SHOULDER - 0.003, 0], [s * 0.034, SHOULDER - 0.018, 0.034], [s * 0.004, H[1], H[2] - s * 0.007]], 0.0088, 6, true, 7), { ...white, anim: 30 }); k.add(k.sphere(0.0095, 7, 5), { ...skin, anim: 30 }, { x: s * 0.002, y: H[1] - 0.0095, z: H[2] - s * 0.009 }) }
  const cols = ['#ff4fa3', '#f0e6d2', '#22c3b6', '#ffb627']; for (let i = 0; i < 12; i++) k.add(k.bar([0, H[1] + i * 0.0005, H[2] - 0.03 + i * 0.026], [0, H[1] + (i + 1) * 0.0005, H[2] - 0.03 + (i + 1) * 0.026], 0.0068, 7), { color: cols[i % 4], grain: 0.1, anim: 30, ...V })
  for (let i = 0; i < 4; i++) k.add(k.bar([0, H[1] + 0.006, H[2] + 0.28], [Math.cos(i * 1.57) * 0.02, H[1] - 0.035, H[2] + 0.275 + Math.sin(i * 1.57) * 0.015], 0.0028, 4), { color: cols[i], grain: 0.1, anim: 30, ...V })
  k.lamp(0.25, 0.2, 0.25, { power: 1.0, reach: 0.4, color: '#ffc27a' }); k.lamp(-0.22, 0.14, 0.2, { power: 0.8, reach: 0.35, color: '#ffb35c' }); k.lamp(0.1, 0.25, -0.3, { power: 1.0, reach: 0.35, color: '#ffc98a' }); k.lamp(-0.25, 0.15, -0.2, { power: 0.7, reach: 0.35, color: '#ffb35c' })
}
