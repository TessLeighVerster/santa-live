import * as THREE from 'three'
import { fetchMini, solidMaterial, TONE, type Light, type MiniData } from './mini'
import { COAT, flank, headOf, HERD, HERD_VERT, herdTable, LEAD, SHAPE } from './herd'

/** Santa, sleigh and nine reindeer. The reindeer are one shape with a bending skin, drawn nine times. */
export const DEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph']
/** Joints of a standing reindeer as [height, forward], from the shoulder or hip down to the fetlock. The model in actors/herd.ts is built around them. */
const FRONT = [[0.76, 0.255], [0.575, 0.235], [0.315, 0.258], [0.1, 0.255]], BACK = [[0.8, -0.31], [0.605, -0.215], [0.35, -0.4], [0.1, -0.378]], NECK = [0.86, 0.33], POLL = [1.13, 0.51]
const v2 = (p: number[]) => `vec2(${p[0].toFixed(3)},${p[1].toFixed(3)})`
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/**
 * How much each point of the coat follows a joint, from 0 to 1, rising smoothly across the joint so that the skin bends instead of breaking.
 * aBend: shoulder or hip, elbow or stifle, knee or hock, fetlock. aPart: which leg (0..3), neck, head, and left or right (1) against the middle (0), where the skin follows both legs.
 */
function follow(g: THREE.BufferGeometry, apart = 0) {
  const P = g.getAttribute('position'), M = g.getAttribute('aMat'), n = P.count, bend = new Float32Array(n * 4), part = new Float32Array(n * 4)
  const bar = (x: number, y: number, z: number, a: number[], b: number[], ra: number, rb: number) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - ra - (rb - ra) * t }
  for (let i = 0; i < n; i++) {
    const an = Math.round(M.getW(i) * 255); if (an > 32 && an < 36) P.setX(i, P.getX(i) - (an - 32) * apart); else if (an === 37) P.setX(i, P.getX(i) + apart) // parts that only some animals wear are stored side by side
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X = Math.abs(x)
    if (an >= 10 && an < 14) { bend.set([1, 1, 1, 1], i * 4); part.set([an - 10, 0, 0, 1], i * 4); continue }
    if (an === 14 || an === 15 || an >= 30) { part.set([0, 1, 1, 0], i * 4); continue }
    const fore = z > -0.05, J = fore ? FRONT : BACK
    const near = fore ? Math.min(bar(X, y, z, [0.078, 0.86, 0.2], [0.098, 0.705, 0.285], 0.055, 0.08), bar(X, y, z, [0.098, 0.705, 0.285], [0.092, 0.575, 0.235], 0.075, 0.056)) : Math.min(bar(X, y, z, [0.068, 0.815, -0.315], [0.1, 0.605, -0.215], 0.11, 0.078), bar(X, y, z, [0.085, 0.74, -0.4], [0.094, 0.56, -0.325], 0.075, 0.045))
    const leg = Math.max((1 - soft(0, 0.1, near)) * ((fore ? 0.2 : 0.7) + (fore ? 0.8 : 0.3) * soft(0, 0.055, X)) * (fore ? 1 : 1 - soft(-0.17, -0.06, z)), 1 - soft(fore ? 0.47 : 0.54, fore ? 0.545 : 0.61, y))
    const across = (j: number, dy: number, dz: number, h: number) => soft(-h, h, (y - J[j][0]) * dy + (z - J[j][1]) * dz)
    if (leg > 0.002) bend.set(fore ? [leg * (1 - soft(0.63, 0.93, y)), leg * across(1, -1, 0, 0.085), across(2, -1, 0, 0.06), across(3, -1, 0, 0.03)] : [leg * (1 - soft(0.66, 0.96, y)), leg * across(1, -0.99, 0.13, 0.105), across(2, -0.955, -0.296, 0.056), across(3, -1, 0, 0.03)], i * 4)
    const up = ((y - NECK[0]) * 0.836 + (z - NECK[1]) * 0.548) / 0.347
    part.set([(fore ? 0 : 2) + (x > 0 ? 1 : 0), z > 0 ? soft(-0.15, 0.8, up) : 0, z > 0.3 ? soft(-0.055, 0.06, (y - POLL[0]) * 0.285 + (z - POLL[1]) * 0.96) * soft(0.96, 1.05, y) : 0, soft(0, 0.055, X)], i * 4)
  }
  g.setAttribute('aBend', new THREE.BufferAttribute(bend, 4)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 4))
}
/**
 * One stride in eight moments, in radians: shoulder, elbow, knee, fetlock, and hip, stifle, hock, fetlock. Minus swings forward, plus swings back.
 * It starts with the front legs reaching out and the back legs stretched behind.
 */
