import * as THREE from 'three'

/** Draws the baked miniatures: one material for stone, wood, people and leaves, one for water, one for mist. */

export interface MiniMeta { viewFrom: number; height: number; radius: number; sacred?: boolean }
export interface MiniHead { meta: MiniMeta; size: number; mid: number[]; nv: number; ni: number; wide: boolean; nw: number; mist: number[][]; lights: { p: number[]; c: string; power: number; reach: number }[] }

const srgb = (h: string) => new THREE.Color(h)

/** Shared by everything in a scene. Make one set per scene with makeLight(). */
export function makeLight() {
  return {
    uTime: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
    uMoon: { value: srgb('#7FB4D6').multiplyScalar(1.15) },
    uSky: { value: srgb('#2a4a78').multiplyScalar(0.55) },
    uGround: { value: srgb('#1a2438').multiplyScalar(0.4) },
    uSanta: { value: new THREE.Vector3(0, 1e5, 0) },
    uSantaCol: { value: srgb('#FFB24A').multiplyScalar(0) },
    uNose: { value: new THREE.Vector3(0, 1e5, 0) },
    uNoseCol: { value: new THREE.Color(1, 0.08, 0.05).multiplyScalar(0) },
    uFogCol: { value: srgb('#0c1c36') },
    uFog: { value: new THREE.Vector3(1e6, 2e6, 0.9) },
    uWarm: { value: 1 },
    uNoise: { value: noiseTexture() },
    uDirect: { value: 0 },
  }
}
export type Light = ReturnType<typeof makeLight>

let noiseTex: THREE.DataTexture | null = null
export function noiseTexture() {
  if (noiseTex) return noiseTex
  const n = 128, d = new Uint8Array(n * n * 4)
  let s = 1234567; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  const layer = (freq: number) => { const g = Array.from({ length: freq * freq }, rnd); return (x: number, y: number) => { const u = (x / n) * freq, v = (y / n) * freq, i = Math.floor(u), j = Math.floor(v), f = (t: number) => t * t * (3 - 2 * t), a = f(u - i), b = f(v - j), G = (p: number, q: number) => g[(q % freq) * freq + (p % freq)]; return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b } }
  const L = [4, 8, 16, 32, 64].map(layer), M = [8, 16, 32, 64, 128].map(layer), WL = [0.3, 0.26, 0.2, 0.14, 0.1], WM = [0.16, 0.2, 0.22, 0.22, 0.2], st = (v: number) => Math.max(0, Math.min(255, ((v - 0.5) * 2.1 + 0.5) * 255))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0, b = 0
    for (let k = 0; k < 5; k++) { a += L[k](x, y) * WL[k]; b += M[k](x, y) * WM[k] }
    const i = (y * n + x) * 4; d[i] = st(a); d[i + 1] = st(b); d[i + 2] = rnd() * 255; d[i + 3] = 255
  }
  noiseTex = new THREE.DataTexture(d, n, n); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4; noiseTex.needsUpdate = true
  return noiseTex
}

/** Used by every material when there is no post-processing pass. */
export const TONE = /* glsl */ `
uniform float uDirect;
vec3 filmic(vec3 c){ c*=.92; mat3 a=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142); mat3 b=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.15190,-.0980434,-.0990297,-.0989612,1.15107);
  c=a*c; c=clamp((log2(max(c,vec3(1e-6)))+10.0)/14.5,0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; c=b*c; 
  float l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),l+(c-l)*1.2); c=pow(c,vec3(1.1)); return clamp(c,0.,1.); }
vec4 finish(vec3 c,float a){ return uDirect>.5?vec4(filmic(c),a):vec4(c,a); }
`
// filmic() returns display values (the curve already ends in display space).

