/**
 * node tools/bake.ts landmarks/table-mountain.ts [more files]   -> public/lm/table-mountain.bin
 * node tools/bake.ts places/cape-town.ts                        -> public/pl/cape-town.bin
 * Works out ambient shadow and lamplight for every point by casting rays, then writes one gzipped file.
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { gzipSync } from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { Kit, type Miniature, type Tri } from './kit.ts'

export interface BakeOptions { aoDist?: number; aoRays?: number; fine?: number; coarse?: number; maxTris?: number }

export function bake(k: Kit, meta: object, o: BakeOptions = {}) {
  const aoDist = o.aoDist ?? 1.6, rays = o.aoRays ?? (process.argv.includes('--draft') ? 12 : 26), maxTris = o.maxTris ?? 90000
  let fine = o.fine ?? 0.2, coarse = o.coarse ?? 1.1
  // 1. cut big faces so light can vary across them; the test depends only on the edge, so neighbours stay joined
  const near = (p: THREE.Vector3) => { let d = 9; for (const l of k.lamps) d = Math.min(d, p.distanceTo(l.p) / Math.max(0.5, l.reach)); return d }
  const cut = () => {
    const out: Tri[] = [], todo = [...k.tris]
    while (todo.length) {
      const t = todo.pop()!
      if (t.emit > 0.05) { out.push(t); continue }
      let w = -1, len = 0
      for (let i = 0; i < 3; i++) { const a = t.p[i], b = t.p[(i + 1) % 3], d = a.distanceTo(b); if (d > len + 1e-6) { len = d; w = i } }
      if (len <= fine) { out.push(t); continue }
      let split = -1, best = 0
      for (let i = 0; i < 3; i++) { const a = t.p[i], b = t.p[(i + 1) % 3], d = a.distanceTo(b), m = a.clone().add(b).multiplyScalar(0.5), lim = Math.min(coarse, fine + 0.35 * Math.max(0, near(m) - 0.4)); if (d > lim && d / lim > best + 1e-6) { best = d / lim; split = i } }
      if (split < 0) { out.push(t); continue }
      const i = split, j = (i + 1) % 3, h = (i + 2) % 3, m = t.p[i].clone().add(t.p[j]).multiplyScalar(0.5), n = t.n[i].clone().add(t.n[j]).normalize(), cs = t.cs, cm = cs ? cs[i].clone().lerp(cs[j], 0.5) : undefined
      todo.push({ ...t, p: [t.p[i], m, t.p[h]], n: [t.n[i], n, t.n[h]], cs: cs && [cs[i], cm!, cs[h]] }, { ...t, p: [m, t.p[j], t.p[h]], n: [n, t.n[j], t.n[h]], cs: cs && [cm!, cs[j], cs[h]] })
      if (out.length + todo.length > maxTris * 1.6) return null
    }
    return out
  }
  let tris = cut(), tries = 0
  while ((!tris || tris.length > maxTris) && tries++ < 8) { fine *= 1.35; coarse *= 1.25; tris = cut() }
  if (!tris) throw new Error('far too much geometry: ' + k.tris.length + ' triangles before cutting')

  // 2. ray casting against the shapes as built
  const solid = k.tris.filter(t => t.anim !== 2)
  const pos = new Float32Array(solid.length * 9)
  solid.forEach((t, i) => t.p.forEach((p, j) => p.toArray(pos, i * 9 + j * 3)))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const bvh = solid.length ? new MeshBVH(g) : null
  const ray = new THREE.Ray(), hits = (from: THREE.Vector3, dir: THREE.Vector3, far: number) => { if (!bvh) return Infinity; ray.origin.copy(from); ray.direction.copy(dir); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, far); return h ? h.distance : Infinity }
  const dirs = Array.from({ length: rays }, (_, i) => { const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)) })
  const T = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3(), L = new THREE.Vector3()
  const shade = (p: THREE.Vector3, n: THREE.Vector3): [number, THREE.Color] => {
    T.set(Math.abs(n.x) > 0.7 ? 0 : 1, Math.abs(n.x) > 0.7 ? 1 : 0, 0).cross(n).normalize(); B.crossVectors(n, T); O.copy(p).addScaledVector(n, 0.012)
    let ao = 0
    for (const d of dirs) { D.set(0, 0, 0).addScaledVector(T, d.x).addScaledVector(B, d.y).addScaledVector(n, d.z); const h = hits(O, D, aoDist); ao += h === Infinity ? (D.y < -0.05 ? 0.55 : 1) : Math.pow(h / aoDist, 0.8) * 0.55 }
    const c = new THREE.Color(0, 0, 0)
    for (const l of k.lamps) {
      L.copy(l.p).sub(p); const d = L.length(); if (d > l.reach * 3.2) continue
      L.divideScalar(Math.max(d, 1e-4)); const nl = n.dot(L), q = d / l.reach, w = Math.max(0, 1 - Math.pow(q / 3.2, 4))
      const fall = (l.power * w * w) / (0.12 + q * q * 2.4)
      if (fall < 0.012) continue
      const facing = Math.max(0, nl * 0.85 + 0.15)
      const vis = facing > 0 && d > 0.06 ? (hits(O, L, d - 0.05) === Infinity ? 1 : 0.1) : 1
      const s = fall * (facing * vis + 0.05)
      c.r += l.color.r * s; c.g += l.color.g * s; c.b += l.color.b * s
    }
    return [ao / rays, c]
  }
  // 3. write points, sharing the ones that match
  const box = new THREE.Box3(); for (const t of tris) for (const p of t.p) box.expandByPoint(p)
  for (const t of k.waters) for (const p of t.p) box.expandByPoint(p)
  const size = Math.max(...box.getSize(new THREE.Vector3()).toArray(), 1e-3), mid = box.getCenter(new THREE.Vector3())
  const q16 = (v: number, m: number) => Math.max(-32767, Math.min(32767, Math.round(((v - m) / size) * 65534)))
  const u8 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))), i8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)))
  const P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], A: number[] = [], I: number[] = []
  const seen = new Map<string, number>(), lit = new Map<string, [number, THREE.Color]>()
  for (const t of tris) for (let j = 0; j < 3; j++) {
    const p = t.p[j], n = t.n[j], c = t.cs ? t.cs[j] : t.c, a = [q16(p.x, mid.x), q16(p.y, mid.y), q16(p.z, mid.z), Math.round(t.phase * 32767)], b = [i8(n.x), i8(n.y), i8(n.z)]
    const cc = [u8(Math.sqrt(Math.min(1, c.r))), u8(Math.sqrt(Math.min(1, c.g))), u8(Math.sqrt(Math.min(1, c.b)))]
    const key = a.join() + b.join() + cc.join() + t.emit + t.anim, old = seen.get(key)
    if (old !== undefined) { I.push(old); continue }
    const lk = a.slice(0, 3).join() + b.join(); let s = lit.get(lk)
    if (!s) { s = t.emit > 0.05 ? [1, new THREE.Color(0, 0, 0)] : shade(p, n); lit.set(lk, s) }
    const i = P.length / 4; seen.set(key, i); I.push(i)
    P.push(...a); N.push(...b, 0); C.push(...cc, u8(s[0])); const enc = (v: number) => u8(Math.sqrt(Math.min(1, v / 4)))
    W.push(enc(s[1].r), enc(s[1].g), enc(s[1].b), u8(t.emit)); A.push(u8(t.grain), u8(t.moss), u8(t.metal), t.anim)
  }
  const nv = P.length / 4, wide = nv > 65535
  const wp: number[] = [], wn: number[] = [], wu: number[] = [], wc: number[] = []
  for (const t of k.waters) for (let j = 0; j < 3; j++) { wp.push(q16(t.p[j].x, mid.x), q16(t.p[j].y, mid.y), q16(t.p[j].z, mid.z), 0); wn.push(i8(t.n[j].x), i8(t.n[j].y), i8(t.n[j].z), 0); wu.push(...t.uv[j]); wc.push(u8(Math.sqrt(t.c.r)), u8(Math.sqrt(t.c.g)), u8(Math.sqrt(t.c.b)), u8(t.foam), u8(t.fall), 0, 0, 0) }
  const lights = [...k.lamps].sort((a, b) => b.power * b.reach - a.power * a.reach).slice(0, 4).map(l => ({ p: l.p.toArray().map(r3), c: '#' + l.color.getHexString(), power: r3(l.power), reach: r3(l.reach) }))
  const head = { v: 1, meta, size, mid: mid.toArray(), nv, ni: I.length, wide, nw: wp.length / 4, mist: k.mists.map(m => [...m.p.map(r3), r3(m.size), r3(m.alpha), ...[m.color.r, m.color.g, m.color.b].map(r3)]), lights }
  const hb = Buffer.from(JSON.stringify(head)), pad = (4 - ((8 + hb.length) % 4)) % 4
  const parts = [Buffer.from('SMIN'), u32(hb.length + pad), hb, Buffer.alloc(pad, 32), buf(new Int16Array(P)), buf(new Int8Array(N)), buf(new Uint8Array(C)), buf(new Uint8Array(W)), buf(new Uint8Array(A)), buf(new Int16Array(wp)), buf(new Int8Array(wn)), buf(new Float32Array(wu)), buf(new Uint8Array(wc)), buf(wide ? new Uint32Array(I) : new Uint16Array(I))]
  return { data: gzipSync(Buffer.concat(parts), { level: 9 }), nv, nt: I.length / 3, nw: wp.length / 12, lamps: k.lamps.length, size: box.getSize(new THREE.Vector3()).toArray().map(r3) }
}
const r3 = (v: number) => Math.round(v * 1000) / 1000
const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }
const buf = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)

if (import.meta.filename === fs.realpathSync(process.argv[1])) {
  for (const f of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
    const t = Date.now(), m = (await import(pathToFileURL(path.resolve(f)).href)) as Miniature & { bakeOptions?: BakeOptions }
    const k = new Kit(11); m.build(k)
    const id = path.basename(f).replace(/\.ts$/, ''), dir = f.includes('places') ? 'public/pl' : f.includes('actors') ? 'public/ac' : 'public/lm'
    const r = bake(k, m.meta, m.bakeOptions)
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/${id}.bin`, r.data)
    console.log(`${id}: ${r.nt} triangles, ${r.nv} points, ${r.nw} water, ${r.lamps} lamps, size ${r.size.join(' x ')}, ${(r.data.length / 1024).toFixed(0)} KB, ${((Date.now() - t) / 1000).toFixed(1)} s`)
  }
}