const REACH = [[-0.6, -0.42, 0.08, 0.2], [-0.52, -0.2, 0.02, -0.02], [-0.22, -0.04, 0, -0.1], [0.14, 0.04, 0.06, 0.05], [0.3, -0.04, 0.42, 0.5], [0.1, -0.34, 1.06, 0.8], [-0.26, -0.58, 1.34, 0.74], [-0.5, -0.56, 0.74, 0.46]]
const PUSH = [[0.6, -0.3, 0.34, 0.4], [0.52, 0.08, -0.02, 0.55], [0.2, 0.42, -0.46, 0.6], [-0.24, 0.52, -0.62, 0.4], [-0.54, 0.3, -0.4, 0.08], [-0.45, 0, -0.03, -0.08], [-0.05, -0.12, 0.08, -0.08], [0.38, -0.24, 0.26, 0.12]]
/** A smooth closed curve through the eight moments. */
function stride(K: number[][], f: number, out: Float32Array, at: number, k: number) {
  const u = (((f / (Math.PI * 2)) % 1) + 1) % 1 * 8, i = Math.floor(u), t = u - i, a = K[(i + 7) & 7], b = K[i & 7], c = K[(i + 1) & 7], d = K[(i + 2) & 7]
  for (let j = 0; j < 4; j++) out[at + j] = k * (b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))))
}
/** Where every joint of the nine is now. leg: 4 angles for each of 4 legs. body: pitch, roll, height (a little extra while he lands, so that no hoof dips into the ground), arch of the back; neck, head, turn of the head, breath; sway, two ears, tail. */
export function gallop(step: number, run: number, t: number, info: ArrayLike<number>, leg: Float32Array, body: Float32Array) {
  const { sin, cos } = Math, still = 1 - run
  for (let i = 0; i < 9; i++) {
    const me = HERD[i], f = step * 0.72 + me.beat + 0.22 * sin(t * 0.13 + i * 2.4), own = t + i * 7.31, nod = info[i * 4 + 2], far = run * me.step, hold = 0.7 + 0.3 * still
    stride(REACH, f, leg, i * 16, far); stride(REACH, f - 0.42, leg, i * 16 + 4, far); stride(PUSH, f - 1.05, leg, i * 16 + 8, far); stride(PUSH, f - 1.4, leg, i * 16 + 12, far)
    const slow = sin(own * 0.31) + 0.6 * sin(own * 0.173 + i), look = soft(0.35, 1.1, Math.abs(slow)) * Math.sign(slow), rest = sin(own * 0.19 + 1.7) + 0.5 * sin(own * 0.11), lean = soft(0.25, 0.8, Math.abs(rest)) * Math.sign(rest), flick = (s: number) => { const q = (own * 0.23 + s) % 1; return q < 0.09 ? sin((q / 0.09) * 6.2832) * (1 - q / 0.09) : 0 }
    // the two of a pair turn less towards each other than away, so that their antlers do not meet
    body.set([(-0.055 * cos(f - 0.25)) * run, 0.035 * sin(f + 0.8) * run, (0.03 + 0.032 * cos(f - 0.7) + 0.15 * still) * run, (0.05 + 0.12 * cos(f - 0.2)) * run,
      me.neckDown * hold + (0.07 + 0.075 * me.nod * cos(f - 0.9)) * run + (0.03 * sin(own * 0.43) + 0.02 * sin(own * 0.29)) * still + nod * 0.62, me.noseDown * hold + (-0.02 + 0.05 * me.nod * cos(f - 1.5)) * run + 0.04 * sin(own * 0.37 + 1) * still + nod * 0.5, look * (0.34 * still + 0.08 * run) * (i < 8 && look > 0 === !(i & 1) ? 0.45 : 1), sin(own * 1.35) * still + 0.35 * run * sin(f),
      lean * 0.016 * still, flick(0) * 0.45 + run * 0.12 * sin(f), flick(0.37) * 0.45 + run * 0.12 * sin(f - 0.5), flick(0.6) * 0.5 * still + run * 0.18 * sin(f * 1 + 2)], i * 12)
  }
}
const GAIT = /* glsl */ `
attribute vec4 aDeer,aBend,aPart; uniform float uRun; uniform vec4 uLeg[36],uBody[27]; varying float vNose;${HERD_VERT}
void turn(inout vec3 p,inout vec3 n,vec2 o,float a){ float c=cos(a),s=sin(a); vec2 q=p.yz-o; p.yz=o+vec2(c*q.x-s*q.y,s*q.x+c*q.y); n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z); }`
const POSE = /* glsl */ `
  int me=int(aDeer.y+4.5); vec4 b0=uBody[me*3],b1=uBody[me*3+1],b2=uBody[me*3+2]; float ahead=p.z;${SHAPE}
  p+=n*b1.w*.0035*smoothstep(.5,.68,vR.y)*smoothstep(-.42,-.2,vR.z)*(1.-aPart.y);
  p.x+=b2.w*smoothstep(-.48,-.56,vR.z)*.06*step(.78,vR.y);
  if(aBend.x>0.){ int L=int(aPart.x+.5); vec4 a=uLeg[me*4+L]; bool fore=L<2; a.x=mix((a.x+uLeg[me*4+(L^1)].x)*.5,a.x,aPart.w); float hip=a.x;
    if(!fore) p.z-=smoothstep(.44,.56,vR.y)*(1.-smoothstep(.58,.8,vR.y))*smoothstep(-.26,-.38,vR.z)*(.07*max(0.,a.y)+.05*max(0.,hip)); // the muscle behind the thigh fills the bend
    a*=aBend; float side=fract(aPart.x*.5)>.25?1.:-1.;
    turn(p,n,fore?low(${v2(FRONT[3])}):low(${v2(BACK[3])}),a.w); turn(p,n,fore?low(${v2(FRONT[2])}):low(${v2(BACK[2])}),a.z); turn(p,n,fore?low(${v2(FRONT[1])}):low(${v2(BACK[1])}),a.y); turn(p,n,fore?low(${v2(FRONT[0])}):low(${v2(BACK[0])}),a.x);
    if(!fore) p.x+=side*.13*max(0.,-hip)*aBend.y; // back feet pass outside the front ones
    ahead=mix(ahead,fore?${FRONT[0][1]}:${BACK[0][1]},aBend.x); }
  if(aPart.y>0.){ turn(p,n,${v2(POLL)}+vec2(.836,.548)*h0.y,b1.y*aPart.z); turn(p,n,${v2(NECK)},b1.x*aPart.y); float a=b1.z*aPart.y,c=cos(a),s=sin(a); vec2 r=vec2(p.x,p.z-${NECK[1]}); p.xz=vec2(c*r.x+s*r.y,${NECK[1]}-s*r.x+c*r.y); n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z); }
  ahead=clamp(ahead,-.5,.5); turn(p,n,vec2(.8,ahead),-2.*b0.w*ahead); p.y+=b0.w*ahead*ahead;
  { float c=cos(b0.y),s=sin(b0.y); vec2 q=vec2(p.x,p.y-.8); p.xy=vec2(c*q.x-s*q.y,.8+s*q.x+c*q.y); n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y); }
  turn(p,n,vec2(.8,0.),b0.x); p.y+=b0.z+legs; p.x+=b2.x*smoothstep(.04,.6,p.y);
  vNose=an>30.5&&an<31.5?aDeer.w:0.;`