const VERT = /* glsl */ `
attribute vec4 aCol; attribute vec4 aWarm; attribute vec4 aMat; attribute float aPhase;
uniform float uTime;
varying vec3 vP,vN,vW,vNo; varying vec4 vCol,vWarm; varying vec3 vMat; varying float vTw;
#ifdef EXTRA
EXTRA
#endif
void main(){
  vec3 p=position, n=normal; float an=floor(aMat.w*255.+.5); vTw=1.; float ph=aPhase*6.2831;
  if(an==1.) vTw=.82+.18*sin(uTime*(5.+aPhase*4.)+ph*7.)*sin(uTime*2.3+ph*3.);
  else if(an==2.) vTw=.55+.45*sin(uTime*(1.1+aPhase*1.7)+ph*11.);
  else if(an==3.) p+=vec3(sin(uTime*1.1+ph+p.x*2.),0.,cos(uTime*.9+ph+p.z*2.))*.012*smoothstep(0.,1.,p.y);
  else if(an==4.) p+=n*.03*sin(uTime*3.+p.x*9.+p.y*6.+ph);
  else if(an==5.) vTw=.45+.55*smoothstep(-.2,.6,sin(uTime*2.+ph));
  else if(an==6.){ float s=sin(uTime*(1.8+aPhase)+ph*5.); p.y+=abs(s)*.007; p.x+=s*.004; }
  else if(an==7.) vTw=.6+.4*step(.08,fract(aPhase*7.+floor(uTime*.07+aPhase*13.)*.618));
  else if(an==8.){ p.y+=sin(uTime*.9+ph)*.02; }
  #ifdef POSE
  POSE
  #endif
  vCol=aCol; vWarm=aWarm; vMat=aMat.xyz; vP=p; vNo=n;
  #ifdef USE_INSTANCING
  vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*n);
  #else
  vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*n);
  #endif
  vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
}`
const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uMoonDir,uMoon,uSky,uGround,uSanta,uSantaCol,uNose,uNoseCol,uFogCol,uFog; uniform float uWarm,uScale,uFade,uFill; uniform sampler2D uNoise;
varying vec3 vP,vN,vW,vNo; varying vec4 vCol,vWarm; varying vec3 vMat; varying float vTw;
${TONE}
vec3 tri(vec3 p,vec3 w){ return texture2D(uNoise,p.yz).rgb*w.x+texture2D(uNoise,p.zx).rgb*w.y+texture2D(uNoise,p.xy).rgb*w.z; }
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW),No=normalize(vNo); if(dot(N,V)<0.&&!gl_FrontFacing) {N=-N;}
  vec3 alb=vCol.rgb*vCol.rgb; float ao=vCol.a; float emit=vWarm.a;
  vec3 tw=abs(No); tw=tw*tw; tw/=tw.x+tw.y+tw.z;
  vec3 n0=tri(vP*.45*uScale,tw),n1=tri(vP*1.6*uScale,tw),n2=tri(vP*6.*uScale,tw);
  float g=vMat.x; vec3 hi=(n1-.5)*.6+(n2-.5);
  alb*=mix(1.,.5+1.0*n0.r,g*.7); alb*=1.+g*(hi.r*1.15); alb*=mix(1.,smoothstep(-.1,.34,n1.g*.55+n2.r*.45),g*.55);
  alb=mix(alb,alb*vec3(1.1,1.,.86),(n0.g-.5)*g*1.6);
  float mo=vMat.y*smoothstep(.46,.66,n1.g*.42+n0.r*.3+n2.r*.2+max(No.y,0.)*.22+(1.-ao)*.18);
  alb=mix(alb,mix(vec3(.035,.085,.03),vec3(.10,.17,.045),n2.g)*(.55+n1.r),mo);
  N=normalize(N+vec3(hi.r,hi.g,hi.b)*g*.85*(1.-emit));
  float nl=max(dot(N,uMoonDir),0.); float sh=smoothstep(.18,.75,ao);
  vec3 light=uMoon*nl*sh*2.3+mix(uGround,uSky,No.y*.5+.5)*ao*1.3;
  vec3 warm=vWarm.rgb*vWarm.rgb*4.*uWarm; light+=warm;
  vec3 L=uSanta-vW; float d2=dot(L,L); light+=uSantaCol*max(dot(N,L/sqrt(d2))*.8+.2,0.)*mix(.4,1.,ao)/(1.+d2*.22);
  L=uNose-vW; d2=dot(L,L); light+=uNoseCol*max(dot(N,L/sqrt(d2))*.8+.2,0.)*ao*.16/(.05+d2*2.2);
  light+=vec3(1.,.72,.45)*uFill*(.35+.65*max(dot(N,V),0.))*ao;
  vec3 col=alb*light;
  float m=vMat.z; vec3 H=normalize(uMoonDir+V); float fr=pow(1.-max(dot(N,V),0.),4.);
  float sp=pow(max(dot(N,H),0.),mix(14.,60.,m)); col+=uMoon*sp*sh*mix(.05,.9,m)*mix(vec3(1.),alb*2.5,m);
  if(m>.01){ vec3 R=reflect(-V,N); float up=smoothstep(-.3,.7,R.y); vec3 env=mix(vec3(.9,.42,.12)*(.12+warm*.8),uSky*1.7+uMoon*pow(max(dot(R,uMoonDir),0.),24.)*2.,up); col=mix(col,col*.35+env*mix(vec3(.5),alb*1.9,.85)*(.35+.65*ao),m); }
  col+=(uMoon*.32+warm*.12)*fr*ao*(1.-emit);
  col=mix(col,alb*(1.3+emit*6.5)*vTw,step(.02,emit)*smoothstep(0.,.25,emit));
  float fd=length(cameraPosition-vW); float f=smoothstep(uFog.x,uFog.y,fd)*uFog.z; col=mix(col,uFogCol,f);
  gl_FragColor=finish(col,uFade);
}`
const W_VERT = /* glsl */ `
attribute vec4 aCol; attribute vec4 aKind; varying vec3 vP,vN,vW; varying vec4 vCol; varying vec2 vK,vUv2;
void main(){ vP=position; vCol=aCol; vK=aKind.xy; vUv2=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const W_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uMoonDir,uMoon,uSky,uSanta,uSantaCol,uFogCol,uFog; uniform vec3 uGlow[4],uGlowP[4]; uniform float uTime,uFade,uScale; uniform sampler2D uNoise;
varying vec3 vP,vN,vW; varying vec4 vCol; varying vec2 vK,vUv2;
${TONE}
void main(){
  vec3 base=vCol.rgb*vCol.rgb,V=normalize(cameraPosition-vW),N0=normalize(vN),N=N0; vec3 col; float a=1.;
  if(vK.x>.5){
    vec2 u=vec2(vUv2.x*2.2,vUv2.y*.55-uTime*.42); float s=texture2D(uNoise,u*vec2(2.4,.6)).r,t=texture2D(uNoise,u*vec2(5.,.9)+vec2(.3,-uTime*.25)).g;
    float st=smoothstep(.3,.8,s*.6+t*.55); col=mix(base*.8,vec3(.72,.86,.95),st)*(uMoon*(.55+.5*max(dot(N0,uMoonDir),0.))+uSky*.7);
    for(int i=0;i<4;i++){ vec3 L=uGlowP[i]-vW; col+=uGlow[i]*st*.55/(.3+dot(L,L)*.5); }
    a=mix(.72,1.,st);
  } else {
    vec2 q=vP.xz*1.5*uScale; vec2 n=texture2D(uNoise,q+uTime*vec2(.012,.009)).rg+texture2D(uNoise,q*2.3-uTime*vec2(.017,-.011)).gr-1.;
    N=normalize(N0+vec3(n.x,0.,n.y)*.3); float fr=.04+.96*pow(1.-max(dot(N,V),0.),4.); vec3 R=reflect(-V,N);
    col=base*(uMoon*.5+uSky)+mix(uSky*.8,uSky*1.6+uFogCol*.6,1.-max(R.y,0.))*fr;
    col+=uMoon*pow(max(dot(R,uMoonDir),0.),90.)*7.+uMoon*pow(max(dot(R,uMoonDir),0.),14.)*.35;
    for(int i=0;i<4;i++){ vec3 L=uGlowP[i]-vW; float d=length(L); vec3 l=L/max(d,1e-3); vec3 rr=normalize(vec3(R.x,max(R.y,.02)*.3,R.z)),ll=normalize(vec3(l.x,max(l.y,.02)*.3,l.z)); col+=uGlow[i]*(pow(max(dot(rr,ll),0.),40.)*1.1+.025/(1.+d*d))/(1.+d*.5); }
    vec3 S=uSanta-vW; float sd=dot(S,S); col+=uSantaCol*pow(max(dot(R,S/sqrt(sd)),0.),30.)*2./(1.+sd*.04);
    float fo=smoothstep(.62,.8,texture2D(uNoise,q*1.4+n*.05+uTime*.01).r+vCol.a*.45-.1)*vCol.a; col=mix(col,vec3(.6,.75,.85)*(uMoon*.7+uSky*.6),fo);
  }
  float f=smoothstep(uFog.x,uFog.y,length(cameraPosition-vW))*uFog.z; col=mix(col,uFogCol,f);
  gl_FragColor=finish(col,a*uFade);
}`
const M_VERT = /* glsl */ `
attribute vec4 aPuff; attribute vec4 aTint; varying vec2 vQ; varying vec4 vT; varying float vZ; uniform float uTime; uniform float uPuff;
void main(){ vQ=position.xy; vT=aTint; vec3 c=aPuff.xyz; float s=length(modelMatrix[0].xyz); c+=vec3(sin(uTime*.13+c.x*3.),.3*sin(uTime*.17+c.z*5.),cos(uTime*.11+c.z*3.))*aPuff.w*.12;
  vec4 v=viewMatrix*modelMatrix*vec4(c,1.); v.xy+=position.xy*aPuff.w*s*vec2(1.25,.8); vZ=-v.z/(aPuff.w*s); gl_Position=projectionMatrix*v; }`
const M_FRAG = /* glsl */ `
precision highp float; varying vec2 vQ; varying vec4 vT; varying float vZ; uniform sampler2D uNoise; uniform float uTime,uFade; uniform vec3 uMoon,uSky;
${TONE}
void main(){ float r=length(vQ); float n=texture2D(uNoise,vQ*.22+vT.rg+uTime*.006).r; float a=smoothstep(1.,.1,r+(n-.5)*.7)*vT.a*smoothstep(.15,1.3,vZ); vec3 c=vT.rgb*(uMoon*.6+vec3(.12))*(.7+.6*n); gl_FragColor=finish(c,a*uFade); }`

export function solidMaterial(light: Light, o: { transparent?: boolean; extra?: string; pose?: string; uniforms?: Record<string, THREE.IUniform>; scale?: number } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: o.extra || o.pose ? VERT.replace('#ifdef EXTRA\nEXTRA\n#endif', o.extra ?? '').replace('#ifdef POSE\n  POSE\n  #endif', o.pose ?? '') : VERT.replace('#ifdef EXTRA\nEXTRA\n#endif', '').replace('#ifdef POSE\n  POSE\n  #endif', ''),
    fragmentShader: FRAG, uniforms: { ...light, uScale: { value: o.scale ?? 1 }, uFade: { value: 1 }, uFill: { value: 0 }, ...o.uniforms }, side: THREE.DoubleSide,
  })
}

export interface Mini { group: THREE.Group; head: MiniHead; solid: THREE.Mesh; triangles: number; dispose(): void }

export async function gunzip(r: Response): Promise<ArrayBuffer> {
  const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2)
  if (u[0] !== 0x1f || u[1] !== 0x8b) return b // the server already unpacked it
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export interface MiniData { head: MiniHead; solid: THREE.BufferGeometry; water: THREE.BufferGeometry | null; mist: THREE.InstancedBufferGeometry | null }
export function parseMini(b: ArrayBuffer): MiniData {
  const hl = new DataView(b).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl))) as MiniHead
  let o = 8 + hl
  const take = <T>(C: { new (b: ArrayBuffer, o: number, n: number): T; BYTES_PER_ELEMENT: number }, n: number): T => { const a = new C(b, o, n); o += n * C.BYTES_PER_ELEMENT; return a }
  const unq = (q: Int16Array, n: number) => { const f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) f[i * 3 + j] = (q[i * 4 + j] / 65534) * h.size + h.mid[j]; return f }
  const P = take(Int16Array, h.nv * 4), N = take(Int8Array, h.nv * 4), C = take(Uint8Array, h.nv * 4), W = take(Uint8Array, h.nv * 4), A = take(Uint8Array, h.nv * 4)
  const wp = take(Int16Array, h.nw * 4), wn = take(Int8Array, h.nw * 4), wu = take(Float32Array, h.nw * 2), wc = take(Uint8Array, h.nw * 8)
  const I = h.wide ? take(Uint32Array, h.ni) : take(Uint16Array, h.ni)
  const g = new THREE.BufferGeometry(), ph = new Float32Array(h.nv)
  for (let i = 0; i < h.nv; i++) ph[i] = P[i * 4 + 3] / 32767
  g.setAttribute('position', new THREE.BufferAttribute(unq(P, h.nv), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true))
  g.setAttribute('aWarm', new THREE.BufferAttribute(W, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1)); g.setIndex(new THREE.BufferAttribute(I as Uint16Array, 1))
  g.computeBoundingSphere()
  let water: THREE.BufferGeometry | null = null
  if (h.nw) {
    water = new THREE.BufferGeometry(); const wi = new THREE.InterleavedBuffer(wc, 8)
    water.setAttribute('position', new THREE.BufferAttribute(unq(wp, h.nw), 3)); water.setAttribute('normal', new THREE.BufferAttribute(wn, 4, true)); water.setAttribute('uv', new THREE.BufferAttribute(wu, 2))
    water.setAttribute('aCol', new THREE.InterleavedBufferAttribute(wi, 4, 0, true)); water.setAttribute('aKind', new THREE.InterleavedBufferAttribute(wi, 4, 4, true)); water.computeBoundingSphere()
  }
  let mist: THREE.InstancedBufferGeometry | null = null
  if (h.mist.length) {
    mist = new THREE.InstancedBufferGeometry(); mist.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); mist.setIndex([0, 1, 2, 0, 2, 3])
    mist.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(h.mist.flatMap(m => m.slice(0, 4))), 4)); mist.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(h.mist.flatMap(m => [m[5], m[6], m[7], m[4]])), 4)); mist.instanceCount = h.mist.length
  }
  return { head: h, solid: g, water, mist }
}

const cache = new Map<string, Promise<MiniData>>()
export function fetchMini(url: string): Promise<MiniData> {
  let p = cache.get(url)
  if (!p) { p = fetch(url).then(async r => { if (!r.ok) throw new Error(url + ' ' + r.status); return parseMini(await gunzip(r)) }); p.catch(() => cache.delete(url)); cache.set(url, p) }
  return p
}
export const forgetMini = (url: string) => cache.delete(url)

export function makeMini(d: MiniData, light: Light, scale = 1): Mini {
  const group = new THREE.Group(), detail = Math.max(1, scale)
  const solid = new THREE.Mesh(d.solid, solidMaterial(light, { scale: detail })); group.add(solid)
  const mats: THREE.Material[] = [solid.material as THREE.Material]
  if (d.water) {
    const L = d.head.lights
    const m = new THREE.ShaderMaterial({ vertexShader: W_VERT, fragmentShader: W_FRAG, transparent: true, side: THREE.DoubleSide, uniforms: { ...light, uScale: { value: 1 }, uFade: { value: 1 }, uGlow: { value: [0, 1, 2, 3].map(i => (L[i] ? srgb(L[i].c).multiplyScalar(Math.min(3, L[i].power * 0.6)) : new THREE.Color(0, 0, 0))) }, uGlowP: { value: [0, 1, 2, 3].map(i => new THREE.Vector3(...((L[i]?.p ?? [0, 1e4, 0]) as [number, number, number]))) } } })
    const w = new THREE.Mesh(d.water, m), local = (m.uniforms.uGlowP.value as THREE.Vector3[]).map(v => v.clone())
    w.onBeforeRender = () => local.forEach((v, i) => (m.uniforms.uGlowP.value as THREE.Vector3[])[i].copy(v).applyMatrix4(w.matrixWorld))
    w.renderOrder = 2; group.add(w); mats.push(m)
  }
  if (d.mist) {
    const m = new THREE.ShaderMaterial({ vertexShader: M_VERT, fragmentShader: M_FRAG, transparent: true, depthWrite: false, uniforms: { ...light, uFade: { value: 1 }, uPuff: { value: 1 } } })
    const w = new THREE.Mesh(d.mist, m); w.frustumCulled = false; w.renderOrder = 6; group.add(w); mats.push(m)
  }
  group.scale.setScalar(scale)
  return { group, head: d.head, solid, triangles: d.head.ni / 3, dispose() { mats.forEach(m => m.dispose()) } }
}
