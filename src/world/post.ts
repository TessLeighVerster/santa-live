import * as THREE from 'three'
import { TONE } from './mini'

/** HDR picture, then: soft glow, shallow focus, film curve, vignette and a little grain. One blur chain feeds glow and focus. */
export class Post {
  hdr: THREE.WebGLRenderTarget
  private mips: THREE.WebGLRenderTarget[] = []
  private ups: THREE.WebGLRenderTarget[] = []
  private down: THREE.ShaderMaterial
  private up: THREE.ShaderMaterial
  private final: THREE.ShaderMaterial
  private quad = new THREE.Mesh(new THREE.BufferGeometry())
  private scene = new THREE.Scene()
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  /** x: distance in focus, y: how quickly it blurs, z: strongest blur */
  focus = new THREE.Vector3(9, 0.09, 1)
  exposure = 1
  fade = new THREE.Vector4(0.03, 0.06, 0.12, 0)
  bloom = 0.85
  constructor(private r: THREE.WebGLRenderer, private samples: number, private levels = 5) {
    const T = { type: THREE.HalfFloatType, depthBuffer: false }
    this.hdr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples })
    this.hdr.depthTexture = new THREE.DepthTexture(4, 4); this.hdr.depthTexture.type = THREE.UnsignedIntType
    for (let i = 0; i < levels; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, T))
    for (let i = 0; i < levels - 1; i++) this.ups.push(new THREE.WebGLRenderTarget(4, 4, T))
    const g = this.quad.geometry; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad.frustumCulled = false; this.scene.add(this.quad)
    const vs = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'
    const mk = (fs: string, un: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float; varying vec2 u;\n' + fs, uniforms: un, depthTest: false, depthWrite: false })
    this.down = mk(`uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 c=vec3(0.); float w=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 s=min(texture2D(t,u+vec2(x,y)*px).rgb,vec3(24.)); float k=(x==0?2.:1.)*(y==0?2.:1.); if(first>.5) k/=1.+max(s.r,max(s.g,s.b)); c+=s*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } })
    this.up = mk(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u-vec2(px.x,-px.y)).rgb; gl_FragColor=vec4(mix(texture2D(b,u).rgb,c/16.,.62),1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } })
    this.final = mk(`uniform sampler2D t,m0,m1,g; uniform highp sampler2D d; uniform vec3 focus; uniform vec2 nf,res; uniform float bloom,exposure,time; uniform vec4 fade; ${TONE}
      float lin(float z){ return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
      void main(){ vec3 c=texture2D(t,u).rgb; float z=lin(texture2D(d,u).r);
        float coc=clamp(abs(z-focus.x)/z*focus.y*12.-.12,0.,1.)*focus.z; float edge=smoothstep(.62,1.05,length((u-vec2(.5,.48))*vec2(1.15,1.35)))*.5*step(.01,focus.z); coc=max(coc,edge);
        vec3 b0=texture2D(m0,u).rgb,b1=texture2D(m1,u).rgb; c=mix(c,b0,smoothstep(0.,.5,coc)); c=mix(c,b1,smoothstep(.5,1.,coc)*.85);
        vec3 gl=texture2D(g,u).rgb; c+=(max(gl-.06,0.)*.55+gl*.05)*bloom; c*=exposure;
        vec2 q=(u-.5)*vec2(min(1.,res.x/res.y*1.25),1.); c*=1.-dot(q,q)*.85; c=mix(c,fade.rgb,fade.a);
        c=filmic(c); float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*.014; gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, m0: { value: null }, m1: { value: null }, g: { value: null }, d: { value: null }, focus: { value: this.focus }, nf: { value: new THREE.Vector2(0.1, 1000) }, res: { value: new THREE.Vector2(1, 1) }, bloom: { value: 1 }, exposure: { value: 1 }, time: { value: 0 }, fade: { value: this.fade }, uDirect: { value: 0 } })
  }
  setSize(w: number, h: number) {
    this.hdr.setSize(w, h); let a = w, b = h
    this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); this.ups[i]?.setSize(a, b) })
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam) }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, to: THREE.WebGLRenderTarget | null = null) {
    const r = this.r; r.setRenderTarget(this.hdr); r.clear(); r.render(scene, cam)
    let src = this.hdr as THREE.WebGLRenderTarget
    this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i === 0 ? 1 : 0; this.pass(this.down, m); src = m })
    let last = this.mips[this.levels - 1]
    for (let i = this.levels - 2; i >= 1; i--) { const u = this.up.uniforms; u.t.value = last.texture; u.b.value = this.mips[i].texture; u.px.value.set(1 / last.width, 1 / last.height); this.pass(this.up, this.ups[i]); last = this.ups[i] }
    const u = this.final.uniforms; u.t.value = this.hdr.texture; u.d.value = this.hdr.depthTexture; u.m0.value = this.mips[0].texture; u.m1.value = this.mips[1].texture; u.g.value = last.texture
    u.nf.value.set(cam.near, cam.far); u.bloom.value = this.bloom; u.exposure.value = this.exposure; u.time.value = time % 10; u.res.value.set(this.hdr.width, this.hdr.height)
    this.pass(this.final, to); r.setRenderTarget(null)
  }
  dispose() { this.hdr.dispose(); this.mips.forEach(m => m.dispose()); this.ups.forEach(m => m.dispose()) }
}
