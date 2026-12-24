import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Geo, Kit, M, P2, P3 } from '../tools/kit.ts'
// A Kraków szopka: a small palace of coloured foil. Two spires after St Mary's, one taller; a golden dome after Wawel; folk dancers below, a quiet nativity on the middle stage.
export const meta = { r: 0.86, h: 1.32, hot: [{ id: 'dome', label: 'Golden dome', p: [0, 0.9, 0], r: 0.16 }, { id: 'spire', label: 'The taller spire', p: [-0.33, 0.95, 0], r: 0.14 }, { id: 'dancers', label: 'Folk dancers', p: [0, 0.1, 0.24], r: 0.3 }] }
const RUBY = '#dc1f3c', GREEN = '#0f9f5c', BLUE = '#1c55dc', VIOLET = '#7b2fc4', GOLD = '#f4b52e', PINK = '#e23a98', AQUA = '#18a9c4', SILVER = '#cfd8e2'
const lat = (p: P2[], seg = 8): Geo => { const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), seg); g.deleteAttribute('uv'); return g }
/** Straight-sided turned shape with sharp facets, for folded foil. */
const facet = (p: P2[], seg = 8): Geo => { const g = lat(p, seg).toNonIndexed(); g.computeVertexNormals(); return g }
const rod = (a: P3, b: P3, r0: number, r1 = r0, seg = 5): Geo => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg, 1, true); g.deleteAttribute('uv'); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2) }
const gem = (r: number): Geo => { const g = mergeVertices(new THREE.OctahedronGeometry(r, 0).deleteAttribute('uv').deleteAttribute('normal')); g.computeVertexNormals(); return g }
const flat = (pts: P2[]): Geo => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))); g.deleteAttribute('uv'); return g }
const foil = (color: string): M => ({ color, metal: 0.78, grain: 0.32, vary: 0.1 })
const LIT = ['#ff5a4a', '#ffc24a', '#4fb4ff', '#5fe08a', '#ff7ac4', '#ffb03a']
/** Everything added inside fn moves together: without this each part of a person would sway on its own. */
const asOne = (k: Kit, fn: () => void) => { const n = k.tris.length; fn(); const ph = k.rnd(); for (let i = n; i < k.tris.length; i++) { const t = k.tris[i]; t.phase = ph; if (t.emit < 0.05) t.anim = 6 } }
export function build(k: Kit) {
  const both = (fn: (s: number) => void) => { fn(-1); fn(1) }
  /** A raised diamond of foil: four small facets. */
  const stud = (x: number, y: number, z: number, w: number, h: number, c: string, d = 0.35) => { const e = Math.min(w, h) * d, a: P3 = [x, y - h / 2, z], b: P3 = [x + w / 2, y, z], t: P3 = [x, y + h / 2, z], l: P3 = [x - w / 2, y, z], m: P3 = [x, y, z + e]; k.add(k.soup([a, b, m, b, t, m, t, l, m, l, a, m]), foil(c)) }
  const row = (x0: number, x1: number, y: number, z: number, n: number, cs: string[], h?: number) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) stud(x0 + w * (i + 0.5), y, z, w * 0.96, h ?? w * 0.96, cs[Math.min(i, n - 1 - i) % cs.length]) }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => k.add(k.box(w, h, d, 0), foil(c), { x, y, z })
  /** Pointed window of coloured cellophane in a gold frame. */
  const win = (x: number, y: number, z: number, w: number, h: number, c: string, e = 0.5) => { k.add(flat(k.archPoints(x, y - w * 0.12, w * 1.36, h + w * 0.42, 6, 0.55)), foil(GOLD), { z }); k.add(flat(k.archPoints(x, y, w, h, 6, 0.55)), { color: c, emit: e, vary: 0.05 }, { z: z + 0.002 }); k.add(k.box(w * 0.09, h * 0.94, 0.003, 0), foil(GOLD), { x, y, z: z + 0.003 }) }
  const rosette = (x: number, y: number, z: number, r: number, n: number, a: string, b: string, core = '#ffc24a') => { const A: P3[] = [], B: P3[] = []; for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832, u = ((i + 0.5) / n) * 6.2832, v = ((i + 1) / n) * 6.2832, P = (q: number, R: number, Z: number): P3 => [x + Math.sin(q) * R, y + Math.cos(q) * R, z + Z]; (i % 2 ? A : B).push([x, y, z + r * 0.1], P(v, r * 0.62, 0.001), P(u, r, r * 0.14), [x, y, z + r * 0.1], P(u, r, r * 0.14), P(t, r * 0.62, 0.001)) } k.add(k.soup(A), foil(a)); k.add(k.soup(B), foil(b)); k.add(gem(r * 0.22), { color: core, emit: 0.7 }, { x, y, z: z + r * 0.16 }) }
  const lamp = (x: number, y: number, z: number, p: number, reach: number, color = '#ffc070') => k.lamp(x, y, z, { color, power: p, reach })

  // the stone step
  const ST = { color: '#a79d90', grain: 0.55, vary: 0.05 }; k.add(k.box(1.36, 0.05, 0.74, 0), ST, { z: 0.06 }); k.add(k.box(1.2, 0.05, 0.62, 0.01), { ...ST, color: '#b3a897' }, { y: 0.05, z: 0.04 })
  const Y = 0.1, F = 0.14 // foil palace starts here; its front face
  // ---- ground storey: arcade of lit arches between ruby and sapphire piers
  box(0, Y, -0.04, 0.94, 0.27, 0.36, RUBY); box(0, Y, 0.0, 0.97, 0.03, 0.4, GOLD); box(0, Y + 0.252, 0.0, 0.98, 0.022, 0.4, GOLD); box(0, Y + 0.274, -0.02, 0.92, 0.012, 0.36, VIOLET)
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.115; win(x, Y + 0.045, F + 0.002, 0.064, i === 2 ? 0.17 : 0.15, ['#ff5a4a', '#4fb4ff', '#ffc24a', '#4fb4ff', '#ff5a4a'][i]) }
  for (let i = 0; i < 6; i++) { box((i - 2.5) * 0.115, Y + 0.03, F + 0.004, 0.016, 0.18, 0.012, i % 2 ? GREEN : BLUE); stud((i - 2.5) * 0.115, Y + 0.216, F + 0.006, 0.032, 0.04, GOLD) } row(-0.33, 0.33, Y + 0.263, F + 0.062, 15, [PINK, GOLD, AQUA], 0.02)
  // ---- the side towers, square below
  both(s => k.in({ x: s * 0.335 }, () => {
    const a = s < 0 ? BLUE : BLUE; box(0, Y, 0.01, 0.23, 0.27, 0.3, a); box(0, Y + 0.25, 0.01, 0.25, 0.026, 0.32, GOLD); box(0, Y + 0.276, 0, 0.2, 0.3, 0.26, GREEN); box(0, Y + 0.41, 0, 0.215, 0.014, 0.275, GOLD); box(0, Y + 0.572, 0, 0.226, 0.024, 0.286, GOLD)
    win(0, Y + 0.05, 0.162, 0.082, 0.16, '#ffc24a', 0.55); for (const e of [-1, 1]) { for (let i = 0; i < 6; i++) stud(e * 0.088, Y + 0.052 + i * 0.034, 0.162, 0.03, 0.032, [RUBY, GOLD, PINK][i % 3]); for (let i = 0; i < 4; i++) stud(e * 0.08, Y + 0.3 + i * 0.03, 0.132, 0.026, 0.028, [VIOLET, GOLD][i % 2]); for (let i = 0; i < 4; i++) stud(e * 0.08, Y + 0.446 + i * 0.032, 0.132, 0.026, 0.03, [RUBY, AQUA][i % 2]) }
    row(-0.115, 0.115, Y + 0.263, 0.172, 7, [RUBY, SILVER], 0.022); win(0, Y + 0.292, 0.132, 0.06, 0.1, '#ff7ac4'); rosette(0, Y + 0.496, 0.132, 0.062, 12, RUBY, GOLD, '#ffd06a'); row(-0.105, 0.105, Y + 0.584, 0.145, 6, [PINK, AQUA, GOLD], 0.02)
    // outer face, seen when the camera drifts
    k.in({ x: s * 0.1005, ry: s * Math.PI / 2 }, () => { win(0, Y + 0.3, 0.002, 0.07, 0.1, '#4fb4ff'); rosette(0, Y + 0.496, 0.002, 0.055, 10, VIOLET, GOLD) })
    // eight-sided stage and spire with its ring of turrets and gold crown
    const tall = s < 0, y0 = Y + 0.596, h1 = tall ? 0.17 : 0.13, R = 0.088
    for (const [x, z] of [[-0.09, 0.115], [0.09, 0.115], [-0.09, -0.115], [0.09, -0.115]]) { k.add(facet([[0.017, 0], [0.017, 0.05], [0.023, 0.052], [0, 0.125]], 5), foil(PINK), { x, y: y0, z }); k.add(gem(0.0085), foil(GOLD), { x, y: y0 + 0.13, z }) }
    k.add(facet([[R, 0], [R, h1], [R + 0.014, h1 + 0.005], [R + 0.014, h1 + 0.02], [R - 0.006, h1 + 0.024]], 8), foil(tall ? RUBY : VIOLET), { y: y0, ry: Math.PI / 8 }); k.ring(8, R * 0.935, i => { if (i > 1 && i < 7) return; win(0, y0 + 0.022, 0, 0.034, h1 - 0.055, i ? '#5fe08a' : '#ffc24a', 0.6); stud(0, y0 + h1 + 0.012, 0.016, 0.05, 0.018, GOLD) })
    const y1 = y0 + h1 + 0.022, sh = tall ? 0.375 : 0.33
    k.add(facet([[0.082, 0], [0.036, sh * 0.42], [0.03, sh * 0.44], [0.0, sh]], 8), foil(tall ? '#1746c0' : '#0d8a62'), { y: y1, ry: Math.PI / 8 }); k.ring(8, 0.0925, i => { const c = [GOLD, RUBY][i % 2]; k.add(facet([[0.013, 0], [0.013, 0.04], [0.018, 0.042], [0, 0.112]], 4), foil(c), { y: y1 - 0.01 }) })
    k.ring(8, 0.056, i => { if (i > 1 && i < 7) return; stud(0, y1 + sh * 0.27, 0.002, 0.024, 0.05, i % 2 ? GOLD : PINK) }); k.in({ y: y1 + sh * 0.42 }, () => { k.add(facet([[0.036, 0], [0.047, 0.012], [0.05, 0.026], [0.04, 0.024]], 10), foil(GOLD)); k.ring(8, 0.047, i => { k.add(facet([[0.0075, 0], [0, 0.028]], 4), foil(GOLD), { y: 0.022 }); if (i % 2 === 0) k.add(gem(0.006), { color: RUBY, metal: 0.7 }, { y: 0.014, z: 0.004 }) }) })
    k.add(k.sphere(0.0125, 7, 5), foil(GOLD), { y: y1 + sh - 0.014 }); k.add(rod([0, y1 + sh, 0], [0, y1 + sh + 0.045, 0], 0.0028, 0.001, 4), foil(GOLD)); lamp(0, y1 + 0.03, 0.24, 1.1, 0.27, '#ffd3a0')
  }))

  // ---- middle storey: the open stage
  const S0 = Y + 0.286, SH = 0.27, W = 0.44
  k.add(k.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, SH], [-W / 2, SH]], 0.05, [k.archPoints(0, 0.02, 0.27, 0.215, 8, 0.25)]), foil(VIOLET), { y: S0, z: 0.1 }); k.add(k.box(W, SH, 0.02, 0), { color: '#3f6fe0', grain: 0.12, vary: 0 }, { y: S0, z: -0.13 }); both(s => box(s * (W / 2 - 0.01), S0, -0.02, 0.02, SH, 0.22, VIOLET)); box(0, S0, 0.03, W + 0.02, 0.02, 0.24, GOLD); box(0, S0 + SH, 0.0, W + 0.03, 0.022, 0.3, GOLD)
  const ap = k.archPoints(0, 0.02, 0.285, 0.224, 12, 0.25).slice(2); ap.forEach(([x, y], i) => { stud(x, S0 + y, 0.127, 0.026, 0.026, [GOLD, RUBY, GOLD, AQUA][i % 4]) }); both(s => { for (let i = 0; i < 4; i++) stud(s * 0.142, S0 + 0.036 + i * 0.027, 0.127, 0.024, 0.026, [RUBY, GOLD][i % 2]); for (let i = 0; i < 6; i++) stud(s * 0.19, S0 + 0.045 + i * 0.039, 0.127, 0.036, 0.037, [GREEN, GOLD, PINK][i % 3]); stud(s * 0.143, S0 + 0.226, 0.127, 0.04, 0.05, BLUE) })
  for (let i = 0; i < 14; i++) k.add(gem(0.0055), { color: '#ffe6a0', emit: 0.9 }, { x: k.rnd(-0.12, 0.12), y: S0 + k.rnd(0.09, 0.21), z: -0.112 }); rosette(0, S0 + 0.185, -0.1, 0.035, 8, '#ffd76a', '#ffb93a', '#fff0b8')
  row(-0.23, 0.23, S0 + SH + 0.011, 0.152, 12, [GOLD, PINK, AQUA], 0.02)
  const quiet = (x: number, ry: number, robe: string, cloak: string) => k.in({ x, y: S0 + 0.02, z: 0.035, ry, s: 0.86 }, () => { k.add(lat([[0.034, 0], [0.03, 0.03], [0.024, 0.07], [0.009, 0.096]], 8), { color: robe, grain: 0.15 }); k.add(lat([[0.039, 0], [0.034, 0.035], [0.026, 0.078], [0.01, 0.1]], 8), { color: cloak, grain: 0.15 }, { z: -0.009 }); k.add(k.sphere(0.019, 8, 6), { color: '#e2b08c', grain: 0 }, { y: 0.092, z: 0.012 }); k.add(lat([[0.0235, 0], [0.018, 0.014], [0, 0.0245]], 8), { color: cloak, grain: 0.15 }, { y: 0.107, z: 0.006, rx: -0.45 }) })
  quiet(-0.064, 1.0, '#efe4dc', '#2f6fc4'); quiet(0.064, -1.0, '#c89a58', '#8a4a2c'); k.add(k.hull([[-0.02, 0.012, -0.01], [0.02, 0.012, -0.01], [-0.02, 0.012, 0.01], [0.02, 0.012, 0.01], [-0.03, 0.034, -0.017], [0.03, 0.034, -0.017], [-0.03, 0.034, 0.017], [0.03, 0.034, 0.017]]), { color: '#8a5c36', grain: 0.4 }, { y: S0 + 0.016, z: 0.055 }); k.add(k.sphere(0.017, 7, 5), { color: '#f6d060', emit: 0.18, grain: 0.3 }, { y: S0 + 0.03, z: 0.055, sx: 1.7, sy: 0.7 })
  lamp(0, S0 + 0.19, 0.02, 1.0, 0.17, '#ffd07a'); lamp(0, S0 + 0.12, 0.2, 0.5, 0.18, '#ffd59a')

  // ---- third storey: rose window under a stepped gable, then the golden dome on its drum
  const T0 = S0 + SH + 0.022; box(0, T0, -0.02, 0.36, 0.15, 0.22, RUBY); rosette(0, T0 + 0.075, 0.093, 0.066, 16, BLUE, GOLD); both(s => { win(s * 0.115, T0 + 0.022, 0.092, 0.042, 0.092, s > 0 ? '#5fe08a' : '#5fe08a'); for (let i = 0; i < 4; i++) stud(s * 0.164, T0 + 0.022 + i * 0.035, 0.092, 0.024, 0.033, [GOLD, AQUA][i % 2]); k.add(facet([[0.022, 0], [0.022, 0.07], [0.029, 0.073], [0, 0.17]], 6), foil(GREEN), { x: s * 0.185, y: T0, z: 0.07 }); k.add(gem(0.01), foil(GOLD), { x: s * 0.185, y: T0 + 0.175, z: 0.07 }) })
  box(0, T0 + 0.15, -0.02, 0.385, 0.018, 0.245, GOLD); row(-0.19, 0.19, T0 + 0.159, 0.104, 10, [RUBY, SILVER], 0.018)
  const D0 = T0 + 0.168; k.add(facet([[0.125, 0], [0.125, 0.06], [0.142, 0.065], [0.142, 0.078], [0.12, 0.082]], 12), foil(BLUE), { y: D0, z: -0.01 }); k.ring(12, 0.122, i => { if (i > 3 && i < 9) return; k.in({ y: D0, z: -0.01 * 0 }, () => win(0, 0.012, 0.002, 0.03, 0.036, LIT[(i + 1) % 6], 0.6)) }, 0.0)
  const ribs = 16, dome: P2[] = Array.from({ length: 8 }, (_, i): P2 => { const t = (i / 7) * 1.42; return [Math.cos(t) * 0.128 * (1 + 0.06 * Math.sin(t * 2)), Math.sin(t) * 0.15] }); k.add(facet(dome, ribs), { color: '#f7b62a', metal: 0.95, grain: 0.14, vary: 0 }, { y: D0 + 0.08, z: -0.01 }); for (let i = 0; i < ribs; i += 2) { const a = (i / ribs) * 6.2832; for (let j = 1; j < 6; j++) { const [r, y] = dome[j]; k.add(gem(0.0065), foil(j % 2 ? RUBY : '#fff0b8'), { x: Math.sin(a) * r * 1.01, y: D0 + 0.08 + y, z: -0.01 + Math.cos(a) * r * 1.01 }) } }
  k.in({ y: D0 + 0.226, z: -0.01 }, () => { k.add(facet([[0.03, 0], [0.026, 0.006], [0.024, 0.042], [0.032, 0.046], [0, 0.092]], 8), foil(GOLD)); for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.785; k.add(k.box(0.009, 0.026, 0.002, 0), { color: '#ffd27a', emit: 0.8 }, { x: Math.sin(a) * 0.0255, y: 0.011, z: Math.cos(a) * 0.0255, ry: a }) } k.add(k.sphere(0.0105, 7, 5), foil(GOLD), { y: 0.086 }); k.add(rod([0, 0.1, 0], [0, 0.135, 0], 0.0025, 0.001, 4), foil(GOLD)) })

  // little outer turrets on the ground storey
  both(s => { k.add(facet([[0.03, 0], [0.03, 0.12], [0.038, 0.125], [0.036, 0.14]], 8), foil(PINK), { x: s * 0.468, y: Y + 0.265, z: 0.09 }); k.add(facet([[0.032, 0], [0.041, 0.02], [0.034, 0.045], [0.014, 0.062], [0, 0.1]], 8), foil(GOLD), { x: s * 0.468, y: Y + 0.4, z: 0.09 }); win(s * 0.468, Y + 0.29, 0.122, 0.02, 0.055, '#ffc24a', 0.6) })

  // ---- folk dancers in striped trousers and flowered skirts, on the step
  const skin = { color: '#e6b48e', grain: 0, anim: 'people' } as const, m = (c: string): M => ({ color: c, grain: 0.1, vary: 0, anim: 'people' })
  const dancer = (x: number, z: number, ry: number, man: boolean, c: string, up: number) => asOne(k, () => k.in({ x, y: Y, z, ry, s: 1.02 }, () => {
    if (man) { both(s => { k.add(rod([s * 0.0155, 0.03, 0], [s * 0.0155, 0.078, 0], 0.0145, 0.0155, 6), m('#f3ece0')); for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.4; k.add(rod([s * 0.0155 + Math.sin(t) * 0.0138, 0.03, Math.cos(t) * 0.0138], [s * 0.0155 + Math.sin(t) * 0.0148, 0.076, Math.cos(t) * 0.0148], 0.0036, 0.0036, 3), m('#d42a35')) } k.add(rod([s * 0.0155, 0, 0], [s * 0.0155, 0.034, 0], 0.013, 0.0145, 6), m('#1c1a20')); k.add(gem(0.0125), m('#1c1a20'), { x: s * 0.0155, y: 0.006, z: 0.008, sz: 1.5, sy: 0.6 }) }); k.add(lat([[0.04, 0.05], [0.032, 0.082], [0.031, 0.114], [0.012, 0.13]], 9), m(c)); k.add(k.box(0.012, 0.05, 0.004, 0), m('#f3ece0'), { y: 0.072, z: 0.031 }); k.add(lat([[0.0335, 0], [0.0335, 0.007]], 9), m('#e8b43a'), { y: 0.076 }); k.add(k.box(0.041, 0.012, 0.041, 0), m('#d42a35'), { y: 0.166, ry: 0.785 }); k.add(k.box(0.043, 0.006, 0.043, 0), m('#1c1a20'), { y: 0.162, ry: 0.785 }); k.add(rod([0.018, 0.172, 0], [0.03, 0.212, -0.008], 0.002, 0.0055, 4), { color: '#1fa38a', metal: 0.4 }) }
    else { k.add(lat([[0.056, 0.016], [0.045, 0.045], [0.024, 0.078]], 11), m(c)); for (let i = 0; i < 9; i++) { const t = i * 0.698; k.add(gem(0.0058), m(['#f6c83a', '#ffffff', '#5fd08a'][i % 3]), { x: Math.sin(t) * 0.049, y: 0.034 + (i % 2) * 0.013, z: Math.cos(t) * 0.049 * (1 - (i % 2) * 0.1) }) } k.add(k.box(0.034, 0.045, 0.004, 0), m('#f6efe4'), { y: 0.026, z: 0.047, rx: -0.42 }); k.add(lat([[0.026, 0.074], [0.03, 0.09], [0.029, 0.116], [0.012, 0.13]], 9), m('#23202c')); for (let i = 0; i < 3; i++) k.add(gem(0.005), m('#e83a44'), { x: (i - 1) * 0.011, y: 0.118 - (i === 1 ? 0.005 : 0), z: 0.027 }); k.add(lat([[0.0235, 0], [0.0255, 0.007], [0.021, 0.012], [0.017, 0.005]], 8), m('#e23a5c'), { y: 0.158, rx: -0.12 }); both(s => k.add(rod([s * 0.014, 0.15, -0.018], [s * 0.022, 0.09, -0.032], 0.0065, 0.0045, 4), m(s > 0 ? '#f6c83a' : '#3fa0e0'))) }
    k.add(k.sphere(0.0215, 9, 7), skin, { y: 0.128 }); k.add(lat([[0.0232, 0], [0.019, 0.013], [0, 0.0235]], 8), m(man ? '#6b4426' : '#a86a32'), { y: 0.148, z: -0.002, rx: -0.4 })
    both(s => { const h: P3 = up === s || up === 2 ? [s * 0.062, 0.165, 0.008] : [s * 0.05, 0.082, 0.014], e: P3 = up === s || up === 2 ? [s * 0.055, 0.125, 0.004] : [s * 0.058, 0.102, -0.004]; k.add(rod([s * 0.024, 0.118, 0], e, 0.0092, 0.0085), m(man ? c : '#f6efe4')); k.add(rod(e, h, 0.0088, 0.007), m(man ? c : '#f6efe4')); k.add(gem(0.0095), skin, { x: h[0], y: h[1], z: h[2] }) })
  }))
  dancer(-0.38, 0.27, 0.35, true, '#f1ead9', -1); dancer(-0.25, 0.275, -0.2, false, '#d42a4a', 1); dancer(0.25, 0.275, 0.2, false, '#2a7ad0', -1); dancer(0.38, 0.27, -0.35, true, '#2550a8', 1)

  // light: warm from the step, one soft lamp in front so that the foil sparkles, a glow from inside
  for (const x of [-0.42, 0, 0.42]) lamp(x, 0.24, 0.46, 0.62, 0.32); lamp(-0.2, 0.86, 0.5, 1.0, 0.42, '#ffd3a0'); lamp(0.24, 0.7, 0.5, 0.9, 0.42, '#ffd3a0'); lamp(0, 1.06, 0.3, 0.75, 0.24, '#ffd9a0')
  k.mist(0, 0.55, 0.12, 0.6, 0.07, '#ffb45a')
  k.lantern(-0.72, 0.24, { h: 0.4, power: 0.8 })
  asOne(k, () => { k.figure(-0.64, 0.5, { ry: 2.35, s: 1.6, coat: '#3a5a8c', legs: '#20242e', skin: '#e6b48e', hat: '#c23a3a' }) }); asOne(k, () => { k.figure(0.6, 0.52, { ry: -2.4, s: 1.65, coat: '#7c2f4c', skirt: true, skin: '#e6b48e', hat: '#e9e2d4' }) }); asOne(k, () => { k.figure(0.46, 0.6, { ry: -2.8, s: 1.1, coat: '#e0a030', legs: '#2f3f5a', skin: '#edbf9a', hat: '#2f8f7a', arms: 'one-up' }) })
}
