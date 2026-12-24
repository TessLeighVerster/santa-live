import * as THREE from 'three'
import { fetchMini, solidMaterial, TONE, type Light, type MiniData } from './mini'

/** Santa, sleigh and nine reindeer. One shape per part; the gallop is worked out on the graphics chip. */
export const DEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph']
const GAIT = /* glsl */ `
attribute vec4 aDeer; uniform float uRun,uStep; varying float vNose;
vec3 rotX(vec3 p,vec3 o,float a){ p-=o; float c=cos(a),s=sin(a); return o+vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
vec3 rotN(vec3 n,float a){ float c=cos(a),s=sin(a); return vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z); }`
const POSE = /* glsl */ `
  vNose=0.; float g=uStep*(1.+aDeer.y*.03)+aDeer.x*6.2831; float R=uRun;
  if(an>=20.&&an<28.){ float L=floor((an-20.)*.5); float lower=mod(an-20.,2.); float back=step(1.5,L); float sd=mod(L,2.);
    float f=g+back*2.5+sd*.75; float hip=(sin(f)*.72+.12*(1.-2.*back))*R; float knee=(.35+.75*max(0.,sin(f+1.35)))*R*(back>.5?1.:-1.)*-1.;
    vec3 H=vec3(0.,.78,back>.5?-.3:.27),K=vec3(0.,.40,back>.5?-.3:.27);
    if(lower>.5){ p=rotX(p,K,-knee*1.05*(back>.5?1.:1.)); n=rotN(n,-knee*1.05); } p=rotX(p,H,hip); n=rotN(n,hip);
  }
  if(an>=30.){ float nod=sin(g*1.+.6)*.10*R+sin(uTime*(.5+aDeer.x*.4)+aDeer.x*20.)*.07*(1.-R)+aDeer.z*1.0; vec3 q=vec3(0.,.9,.34); p=rotX(p,q,nod); n=rotN(n,nod); float yaw=sin(uTime*.37+aDeer.x*31.)*.22*(1.-R*.6); float c=cos(yaw),s=sin(yaw); vec3 r=p-q; p=q+vec3(c*r.x+s*r.z,r.y,-s*r.x+c*r.z); }
  if(an>30.5) vNose=aDeer.w;
  float pt=sin(g+1.1)*.075*R; p=rotX(p,vec3(0.,.75,0.),pt); n=rotN(n,pt); p.y+=(.05+.07*sin(g+.2))*R;`
const FLOAT_ = 'uniform float uRun; float wave(float z){ return (sin(uTime*1.25-z*.42)*.075+sin(uTime*.7-z*.21)*.05)*uRun; }'

