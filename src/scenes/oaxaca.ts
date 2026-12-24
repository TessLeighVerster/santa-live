import * as THREE from 'three'
import { fetchMini, solidMaterial, TONE, type Light } from '../world/mini'
import type { SceneApi, SceneCode } from './types'
// The pinata swings on its rope as a real pendulum. Every tap or key press swings the stick: it sways, dents a little, and after a few hits
// it opens softly and sweets and paper rain down. A new one goes up by itself. Around it the calenda dances. Nothing can be failed.

// These four match actors/oaxaca-pinata.ts and places/oaxaca.ts
const TOP = new THREE.Vector3(0.32, 1.41, 1.0), LEN = 1.02, TIP = 0.262, HITS = 5
const GIRL = new THREE.Vector3(0.06, 0.013, 1.48), SHOULDER = 0.148, FLOOR = 0.022
const MONA = new THREE.Vector3(-0.52, 0.013, 1.24), MONO = new THREE.Vector3(-0.21, 0.013, 1.18), GLOBE = new THREE.Vector3(-0.71, 0.013, 0.52)
const PAPER = ['#ff3f97', '#ff8a1e', '#18bfb2', '#a552dc', '#ffc524', '#e8303f', '#5fc24a'].map(c => new THREE.Color(c))
const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }, F = (n: number) => n.toFixed(4)

const PINATA_VARS = /* glsl */ `
uniform float uHoist,uGrow,uBurst; uniform vec4 uDent[4]; uniform vec2 uHang;
vec3 about(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }`
const PINATA_POSE = /* glsl */ `
  if(an<19.5){ if(p.y<0.) p.y*=1.+uHoist/${F(LEN)}; }
  else {
    float id=an>39.5?an-40.:an-20., a=2.0196+id*.897598, tl=mod(id,2.)>.5?.34:-.2, sd=fract(id*.618+.23);
    vec3 dir=id<6.5?vec3(cos(a)*cos(tl),sin(a)*cos(tl),sin(tl)):vec3(id<7.5?-1.:1.,.15,0.), q=p+vec3(0.,${F(LEN)},0.), b=q;
    if(an>39.5){ b=dir*${F(TIP)}; float h=max(0.,b.y-q.y); q.xz+=uHang*h+vec2(sin(uTime*2.3+ph+h*18.),cos(uTime*1.9+ph*2.+h*15.))*h*.09; }
    float far=length(b); vec3 bn=b/max(far,1e-4);
    for(int i=0;i<4;i++){ float k=smoothstep(.62,1.,dot(bn,uDent[i].xyz))*uDent[i].w; q-=b*k; q+=vec3(-bn.y,bn.x,.4)*k*.5*max(0.,far-.09); }
    q*=uGrow;
    if(uBurst>0.){
      float T=uBurst,e=min(T,1.15); vec3 c0=id<6.5?dir*.165:dir*.045, ax=normalize(vec3(sd-.5,.35,fract(sd*7.)-.5)); float w=(2.2+3.*sd)*e*(sd>.5?1.:-1.);
      float y=max(c0.y+(.3+.45*sd)*T-1.7*T*T,-${F(TOP.y - LEN - FLOOR - 0.045)}); vec2 o=vec2(dir.x,dir.z*1.5+(fract(sd*13.)-.5)*.5)*.62*(1.-exp(-e*2.2));
      q=about(q-c0,ax,w)*smoothstep(3.6,2.6,T)+vec3(c0.x+o.x,y,c0.z+o.y); n=about(n,ax,w);
    }
    p=q-vec3(0.,${F(LEN)}+uHoist,0.);
  }`
const GIRL_VARS = 'uniform vec2 uArm; uniform float uLean;'
const GIRL_POSE = /* glsl */ `
  if(an==30.){ vec3 o=vec3(0.,${F(SHOULDER)},0.); vec3 q=p-o; float c=cos(uArm.y),s=sin(uArm.y); q=vec3(q.x,c*q.y+s*q.z,c*q.z-s*q.y); n=vec3(n.x,c*n.y+s*n.z,c*n.z-s*n.y); c=cos(uArm.x); s=sin(uArm.x); q=vec3(c*q.x+s*q.z,q.y,c*q.z-s*q.x); n=vec3(c*n.x+s*n.z,n.y,c*n.z-s*n.x); p=q+o; }
  if(an==33.) p.xz+=vec2(sin(uTime*2.1+ph),cos(uTime*1.7+ph))*.006;
  p.z+=uLean*p.y*p.y*3.;`
