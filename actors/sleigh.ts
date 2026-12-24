import { type Kit, type P2, type P3 } from '../tools/kit.ts'
import { legs } from './santa.ts'
// Carved wood, brass and worn red paint. Faces +z, about 2 long. Runners touch y = 0.
export const meta = { viewFrom: 90, height: 1.5, radius: 1.2 }
export const bakeOptions = { aoDist: 0.5, fine: 0.09, coarse: 0.3 }
export function build(k: Kit) {
  const red = { color: '#a81f2e', grain: 0.55, vary: 0.03 }, wood = { color: '#6b4326', grain: 0.8, vary: 0.1 }, brass = { color: '#dca544', metal: 0.95, grain: 0.15, vary: 0.02 }
  // side panels: high curled back, swooping front
  const side: P2[] = [[-0.86, 0.36], [-0.6, 0.27], [0.35, 0.27], [0.66, 0.36], [0.84, 0.56], [0.9, 0.8], [0.82, 0.86], [0.7, 0.72], [0.5, 0.62], [0.18, 0.6], [-0.1, 0.68], [-0.34, 0.86], [-0.56, 1.08], [-0.8, 1.2], [-0.98, 1.16], [-1.0, 1.02], [-0.92, 0.7]]
  for (const s of [-1, 1]) {
    k.add(k.at(k.extrude(side, 0.05, [], 0.012), { ry: -Math.PI / 2 }), red, { x: s * 0.4 })
    const rim = side.slice(6, 16).map(([z, y]) => [s * 0.4, y + 0.012, z] as P3); k.add(k.tube(rim, 0.024, 6, true, 36), brass)
    k.add(k.tube([[s * 0.43, 0.42, -0.72], [s * 0.435, 0.38, -0.2], [s * 0.435, 0.42, 0.3], [s * 0.43, 0.56, 0.68]], 0.011, 5, true, 20), brass)
    // carved scrolls
    const scroll = (z: number, y: number, r: number, d: number) => { const p: P3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 8, q = r * (1 - i / 17); p.push([s * 0.437, y + Math.sin(a) * q, z + d * Math.cos(a) * q]) } k.add(k.tube(p, 0.009, 4, true, 30), brass) }
    scroll(-0.66, 0.78, 0.13, 1); scroll(-0.36, 0.58, 0.085, -1); scroll(0.58, 0.55, 0.07, 1)
    for (let i = 0; i < 5; i++) k.add(k.sphere(0.017, 7, 5), brass, { x: s * 0.436, y: 0.31 + Math.abs(i - 2) * 0.004, z: -0.4 + i * 0.19 })
    // runner
    k.add(k.tube([[s * 0.36, 0.03, -1.12], [s * 0.36, 0.02, -0.6], [s * 0.36, 0.02, 0.5], [s * 0.36, 0.07, 0.95], [s * 0.36, 0.28, 1.2], [s * 0.36, 0.48, 1.16], [s * 0.36, 0.52, 1.02], [s * 0.36, 0.44, 0.96]], 0.028, 7, true, 44), wood)
    k.add(k.tube([[s * 0.36, 0.0, -1.1], [s * 0.36, -0.008, -0.5], [s * 0.36, -0.008, 0.5], [s * 0.36, 0.04, 0.96]], 0.014, 5, true, 18), brass)
    for (const z of [-0.62, -0.05, 0.46]) { k.add(k.tube([[s * 0.36, 0.03, z], [s * 0.33, 0.16, z + 0.03], [s * 0.36, 0.29, z]], 0.022, 6), wood); k.add(k.sphere(0.028, 7, 5), brass, { x: s * 0.352, y: 0.13, z: z + 0.02 }) }
  }
  for (const z of [-0.62, -0.05, 0.46]) k.add(k.box(0.72, 0.04, 0.05), wood, { y: 0.2, z })
  // floor planks, bent up at both ends so that they follow the sides and close the gap under the dashboard
  for (let i = 0; i < 6; i++) { const x = -0.3 + i * 0.12; k.add(k.box(0.12, 0.035, 1.02, 0.006), wood, { x, y: 0.265, z: -0.1 }); k.add(k.box(0.12, 0.035, 0.29, 0.006), wood, { x, y: 0.305, z: 0.535, rx: -0.31 }); k.add(k.box(0.12, 0.035, 0.27, 0.006), wood, { x, y: 0.306, z: -0.732, rx: 0.33 }) }
  // dashboard and back: their feet stay above the lower edge of the sides
  k.add(k.at(k.extrude([[-0.38, 0.125], [0.38, 0.125], [0.38, 0.46], [0.2, 0.55], [-0.2, 0.55], [-0.38, 0.46]], 0.045, [], 0.01), { rx: 0.42 }), red, { y: 0.3, z: 0.62 }); k.add(k.box(0.74, 0.05, 0.03, 0), wood, { y: 0.372, z: 0.667, rx: 0.42 }) // and a sill where it meets the floor, so that nobody looks in under it
  k.add(k.at(k.extrude([[-0.38, 0.08], [0.38, 0.08], [0.38, 0.72], [0.22, 0.88], [0, 0.93], [-0.22, 0.88], [-0.38, 0.72]], 0.05, [], 0.01), { rx: -0.12 }), red, { y: 0.3, z: -0.83 })
  // a step at the back, on the runners: that is where the penguin stands
  k.add(k.box(0.8, 0.035, 0.2, 0.006), wood, { y: 0.165, z: -1.165 }); for (const s of [-1, 1]) { k.add(k.bar([s * 0.36, 0.03, -1.095], [s * 0.36, 0.17, -1.125], 0.02, 6), wood); k.add(k.bar([s * 0.33, 0.33, -0.8], [s * 0.34, 0.182, -1.1], 0.016, 5), wood) }
  // seat: quilted dark green
  const seat = { color: '#24523f', grain: 0.35, vary: 0.05 }
  k.add(k.box(0.7, 0.205, 0.36, 0.04), seat, { y: 0.3, z: -0.05 }); for (let i = 0; i < 4; i++) k.add(k.at(k.box(0.165, 0.42, 0.09, 0.035), { rx: -0.15 }), seat, { x: -0.262 + i * 0.175, y: 0.44, z: -0.25 })
  // sack and presents behind the seat
  k.add(k.lathe([[0.02, 0], [0.24, 0.02], [0.33, 0.2], [0.31, 0.44], [0.17, 0.62], [0.07, 0.68], [0.11, 0.75], [0.02, 0.76]], 14), { color: '#8a6a42', grain: 0.9, vary: 0 }, { x: -0.02, y: 0.32, z: -0.547, rx: -0.06, sz: 0.78 })
  k.add(k.at(k.torus(0.075, 0.014, 12), { rx: Math.PI / 2 }), { color: '#d9a441', grain: 0.4 }, { x: -0.02, y: 1.0, z: -0.6 })
  const gift = (x: number, y: number, z: number, w: number, h: number, c: string, r: string, ry: number) => k.in({ x, y, z, ry }, () => { k.add(k.box(w, h, w, 0.012), { color: c, grain: 0.15 }); k.add(k.box(w * 1.03, h * 1.02, w * 0.18, 0), { color: r, grain: 0.1 }); k.add(k.box(w * 0.18, h * 1.02, w * 1.03, 0), { color: r, grain: 0.1 }); for (const s of [-1, 1]) k.add(k.at(k.torus(w * 0.16, w * 0.045, 9), { ry: s * 0.7 }), { color: r, grain: 0.1 }, { x: s * w * 0.13, y: h * 1.13 }) })
  gift(0.235, 0.86, -0.51, 0.17, 0.15, '#2f6f8f', '#f0dfb8', 0.4); gift(-0.26, 0.84, -0.47, 0.15, 0.18, '#d98a2b', '#f6f1e7', -0.3); gift(0.205, 0.7, -0.7, 0.2, 0.16, '#3d7d56', '#e8b04a', 0.9); gift(-0.24, 0.7, -0.72, 0.19, 0.17, '#6d4a86', '#f0dfb8', 0.2); gift(0.02, 1.08, -0.52, 0.13, 0.12, '#c8553d', '#f6f1e7', 0.6)
  legs(k)
  // lanterns front and back
  const lamp = (x: number, y: number, z: number, p: number) => { k.add(k.cyl(0.036, 0.04, 0.1, 8), { color: '#FFC36B', emit: 0.95, anim: 'flicker', vary: 0 }, { x, y, z }); k.add(k.cone(0.052, 0.05, 8), brass, { x, y: y + 0.1, z }); k.add(k.cyl(0.048, 0.05, 0.02, 8), brass, { x, y: y - 0.015, z }); k.add(k.torus(0.022, 0.005, 8), brass, { x, y: y + 0.165, z }); k.lamp(x * 1.12, y + 0.05, z + (z > 0 ? 0.08 : -0.08), { power: p, reach: 0.42 }) }
  for (const s of [-1, 1]) { lamp(s * 0.47, 0.88, 0.78, 0.8); lamp(s * 0.495, 1.16, -0.9, 0.75); k.add(k.bar([s * 0.42, 0.84, 0.76], [s * 0.47, 0.87, 0.78], 0.012, 5), brass); k.add(k.bar([s * 0.42, 1.115, -0.9], [s * 0.495, 1.145, -0.9], 0.012, 5), brass) }
  k.lamp(0, 0.85, 0.32, { power: 0.75, reach: 0.5, color: '#ffc27a' }); k.lamp(0, 1.5, -0.35, { power: 0.35, reach: 0.6, color: '#ffc27a' }); for (const s of [-1, 1]) k.lamp(s * 0.85, 0.35, -0.1, { power: 0.45, reach: 0.6, color: '#ffb765' })
}
