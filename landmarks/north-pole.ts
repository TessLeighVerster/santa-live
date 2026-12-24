import { type Kit, type Geo, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// Santa's home: a carved timber village on the polar ice. The great workshop with its clock tower in the middle, the cottage on the left,
// the reindeer stables on the right, a tall spruce hung with lanterns, and a landing strip of lanterns running up to the workshop doors.
export const meta = { viewFrom: 0, height: 4.5, radius: 4.5 }
export const bakeOptions = { fine: 0.5, coarse: 1.6 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** Smooth surface through rows of points; wrap joins the end of each row to its start. */
function sheet(k: Kit, rows: P3[][], wrap: boolean, paint?: (i: number, j: number) => string): Geo {
  const n = rows[0].length, N = rows.map(r => r.map(() => [0, 0, 0])), q: [number, number][] = []
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (wrap ? n : n - 1); j++) {
    const b = (j + 1) % n
    for (const t of [[[i, j], [i, b], [i + 1, b]], [[i, j], [i + 1, b], [i + 1, j]]] as [number, number][][]) {
      const [A, B, C] = t.map(([u, v]) => rows[u][v]), x = B.map((v, m) => v - A[m]), y = C.map((v, m) => v - A[m]), c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
      for (const [u, v] of t) for (let m = 0; m < 3; m++) N[u][v][m] += c[m]; q.push(...t)
    }
  }
  const g = k.soup(q.map(([i, j]) => rows[i][j])), nor = g.getAttribute('normal')
  q.forEach(([i, j], a) => { const v = N[i][j], l = Math.hypot(v[0], v[1], v[2]) || 1; nor.setXYZ(a, v[0] / l, v[1] / l, v[2] / l) })
  if (paint) { const c = nor.clone(); q.forEach(([i, j], a) => { const v = lin(paint(i, j)); c.setXYZ(a, v[0], v[1], v[2]) }); g.setAttribute('color', c) }
  return g
}
const quad = (l: P3[], a: P3, b: P3, c: P3, d: P3) => l.push(a, b, c, a, c, d)
/** A conifer for 18 points, paler towards the tips. */
function fir(k: Kit, x: number, z: number, y: number, s: number, leaf: string, tip: string, slim = 1) {
  const p: P3[] = [], n: P3[] = [], c: number[][] = [], a0 = k.rnd(6.283), dark = lin(leaf), pale = lin(tip), lean = k.rnd(-0.04, 0.04)
  for (let t = 0; t < 3; t++) { const r = (0.34 - t * 0.085) * slim * k.rnd(0.85, 1.15), b = 0.08 + t * 0.27, h = 0.46; for (let j = 0; j < 5; j++) { const A = a0 + t + (j / 5) * 6.28319, B = A + 1.25664; p.push([Math.sin(A) * r, b, Math.cos(A) * r], [Math.sin(B) * r, b, Math.cos(B) * r], [lean * (b + h), b + h, 0]); n.push([Math.sin(A) * 0.86, 0.5, Math.cos(A) * 0.86], [Math.sin(B) * 0.86, 0.5, Math.cos(B) * 0.86], [0, 1, 0]); c.push(dark, dark, pale) } }
  const g = k.soup(p), N = g.getAttribute('normal'), K = N.clone(); n.forEach((v, i) => { N.setXYZ(i, ...v); K.setXYZ(i, c[i][0], c[i][1], c[i][2]) }); g.setAttribute('color', K)
  k.add(g, { color: '#ffffff', grain: 0.7, anim: 'sway', vary: 0.18 }, { x, y, z, s })
}

const SNOW = { color: '#dbe5ec', grain: 0.35, vary: 0.02 }, WOOD = '#8a5a36', DARK = '#5a3a28', LIGHT = '#b98350', GLASS = '#FFC070'
/** Log wall facing +z. */
const logs = (k: Kit, w: number, h: number, z: number, color = WOOD, y0 = 0) => {
  const n = Math.max(2, Math.round(h / 0.115)), q: P3[] = [], a = w / 2 - 0.058; for (let i = 0; i < n; i++) { const y = y0 + (h * i) / n, m = y + (h / n) * 0.5, t = y + h / n; quad(q, [-a, y, z], [a, y, z], [a, m, z + 0.022], [-a, m, z + 0.022]); quad(q, [-a, m, z + 0.022], [a, m, z + 0.022], [a, t, z], [-a, t, z]) }
  k.add(k.soup(q), { color, grain: 0.55, vary: 0.05 })
}
/** Snow lying on a pitched roof: ridge along x, eaves at z = +-b, soft and a little uneven, with a dark carved board along each gable. */
const roof = (k: Kit, w: number, b: number, rise: number, y: number, t = 0.075, trim = LIGHT) => {
  const N = Math.max(4, Math.round(w / 0.22)), rows: P3[][] = [], sec: P2[] = [[b, -0.02], [b + 0.03, t * 0.5], [b - 0.03, t * 1.15], [b * 0.55, rise * 0.45 + t * 1.25], [b * 0.12, rise * 0.88 + t * 1.15], [0, rise + t * 0.75], [-b * 0.12, rise * 0.88 + t * 1.15], [-b * 0.55, rise * 0.45 + t * 1.25], [-b + 0.03, t * 1.15], [-b - 0.03, t * 0.5], [-b, -0.02]], o = k.rnd(50)
  for (let i = 0; i <= N; i++) { const x = lerp(-w / 2, w / 2, i / N), e = i === 0 || i === N ? 0.55 : 1; rows.push(sec.map(([z, v], j) => [x, y + v * (v > t ? 1 : e) + (j > 0 && j < 10 ? 0.022 * k.noise(x * 4 + o, z * 4) - (e < 1 ? 0.02 : 0) : 0.012 * k.noise(x * 7 + o, j)), z + (j === 0 || j === 1 ? 0.018 : j > 8 ? -0.018 : 0) * k.noise(x * 6, o)] as P3)) }
  k.add(sheet(k, rows.reverse(), false), SNOW)
  const q: P3[] = [], W = w / 2 - 0.01; quad(q, [-W, y - 0.055, b - 0.02], [-W, y + rise - 0.05, 0], [W, y + rise - 0.05, 0], [W, y - 0.055, b - 0.02]); quad(q, [W, y - 0.055, 0.02 - b], [W, y + rise - 0.05, 0], [-W, y + rise - 0.05, 0], [-W, y - 0.055, 0.02 - b]); k.add(k.soup(q), { color: DARK, grain: 0.5 })
  for (const s of [-1, 1]) { // carved bargeboard with a scalloped lower edge
    const m = 6, out: P2[] = [[-b - 0.02, -0.04], [0, rise + 0.0], [b + 0.02, -0.04]], low: P2[] = []; for (let i = 0; i <= m * 2; i++) { const f = i / (m * 2), u = lerp(b + 0.02, -b - 0.02, f), v = rise * (1 - Math.abs(u) / (b + 0.02)) - 0.04; low.push([u * 0.97, v - 0.055 - (i % 2 ? 0.035 : 0)]) }
    k.add(k.extrude([...out.slice().reverse(), ...low.slice().reverse()].map(p => [p[0], p[1]] as P2), 0.028), { color: trim, grain: 0.4 }, { x: s * (w / 2 - 0.005), y, ry: Math.PI / 2 })
  }
}
const pane = (k: Kit, x: number, y: number, z: number, w: number, h: number, o: { shutters?: string; lamp?: number } = {}) => {
  k.add(k.box(w + 0.05, h + 0.05, 0.03, 0), { color: LIGHT, grain: 0.4 }, { x, y: y - 0.025, z }); k.add(k.box(w, h, 0.01, 0), { color: k.pick([GLASS, '#FFCB85', '#FFB65C']), emit: k.rnd(0.75, 0.95), anim: 'window' }, { x, y, z: z + 0.013 })
  k.add(k.box(0.012, h, 0.012, 0), DARK, { x, y, z: z + 0.02 }); k.add(k.box(w, 0.012, 0.012, 0), DARK, { x, y: y + h * 0.55, z: z + 0.02 }); k.add(k.box(w + 0.09, 0.022, 0.05, 0), SNOW, { x, y: y - 0.03, z: z + 0.02 })
  if (o.shutters) for (const s of [-1, 1]) k.add(k.box(w * 0.42, h + 0.02, 0.016, 0), { color: o.shutters, grain: 0.35, vary: 0.1 }, { x: x + s * (w * 0.76 + 0.02), y: y - 0.01, z: z + 0.004 })
  if (o.lamp) k.lamp(x, y + h * 0.4, z + 0.2, { color: '#FFAA52', power: o.lamp, reach: 0.6 })
}
/** A log building: ridge along x, long side facing +z. */
const cabin = (k: Kit, w: number, d: number, h: number, rise: number, o: { color?: string; trim?: string; over?: number } = {}) => {
  for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => logs(k, f % 2 ? d : w, h, (f % 2 ? w : d) / 2, o.color))
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(k.box(0.09, h - 0.075, 0.09, 0), { color: DARK, grain: 0.5 }, { x: x * w / 2, z: z * d / 2 })
  const g: P3[] = []; for (const s of [-1, 1]) { const X = s * (w / 2), a: P3 = [X, h, s * d / 2], b: P3 = [X, h, -s * d / 2], c: P3 = [X, h + rise * 0.98, 0], [A, B, C] = [a, b, c].map(p => [X, lerp(h + rise * 0.3, p[1], 0.62), p[2] * 0.6] as P3); quad(g, a, b, B, A); quad(g, b, c, C, B); quad(g, c, a, A, C); g.push(A, B, C) } k.add(k.soup(g), { color: mix(o.color ?? WOOD, LIGHT, 0.35), grain: 0.5 })
  roof(k, w + (o.over ?? 0.26), d / 2 + 0.13, rise * (1 + 0.26 / d), h - rise * 0.26 / d, 0.075, o.trim)
}
const chimney = (k: Kit, x: number, y: number, z: number, h: number, puffs = 5) => { k.add(k.box(0.17, h, 0.17, 0.012), { color: '#7d7a78', grain: 1 }, { x, y, z }); k.add(k.box(0.21, 0.035, 0.21, 0.008), SNOW, { x, y: y + h, z }); k.lamp(x, y + h + 0.08, z, { color: '#FF9A4A', power: 0.25, reach: 0.3 }); for (let i = 0; i < puffs; i++) k.mist(x + 0.04 + i * i * 0.025, y + h + 0.12 + i * 0.16, z, 0.15 + i * 0.06, 0.24 - i * 0.025, '#dccbb8') }

