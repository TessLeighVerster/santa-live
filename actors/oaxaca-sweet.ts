import { type Kit } from '../tools/kit.ts'
// One wrapped sweet, white so that each copy can be tinted. Its middle is the origin.
export const meta = { viewFrom: 180, height: 0.03, radius: 0.04 }
export const bakeOptions = { aoDist: 0.03, fine: 0.2, coarse: 0.4 }
export function build(k: Kit) {
  const m = { color: '#fbf6ea', grain: 0, metal: 0.12, vary: 0 }
  k.add(k.sphere(0.0125, 8, 6), m, { y: -0.0125, sx: 1.25 })
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832, b = a + 0.85; k.add(k.soup([[s * 0.0135, 0, 0], [s * 0.0285, Math.cos(a) * 0.0125, Math.sin(a) * 0.0125], [s * 0.0285, Math.cos(b) * 0.0125, Math.sin(b) * 0.0125]]), m) }
  k.lamp(0.05, 0.12, 0.08, { power: 0.9, reach: 0.2, color: '#ffcf8a' }); k.lamp(-0.08, 0.06, -0.08, { power: 0.5, reach: 0.2, color: '#ffb35c' })
}
