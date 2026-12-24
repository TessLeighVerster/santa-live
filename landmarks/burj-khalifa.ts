import { type Kit, type P2, type P3, mix, smooth } from '../tools/kit.ts'

// Burj Khalifa, 828 m, from the south-east across the Burj Lake. Three wings round a core; one wing steps back at a time,
// so the 27 terraces climb the tower in a spiral. Width is exaggerated against height so that it reads on a phone.
export const meta = { viewFrom: 150, height: 6.4, radius: 4.5 }
export const bakeOptions = { fine: 0.24 }

const GLASS = { color: '#6385a6', grain: 0.1, metal: 0.22, vary: 0.05 }, STEEL = { color: '#b9cad8', grain: 0.05, metal: 0.25, vary: 0.05 }
const WARM = ['#FFC070', '#FFD9A0', '#FFB24A', '#FFE3B8'], COOL = ['#cfe6ff', '#e8f0ff']
const VX = Math.sin((150 * Math.PI) / 180), VZ = -Math.cos((150 * Math.PI) / 180) // towards the visitor
const LX = VX * 2.95, LZ = VZ * 2.95

/** One upright panel on the edge A-B of a plan (outside is to the left of the walk). */
const panel = (A: P2, B: P2, t0: number, t1: number, y0: number, y1: number, e = 0): P3[] => {
  const ux = B[0] - A[0], uz = B[1] - A[1], l = Math.hypot(ux, uz), nx = (-uz / l) * e, nz = (ux / l) * e
  const a: P2 = [A[0] + ux * t0 + nx, A[1] + uz * t0 + nz], b: P2 = [A[0] + ux * t1 + nx, A[1] + uz * t1 + nz]
  return [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]
}

