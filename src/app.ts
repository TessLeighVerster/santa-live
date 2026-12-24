import * as THREE from 'three'
import type { TimeSource } from './clock/time'
import { Post } from './world/post'
import { World } from './world/world'
import { firstGuess, judge, TIERS, type Quality, type Tier } from './world/quality'

/** Owns the canvas and the frame loop. Everything else hangs off onFrame. */
export class App {
  renderer: THREE.WebGLRenderer; world: World; post: Post | null = null; quality!: Quality; calm: boolean
  onFrame: ((ms: number, dt: number, t: number) => void)[] = []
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
  private applyWorld() { this.world.globe.uniforms.uDetail.value = this.quality.detail; this.world.wantTiles = this.quality.tiles }
  resize() {
    const w = innerWidth, h = innerHeight, p = this.renderer.getPixelRatio(); this.renderer.setSize(w, h, false); this.post?.setSize(Math.round(w * p), Math.round(h * p)); this.world.cam.aspect = w / h; this.world.cam.updateProjectionMatrix(); if (this.world.globe) this.world.setPixels(h * p)
  }
  async start() { await this.world.start(); this.world.globe.uniforms.uDetail.value = this.quality.detail; this.resize(); this.renderer.compile(this.world.scene, this.world.cam); requestAnimationFrame(this.loop); await this.world.sharper(); this.world.wantTiles = this.quality.tiles }
  render(to: THREE.WebGLRenderTarget | null = null) {
    this.renderer.info.reset(); const w = this.world
    if (this.post) { this.post.focus.set(w.focusDist, w.focusK, 1); this.post.render(w.scene, w.cam, this.t, to) } else { this.renderer.setRenderTarget(to); this.renderer.render(w.scene, w.cam); this.renderer.setRenderTarget(null) }
  }
  /** Draws the globe for a card at any size and returns it as a canvas. */
  picture(ms: number, city: [number, number, number], w: number, h: number): { canvas: HTMLCanvasElement; at: { x: number; y: number } } {
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: !this.post }), old = this.renderer.getPixelRatio()
    this.world.poseCard(ms, city, w / h); const v = new THREE.Vector3(...city).multiplyScalar(100.3), at = this.world.screenOf(v)
    const post = new Post(this.renderer, this.quality.tier === 'low' ? 0 : 4, 5), dir = this.world.light.uDirect.value; this.world.light.uDirect.value = 0; post.setSize(w, h); this.world.setPixels(h); post.focus.set(this.world.focusDist, 0.012, 0); post.render(this.world.scene, this.world.cam, this.t, rt)
    const px = new Uint8Array(w * h * 4); this.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); rt.dispose(); post.dispose(); this.world.light.uDirect.value = dir
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; canvas.getContext('2d')!.putImageData(im, 0, 0)
    this.world.unposeCard(innerWidth / innerHeight); this.renderer.setPixelRatio(old); this.world.setPixels(innerHeight * old); return { canvas, at }
  }
  private loop = (now: number) => {
    requestAnimationFrame(this.loop); if (this.hidden || document.hidden) { this.last = now; return }
    const raw = now - this.last; this.last = now; const dt = Math.min(0.1, raw / 1000); this.t += dt; const ms = this.time.now()
    this.world.update(ms, dt, this.t); for (const f of this.onFrame) f(ms, dt, this.t); this.render()
    // the first 60 smooth-running frames choose the picture quality
    if (++this.frames > 20 && !this.judged && !new URLSearchParams(location.search).has('q')) { this.times.push(raw); if (this.times.length === 60) { this.judged = true; const q = judge(this.times, this.quality.tier); if (q !== this.quality.tier) { this.setQuality(q); if (q === 'medium') { this.judged = false; this.times = [] } } } }
    if (this.frames === 3) document.body.dataset.ready = '1'
  }
}
