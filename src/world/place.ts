import * as THREE from 'three'
import { LANDED_MS, TAKEOFF_MS, type RoutePoint } from '../clock/clock'
import { fetchMini, makeLight, makeMini, TONE, type Light, type Mini, type MiniMeta } from './mini'
import type { Team } from './team'
import type { Rig } from './rig'

/** A stop seen from the ground: one baked scene, the landmark behind it, a real night sky, and Santa circling and landing. */
export interface PlaceMeta extends MiniMeta {
  /** What the camera looks at, how far away it stands, how high it looks from (radians), and its fov. */
  focus: [number, number, number]; dist: number; pitch: number; fov?: number
  /** Where the sleigh lands: x, y, z and heading (radians, 0 = towards +z). */
  land: [number, number, number, number]
  /** Where the landmark miniature stands and how large. viewFrom is turned towards the camera automatically. */
  landmark: { x: number; y: number; z: number; s: number; turn?: number } | null
  /** Circle flown around the landmark: centre, radius, height. */
  circle: { x: number; y: number; z: number; r: number }
  /** The way down and up. from: how much of the circle is left when he starts to come down (radians); drop: under 1 stays high for longer; glide: how far out he lines up; over: the part of the ten seconds after which he is right above his place and only sinks; lift: how far he rises before he sets off. */
  fly?: { from?: number; drop?: number; glide?: number; over?: number; lift?: number }
  /** Things that can be tapped. */
  hot?: { id: string; label: string; p: [number, number, number]; r: number }[]
  palette: [string, string, string]
  snow?: boolean; sea?: boolean; teamScale?: number
}
export const DIVE_MS = 6000, CIRCLE_END = 34000, LAND_END = LANDED_MS, LEAVE = TAKEOFF_MS, RISE_END = 297000
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }
const HOT = 8
/**
 * What is special about flying into one stop, worked out with tools/clearance.mjs so that he touches nothing. move is added to the scene's own landing place
 * (x, y, z, heading), up to the height of the circle; the rest is PlaceMeta.fly.
 */
const OWN: Record<string, NonNullable<PlaceMeta['fly']> & { move?: [number, number, number, number]; up?: number }> = {
  kiritimati: { move: [-0.016, 0, 0.067, 0.06] },
  auckland: { move: [-0.017, 0, 0.067, 0.06], drop: 0.58 },
  suva: { move: [-0.016, 0, 0.047, 0.06], drop: 0.7 },
  sydney: { move: [-0.052, -0.01, 0.2, 0.25] },
  'port-moresby': { move: [0.033, 0, 0.114, -0.12] },
  tokyo: { move: [0.095, -0.01, 0.13, -0.25], up: 1, from: 1.4, drop: 0.58, over: 0.76, lift: 1.5 },
  seoul: { move: [-0.081, -0.01, 0.065, 0.12], from: 1.7, glide: 2.5, over: 0.76 },
  'san-fernando': { move: [-0.121, 0, -0.07, 0] },
  'ho-chi-minh-city': { move: [-0.14, -0.01, 0.032, 0.12], drop: 0.58 },
  kochi: { move: [-0.016, 0, 0.047, 0.06] },
  lalibela: { move: [-0.047, -0.01, 0.221, 0.25], drop: 0.7, over: 0.88 },
  nairobi: { move: [-0.046, -0.01, 0.081, 0.18], over: 0.88 },
  kyiv: { move: [-0.05, 0, -0.087, 0], drop: 0.7, over: 0.88 },
  'cape-town': { move: [0.182, 0.013, -0.261, 0.22], from: 1.7, drop: 0.7, over: 0.76 },
  lagos: { move: [0, -0.01, 0, 0], drop: 0.58, over: 0.88 },
  naples: { move: [-0.055, 0, 0.199, 0.25], drop: 0.7 },
  barcelona: { move: [0.037, -0.01, 0.164, -0.18], drop: 0.7 },
  london: { move: [0.032, 0, 0.114, -0.12] },
  accra: { move: [-0.213, -0.03, -0.01, 0.25], from: 1.4, drop: 0.7, over: 0.88, lift: 1.2 },
  reykjavik: { move: [0.033, 0, 0.057, -0.06] },
  praia: { move: [0, -0.01, 0, 0] },
  nuuk: { move: [-0.035, -0.02, 0.159, 0.18] },
  salvador: { move: [0.007, 0, -0.033, -0.06] },
  'buenos-aires': { move: [0, 0, 0.02, 0], from: 1.7, drop: 0.7, over: 0.76 },
  caracas: { move: [-0.065, -0.01, 0.196, 0.25], drop: 0.7 },
  'san-juan': { move: [-0.015, -0.01, 0.084, 0.12] },
  bogota: { move: [0.074, 0.01, 0.258, -0.18], drop: 0.7 },
  kingston: { move: [0.017, 0, 0.01, 0] },
  'new-orleans': { move: [-0.038, -0.01, 0.144, 0.18] },
  oaxaca: { move: [0.16, -0.01, 0.277, 0], from: 1.7, drop: 0.7, over: 0.76 },
  vancouver: { move: [-0.033, 0, 0.094, 0.12] },
  anchorage: { move: [-0.027, 0, 0.116, 0.12] },
  honolulu: { move: [0.032, 0, 0.094, -0.12] },
  'pago-pago': { move: [0.033, 0, 0.037, -0.06], from: 1.7 },
}