export function build(k: Kit) {
  const lake = (x: number, z: number) => { const u = (x - LX) * VX + (z - LZ) * VZ, v = (x - LX) * VZ - (z - LZ) * VX; return Math.hypot(u / 1.35, v / 2.6) + 0.09 * Math.sin(v * 2.2) }
  const height = (x: number, z: number) => 0.14 - 0.36 * smooth(1.06, 0.92, lake(x, z)) + 0.012 * k.noise(x * 2, z * 2)
  k.island({ radius: 4.5, rings: 27, height, grain: 0.5, moss: 0, color: (x, z, y) => {
    const l = lake(x, z), park = smooth(0.1, 0.35, k.noise(x * 1.1 + 5, z * 1.1))
    const c = l < 1.2 ? '#a08a6c' : mix('#8f7a5c', '#3f6238', park)
    return mix(c, '#14252c', 0.9 * smooth(3.8, 4.45, Math.hypot(x, z)))
  } })
  // the lake: rings from its middle out to its own shoreline, clipped at the rim of the island
  const wet: P3[] = [], edge = (t: number) => { const c = Math.cos(t), s = Math.sin(t); let q = 0.2; while (q < 3.2) { const x = LX + VX * c * q + VZ * s * q, z = LZ + VZ * c * q - VX * s * q; if (lake(x, z) > 1.04 || Math.hypot(x, z) > 4.42) break; q += 0.03 } return q }
  const spot = (t: number, f: number, q: number): P3 => { const x = LX + (VX * Math.cos(t) + VZ * Math.sin(t)) * q * f, z = LZ + (VZ * Math.cos(t) - VX * Math.sin(t)) * q * f; return [x, 0.05 - 0.11 * smooth(3.85, 4.42, Math.hypot(x, z)), z] }
  for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.28319, n = ((i + 1) / 40) * 6.28319, p = edge(t), q = edge(n); for (const [a, b] of [[0, 0.4], [0.4, 0.75], [0.75, 0.9], [0.9, 1]]) wet.push(spot(t, a, p), spot(t, b, p), spot(n, b, q), spot(t, a, p), spot(n, b, q), spot(n, a, q)) }
  k.water(k.soup(wet), { color: '#0c4461', foam: 0 })
  for (let i = 0; i < 64; i++) { const t = (i / 64) * 6.28319, n = ((i + 1) / 64) * 6.28319, p = edge(t), q = edge(n), A = spot(t, 1, p), B = spot(n, 1, q); if (Math.hypot(A[0], A[2]) > 4.15 || Math.hypot(B[0], B[2]) > 4.15) continue; const L = Math.hypot(B[0] - A[0], B[2] - A[2]); k.add(k.box(L + 0.02, 0.17, 0.07, 0), { color: '#b89a70', grain: 0.6 }, { x: (A[0] + B[0]) / 2, y: 0.01, z: (A[2] + B[2]) / 2, ry: -Math.atan2(B[2] - A[2], B[0] - A[0]) }) }
  // the water mirrors the four strongest lamps: three far below the ground take those places, so that the lake stays blue
  for (let i = 0; i < 3; i++) k.lamp(0, -60, 0, { power: 0.3, reach: 12 })
  // the tower and the shore lights broken up on the ripples
  for (let i = 0; i < 74; i++) { const u = k.rnd(1.75, 3.95), v = (k.rnd() < 0.7 ? k.rnd(-0.75, 0.75) : k.rnd(-2.1, 2.1)) * (1.1 - u * 0.1), w = k.rnd(0.05, 0.2), d = k.rnd(0.008, 0.02), P = (a: number, b: number): P3 => [VX * a - VZ * b, 0.056, VZ * a + VX * b]; if (lake(...([P(u, v)[0], P(u, v)[2]] as P2)) > 0.9) continue; k.add(k.soup([P(u, v), P(u + d, v), P(u + d, v + w), P(u, v), P(u + d, v + w), P(u, v + w)]), { color: k.pick(['#e09a4c', '#f0b56a', '#8fb4d8']), emit: k.rnd(0.09, 0.2) * smooth(4.6, 2, u), anim: 'twinkle' }) }

  tower(k)
  fountain(k)

  // ---------- the smaller towers of downtown, for scale
  const block = (x: number, z: number, w: number, d: number, h: number, kind: number) => k.in({ x, y: 0.1, z, ry: k.rnd(-0.5, 0.5) }, () => {
    const col = k.pick(['#7d8b99', '#9a8a76', '#6f8494', '#a89a86']), n = Math.floor(h / 0.085)
    if (kind === 1) k.add(k.cyl(w * 0.5, w * 0.52, h, 12), { color: col, grain: 0.15, metal: 0.35 })
    else { k.add(k.box(w, h, d, 0), { color: col, grain: 0.15, metal: 0.35 }); if (kind === 2) k.add(k.frustum(w, d, w * 0.2, d * 0.2, 0.22), { color: col, metal: 0.4 }, { y: h }); if (kind === 3) { k.add(k.box(w * 0.6, h * 0.22, d * 0.6, 0), { color: col, metal: 0.35 }, { y: h }); k.add(k.cyl(0.004, 0.012, 0.35, 4), STEEL, { y: h * 1.22 }); for (const s of [-1, 1]) k.lamp(s * w * 0.3, h + 0.05, d * 0.5 * s, { power: 0.8, reach: 0.3, color: '#ffd9a0' }) } }
    for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) for (let j = 0; j < 3; j++) if (k.rnd() < 0.3) {
      const a = kind === 1 ? (s + j / 3) * 1.5708 : (s * Math.PI) / 2, D = kind === 1 ? w * 0.5 : (s % 2 ? w : d) / 2, W = s % 2 ? d : w, y = 0.05 + i * 0.085
      k.in({ ry: a }, () => k.add(k.soup(panel([-0.5, 0], [0.5, 0], 0, 1, 0, 1)), { color: k.pick(k.rnd() < 0.75 ? WARM : COOL), emit: k.rnd(0.2, 0.6), anim: 'window', vary: 0.1 }, { x: kind === 1 ? 0 : (j - 1) * W * 0.3, y, z: D + 0.012, sx: W * 0.2, sy: 0.034 }))
    }
    k.lamp(0, 0.12, (kind === 1 ? w / 2 : d / 2) + 0.25, { power: 0.9, reach: 0.5, color: '#ffc27a' })
  })
  // positions given as (to the right, away from the visitor)
  const at = (r: number, b: number): P2 => [-VZ * -r + -VX * b, -VX * r - VZ * b]
  for (const [r, b, w, d, h, kd] of [[-2.1, 1.0, 0.42, 0.34, 1.75, 3], [-2.85, 0.35, 0.36, 0.36, 1.15, 0], [-1.45, 2.4, 0.4, 0.4, 1.35, 2], [2.0, 1.3, 0.4, 0.36, 1.5, 1], [2.75, 0.4, 0.42, 0.32, 1.05, 2], [1.35, 2.55, 0.36, 0.36, 1.7, 0], [3.05, 1.6, 0.34, 0.34, 0.8, 3], [-2.8, 1.9, 0.36, 0.4, 0.9, 1], [0.1, 3.2, 0.44, 0.34, 1.0, 0]]) { const [x, z] = at(r, b); block(x, z, w, d, h, kd) }

  // ---------- low sand-coloured arcades by the water, palms and lanterns along the shore
  for (const [r, b, n] of [[-1.75, -0.95, 5], [1.9, -0.8, 4]]) { const [x, z] = at(r, b); k.in({ x, y: 0.12, z, ry: Math.PI - (150 * Math.PI) / 180 + (r < 0 ? 0.3 : -0.35) }, () => {
    const L = n * 0.2
    k.add(k.arcade(L, 0.24, 0.05, n, 0.12, 0.18), { color: '#c09a68', grain: 0.5 }, { z: 0.14 }); k.add(k.box(L, 0.24, 0.2, 0), { color: '#a8845a', grain: 0.5 }, { z: 0 }); k.add(k.box(L * 0.5, 0.14, 0.18, 0), { color: '#c09a68', grain: 0.5 }, { y: 0.24 })
    for (let i = 0; i < n; i++) k.add(k.soup(panel([-0.05, 0], [0.05, 0], 0, 1, 0, 0.13)), { color: '#FFB24A', emit: 0.5, anim: 'window' }, { x: -L / 2 + 0.2 * (i + 0.5), y: 0.01, z: 0.108 })
    for (const s of [-1, 1]) { k.add(k.box(0.12, 0.42, 0.12, 0), { color: '#b58f60', grain: 0.5 }, { x: s * (L / 2 - 0.02) }); k.add(k.dome(0.06, 1.1, 8), { color: '#8fa39a', grain: 0.3 }, { x: s * (L / 2 - 0.02), y: 0.42 }) }
    k.lamp(-L * 0.25, 0.1, 0.36, { power: 0.9, reach: 0.5 }); k.lamp(L * 0.25, 0.1, 0.36, { power: 0.9, reach: 0.5 })
  }) }
  for (let i = 0; i < 17; i++) {
    const v = -2.55 + i * 0.32, x = LX - VX * 1.52 + VZ * v, z = LZ - VZ * 1.52 - VX * v
    if (Math.hypot(x, z) > 4 || lake(x, z) < 1.04) continue
    if (i % 2) palm(k, x, z, k.rnd(0.24, 0.32), 0.12); else k.lantern(x, z, { y: 0.12, h: 0.16, power: 0.55 })
  }
  for (let i = 0; i < 9; i++) { const a = k.rnd(6.283), r = k.rnd(1.75, 3.6), x = Math.cos(a) * r, z = Math.sin(a) * r; if (lake(x, z) > 1.15) palm(k, x, z, k.rnd(0.2, 0.3), 0.12) }
  // watered gardens between the towers and along the promenade
  k.foliage(150, () => { const a = k.rnd(6.283), q = k.rnd(1.4, 3.9), x = Math.cos(a) * q, z = Math.sin(a) * q; return lake(x, z) < 1.16 || k.noise(x * 1.1 + 5, z * 1.1) < 0.02 ? null : [x, z, 0.12, k.rnd(0.1, 0.2)] }, { kinds: ['bush', 'flower', 'tree', 'tuft'], leaf: ['#3f7a3e', '#4a8244', '#5d8a42'], blossom: ['#d8468a', '#e8b04a', '#e9e2d4'] })
  // two small wooden boats with a lantern
  for (const [r, b, t] of [[-0.95, -3.45, 0.5], [1.25, -3.3, -0.6]]) { const [x, z] = at(r, b); k.in({ x, y: 0.03, z, ry: t }, () => {
    const wood = { color: '#7a4a2a', grain: 0.5, anim: 'bobbing' as const }
    k.add(k.hull([[-0.14, 0, 0], [0.14, 0, 0], [-0.24, 0.07, 0], [0.24, 0.08, 0], [-0.1, 0.05, 0.07], [0.12, 0.05, 0.07], [-0.1, 0.05, -0.07], [0.12, 0.05, -0.07]]), wood)
    k.add(k.box(0.2, 0.012, 0.12, 0), { color: '#c9a06a', anim: 'bobbing' }, { y: 0.15 }); for (const s of [-1, 1]) k.add(k.box(0.01, 0.1, 0.1, 0), wood, { x: s * 0.09, y: 0.05 })
    k.add(k.box(0.03, 0.035, 0.03, 0), { color: '#FFB24A', emit: 0.9, anim: 'bobbing' }, { y: 0.11 }); k.lamp(0, 0.13, 0, { power: 0.45, reach: 0.4 })
  }) }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + k.rnd(0.2); k.mist(Math.cos(a) * 4.15, 0.1, Math.sin(a) * 4.15, k.rnd(0.6, 1.05), 0.24) }
}