const GIANT_VARS = 'uniform float uSwing,uFlare,uBeat,uTwist;'
const GIANT_POSE = /* glsl */ `
  if(an==30.||an==31.){ float sd=an==30.?1.:-1.; vec3 o=vec3(sd*.066,.435,0.),q=p-o; float a=sd*(uSwing+.16*sin(uBeat+sd)),c=cos(a),s=sin(a); q=vec3(c*q.x-s*q.y,s*q.x+c*q.y,q.z); n=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z); a=.3*sin(uBeat*.5+sd*1.57)+uTwist*.5; c=cos(a); s=sin(a); p=o+vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z); }
  else if(an==32.){ float u=clamp((.34-p.y)/.27,0.,1.); p.xz*=1.+uFlare*u*u; p.y+=uFlare*u*u*.05; float a=-uTwist*u*.8,c=cos(a),s=sin(a); p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x); p.xz+=vec2(sin(uBeat*.5+p.y*9.),cos(uBeat*.5+p.y*9.))*.007*u; }
  else if(an==33.){ float h=max(0.,.49-p.y); p.x+=sign(p.x)*h*uFlare*1.1; p.xz+=vec2(sin(uBeat*.5),cos(uBeat*.5))*h*.1; }
  else if(an==34.) p.y+=max(0.,sin(uBeat+(p.x>0.?1.57:-1.57)))*.014;
  if(an!=34.){ float k=smoothstep(.1,.6,p.y); p.x+=sin(uBeat*.5)*.02*k; p.y+=abs(sin(uBeat*.5))*.009; }`

interface Giant { g: THREE.Group; home: THREE.Vector3; u: { uSwing: { value: number }; uFlare: { value: number }; uBeat: { value: number }; uTwist: { value: number } }; phase: number; face: number; last: number; every: number }
interface Sweet { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; ax: THREE.Vector3; w: number; age: number; life: number; s: number }

