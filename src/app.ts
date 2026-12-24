import * as THREE from 'three'
import type { TimeSource } from './clock/time'
import READY from './data/ready.json'
import { Post } from './world/post'
import { World, SLEIGH } from './world/world'
import { DIVE_MS, Place, RISE_END } from './world/place'
import { moonDir, sunDir } from './world/astro'
import { ROUTE, VIAS, FLYPAST_MS, santaAt, type RoutePoint } from './clock/clock'
import { firstGuess, judge, TIERS, type Quality, type Tier } from './world/quality'

/** Owns the canvas and the frame loop. Everything else hangs off onFrame. */
export class App {
  renderer: THREE.WebGLRenderer; world: World; post: Post | null = null; quality!: Quality; calm: boolean
  onFrame: ((ms: number, dt: number, t: number) => void)[] = []
  /** The stop scene now on screen, if any. */
  place: Place | null = null; inPlace = false; private places = new Map<string, Promise<Place | null>>(); onPlace: ((p: Place | null) => void)[] = []; private veil = document.getElementById('veil'); private entered = -1
  private last = 0; private t = 0; private times: number[] = []; private judged = false; private hidden = false; frames = 0
  constructor(public canvas: HTMLCanvasElement, public time: TimeSource) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; this.renderer.info.autoReset = false; this.renderer.setClearColor('#071226')
    const mq = matchMedia('(prefers-reduced-motion: reduce)'); this.calm = mq.matches; this.world = new World(import.meta.env.BASE_URL, canvas); this.world.calm = this.calm; mq.addEventListener('change', () => { this.calm = this.world.calm = mq.matches })
    this.setQuality(firstGuess()); addEventListener('resize', () => this.resize())
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.hidden = true }); canvas.addEventListener('webglcontextrestored', () => location.reload())
  }
  setQuality(tier: Tier) {
    const q = (this.quality = TIERS[tier]); this.post?.dispose(); this.post = q.post ? new Post(this.renderer, q.samples, q.levels) : null
    this.world.light.uDirect.value = q.post ? 0 : 1; this.renderer.setPixelRatio(Math.min(devicePixelRatio, q.dpr)); document.documentElement.dataset.quality = tier
    if (this.world.globe) this.applyWorld(); this.resize()
  }
  private applyWorld() { this.world.globe.uniforms.uDetail.value = this.quality.detail; if (this.tiled) this.world.wantTiles = this.quality.tiles }
  /** Set while filming: a 9:16 picture in the middle of the screen. */
  private box: { w: number; h: number } | null = null; private shoot: { via: RoutePoint; from: number; speed: number; start: number; done: () => void; each?: () => void } | null = null
  /** The landmark to film: the one he is passing, else the last one he passed, else the first. */
  filmSubject(ms = this.time.now()) { const near = VIAS.find(v => Math.abs(v.t - ms) < FLYPAST_MS); return near ?? [...VIAS].reverse().find(v => v.t < ms) ?? VIAS[0] }
  /** Ten seconds of fly-past. Only the picture is taken from another moment: his real position and the clock carry on. */
  film(via: RoutePoint, each?: () => void): Promise<void> {
    const real = this.time.now(), now = Math.abs(via.t - real) < FLYPAST_MS - 9000; this.box = { w: Math.min(innerWidth, (innerHeight * 9) / 16), h: Math.min(innerHeight, (innerWidth * 16) / 9) }; this.world.film = true; this.world.rig.reset(); this.resize()
    return new Promise(done => { this.shoot = { via, from: now ? real : via.t - 15000, speed: now ? 1 : 3, start: 0, each, done: () => { this.shoot = null; this.box = null; this.world.film = false; this.resize(); done() } } })
  }
  get filming() { return !!this.shoot }
  /** Another moment to look at while the whole globe is open. His real position and the clock carry on. */
  at: number | null = null; private shown: number | null = null; private flash = 0
  /** A city somebody is looking round, whether he has been there or not. Nobody pretends he is there: the scene is shown without him, and his real position carries on. */
  visit: RoutePoint | null = null; private since0 = 0
  private lookRound(p: RoutePoint, dt: number) {
    const w = this.world; w.orbit = 0; if (this.asked !== 'v' + p.id) { this.asked = 'v' + p.id; this.wanted = null; this.since0 = 0; void this.loadPlace(p).then(q => { if (this.asked === 'v' + p.id) this.wanted = q }) }
    const pl = this.wanted?.id === p.id && !w.film ? this.wanted : null; if (pl && !this.since0) this.since0 = performance.now(); const since = pl ? performance.now() - this.since0 : 0, cut = this.calm ? 250 : 750, show = !!pl && since > cut
    if (show !== this.inPlace || (show && this.place !== pl)) { this.inPlace = show; this.place = show ? pl : null; w.scene.add(w.team.group); w.rig.reset(); w.rig.hand = null; if (pl) { pl.light.uSantaCol.value.setScalar(0); pl.light.uNoseCol.value.setScalar(0) } for (const f of this.onPlace) f(this.place) }
    if (this.veil) this.veil.style.opacity = String(pl ? Math.min(1, Math.max(0, 1 - Math.abs(since - cut) / 700) * 1.2) : 0); if (!show || !pl) return
    const ms = p.t + 60000; pl.setSky(moonDir(ms), sunDir(ms)); pl.pose(w.rig, 100000, this.t, w.cam.aspect, this.calm); const c = w.cam, near = this.calm ? 1 : 1 + 0.5 * Math.pow(1 - Math.min(1, (since - cut) / 2600), 3)
    c.position.copy(pl.cam.pos).sub(pl.cam.look).multiplyScalar(near).add(pl.cam.look); c.up.set(0, 1, 0); c.lookAt(pl.cam.look); c.fov = pl.cam.fov; c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld(); pl.light.uDirect.value = w.light.uDirect.value; pl.update(this.t, dt, c); w.focusDist = pl.cam.dist; w.focusK = 0.035
  }
  /** Go into a city, or with null come back out to the globe. */
  goInto(p: RoutePoint | null) { if (this.visit === p) return; this.visit = p; this.asked = ''; this.wanted = null; this.entered = -1; this.since0 = 0; if (!p && this.inPlace) { this.flash = 1; this.inPlace = false; this.place = null; this.world.scene.add(this.world.team.group); this.world.team.group.scale.setScalar(SLEIGH); this.world.team.light = this.world.light; this.world.team.relight(); this.world.rig.reset(); for (const f of this.onPlace) f(null) } }
  resize() {
    const w = this.box?.w ?? innerWidth, h = this.box?.h ?? innerHeight, p = this.renderer.getPixelRatio(), st = this.canvas.style; st.width = this.box ? `${w}px` : ''; st.height = this.box ? `${h}px` : ''; st.margin = this.box ? 'auto' : ''; this.renderer.setSize(w, h, false); this.post?.setSize(Math.round(w * p), Math.round(h * p)); this.world.cam.aspect = w / h; this.world.cam.updateProjectionMatrix(); if (this.world.globe) this.world.setPixels(h * p)
  }
  async start() { await this.world.start(); this.world.globe.uniforms.uDetail.value = this.quality.detail; this.resize(); this.renderer.compile(this.world.scene, this.world.cam); requestAnimationFrame(this.loop); if (!this.onGround()) await this.detail() }
  private onGround() { const s = santaAt(this.time.now()); return !!s.stop && s.stopMs < 240000 }
  private detailed = false; private tiled = false
  /** The sharp Earth. Somebody who arrives during a stop gets the stop first, and this when he is about to leave. */
  private async detail() { if (this.detailed) return; this.detailed = true; void this.world.lines().catch(() => { /* the globe is fine without them */ }); await this.world.sharper(); const s = santaAt(this.time.now()); if (s.next?.type === 'STOP' && s.nextMs < 180000) await new Promise(r => setTimeout(r, 25000)); this.tiled = true; this.world.wantTiles = this.quality.tiles }
  /** Loads a stop's scene ahead of time. Resolves to null when there is none (the globe view is then used). */
  loadPlace(p: RoutePoint): Promise<Place | null> {
    if (import.meta.env.PROD && !READY.includes(p.id) && !location.search.includes('drafts')) return Promise.resolve(null) // only reviewed scenes are shown: the landmark and its facts stand in
    let q = this.places.get(p.id); if (!q) { const pl = new Place(p, import.meta.env.BASE_URL); q = pl.load().then(() => pl).catch(() => null); this.places.set(p.id, q); for (const [id, old] of this.places) if (this.places.size > 3 && id !== p.id && id !== this.place?.id) { this.places.delete(id); void old.then(o => o?.dispose()); break } } return q
  }
  private wanted: Place | null = null; private asked = ''
  /** Decides what is on screen from the time alone: globe, dive, or stop. */
  private direct(ms: number, dt: number) {
    if (this.visit) return this.lookRound(this.visit, dt)
    const w = this.world, s = w.frame.state, i = s.from.index, ahead = s.stop ?? ROUTE.slice(i + 1).find(p => p.type === 'STOP')
    if (ahead && !w.tour.on && (s.stop || ahead.t - ms < (this.t > 25 ? 12 : 3) * 60000) && this.asked !== ahead.id && document.body.dataset.sharp) { this.asked = ahead.id; this.wanted = null; void this.loadPlace(ahead).then(p => { if (this.asked === ahead.id) this.wanted = p }) }
    const pl = s.stop && this.wanted?.id === s.stop.id && !this.world.film && !this.world.cueing && !w.tour.on && w.tour.k < 0.02 && this.time.speed() < 12 ? this.wanted : null
    let veil = 0, show = false; w.orbit = 0
    if (pl && s.stopMs < 299500) {
      if (this.entered < 0) this.entered = s.stopMs < DIVE_MS ? 0 : performance.now() // came in the middle of a stop: dive anyway, then join him
      const since = this.entered === 0 ? s.stopMs : Math.min(s.stopMs, performance.now() - this.entered), cut = DIVE_MS * 0.55
      if (this.calm) { show = since > 500; veil = 1 - Math.min(1, Math.abs(since - 500) / 500) } else { show = since > cut; w.orbit = since < cut ? 1 - Math.pow(since / cut, 2.2) : 0; veil = Math.max(0, 1 - Math.abs(since - cut) / 1050) }
      if (s.stopMs > RISE_END - 1500) veil = Math.max(veil, Math.min(1, (s.stopMs - RISE_END + 1500) / 1500)); if (s.stopMs > RISE_END) { show = false; veil = Math.max(0, 1 - (s.stopMs - RISE_END) / 1500) }
      this.dive = this.entered === 0 ? s.stopMs : Math.max(since, Math.min(s.stopMs, since < DIVE_MS * 1.4 ? since : s.stopMs))
    } else if (!s.stop) this.entered = -1
    if (show !== this.inPlace) { if (veil < 0.3 && !this.calm) this.flash = 1; this.inPlace = show; this.place = show ? pl : null; const T = w.team.group; if (show) { pl!.scene.add(T); w.team.light = pl!.light } else { w.scene.add(T); T.scale.setScalar(SLEIGH); w.team.uFill.value = 0.42; w.team.light = w.light } w.team.relight(); w.rig.reset(); for (const f of this.onPlace) f(this.place) }
    this.flash = Math.max(0, this.flash - dt * 1.7); if (this.veil) this.veil.style.opacity = String(Math.min(1, Math.max(veil, this.flash) * 1.15))
    if (show && pl) { const at = s.stopMs; pl.setSky(moonDir(ms), sunDir(ms)); const S = pl.poseTeam(w.team, at, this.calm); w.team.uStep.value = (this.gait += dt * 8.2 * S.run); pl.pose(w.rig, this.entered === 0 ? at : Math.max(this.dive, at > DIVE_MS * 2 && performance.now() - this.entered > DIVE_MS * 1.4 ? at : this.dive), this.t, w.cam.aspect, this.calm); const c = w.cam; c.position.copy(pl.cam.pos); c.up.set(0, 1, 0); c.lookAt(pl.cam.look); c.fov = pl.cam.fov; c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld(); pl.light.uDirect.value = w.light.uDirect.value; pl.update(this.t, dt, c); w.focusDist = pl.cam.dist; w.focusK = 0.035 }
  }
  private dive = 0; private gait = 0; private waited = 0
  render(to: THREE.WebGLRenderTarget | null = null) {
    this.renderer.info.reset(); const w = this.world, sc = this.inPlace && this.place ? this.place.scene : w.scene
    if (this.post) { this.post.focus.set(w.focusDist, w.focusK, 1); this.post.render(sc, w.cam, this.t, to) } else { this.renderer.setRenderTarget(to); this.renderer.render(sc, w.cam); this.renderer.setRenderTarget(null) }
  }
  /** Draws the globe for a card at any size and returns it as a canvas. */
  picture(ms: number, city: [number, number, number], w: number, h: number, bare = false): { canvas: HTMLCanvasElement; at: { x: number; y: number } } {
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: !this.post }), old = this.renderer.getPixelRatio()
    const back = this.inPlace; if (back) this.world.scene.add(this.world.team.group); this.world.bare = bare; this.world.poseCard(ms, city, w / h); const v = new THREE.Vector3(...city).multiplyScalar(100.3), at = this.world.screenOf(v)
    const post = new Post(this.renderer, this.quality.tier === 'low' ? 0 : 4, 5), dir = this.world.light.uDirect.value; this.world.light.uDirect.value = 0; post.setSize(w, h); this.world.setPixels(h); post.focus.set(this.world.focusDist, 0.012, 0); this.world.bare = false; post.render(this.world.scene, this.world.cam, this.t, rt)
    const px = new Uint8Array(w * h * 4); this.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose(); post.dispose(); this.world.light.uDirect.value = dir
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; canvas.getContext('2d')!.putImageData(im, 0, 0)
    this.world.unposeCard((this.box?.w ?? innerWidth) / (this.box?.h ?? innerHeight)); this.renderer.setPixelRatio(old); this.world.setPixels((this.box?.h ?? innerHeight) * old); if (back && this.place) this.place.scene.add(this.world.team.group); return { canvas, at }
  }
  private loop = (now: number) => {
    requestAnimationFrame(this.loop); if (this.hidden || document.hidden) { this.last = now; return }
    const raw = now - this.last; this.last = now; const dt = Math.min(0.1, raw / 1000); this.t += dt; let ms = this.time.now(); const sh = this.shoot
    if (sh) { if (!sh.start && (this.world.landmarkOf(sh.via) || (this.waited += dt) > 6)) { sh.start = now; this.waited = 0 } ms = sh.from + (sh.start ? (now - sh.start) * sh.speed : 0) }
    if (this.world.tour.on) { const want = this.at ?? ms, d = want - (this.shown ?? ms); this.shown = this.calm || Math.abs(d) < 400 ? want : (this.shown ?? ms) + d * (1 - Math.exp(-dt * 6)); ms = this.shown } else this.shown = null
    if (!this.detailed && (this.frames & 63) === 63 && !this.onGround()) void this.detail()
    this.world.fast = !sh && (this.time.speed() > 12 || this.world.tour.on); this.world.update(ms, dt, this.t); this.direct(ms, dt); for (const f of this.onFrame) f(ms, dt, this.t); this.render()
    if (sh?.start) { sh.each?.(); if (now - sh.start > 10000) sh.done() }
    // the first 60 smooth-running frames choose the picture quality
    if (++this.frames > 20 && !this.judged && !new URLSearchParams(location.search).has('q')) { this.times.push(raw); if (this.times.length === 60) { this.judged = true; const q = judge(this.times, this.quality.tier); if (q !== this.quality.tier) { this.setQuality(q); if (q === 'medium') { this.judged = false; this.times = [] } } } }
    if (this.frames === 3) document.body.dataset.ready = '1'
  }
}
