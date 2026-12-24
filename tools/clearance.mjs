// node tools/clearance.mjs [ids] [--calm] [--moments] [--place file] [--team file] [--public folder]: flies the real sleigh, Santa and all nine reindeer through every stop, 0 to 300 s after he
// arrives, with the maths of src/world/place.ts, and measures them against the baked scene and its landmark. Reports, worst first: what he flies through, how near he comes,
// hooves and runners in or above the ground, anything he stands in, and whether the motion is smooth. Works in two processes, takes about a minute. Lengths are scene units (a grown-up is 0.28 tall).
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks, stripTypeScriptTypes } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { spawn } from 'node:child_process'
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'
const root = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), flag = k => { const i = argv.indexOf('--' + k); return i >= 0 && !!argv.splice(i, 1) }, opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv.splice(i, 2)[1] }
const raw = [...argv], calm = flag('calm'), moments = flag('moments'), part = opt('part', ''), placeFile = path.resolve(opt('place', root + '/src/world/place.ts')), teamFile = path.resolve(opt('team', root + '/src/world/team.ts')), pub = path.resolve(opt('public', root + '/public'))
/** What counts as too close: in the air there must be room for galloping legs and the sway of the team (less in the last half unit above the ground); on the ground, thinner than a hoof. */
const ROOM = 0.06, SINK = 0.02, FLOAT = 0.035

