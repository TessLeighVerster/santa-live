import { type Kit, type Geo, type P2, type P3, mix, smooth, lerp } from '../tools/kit.ts'

// The Statue of Liberty on Liberty Island. She faces south-east; Jersey City lies to the north, Lower Manhattan to the north-east.
// Real sizes: ground to torch 93 m, half of it pedestal; heel to top of head 34 m; eleven-pointed Fort Wood below. The figure is a little enlarged here.
export const meta = { viewFrom: 160, height: 6.5, radius: 4.5 }
export const bakeOptions = { fine: 0.45, coarse: 1.6 }

const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** Smooth surface through rows of points (bottom to top, each row running to the right as seen from outside). */
function sheet(k: Kit, rows: P3[][], paint?: (i: number, j: number, p: P3) => string): Geo {
  const n = rows[0].length, N = rows.map(r => r.map(() => [0, 0, 0])), q: [number, number][] = []
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < n; j++) {
    const b = (j + 1) % n
    for (const t of [[[i, j], [i, b], [i + 1, b]], [[i, j], [i + 1, b], [i + 1, j]]] as [number, number][][]) {
      const [A, B, C] = t.map(([u, v]) => rows[u][v]), x = B.map((v, m) => v - A[m]), y = C.map((v, m) => v - A[m])
      const c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
      for (const [u, v] of t) for (let m = 0; m < 3; m++) N[u][v][m] += c[m]
      q.push(...t)
    }
  }
  const g = k.soup(q.map(([i, j]) => rows[i][j])), nor = g.getAttribute('normal')
  q.forEach(([i, j], a) => { const v = N[i][j], l = Math.hypot(v[0], v[1], v[2]) || 1; nor.setXYZ(a, v[0] / l, v[1] / l, v[2] / l) })
  if (paint) { const c = nor.clone(); q.forEach(([i, j], a) => { const v = lin(paint(i, j, rows[i][j])); c.setXYZ(a, v[0], v[1], v[2]) }); g.setAttribute('color', c) }
  return g
}
/** A limb or sleeve: rings of radius r along a path of [x, y, z, r]. */
function limb(k: Kit, path: [number, number, number, number][], seg: number, fold: (t: number, a: number) => number = () => 1, paint?: (t: number, a: number) => string): Geo {
  const rows: P3[][] = []
  path.forEach((c, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(T[0], T[1], T[2]); T.forEach((_, m) => { T[m] /= l })
    let U = Math.abs(T[2]) > 0.8 ? [1, 0, 0] : [T[1], -T[0], 0]; const d = U[0] * T[0] + U[1] * T[1] + U[2] * T[2]; U = U.map((v, m) => v - d * T[m]); const u = Math.hypot(U[0], U[1], U[2]); U = U.map(v => v / u)
    const W = [U[1] * T[2] - U[2] * T[1], U[2] * T[0] - U[0] * T[2], U[0] * T[1] - U[1] * T[0]], t = i / (path.length - 1)
    rows.push(Array.from({ length: seg }, (_, j) => { const h = (j / seg) * 6.28319, r = c[3] * fold(t, h), s = Math.sin(h) * r, o = Math.cos(h) * r; return [c[0] + U[0] * s + W[0] * o, c[1] + U[1] * s + W[1] * o, c[2] + U[2] * s + W[2] * o] as P3 }))
  })
  return sheet(k, rows, paint ? (i, j) => paint(i / (path.length - 1), (j / seg) * 6.28319) : undefined)
}
const ridge = (x: number) => 1 - Math.abs(Math.sin(x)) // sharp valleys, round crests when negated
const along = (table: number[][], y: number) => { let i = 0; while (i < table.length - 2 && table[i + 1][0] < y) i++; const a = table[i], b = table[i + 1], t = smooth(a[0], b[0], y) * 0.5 + 0.5 * Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, m) => lerp(v, b[m], t)) }

