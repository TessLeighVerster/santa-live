import * as THREE from 'three'
import { ROUTE, FLYPAST_MS, HOME, type RoutePoint } from '../clock/clock'
import { fetchMini, makeLight, makeMini, TONE, type Mini } from './mini'
import { Globe, R } from './globe'
import { frameAt, makeTrail, type Frame } from './path'
import { sunDir, moonDir } from './astro'
import { Team } from './team'
import { Rig } from './rig'

const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }
export const SLEIGH = 0.52
const loader = new THREE.TextureLoader()
const tex = (url: string, srgb: boolean) => new Promise<THREE.Texture>((ok, no) => loader.load(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; ok(t) }, undefined, no))
const tileTex = (url: string) => tex(url, /\/d\d/.test(url)).then(t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.needsUpdate = true; return t })

interface Placed { mini: Mini; p: RoutePoint; mid: THREE.Vector3; view: THREE.Vector3; up: THREE.Vector3 }
export class World {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.12, 2400); light = makeLight(); globe!: Globe; team = new Team(this.light); trail: THREE.Mesh; rig: Rig
  frame!: Frame; calm = false; near = new Map<string, Placed>(); private asked = new Set<string>(); private puffs: THREE.Mesh; private lamps: THREE.Points
  /** 0 = normal, 1 = looking from orbit. The dive animates it. */
  orbit = 0; flypast = 0; private step = 0; focusDist = 6; focusK = 0.05; wantTiles = 0
  /** Lets the "film" button and the test page force a view. */
  film = false
  constructor(private base: string, el: HTMLElement) {
    this.rig = new Rig(el); this.trail = makeTrail(this.light.uTime, this.light.uDirect); this.scene.add(this.trail, this.team.group); this.team.group.scale.setScalar(SLEIGH)
    this.puffs = makePuffs(this.light); this.scene.add(this.puffs); this.lamps = makeLamps(this.light); this.scene.add(this.lamps)
  }
  async start() {
    const T = this.base + 'tex/', [d, n, c] = await Promise.all([tex(T + 'day-1k.webp', true), tex(T + 'night-1k.webp', false), tex(T + 'clouds.webp', false), this.team.load(this.base)])
    this.globe = new Globe(this.light, T, { day: d, night: n, cloud: c }); this.scene.add(this.globe.group)
  }
  async sharper() { const T = this.base + 'tex/', [d, n] = await Promise.all([tex(T + 'day-4k.webp', true), tex(T + 'night-4k.webp', false)]); const o = this.globe.uniforms, od = o.uDay.value, on = o.uNight.value; this.globe.setBase(d, n); od.dispose(); on.dispose() }
  /** Landmarks: the last one, this one and the next two. */
  private wantLandmarks(ms: number) {
    const i = this.frame.state.from.index, keep = new Set<string>()
    for (let k = Math.max(0, i - 1); k <= Math.min(ROUTE.length - 1, i + 2); k++) { const p = ROUTE[k], id = p.type === 'START' || p.type === 'END' ? 'north-pole' : p.id; if (id === 'north-pole' && keep.has(id)) continue; keep.add(id); if (this.asked.has(id)) continue; this.asked.add(id); fetchMini(`${this.base}lm/${id}.bin`).then(d => this.place(p, id, makeMini(d, this.light, id === 'north-pole' ? 1 : 1))).catch(() => { /* its lamp glows instead */ }) }
    for (const [id, l] of this.near) if (!keep.has(id)) { this.scene.remove(l.mini.group); l.mini.dispose(); l.mini.solid.geometry.dispose(); this.near.delete(id); this.asked.delete(id) }
  }
  private place(p: RoutePoint, id: string, mini: Mini) {
    const up = new THREE.Vector3(...p.v), north = Math.abs(up.y) > 0.9999 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize(), east = new THREE.Vector3().crossVectors(north, up).normalize()
    const a = (mini.head.meta.viewFrom * Math.PI) / 180, view = north.clone().multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a))
    // the model stands just behind the point itself, so the sleigh passes in front of its best side
    const off = mini.head.meta.radius * 0.95, at = up.clone().multiplyScalar(R).addScaledVector(view, -off), u2 = at.clone().normalize(); at.copy(u2).multiplyScalar(R - 0.02)
    const n2 = north.clone().addScaledVector(u2, -north.dot(u2)).normalize(), e2 = new THREE.Vector3().crossVectors(n2, u2).normalize()
    mini.group.matrixAutoUpdate = false; mini.group.matrix.makeBasis(e2, u2, n2.clone().negate()).setPosition(at); mini.group.matrixWorldNeedsUpdate = true
    this.scene.add(mini.group); this.near.set(id, { mini, p, mid: at.clone().addScaledVector(u2, mini.head.meta.height * 0.45), view, up: u2 })
  }
  landmarkOf(p: RoutePoint) { return this.near.get(p.type === 'START' || p.type === 'END' ? 'north-pole' : p.id) }

  update(ms: number, dt: number, t: number) {
    const L = this.light, f = (this.frame = frameAt(ms)), s = f.state
    L.uTime.value = t; L.uMoonDir.value.set(...moonDir(ms)); const g = this.globe.uniforms; g.uSun.value.set(...sunDir(ms)); g.uDrift.value = ((ms / 86400000) * 0.35) % 1; g.uSantaV.value.copy(f.up)
    this.wantLandmarks(ms)
    const speed = this.calm ? 0.4 : 1; this.step += dt * 8.2 * speed * f.run; this.team.uRun.value = f.run; this.team.uStep.value = this.step
    // fly-past: 20 s before to 20 s after a landmark he does not stop at
    const via = s.passing && Math.abs(s.passingMs) < FLYPAST_MS + 3000 ? s.passing : null, lm = via ? this.landmarkOf(via) : undefined
    const inFly = lm ? ease((FLYPAST_MS + 3000 - Math.abs(s.passingMs)) / 5000) : 0; this.flypast = inFly
    const k = s.passingMs / FLYPAST_MS // -1 to 1
    if (lm) f.h = f.h * (1 - inFly) + inFly * Math.max(1.7, lm.mini.head.meta.height * 0.55 + (this.calm ? 0 : Math.sin(k * 2.2) * 0.5))
    f.pos.copy(f.up).multiplyScalar(R + f.h)
    const bank = f.bank + inFly * (this.calm ? 0 : Math.sin((k + 0.15) * 2.6) * 0.42), T = this.team.group
    const sway = f.run * (this.calm ? 0.3 : 1), up = f.up.clone().applyAxisAngle(f.fwd, bank + Math.sin(t * 0.9) * 0.03 * sway), fw = f.fwd.clone().applyAxisAngle(f.right, f.pitch * f.run + Math.sin(t * 0.7) * 0.02 * sway), rt = new THREE.Vector3().crossVectors(up, fw).normalize(); up.crossVectors(fw, rt)
    T.position.copy(f.pos).addScaledVector(f.up, (Math.sin(t * 1.1) * 0.05 + 0.02) * sway).addScaledVector(f.fwd, -1.6); T.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw)); T.updateMatrixWorld()
    this.team.lampAt(L.uSanta.value); L.uSantaCol.value.set('#FFB24A').multiplyScalar(1.9 + inFly * 5); this.team.noseAt(L.uNose.value); L.uNoseCol.value.setRGB(1, 0.1, 0.05).multiplyScalar(1.5 + 0.25 * Math.sin(t * 2.4))
    const tr = (this.trail.material as THREE.ShaderMaterial).uniforms; tr.uHead.value = ms >= HOME ? 1e3 : s.from.index + s.progress; tr.uNear.value.copy(T.position)
    ;(this.lamps.material as THREE.ShaderMaterial).uniforms.uHead.value = s.from.index + s.progress
    const pu = (this.puffs.material as THREE.ShaderMaterial).uniforms; pu.uM.value.makeBasis(f.right, f.up, f.fwd).setPosition(f.pos); pu.uRun.value += dt * f.run * (this.calm ? 0.3 : 1); pu.uShow.value = Math.min(1, f.h / 3) * (1 - inFly * 0.7)

    // camera
    this.rig.update(dt); const asp = this.cam.aspect, high = Math.min(1, f.h / 5), parked = 1 - f.run
    this.rig.follow(f, asp, t, this.calm, asp < 0.8 ? { yaw: 0.42 + parked * 0.1, pitch: 0.3, dist: 6.4, aim: 0.35, ahead: 0.35 } : { yaw: 0.62 + parked * 0.4, pitch: 0.25, dist: 6.6 - high * 0.3, aim: 0.5, ahead: 0.5 })
    let pos = this.rig.pos.clone(), look = this.rig.look.clone(), upv = this.rig.up.clone(), fov = this.rig.fov; this.focusK = 0.03 / Math.max(1, this.rig.zoom)
    const stop = s.stop ? this.landmarkOf(s.stop) : undefined
    if (lm || stop) {
      const l = (lm ?? stop)!, wgt = (lm ? inFly : 1) * (this.rig.free ? 0 : 1), rr = l.mini.head.meta, side = new THREE.Vector3().crossVectors(l.up, l.view).normalize()
      this.mixView += (wgt - this.mixView) * (1 - Math.exp(-dt * 2.2)); const m = this.film || this.firstView ? wgt : this.mixView
      const a = lm ? (this.calm ? 0.25 : -k * 0.95) : Math.sin(t * 0.06) * 0.75, tall = asp < 0.8, D = (tall ? 13 : 11.5) + (lm ? k * k * 2.5 : 1.5), h = lm ? 1.5 + 0.9 * ease((k + 1) / 2) : 2.2
      const hh = h + (tall ? 1.5 : 0)
      const c = f.up.clone().multiplyScalar(R).addScaledVector(l.view, Math.cos(a) * (D - rr.radius)).addScaledVector(side, Math.sin(a) * D * 0.85), cu = c.clone().normalize(); c.copy(cu).multiplyScalar(Math.max(R + 1.1, R + hh))
      const tl = l.mid.clone().lerp(T.position, lm ? 0.36 : 0.3).addScaledVector(f.up, tall ? -0.55 : 0.1)
      pos.lerp(c, m); look.lerp(tl, m); upv.lerp(cu, m).normalize(); if (lm && !this.calm) upv.applyAxisAngle(look.clone().sub(pos).normalize(), Math.sin(k * 2.4) * 0.07 * m); fov = fov + ((tall ? 47 : 36) - fov) * m; this.focusK += (0.045 - this.focusK) * m
    } else this.mixView = 0
    if (this.orbit > 0) { const o = f.up.clone().multiplyScalar(R * (asp < 0.8 ? 4.6 : 3.5)).addScaledVector(f.right, 60), e = this.orbit; const pr = pos.length() - R, or = o.length() - R, q = pos.clone().normalize().lerp(o.clone().normalize(), e).normalize(); pos.copy(q).multiplyScalar(R + Math.exp(Math.log(Math.max(0.5, pr)) * (1 - e) + Math.log(or) * e)); look.lerp(new THREE.Vector3(), ease(e)); upv.lerp(new THREE.Vector3(0, 1, 0), ease(e)).normalize() }
    this.cam.position.copy(pos); this.cam.up.copy(upv); this.cam.lookAt(look); this.cam.fov = fov; const dc = pos.length() - R; this.cam.near = Math.max(0.12, Math.min(20, dc * 0.04)); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld()
    this.focusDist = pos.distanceTo(T.position); g.uClear.value = Math.max(0, 1 - dc / 60); this.firstView = false
    if (this.wantTiles && this.orbit < 0.2) this.globe.sharpen(f.up, this.wantTiles, tileTex)
  }
  private mixView = 0; private firstView = true
  setPixels(h: number) { const k = h / (2 * Math.tan((this.cam.fov * Math.PI) / 360)); this.team.setPixels(k); (this.lamps.material as THREE.ShaderMaterial).uniforms.uPx.value = h / 900; (this.globe.stars.material as THREE.ShaderMaterial).uniforms.uPx.value = Math.max(1, h / 900) }
}