function tower(k: Kit) {
  const H = 6.4, STEPS = 27, h = (n: number) => H * (0.1 + 0.62 * Math.pow(n / (STEPS - 1), 0.93)), R = (j: number) => 0.26 + 0.8 * Math.pow(1 - j / 9, 1.45), W = (j: number) => 0.4 - j * 0.02
  k.in({ y: 0.13, ry: 0.42 }, () => {
    // entrance ring and podium
    k.add(k.cyl(1.25, 1.3, 0.05, 28), { color: '#a99a84', grain: 0.4 })
    // core: a six-sided shaft that outlives the wings
    const hex = (r: number): P2[] => Array.from({ length: 7 }, (_, i): P2 => [Math.sin(i * 1.0472) * r, Math.cos(i * 1.0472) * r])
    const shaft = (o: P2[], ys: number[], m: typeof GLASS) => { for (let e = 0; e < o.length - 1; e++) for (let i = 0; i < ys.length - 1; i++) k.add(k.soup(panel(o[e], o[e + 1], 0, 1, ys[i], ys[i + 1])), m) }
    shaft(hex(0.215).map(([a, b]) => [a, b]), [0, 1.5, 3, 4.2, h(26) + 0.1], GLASS)
    for (let w = 0; w < 3; w++) k.in({ ry: (w * Math.PI * 2) / 3 }, () => {
      for (let j = 0; j < 9; j++) {
        const y0 = j ? h(3 * (j - 1) + w) : 0, y1 = h(3 * j + w), r = R(j), b = W(j) / 2, o: P2[] = [[-b, 0.1], [-b, r - b]]
        for (let i = 1; i <= 5; i++) { const a = Math.PI * (i / 5); o.push([-Math.cos(a) * b, r - b + Math.sin(a) * b]) }
        o.push([b, 0.1])
        const mid = y1 - y0 > 0.75 ? [y0, (y0 + y1) / 2, y1] : [y0, y1]
        shaft(o, mid, GLASS)
        // terrace floor
        const cap: P3[] = []; for (let i = 1; i < o.length - 1; i++) cap.push([0, y1, 0.1], [o[i][0], y1, o[i][1]], [o[i + 1][0], y1, o[i + 1][1]]); k.add(k.soup(cap), { color: '#8f9aa2', grain: 0.2, metal: 0.2 })
        // bright steel fins that run up every edge, and a rim at each terrace
        for (let e = 0; e < o.length - 1; e++) {
          const len = Math.hypot(o[e + 1][0] - o[e][0], o[e + 1][1] - o[e][1]), m = e === 0 || e === o.length - 2 ? Math.max(2, Math.round(len / 0.13)) : 1
          for (let i = 0; i < m; i++) { const t = (i + (m > 1 ? 0.5 : 0)) / m, d = 0.011 / len; k.add(k.soup(panel(o[e], o[e + 1], Math.max(0, t - d), t + d, y0, y1 + 0.02, 0.008)), STEEL) }
          k.add(k.soup(panel(o[e], o[e + 1], 0, 1, y1 - 0.012, y1 + 0.02, 0.009)), { color: '#e2ac68', emit: 0.17, vary: 0.1 })
          // lit rooms
          for (let y = y0 + 0.05; y < y1 - 0.05; y += 0.072) for (let i = 0; i < m; i++) if (k.rnd() < 0.22) {
            const c = m > 1 ? (i + k.rnd(0.9, 1.1)) / m : 0.5, half = (m > 1 ? 0.036 : 0.032) / len; if (c + half > 1) continue
            k.add(k.soup(panel(o[e], o[e + 1], c - half, c + half, y, y + 0.024, 0.006)), { color: k.pick(k.rnd() < 0.72 ? WARM : COOL), emit: k.rnd(0.2, 0.62), anim: 'window', vary: 0.12 })
          }
        }
        // the lamp on the terrace washes the wall above it: this draws the spiral
        k.lamp(0, y1 + 0.04, R(j + 1) + 0.085, { power: 3.2, reach: 0.46, color: '#ffdcae' })
        k.add(k.box(0.05, 0.02, 0.02, 0), { color: '#FFD9A0', emit: 0.95 }, { y: y1, z: R(j + 1) + 0.06 })
      }
    })
    // above the last terrace: stepped tubes, then the spire
    const top = h(26)
    k.add(k.lathe([[0.17, top - 0.1], [0.16, top + 0.12], [0.155, top + 0.26], [0.115, top + 0.27], [0.11, top + 0.5], [0.105, top + 0.66], [0.07, top + 0.67], [0.064, top + 0.95], [0.04, top + 0.97], [0.032, H - 0.35], [0.014, H - 0.33], [0.005, H]], 12), { ...STEEL, color: '#a9bccb' })
    for (const [y, r] of [[top + 0.27, 0.14], [top + 0.67, 0.09]]) k.ring(3, r + 0.035, () => k.lamp(0, y + 0.02, 0.02, { power: 0.9, reach: 0.34, color: '#ffd9a0' }))
    k.add(k.sphere(0.022, 6, 5), { color: '#ff5a48', emit: 0.9, anim: 'beacon' }, { y: H - 0.35 })
    // floodlights at the foot, in the bays between the wings
    k.ring(3, 0.8, () => k.lamp(0, 0.1, 0, { power: 2.6, reach: 0.8, color: '#ffbd70' }), Math.PI / 3, Math.PI / 3 + Math.PI * 2)
    k.ring(3, 1.4, () => k.lamp(0, 0.12, 0, { power: 2.0, reach: 0.75, color: '#ffbd70' }))
  })
}

