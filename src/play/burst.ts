import * as THREE from 'three'
import { TONE, type Light } from '../world/mini'
/** One pool of little sparks, snow or sweets, reused for everything that pops. */
export class Burst {
  points: THREE.Points; private n = 160; private i = 0; private p: THREE.BufferAttribute; private v: THREE.BufferAttribute; private c: THREE.BufferAttribute; private t: THREE.BufferAttribute; private m: THREE.ShaderMaterial
  constructor(light: Light) {
    const n = this.n, g = new THREE.BufferGeometry(), A = (k: number) => new THREE.BufferAttribute(new Float32Array(n * k), k); g.setAttribute('position', (this.p = A(3))); g.setAttribute('aV', (this.v = A(4))); g.setAttribute('aC', (this.c = A(4))); g.setAttribute('aT', (this.t = A(2)))
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: light.uTime, uDirect: light.uDirect, uDown: { value: new THREE.Vector3(0, -1, 0) }, uPx: { value: 900 } }, vertexShader: 'attribute vec4 aV,aC; attribute vec2 aT; uniform float uTime,uPx; uniform vec3 uDown; varying vec4 c; void main(){ float a=(uTime-aT.x)/max(aT.y,.01); float s=uTime-aT.x; vec3 p=position+aV.xyz*(1.-exp(-s*2.2))/2.2+uDown*s*s*aV.w; c=vec4(aC.rgb,step(0.,a)*step(a,1.)*pow(1.-clamp(a,0.,1.),.7)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=c.a>0.?clamp(aC.a*uPx/-v.z,1.5,40.):0.; }', fragmentShader: `varying vec4 c; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(c.rgb,smoothstep(1.,.35,r)*c.a); }` })
    this.points = new THREE.Points(g, this.m); this.points.frustumCulled = false; this.points.renderOrder = 9
  }
  fire(at: THREE.Vector3, up: THREE.Vector3, o: { n?: number; colors: string[]; speed: number; size: number; life?: number; fall?: number; bright?: number }) {
    const col = o.colors.map(c => new THREE.Color(c).multiplyScalar(o.bright ?? 1)), T = this.m.uniforms.uTime.value as number, d = new THREE.Vector3(); this.m.uniforms.uDown.value.copy(up).negate()
    for (let k = 0; k < (o.n ?? 40); k++) { const i = this.i++ % this.n, c = col[k % col.length]; d.randomDirection().addScaledVector(up, 0.5).multiplyScalar(o.speed * (0.35 + Math.random())); this.p.setXYZ(i, at.x, at.y, at.z); this.v.setXYZW(i, d.x, d.y, d.z, o.fall ?? o.speed * 0.4); this.c.setXYZW(i, c.r, c.g, c.b, o.size * (0.5 + Math.random())); this.t.setXY(i, T, (o.life ?? 1.4) * (0.6 + Math.random() * 0.6)) }
    for (const a of [this.p, this.v, this.c, this.t]) a.needsUpdate = true
  }
  px(v: number) { this.m.uniforms.uPx.value = v }
}
