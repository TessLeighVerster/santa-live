import * as THREE from 'three'
import { R } from './globe'
import { loadBorders } from './borders'
import { TONE, type Light } from './mini'
/** Country borders: fine warm lines that lie on the ground, always about a pixel and a half wide. */
export async function makeBorders(url: string, light: Light): Promise<THREE.Mesh> { return makeLines(await loadBorders(url, R), light) }
/** The same line for any pairs of points on the globe. */
export function makeLines(seg: Float32Array, light: Light): THREE.Mesh {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(seg, 6, 1)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(b, 3, 3)); g.instanceCount = seg.length / 6
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...light, uSize: { value: new THREE.Vector2(390, 844) }, uLift: { value: 1.0004 }, uShow: { value: 0 }, uHigh: { value: 0 }, uCol: { value: new THREE.Color(1, 0.8, 0.5) }, uWide: { value: 1 } },
    vertexShader: `attribute vec3 aA,aB; uniform vec2 uSize; uniform float uLift,uHigh,uWide; varying float s,f; void main(){ vec3 A=aA*uLift,B=aB*uLift; vec4 a=projectionMatrix*viewMatrix*vec4(A,1.),b=projectionMatrix*viewMatrix*vec4(B,1.); s=position.y; if(a.w<.1||b.w<.1){ gl_Position=vec4(2.,2.,2.,1.); f=0.; return; } vec2 d=(b.xy/b.w-a.xy/a.w)*uSize; d=dot(d,d)>1e-9?normalize(d):vec2(1.,0.); vec4 p=position.x<.5?a:b; vec3 P=position.x<.5?A:B; p.xy+=vec2(-d.y,d.x)*position.y*mix(2.6,2.1,uHigh)*uWide/uSize*p.w; float D=length(cameraPosition-P); f=mix(exp(-pow(D/34.,2.))*smoothstep(1.,3.,D),smoothstep(.02,.3,dot(normalize(P),normalize(cameraPosition-P))),uHigh); gl_Position=p; }`,
    fragmentShader: `precision highp float; varying float s,f; uniform float uShow,uHigh; uniform vec3 uCol; ${TONE} void main(){ float e=1.-abs(s); gl_FragColor=finish(uCol*mix(.62,.5,uHigh),smoothstep(0.,.55,e)*f*uShow*mix(.62,.55,uHigh)); }` }))
  m.frustumCulled = false; m.renderOrder = 2; return m
}