/** Jets on the lake: a swaying arc with one tall plume. */
function fountain(k: Kit) {
  for (let i = 0; i < 15; i++) {
    const v = (i - 7) * 0.19, u = 0.1 - 0.1 * Math.cos(v * 1.4) + 0.12 * v * v, x = LX + VX * (u - 0.25) + VZ * v, z = LZ + VZ * (u - 0.25) - VX * v
    const t = i === 7 ? 1.5 : 0.45 + 0.42 * Math.abs(Math.cos(i * 0.9))
    k.in({ x, y: 0.05, z, ry: -k.rnd(0.2, 0.5) }, () => {
      for (const [tilt, f] of i === 7 ? [[0, 1]] : [[0, 1], [0.32, 0.62], [-0.32, 0.62]]) {
        const l = t * f, bend = tilt * l * 0.9, tube = (a: number, b: number, r0: number, r1: number): P3[] => { const c = (u: number): P3 => [bend * u * (0.6 + 0.7 * u), l * (1.25 * u - 0.25 * u * u), 0], A = c(a), B = c(b), o: P3[] = []; for (let q = 0; q < 3; q++) { const m = q * 2.094, n = m + 2.094, P = (C: P3, r: number, w: number): P3 => [C[0] + Math.sin(w) * r, C[1], C[2] + Math.cos(w) * r]; o.push(P(A, r0, m), P(A, r0, n), P(B, r1, n), P(A, r0, m), P(B, r1, n), P(B, r1, m)) } return o }
        const big = i === 7 ? 1.7 : 1
        k.add(k.soup(tube(0, 0.45, 0.006, 0.013 * big)), { color: '#ffd9a0', emit: 0.34, anim: 'flicker' }); k.add(k.soup(tube(0.45, 0.8, 0.013 * big, 0.016 * big)), { color: '#e9d9bd', emit: 0.2, anim: 'flicker' }); k.add(k.soup(tube(0.8, 1, 0.016 * big, 0.002)), { color: '#bccbd6', emit: 0.12, anim: 'flicker' })
      }
    })
    k.mist(x, t * 0.85, z, i === 7 ? 0.42 : 0.24, 0.34, '#ffe9c8'); if (i % 2 === 1) k.mist(x, 0.16, z, 0.3, 0.3, '#ffd7a0')
    if (i % 3 === 1) k.lamp(x, 0.12, z, { power: 0.9, reach: 0.5, color: '#ffdca8' })
  }
}

