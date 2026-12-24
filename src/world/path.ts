import * as THREE from 'three'
import { ROUTE, STOP_MS, santaAt, slerp, smoothstep, distanceKm, type RoutePoint, type SantaState } from '../clock/clock'
import { R } from './globe'
/** Where the sleigh is drawn. The place on the globe is always santaAt(); only height, tilt and heading are ours. */
const VIA_H = 4.4, GROUND = 0.36
export const restHeight = (p: RoutePoint) => (p.type === 'VIA' ? VIA_H : GROUND)
export function heightOn(from: RoutePoint, to: RoutePoint, e: number): number {
  const top = Math.min(5.4, 1.6 + distanceKm(from.v, to.v) / 420), a = restHeight(from), b = restHeight(to)
  return a + (b - a) * e + top * Math.pow(Math.max(0, Math.sin(Math.PI * e)), 0.85)
}
const tangent = (a: RoutePoint, b: RoutePoint, at: THREE.Vector3): THREE.Vector3 => {
  const A = new THREE.Vector3(...a.v), B = new THREE.Vector3(...b.v), n = A.cross(B); if (n.lengthSq() < 1e-10) n.set(0, 0, 1)
  return n.cross(at).normalize()
}
export interface Frame { state: SantaState; pos: THREE.Vector3; up: THREE.Vector3; fwd: THREE.Vector3; right: THREE.Vector3; h: number; run: number; pitch: number; bank: number }
export function frameAt(ms: number): Frame {
  const s = santaAt(ms), up = new THREE.Vector3(...s.v), i = s.from.index
  let h: number, fwd: THREE.Vector3, run = 1, bank = 0
  if (s.phase === 'flying') {
    h = heightOn(s.from, s.to, s.progress); fwd = tangent(s.from, s.to, up)
    const TURN = 14000
    const bend = (p: RoutePoint, k: number) => { const prev = ROUTE[p.index - 1], next = ROUTE[p.index + 1]; if (!prev || !next) return; const a = tangent(prev, p, up), b = tangent(p, next, up), q = smoothstep(k); fwd = turn(a, b, q, up); bank = Math.sin(Math.PI * q) * 0.5 * Math.sign(a.clone().cross(b).dot(up) || 1) }
    if (s.from.type === 'VIA' && ms - s.from.t < TURN) bend(s.from, 0.5 + (ms - s.from.t) / TURN / 2)
    else if (s.to.type === 'VIA' && s.to.t - ms < TURN) bend(s.to, 0.5 - (s.to.t - ms) / TURN / 2)
    if (s.to.type !== 'VIA') run = Math.min(1, (s.to.t - ms) / 6000)
    if (s.from.type !== 'VIA') run = Math.min(run, (ms - s.from.t - (s.from.type === 'STOP' ? STOP_MS : 0)) / 4000)
  } else {
    h = GROUND; run = 0; const prev = ROUTE[i - 1], next = ROUTE[i + 1]
    const a = prev ? tangent(prev, s.from, up) : tangent(s.from, next!, up), b = next ? tangent(s.from, next, up) : a
    fwd = s.phase === 'stop' ? turn(a, b, smoothstep((s.stopMs - STOP_MS * 0.75) / (STOP_MS * 0.2)), up) : b
  }
  const pitch = s.phase === 'flying' ? Math.cos(Math.PI * s.progress) * 0.16 * (s.progress > 0.0005 && s.progress < 0.9995 ? 1 : 0.6) : 0
  return { state: s, up, fwd, right: new THREE.Vector3().crossVectors(fwd, up), h, pos: up.clone().multiplyScalar(R + h), run: Math.max(0, run), pitch, bank }
}
function turn(a: THREE.Vector3, b: THREE.Vector3, t: number, up: THREE.Vector3) { const an = Math.atan2(a.clone().cross(b).dot(up), a.dot(b)); return a.clone().applyAxisAngle(up, an * t) }

/** The whole route as one ribbon: gold where he has been, a faint dotted line where he is going. */
export function makeTrail(uTime: THREE.IUniform, uDirect: THREE.IUniform) {
  const pos: number[] = [], nxt: number[] = [], side: number[] = [], par: number[] = [], idx: number[] = []
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1], n = Math.max(26, Math.min(80, Math.round(distanceKm(a.v, b.v) / 120))), P = (e: number) => new THREE.Vector3(...slerp(a.v, b.v, e)).multiplyScalar(R + heightOn(a, b, e) + 0.12)
    for (let k = 0; k <= n; k++) { const u = k / n, e = u * u * u * (u * (u * 6 - 15) + 10) * 0.6 + smoothstep(u) * 0.4, p = P(e), q = k < n ? P(Math.min(1, e + 0.002)) : p.clone().add(p.clone().sub(P(e - 0.002))), base = pos.length / 3; for (const s of [-1, 1]) { pos.push(...p.toArray()); nxt.push(...q.toArray()); side.push(s); par.push(i + e) } if (k < n) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2) }
  }
  const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n)
  g.setAttribute('position', f(pos, 3)); g.setAttribute('aNext', f(nxt, 3)); g.setAttribute('aSide', f(side, 1)); g.setAttribute('aPar', f(par, 1)); g.setIndex(idx)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime, uDirect, uHead: { value: 0 }, uAhead: { value: 0.35 }, uAll: { value: 0 }, uWide: { value: 1 }, uNear: { value: new THREE.Vector3() } },
    vertexShader: `attribute vec3 aNext; attribute float aSide,aPar; varying float vS,vP,vD,vN; uniform float uWide; uniform vec3 uNear; void main(){ vec3 V=normalize(cameraPosition-position); vec3 d=normalize(aNext-position); vec3 s=normalize(cross(d,V)); float D=length(cameraPosition-position); vD=D; vN=length(position-uNear); vS=aSide; vP=aPar; float w=(.028+D*.0036)*uWide; gl_Position=projectionMatrix*viewMatrix*vec4(position+s*aSide*w,1.); }`,
    fragmentShader: `precision highp float; varying float vS,vP,vD,vN; uniform float uHead,uTime,uAhead,uDirect,uAll; void main(){ float e=1.-abs(vS); float core=smoothstep(.55,1.,e),halo=e*e; float past=step(vP,uHead); float age=uHead-vP; float sp=.72+.28*sin(vP*260.-uTime*2.2)*sin(vP*97.+uTime*1.3); vec3 c=mix(vec3(1.,.42,.09),vec3(1.,.70,.30),core)*(core*2.1+halo*.38)*sp*mix(1.,.42,smoothstep(0.,14.,age)); c*=smoothstep(.3,2.2,vN)*.55+.45*smoothstep(1.,14.,vN); vec3 a=vec3(.42,.62,.85)*core*smoothstep(.62,.8,sin(vP*190.)*.5+.5)*mix(uAhead,1.15,uAll)*smoothstep(mix(3.,70.,uAll),.2,-age)*smoothstep(26.,90.,vD); vec3 o=mix(a,c,past); gl_FragColor=vec4(uDirect>.5?pow(o,vec3(.6))*.75:o,1.); }`,
  })); m.frustumCulled = false; m.renderOrder = 5; return m
}
