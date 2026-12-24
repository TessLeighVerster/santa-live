import * as THREE from 'three'
import { ROUTE, FLYPAST_MS, HOME, STOP_MS, latLonToVec, type RoutePoint } from '../clock/clock'
import { fetchMini, makeLight, makeMini, TONE, type Mini } from './mini'
import { Globe, R } from './globe'
import { frameAt, makeTrail, type Frame } from './path'
import { sunDir, moonDir } from './astro'
import { Team } from './team'
import { LEAD } from './herd'
import { Rig } from './rig'
import { makeBorders, makeLines } from './borders-mesh'

const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }
export const SLEIGH = 0.52
const loader = new THREE.TextureLoader()
const tex = (url: string, srgb: boolean) => new Promise<THREE.Texture>((ok, no) => loader.load(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; ok(t) }, undefined, no))
const tileTex = (url: string) => tex(url, /\/d\d/.test(url)).then(t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.needsUpdate = true; return t })

interface Placed { mini: Mini; p: RoutePoint; mid: THREE.Vector3; view: THREE.Vector3; up: THREE.Vector3; base: THREE.Matrix4; show: number }
const TMP = new THREE.Matrix4(), TV = new THREE.Vector3()
export class World {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.12, 2400); light = makeLight(); globe!: Globe; team = new Team(this.light); trail: THREE.Mesh; rig: Rig
  frame!: Frame; calm = false; near = new Map<string, Placed>(); private asked = new Set<string>(); private puffs: THREE.Mesh; private lamps: THREE.Points
  /** 0 = normal, 1 = looking from orbit. The dive animates it. */
  orbit = 0; flypast = 0; private step = 0; focusDist = 6; focusK = 0.05; wantTiles = 0
  /** The whole globe: where we stand above it, how high, and how far we have moved out there (0 to 1). */
  tour = { on: false, follow: true, moving: false, v: new THREE.Vector3(0, 0, 1), to: new THREE.Vector3(0, 0, 1), alt: 300, toAlt: 300, k: 0 }
  borders: THREE.Mesh | null = null; states: THREE.Mesh | null = null; midnight: THREE.Mesh | null = null
  /** Lets the "film" button and the test page force a view. */
  film = false
  /** The replay runs too fast for fly-pasts and stops: he only flies. */
  fast = false
  constructor(private base: string, el: HTMLElement) {
    this.rig = new Rig(el); this.trail = makeTrail(this.light.uTime, this.light.uDirect); this.scene.add(this.trail, this.team.group); this.team.group.scale.setScalar(SLEIGH)
    this.puffs = makePuffs(this.light); this.scene.add(this.puffs); this.lamps = makeLamps(this.light); this.scene.add(this.lamps)
  }
  async start() {
    const T = this.base + 'tex/', [d, n, c] = await Promise.all([tex(T + 'day-1k.webp', true), tex(T + 'night-1k.webp', false), tex(T + 'clouds.webp', false), this.team.load(this.base)])
    this.globe = new Globe(this.light, T, { day: d, night: n, cloud: c }); this.scene.add(this.globe.group)
  }
  async lines() { if (this.borders) return; this.borders = await makeBorders(this.base + 'tex/borders.bin', this.light); this.scene.add(this.borders) }
  /** Provinces and states, finer than the countries, and the line where it is midnight. */
  async regions() {
    if (this.states) return; const m = (this.states = await makeBorders(this.base + 'tex/states.bin', this.light)), u = (m.material as THREE.ShaderMaterial).uniforms; u.uWide.value = 0.85; u.uCol.value.setRGB(1.5, 1.7, 2); this.scene.add(m)
    this.midnight = makeLines(new Float32Array(156 * 6), this.light); const v = (this.midnight.material as THREE.ShaderMaterial).uniforms; v.uWide.value = 1.7; v.uCol.value.setRGB(1.5, 1.75, 2.3); this.midnight.visible = false; this.scene.add(this.midnight)
  }
  private midLon = 999
  private midnightAt(ms: number, show: number) {
    const m = this.midnight; if (!m) return; m.visible = show > 0.01; if (!m.visible) return; const u = (m.material as THREE.ShaderMaterial).uniforms; u.uShow.value = show; u.uHigh.value = 1; u.uLift.value = 1.003; (u.uSize.value as THREE.Vector2).set(innerWidth, innerHeight)
    const lon = (24 - (ms / 3600000) % 24) * 15; if (Math.abs(lon - this.midLon) < 0.05) return; this.midLon = lon; const b = (m.geometry.getAttribute('aA') as THREE.InterleavedBufferAttribute).data, a = b.array as Float32Array; for (let i = 0; i < 156; i++) for (const e of [0, 1]) { const p = latLonToVec(-78 + i + e, lon); for (let k = 0; k < 3; k++) a[i * 6 + e * 3 + k] = p[k] * R } b.needsUpdate = true
  }
  async sharper() { const T = this.base + 'tex/', [d, n] = await Promise.all([tex(T + 'day-4k.webp', true), tex(T + 'night-4k.webp', false)]); const o = this.globe.uniforms, od = o.uDay.value, on = o.uNight.value; this.globe.setBase(d, n); od.dispose(); on.dispose() }
  /** Landmarks: the last one, this one and the next two. The nearest in time comes first; the others wait until the page has settled, so the first visit stays light. */
  private wantLandmarks(ms: number) {
    const i = this.frame.state.from.index, keep = new Set<string>(), settled = this.light.uTime.value > 25, soon = ROUTE.slice(Math.max(0, i - 1), i + 3).sort((a, b) => Math.abs(a.t - ms) - Math.abs(b.t - ms))[0]
    for (let k = Math.max(0, i - 1); k <= Math.min(ROUTE.length - 1, i + 2); k++) { const p = ROUTE[k], id = p.type === 'START' || p.type === 'END' ? 'north-pole' : p.id; if (id === 'north-pole' && keep.has(id)) continue; keep.add(id); if (this.asked.has(id)) continue; const away = Math.abs(p.t - ms); if (away > (p === soon ? 14 : settled ? 25 : 0) * 60000 && !(p.type === 'STOP' && ms >= p.t && ms < p.t + STOP_MS)) continue; this.asked.add(id); fetchMini(`${this.base}lm/${id}.bin`).then(d => this.place(p, id, makeMini(d, this.light, id === 'north-pole' ? 1 : 1))).catch(() => { /* its lamp glows instead */ }) }
    for (const [id, l] of this.near) if (!keep.has(id)) { this.scene.remove(l.mini.group); l.mini.dispose(); l.mini.solid.geometry.dispose(); this.near.delete(id); this.asked.delete(id) }
  }
  private place(p: RoutePoint, id: string, mini: Mini) {
    const up = new THREE.Vector3(...p.v), north = Math.abs(up.y) > 0.9999 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize(), east = new THREE.Vector3().crossVectors(north, up).normalize()
    const a = (mini.head.meta.viewFrom * Math.PI) / 180, view = north.clone().multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a))
    // the model stands just behind the point itself, so the sleigh passes in front of its best side
    const off = mini.head.meta.radius * 0.95, at = up.clone().multiplyScalar(R).addScaledVector(view, -off), u2 = at.clone().normalize(); at.copy(u2).multiplyScalar(R - 0.02)
    const n2 = north.clone().addScaledVector(u2, -north.dot(u2)).normalize(), e2 = new THREE.Vector3().crossVectors(n2, u2).normalize()
    mini.group.matrixAutoUpdate = false; mini.group.matrix.makeBasis(e2, u2, n2.clone().negate()).setPosition(at); mini.group.matrixWorldNeedsUpdate = true
    this.scene.add(mini.group); this.near.set(id, { mini, p, mid: at.clone().addScaledVector(u2, mini.head.meta.height * 0.45), view, up: u2, base: mini.group.matrix.clone(), show: 0 })
  }
  /** On this small globe some places are neighbours (Paris and London, Nairobi and Kilimanjaro): only the one that matters now stands there. */
  private makeRoom(ms: number, dt: number, now?: Placed) {
    let act = now, best = Infinity; if (!act) for (const l of this.near.values()) { const d = Math.abs(l.p.t - ms); if (d < best) { best = d; act = l } }
    for (const l of this.near.values()) { const want = this.bare ? 0 : !act || l === act || l.mid.distanceTo(act.mid) > l.mini.head.meta.radius + act.mini.head.meta.radius + 1 ? 1 : 0; if (l.show === want) continue; l.show = this.firstView || dt === 0 ? want : Math.max(0, Math.min(1, l.show + Math.sign(want - l.show) * dt / 0.9)); const e = Math.max(0.001, ease(l.show)); l.mini.group.visible = l.show > 0; l.mini.group.matrix.copy(l.base).multiply(TMP.makeScale(e, e, e)); l.mini.group.matrixWorldNeedsUpdate = true }
  }
  /** Makes sure one landmark stands on the globe (for a card of that city). */
  async bring(p: RoutePoint) { if (this.near.has(p.id)) return; const d = await fetchMini(`${this.base}lm/${p.id}.bin`); if (!this.near.has(p.id)) { this.asked.add(p.id); this.place(p, p.id, makeMini(d, this.light, 1)) } }
  /** Wide cards have their words beside the city, so nothing stands there. */
  bare = false
  landmarkOf(p: RoutePoint) { return this.near.get(p.type === 'START' || p.type === 'END' ? 'north-pole' : p.id) }

  update(ms: number, dt: number, t: number) {
    const L = this.light, f = (this.frame = frameAt(ms)), s = f.state
    L.uTime.value = t; L.uMoonDir.value.set(...moonDir(ms)); const g = this.globe.uniforms; g.uSun.value.set(...sunDir(ms)); g.uDrift.value = ((ms / 86400000) * 0.35) % 1; g.uSantaV.value.copy(f.up)
    if (!this.tour.on) this.wantLandmarks(ms)
    const speed = this.calm ? 0.4 : 1; this.step += dt * 8.2 * speed * f.run; this.team.uRun.value = f.run; this.team.uStep.value = this.step
    // fly-past: 20 s before to 20 s after a landmark he does not stop at
    const via = !this.fast && s.passing && Math.abs(s.passingMs) < FLYPAST_MS + 3000 ? s.passing : null, lm = via ? this.landmarkOf(via) : undefined
    const inFly = lm ? ease((FLYPAST_MS + 3000 - Math.abs(s.passingMs)) / 5000) : 0; this.flypast = inFly
    this.makeRoom(ms, dt, lm ?? (s.stop ? this.landmarkOf(s.stop) : undefined))
    const k = s.passingMs / FLYPAST_MS, holy = !!(lm ?? (s.stop ? this.landmarkOf(s.stop) : undefined))?.mini.head.meta.sacred // k runs from -1 to 1. Well above sacred places, never across them
    // at a sacred stop he does not land: he waits in the air, well above it
    if (!lm) for (const l of this.near.values()) if (l.mini.head.meta.sacred && l.p.type === 'STOP' && l.show > 0) { const w = ease((15 - f.up.distanceTo(TV.set(...l.p.v)) * R) / 9); f.h = Math.max(f.h, w * (l.mini.head.meta.height + 1.7)); f.run = Math.max(f.run, w * 0.45) }
    if (lm) f.h = f.h * (1 - inFly) + inFly * Math.max(1.7, lm.mini.head.meta.height * (holy ? 1 : 0.55) + (holy ? 1.15 : 0) + (this.calm ? 0 : Math.sin(k * 2.2) * 0.5))
    f.pos.copy(f.up).multiplyScalar(R + f.h)
    const bank = f.bank + inFly * (this.calm ? 0 : Math.sin((k + 0.15) * 2.6) * 0.42), T = this.team.group, U = this.tour; U.k = Math.max(0, Math.min(1, U.k + (U.on ? dt : -dt) / (this.calm ? 0.01 : 1.5))); const tk = ease(U.k), tall0 = this.cam.aspect < 0.8, big = 1 + tk * Math.max(0, Math.min(tall0 ? 9 : 6.5, U.alt / (tall0 ? 42 : 38)) - 0.4); this.team.uFill.value = 0.42 + tk * 0.8; T.scale.setScalar(SLEIGH * big)
    const sway = f.run * (this.calm ? 0.3 : 1), up = f.up.clone().applyAxisAngle(f.fwd, bank + Math.sin(t * 0.9) * 0.03 * sway), fw = f.fwd.clone().applyAxisAngle(f.right, f.pitch * f.run + Math.sin(t * 0.7) * 0.02 * sway), rt = new THREE.Vector3().crossVectors(up, fw).normalize(); up.crossVectors(fw, rt)
    T.position.copy(f.pos).addScaledVector(f.up, (Math.sin(t * 1.1) * 0.05 + 0.02) * sway).addScaledVector(f.fwd, -1.6 * big).addScaledVector(f.up, (big - 1) * 0.75); T.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw)); T.updateMatrixWorld()
    this.team.lampAt(L.uSanta.value); L.uSantaCol.value.set('#FFB24A').multiplyScalar(1.9 + inFly * 5); this.team.noseAt(L.uNose.value); L.uNoseCol.value.setRGB(1, 0.1, 0.05).multiplyScalar(1.5 + 0.25 * Math.sin(t * 2.4))
    const tr = (this.trail.material as THREE.ShaderMaterial).uniforms; tr.uHead.value = ms >= HOME ? 1e3 : s.from.index + s.progress; tr.uNear.value.copy(T.position); tr.uAll.value = tk; tr.uWide.value = 1 + tk * 0.7
    ;(this.lamps.material as THREE.ShaderMaterial).uniforms.uHead.value = s.from.index + s.progress
    const pu = (this.puffs.material as THREE.ShaderMaterial).uniforms; pu.uM.value.makeBasis(f.right, f.up, f.fwd).setPosition(f.pos); pu.uRun.value += dt * f.run * (this.calm ? 0.3 : 1); pu.uShow.value = Math.min(1, f.h / 3) * (1 - inFly * 0.7) * (1 - tk)

    // camera
    this.rig.update(dt); const asp = this.cam.aspect, high = Math.min(1, f.h / 5), parked = 1 - f.run
    this.rig.follow(f, asp, t, this.calm, asp < 0.8 ? { yaw: 0.42 + parked * 0.1, pitch: 0.3, dist: 6.5, aim: 0.35, ahead: -0.05 } : { yaw: 0.62 + parked * 0.4, pitch: 0.25, dist: 6.6 - high * 0.3, aim: 0.5, ahead: 0.5 })
    let pos = this.rig.pos.clone(), look = this.rig.look.clone(), upv = this.rig.up.clone(), fov = this.rig.fov; this.focusK = 0.03 / Math.max(1, this.rig.zoom)
    const stop = s.stop && !this.fast ? this.landmarkOf(s.stop) : undefined
    if (lm || stop) {
      const l = (lm ?? stop)!, wgt = (lm ? inFly : 1) * (this.rig.free ? 0 : 1), rr = l.mini.head.meta, side = new THREE.Vector3().crossVectors(l.up, l.view).normalize()
      this.mixView += (wgt - this.mixView) * (1 - Math.exp(-dt * 2.2)); const m = this.film || this.firstView ? wgt : this.mixView
      const a = lm ? (this.calm ? 0.25 : -k * 0.95) : Math.sin(t * 0.06) * 0.75, tall = asp < 0.8, D = (tall ? 12 : 11) + (lm ? k * k * 2.5 : 1.5) + (holy ? (tall ? 3.2 : 9.5) : 0), h = lm ? 1.5 + 0.9 * ease((k + 1) / 2) : 2.2
      const hh = h + (tall ? 0.7 : 0)
      const c = f.up.clone().multiplyScalar(R).addScaledVector(l.view, Math.cos(a) * (D - rr.radius)).addScaledVector(side, Math.sin(a) * D * 0.85), cu = c.clone().normalize(); c.copy(cu).multiplyScalar(Math.max(R + 1.1, R + hh))
      const tl = l.mid.clone().lerp(T.position, holy ? (tall ? 0.44 : 0.52) : lm ? 0.36 : 0.3).addScaledVector(f.up, tall ? 0.75 : 0.25)
      pos.lerp(c, m); look.lerp(tl, m); upv.lerp(cu, m).normalize(); if (lm && !this.calm) upv.applyAxisAngle(look.clone().sub(pos).normalize(), Math.sin(k * 2.4) * 0.07 * m); fov = fov + ((tall ? 47 : 36) - fov) * m; this.focusK += (0.045 - this.focusK) * m
    } else this.mixView = 0
    if (this.orbit > 0) { const o = f.up.clone().multiplyScalar(R * (asp < 0.8 ? 4.6 : 3.5)).addScaledVector(f.right, 60), e = this.orbit; const pr = pos.length() - R, or = o.length() - R, q = pos.clone().normalize().lerp(o.clone().normalize(), e).normalize(); pos.copy(q).multiplyScalar(R + Math.exp(Math.log(Math.max(0.5, pr)) * (1 - e) + Math.log(or) * e)); look.lerp(new THREE.Vector3(), ease(e)); upv.lerp(new THREE.Vector3(0, 1, 0), ease(e)).normalize() }
    if (tk > 0) { // out to the whole globe, turned as the visitor likes
      if (U.follow) U.to.copy(f.up).setY(Math.max(-0.93, Math.min(0.93, f.up.y))).normalize(); const q = 1 - Math.exp(-dt * (U.follow ? 4.5 : 11)); if (this.calm || dt === 0) U.v.copy(U.to); else U.v.lerp(U.to, q).normalize(); U.alt += (U.toAlt - U.alt) * (this.calm ? 1 : 1 - Math.exp(-dt * 8))
      const pr = Math.max(0.5, pos.length() - R), dir = pos.clone().normalize().lerp(U.v, tk).normalize(), n = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize(); pos.copy(dir).multiplyScalar(R + Math.exp(Math.log(pr) * (1 - tk) + Math.log(U.alt) * tk)); look.lerp(new THREE.Vector3(), tk); upv.lerp(n, tk).normalize(); this.focusK *= 1 - tk
    }
    if (this.cue) { const c = this.cue; c.t += dt; const e = ease(c.t / 1.6) * ease((6.5 - c.t) / 1.6), n = new THREE.Vector3(0, 1, 0).addScaledVector(c.v, -c.v.y).normalize(), o = c.v.clone().multiplyScalar(R + 24).addScaledVector(n, -22), a = pos.clone().normalize(), b = o.clone().normalize(), q = a.lerp(b, e).normalize(), hop = Math.sin(Math.PI * Math.min(1, e)) * Math.min(120, a.distanceTo(b) * 60 + pos.distanceTo(o) * 0.35); pos.copy(q).multiplyScalar(THREE.MathUtils.lerp(pos.length(), o.length(), e) + (e < 1 ? hop : 0)); look.lerp(c.v.clone().multiplyScalar(R), e); upv.lerp(n, e).normalize(); if (c.t > 6.5) this.cue = null }
    this.cam.position.copy(pos); this.cam.up.copy(upv); this.cam.lookAt(look); this.cam.fov = fov; const dc = pos.length() - R; this.cam.near = Math.max(0.12, Math.min(20, dc * 0.04)); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld()
    if (this.borders) { const b = (this.borders.material as THREE.ShaderMaterial).uniforms, hi = ease((dc - 26) / 70); b.uHigh.value = hi; b.uLift.value = 1.0004 + hi * 0.0016; b.uShow.value = Math.min(1, b.uShow.value + dt * 0.6); (b.uSize.value as THREE.Vector2).set(innerWidth, innerHeight); this.borders.visible = !this.film
      if (this.states) { const c = (this.states.material as THREE.ShaderMaterial).uniforms, near = 1 - ease((dc - 40) / 60); c.uHigh.value = hi; c.uLift.value = b.uLift.value; c.uSize.value.copy(b.uSize.value); c.uShow.value += (near * 0.8 - c.uShow.value) * Math.min(1, dt * 2); this.states.visible = !this.film && c.uShow.value > 0.02 } }
    this.midnightAt(ms, this.film ? 0 : tk)
    this.focusDist = pos.distanceTo(T.position); g.uClear.value = Math.max(0, 1 - dc / 60); this.firstView = false
    if (this.wantTiles && this.orbit < 0.2) this.globe.sharpen(f.up, this.wantTiles, tileTex)
  }
  private cue: { v: THREE.Vector3; t: number } | null = null
  /** A short look at one city (used when a lantern is lit). */
  showCity(v: THREE.Vector3) { this.cue = { v: v.clone().normalize(), t: 0 } }
  get cueing() { return !!this.cue }
  setNoseGlow(k: number) { (this.puffs.material as THREE.ShaderMaterial).uniforms.uRed.value = k; if (k > 0) this.light.uNoseCol.value.multiplyScalar(1 + k * 6) }
  /** Sets up the picture behind a city card: the city in the middle, the golden trail, and the sleigh large enough to see. */
  poseCard(ms: number, city: [number, number, number], aspect: number) {
    const tk0 = this.tour.k, on0 = this.tour.on; this.tour.k = 0; this.tour.on = false; this.update(ms, 0, this.light.uTime.value); this.tour.k = tk0; this.tour.on = on0; for (const m of [this.borders, this.states, this.midnight]) if (m) m.visible = false; const f = this.frame, v = new THREE.Vector3(...city), s = f.up.clone(), ang = v.angleTo(s), tall = aspect < 0.8, sq = !tall && aspect < 1.2
    // at his closest the city is straight out to one side: stand behind it and look across at him
    const lm = ang < 0.02 && !this.bare ? this.landmarkOf(f.state.stop ?? f.state.passing ?? f.state.from) : undefined, side = lm ? lm.view.clone() : ang < 0.004 ? f.right.clone() : v.clone().addScaledVector(s, -v.dot(s)).normalize(); side.addScaledVector(s, -side.dot(s)).normalize()
    const gap = ang * R, back = (tall ? 21 : sq ? 18 : 16) + gap * 0.35, a = (gap + back) / R, cu = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), high = 5.2 + gap * 0.3 + back * (sq ? 0.24 : tall ? 0.18 : 0.12)
    const landed = !!f.state.stop || !!lm, D = gap + back, half = (deg: number) => Math.tan((deg * Math.PI) / 360), base = cu.clone().multiplyScalar(R + high), cityAt = v.clone().multiplyScalar(R), T = this.team.group
    // the team faces across the picture, a touch towards us
    let fw = f.fwd.clone(); fw.addScaledVector(side, -fw.dot(side)).normalize(); const up = s.clone(); fw = fw.addScaledVector(side, 0.3).addScaledVector(up, lm ? 0.05 : 0.16).normalize(); const rt = new THREE.Vector3().crossVectors(up, fw).normalize(); up.crossVectors(fw, rt)
    // choose the lens so that the team and the city land where the layout wants them, whatever the distance between them
    const yT = lm ? (tall ? 0.45 : sq ? 0.545 : 0.27) : tall ? 0.5 : sq ? 0.55 : 0.29, yC = lm ? (tall ? 0.77 : sq ? 0.87 : 0.84) : tall ? 0.79 : sq ? 0.8 : 0.79; let fov = 40, k = 1, pitch = 0; const c = new THREE.Vector3(), at = new THREE.Vector3(), flat = new THREE.Vector3(), t0 = new THREE.Vector3()
    const el = (q: THREE.Vector3) => Math.asin(t0.copy(q).sub(c).normalize().dot(cu))
    for (let i = 0; i < 6; i++) {
      k = (2 * half(fov) * aspect * D * (tall ? (lm ? 0.76 : 0.8) : sq ? 0.69 : lm ? 0.37 : 0.41)) / 9.2; const hgt = landed ? 2.2 + k * 1.15 + (lm ? D * (tall ? 0.2 : sq ? 0.13 : 0.12) : 0) : Math.max(f.h, 1.6 + k); at.copy(s).multiplyScalar(R + hgt); if (landed) at.addScaledVector(side, 4.5); else at.addScaledVector(fw, 3.3 * k)
      c.copy(base); if (!landed) c.addScaledVector(f.fwd.clone().addScaledVector(side, -f.fwd.dot(side)).normalize(), 1.9 * k)
      const eT = el(at), eC = el(cityAt); let lo = 16, hi = 58; for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2, q = eT - Math.atan((1 - 2 * yT) * half(m)), y = 0.5 - Math.tan(eC - q) / half(m) / 2; if (y > yC) lo = m; else hi = m } fov = (lo + hi) / 2; pitch = eT - Math.atan((1 - 2 * yT) * half(fov))
    }
    // the whole landmark, small enough to stand under the sleigh
    if (lm) { const m = lm.mini.head.meta, see = 2 * D * half(fov), q = Math.min(1, (see * (tall ? 0.25 : sq ? 0.24 : 0.36)) / m.height, (see * aspect * (tall || sq ? 0.98 : 0.46)) / (2 * m.radius)), at0 = s.clone().multiplyScalar(R), p0 = new THREE.Vector3().setFromMatrixPosition(lm.base); lm.mini.group.matrix.copy(lm.base).multiply(TMP.makeScale(q, q, q)).setPosition(p0.sub(at0).multiplyScalar(q).add(at0)); lm.mini.group.matrixWorldNeedsUpdate = true; this.posed = lm }
    T.scale.setScalar(k); T.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw)); T.position.copy(at).addScaledVector(fw, -3.3 * k); T.updateMatrixWorld()
    this.team.uLead.value = 0 // on a card Rudolph stays level, clear of the words above him
    this.team.lampAt(this.light.uSanta.value); this.team.noseAt(this.light.uNose.value); this.light.uSantaCol.value.multiplyScalar(k); this.team.uRun.value = 1; this.team.uStep.value = 2.1; this.team.uFill.value = 0.75
    flat.copy(at).sub(c).addScaledVector(cu, -at.clone().sub(c).dot(cu)).normalize(); this.cam.position.copy(c); this.cam.up.copy(cu); this.cam.lookAt(c.clone().addScaledVector(flat, Math.cos(pitch)).addScaledVector(cu, Math.sin(pitch))); this.cam.fov = fov; this.cam.aspect = aspect; this.cam.near = 0.5
    const F = 1000, G = F / aspect; if (!tall && !sq) this.cam.setViewOffset(F, G, -F * 0.25, 0, F, G)
    this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.puffs.visible = false; this.focusDist = D; this.globe.uniforms.uClear.value = 1
    const tr = (this.trail.material as THREE.ShaderMaterial).uniforms; tr.uWide.value = 1.4; tr.uAhead.value = 0
  }
  private posed: Placed | null = null
  unposeCard(aspect: number) { if (this.borders) this.borders.visible = true; if (this.posed) { this.posed.mini.group.matrix.copy(this.posed.base); this.posed.mini.group.matrixWorldNeedsUpdate = true; this.posed = null } this.team.group.scale.setScalar(SLEIGH); this.team.uFill.value = 0.42; this.team.uLead.value = LEAD; this.puffs.visible = true; this.cam.clearViewOffset(); this.cam.aspect = aspect; const tr = (this.trail.material as THREE.ShaderMaterial).uniforms; tr.uWide.value = 1; tr.uAhead.value = 0.35; this.cam.updateProjectionMatrix() }
  screenOf(v: THREE.Vector3) { const p = v.clone().project(this.cam); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5, front: p.z < 1 } }
  private mixView = 0; private firstView = true
  setPixels(h: number) { const k = h / (2 * Math.tan((this.cam.fov * Math.PI) / 360)); this.team.setPixels(k); (this.lamps.material as THREE.ShaderMaterial).uniforms.uPx.value = h / 900; (this.globe.stars.material as THREE.ShaderMaterial).uniforms.uPx.value = Math.max(1, h / 900) }
}