/** A light date palm: soft shared normals, so that it costs few points. */
function palm(k: Kit, x: number, z: number, s: number, y: number) {
  k.in({ x, y, z, ry: k.rnd(6.28), s }, () => {
    const L = k.rnd(0.05, 0.25), h = k.rnd(1.35, 1.65), N = 9
    k.add(k.tube([[0, 0, 0], [L * 0.25, h * 0.5, 0], [L, h, 0]], 0.05, 4, true, 3), { color: '#6b553e', grain: 0.9 })
    const p: P3[] = [], n: P3[] = []
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + k.rnd(0.35), d = k.rnd(0.55, 0.78), up = i % 2 ? 0.42 : 0.12, c = Math.cos(a), t = Math.sin(a)
      const mid = (u: number): P3 => [L + c * d * u, h + up * Math.sin(u * 2.3) - 0.6 * u * u * d, t * d * u], side = (u: number, e: number): P3 => { const m = mid(u), w = 0.1 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.86 * u)); return [m[0] - t * w * e, m[1] - w * 0.55, m[2] + c * w * e] }
      for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { const u = j / 3, v = (j + 1) / 3; p.push(mid(u), mid(v), side(v, e), mid(u), side(v, e), side(u, e)); for (let q = 0; q < 6; q++) n.push([c * 0.35 - t * e * 0.4, 0.8, t * 0.35 + c * e * 0.4]) }
    }
    const g = k.soup(p), q = g.getAttribute('normal'); n.forEach((v, i) => q.setXYZ(i, ...v))
    k.add(g, { color: k.pick(['#3f7a3e', '#34692f', '#4a8244']), grain: 0.2, anim: 'sway' })
  })
}