export function build(k: Kit) {
  // the picture is laid out as seen: x to the right, z towards the viewer
  k.push({ ry: Math.PI })
  const A: P2 = [0.62, 4.1], B: P2 = [0.12, 0.62], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dir: P2 = [(B[0] - A[0]) / len, (B[1] - A[1]) / len]
  const strip = (x: number, z: number): P2 => { const u = x - A[0], v = z - A[1]; return [u * dir[0] + v * dir[1], u * -dir[1] + v * dir[0]] } // along, across
  const POND: P3 = [-1.75, 2.75, 1]
  const pond = (x: number, z: number) => Math.hypot((x - POND[0]) / 0.98, (z - POND[1]) / 0.56) + 0.12 * k.noise(x * 2, z * 2)
  const height = (x: number, z: number) => {
    const [a, c] = strip(x, z), run = smooth(0.62, 0.4, Math.abs(c)) * smooth(-0.6, 0, a) * smooth(len + 0.9, len, a), yard = Math.exp(-((x / 2.3) ** 2) - ((z - 0.1) / 1.5) ** 2)
    let y = 0.17 + 0.09 * k.noise(x * 0.9 + 3, z * 0.9) + 0.03 * k.noise(x * 2.7, z * 2.7) + 0.35 * smooth(-1.6, -3.0, z) * (0.6 + 0.5 * k.noise(x * 1.1, 4)); y = lerp(y, 0.17, Math.max(run, yard * 0.95))
    return lerp(0.03, y, smooth(4.42, 3.7, Math.hypot(x, z))) - 0.17 * smooth(1.12, 0.9, pond(x, z))
  }
  k.island({ radius: 4.5, rings: 28, height, grain: 0.4, color: (x, z) => {
    const [a, c] = strip(x, z), run = smooth(0.42, 0.34, Math.abs(c)) * smooth(-0.3, 0.1, a) * smooth(len + 0.2, len - 0.1, a), rut = smooth(0.05, 0.02, Math.abs(Math.abs(c) - 0.13)), foot = smooth(0.55, 0.3, Math.abs(z - 0.72) + 0.1 * k.noise(x * 3, 1)) * smooth(2.7, 2.2, Math.abs(x)) * 0.5
    return mix(mix('#dce6ed', '#b7cddb', smooth(0.0, 0.6, k.noise(x * 1.5, z * 1.5)) * 0.6), '#a3b3c0', Math.max(run * (0.55 + 0.45 * rut), foot))
  } })

  // ---- the great workshop
  k.in({ x: 0.05, y: 0.15, z: -0.75 }, () => {
    k.add(k.box(2.62, 0.09, 1.55, 0.015), { color: '#7f8892', grain: 1 }, { y: -0.03 })
    k.in({ y: 0.05 }, () => {
      cabin(k, 2.4, 1.3, 0.86, 0.82)
      for (const s of [-1, 1]) for (const x of [0.78, 1.04]) pane(k, s * x, 0.34, 0.68, 0.15, 0.27); for (const s of [-1, 1]) k.lamp(s * 0.91, 0.36, 0.98, { color: '#FFAA52', power: 0.9, reach: 0.7 })
      for (const s of [-1, 1]) for (const z of [-0.3, 0.12]) k.in({ ry: s * Math.PI / 2 }, () => pane(k, z, 0.34, 1.23, 0.17, 0.27, { lamp: 0.6 }))
      // dormers in the roof
      for (const s of [-1, 1]) k.in({ x: s * 0.86, y: 0.98, z: 0.36 }, () => { k.add(k.box(0.27, 0.25, 0.34, 0), { color: WOOD, grain: 0.5 }); k.add(k.extrude([[-0.135, 0.25], [0.135, 0.25], [0, 0.4]], 0.02), { color: LIGHT, grain: 0.5 }, { z: 0.16 }); k.in({ ry: Math.PI / 2, x: 0, z: 0.0 }, () => roof(k, 0.44, 0.17, 0.17, 0.245, 0.045)); pane(k, 0, 0.05, 0.172, 0.13, 0.16) })
      // the big front gable with open doors and a round window
      k.in({ z: 0.66 }, () => {
        const w = 1.12, h = 1.02, z = 0.2
        for (const s of [-1, 1]) k.in({ x: s * 0.415 }, () => logs(k, 0.29, h, z)); k.in({}, () => logs(k, w, 0.3, z, WOOD, 0.72)); for (const s of [-1, 1]) { k.add(k.box(0.1, h, 0.1, 0), { color: DARK, grain: 0.5 }, { x: s * w / 2, z }); k.in({ x: s * w / 2, z: -0.05, ry: s * Math.PI / 2 }, () => logs(k, 0.5, h, 0)) }
        k.add(k.extrude([[-w / 2, h], [w / 2, h], [0, h + 0.78]], 0.03), { color: mix(WOOD, LIGHT, 0.4), grain: 0.5 }, { z })
        k.in({ ry: Math.PI / 2, z: -0.2 }, () => roof(k, 1.05, w / 2 + 0.13, 0.95, h - 0.16, 0.08))
        // arched doorway, light pouring out over the snow
        const arch = k.archPoints(0, 0, 0.46, 0.7, 8); k.add(k.extrude(arch, 0.01), { color: '#FFBE6A', emit: 0.85, anim: 'flicker' }, { z: z - 0.1 }); k.add(k.extrude(k.archPoints(0, 0, 0.6, 0.79, 8), 0.07, [k.archPoints(0, 0.0001, 0.47, 0.71, 8)]), { color: LIGHT, grain: 0.45 }, { z: z + 0.015 })
        for (const s of [-1, 1]) k.in({ x: s * 0.24, z: z + 0.05, ry: -s * 1.05 }, () => { k.add(k.box(0.22, 0.58, 0.022, 0), { color: '#2f6a63', grain: 0.4 }, { x: s * 0.11 }); for (const y of [0.12, 0.42]) k.add(k.box(0.2, 0.025, 0.03, 0), { color: '#c99a4a', metal: 0.8 }, { x: s * 0.11, y }) })
        k.add(k.torus(0.18, 0.03, 20), { color: LIGHT, grain: 0.4 }, { y: 1.18, z: z + 0.025 }); k.add(k.cyl(0.17, 0.17, 0.012, 20), { color: '#FFC878', emit: 0.95, anim: 'window' }, { y: 1.18, z: z + 0.012, rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) k.add(k.bar([Math.cos(i * 0.785) * -0.17, 1.18 + Math.sin(i * 0.785) * -0.17, z + 0.034], [Math.cos(i * 0.785) * 0.17, 1.18 + Math.sin(i * 0.785) * 0.17, z + 0.034], 0.008, 4), DARK)
        k.lamp(0, 0.32, z + 0.42, { color: '#FFA34C', power: 1.9, reach: 0.95 }); k.lamp(0, 1.2, z + 0.32, { color: '#FFC070', power: 0.6, reach: 0.55 })
        for (const s of [-1, 1]) { k.add(k.box(0.06, 0.09, 0.06, 0), { color: '#FFB24A', emit: 0.95, anim: 'flicker' }, { x: s * 0.42, y: 0.52, z: z + 0.1 }); k.add(k.cone(0.055, 0.045, 4), { color: '#3a3330', metal: 0.5 }, { x: s * 0.42, y: 0.61, z: z + 0.1, ry: 0.785 }) }
        // toys and parcels by the doors: a hobby horse, a wooden train, wrapped boxes
        for (const [x, zz, a, c] of [[-0.42, 0.42, 0.14, '#3f7a6a'], [-0.54, 0.5, 0.1, '#c98f3a'], [-0.41, 0.42, 0.09, '#4d6f9a'], [0.5, 0.42, 0.13, '#b07a3c'], [0.44, 0.55, 0.09, '#5a7a4a']] as [number, number, number, string][]) { const y = a === 0.09 && x < 0 ? 0.14 : 0; k.in({ x, y: y - 0.05, z: zz + 0.05, ry: k.rnd(-0.4, 0.4) }, () => { k.add(k.box(a, a, a, 0), { color: c, grain: 0.15 }); k.add(k.box(a * 1.03, a * 1.02, a * 0.18, 0), '#e2c891'); k.add(k.box(a * 0.18, a * 1.02, a * 1.03, 0), '#e2c891') }) }
      })
    })
    // ---- the clock tower behind the gable
    k.in({ x: -0.42, z: -0.42 }, () => {
      const w = 0.66
      for (let f = 0; f < 4; f++) k.in({ ry: f * Math.PI / 2 }, () => {
        logs(k, w, 2.42, w / 2, mix(WOOD, LIGHT, 0.12), 0.4)
        k.add(k.torus(0.21, 0.03, 22), { color: '#c99a4a', metal: 0.8, grain: 0.1 }, { y: 2.5, z: w / 2 + 0.035 }); k.add(k.cyl(0.2, 0.2, 0.02, 22), { color: '#FFDCA4', emit: 0.62 }, { y: 2.5, z: w / 2 + 0.016, rx: Math.PI / 2 })
        for (let i = 0; i < 12; i++) k.add(k.box(0.012, i % 3 ? 0.025 : 0.045, 0.006, 0), DARK, { x: Math.sin(i * 0.5236) * 0.165, y: 2.5 + Math.cos(i * 0.5236) * 0.165 - 0.015, z: w / 2 + 0.042, rz: 0 })
        k.add(k.bar([0, 2.5, w / 2 + 0.045], [-0.075, 2.63, w / 2 + 0.045], 0.008, 4), DARK); k.add(k.bar([0, 2.5, w / 2 + 0.045], [-0.006, 2.6, w / 2 + 0.045], 0.012, 4), DARK) // five to midnight
        if (f !== 2) pane(k, 0, 1.92, w / 2 + 0.02, 0.13, 0.22); k.lamp(0, 2.45, w / 2 + 0.36, { color: '#FFCF90', power: 0.45, reach: 0.5 })
        for (const s of [-1, 1]) k.add(k.bar([s * 0.3, 2.62, w / 2 - 0.01], [s * 0.36, 2.84, w / 2 + 0.12], 0.018, 4), { color: LIGHT, grain: 0.4 })
      })
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(k.box(0.09, 2.5, 0.09, 0), { color: DARK, grain: 0.5 }, { x: x * w / 2, y: 0.36, z: z * w / 2 })
      k.add(k.box(1.0, 0.05, 1.0, 0.012), { color: LIGHT, grain: 0.45 }, { y: 2.83 })
      const cone: P2[] = [[0.72, 0], [0.735, 0.045], [0.6, 0.15], [0.42, 0.42], [0.24, 0.8], [0.17, 0.98]], rows = cone.map(([r, y], i) => Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * 6.28319, sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), q = r * lerp(1, sq * 0.75, 0.85) * (1 + (i > 0 && i < 5 ? 0.03 * k.noise(j * 1.3, i * 2) : 0)); return [Math.sin(a) * q, 2.87 + y, Math.cos(a) * q] as P3 }))
      k.add(sheet(k, rows, true), SNOW)
      // lantern cupola and a brass weathervane in the shape of a leaping reindeer
      k.in({ y: 3.84 }, () => {
        k.add(k.box(0.3, 0.035, 0.3, 0), { color: LIGHT, grain: 0.4 }); k.add(k.box(0.17, 0.2, 0.17, 0), { color: '#FFB24A', emit: 1, anim: 'flicker' }, { y: 0.035 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(k.box(0.03, 0.21, 0.03, 0), { color: DARK, grain: 0.4 }, { x: x * 0.105, y: 0.03, z: z * 0.105 })
        k.add(k.cone(0.235, 0.24, 4), SNOW, { y: 0.24, ry: Math.PI / 4 }); k.add(k.bar([0, 0.45, 0], [0, 0.68, 0], 0.009, 4), { color: '#c99a4a', metal: 0.9 })
        k.add(k.extrude([[-0.2, 0.02], [-0.13, 0.05], [-0.1, 0.09], [0.02, 0.09], [0.07, 0.15], [0.05, 0.22], [0.08, 0.2], [0.09, 0.24], [0.105, 0.19], [0.16, 0.165], [0.155, 0.14], [0.115, 0.13], [0.09, 0.07], [0.15, 0.045], [0.19, 0.06], [0.195, 0.045], [0.14, 0.015], [0.06, 0.025], [-0.06, 0.03], [-0.11, 0.005], [-0.19, -0.01]], 0.014), { color: '#d9a94f', metal: 0.9, grain: 0.05 }, { y: 0.66, s: 1.05 })
        for (let f = 0; f < 4; f++) k.lamp(Math.sin(f * 1.571 + 0.6) * 0.36, 0.1, Math.cos(f * 1.571 + 0.6) * 0.36, { color: '#FFB24A', power: 0.65, reach: 0.6 }); k.mist(0, 0.12, 0, 0.55, 0.28, '#ffb860')
      })
    })
    chimney(k, 0.78, 1.42, -0.18, 0.55)
  })

  // ---- the cottage, turned towards the yard
  k.in({ x: -2.28, y: 0.15, z: -0.1, ry: 0.55 }, () => {
    k.add(k.box(1.2, 0.07, 0.95, 0.012), { color: '#7f8892', grain: 1 }, { y: -0.03 }); cabin(k, 1.05, 0.78, 0.6, 0.54, { color: '#96623a' })
    k.add(k.extrude(k.archPoints(0, 0, 0.2, 0.36, 6), 0.02), { color: '#2f6a63', grain: 0.4 }, { x: 0.02, y: 0.03, z: 0.42 }); k.add(k.sphere(0.012, 6, 4), { color: '#d9a94f', metal: 0.9 }, { x: 0.08, y: 0.17, z: 0.435 })
    for (const s of [-1, 1]) pane(k, s * 0.33, 0.17, 0.41, 0.15, 0.18, { shutters: '#c08a3e' }); for (const s of [-1, 1]) k.in({ ry: s * Math.PI / 2 }, () => { pane(k, 0, 0.16, 0.545, 0.16, 0.19, { lamp: 0.55 }); pane(k, 0, 0.58, 0.535, 0.1, 0.13) })
    k.lamp(-0.3, 0.2, 0.72, { color: '#FFAA52', power: 0.85, reach: 0.65 }); k.lamp(0.3, 0.2, 0.72, { color: '#FFAA52', power: 0.85, reach: 0.65 }); chimney(k, -0.28, 0.86, -0.14, 0.42)
    k.add(k.box(0.3, 0.03, 0.09, 0), LIGHT, { x: -0.36, y: 0.08, z: 0.52 }); for (const s of [-1, 1]) k.add(k.box(0.03, 0.1, 0.08, 0), DARK, { x: -0.36 + s * 0.11, y: -0.01, z: 0.52 })
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) k.add(k.cyl(0.026, 0.026, 0.16, 6), { color: '#9a6b43', grain: 0.6, vary: 0.2 }, { x: 0.66 + (i + r / 2) * 0.054 - 0.1, y: 0.03 + r * 0.047, z: 0.34, rx: Math.PI / 2 })
  })

  // ---- the stables, half doors open, and a paddock
  k.in({ x: 2.25, y: 0.15, z: -0.15, ry: -0.6 }, () => {
    k.add(k.box(1.55, 0.06, 0.86, 0.012), { color: '#7f8892', grain: 1 }, { y: -0.03 }); cabin(k, 1.42, 0.7, 0.57, 0.42, { color: '#7a5232', trim: '#a87642' })
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.33; k.add(k.box(0.22, 0.36, 0.02, 0), { color: LIGHT, grain: 0.4 }, { x, y: 0.02, z: 0.37 }); k.add(k.box(0.17, 0.17, 0.012, 0), { color: '#FFAA4E', emit: 0.7, anim: 'flicker' }, { x, y: 0.18, z: 0.378 }); k.add(k.box(0.17, 0.16, 0.03, 0), { color: '#2f6a63', grain: 0.4, vary: 0.12 }, { x, y: 0.02, z: 0.38 }) }
    for (const x of [-0.45, 0.1, 0.55]) k.lamp(x, 0.24, 0.66, { color: '#FFB050', power: 0.75, reach: 0.6 }); k.in({ x: -0.72, ry: -Math.PI / 2 }, () => pane(k, 0, 0.17, 0, 0.14, 0.15, { lamp: 0.5 })); k.in({ x: 0.735, ry: Math.PI / 2 }, () => { k.window(0, 0.2, 0, 0.16, 0.17, { emit: 0.85, lamp: 0.6 }); k.window(0, 0.68, 0, 0.1, 0.11, { emit: 0.8 }) })
    k.in({ y: 0.82 }, () => { k.add(k.box(0.24, 0.2, 0.24, 0), { color: WOOD, grain: 0.5 }); k.add(k.cone(0.24, 0.2, 4), SNOW, { y: 0.2, ry: Math.PI / 4 }); k.add(k.box(0.13, 0.11, 0.245, 0), { color: GLASS, emit: 0.85 }, { y: 0.05 }) })
    for (let i = 0; i < 3; i++) k.add(k.cyl(0.075, 0.075, 0.13, 9), { color: '#c39a4e', grain: 0.9 }, { x: 0.86 + (i % 2) * 0.13, y: i === 2 ? 0.13 : 0, z: 0.3 + (i % 2) * 0.05 })
  })
  const post = (x: number, z: number) => k.add(k.box(0.035, 0.22, 0.035, 0), { color: DARK, grain: 0.5 }, { x, y: height(x, z) - 0.03, z })
  const fence: P2[] = [[1.42, 0.62], [1.3, 1.0], [1.42, 1.4], [1.78, 1.66], [2.22, 1.68], [2.62, 1.45], [2.85, 1.05]]
  fence.forEach((p, i) => { post(...p); if (i) { const q = fence[i - 1]; for (const h of [0.09, 0.16]) k.add(k.bar([q[0], height(...q) + h, q[1]], [p[0], height(...p) + h, p[1]], 0.011, 4), { color: '#7a5232', grain: 0.5 }) } })
  const deer = (x: number, z: number, s: number, ry: number, graze = false) => k.in({ x, y: height(x, z) - 0.005, z, ry, s }, () => {
    const c = { color: k.pick(['#8c6848', '#7a5940', '#a07c58']), grain: 0.35 }, pale = { color: '#d3c4ae', grain: 0.3 }
    k.add(k.hull([[-0.13, 0.17, -0.035], [-0.13, 0.17, 0.035], [-0.12, 0.25, 0], [0.1, 0.15, -0.04], [0.1, 0.15, 0.04], [0.12, 0.26, -0.015], [0.12, 0.26, 0.015], [-0.02, 0.265, 0], [0, 0.14, 0]]), c)
    const hx = graze ? 0.23 : 0.19, hy = graze ? 0.1 : 0.37
    k.add(k.hull([[0.08, 0.17, -0.025], [0.08, 0.17, 0.025], [0.07, 0.26, 0], [hx, hy - 0.02, -0.018], [hx, hy - 0.02, 0.018], [hx - 0.03, hy + 0.02, 0], [0.13, 0.17, 0]]), pale)
    k.add(k.hull([[hx - 0.03, hy - 0.02, -0.022], [hx - 0.03, hy - 0.02, 0.022], [hx - 0.02, hy + 0.035, -0.016], [hx - 0.02, hy + 0.035, 0.016], [hx + 0.08, hy - 0.035, -0.012], [hx + 0.08, hy - 0.035, 0.012], [hx + 0.075, hy - 0.01, 0]]), c); k.add(k.sphere(0.012, 6, 4), '#33261f', { x: hx + 0.08, y: hy - 0.035 })
    for (const e of [-1, 1]) {
      for (const l of [-0.105, 0.09]) k.add(k.bar([l, 0.18, e * 0.025], [l + 0.004, 0, e * 0.026], 0.011, 4), { ...c, color: '#6b4e38' })
      const a: P3 = [hx - 0.02, hy + 0.03, e * 0.014], b: P3 = [hx - 0.075, hy + 0.12, e * 0.065], t: P3 = [hx - 0.03, hy + 0.21, e * 0.085]; k.add(k.bar(a, b, 0.0075, 3), '#c4ab86'); k.add(k.bar(b, t, 0.0065, 3), '#c4ab86'); k.add(k.bar(b, [hx - 0.13, hy + 0.17, e * 0.075], 0.0055, 3), '#c4ab86'); k.add(k.bar(a, [hx + 0.045, hy + 0.09, e * 0.03], 0.0055, 3), '#c4ab86')
    }
    k.add(k.torus(0.036, 0.008, 8), { color: '#d9a94f', metal: 0.8 }, { x: 0.135, y: graze ? 0.19 : 0.27, rz: 0.4, ry: Math.PI / 2 })
  })
  deer(1.78, 0.98, 1.15, 2.6); deer(2.22, 1.28, 1.05, 0.5, true); deer(2.4, 0.85, 1.0, 3.6); deer(1.68, 1.35, 0.75, -0.5)

  // ---- the tall spruce with its lanterns
  k.in({ x: -1.32, y: 0.14, z: 1.0 }, () => {
    k.add(k.cyl(0.08, 0.11, 0.35, 8), { color: '#5a3f2c', grain: 0.8 })
    const T = 9, tip = '#c9d9e3', bulbs: P3[][] = [[], [], []]
    for (let t = 0; t < T; t++) {
      const f = t / (T - 1), r = lerp(0.86, 0.17, f ** 0.9), y = 0.26 + f * 2.05, h = lerp(0.62, 0.42, f), n = 18 - (t >> 1) * 2, o = t * 0.7, ring: P3[] = Array.from({ length: n }, (_, j) => { const a = o + (j / n) * 6.28319, q = r * (j % 2 ? 0.72 : 1) * k.rnd(0.93, 1.07); return [Math.sin(a) * q, y - (j % 2 ? 0 : 0.09 * (1.2 - f)), Math.cos(a) * q] }), mid: P3[] = ring.map(p => [p[0] * 0.5, y + h * 0.36, p[2] * 0.5]), top: P3[] = ring.map(p => [p[0] * 0.04, y + h, p[2] * 0.04])
      k.add(sheet(k, [ring, mid, top], true, (i, j) => i === 0 ? (j % 2 ? '#2c5d45' : mix('#3a6d50', tip, 0.75)) : i === 1 ? '#234f3b' : '#1c4232'), { color: '#ffffff', grain: 0.6, anim: 'sway', vary: 0.06 })
      for (let j = 0; j < n; j += 2) if (k.rnd() < 0.86) { const p = ring[j], b = bulbs[(j / 2 + t) % 3], q = 0.03, X = p[0] * 1.0, Y = p[1] - 0.035, Z = p[2] * 1.0; quad(b, [X, Y - q, Z], [X + q, Y, Z], [X, Y + q, Z], [X - q, Y, Z]); quad(b, [X, Y - q, Z], [X, Y, Z + q], [X, Y + q, Z], [X, Y, Z - q]) }
      if (t < 8) for (let i = 0; i < (t < 4 ? 3 : 2); i++) { const a = t * 1.1 + i * (t < 4 ? 2.094 : 3.1416); k.lamp(Math.sin(a) * (r + 0.13), y + 0.02, Math.cos(a) * (r + 0.13), { color: '#FFB24A', power: 0.42, reach: 0.42 }) }
    }
    bulbs.forEach((b, i) => k.add(k.soup(b), { color: ['#FFB24A', '#FFCB7A', '#FFA23A'][i], emit: 1, anim: i === 1 ? 'twinkle' : 'flicker' }))
    const star: P2[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28319, r = i % 2 ? 0.065 : 0.155; return [Math.sin(a) * r, Math.cos(a) * r] }); k.add(k.extrude(star, 0.035), { color: '#FFD27A', emit: 1, anim: 'flicker' }, { y: 2.84 }); k.lamp(0, 2.82, 0.24, { color: '#FFC870', power: 0.8, reach: 0.6 }); k.mist(0, 2.84, 0.02, 0.45, 0.3, '#ffc070')
  })

  // ---- the landing strip
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const a = 0.12 + i * 0.335, x = A[0] + dir[0] * a - dir[1] * s * 0.47, z = A[1] + dir[1] * a + dir[0] * s * 0.47; if (Math.hypot(x, z) > 4.05) continue; k.lantern(x, z, { y: height(x, z) - 0.02, h: 0.17, power: 0.55, color: '#FFA24A' }) }

  // ---- a frozen pond, clear ice
  { const l: P3[] = [], n = 32, P = (i: number, r: number): P3 => { const a = (i / n) * 6.28319; return [POND[0] + Math.sin(a) * 1.02 * r, 0.12, POND[1] + Math.cos(a) * 0.6 * r] }; for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0.5], [0.5, 1]]) l.push(P(i, b), P(i + 1, b), P(i, a), P(i, a), P(i + 1, b), P(i + 1, a)); k.water(k.soup(l), { color: '#3a7898', foam: 0.45 }) }

  // ---- small guest huts behind, lights strung from house to house, people at work
  for (const [x, z, ry, s] of [[-1.75, -1.75, 0.35, 0.85], [1.72, -1.85, -0.3, 0.9], [2.95, -1.35, -0.75, 0.75], [-3.05, -1.35, 0.8, 0.8]] as number[][]) k.in({ x, y: height(x, z) - 0.02, z, ry, s }, () => { cabin(k, 0.72, 0.6, 0.4, 0.5, { color: k.pick(['#8a5a36', '#7a5232', '#96623a']) }); for (const e of [-1, 1]) { pane(k, e * 0.2, 0.13, 0.32, 0.14, 0.17); k.in({ x: e * 0.385, ry: e * Math.PI / 2 }, () => { k.window(0, 0.13, 0, 0.14, 0.16, { emit: 0.85, lamp: 0.6 }); k.window(0, 0.5, 0, 0.09, 0.1, { emit: 0.8 }) }) } k.lamp(0, 0.2, 0.6, { color: '#FFAA52', power: 0.8, reach: 0.6 }) })
  k.string([-1.75, 0.95, 0.2], [-0.62, 1.32, 0.16], 9, { sag: 0.16, size: 0.02, power: 0.3 }); k.string([0.75, 1.32, 0.16], [1.72, 0.9, 0.12], 8, { sag: 0.14, size: 0.02, power: 0.3 })
  const coats = ['#3f7a6a', '#c98f3a', '#4d6f9a', '#6a7f4a', '#8a6aa0']
  ;[[-0.42, 0.72, 0.6, 'one-up'], [0.62, 0.95, -0.5, 'down'], [-0.62, 1.95, 1.2, 'down'], [1.32, 0.42, 1.3, 'forward'], [-2.0, 0.78, 0.3, 'one-up'], [0.95, 2.35, -1.3, 'one-up']].forEach((p, i) => { const [x, z, ry, arms] = p as [number, number, number, 'down' | 'forward' | 'one-up']; const y = height(x, z) - 0.005; k.figure(x, z, { y, ry, s: 1.25, coat: coats[i % 5], legs: '#4a3a30', hat: coats[(i + 2) % 5], arms }); k.add(k.cone(0.024, 0.06, 6), { color: coats[(i + 2) % 5], grain: 0.1, anim: 'people' }, { x, y: y + 0.21, z, rz: 0.25 }) })

  // two skaters on the pond, and a snowman with a hat and scarf
  for (const [x, z, ry, i] of [[-1.95, 2.62, 1.2, 0], [-1.42, 2.86, -1.9, 2]] as number[][]) { k.figure(x, z, { y: 0.115, ry, s: 1.25, coat: coats[i], legs: '#4a3a30', hat: coats[i + 1], arms: 'one-up' }); k.add(k.cone(0.024, 0.06, 6), { color: coats[i + 1], grain: 0.1, anim: 'people' }, { x, y: 0.325, z, rz: 0.3 }) }
  k.lantern(-0.85, 2.42, { y: height(-0.85, 2.42) - 0.02, h: 0.2, power: 0.6, color: '#FFA24A' }); k.lantern(-2.55, 2.12, { y: height(-2.55, 2.12) - 0.02, h: 0.2, power: 0.6, color: '#FFA24A' })
  k.in({ x: 1.62, y: height(1.62, 2.55) - 0.03, z: 2.55, ry: -0.35, s: 1.15 }, () => {
    k.add(k.sphere(0.13, 12, 8), SNOW, { sy: 0.9 }); k.add(k.sphere(0.095, 12, 8), SNOW, { y: 0.19 }); k.add(k.sphere(0.068, 12, 8), SNOW, { y: 0.34 })
    k.add(k.cone(0.014, 0.085, 5), '#d9792f', { y: 0.41, z: 0.06, rx: Math.PI / 2 }); for (const e of [-1, 1]) { k.add(k.box(0.014, 0.014, 0.01, 0), '#2a2523', { x: e * 0.024, y: 0.425, z: 0.062 }); k.add(k.bar([e * 0.08, 0.29, 0], [e * 0.21, 0.38, 0.02], 0.007, 4), DARK) }
    for (let i = 0; i < 3; i++) k.add(k.box(0.016, 0.016, 0.01, 0), '#2a2523', { y: 0.24 + i * 0.035, z: 0.092 - Math.abs(i - 1) * 0.006 })
    k.add(k.torus(0.066, 0.018, 12), { color: '#2f6a63', grain: 0.3 }, { y: 0.355, rx: Math.PI / 2 }); k.add(k.box(0.032, 0.13, 0.014, 0), { color: '#2f6a63', grain: 0.3 }, { x: 0.045, y: 0.22, z: 0.09, rz: 0.15 }); k.add(k.cyl(0.095, 0.095, 0.012, 12), '#3a302c', { y: 0.455 }); k.add(k.cyl(0.056, 0.06, 0.085, 12), '#3a302c', { y: 0.46 })
  })
  for (const [x, z, q] of [[2.35, 2.35, 0.75], [2.62, 2.05, 0.95], [2.1, 2.75, 0.55], [2.75, 2.45, 0.6], [-2.95, 1.75, 0.95], [-2.72, 1.42, 0.7], [-3.1, 2.2, 0.6], [-0.55, 3.3, 0.42], [-0.75, 3.12, 0.55], [1.75, 3.1, 0.4]] as P3[]) fir(k, x, z, height(x, z) - 0.03, q, k.pick(['#24503f', '#2d5e49']), k.pick(['#c4d5df', '#d3e0e7']), 0.85)
  k.lamp(1.95, 0.35, 2.25, { color: '#FFA24A', power: 0.55, reach: 0.7 })

  // ---- snowy firs in a half ring, blocks of blue pressure ice beyond
  let made = 0; for (let i = 0; i < 900 && made < 54; i++) { const x = k.rnd(-4, 4), z = k.rnd(-3.8, 2.6), r = Math.hypot(x, z); if (r > 4.05 || r < 2.2 || (z > 0.4 && Math.abs(x) < 2.95) || (z > -1.1 && Math.abs(x) < 3.05) || Math.abs(strip(x, z)[1]) < 0.9 && z > 0 || (z < -1.1 && z > -2.35 && [[-1.75, -1.75], [1.72, -1.85], [2.95, -1.35], [-3.05, -1.35]].some(h => Math.hypot(h[0] - x, h[1] + 0.1 - z) < 0.62)) || k.noise(x * 1.5 + 2, z * 1.5) < -0.2) continue; made++; fir(k, x, z, height(x, z) - 0.03, k.rnd(0.55, 1.15), k.pick(['#24503f', '#2d5e49', '#1f4438']), k.pick(['#c4d5df', '#d3e0e7', '#a5c0c8']), 0.85) }
  for (let i = 0; i < 25; i++) {
    const a = i < 17 ? k.rnd(1.75, 4.55) : k.pick([k.rnd(0.75, 1.6), k.rnd(4.7, 5.5)]), r = k.rnd(3.75, 4.12), x = Math.sin(a) * r, z = Math.cos(a) * r, h = k.rnd(0.16, 0.6) * (i < 17 ? 1 : 0.55), w = k.rnd(0.1, 0.24), L = () => k.rnd(-0.07, 0.07)
    k.add(k.hull([[-w, -0.1, -w * 0.7], [w, -0.1, -w * 0.7], [w, -0.1, w * 0.7], [-w, -0.1, w * 0.7], [-w * 0.7 + L(), h * 0.8, -w * 0.4], [w * 0.7 + L(), h, -w * 0.4], [w * 0.5 + L(), h * 0.75, w * 0.5], [-w * 0.6 + L(), h * 0.6, w * 0.5]]), { color: k.pick(['#8fbdd6', '#a9cde0', '#bfd9e6']), grain: 0.25, metal: 0.12 }, { x, y: height(x, z), z, ry: a + k.rnd(-0.5, 0.5), rz: k.rnd(-0.15, 0.15) })
  }
  // a little northern light behind the roofs
  for (let i = 0; i < 9; i++) { const t = i / 8; k.mist(lerp(-3.6, 3.6, t), 3.5 + 0.6 * Math.sin(t * 5), -3.0, k.rnd(0.9, 1.4), 0.12, k.pick(['#4dffa0', '#5fffb4', '#46f0b8'])) }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.12, Math.sin(a) * 4.15, k.rnd(0.6, 1.1), 0.18) }
  k.pop()
}