/** Soft clouds that drift past the sleigh, so that a real five-thousand-kilometre leg still feels like flying. */
function makePuffs(light: ReturnType<typeof makeLight>) {
  const n = 34, a = new Float32Array(n * 4); let s = 21; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let i = 0; i < n; i++) { const sd = r() < 0.5 ? -1 : 1; a.set([sd * (3.5 + r() * 15), -4.8 + r() * 3.2 - (i % 5 === 0 ? 0 : 0.6), r(), 1.5 + r() * 2.4], i * 4) }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...light, uM: { value: new THREE.Matrix4() }, uRun: { value: 0 }, uShow: { value: 1 }, uRed: { value: 0 } },
    vertexShader: `attribute vec4 aP; uniform mat4 uM; uniform float uRun; varying vec2 q; varying float a,sd,lw; void main(){ q=position.xy; sd=aP.x*.37+aP.w; float z=fract(aP.z-uRun*.028); float zz=mix(-22.,34.,z); a=smoothstep(0.,.2,z)*smoothstep(1.,.75,z); vec4 v=viewMatrix*uM*vec4(aP.x,aP.y,zz,1.); v.xy+=position.xy*aP.w*vec2(1.7,.62); lw=position.y; a*=smoothstep(2.,7.,-v.z); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `precision highp float; varying vec2 q; varying float a,sd,lw; uniform sampler2D uNoise; uniform float uTime,uShow,uRed; uniform vec3 uMoon,uSky; ${TONE} void main(){ float n=texture2D(uNoise,q*vec2(.21,.11)+vec2(sd,sd*1.7)).r*.65+texture2D(uNoise,q*vec2(.6,.33)+sd+uTime*.004).g*.35; float d=smoothstep(1.,.15,length(q)+(n-.5)*1.15); vec3 c=mix(vec3(.05,.10,.19),vec3(.30,.45,.60),smoothstep(-.5,.7,lw+(n-.5)*1.4)); c=mix(c,vec3(.95,.13,.07)*(.35+n),uRed*.75); gl_FragColor=finish(c*.85,d*a*(.5+.3*uRed)*uShow); }` })); m.frustumCulled = false; m.renderOrder = 4; return m
}
/** One lantern on every place: bright where he has been, waiting where he has not. */
function makeLamps(light: ReturnType<typeof makeLight>) {
  const g = new THREE.BufferGeometry(), P = ROUTE.slice(1); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => p.v.map(c => c * (R + 0.25))), 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(P.flatMap(p => [p.index, p.type === 'VIA' ? 0.55 : 1]), 2))
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...light, uHead: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec2 aI; uniform float uHead,uPx,uTime; varying vec4 c; void main(){ vec4 v=viewMatrix*vec4(position,1.); float been=step(aI.x,uHead),d=-v.z; c=vec4(mix(vec3(.5,.68,.9)*.7,vec3(1.,.6,.2)*1.5,been)*aI.y,1.); c.a=smoothstep(9.,34.,d)*(.8+.2*sin(uTime*1.3+aI.x)); vec3 n=normalize(position); c.a*=smoothstep(.0,.12,dot(n,normalize(cameraPosition-position))); gl_Position=projectionMatrix*v; gl_PointSize=uPx*mix(16.,24.,been)*aI.y*clamp(120./d,.55,1.6); }`,
    fragmentShader: `varying vec4 c; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(c.rgb*c.a*(smoothstep(.3,.0,r)*2.2+exp(-r*5.)*.7*smoothstep(1.,.6,r)),1.); }` })); m.frustumCulled = false; m.renderOrder = 5; return m
}