class Party {
  private root = new THREE.Group(); private rope = new THREE.Group(); private girl = new THREE.Group(); private globe = new THREE.Group(); private giants: Giant[] = []; private trash: { dispose(): void }[] = []
  // pendulum: where the pinata hangs (unit vector from the top of the rope), how fast it moves, and how the rope is twisted
  private d = new THREE.Vector3(0, -1, 0); private v = new THREE.Vector3(); private twist = 0; private spin = 0
  private u = { uHoist: { value: 0 }, uGrow: { value: 1 }, uBurst: { value: 0 }, uDent: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 1, 0, 0)) }, uHang: { value: new THREE.Vector2() } }; private dentTo = [0, 0, 0, 0]
  private arm = { uArm: { value: new THREE.Vector2(1.1, 1.1) }, uLean: { value: 0 } }; private swing = 9; private again = false; private struck = true; private joy = 0
  hits = 0; private down = -1; private rise = -1; private t = 0
  private sweets: Sweet[] = []; private candy?: THREE.InstancedMesh; private next = 0; private bits!: THREE.InstancedBufferGeometry; private bit = 0; private paper!: THREE.Mesh
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Vector3(); private seed = 77
  constructor(private api: SceneApi) {}
  private rnd(a = 1, b?: number) { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; const r = (this.seed >>> 0) / 4294967296; return b === undefined ? r * a : a + r * (b - a) }

  async load() {
    const L = this.api.place.light, base = import.meta.env.BASE_URL, [pin, girl, mona, mono, globe, sweet] = await Promise.all(['pinata', 'child', 'mona', 'mono', 'marmota', 'sweet'].map(n => fetchMini(`${base}ac/oaxaca-${n}.bin`).catch(() => null)))
    const solid = (d: NonNullable<typeof pin>, to: THREE.Group, fill: number, extra?: string, pose?: string, uniforms: Record<string, THREE.IUniform> = {}) => { const m = new THREE.Mesh(d.solid, solidMaterial(L, { scale: 3, extra, pose, uniforms: { uFill: { value: fill }, ...uniforms } })); m.frustumCulled = false; to.add(m); this.trash.push(m.material as THREE.Material) }
    this.rope.position.copy(TOP); if (pin) solid(pin, this.rope, 0.5, PINATA_VARS, PINATA_POSE, this.u)
    this.girl.position.copy(GIRL); if (girl) solid(girl, this.girl, 0.3, GIRL_VARS, GIRL_POSE, this.arm)
    for (const [d, home, scale, face, phase, every] of [[mona, MONA, 0.95, 0.28, 0, 9.5], [mono, MONO, 0.86, 0.05, 2.2, 12.5]] as const) if (d) { const g = new THREE.Group(), u = { uSwing: { value: 0.2 }, uFlare: { value: 0 }, uBeat: { value: 0 }, uTwist: { value: 0 } }; g.scale.setScalar(scale); solid(d, g, 0.3, GIANT_VARS, GIANT_POSE, u); this.giants.push({ g, home, u, phase, face, last: face, every }); this.root.add(g) }
    this.globe.position.copy(GLOBE); if (globe) solid(globe, this.globe, 0.25); this.root.add(this.rope, this.girl, this.globe)
    if (sweet) this.makeSweets(sweet.solid, L); this.makePaper(L); this.frame(0, 0); this.api.place.scene.add(this.root)
  }
  private makeSweets(from: THREE.BufferGeometry, L: Light) {
    const n = 84, g = from.clone(), tint = new Float32Array(n * 3), m = solidMaterial(L, { scale: 3, extra: 'attribute vec3 aTint;', uniforms: { uFill: { value: 0.55 } } }); m.vertexShader = m.vertexShader.replace('vCol=aCol;', 'vCol=vec4(aCol.rgb*sqrt(aTint),aCol.a);')
    for (let i = 0; i < n; i++) { const c = PAPER[i % PAPER.length]; tint.set([c.r, c.g, c.b], i * 3); this.sweets.push({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), q: new THREE.Quaternion(), ax: new THREE.Vector3(0, 1, 0), w: 0, age: 99, life: 1, s: 0 }) }
    g.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3)); this.candy = new THREE.InstancedMesh(g, m, n); this.candy.frustumCulled = false; this.candy.visible = false; this.root.add(this.candy); this.trash.push(g, m, this.candy)
  }
  private makePaper(L: Light) {
    const n = 240, g = (this.bits = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -0.7, 0, 1, -0.7, 0, 1, 0.7, 0, -1, 0.7, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    for (const [k, w] of [['aAt', 4], ['aV', 4], ['aC', 4]] as const) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * w).fill(k === 'aAt' ? -999 : 0), w); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at) } g.instanceCount = n
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: L.uTime, uDirect: L.uDirect }, vertexShader: `attribute vec4 aAt,aV,aC; uniform float uTime; varying vec3 c;
      void main(){ float s=uTime-aAt.w; float on=step(0.,s)*step(s,aV.w); float k=aC.w*6.2831; vec3 p=aAt.xyz+aV.xyz*(1.-exp(-s*2.6))/2.6; p.y-=.2*s+.1*max(0.,s-.6); p.xz+=vec2(sin(s*2.4+k),cos(s*2.+k*3.))*.035*min(s,1.); float low=step(p.y,${F(FLOOR)}); p.y=max(p.y,${F(FLOOR)});
        float a=(s*(3.+aC.w*4.)+k)*(1.-low)+1.5708*low,b=s*2.+k*2.; vec3 q=vec3(position.x,position.y*cos(a),position.y*sin(a)); q=vec3(q.x*cos(b)+q.z*sin(b),q.y,q.z*cos(b)-q.x*sin(b)); p+=q*.0125*on*smoothstep(aV.w,aV.w-.8,s);
        c=aC.rgb*(.55+.75*abs(cos(a+.6))); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `varying vec3 c; ${TONE} void main(){ gl_FragColor=finish(c,1.); }` })
    this.paper = new THREE.Mesh(g, m); this.paper.frustumCulled = false; this.root.add(this.paper); this.trash.push(g, m)
  }

  /** The middle of the pinata, in the scene. */
  private bob(o = this.a) { return o.copy(this.d).multiplyScalar(LEN + this.u.uHoist.value).add(TOP) }
  private confetti(at: THREE.Vector3, n: number, speed: number, up: number) {
    const A = this.bits.getAttribute('aAt') as THREE.InstancedBufferAttribute, V = this.bits.getAttribute('aV') as THREE.InstancedBufferAttribute, C = this.bits.getAttribute('aC') as THREE.InstancedBufferAttribute, now = this.api.place.light.uTime.value
    for (let i = 0; i < n; i++) { const j = this.bit++ % A.count, a = this.rnd(6.283), r = Math.sqrt(this.rnd()) * speed, c = PAPER[j % PAPER.length]; A.setXYZW(j, at.x + this.rnd(-0.07, 0.07), at.y + this.rnd(-0.07, 0.07), at.z + this.rnd(-0.07, 0.07), now + this.rnd(0.06)); V.setXYZW(j, Math.cos(a) * r, up * this.rnd(0.2, 1.1), Math.sin(a) * r, this.rnd(3.2, 6.5)); C.setXYZW(j, c.r, c.g, c.b, this.rnd()) } A.needsUpdate = V.needsUpdate = C.needsUpdate = true
  }
  private spill(at: THREE.Vector3, n: number, speed: number, up: number) {
    if (!this.candy) return; this.candy.visible = true
    for (let i = 0; i < n; i++) { const s = this.sweets[this.next++ % this.sweets.length], a = this.rnd(6.283), r = Math.sqrt(this.rnd(0.04, 1)) * speed; s.p.copy(at).add(this.e.set(this.rnd(-0.07, 0.07), this.rnd(-0.07, 0.07), this.rnd(-0.07, 0.07))); s.v.set(Math.cos(a) * r, up * this.rnd(0.1, 1), Math.sin(a) * r + 0.12); s.ax.set(this.rnd(-1, 1), this.rnd(-1, 1), this.rnd(-1, 1)).normalize(); s.w = this.rnd(4, 11); s.age = -this.rnd(0.12); s.life = this.rnd(6.5, 10); s.s = this.rnd(0.85, 1.25) }
  }

  /** Swing the stick. Quick taps are remembered, so none is lost. */
  strike() { if (this.swing < 0.26) { this.again = true; return } this.swing = 0; this.struck = false; this.again = false; this.api.sound.shot('whoosh', { pitch: this.rnd(1.2, 1.5), gain: 0.35 }) }
  private land() {
    const at = this.bob(this.b), calm = this.api.calm, k = calm ? 0.35 : 1
    if (this.down >= 0 || this.rise >= 0) { this.joy = Math.max(this.joy, 0.5); return } // nothing up there just now: she swings at the air and laughs
    const push = new THREE.Vector3(at.x - this.girl.position.x, 0, at.z - this.girl.position.z).normalize(); this.v.addScaledVector(push, 0.95 * k).add(this.e.set(this.rnd(-0.22, 0.22) * k, 0, this.rnd(-0.12, 0.12) * k)); if (this.v.length() > 1.35 * k) this.v.setLength(1.35 * k); this.spin += this.rnd(0.7, 1.3) * (this.rnd() < 0.5 ? -1 : 1) * k
    this.hits++; this.api.sound.shot('crack', { pitch: this.rnd(0.9, 1.15), gain: 0.75 + this.hits * 0.05 }); this.api.place.pulse('pinata', calm ? 0.12 : 0.55)
    const i = (this.hits - 1) % 4, from = this.e.copy(push).negate().setY(this.rnd(-0.75, 0.25)).applyQuaternion(this.q.copy(this.rope.quaternion).invert()).normalize(), D = this.u.uDent.value[i]; D.set(from.x, from.y, from.z, 0); this.dentTo[i] = 0.2 + this.hits * 0.035
    const hit = this.a.copy(at).addScaledVector(push, -0.13); this.confetti(hit, calm ? 6 : 16, 0.55, 0.5)
    if (this.hits >= HITS) this.open(); else { if (this.hits > 1) this.spill(hit, 2, 0.25, 0.3); if (this.hits === 1) this.api.say('The piñata swings.') }
  }
  private open() {
    const at = this.bob(this.b), calm = this.api.calm; this.down = 0; this.hits = 0; this.joy = 1; this.api.sound.shot('pop', { pitch: 0.8 }); this.api.sound.shot('cheer'); this.api.place.pulse('pinata', calm ? 0.2 : 1)
    this.confetti(at, calm ? 70 : 170, 1.15, 1.5); this.spill(at, calm ? 36 : 66, 0.95, 1.05); this.api.say('It opens! Sweets and paper rain down.')
  }

  frame(dt: number, t: number) {
    this.t = t; const calm = this.api.calm; for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) this.step(Math.min(left, 1 / 120))
    // the stick
    this.swing += dt; if (!this.struck && this.swing >= 0.15) { this.struck = true; this.land() } if (this.again && this.swing >= 0.26) this.strike()
    // breaking, waiting, and hoisting the next one
    if (this.down >= 0) { this.down += dt; this.u.uBurst.value = Math.max(0.001, this.down); if (this.down > 6.5) { this.down = -1; this.rise = 0; this.u.uBurst.value = 0; this.dentTo.fill(0); for (const D of this.u.uDent.value) D.w = 0; this.api.sound.shot('chime', { pitch: 1.1, gain: 0.6 }); this.api.say('A new piñata goes up.') } }
    if (this.rise >= 0) { this.rise += dt; const r = this.rise, e = ease((r - 0.55) / 2.1); this.u.uGrow.value = Math.min(1, ease(r / 0.5) * (1 + 0.12 * Math.sin(Math.min(1, r / 0.5) * Math.PI))); this.u.uHoist.value = 0.16 * (1 - e) - (calm ? 0 : 0.02 * Math.sin(Math.PI * Math.min(1, Math.max(0, (r - 2.65) / 0.5)))); if (r > 3.2) { this.rise = -1; this.u.uHoist.value = 0; this.u.uGrow.value = 1 } }
    this.u.uDent.value.forEach((D, i) => { D.w += (this.dentTo[i] - D.w) * Math.min(1, dt * 22) })
    // hang the pinata
    this.q.setFromAxisAngle(this.e.set(0, 1, 0), this.twist); this.rope.quaternion.setFromUnitVectors(this.a.set(0, -1, 0), this.d).multiply(this.q); const down = this.a.set(0, -1, 0).applyQuaternion(this.q.copy(this.rope.quaternion).invert()), drag = this.b.copy(this.v).applyQuaternion(this.q); this.u.uHang.value.set(down.x - drag.x * 0.35, down.z - drag.z * 0.35)
    const at = this.bob(this.b), hot = this.api.place.meta.hot?.[0]; if (hot) { hot.r = 0.3; hot.p[0] = at.x; hot.p[1] = at.y - 0.24; hot.p[2] = at.z }
    this.girlFrame(dt, t, at); this.dance(dt, t); this.fall(dt)
  }
  private step(h: number) {
    const L = LEN + this.u.uHoist.value, w = 3, g = w * w * L, calm = this.api.calm, breeze = calm ? 0 : 0.05
    const f = this.e.set(Math.sin(this.t * 0.9) * breeze, -g, Math.cos(this.t * 0.67) * breeze), along = f.dot(this.d); f.addScaledVector(this.d, -along) // the rope takes the pull along itself
    this.v.addScaledVector(f, h).multiplyScalar(Math.exp(-h * (calm ? 1.2 : 0.42))); this.d.addScaledVector(this.v, h / L).normalize(); this.v.addScaledVector(this.d, -this.v.dot(this.d))
    if (this.d.y > -0.8) { this.d.y = -0.8; this.d.normalize(); this.v.multiplyScalar(0.6) }
    this.spin += (-this.twist * 5.2 - this.spin * 0.7) * h; this.twist = Math.max(-0.7, Math.min(0.7, this.twist + this.spin * h))
  }
  private girlFrame(dt: number, t: number, at: THREE.Vector3) {
    const calm = this.api.calm, s = this.swing, G = this.girl, idle = calm ? 0 : 1, dx = at.x - G.position.x, dz = at.z - G.position.z, want = Math.atan2(dx, dz); G.rotation.y += (want - G.rotation.y) * Math.min(1, dt * 7)
    const reach = Math.atan2(at.y - SHOULDER - 0.03, Math.max(0.16, Math.hypot(dx, dz) - 0.1)), back = 1.15 + 0.18 * Math.sin(t * 1.3) * idle, high = 1.08 + 0.1 * Math.sin(t * 1.9) * idle
    let yaw = back, pitch = high, lean = 0; if (s < 0.3) { const e = s / 0.3; yaw = back + (-0.75 - back) * ease(e * 1.05); pitch = high + (reach - high) * ease(e * 2.2); lean = Math.sin(Math.PI * e) } else if (s < 0.85) { const e = ease((s - 0.3) / 0.55); yaw = -0.75 + (back + 0.75) * e; pitch = reach + (high - reach) * e }
    this.arm.uArm.value.set(yaw, pitch); this.arm.uLean.value = lean * 0.4; this.joy = Math.max(0, this.joy - dt / 3); G.position.set(GIRL.x + Math.sin(want) * lean * 0.05, GIRL.y + (calm ? 0 : Math.abs(Math.sin(t * 7)) * 0.045 * Math.min(1, this.joy * 1.6)), GIRL.z + Math.cos(want) * lean * 0.05)
  }
  /** The giants sway to the band and spin now and then; their loose arms fly out. The globe bobs on its pole. */
  private dance(dt: number, t: number) {
    const calm = this.api.calm
    for (const G of this.giants) {
      const p = t + G.phase, beat = p * (calm ? 1.6 : 4.4), c = (p % G.every) / 2.2, turn = calm || c >= 1 ? 0 : ease(c) * Math.PI * 2, y = G.face + Math.sin(p * 0.8) * (calm ? 0.1 : 0.34) + turn; let speed = dt > 0 ? (y - G.last) / dt : 0; if (Math.abs(speed) > 9) speed = 0; G.last = c >= 1 ? G.face + Math.sin(p * 0.8) * (calm ? 0.1 : 0.34) : y
      const k = Math.min(1, dt * 6), fast = Math.min(1, Math.abs(speed) / 4); G.u.uBeat.value = beat; G.u.uSwing.value += (0.14 + fast * 1.15 - G.u.uSwing.value) * k; G.u.uFlare.value += (fast * 0.42 - G.u.uFlare.value) * k; G.u.uTwist.value += (Math.max(-1, Math.min(1, speed / 6)) - G.u.uTwist.value) * k
      G.g.rotation.set(0, y, 0); G.g.position.set(G.home.x + Math.sin(p * 0.55) * (calm ? 0 : 0.035), G.home.y, G.home.z + Math.cos(p * 0.43) * (calm ? 0 : 0.045))
    }
    this.globe.rotation.set(calm ? 0 : Math.sin(t * 1.1) * 0.03, 0.15 + Math.sin(t * 0.5) * (calm ? 0.1 : 0.45), calm ? 0 : Math.sin(t * 2.2) * 0.045); this.globe.position.y = GLOBE.y + (calm ? 0 : Math.abs(Math.sin(t * 2.2)) * 0.012)
  }
  private fall(dt: number) {
    const C = this.candy; if (!C?.visible) return; let any = false
    this.sweets.forEach((s, i) => {
      s.age += dt; const live = s.age < s.life; if (live) any = true
      if (live && s.age > 0) { const floor = FLOOR + 0.012; if (s.p.y > floor || s.v.y > 0) { s.v.y -= 3.1 * dt; s.p.addScaledVector(s.v, dt); s.q.premultiply(this.q.setFromAxisAngle(s.ax, s.w * dt)); if (s.p.y <= floor) { s.p.y = floor; if (s.v.y < -0.35) { s.v.y *= -0.38; s.w *= 0.6 } else { s.v.y = 0; s.w = 0 } s.v.x *= 0.62; s.v.z *= 0.62 } } }
      const k = live && s.age > 0 ? s.s * Math.min(1, s.age / 0.08) * ease((s.life - s.age) / 0.6) : 0; C.setMatrixAt(i, this.m.compose(s.p, s.q, this.e.setScalar(k)))
    }); C.instanceMatrix.needsUpdate = true; if (!any) C.visible = false
  }
  stop() { this.root.removeFromParent(); for (const x of this.trash) x.dispose() }
}

let party: Party | null = null, coming: Party | null = null, where: SceneApi['place'] | null = null
// the hot spot follows the pinata while the scene runs; this remembers where it was
const homes = new WeakMap<SceneApi['place'], { p: [number, number, number]; r: number }>()
const restore = (place: SceneApi['place'] | null) => { const h = place?.meta.hot?.[0], o = place && homes.get(place); if (h && o) { h.p = [...o.p]; h.r = o.r } }
const swing = () => party?.strike()
export const scene: SceneCode = {
  async start(api) {
    const me = (coming = new Party(api)), h = api.place.meta.hot?.[0]; where = api.place; if (h && !homes.has(api.place)) homes.set(api.place, { p: [...h.p], r: h.r })
    await me.load(); if (coming === me) party = me; else { me.stop(); if (where !== api.place) restore(api.place) } // he may have flown on while this was loading
  },
  update(dt, t) { party?.frame(dt, t) },
  tap(id) { if (id === 'pinata') swing() },
  tray: [{ id: 'pinata', label: 'Swing at the piñata', run: swing }],
  stop() { restore(where); party?.stop(); party = coming = null; where = null },
}