/** The right arm: down with the mitten on the rein, and up to wave with the elbow out. HAND is the middle of each mitten: his left in his own space, his right in the space of the arm. */
const turned = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), DOWN = turned(-0.5, 0, -0.28), UP = turned(-2.33, -0.71, -0.83), WAG = new THREE.Quaternion(), AHEAD = new THREE.Vector3(0, 0, 1)
const HAND_L = new THREE.Vector3(0.115, 0.213, 0.36), HAND_R = new THREE.Vector3(0.105, -0.167, 0.34).applyQuaternion(DOWN.clone().invert())
/** Where a rein starts: in his left mitten when he drives. */
const REIN = new THREE.Vector3(0.115, 0.713, 0.33)
const FLOAT_ = `uniform float uRun; uniform float uLead; float wave(float z){ return (sin(uTime*1.25-z*.42)*.075+sin(uTime*.7-z*.21)*.05)*uRun; } float lead(float z){ return uLead*uRun*clamp((z-6.68)/.92,0.,1.); }`

export class Team {
  group = new THREE.Group()
  /** Pieces that the play code moves. */
  santa = new THREE.Group(); arm = new THREE.Group(); hat = new THREE.Group(); deer!: THREE.InstancedMesh
  uRun = { value: 1 }; /** how far Rudolph flies above the others */ uLead = { value: LEAD }; uStep = { value: 0 }; uFill = { value: 0.42 }
  deerInfo!: THREE.InstancedBufferAttribute
  private dust!: THREE.Points
  slots: THREE.Vector3[] = []
  constructor(public light: Light) {}
  /** The sleigh is lit by whichever scene it is in. */
  relight() { this.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms) for (const [k, u] of Object.entries(this.light)) if (k in m.uniforms) m.uniforms[k] = u }) }
  async load(base: string) {
    const [sl, de, sa, ar, ha] = await Promise.all(['sleigh', 'herd', 'santa', 'santa-arm', 'santa-hat'].map(n => fetchMini(`${base}ac/${n}.bin`)))
    const rigid = (d: MiniData) => { const m = new THREE.Mesh(d.solid, solidMaterial(this.light, { scale: 2.2, extra: FLOAT_, uniforms: { uRun: this.uRun, uFill: this.uFill } })); m.frustumCulled = false; return m }
    const sleigh = rigid(sl); this.group.add(sleigh)
    this.santa.position.set(0, 0.5, -0.03); this.santa.add(rigid(sa)); this.arm.position.set(-0.22, 0.38, 0.02); this.arm.add(rigid(ar)); this.hat.position.set(0, 0.7, -0.012); this.hat.rotation.x = -0.12; this.hat.add(rigid(ha)); this.santa.add(this.arm, this.hat); this.group.add(this.santa)
    // reindeer
    for (let i = 0; i < 8; i++) this.slots.push(new THREE.Vector3(i % 2 ? 0.36 : -0.36, 0, 2.15 + Math.floor(i / 2) * 1.42)); this.slots.push(new THREE.Vector3(0, 0, 2.15 + 4 * 1.42)); this.slots.forEach((p, i) => (p.z += HERD[i].at ?? 0))
    const g = de.solid.clone(); follow(g, (de.head.meta as { apart?: number }).apart); const info = new Float32Array(9 * 4); for (let i = 0; i < 9; i++) info.set([(i * 0.381) % 1, i - 4, 0, i === 8 ? 1 : 0], i * 4)
    this.deerInfo = new THREE.InstancedBufferAttribute(info, 4); g.setAttribute('aDeer', this.deerInfo)
    const mat = solidMaterial(this.light, { scale: 2.2, extra: GAIT + FLOAT_.replace('uniform float uRun;', ''), pose: POSE, uniforms: { uRun: this.uRun, uLeg: { value: new Float32Array(144) }, uBody: { value: new Float32Array(108) }, uHerd: { value: herdTable() }, uLead: this.uLead, uFill: this.uFill } })
    // the painted grain stays on the coat while it bends, and every animal has its own coat (herd.ts)
    mat.vertexShader = mat.vertexShader.replace('vP=p; vNo=n;', 'vP=position+aDeer.x*vec3(3.1,1.7,5.3); vNo=normal;').replace('vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);', 'vec4 lp=instanceMatrix*vec4(p,1.); lp.y+=wave(lp.z)+lead(instanceMatrix[3].z); vec4 w=modelMatrix*lp;')
    mat.fragmentShader = mat.fragmentShader.replace('varying vec3 vMat;', 'varying vec3 vMat; varying float vNose;').replace('vec3 tri(', COAT + '\nvec3 tri(').replace('vec3 alb=vCol.rgb*vCol.rgb; float ao=vCol.a;', 'vec4 kc=clamp(vCol,0.,1.); vec3 alb=vFur>.5?coat(kc.rgb):kc.rgb*kc.rgb; float ao=kc.a;').replace('float fd=length(', 'col=mix(col,vec3(9.,.55,.28)*max(1.,vNose),min(vNose,1.)); float fd=length(')
    this.deer = new THREE.InstancedMesh(g, mat, 9); this.deer.frustumCulled = false
    this.deer.onBeforeRender = () => { const u = mat.uniforms; gallop(this.uStep.value, this.uRun.value, u.uTime.value, info, u.uLeg.value, u.uBody.value); mat.uniformsNeedUpdate = true }
    const m = new THREE.Matrix4(); this.slots.forEach((p, i) => { const s = HERD[i].size; m.makeScale(s, s, s).setPosition(p); this.deer.setMatrixAt(i, m) }); this.group.add(this.deer)
    // reins: one thin rope each side with bells, following the same wave
    const pts: number[] = [], nor: number[] = [], idx: number[] = []
    const rope = (path: THREE.Vector3[], r: number, fine = 5) => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), path.length * fine, r, 4), b = pts.length / 3; pts.push(...(t.getAttribute('position').array as Float32Array)); nor.push(...(t.getAttribute('normal').array as Float32Array)); idx.push(...Array.from(t.index!.array, i => i + b)) }
    const z = this.slots.map(s => s.z)
    for (const s of [-1, 1]) { // a point on the inner side of the animal in this row, or on Rudolph's own side: every rein and trace runs over the harness of every reindeer
      const at = (row: number, x: number, y: number, z0: number) => { const i = row > 3 ? 8 : row * 2 + (s > 0 ? 1 : 0), p = flank(i, x, y, z0); return new THREE.Vector3(s * (i === 8 ? p[0] : 0.36 - p[0]), p[1], z[i] + p[2]) }, rows = [0, 1, 2, 3]
      rope([new THREE.Vector3(s * REIN.x, REIN.y, REIN.z), new THREE.Vector3(s * 0.15, 0.935, 0.9), ...rows.flatMap(r => [new THREE.Vector3(s * 0.17, 0.965, z[r * 2] - 0.42), at(r, 0.112, 0.955, 0.262)]), at(4, 0.13, 0.97, -0.25), at(4, 0.112, 0.955, 0.262)], 0.011)
      rope([new THREE.Vector3(s * 0.356, 0.455, 0.965), new THREE.Vector3(s * 0.22, 0.6, 1.36), ...rows.flatMap(r => [new THREE.Vector3(s * 0.16, r ? 0.745 : 0.706, z[r * 2] - 0.42), at(r, 0.187, 0.787, 0.045), new THREE.Vector3(s * 0.158, 0.75, z[r * 2] + 0.52)]), at(4, 0.187, 0.787, 0.045)], 0.013) }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); rg.setIndex(idx)
    const nv = pts.length / 3, fill = (r: number, g: number, b: number, a: number) => { const u = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) u.set([r, g, b, a], i * 4); return new THREE.BufferAttribute(u, 4, true) }
    rg.setAttribute('aCol', fill(190, 120, 60, 230)); rg.setAttribute('aWarm', fill(70, 48, 26, 0)); rg.setAttribute('aMat', fill(40, 0, 90, 0)); rg.setAttribute('aPhase', new THREE.Float32BufferAttribute(new Float32Array(nv), 1))
    const uHandL = { value: new THREE.Vector3() }, uHandR = { value: new THREE.Vector3() }, rm = solidMaterial(this.light, { extra: FLOAT_ + 'uniform vec3 uHandL,uHandR;', uniforms: { uRun: this.uRun, uLead: this.uLead, uHandL, uHandR }, pose: 'float atHand=1.-smoothstep(.35,.85,p.z); p+=(p.x>0.?uHandL:uHandR)*atHand; p.y+=wave(p.z)*smoothstep(.9,1.6,p.z)+lead(p.z);' }), rope_ = new THREE.Mesh(rg, rm); rope_.onBeforeRender = () => this.hold(uHandL.value, uHandR.value); rope_.frustumCulled = false; this.group.add(rope_)
    // golden dust
    const N = 620, dp = new Float32Array(N * 3), ds = new Float32Array(N * 2); let sd = 5; const r = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
    for (let i = 0; i < N; i++) { dp.set([r() * 2 - 1, r() * 2 - 1, r()], i * 3); ds.set([r(), r()], i * 2) }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aS', new THREE.BufferAttribute(ds, 2))
    this.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...this.light, uRun: this.uRun, uPx: { value: 1 } },
      vertexShader: `attribute vec2 aS; uniform float uTime,uRun,uPx; varying float b; void main(){ float a=fract(aS.x+uTime*(.10+aS.y*.09)); vec3 p=vec3(position.x*(.38+a*1.5),.25+position.y*.22+a*(position.y*.95-.5),-1.05-a*(3.5+7.5*position.z)*mix(.12,1.,uRun)); p+=vec3(sin(uTime*1.3+aS.y*40.),sin(uTime*1.7+aS.x*50.),0.)*.12*a; b=smoothstep(0.,.06,a)*pow(1.-a,1.4)*(.5+.5*sin(uTime*(4.+aS.y*7.)+aS.x*70.))*mix(.25,1.,uRun); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp((.022+.05*aS.y*aS.y)*length(modelMatrix[0].xyz)*uPx/-v.z,1.,26.); }`,
      fragmentShader: `varying float b; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(mix(vec3(1.,.55,.16),vec3(1.,.86,.55),smoothstep(.6,0.,r))*b*smoothstep(1.,0.,r)*3.4,1.); }` }))
    this.dust.frustumCulled = false; this.dust.renderOrder = 7; this.group.add(this.dust)
    this.setArm(0, 0)
  }
  setPixels(px: number) { if (this.dust) (this.dust.material as THREE.ShaderMaterial).uniforms.uPx.value = px }
  /** 0 = hand on the reins, 1 = waving high. */
  setArm(up: number, t: number) { this.up = up; this.arm.scale.setScalar(1 + 0.45 * up); this.arm.quaternion.slerpQuaternions(DOWN, UP, up).premultiply(WAG.setFromAxisAngle(AHEAD, 0.25 * Math.sin(t * 9) * up)) }
  private up = 0
  /** The reins go where his hands go. While he waves, the left hand holds both. */
  private hold(l: THREE.Vector3, r: THREE.Vector3) { this.arm.updateMatrix(); this.santa.updateMatrix(); const k = Math.min(1, this.up / 0.3), q = this.santa.matrix; l.copy(HAND_L).applyMatrix4(q); r.copy(HAND_R).applyMatrix4(this.arm.matrix).applyMatrix4(q).lerp(l, k * k * (3 - 2 * k)); l.sub(REIN); r.sub(REIN).x += 2 * REIN.x }
  /** Brightness of Rudolph's nose. */
  team8(k: number) { this.deerInfo.setW(8, k) }
  /**
   * Where the crown of reindeer i is at this moment, in the space of the team, for a hat to sit on. Returns how far the head is bent forward, in radians.
   * The same sums as POSE: nod, neck, turn, arch, roll, pitch, and the swell. When every animal has its own build (uHerd), its legs, neck and head count too.
   */
  crown(i: number, o: THREE.Vector3) {
    const u = (this.deer.material as THREE.ShaderMaterial).uniforms, b = (u.uBody.value as Float32Array).subarray(i * 12), H = u.uHerd?.value as Float32Array | undefined, h = H?.subarray((i * H.length) / 9), legs = h?.[0] ?? 0, neck = h?.[1] ?? 0, head = h?.[8] ?? 1, m = new THREE.Matrix4(), t = u.uTime.value as number
    const turn = (y: number, z: number, a: number) => { const p = o.y - y, q = o.z - z, c = Math.cos(a), s = Math.sin(a); o.y = y + c * p - s * q; o.z = z + s * p + c * q }, py = POLL[0] + 0.836 * neck, pz = POLL[1] + 0.548 * neck
    o.set(0, py + 0.15 * head, pz + 0.02 * head); turn(py, pz, b[5]); turn(NECK[0], NECK[1], b[4]); const q = o.z - NECK[1]; o.x = Math.sin(b[6]) * q; o.z = NECK[1] + Math.cos(b[6]) * q; turn(0.8, 0.5, -b[3]); o.y += 0.25 * b[3]
    const c = Math.cos(b[1]), s = Math.sin(b[1]), x = o.x, y = o.y - 0.8; o.x = c * x - s * y; o.y = 0.8 + s * x + c * y; turn(0.8, 0, b[0]); o.y += b[2] + legs; o.x += b[8]; this.deer.getMatrixAt(i, m); o.applyMatrix4(m)
    o.y += (Math.sin(t * 1.25 - o.z * 0.42) * 0.075 + Math.sin(t * 0.7 - o.z * 0.21) * 0.05 + (i === 8 ? this.uLead.value : 0)) * this.uRun.value; return b[0] - b[3] + b[4] + b[5]
  }
  /** A point on the middle line of the head of reindeer i (height and forward as in the model: nose 1.083, 0.824; crown 1.25, 0.54), in the space of the team. */
  head(i: number, y: number, z: number, o = new THREE.Vector3()) { const p = this.slots[i], r = this.uRun.value, h = headOf(i, y, z, r); return o.set(p.x, h[0] + (i === 8 ? this.uLead.value * r : 0), p.z + h[1]) }
  noseAt(o: THREE.Vector3) { return this.head(8, 1.04, 0.845, o).applyMatrix4(this.group.matrixWorld) }
  lampAt(o: THREE.Vector3) { return o.set(0, 1.15, 0.9).applyMatrix4(this.group.matrixWorld) }
}