export class Team {
  group = new THREE.Group()
  /** Pieces that the play code moves. */
  santa = new THREE.Group(); arm = new THREE.Group(); hat = new THREE.Group(); deer!: THREE.InstancedMesh
  uRun = { value: 1 }; uStep = { value: 0 }; uFill = { value: 0.42 }
  deerInfo!: THREE.InstancedBufferAttribute
  private dust!: THREE.Points
  slots: THREE.Vector3[] = []
  constructor(public light: Light) {}
  /** The sleigh is lit by whichever scene it is in. */
  relight() { this.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m?.uniforms) for (const [k, u] of Object.entries(this.light)) if (k in m.uniforms) m.uniforms[k] = u }) }
  async load(base: string) {
    const [sl, de, sa, ar, ha] = await Promise.all(['sleigh', 'reindeer', 'santa', 'santa-arm', 'santa-hat'].map(n => fetchMini(`${base}ac/${n}.bin`)))
    const rigid = (d: MiniData) => { const m = new THREE.Mesh(d.solid, solidMaterial(this.light, { scale: 2.2, extra: FLOAT_, uniforms: { uRun: this.uRun, uFill: this.uFill } })); m.frustumCulled = false; return m }
    const sleigh = rigid(sl); this.group.add(sleigh)
    this.santa.position.set(0, 0.5, -0.03); this.santa.add(rigid(sa)); this.arm.position.set(-0.22, 0.38, 0.02); this.arm.add(rigid(ar)); this.hat.position.set(0, 0.7, -0.012); this.hat.rotation.x = -0.12; this.hat.add(rigid(ha)); this.santa.add(this.arm, this.hat); this.group.add(this.santa)
    // reindeer
    for (let i = 0; i < 8; i++) this.slots.push(new THREE.Vector3(i % 2 ? 0.36 : -0.36, 0, 2.15 + Math.floor(i / 2) * 1.42)); this.slots.push(new THREE.Vector3(0, 0, 2.15 + 4 * 1.42))
    const g = de.solid.clone(), info = new Float32Array(9 * 4); for (let i = 0; i < 9; i++) info.set([(i * 0.381) % 1, i - 4, 0, i === 8 ? 1 : 0], i * 4)
    this.deerInfo = new THREE.InstancedBufferAttribute(info, 4); g.setAttribute('aDeer', this.deerInfo)
    const mat = solidMaterial(this.light, { scale: 2.2, extra: GAIT + FLOAT_.replace('uniform float uRun;', ''), pose: POSE, uniforms: { uRun: this.uRun, uStep: this.uStep, uFill: this.uFill } })
    mat.vertexShader = mat.vertexShader.replace('vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);', 'vec4 lp=instanceMatrix*vec4(p,1.); lp.y+=wave(lp.z); vec4 w=modelMatrix*lp;')
    mat.fragmentShader = mat.fragmentShader.replace('varying vec3 vMat;', 'varying vec3 vMat; varying float vNose;').replace('float fd=length(', 'col=mix(col,vec3(9.,.55,.28)*max(1.,vNose),min(vNose,1.)); float fd=length(')
    this.deer = new THREE.InstancedMesh(g, mat, 9); this.deer.frustumCulled = false
    const m = new THREE.Matrix4(); this.slots.forEach((p, i) => { const s = i === 8 ? 1.02 : 0.95 + ((i * 7) % 5) * 0.022; m.makeScale(s, s, s).setPosition(p); this.deer.setMatrixAt(i, m) }); this.group.add(this.deer)
    // reins: one thin rope each side with bells, following the same wave
    const pts: number[] = [], nor: number[] = [], idx: number[] = []
    const rope = (path: THREE.Vector3[], r: number) => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), path.length * 5, r, 4), b = pts.length / 3; pts.push(...(t.getAttribute('position').array as Float32Array)); nor.push(...(t.getAttribute('normal').array as Float32Array)); idx.push(...Array.from(t.index!.array, i => i + b)) }
    const z = this.slots.map(s => s.z)
    for (const s of [-1, 1]) { rope([new THREE.Vector3(s * 0.12, 0.66, 0.34), new THREE.Vector3(s * 0.16, 0.92, 0.9), ...[z[0], z[2], z[4], z[6]].map(q => new THREE.Vector3(s * 0.13, 0.96, q)), new THREE.Vector3(s * 0.12, 1.0, z[8] - 0.2), new THREE.Vector3(s * 0.06, 0.98, z[8] + 0.5)], 0.011); rope([new THREE.Vector3(s * 0.3, 0.42, 0.95), ...[z[0], z[2], z[4], z[6]].map(q => new THREE.Vector3(s * 0.155, 0.74, q)), new THREE.Vector3(s * 0.17, 0.78, z[8])], 0.013) }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); rg.setIndex(idx)
    const nv = pts.length / 3, fill = (r: number, g: number, b: number, a: number) => { const u = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) u.set([r, g, b, a], i * 4); return new THREE.BufferAttribute(u, 4, true) }
    rg.setAttribute('aCol', fill(190, 120, 60, 230)); rg.setAttribute('aWarm', fill(70, 48, 26, 0)); rg.setAttribute('aMat', fill(40, 0, 90, 0)); rg.setAttribute('aPhase', new THREE.Float32BufferAttribute(new Float32Array(nv), 1))
    const rm = solidMaterial(this.light, { extra: FLOAT_, uniforms: { uRun: this.uRun }, pose: 'p.y+=wave(p.z);' }), rope_ = new THREE.Mesh(rg, rm); rope_.frustumCulled = false; this.group.add(rope_)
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
  setArm(up: number, t: number) { this.arm.scale.setScalar(1 + 0.45 * up); const a = 0.55 + (2.75 - 0.55) * up; this.arm.rotation.set(-0.5 * (1 - up) - 0.25 * up, 0, -(0.28 * (1 - up)) - up * (0.45 + 0.28 * Math.sin(t * 9)) - (up > 0 ? a * up * 0.75 : 0)) }
  /** Brightness of Rudolph's nose. */
  team8(k: number) { this.deerInfo.setW(8, k) }
  noseAt(o: THREE.Vector3) { const p = this.slots[8]; return o.set(p.x, 1.05, p.z + 0.86).applyMatrix4(this.group.matrixWorld) }
  lampAt(o: THREE.Vector3) { return o.set(0, 1.15, 0.9).applyMatrix4(this.group.matrixWorld) }
}