/** Soft clouds that drift past the sleigh, so that a real five-thousand-kilometre leg still feels like flying. */
function makePuffs(light: ReturnType<typeof makeLight>) {
  const n = 34, a = new Float32Array(n * 4); let s = 21; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let i = 0; i < n; i++) { const sd = r() < 0.5 ? -1 : 1; a.set([sd * (3.5 + r() * 15), -4.8 + r() * 3.2 - (i % 5 === 0 ? 0 : 0.6), r(), 1.5 + r() * 2.4], i * 4) }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...light, uM: { value: new THREE.Matrix4() }, uRun: { value: 0 }, uShow: { value: 1 } },
    vertexShader: `attribute vec4 aP; uniform mat4 uM; uniform float uRun; varying vec2 q; varying float a,sd,lw; void main(){ q=position.xy; sd=aP.x*.37+aP.w; float z=fract(aP.z-uRun*.028); float zz=mix(-22.,34.,z); a=smoothstep(0.,.2,z)*smoothstep(1.,.75,z); vec4 v=viewMatrix*uM*vec4(aP.x,aP.y,zz,1.); v.xy+=position.xy*aP.w*vec2(1.7,.62); lw=position.y; a*=smoothstep(2.,7.,-v.z); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `precision highp float; varying vec2 q; varying float a,sd,lw; uniform sampler2D uNoise; uniform float uTime,uShow; uniform vec3 uMoon,uSky; ${TONE} void main(){ float n=texture2D(uNoise,q*vec2(.21,.11)+vec2(sd,sd*1.7)).r*.65+texture2D(uNoise,q*vec2(.6,.33)+sd+uTime*.004).g*.35; float d=smoothstep(1.,.15,length(q)+(n-.5)*1.15); vec3 c=mix(vec3(.05,.10,.19),vec3(.30,.45,.60),smoothstep(-.5,.7,lw+(n-.5)*1.4)); gl_FragColor=finish(c*.85,d*a*.5*uShow); }` })); m.frustumCulled = false; m.renderOrder = 4; return m
}
/** One lantern on every place: bright where he has been, waiting where he has not. */
function makeLamps(light: ReturnType<typeof makeLight>) {
  const g = new THREE.BufferGeometry(), P = ROUTE.slice(1); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => p.v.map(c => c * (R + 0.25))), 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(P.flatMap(p => [p.index, p.type === 'VIA' ? 0.55 : 1]), 2))
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...light, uHead: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec2 aI; uniform float uHead,uPx,uTime; varying vec4 c; void main(){ vec4 v=viewMatrix*vec4(position,1.); float been=step(aI.x,uHead),d=-v.z; c=vec4(mix(vec3(.5,.68,.9)*.7,vec3(1.,.6,.2)*1.5,been)*aI.y,1.); c.a=smoothstep(9.,34.,d)*(.8+.2*sin(uTime*1.3+aI.x)); vec3 n=normalize(position); c.a*=smoothstep(.0,.12,dot(n,normalize(cameraPosition-position))); gl_Position=projectionMatrix*v; gl_PointSize=uPx*mix(16.,24.,been)*aI.y*clamp(120./d,.55,1.6); }`,
    fragmentShader: `varying vec4 c; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(c.rgb*c.a*(smoothstep(.3,.0,r)*2.2+exp(-r*5.)*.7*smoothstep(1.,.6,r)),1.); }` })); m.frustumCulled = false; m.renderOrder = 5; return m
}