if (!part) {
  const lines = [], run = n => new Promise(done => { const c = spawn(process.execPath, ['--no-warnings', import.meta.filename, ...raw, '--part', n], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', d => (s += d)); c.on('close', code => { for (const l of s.split('\n')) if (l.startsWith('{')) lines.push(JSON.parse(l)); else if (l) console.log(l); done(code) }) })
  const t = Date.now(), codes = await Promise.all([run('0/2'), run('1/2')]); if (codes.some(Boolean)) { console.log('a measuring process failed'); process.exit(1) }
  const pad = (s, n) => String(s).padEnd(n), f = (v, n = 2) => (v === null ? '-' : v.toFixed(n)), bad = lines.filter(l => l.bad.length).length; lines.sort((a, b) => b.score - a.score)
  console.log(pad('stop', 17) + pad('inside', 8) + pad('for', 7) + pad('nearest', 9) + pad('at', 8) + pad('sunk', 7) + pad('floats', 8) + pad('stands in', 11) + pad('jolt', 7) + pad('turn', 6) + 'worst')
  for (const l of lines) { console.log(pad(l.id, 17) + pad(f(l.bite), 8) + pad(f(l.secs, 1) + ' s', 7) + pad(f(l.near), 9) + pad(f(l.nearAt, 1), 8) + pad(f(l.sunk), 7) + pad(f(l.floats), 8) + pad(f(l.stand), 11) + pad(f(l.jolt), 7) + pad(f(l.turn, 0), 6) + (l.bad[0] ?? 'clear')); if (moments) for (const b of l.bad.slice(1)) console.log(' '.repeat(17) + b) }
  console.log(`\n${lines.length} stops in ${((Date.now() - t) / 1000).toFixed(0)} s. ${bad ? bad + ' WITH PROBLEMS' : 'All clear.'}`); process.exit(bad ? 1 : 0)
}

// ---------------------------------------------------------------- the real code and the real files
registerHooks({ resolve(s, c, n) { if (s.startsWith('.') && !/\.(ts|js|mjs|json)$/.test(s)) { const u = new URL(s + '.ts', c.parentURL); if (fs.existsSync(u)) return n(u.href, c); const h = path.join(root, 'src/world', s + '.ts'); if (fs.existsSync(h)) return n(pathToFileURL(h).href, c) } return n(s, c.parentURL?.startsWith('file:') && !c.parentURL.startsWith(pathToFileURL(root).href) && !/^[.\/]|^(node|file|data):/.test(s) ? { ...c, parentURL: pathToFileURL(root + '/x.ts').href } : c) }, load(u, c, n) { return u.startsWith('file:') && u.endsWith('.ts') ? { format: 'module', shortCircuit: true, source: stripTypeScriptTypes(fs.readFileSync(fileURLToPath(u), 'utf8'), { mode: 'transform' }) } : n(u, c) } })
globalThis.fetch = async u => { const f = [pub, root + '/public'].map(d => d + '/' + u).find(fs.existsSync) ?? ''; return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }) }
const { Place } = await import(pathToFileURL(placeFile).href), { Team, DEER } = await import(pathToFileURL(teamFile).href), { STOPS } = await import(pathToFileURL(root + '/src/clock/clock.ts').href), { makeLight } = await import(pathToFileURL(root + '/src/world/mini.ts').href)
const team = new Team(makeLight()); await team.load(''); team.uRun.value = 0; team.group.updateMatrixWorld(true)

/** The team as some two thousand small balls, each tight around one bit of the real models, and the points it stands on. */
const parts = [], feet = []
{
  const add = (name, pts) => { const cell = 0.16, m = new Map(); for (const p of pts) { const k = `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)},${Math.floor(p.z / cell)}`; if (!m.has(k)) m.set(k, []); m.get(k).push(p) } const balls = [...m.values()].map(l => { const b = new THREE.Box3().setFromPoints(l), c = b.getCenter(new THREE.Vector3()); return { c, r: Math.max(...l.map(p => p.distanceTo(c))) } }), box = new THREE.Box3().setFromPoints(pts), s = box.getBoundingSphere(new THREE.Sphere()); parts.push({ name, balls, c: s.center, r: Math.max(...balls.map(b => b.c.distanceTo(s.center) + b.r)) }) }
  const inv = team.group.matrixWorld.clone().invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4()
  const read = (o, mx) => { const a = o.geometry.getAttribute('position'), ix = o.geometry.index?.array, used = ix ? new Set(ix) : null, r = []; for (let i = 0; i < a.count; i++) if (!used || used.has(i)) r.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(mx)); return r }
  const nameOf = o => { for (let q = o; q; q = q.parent) if (q === team.santa) return 'Santa'; return o === team.group.children[0] ? 'sleigh' : 'reins' }
  team.group.traverse(o => {
    if (!o.isMesh) return; M.multiplyMatrices(inv, o.matrixWorld)
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); const p = read(o, M.clone().multiply(I)), low = Math.min(...p.map(v => v.y)), n = DEER[Math.round((o.count === 9 ? i : parts.filter(q => DEER.includes(q.name)).length))] ?? 'reindeer'; add(n, p); const sole = p.filter(v => v.y < low + 0.05), mid = k => (Math.min(...sole.map(v => v[k])) + Math.max(...sole.map(v => v[k]))) / 2, cx = mid('x'), cz = mid('z'); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = p.filter(v => v.y < low + 0.05 && (v.x - cx) * sx > 0 && (v.z - cz) * sz > 0); if (q.length) { const h = q.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(q.length); h.y = Math.min(...q.map(v => v.y)); feet.push({ name: n, p: h }) } } }
    else { const name = nameOf(o), p = read(o, M); if (name === 'reins') return; add(name, p); if (name === 'sleigh') { const low = Math.min(...p.map(v => v.y)); for (const s of [-1, 1]) { const q = p.filter(v => v.y < low + 0.03 && v.x * s > 0), z0 = Math.min(...q.map(v => v.z)), z1 = Math.max(...q.map(v => v.z)), x = q.reduce((a, v) => a + v.x, 0) / q.length; for (let i = 0; i < 5; i++) feet.push({ name: 'a runner', p: new THREE.Vector3(x, low, z0 + ((z1 - z0) * i) / 4) }) } } }
  })
}