export class Place {
  scene = new THREE.Scene(); light: Light = makeLight(); mini!: Mini; landmark?: Mini; meta!: PlaceMeta; hot = { value: Array.from({ length: HOT }, () => new THREE.Vector4(0, -99, 0, 0)) }; hotR = { value: new Float32Array(HOT) }
  private sky: THREE.Mesh; private flakes?: THREE.Points; id: string; cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, dist: 6 }; parked = 0; private glow = { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }; fireworks: THREE.Points
  extra = new THREE.Group()
  constructor(public point: RoutePoint, private base: string) {
    this.id = point.id; this.light.uFogCol.value.set('#0d1f3a'); this.sky = this.makeSky(); this.scene.add(this.sky, this.extra); this.fireworks = makeFireworks(this.light); this.fireworks.visible = false; this.scene.add(this.fireworks)
  }
  async load() {
    const [d, l] = await Promise.all([fetchMini(`${this.base}pl/${this.id}.bin`), fetchMini(`${this.base}lm/${this.id}.bin`).catch(() => null)])
    this.mini = makeMini(d, this.light); this.meta = structuredClone(d.head.meta as PlaceMeta); const m = this.meta, own = OWN[this.id]
    if (own) { const { move, up = 0, ...fly } = own; m.fly = { ...m.fly, ...fly }; m.circle.y += up; move?.forEach((v, i) => (m.land[i] += v)) }
    const mat = this.mini.solid.material as THREE.ShaderMaterial; mat.uniforms.uHot = this.hot; mat.uniforms.uHotR = this.hotR
    mat.vertexShader = mat.vertexShader.replace('void main(){', `uniform vec4 uHot[${HOT}]; uniform float uHotR[${HOT}]; varying float vHot; void main(){ vHot=0.;`).replace('vCol=aCol;', `for(int i=0;i<${HOT};i++){ float hd=length(p.xz-uHot[i].xz); float k=uHot[i].w*smoothstep(uHotR[i],uHotR[i]*.6,hd)*step(uHot[i].y-.05,p.y)*step(p.y,uHot[i].y+uHotR[i]*2.2); p.y+=k*abs(sin(uTime*7.+float(i)))*.035; vHot=max(vHot,k); } vCol=aCol;`)
    mat.fragmentShader = mat.fragmentShader.replace('varying float vTw;', 'varying float vTw; varying float vHot;').replace('vec3 col=alb*light;', 'light+=vec3(1.,.78,.5)*vHot*1.1; vec3 col=alb*light;')
    m.hot?.forEach((h, i) => { if (i < HOT) { this.hot.value[i].set(...h.p, 0); this.hotR.value[i] = h.r } }); this.scene.add(this.mini.group)
    if (l && m.landmark) { const lm = (this.landmark = makeMini(l, this.light, m.landmark.s)); const lu = (lm.solid.material as THREE.ShaderMaterial).uniforms; lu.uWarm = { value: 1.9 }; lu.uMoon = { value: this.light.uMoon.value.clone().multiplyScalar(1.7) }; lu.uSky = { value: this.light.uSky.value.clone().multiplyScalar(1.7) }; lm.group.position.set(m.landmark.x, m.landmark.y, m.landmark.z); lm.group.rotation.y = Math.PI + (l.head.meta.viewFrom * Math.PI) / 180 + (m.landmark.turn ?? 0); this.scene.add(lm.group) }
    m.palette.forEach((c, i) => this.glow.value[i].set(c)); const far = m.radius; this.light.uFog.value.set(far * 1.1, far * 3.4, 0.86)
    if (m.snow) { this.flakes = makeFlakes(this.light, m.radius); this.scene.add(this.flakes) }
  }
  /** The real Moon and Sun, turned into this place's own directions (x east, y up, z south). */
  setSky(moon: number[], sun: number[]) {
    const up = new THREE.Vector3(...this.point.v), n = new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize(), e = new THREE.Vector3().crossVectors(n, up).normalize(), loc = (a: number[]) => { const v = new THREE.Vector3(...(a as [number, number, number])); return new THREE.Vector3(v.dot(e), v.dot(up), -v.dot(n)) }
    const face = (this.meta.viewFrom * Math.PI) / 180 // turn the compass so that the camera's side is +z
    const turn = (v: THREE.Vector3) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), face - Math.PI)
    const m = turn(loc(moon)); m.y = Math.max(m.y, 0.32); this.light.uMoonDir.value.copy(m.normalize()); void sun
  }
  /** Where Santa is, ms after arriving, which way the team points (h, level) and how far it tips up or down (tip). A pure function of time, like everything else about him. */
  santa(ms: number, calm: boolean) {
    const m = this.meta, C = m.circle, L = new THREE.Vector3(m.land[0], m.land[1], m.land[2]), head = new THREE.Vector3(Math.sin(m.land[3]), 0, Math.cos(m.land[3])), { from = 2, drop = 0.85, glide = 4, over = 1, lift = 0.9 } = m.fly ?? {}
    // He circles the way round that brings him to the landing place already facing along it, so the long team never has to swing about over the houses.
    const w = ((Math.sin(m.land[3]) < 0 ? -1 : 1) * Math.PI * 2) / 11000, a1 = Math.atan2(L.x - C.x, L.z - C.z) - Math.sign(w) * from, T = LAND_END - CIRCLE_END, ang = (t: number) => a1 + (t - CIRCLE_END) * w, at = (t: number) => { const a = ang(t); return new THREE.Vector3(C.x + Math.sin(a) * C.r, C.y + Math.sin(a * 2) * 0.25, C.z + Math.cos(a) * C.r) }
    const path = (t: number): { p: THREE.Vector3; h: THREE.Vector3 } => {
      if (t < CIRCLE_END) { const a = ang(t) + (Math.sign(w) * Math.PI) / 2; return { p: at(t), h: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) } }
      if (t < LAND_END) { // one even curve, slowing down all the way; he is over the landing place while still above the trees, and sinks the last bit almost straight down
        const e = (t - CIRCLE_END) / T, u = 1 - Math.pow(1 - Math.min(1, e / over), 2), u2 = u * u, u3 = u2 * u, p0 = at(CIRCLE_END), v0 = path(CIRCLE_END - 1).h.multiplyScalar(Math.abs(w) * C.r * T * over * 0.5), v1 = head.clone().multiplyScalar(glide), y0 = p0.y - L.y
        const p = p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(v0, u3 - 2 * u2 + u).addScaledVector(L, 3 * u2 - 2 * u3).addScaledVector(v1, u3 - u2), h = p0.multiplyScalar(6 * u2 - 6 * u).addScaledVector(v0, 3 * u2 - 4 * u + 1).addScaledVector(L, 6 * u - 6 * u2).addScaledVector(v1, 3 * u2 - 2 * u).setY(0).normalize()
        return { p: p.setY(L.y + y0 * Math.pow(1 - smooth(e), drop) + 0.5 * Math.cos(a1 * 2) * w * T * e * Math.pow(1 - e, 4)), h }
      }
      if (t < LEAVE) { const e = (t - LAND_END) / 1000; return { p: calm || e > 1.6 ? L.clone() : L.clone().setY(L.y + 0.075 * Math.exp(-3 * e) * Math.abs(Math.sin(e * 6.5))), h: head } } // the runners touch, bounce and settle
      const e = (t - LEAVE) / (RISE_END - LEAVE); return { p: L.clone().addScaledVector(head, 26 * e * e * e + 3 * e * e).setY(L.y + lift * smooth(e / 0.22) + 13 * Math.pow(Math.max(0, e - 0.12), 2)), h: head } // up first, then away
    }
    const { p, h } = path(ms), q = path(ms + 60).p.sub(p), up = p.y - L.y, tip = ms > LAND_END - 60 && ms < LEAVE ? 0 : Math.atan2(q.y, Math.max(Math.hypot(q.x, q.z), 0.07)) * smooth(up / (ms < LEAVE ? 1.6 : 0.7)) // near the ground the team stays level: no reindeer noses, no runners in the roof
    const run = ms < CIRCLE_END ? 1 : ms < LAND_END ? smooth((LAND_END - ms) / 3500) : ms < LEAVE ? 0 : smooth((ms - LEAVE + 1500) / 2400), bank = Math.sign(w) * (ms < CIRCLE_END ? (calm ? 0.12 : 0.36) : ms < LAND_END ? (calm ? 0.12 : 0.36) * (1 - smooth((ms - CIRCLE_END) / 6000)) : 0)
    return { p, f: h.clone().multiplyScalar(Math.cos(tip)).setY(Math.sin(tip)), run, bank }
  }
  poseTeam(team: Team, ms: number, calm: boolean) {
    const s = this.santa(ms, calm), T = team.group, k = this.meta.teamScale ?? 0.17, f = s.f, up = new THREE.Vector3(0, 1, 0).applyAxisAngle(f, -s.bank), r = new THREE.Vector3().crossVectors(up, f).normalize(); up.crossVectors(f, r)
    T.scale.setScalar(k); T.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, f)); T.position.copy(s.p); T.updateMatrixWorld(); team.uRun.value = s.run; this.parked = 1 - s.run
    team.lampAt(this.light.uSanta.value); this.light.uSantaCol.value.set('#FFB24A').multiplyScalar(2.3 + s.run * 0.4); team.uFill.value = 1.05; team.noseAt(this.light.uNose.value); this.light.uNoseCol.value.setRGB(1, 0.1, 0.05).multiplyScalar(0.5); return s
  }
  /** Camera: slow drift around the scene, following Santa with the eyes while he flies. */
  pose(rig: Rig, ms: number, t: number, aspect: number, calm: boolean) {
    const m = this.meta, tall = aspect < 0.8, s = this.santa(ms, calm).p, top = tall ? 0.27 : 0.42, watch = ms < CIRCLE_END ? top : ms < LAND_END ? top - (top - 0.15) * smooth((ms - CIRCLE_END) / 9000) : ms > LEAVE ? 0.15 + 0.5 * smooth((ms - LEAVE) / 9000) : 0.15
    const fly = ms < CIRCLE_END ? 1 : ms < LAND_END ? 1 - smooth((ms - CIRCLE_END) / 9000) : ms > LEAVE ? smooth((ms - LEAVE) / 9000) : 0, yaw = rig.yaw + (calm ? 0 : Math.sin(t * 0.07) * (tall ? 0.1 : 0.2)), pitch = Math.max(0.02, Math.min(1.25, m.pitch + rig.pitch)), D = m.dist * (tall ? 1.3 : 1) * Math.min(3, rig.zoom) * (1 + 0.35 * fly)
    const arrive = calm ? 0 : Math.pow(1 - smooth((ms - DIVE_MS * 0.55) / (DIVE_MS * 0.75)), 2), F = new THREE.Vector3(...m.focus); F.y -= 0.13
    this.cam.pos.set(Math.sin(yaw) * Math.cos(pitch) * D, Math.sin(pitch) * D + arrive * 16, Math.cos(yaw) * Math.cos(pitch) * D + arrive * 6).add(F); this.cam.pos.y = Math.max(0.12, this.cam.pos.y); const free = rig.free ? 0 : 1, shut = calm ? 0 : smooth((ms - LAND_END + 7500) / 5000) * smooth((LAND_END + 9000 - ms) / 4500) * free; this.cam.look.copy(F).lerp(s, watch * free + (0.94 - watch * free) * shut); this.cam.look.y += 0.1 * shut; this.cam.fov = (m.fov ?? 38) * (tall ? 1.24 : 1) * (1 - 0.44 * shut); this.cam.dist = this.cam.pos.distanceTo(F)
  }
  update(t: number, dt: number, cam: THREE.PerspectiveCamera) {
    this.light.uTime.value = t; for (const h of this.hot.value) h.w = Math.max(0, h.w - dt * 0.35); this.sky.position.copy(cam.position)
    if (this.flakes) this.flakes.position.set(cam.position.x * 0.6, 0, cam.position.z * 0.6)
  }
  /** Which tappable thing is under a point on the screen? */
  pick(x: number, y: number, cam: THREE.PerspectiveCamera): string | null {
    let best: string | null = null, d = 1e9; const v = new THREE.Vector3(), h = innerHeight
    for (const q of this.meta.hot ?? []) { v.set(...q.p); v.y += q.r * 0.8; const depth = v.distanceTo(cam.position), px = Math.max(26, (q.r * 1.3 * h) / (2 * depth * Math.tan((cam.fov * Math.PI) / 360))); v.project(cam); if (v.z > 1) continue; const e = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - x, (0.5 - v.y * 0.5) * h - y); if (e < px && e / px < d) { d = e / px; best = q.id } }
    return best
  }
  pulse(id: string, amount = 1) { const i = (this.meta.hot ?? []).findIndex(h => h.id === id); if (i >= 0 && i < HOT) this.hot.value[i].w = amount }
  dispose() { this.mini?.dispose(); this.mini?.solid.geometry.dispose(); this.landmark?.dispose(); this.scene.clear() }
  private makeSky() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...this.light, uGlow: this.glow }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `precision highp float; varying vec3 d; uniform vec3 uMoonDir,uFogCol; uniform vec3 uGlow[3]; uniform sampler2D uNoise; uniform float uTime; ${TONE}
      float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 D=normalize(d); float y=max(D.y,0.); vec3 c=mix(vec3(.022,.062,.135),vec3(.0045,.011,.028),smoothstep(0.,.62,y)); float a=atan(D.x,D.z); c+=(uGlow[0]*(.5+.5*sin(a))+uGlow[1]*(.5-.5*sin(a)))*.055*exp(-y*7.); c=mix(uFogCol,c,smoothstep(-.02,.16,D.y));
        vec3 g=D*95.; vec3 id=floor(g); float r=h3(id); vec3 o=fract(g)-.5-(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.6; float s=step(.986,r)*smoothstep(.16,.0,length(o))*(.6+fract(r*991.)*3.2)*(.75+.25*sin(uTime*(1.+fract(r*77.)*2.)+r*300.)); c+=vec3(.8,.9,1.)*s*smoothstep(.06,.4,y);
        vec2 q=D.xz/(D.y+.22); float cl=texture2D(uNoise,q*.11+uTime*.0009).r*.6+texture2D(uNoise,q*.31-uTime*.0013).g*.4; cl=smoothstep(.5,.86,cl)*smoothstep(.03,.25,y); float md=max(dot(D,uMoonDir),0.); c=mix(c,vec3(.075,.125,.19)*(.55+pow(md,8.)*2.2),cl*.55);
        float an=acos(clamp(dot(D,uMoonDir),-1.,1.)); vec2 mq=vec2(dot(D,normalize(cross(uMoonDir,vec3(0.,1.,.01)))),dot(D,vec3(0.,1.,0.))-uMoonDir.y)/.034; float ma=texture2D(uNoise,mq*.17+.31).r*.6+texture2D(uNoise,mq*.6).g*.4; c=mix(c,vec3(.86,.93,1.)*(.62+.75*smoothstep(.3,.72,ma))*1.9,smoothstep(.0355,.0335,an)*(1.-cl*.5)); c+=vec3(.3,.46,.66)*(exp(-an*11.)*.3+exp(-an*3.)*.05); gl_FragColor=finish(c,1.); }` }))
    m.frustumCulled = false; m.renderOrder = -2; return m
  }
}
const rng = (s: number) => () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
export function makeFlakes(light: Light, R: number, n = 900, big = 1) {
  const r = rng(8), p = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * R * 2.2, r() * R, (r() - 0.5) * R * 2.2], i * 3); a.set([r(), r()], i * 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2))
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...light, uH: { value: R }, uPx: { value: 900 }, uAmount: { value: 1 }, uBig: { value: big } }, vertexShader: 'attribute vec2 aS; uniform float uTime,uH,uPx,uBig; varying float b; void main(){ vec3 p=position; p.y=mod(p.y-uTime*(.16+aS.x*.2),uH); p.x+=sin(uTime*.6+aS.y*40.)*.14; p.z+=cos(uTime*.5+aS.x*40.)*.14; vec4 v=modelViewMatrix*vec4(p,1.); b=smoothstep(0.,.8,-v.z)*smoothstep(uH,uH*.8,p.y); gl_Position=projectionMatrix*v; gl_PointSize=clamp((.011+.016*aS.y)*uBig*uPx/-v.z,1.,9.*uBig); }', fragmentShader: `varying float b; uniform float uAmount; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(vec3(.62,.76,.9),smoothstep(1.,.2,r)*b*.75*uAmount); }` })); m.frustumCulled = false; m.renderOrder = 8; return m
}
/** Slow, soft fireworks far behind the scene. At most one new burst a second: gentle on the eyes. */
function makeFireworks(light: Light) {
  const N = 7, K = 70, r = rng(4), d = new Float32Array(N * K * 3), a = new Float32Array(N * K * 2); for (let i = 0; i < N * K; i++) { const z = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - z * z), s = 0.75 + r() * 0.35; d.set([q * Math.cos(t) * s, z * s, q * Math.sin(t) * s], i * 3); a.set([Math.floor(i / K), r()], i * 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2))
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...light, uAt: { value: new THREE.Vector4(0, 6, -14, 7) }, uC: { value: [new THREE.Color('#FFB24A'), new THREE.Color('#ff6f91'), new THREE.Color('#6fd3ff')] }, uPx: { value: 900 } }, vertexShader: `attribute vec2 aS; uniform float uTime,uPx; uniform vec4 uAt; uniform vec3 uC[3]; varying vec3 c; float h(float n){ return fract(sin(n*127.1)*43758.5); } void main(){ float T=7.; float q=uTime+aS.x; float cy=floor(q/T); float a=(q-cy*T)/2.6; float s=h(aS.x+cy*7.3),s2=h(aS.x*3.1+cy*2.7); vec3 o=uAt.xyz+vec3((s-.5)*2.*uAt.w,(s2-.3)*2.6,(h(s*9.)-.5)*3.); float e=1.-exp(-a*3.2); vec3 p=o+position*e*(1.1+s*.9)-vec3(0.,a*a*.55,0.); float k=mod(aS.x+cy,3.); vec3 C=k<.5?uC[0]:k<1.5?uC[1]:uC[2]; float b=step(a,1.)*smoothstep(0.,.08,a)*pow(1.-min(a,1.),1.5)*(.6+.4*sin(uTime*9.*aS.y+aS.y*60.)); c=C*b*2.6; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=b>.001?clamp(.055*uPx/-v.z,1.5,12.):0.; }`, fragmentShader: `varying vec3 c; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(c*smoothstep(1.,0.,r),1.); }` })); m.frustumCulled = false; m.renderOrder = 1; return m
}
