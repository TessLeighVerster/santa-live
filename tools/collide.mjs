// node tools/collide.mjs [--ac folder with other baked files] [--all] [--json file]
// Do Santa, the sleigh, the gifts, the reins and the penguin go through each other? Reads the baked figures, lets the real Team class put them together,
// takes the turn, the nap and the penguin's place from play.ts, goes through every pose and measures how deep each part is inside another and from how many of 60 sides that can be seen.
// All lengths are in sleigh units (the sleigh is about 2 long). Exit code 1 when something is wrong.
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createServer } from 'vite'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? true }, ac = path.resolve(arg('ac', path.join(root, 'public/ac'))), all = process.argv.includes('--all')

// ---------- the real code puts the pieces in place
globalThis.fetch = async u => new Response(fs.readFileSync(path.join(ac, path.basename(String(u)))))
const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'collide-')), vite = await createServer({ root, configFile: false, logLevel: 'error', cacheDir: cache, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom' })
const { Team } = await vite.ssrLoadModule('/src/world/team.ts'), { makeLight, parseMini, gunzip } = await vite.ssrLoadModule('/src/world/mini.ts')
const T = new Team(makeLight()); await T.load('/')
const play = fs.readFileSync(path.join(root, 'src/play/play.ts'), 'utf8'), num = (re, d, what) => { const m = play.match(re); if (!m) console.log(`play.ts has changed: ${what} not found, using ${d}`); return m ? m.slice(1).map(Number) : [d].flat() }
const [TURN] = num(/Math\.max\(-([\d.]+), Math\.min\([\d.]+, Math\.atan2\(local\.x/, 0.95, 'the turn'), [NAP] = num(/doze \* ([\d.]+)/, 0.42, 'the nap'), PP = num(/g\.position\.set\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\); g\.scale/, [0.26, 0.2, -1.16], "the penguin's place"), [PS] = num(/g\.scale\.setScalar\(([\d.]+)\); this\.T\.group\.add\(g\)/, 1.15, "the penguin's size")
const peng = new THREE.Group(); peng.add(new THREE.Mesh(parseMini(await gunzip(await fetch('penguin.bin'))).solid)); peng.scale.setScalar(PS); T.group.add(peng)
await vite.close(); fs.rmSync(cache, { recursive: true, force: true })

// ---------- one baked file holds many shapes: each has its own random number and paint, which tells them apart
const lin = v => v * v, dist = (c, hex) => { const h = new THREE.Color(hex); return Math.hypot(...['r', 'g', 'b'].map((k, i) => Math.sqrt(c[i]) - Math.sqrt(h[k]))) }
function split(mesh, file) {
  const g = mesh.geometry, P = g.getAttribute('position'), C = g.getAttribute('aCol'), F = g.getAttribute('aPhase'), A = g.getAttribute('aWarm'), I = g.index.array, m = new Map()
  for (let i = 0; i < I.length; i += 3) { const v = I[i], k = [F.getX(v), C.getX(v), C.getY(v), C.getZ(v)].join(); let p = m.get(k); if (!p) m.set(k, p = { file, pos: [], c: [C.getX(v), C.getY(v), C.getZ(v)].map(lin), emit: A.getW(v) > 0.05 }); for (let j = 0; j < 3; j++) p.pos.push(P.getX(I[i + j]), P.getY(I[i + j]), P.getZ(I[i + j])) }
  return [...m.values()].map(p => ready(p, mesh))
}
function ready(p, mesh) {
  p.mesh = mesh; p.geo = new THREE.BufferGeometry(); p.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3)); p.geo.computeBoundingBox(); p.box = p.geo.boundingBox; p.mid = p.box.getCenter(new THREE.Vector3()); p.size = p.box.getSize(new THREE.Vector3())
  p.src = p.geo.clone(); p.bvh = new MeshBVH(p.geo, { indirect: true }); const seen = new Set(), pts = [], a = p.pos
  const put = (x, y, z) => { const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`; if (!seen.has(k)) { seen.add(k); pts.push(new THREE.Vector3(x, y, z)) } }
  for (let i = 0; i < a.length; i += 9) { put(a[i], a[i + 1], a[i + 2]); put(a[i + 3], a[i + 4], a[i + 5]); put(a[i + 6], a[i + 7], a[i + 8]); put((a[i] + a[i + 3] + a[i + 6]) / 3, (a[i + 1] + a[i + 4] + a[i + 7]) / 3, (a[i + 2] + a[i + 5] + a[i + 8]) / 3) }
  p.pts = pts; return p
}
const RED = '#b3202f', WHITE = '#e9e2d4', BEARD = '#e6e1d8', DARK = '#231712', GREEN = '#2c4a3a', BRASS = '#dca544', WOOD = '#6b4326', side = p => (p.mid.x > 0 ? ' left' : ' right')
const is = (p, hex, d = 0.05) => dist(p.c, hex) < d
/** Santa's own left and right: he looks towards +z, so his left is +x. */
const NAMES = {
  santa: p => is(p, RED, 0.06) ? (p.size.y > 0.4 ? 'coat' : p.box.min.y < 0 ? 'leg' + side(p) : 'sleeve left') : is(p, '#2a1a14', 0.03) && p.size.x > 0.4 ? 'belt' : is(p, DARK, 0.06) ? (p.mid.y < 0.1 ? 'boot' + side(p) : 'eye') : is(p, GREEN) ? 'mitten left' : is(p, BRASS, 0.08) ? 'buckle' : is(p, '#d9966f', 0.04) ? 'head' : p.mid.y < 0 ? 'boot fur' + side(p) : p.mid.y < 0.3 && p.mid.x > 0.1 ? 'cuff left' : p.mid.y < 0.4 && p.size.x < 0.1 && p.size.y > 0.25 && p.mid.z < 0.21 && p.box.max.y < 0.5 ? 'coat fur' : p.size.x > 0.3 && p.size.y < 0.14 ? 'collar' : p.size.y > 0.2 && p.size.x < 0.15 && p.mid.z > 0.15 ? 'beard lock' : 'beard',
  arm: p => is(p, RED, 0.06) ? 'sleeve right' : is(p, GREEN) ? 'mitten right' : 'cuff right',
  hat: p => is(p, RED, 0.06) ? 'hat' : p.size.x > 0.2 ? 'hat fur' : 'bobble',
  penguin: p => p.box.max.y < 0.03 ? 'penguin feet' : 'penguin',
  sleigh: p => {
    const x = Math.abs(p.mid.x), z = p.mid.z, s = p.size
    if (p.emit) return 'lantern'
    if (is(p, '#a81f2e', 0.045) && s.z > 1.5) return 'side' + side(p); if (is(p, '#a81f2e', 0.03) && s.x > 0.6) return z > 0 ? 'dashboard' : 'back panel'
    if (is(p, RED, 0.06) && s.x < 0.35 && z > 0 && p.mid.y < 0.75) return 'leg' + side(p); if (is(p, DARK, 0.06)) return 'boot' + side(p); if (is(p, WHITE, 0.03) && z > 0.1 && p.mid.y < 0.6) return 'boot fur' + side(p)
    if (is(p, '#24523f', 0.05) && s.x > 0.6) return 'seat'; if (is(p, '#24523f', 0.05) && s.y > 0.3) return 'cushion'
    if (is(p, WOOD, 0.1)) return s.z > 1.5 ? 'runner' : p.box.max.y < 0.24 && z < -0.9 ? 'step' : p.box.min.y > 0.24 ? 'floor' : 'strut'
    if (is(p, '#8a6a42', 0.05)) return 'sack'
    if (is(p, BRASS, 0.07) && x > 0.3) return s.z > 1.2 && p.mid.y > 0.6 ? 'rim' + side(p) : p.box.max.y - p.box.min.y < 0.052 && s.x < 0.09 && p.mid.y > 0.8 && p.box.min.y < (z > 0 ? 0.86 : 1.14) ? 'bracket' : x > 0.44 || (s.x < 0.12 && s.y < 0.06 && p.box.max.x > 0.44 && p.mid.y > 0.8) || (x > 0.43 && p.mid.y > 0.8 && Math.abs(z) > 0.7) ? 'lantern' : p.mid.y < 0.3 ? 'runner' : 'carving'
    return z < -0.3 && p.box.min.y > 0.6 ? 'gift' : 'other'
  },
}
const meshOf = o => o.children.find(c => c.isMesh), [sleighMesh] = T.group.children.filter(c => c.isMesh), parts = [...split(sleighMesh, 'sleigh'), ...split(meshOf(T.santa), 'santa'), ...split(meshOf(T.arm), 'arm'), ...split(meshOf(T.hat), 'hat'), ...split(meshOf(peng), 'penguin')]
for (const p of parts) p.name = NAMES[p.file](p)
// the reins and the traces: four ropes in one mesh, and the shader moves them
const rope = T.group.children.find(c => c.isMesh && !c.isInstancedMesh && c !== sleighMesh && !c.geometry.getAttribute('aDeer')), RU = rope.material.uniforms, calm = rope.material.vertexShader.match(/wave\(p\.z\)\*smoothstep\(([\d.]+),([\d.]+),p\.z\)/)?.slice(1).map(Number), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ropes = (() => { const I = rope.geometry.index.array, P = rope.geometry.getAttribute('position'), up = Array.from({ length: P.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }; for (let i = 0; i < I.length; i += 3) { up[find(I[i])] = find(I[i + 1]); up[find(I[i])] = find(I[i + 2]) } const m = new Map(); for (let i = 0; i < P.count; i++) { const k = find(i); if (!m.has(k)) m.set(k, []); m.get(k).push(i) } return [...m.values()].map(v => ({ v, tri: Array.from(I).filter(i => find(i) === find(v[0])) })) })()
function ropeParts(sway) {
  rope.onBeforeRender(); const P = rope.geometry.getAttribute('position'), at = i => { const p = new THREE.Vector3().fromBufferAttribute(P, i), h = p.x > 0 ? RU.uHandL : RU.uHandR, w = 1 - smooth(0.35, 0.85, p.z); if (h) p.addScaledVector(h.value, w); p.y += sway * (calm ? smooth(...calm, p.z) : 1); return p }
  return ropes.map(r => { const near = Math.min(...r.v.map(i => P.getZ(i))) < 0.7, left = r.v.reduce((s, i) => s + P.getX(i), 0) > 0, p = ready({ file: 'rope', pos: r.tri.flatMap(i => at(i).toArray()), c: [0, 0, 0] }, T.group); p.name = (near ? 'rein' : 'trace') + (left ? ' left' : ' right'); p.tip = r.v.slice(0, 5).reduce((s, i) => s.add(at(i)), new THREE.Vector3()).multiplyScalar(0.2); return p })
}

// ---------- measuring
const inside = (p, q) => { // solid angle: also right for pipes with open ends
  const a = p.pos; let w = 0
  for (let i = 0; i < a.length; i += 9) { const ax = a[i] - q.x, ay = a[i + 1] - q.y, az = a[i + 2] - q.z, bx = a[i + 3] - q.x, by = a[i + 4] - q.y, bz = a[i + 5] - q.z, cx = a[i + 6] - q.x, cy = a[i + 7] - q.y, cz = a[i + 8] - q.z, la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz), lc = Math.hypot(cx, cy, cz); w += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb) }
  return Math.abs(w) > Math.PI
}
const M = new THREE.Matrix4(), v = new THREE.Vector3(), hit = {}
/** How deep points of a are inside b, in sleigh units, and those points. */
function into(a, b) {
  M.copy(b.mesh.matrixWorld).invert().multiply(a.mesh.matrixWorld); const s = b.mesh.matrixWorld.getMaxScaleOnAxis(); let deep = 0; const bad = []
  for (const q of a.pts) { v.copy(q).applyMatrix4(M); if (!b.box.containsPoint(v) || !inside(b, v)) continue; const d = b.bvh.closestPointToPoint(v, hit).distance * s; if (d > 0.0015) bad.push(q.clone().applyMatrix4(a.mesh.matrixWorld)); if (d > deep) deep = d }
  return { deep, bad }
}
const near = (a, b) => a.wbox.intersectsBox(b.wbox)
/** Goes right through a wall of the body: measured from the inner face, along the line from the middle of the sleigh. Not for arms and ropes, which may reach over the edge. */
const WALL = { side: q => [v.set(0, q.y, q.z).clone(), new THREE.Vector3(Math.sign(q.x) || 1, 0, 0), Math.abs(q.x)], floor: q => [new THREE.Vector3(q.x, 0.5, q.z), new THREE.Vector3(0, -1, 0), 0.5 - q.y], dashboard: q => [new THREE.Vector3(q.x, q.y, 0.3), new THREE.Vector3(0, 0, 1), q.z - 0.3], back: q => [new THREE.Vector3(q.x, q.y, -0.45), new THREE.Vector3(0, 0, -1), -0.45 - q.z] }
const ray = new THREE.Ray()
function through(a, b) {
  const f = WALL[b.name.split(' ')[0]]; let deep = 0; const bad = []; if (!f) return { deep, bad }
  for (const q of a.pts) { const w = q.clone().applyMatrix4(a.mesh.matrixWorld), [o, d, len] = f(w); if (len <= 0) continue; ray.origin.copy(o); ray.direction.copy(d); const h = b.bvh.raycastFirst(ray, THREE.DoubleSide, 0, len); if (h && len - h.distance > 0.0015) { deep = Math.max(deep, len - h.distance); bad.push(w) } }
  return { deep, bad }
}
const EYES = Array.from({ length: 60 }, (_, i) => { const y = 1 - (i + 0.5) / 60 * 1.6, a = i * 2.399963, r = Math.sqrt(Math.max(0, 1 - y * y)); return new THREE.Vector3(Math.cos(a) * r * 4.5, 0.7 + y * 4.5, Math.sin(a) * r * 4.5) })
let world = null
/** From how many of the 60 sides is one of these places in plain sight? */
function sides(a, b, bad) {
  world ??= new MeshBVH((() => { const n = now.reduce((s, p) => s + p.pos.length, 0), arr = new Float32Array(n); let o = 0; for (const p of now) for (let i = 0; i < p.pos.length; i += 3) { v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]).applyMatrix4(p.mesh.matrixWorld); arr[o++] = v.x; arr[o++] = v.y; arr[o++] = v.z } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); return g })())
  // the seam: points of each part just outside the other, close to where they meet, plus whatever has come out on the far side
  const seam = [], A = new THREE.Matrix4().copy(b.mesh.matrixWorld).invert()
  for (const [p, q] of [[a, b], [b, a]]) { A.copy(q.mesh.matrixWorld).invert().multiply(p.mesh.matrixWorld); const s = q.mesh.matrixWorld.getMaxScaleOnAxis(); for (const x of p.pts) { v.copy(x).applyMatrix4(A); if (q.box.distanceToPoint(v) * s > 0.02 || inside(q, v)) continue; if (q.bvh.closestPointToPoint(v, hit).distance * s < 0.02) seam.push(x.clone().applyMatrix4(p.mesh.matrixWorld)) } }
  const all = [...bad, ...seam], some = all.length > 70 ? all.filter((_, i) => i % Math.ceil(all.length / 70) === 0) : all; let n = 0
  for (const e of EYES) if (some.some(p => { ray.direction.copy(e).sub(p); const d = ray.direction.length(); ray.direction.divideScalar(d); ray.origin.copy(p).addScaledVector(ray.direction, 0.006); return !world.raycastFirst(ray, THREE.DoubleSide, 0, d) })) n++
  return n
}

// ---------- what may touch what. [part, part, how deep is fine, why]
const BODY = /^(side|floor|dashboard|back panel)/, G = { santa: /^(coat|belt|buckle|sleeve|cuff|mitten|head|beard|collar|hat|bobble)/, legs: /^(leg|boot)/, armR: /^(sleeve|cuff|mitten) right/, hands: /^(cuff|mitten)/, face: /^(head|beard|eye|hat|bobble)/ }
const RULES = [
  [G.santa, BODY, 0.002, 'stays inside the sleigh'], [G.legs, BODY, 0.006, 'feet on the floor, inside the sleigh'], [G.santa, /^(rim|carving|strut|runner|lantern|dashboard)/, 0.004, 'clear of the edge'], [G.legs, /^(rim|strut|runner|carving)/, 0.002, 'inside'],
  [/^(cuff|mitten) right/, /^(head|beard|eye|hat|bobble|collar)/, 0.002, 'the waving hand misses the head and hat'], [/^sleeve right/, /^(head|beard|eye|hat|bobble)/, 0.012, 'the waving arm misses the head and hat'],
  [G.hands, /^(coat|belt|buckle|coat fur)$/, 0.008, 'hands in front of him'], [G.hands, G.legs, 0.008, 'hands above his knees'], [/^sleeve/, G.legs, 0.015, 'sleeves above his knees'], [/^mitten left|^cuff left/, G.armR, 0.004, 'hands apart'],
  [/^beard lock/, /^(coat|coat fur|belt|buckle)$/, 0.03, 'the beard lies on his chest'], [/^beard/, G.legs, 0.004, 'the beard clears his knees'],
  [G.santa, /^(gift|sack)/, 0.006, 'the gifts leave him room'], [/^(gift|sack)/, /^(side|back panel|rim)/, 0.003, 'the gifts fit in the sleigh'], [/^lantern/, /^(side|rim|back panel|gift)/, 0.004, 'the lanterns hang free'],
  [/^penguin$/, /^(side|back panel|floor|runner|strut|step|carving|lantern)/, 0.002, 'the penguin is clear of the sleigh'], [/^penguin feet/, /^(step|runner)/, 0.012, 'the penguin stands'],
  [/^rein/, /^(leg|boot|coat|belt|buckle|beard|dashboard|rim|side|lantern|sleeve|floor|head)/, 0.004, 'the reins run free'], [/^trace/, /^(side|dashboard|lantern|rim)/, 0.004, 'the traces run free'],
]
const FULL = 1.35 // Santa from his boots to the tip of his hat, for the share
const poses = []; const add = (name, o) => poses.push({ name, up: 0, t: 0, ry: 0, rx: 0, pr: 0, flap: 0, sway: 0, ...o })
add('sitting', {}); add('breathing in', { rx: -0.02, sway: 0.125 }); add('breathing out', { rx: 0.02, sway: -0.125 })
for (const k of [0.33, 0.66, 1]) add('nodding off ' + k, { rx: NAP * k + 0.02 })
for (const ry of [0, TURN / 2, TURN, -TURN / 2, -TURN]) { for (const up of [0.15, 0.3, 0.45, 0.6, 0.8]) add(`arm ${up} up, turned ${ry.toFixed(2)}`, { up, ry }); for (const w of [-1, 0, 1]) add(`waving ${['in', 'mid', 'out'][w + 1]}, turned ${ry.toFixed(2)}`, { up: 1, ry, t: (w * Math.PI) / 18 }); if (ry) add(`arm down, turned ${ry.toFixed(2)}`, { ry }) }
for (const pr of [-0.35, 0, 0.35]) for (const flap of [0, 1]) add(`penguin turned ${pr}${flap ? ', hopping' : ''}`, { pr, flap })
let now = []
function pose(o) {
  T.santa.rotation.set(o.rx, o.ry, 0); T.setArm(o.up, o.t); peng.position.set(PP[0], PP[1] + 0.09 * o.flap, PP[2]); peng.rotation.y = o.pr; T.group.updateMatrixWorld(true); world = null
  now = [...parts, ...ropeParts(o.sway)]; for (const p of now) p.wbox = p.box.clone().applyMatrix4(p.mesh.matrixWorld)
}
const found = new Map(), note = (key, r) => { const old = found.get(key); if (!old || r.deep - r.max > old.deep - old.max) found.set(key, { ...r, times: (old?.times ?? 0) + 1, sides: Math.max(r.sides, old?.sides ?? 0) }); else { old.times++; old.sides = Math.max(old.sides, r.sides) } }
let still = false
for (const o of poses) {
  pose(o); const moving = p => p.file !== 'sleigh', first = !still; still = true
  for (const [A, B, max, why] of RULES) for (const a of now) { if (!A.test(a.name)) continue; for (const b of now) {
    if (a === b || !B.test(b.name) || (!first && !moving(a) && !moving(b)) || (!near(a, b) && !WALL[b.name.split(' ')[0]])) continue; if (o.name.startsWith('penguin') && a.file !== 'penguin' && b.file !== 'penguin') continue
    const x = near(a, b) ? into(a, b) : { deep: 0, bad: [] }, y = near(a, b) ? into(b, a) : { deep: 0, bad: [] }, w = BODY.test(b.name) && !/^(sleeve|cuff|mitten|rein|trace|penguin|lantern)/.test(a.name) ? through(a, b) : { deep: 0, bad: [] }, deep = Math.max(x.deep, y.deep, w.deep)
    if (deep > 0.0015) note(`${a.name} | ${b.name}`, { a: a.name, b: b.name, deep, max, why, pose: o.name, sides: deep > max || all ? sides(a, b, w.bad) : 0 })
  } }
}
// ---------- things that have to touch
const faults = [], says = [], low = (name, f = p => p.wbox.min.y) => Math.min(...now.filter(p => p.name.startsWith(name)).map(f)), top = name => Math.max(...now.filter(p => p.name.startsWith(name)).map(p => p.wbox.max.y)), check = (what, val, lo, hi) => { (val < lo || val > hi || !Number.isFinite(val) ? faults : says).push(`${what}: ${val.toFixed(3)} (should be ${lo} to ${hi})`) }
pose(poses[0]); check('space between his coat and the seat', low('coat') - top('seat'), -0.02, 0.004); for (const s of [' left', ' right']) check(`space under his boot${s}`, low('boot' + s) - 0.3, -0.006, 0.006)
const support = Math.max(...now.filter(p => /^(step|runner)/.test(p.name)).flatMap(p => p.pts.filter(q => Math.abs(q.x - PP[0]) < 0.12 && Math.abs(q.z - PP[2]) < 0.12).map(q => q.y)), -Infinity); check('space under the penguin', low('penguin feet') - support, -0.006, 0.006)
for (const o of poses.filter(o => !o.name.startsWith('penguin'))) {
  pose(o); const P = n => now.find(p => p.name === n && (n !== 'mitten right' || p.size.x > 0.08)), hand = n => { const p = P(n); return [p.mid.clone().applyMatrix4(p.mesh.matrixWorld), p.size.y / 2 * p.mesh.matrixWorld.getMaxScaleOnAxis()] }, [l, r] = hand('mitten left'), [L, R] = hand('mitten right'), gap = (n, c, q) => P(n).tip.distanceTo(c) - q
  const a = gap('rein left', l, r), b = Math.min(gap('rein right', L, R), o.up > 0.2 ? gap('rein right', l, r) : 9); if (a > 0.004) faults.push(`${o.name}: the left rein ends ${a.toFixed(3)} away from his hand`); if (b > 0.004 && !(o.up > 0 && o.up < 0.4)) faults.push(`${o.name}: the right rein ends ${b.toFixed(3)} away from his hand`)
  const j = into(P('sleeve right'), P('coat')); if (j.deep < 0.03) faults.push(`${o.name}: the shoulder of the waving arm is only ${j.deep.toFixed(3)} inside his coat`)
}
// ---------- report
const rows = [...found.values()].sort((a, b) => (b.deep - b.max) - (a.deep - a.max)), wrong = rows.filter(r => r.deep > r.max), show = r => `${r.deep.toFixed(3)}  ${(100 * r.deep / FULL).toFixed(1).padStart(4)}%  seen from ${String(r.sides).padStart(2)}/60  ${(r.a + ' in ' + r.b).padEnd(36)} worst: ${r.pose.padEnd(28)} (${r.times} poses; up to ${r.max} is fine: ${r.why})`
console.log(`${parts.length} parts, ${poses.length} poses, turn ${TURN}, nap ${NAP}; a share is of Santa's height, ${FULL}`)
if (all) console.log('\nTOUCHING, AS IT SHOULD\n' + rows.filter(r => r.deep <= r.max).map(show).join('\n') + '\n' + says.join('\n'))
if (wrong.length) console.log('\nTOO DEEP\n' + wrong.map(show).join('\n')); if (faults.length) console.log('\nNOT TOUCHING, OR NOT WHERE IT BELONGS\n' + faults.slice(0, 40).join('\n') + (faults.length > 40 ? `\nand ${faults.length - 40} more` : ''))
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ rows, faults, says }, null, 1)); if (process.argv.includes('--names')) console.log([...new Set(parts.map(p => p.name))].map(n => `${n} x${parts.filter(p => p.name === n).length}`).join(', '))
console.log(wrong.length || faults.length ? `\n${wrong.length + faults.length} PROBLEMS` : '\nno problems'); process.exit(wrong.length || faults.length ? 1 : 0)