/** Everything solid in the scene in one searchable list, and what each triangle belongs to. */
function solidOf(pl) {
  const P = [], owner = [], things = []
  const take = (mesh, mark) => {
    mesh.updateWorldMatrix(true, false); const g = mesh.geometry, a = g.getAttribute('position'), mat = g.getAttribute('aMat'), col = g.getAttribute('aCol'), warm = g.getAttribute('aWarm'), ix = g.index.array, v = new THREE.Vector3(), W = new Float32Array(a.count * 3), id = new Map(), root_ = new Int32Array(a.count)
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld).toArray(W, i * 3); const k = `${Math.round(a.getX(i) * 2e3)},${Math.round(a.getY(i) * 2e3)},${Math.round(a.getZ(i) * 2e3)}`; if (!id.has(k)) id.set(k, i); root_[i] = id.get(k) }
    const find = i => { while (root_[i] !== i) i = root_[i] = root_[root_[i]]; return i }; for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); root_[find(ix[i + 1])] = r; root_[find(ix[i + 2])] = r }
    const seen = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); let t = seen.get(r); if (t === undefined) { t = things.length; seen.set(r, t); things.push({ mark, box: new THREE.Box3(), anim: Math.round(mat.getW(ix[i]) * 255), emit: warm.getW(ix[i]), c: [col.getX(ix[i]), col.getY(ix[i]), col.getZ(ix[i])] }) } for (let j = 0; j < 3; j++) { const q = ix[i + j] * 3; P.push(W[q], W[q + 1], W[q + 2]); things[t].box.expandByPoint(v.set(W[q], W[q + 1], W[q + 2])) } owner.push(t) }
  }
  take(pl.mini.solid, false); if (pl.landmark) take(pl.landmark.solid, true)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); const bvh = new MeshBVH(g, { indirect: true }), n = v => v.toFixed(2)
  const name = (tri, at) => { const t = things[owner[tri]], s = t.box.getSize(new THREE.Vector3()), kind = t.anim === 6 ? 'a person' : t.anim === 3 ? 'a plant' : t.anim === 4 ? 'cloth' : t.emit > 0.2 ? 'a light or lit window' : s.y > 0.7 ? 'something tall' : Math.max(s.x, s.z) > 3 ? 'the ground or a roof' : 'a thing'; return `${kind}${t.mark ? ' of the landmark' : ''} (${n(s.x)} x ${n(s.y)} x ${n(s.z)}, rgb ${t.c.map(v => Math.round(v * v * 255)).join(' ')}) at ${n(at.x)}, ${n(at.y)}, ${n(at.z)}` }
  return { bvh, name }
}