function liberty(k: Kit) {
  const green = '#79b8a0', deep = '#2f6a5c', pale = '#a4d3bd', copper = { color: '#ffffff', grain: 0.32, metal: 0.12, vary: 0 }
  // ---- robe: y, half width, half depth, centre x, centre z
  const T = [[0, 0.6, 0.5, 0, 0], [0.12, 0.575, 0.49, 0, 0], [0.6, 0.51, 0.44, 0.0, 0.01], [1.1, 0.475, 0.395, 0.015, 0.02], [1.5, 0.45, 0.355, 0.02, 0.02], [1.82, 0.4, 0.3, 0.01, 0.01], [2.06, 0.395, 0.31, 0, 0.02], [2.24, 0.375, 0.255, 0, 0], [2.36, 0.31, 0.2, 0, -0.01], [2.45, 0.17, 0.15, 0, -0.01], [2.52, 0.112, 0.118, 0, 0], [2.68, 0.1, 0.105, 0, 0.015]]
  const n = 62, rows: P3[][] = [], shade: number[][] = []
  for (let i = 0; i <= 34; i++) {
    const y = 2.68 * (i / 34), t = along(T, y), row: P3[] = [], sh: number[] = []
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.28319, side = Math.sin(a), front = Math.cos(a) // side +1 is her left
      const hem = 0.86 + 0.42 * side - 0.1 * front + 0.03 * Math.sin(a * 9)      // edge of the cloak, lower on her right
      const over = smooth(hem - 0.035, hem + 0.035, y) * smooth(2.5, 2.3, y)
      const pleat = ridge(a * 7.5 + 0.5 * Math.sin(y * 2.1 + a) + 0.7 * Math.sin(a * 3)), under = -0.1 * pleat * pleat * smooth(2.0, 0.9, y)
      const s = a > Math.PI ? a - 6.28319 : a, sweep = s * 2.6 - (y - 1.2) * 3.4 + 0.35 * Math.sin(y * 3 + s * 2), drape = ridge(sweep * 1.5), cloak = 0.06 - 0.1 * drape * drape * (0.6 + 0.4 * front)
      const knee = 0.05 * Math.exp(-(((s - 0.45) / 0.4) ** 2) - ((y - 0.95) / 0.35) ** 2), bust = 0.05 * (Math.exp(-(((s - 0.42) / 0.3) ** 2) - ((y - 2.07) / 0.11) ** 2) + Math.exp(-(((s + 0.42) / 0.3) ** 2) - ((y - 2.07) / 0.11) ** 2))
      const f = 1 + (lerp(under / 0.45, cloak / 0.45, over) + (knee + bust) / 0.4) * smooth(2.5, 2.34, y)
      row.push([t[3] + side * t[1] * f, y, t[4] + front * t[2] * f]); sh.push(lerp(pleat * pleat * smooth(2, 0.9, y), drape * drape * 0.8, over) + 0.5 * (1 - Math.abs(over * 2 - 1)))
    }
    rows.push(row); shade.push(sh)
  }
  const tint = (p: P3, d: number) => mix(mix(green, pale, 0.5 + 0.6 * k.noise(p[0] * 5, p[1] * 1.6, p[2] * 5)), deep, d * 0.75)
  k.add(sheet(k, rows, (i, j, p) => tint(p, i > 31 ? 0 : shade[i][j])), copper)
  const plain = (d = 0) => ({ ...copper, color: mix(green, deep, d) })
  // toes of the left sandal, stepping forward, and the plinth she stands on
  k.add(k.sphere(0.09, 10, 6), plain(0.1), { x: 0.17, y: -0.02, z: 0.43, sz: 1.7, sy: 0.7 })
  // ---- right arm, raised: wide sleeve falling back, then the bare forearm
  const fall = (t: number, a: number) => 1 - 0.17 * ridge(a * 3 + t * 3) ** 2 * smooth(1, 0.5, t)
  k.add(limb(k, [[-0.13, 2.13, 0, 0.17], [-0.24, 2.24, 0, 0.19], [-0.33, 2.38, 0.0, 0.185], [-0.385, 2.54, 0.01, 0.165], [-0.42, 2.7, 0.02, 0.145], [-0.44, 2.82, 0.025, 0.135], [-0.445, 2.87, 0.027, 0.1], [-0.45, 2.88, 0.03, 0.05]], 30, fall, (t, a) => tint([a, t * 2, 0], ridge(a * 3 + t * 3) ** 2 * (1 - t))), copper)
  k.add(limb(k, [[-0.44, 2.8, 0.025, 0.088], [-0.46, 2.98, 0.03, 0.092], [-0.485, 3.14, 0.045, 0.075], [-0.505, 3.29, 0.06, 0.058]], 14), plain())
  k.add(k.sphere(0.078, 12, 8), plain(), { x: -0.51, y: 3.26, z: 0.066, sy: 1.15 })
  for (let i = 0; i < 4; i++) k.add(k.sphere(0.026, 7, 5), plain(0.15), { x: -0.505, y: 3.27 + i * 0.034, z: 0.135, sx: 1.9 })
  // ---- torch
  k.in({ x: -0.515, y: 3.1, z: 0.075, rz: 0.05 }, () => {
    k.add(k.lathe([[0.012, 0], [0.035, 0.03], [0.022, 0.07], [0.03, 0.2], [0.034, 0.36], [0.06, 0.4], [0.05, 0.43], [0.085, 0.5], [0.15, 0.56], [0.185, 0.575], [0.185, 0.6], [0.0, 0.6]], 18), plain(0.1))
    k.ring(10, 0.172, () => k.add(k.box(0.012, 0.07, 0.012, 0), plain(0.2), { y: 0.6 })); k.add(k.torus(0.172, 0.011, 24), plain(), { y: 0.672, rx: Math.PI / 2 })
    k.add(k.lathe([[0.1, 0.6], [0.115, 0.64], [0.1, 0.68]], 14), { color: '#d9a03c', metal: 0.7, grain: 0.1 })
    const flame: P3[][] = []
    for (let i = 0; i <= 11; i++) { const t = i / 11, y = 0.66 + t * 0.52, r = 0.135 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.8 * (1 - t * 0.25) + 0.002; flame.push(Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * 6.28319, f = 1 + 0.2 * Math.sin(a * 4 + t * 5) * (0.3 + t); return [Math.sin(a) * r * f + 0.03 * Math.sin(t * 4), y, Math.cos(a) * r * f] as P3 })) }
    k.add(sheet(k, flame, (i, j) => mix('#FFD27A', '#FF9A30', 0.5 + 0.5 * Math.sin(j / 16 * 25.13 + i / 11 * 5))), { color: '#ffffff', emit: 0.95, anim: 'flicker', vary: 0 })
    k.lamp(0, 0.92, 0.2, { color: '#FFB24A', power: 1.5, reach: 0.95 }); k.lamp(0.16, 0.42, 0.34, { color: '#FFB24A', power: 0.75, reach: 0.62 }); k.lamp(-0.3, 0.5, -0.1, { color: '#FFB24A', power: 0.5, reach: 0.6 })
    k.mist(0, 0.92, 0.02, 0.5, 0.5, '#ffc070'); k.mist(0, 0.92, 0, 0.8, 0.4, '#ffb050'); k.mist(0.05, 0.9, -0.1, 1.25, 0.22, '#ff9a3c')
  })
  // ---- left arm, bent, with the cloak hanging from it, and the tablet
  k.add(limb(k, [[0.15, 2.2, 0, 0.16], [0.28, 2.2, 0.0, 0.17], [0.38, 2.06, 0.01, 0.165], [0.43, 1.88, 0.02, 0.155], [0.45, 1.72, 0.05, 0.15], [0.45, 1.63, 0.12, 0.135], [0.43, 1.6, 0.22, 0.115], [0.41, 1.6, 0.3, 0.09]], 26, (t, a) => 1 - 0.16 * ridge(a * 3 + t * 6) ** 2, (t, a) => tint([a, t * 2, 1], ridge(a * 3 + t * 6) ** 2 * 0.9)), copper)
  k.add(limb(k, [[0.4, 0.78, 0.04, 0.06], [0.42, 0.85, 0.04, 0.13], [0.44, 1.1, 0.04, 0.15], [0.45, 1.4, 0.05, 0.15], [0.45, 1.66, 0.06, 0.12]], 26, (t, a) => 1 - 0.3 * ridge(a * 4) ** 2, (t, a) => tint([a, t * 2, 2], ridge(a * 4) ** 2)), copper)
  k.add(limb(k, [[0.42, 1.6, 0.26, 0.062], [0.43, 1.6, 0.36, 0.055], [0.45, 1.61, 0.43, 0.052]], 12), plain()); for (let i = 0; i < 4; i++) k.add(k.box(0.035, 0.1, 0.035, 0.01), plain(0.1), { x: 0.4 + i * 0.037, y: 1.6, z: 0.46, rx: 0.3 })
  k.in({ x: 0.53, y: 1.55, z: 0.31, ry: 0.42, rx: -0.12, rz: -0.2 }, () => {
    k.add(k.box(0.44, 0.74, 0.075, 0.014), plain(0.05)); k.add(k.box(0.37, 0.67, 0.01, 0), plain(0.3), { y: 0.035, z: 0.036 }); k.add(k.box(0.34, 0.64, 0.012, 0), plain(-0.0), { y: 0.05, z: 0.038 })
  })
  // ---- head
  k.in({ y: 2.56, z: 0.03, rx: 0.03, s: 1.1 }, () => {
    const m = 36, hr: P3[][] = [], G = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2))
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, y = 0.47 * t, v = Math.max(0, 1 - Math.abs((t - 0.56) / 0.565) ** 2.5) ** 0.5
      hr.push(Array.from({ length: m }, (_, j) => {
        const a = (j / m) * 6.28319, s = a > Math.PI ? a - 6.28319 : a, jaw = lerp(0.7, 1, smooth(0, 0.42, t))
        let r = v * jaw * (1 + 0.02 * Math.cos(2 * a))
        const face = 0.27 * G(s, 0, 0.14) * G(t, 0.4, 0.06) + 0.17 * G(s, 0, 0.12) * G(t, 0.51, 0.09) + 0.08 * G(s, 0, 0.75) * G(t, 0.655, 0.045) - 0.15 * (G(s, 0.42, 0.2) + G(s, -0.42, 0.2)) * G(t, 0.56, 0.05) + 0.05 * (G(s, 0.42, 0.12) + G(s, -0.42, 0.12)) * G(t, 0.55, 0.025) + 0.1 * G(s, 0, 0.24) * G(t, 0.265, 0.04) - 0.07 * G(s, 0, 0.28) * G(t, 0.262, 0.012) - 0.05 * G(s, 0, 0.3) * G(t, 0.195, 0.025) + 0.13 * G(s, 0, 0.3) * G(t, 0.11, 0.06)
        r += face * smooth(0, 0.1, v)
        return [Math.sin(a) * r * 0.168, y, Math.cos(a) * r * 0.2] as P3
      }))
    }
    k.add(sheet(k, hr, (i, j) => { const a = (j / m) * 6.28319, s = a > Math.PI ? a - 6.28319 : a, t = i / 26; return mix(mix(green, pale, 0.55), deep, Math.min(1, 1.0 * (G(s, 0.42, 0.2) + G(s, -0.42, 0.2)) * G(t, 0.575, 0.035) + 0.8 * G(s, 0, 0.24) * G(t, 0.262, 0.016) + 0.35 * (G(s, 0.2, 0.08) + G(s, -0.2, 0.08)) * G(t, 0.4, 0.05))) }), { ...copper, grain: 0.1 })
    // hair: parted waves swept back into a knot
    const wave = (t: number, a: number) => 1 - 0.18 * ridge(a * 2 + t * 9) ** 2
    for (const s of [-1, 1]) k.add(limb(k, [[s * 0.03, 0.385, 0.165, 0.03], [s * 0.1, 0.36, 0.135, 0.05], [s * 0.155, 0.28, 0.06, 0.062], [s * 0.165, 0.2, -0.03, 0.07], [s * 0.12, 0.14, -0.12, 0.075], [s * 0.03, 0.12, -0.18, 0.07]], 14, wave), plain(0.28))
    k.add(k.sphere(0.1, 12, 8), plain(0.3), { y: 0.05, z: -0.2 }); k.add(k.sphere(0.19, 14, 9), plain(0.25), { y: 0.13, z: -0.04, sz: 1.08 })
    for (const s of [-1, 1]) k.add(limb(k, [[s * 0.1, 0.1, -0.12, 0.04], [s * 0.13, -0.02, -0.06, 0.042], [s * 0.14, -0.13, 0.03, 0.03], [s * 0.13, -0.2, 0.08, 0.008]], 8, wave), plain(0.25))
    // crown: a tilted diadem with a row of lit windows and seven rays
    k.in({ y: 0.36, z: 0.0, rx: -0.2 }, () => {
      const band: P3[][] = [[0.178, -0.005], [0.2, 0.0], [0.212, 0.06], [0.232, 0.125], [0.225, 0.14], [0.19, 0.135], [0.175, 0.06]].map(([r, y]) => Array.from({ length: 36 }, (_, j) => { const a = (j / 36) * 6.28319, up = 0.45 + 0.55 * smooth(-0.75, 0.55, Math.cos(a)); return [Math.sin(a) * r * 0.94, y * up, Math.cos(a) * r * 1.02] as P3 }))
      k.add(sheet(k, band), plain(0.05))
      for (let i = 0; i < 13; i++) { const a = lerp(-1.25, 1.25, i / 12); k.add(k.box(0.021, 0.042, 0.012, 0), { color: '#FFD08A', emit: 0.95, anim: 'none' }, { x: Math.sin(a) * 0.205, y: 0.038, z: Math.cos(a) * 0.222, ry: a, rx: 0.25 }) }
      for (let i = 0; i < 7; i++) {
        const a = lerp(-1.42, 1.42, i / 6), L = 0.44 - 0.05 * Math.abs(i - 3) / 3, sx = Math.sin(a), sy = Math.cos(a), w = 0.036
        const b: P3 = [sx * 0.2, 0.1 + sy * 0.045, 0.12 - 0.16 * (1 - sy)], tip: P3 = [b[0] + sx * L, b[1] + sy * L * 0.98 + 0.03, b[2] + 0.09 * sy], u: P3 = [sy * w, -sx * w, 0]
        k.add(k.hull([[b[0] + u[0], b[1] + u[1], b[2]], [b[0] - u[0], b[1] - u[1], b[2]], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], tip]), plain(-0.0))
      }
    })
    k.lamp(0, 0.5, 0.3, { color: '#FFC985', power: 0.2, reach: 0.4 }); k.lamp(-0.42, -0.12, 0.62, { color: '#FFDDB0', power: 0.75, reach: 0.62 })
  })
}