const stops = STOPS.filter(p => !argv.length || argv.includes(p.id)), [me, of] = part.split('/').map(Number)
for (const [i, p] of stops.entries()) if (i % of === me) {
  const pl = new Place(p, ''); await pl.load(); const S = solidOf(pl), m = pl.meta, k = m.teamScale ?? 0.17, L = m.land, hit = {}, near = {}, C = new THREE.Vector3(), Q = new THREE.Vector3(), O = new THREE.Vector3(), down = new THREE.Ray(O, new THREE.Vector3(0, -1, 0)), T = team.group
  let bite = 0, biteAt = 0, touching = 0, best = null, bestAt = 0, what = '', stand = 0, standWhat = '', sunk = 0, sunkAt = '', floats = 0, floatAt = ''
  const LAND = 44000, LEAVE = 284000, times = []; for (let t = 0; t < 47000; t += 100) times.push(t); for (let t = 47000; t < 283000; t += 59000) times.push(t); for (let t = 283000; t <= 300000; t += 100) times.push(t)
  for (const t of times) {
    pl.poseTeam(team, t, calm); const flying = t < LAND || t > LEAVE + 100, mx = T.matrixWorld, box = new THREE.Box3(); let any = false
    // against everything around him
    for (const q of parts) {
      C.copy(q.c).applyMatrix4(mx); const far = q.r * k + 0.5; if (!S.bvh.closestPointToPoint(C, {}, 0, far)) continue
      for (const b of q.balls) {
        C.copy(b.c).applyMatrix4(mx); const h = S.bvh.closestPointToPoint(C, {}, 0, b.r * k + 0.4); if (!h) continue; const gap = h.distance - b.r * k
        if (h.point.y < L[1] + 0.045 && Math.hypot(h.point.x - L[0], h.point.z - L[2]) < 9.5 * k) continue // the ground he lands on is measured with the feet
        if (flying) { if (best === null || gap < best) { best = gap; bestAt = t } if (gap < 0) { any = true; box.expandByPoint(C); const n = S.name(h.faceIndex, h.point); (hit[n] ??= { from: t, to: t, who: new Set(), d: 0 }).to = t; hit[n].who.add(q.name); hit[n].d = Math.max(hit[n].d, -gap) } else if (gap < ROOM * Math.min(1, (T.position.y - L[1]) / 0.5)) { const n = S.name(h.faceIndex, h.point); if (!(near[n]?.gap < gap)) near[n] = { gap, t, who: q.name } } }
        else if (-gap > stand + 0.004) { stand = -gap; standWhat = `${q.name} in ${S.name(h.faceIndex, h.point)} at ${(t / 1000).toFixed(1)} s` }
      }
    }
    if (any) { touching += 0.1; const s = box.getSize(new THREE.Vector3()).length() + 0.05; if (s > bite) { bite = s; biteAt = t } }
    // hooves and runners against the ground below them
    if (t > 38000 && t < 290000) for (const q of feet) {
      let gap = Infinity, y = 0; for (const [dx, dz] of [[0, 0], [0.06, 0.03], [-0.06, -0.03]]) { O.set(q.p.x + dx, q.p.y, q.p.z + dz).applyMatrix4(mx); y = O.y; if (y - L[1] > 0.6) break; O.y += 0.3; const h = S.bvh.raycastFirst(down, THREE.DoubleSide, 0, 3); if (h && (!flying || O.y - h.distance < L[1] + 0.05)) gap = Math.min(gap, h.distance - 0.3) } // three rays: the gap between two planks is no hole
      if (-gap > sunk) { sunk = -gap; sunkAt = `${q.name} ${(-gap).toFixed(2)} under the ground at ${(t / 1000).toFixed(1)} s` } if (!flying && t > LAND + 1600 && t < LEAVE && gap > floats) { floats = Math.min(gap, 3); floatAt = `${q.name} ${gap > 2 ? 'over nothing' : gap.toFixed(2) + ' above the ground'} while he stands` }
    }
  }
  // the motion itself, frame by frame
  let jolt = 0, joltAt = 0, turn = 0, turnAt = 0, slide = 0; { const st = 1000 / 60, P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), V0 = new THREE.Vector3(), V1 = new THREE.Vector3(); let n = 0; const last = []
    for (let t = 0; t <= 299500; t = t > 50000 && t < 280000 ? 280000 : t + st) { pl.poseTeam(team, t, calm); if (t === 280000 || !n) { n = 1; P[2].copy(T.position); q1.copy(T.quaternion); continue } P[0].copy(P[1]); P[1].copy(P[2]); P[2].copy(T.position); q0.copy(q1); q1.copy(T.quaternion); const w = (q0.angleTo(q1) * 180) / Math.PI * 60; if (w > turn) { turn = w; turnAt = t } if (++n > 2) { V1.copy(P[2]).sub(P[1]); V0.copy(P[1]).sub(P[0]); const j = V1.distanceTo(V0) * 60; if (!(t > LAND - 20 && t < LAND + 1700) && j > jolt) { jolt = j; joltAt = t } if (t > LAND + 1700 && t < LEAVE) slide = Math.max(slide, V1.length()) } } }
  const s = v => (v / 1000).toFixed(1), bad = [...Object.entries(hit).sort((a, b) => b[1].who.size - a[1].who.size || b[1].d - a[1].d).slice(0, 6).map(([n, h]) => `${s(h.from)}${h.to > h.from ? '-' + s(h.to) : ''} s: ${[...h.who].slice(0, 4).join(', ')}${h.who.size > 4 ? ' and more' : ''} through ${n}`), ...Object.entries(near).filter(([n]) => !hit[n]).sort((a, b) => a[1].gap - b[1].gap).slice(0, 3).map(([n, h]) => `${s(h.t)} s: ${h.who} only ${h.gap.toFixed(3)} from ${n}`)]
  if (stand > SINK) bad.push(standWhat); if (sunk > SINK) bad.push(sunkAt); if (floats > FLOAT) bad.push(floatAt); if (jolt > 0.12) bad.push(`speed jumps by ${jolt.toFixed(2)} a second at ${s(joltAt)} s`); if (turn > 95) bad.push(`turns ${turn.toFixed(0)} degrees a second at ${s(turnAt)} s`); if (slide > 1e-5) bad.push('slides while he stands')
  console.log(JSON.stringify({ id: p.id, bite, secs: touching, near: best, nearAt: bestAt / 1000, sunk, floats, stand, jolt, turn, score: bite * 2 + Math.min(touching, 5) / 5 + sunk * 3 + stand * 4 + Math.min(floats, 0.3) * 2, bad })); pl.dispose()
}