export function build(k: Kit) {
  const face = Math.PI / 4 // facing south-east
  const land = (x: number, z: number) => smooth(3.0, 2.55, Math.hypot(x * 0.95 - 0.05, z) + 0.12 * k.noise(x * 1.1, z * 1.1))
  const shore = (x: number, z: number) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z); return smooth(3.42, 3.56, r + 0.05 * Math.sin(a * 9)) * smooth(-0.75, -0.6, a) * smooth(1.5, 1.35, a) }
  k.island({ radius: 4.5, rings: 25, height: (x, z) => lerp(-0.14, 0.12 + 0.02 * k.noise(x * 2, z * 2), Math.max(land(x, z), shore(x, z))), grain: 0.7, moss: 0.35, color: (x, z, y) => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z) - face, path = Math.max(smooth(0.13, 0.08, Math.abs(r - 2.42)), smooth(0.2, 0.14, Math.abs(Math.sin(a) * r)) * (Math.cos(a) > 0 || r < 2.5 ? 1 : 0))
    return r > 3.2 ? '#4c4a48' : y < 0.07 ? '#6d675c' : mix(mix('#3a5a34', '#53703d', 0.5 + 0.5 * k.noise(x * 3, z * 3)), '#a3937b', path)
  } })
  k.water(k.sea(4.42, 0.05), { color: '#0c3a50', foam: 0.1 })
  const stone = { color: '#b9a98e', grain: 0.75, moss: 0.12 }, granite = { color: '#c9b391', grain: 0.5 }, dark = { color: '#8a7a64', grain: 0.8, moss: 0.25 }

  k.in({ y: 0.1, ry: face }, () => {
    // ---- Fort Wood: an eleven-pointed star with sloping walls
    const star = (o: number, i: number): P2[] => Array.from({ length: 22 }, (_, j) => { const a = ((j + 1) / 22) * 6.28319, r = j % 2 ? i : o; return [Math.sin(a) * r, Math.cos(a) * r] as P2 })
    const wall = (a: P2[], b: P2[], y0: number, y1: number) => k.soup(a.flatMap((p, j) => { const m = (j + 1) % a.length, A: P3 = [p[0], y0, p[1]], B: P3 = [a[m][0], y0, a[m][1]], C: P3 = [b[m][0], y1, b[m][1]], D: P3 = [b[j][0], y1, b[j][1]]; return [A, B, C, A, C, D] }))
    const lid = (a: P2[], y: number) => k.soup(a.flatMap((p, j) => { const q = a[(j + 1) % a.length]; return [[p[0], y, p[1]], [q[0], y, q[1]], [0, y, 0]] as P3[] }))
    k.add(wall(star(2.16, 1.66), star(2.08, 1.6), 0, 0.42), stone); k.add(wall(star(2.12, 1.63), star(2.12, 1.63), 0.42, 0.5), { ...stone, color: '#cbbb9e' }); k.add(lid(star(2.12, 1.63), 0.5), { color: '#6f6a55', grain: 0.8, moss: 0.4 })
    // the main steps, set between two bastions
    for (let i = 0; i < 9; i++) k.add(k.box(0.5, 0.055 * (9 - i), 0.085, 0), { ...granite, vary: 0.12 }, { z: 1.56 + i * 0.075 })
    for (const x of [-1, 1]) k.add(k.hull([[x * 0.25, 0, 1.5], [x * 0.31, 0, 1.5], [x * 0.25, 0, 2.24], [x * 0.31, 0, 2.24], [x * 0.25, 0.49, 1.6], [x * 0.31, 0.49, 1.6], [x * 0.25, 0.08, 2.24], [x * 0.31, 0.08, 2.24]]), stone)
    // ---- foundation and pedestal
    let y = 0.5
    for (const [w, h] of [[2.02, 0.1], [1.9, 0.1], [1.78, 0.1], [1.66, 0.1]]) { k.add(k.box(w, h, w, 0.02), { ...stone, vary: 0.08 }, { y }); y += h }
    k.add(k.frustum(1.46, 1.46, 1.36, 1.36, 0.42), { ...granite, grain: 0.7 }, { y }); y += 0.42                 // lower storey
    for (let f = 0; f < 4; f++) k.in({ y: 0.9, ry: f * Math.PI / 2 }, () => {
      k.add(k.box(0.3, 0.27, 0.05, 0.01), { ...granite, color: '#d6c3a2' }, { z: 0.715 }); k.add(k.box(0.17, 0.2, 0.052, 0), { color: '#FFB65c', emit: 0.55, anim: 'window' }, { z: 0.716 })
      for (let i = 0; i < 10; i++) k.add(k.box(0.075, 0.075, 0.03, 0.01), { ...granite, color: '#a9967a' }, { x: -0.585 + i * 0.13, y: 0.315, z: 0.685 })
    })
    k.add(k.box(1.52, 0.06, 1.52, 0.015), granite, { y }); y += 0.06
    // middle storey with the open loggia: core, corner piers, four columns a side
    const mid = 0.68
    k.add(k.box(0.96, mid, 0.96, 0), { ...dark, color: '#94836b' }, { y })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.add(k.frustum(0.36, 0.36, 0.33, 0.33, mid), { ...granite, grain: 0.75 }, { x: sx * 0.46, y, z: sz * 0.46 }); for (let c = 1; c < 5; c++) if (sx > 0 || sz > 0) k.add(k.box(0.372 - c * 0.003, 0.014, 0.372 - c * 0.003, 0), { ...dark, color: '#6f614e' }, { x: sx * 0.46, y: y + c * 0.136, z: sz * 0.46 }) }
    for (let f = 0; f < 4; f++) k.in({ y, ry: f * Math.PI / 2 }, () => {
      for (let i = 0; i < 4; i++) k.add(k.lathe([[0.042, 0], [0.032, 0.04], [0.032, 0.44], [0.046, 0.5]], 6), { ...granite, color: '#d8c6a6' }, { x: (i - 1.5) * 0.15, z: 0.56, y: 0.04 })
      k.add(k.box(0.6, 0.15, 0.16, 0.01), granite, { y: 0.54, z: 0.55 }); k.add(k.box(0.6, 0.05, 0.16, 0), granite, { z: 0.55 })
      for (let i = 0; i < 3; i++) k.add(k.box(0.085, 0.34, 0.01, 0), { color: '#FFB04c', emit: 0.75, anim: 'window' }, { x: (i - 1) * 0.15, y: 0.08, z: 0.482 })
      k.lamp(0, 0.2, 0.68, { color: '#FFB45a', power: 0.5, reach: 0.5 })
    })
    y += mid
    k.add(k.box(1.34, 0.05, 1.34, 0.012), granite, { y }); y += 0.05; k.add(k.box(1.22, 0.13, 1.22, 0.01), granite, { y }); y += 0.13
    k.add(k.box(1.44, 0.05, 1.44, 0.012), { ...granite, color: '#d8c6a6' }, { y }); y += 0.05
    for (let f = 0; f < 4; f++) k.in({ y, ry: f * Math.PI / 2 }, () => { for (let i = 0; i < 9; i++) k.add(k.box(0.045, 0.1, 0.045, 0), granite, { x: -0.62 + i * 0.155, z: 0.67 }); k.add(k.box(1.4, 0.03, 0.06, 0), { ...granite, color: '#d8c6a6' }, { y: 0.1, z: 0.67 }) })
    k.add(k.frustum(1.12, 1.12, 1.02, 1.02, 0.17), granite, { y }); y += 0.17
    // ---- floodlights at her feet, then the figure
    for (const [x, z, p] of [[-0.62, 0.62, 1], [0.62, 0.66, 0.95], [0.0, 0.78, 0.75], [-0.76, 0, 0.6], [0.76, 0, 0.55], [0, -0.74, 0.6]]) k.lamp(x, y + 0.02, z, { color: '#FFD49A', power: p, reach: 1.15 })
    k.in({ y, s: 1.03 }, () => liberty(k))
    // lights along the fort, washing the walls and the pedestal
    for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * 6.28319; k.lamp(Math.sin(a) * 1.92, 0.08, Math.cos(a) * 1.92, { color: '#FFA544', power: 0.75, reach: 0.55 }) }
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; k.lamp(Math.sin(a) * 1.22, 0.62, Math.cos(a) * 1.22, { color: '#FFB765', power: 1.0, reach: 0.75 }) }
  })

  // ---- park: bare winter trees, pines, lanterns along the promenade
  const green = (r0: number, r1: number, y: number, lo: number, hi: number) => (): [number, number, number, number] | null => {
    const a = k.rnd(6.283), r = k.rnd(r0, r1), x = Math.sin(a) * r, z = Math.cos(a) * r
    return (r > 2 && Math.abs(r - 2.42) < 0.09) || Math.cos(a - face) > 0.965 || k.noise(x * 1.9 + 3, z * 1.9) < -0.1 ? null : [x, z, y, k.rnd(lo, hi)]
  }
  k.foliage(180, green(1.95, 2.33, 0.11, 0.12, 0.26), { kinds: ['bush', 'bush', 'bush', 'tuft'] })
  k.foliage(150, green(2.48, 2.85, 0.1, 0.13, 0.3), { kinds: ['bush', 'bush', 'tree'] })
  k.foliage(58, green(1.3, 1.55, 0.6, 0.09, 0.17), { kinds: ['bush', 'bush', 'tuft'] })
  for (let i = 0; i < 7; i++) { const a = k.rnd(6.283), r = k.rnd(2.53, 2.74), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.cos(a - face) < 0.94) k.tree(i % 3 ? 'pine' : 'bare', x, z, k.rnd(0.26, 0.42), 0.1) }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + 0.1; k.lantern(Math.sin(a) * 2.5, Math.cos(a) * 2.5, { y: 0.11, h: 0.16, power: 0.45 }) }

  // ---- the city across the water
  const tower = (a: number, r: number, w: number, d: number, h: number, color: string, glow = 1) => k.in({ x: Math.sin(a) * r, y: 0.06, z: -Math.cos(a) * r, ry: -a }, () => {
    k.add(k.box(w, h, d, 0), { color, grain: 0.15, vary: 0.12 })
    const cols = Math.max(2, Math.round(w / 0.055)), rowsN = Math.floor(h / 0.075)
    for (const [part, col] of [[0, '#FFC477'], [1, '#FFE0AE'], [2, '#ffa95a']] as [number, string][]) {
      const q: P3[] = []
      for (let r2 = 0; r2 < rowsN; r2++) for (let c = 0; c < cols; c++) { if (k.rnd() > 0.2 * glow) continue; const x = -w / 2 + (w * (c + 0.5)) / cols, y = 0.035 + r2 * 0.075, s = 0.015, z = d / 2 + 0.004; q.push([x - s, y, z], [x + s, y, z], [x + s, y + 0.038, z], [x - s, y, z], [x + s, y + 0.038, z], [x - s, y + 0.038, z]) }
      if (q.length) k.add(k.soup(q), { color: col, emit: k.rnd(0.4, 0.75), anim: 'window' }); void part
    }
  })
  const walls = ['#5d6f86', '#74685f', '#4f6076', '#806f5e', '#66758a']
  for (let i = 0; i < 9; i++) { const a = -0.55 + i * 0.085 + k.rnd(-0.02, 0.02); tower(a, k.rnd(3.68, 3.95), k.rnd(0.14, 0.22), 0.16, k.rnd(0.35, 0.75) + (i === 5 ? 0.45 : 0), k.pick(walls)) }
  for (let i = 0; i < 22; i++) { const a = 0.36 + i * 0.045 + k.rnd(-0.015, 0.015), mid = Math.exp(-(((a - 0.8) / 0.32) ** 2)); tower(a, k.rnd(3.62, 4.02), k.rnd(0.13, 0.22), 0.17, k.rnd(0.35, 0.65) + mid * k.rnd(0.25, 0.75), k.pick(walls)) }
  k.in({ x: Math.sin(0.62) * 3.72, y: 0.06, z: -Math.cos(0.62) * 3.72, ry: -0.62 }, () => { // the tallest tower, tapering, with its mast
    k.add(k.box(0.24, 0.3, 0.24, 0), '#7f93a8'); const b = 0.12, t = 0.085
    k.add(k.hull([[-b, 0.3, -b], [b, 0.3, -b], [b, 0.3, b], [-b, 0.3, b], [0, 1.55, t * 1.4], [t * 1.4, 1.55, 0], [0, 1.55, -t * 1.4], [-t * 1.4, 1.55, 0]]), { color: '#6d8aa8', metal: 0.5, grain: 0.05 }); k.add(k.cyl(0.004, 0.012, 0.4, 5), '#9db0c2', { y: 1.55 })
    k.add(k.sphere(0.018, 6, 4), { color: '#ff6a4a', emit: 0.9, anim: 'beacon' }, { y: 1.93 })
    for (let r = 0; r < 16; r++) for (let c = 0; c < 3; c++) if (k.rnd() < 0.6) k.window((c - 1) * 0.07 * (1 - r / 17), 0.33 + r * 0.066, 0.11, 0.024, 0.032, { color: k.pick(['#FFC477', '#FFE7C0']), emit: k.rnd(0.4, 0.8) })
  })
  for (const a of [-0.45, -0.15, 0.4, 0.62, 0.85, 1.1, 1.3]) k.lamp(Math.sin(a) * 3.42, 0.2, -Math.cos(a) * 3.42, { color: '#FFA64c', power: 0.6, reach: 0.6 })

  // ---- a harbour ferry, orange as the real ones, and its wake light
  k.in({ x: -2.55, y: 0.03, z: 2.35, ry: 0.75, s: 1.1 }, () => {
    k.add(k.hull([[-0.3, 0, -0.08], [0.3, 0, -0.08], [0.3, 0, 0.08], [-0.3, 0, 0.08], [-0.36, 0.09, -0.1], [0.36, 0.09, -0.1], [0.36, 0.09, 0.1], [-0.36, 0.09, 0.1]]), '#27384a')
    k.add(k.box(0.62, 0.075, 0.19, 0.01), '#d9762c', { y: 0.09 }); k.add(k.box(0.5, 0.06, 0.16, 0.01), '#df8434', { y: 0.165 }); for (const s of [-1, 1]) k.add(k.box(0.07, 0.05, 0.1, 0), '#d8cdb8', { x: s * 0.18, y: 0.225 })
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.window(-0.24 + i * 0.06, 0.112, s * 0.086, 0.036, 0.03, { color: '#FFD08A', emit: 0.8, ry: s > 0 ? 0 : Math.PI })
    for (const s of [-1, 1]) k.lamp(0, 0.14, s * 0.24, { power: 0.45, reach: 0.4 })
  })
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.1, 0.1, Math.sin(a) * 4.1, k.rnd(0.6, 1.05), 0.17) }
  for (let i = 0; i < 6; i++) k.mist(k.rnd(-0.6, 3), k.rnd(0.25, 0.5), -3.2, k.rnd(0.5, 0.8), 0.12)
}
