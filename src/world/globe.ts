import * as THREE from 'three'
import { TONE, type Light } from './mini'

export const R = 100
const LON = 8, LAT = 4
const GLOBE_V = /* glsl */ `varying vec3 vW; varying vec2 vU; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const GLOBE_F = /* glsl */ `
precision highp float; varying vec3 vW; varying vec2 vU;
uniform sampler2D uDay,uNight,uCloud,uNoise; uniform vec4 uTile; uniform float uTiled,uTime,uDrift,uDetail; uniform vec3 uSun,uMoonDir,uSantaV,uSanta,uSantaCol,uNose,uNoseCol;
${TONE}
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec3 n=normalize(vW),V=cameraPosition-vW; float dist=length(V); V/=dist;
  vec2 tu=(vU-uTile.xy)/uTile.zw; vec2 uv=mix(vU,tu,uTiled);
  vec3 day=texture2D(uDay,uv).rgb; vec3 raw=day; float lights=texture2D(uNight,uv).r;
  float sea=smoothstep(.004,.03,day.b-day.r*1.05)*smoothstep(.2,.12,day.r); day=mix(pow(day,vec3(.74))*vec3(.92,1.04,.92),day,sea);
  float near=smoothstep(70.,8.,dist)*uDetail; vec3 w=abs(n); w=w*w*w; w/=w.x+w.y+w.z;
  #define TRI(s) (texture2D(uNoise,vW.yz*(s)).rgb*w.x+texture2D(uNoise,vW.zx*(s)).rgb*w.y+texture2D(uNoise,vW.xy*(s)).rgb*w.z)
  vec3 a=TRI(.045)-.5,b=TRI(.23)-.5,c=TRI(1.1)-.5; vec3 hi=a*.5+b*.8+c*.9*near;
  vec3 land=day*(1.+hi.r*1.1*near*(1.-sea)); float lum=dot(land,vec3(.3,.6,.1)); land=max(vec3(0.),lum+(land-lum)*1.18);
  land*=mix(vec3(1.),vec3(1.12,1.,.8),b.g*near);
  vec3 N=normalize(n+hi*mix(.42,.1,sea)*near);
  float s=dot(n,uSun),d=smoothstep(-.1,.16,s),mo=max(dot(N,uMoonDir),0.);
  vec3 moon=vec3(.212,.456,.672);
  vec3 seaCol=mix(vec3(.008,.045,.075),day*vec3(.8,1.3,.95),.5);
  vec3 alb=mix(land*1.15,seaCol,sea);
  vec3 night=alb*(moon*(mo*1.55+.24)+vec3(.04,.07,.12));
  vec3 lit=alb*(vec3(1.25,1.12,.95)*max(dot(N,uSun),0.)+vec3(.10,.16,.26));
  // sea: ripples, moon path, sun path
  vec2 q=vW.xz+vW.yy*.7; vec2 rp=(texture2D(uNoise,q*.6+uTime*.006).rg+texture2D(uNoise,q*1.7-uTime*.009).gr-1.); vec3 Ns=normalize(n+vec3(rp.x,rp.y,rp.x-rp.y)*mix(.05,.13,near)); vec3 Rf=reflect(-V,Ns); float fr=.03+.97*pow(1.-max(dot(Ns,V),0.),5.);
  float mg=max(dot(Rf,uMoonDir),0.); night+=sea*moon*(pow(mg,140.)*6.+pow(mg,22.)*.42)+sea*fr*vec3(.02,.05,.1);
  lit+=sea*vec3(1.,.82,.6)*(pow(max(dot(Rf,uSun),0.),90.)*2.2+pow(max(dot(Rf,uSun),0.),14.)*.12);
  // clouds throw a soft shadow
  float cl=texture2D(uCloud,vU+vec2(uDrift,0.)).r; night*=1.-cl*.45; lit*=1.-cl*.4;
  // cities: a soft bed of light that breaks into single lamps close up
  float L=pow(lights,1.35); float cx=max(.25,sqrt(max(0.,1.-n.y*n.y))); float h=0.,dot1=0.; for(int k=0;k<2;k++){ float fk=float(k); vec2 g=vU*vec2(5200.,2600.)*(1.+fk*.83)+fk*17.3; vec2 id=floor(g),f=fract(g)-.5; h=hash(id+fk*31.); vec2 o=vec2(hash(id+3.1),hash(id+7.7))-.5; float sz=.10+.26*pow(hash(id+5.5),3.); float dd=length((f-o*(1.-2.*sz))*vec2(cx,1.)); dot1+=smoothstep(sz,0.,dd)*(.35+1.5*pow(hash(id+9.3),4.))*step(h,lights*1.5+.02)*step(.05,lights); }
  float lamps=mix(L,L*.2+dot1*(.5+lights)*1.5,smoothstep(45.,14.,dist)); vec3 glow=mix(vec3(1.,.40,.10),vec3(1.,.74,.40),smoothstep(.1,.85,lights));
  float tw=.85+.15*sin(uTime*(1.+h*2.)+h*40.); night+=glow*lamps*2.9*tw*(1.-cl*.5);
  vec3 col=mix(night,lit,d); col+=vec3(1.,.36,.12)*smoothstep(.16,0.,abs(s-.02))*.05;
  vec3 S=uSanta-vW; float sd=dot(S,S); col+=alb*uSantaCol*2.4*max(dot(n,S/sqrt(sd)),0.)/(1.+sd*.3); S=uNose-vW; sd=dot(S,S); col+=alb*uNoseCol*.8*max(dot(n,S/sqrt(sd)),0.)/(.5+sd);
  // air between us and the ground
  float rim=pow(1.-max(dot(n,V),0.),3.2); vec3 air=mix(vec3(.035,.10,.22)*(.35+.9*max(dot(n,uMoonDir),0.)),vec3(.25,.5,.95),d); air=mix(air,vec3(.9,.36,.16),smoothstep(.22,0.,abs(s))*.35);
  float lowCam=1.-smoothstep(30.,140.,length(cameraPosition)-100.); float haze=(1.-exp(-pow(dist/36.,2.4)))*lowCam; col=mix(col,air*1.05,haze*.93); col=mix(col,air,rim*.8*(1.-lowCam));
  gl_FragColor=finish(col,1.);
}`
const CLOUD_F = /* glsl */ `
precision highp float; varying vec3 vW; varying vec2 vU; uniform sampler2D uCloud,uNoise; uniform vec3 uSun,uMoonDir,uSantaV; uniform float uTime,uDrift,uClear;
${TONE}
void main(){
  vec3 n=normalize(vW),V=cameraPosition-vW; float dist=length(V); V/=dist; vec2 u=vU+vec2(uDrift,0.); float c=texture2D(uCloud,u).r;
  vec3 w=abs(n); w=w*w*w; w/=w.x+w.y+w.z; vec3 q=vW*.16; float e=texture2D(uNoise,q.yz).g*w.x+texture2D(uNoise,q.zx).g*w.y+texture2D(uNoise,q.xy).g*w.z; float e2=texture2D(uNoise,q.xy*3.7+q.zz).r;
  float near=smoothstep(90.,15.,dist); c=smoothstep(0.,1.,c+(e-.5)*.75*near*smoothstep(.02,.4,c)+(e2-.5)*.3*near*c);
  float away=length(vW-uSantaV*length(vW)); c*=mix(1.,smoothstep(7.,24.,away),uClear);
  float s=dot(n,uSun),d=smoothstep(-.1,.16,s); float mo=max(dot(n,uMoonDir),0.); float sh=texture2D(uCloud,u+vec2(.004,.003)).r; float body=.6+.4*smoothstep(.3,-.3,sh-c);
  vec3 col=mix(vec3(.17,.30,.44)*(.18+mo*1.05)*body,vec3(1.,.97,.93)*(.25+max(s,0.)*.95)*body,d); col+=vec3(1.,.42,.2)*smoothstep(.16,0.,abs(s-.01))*.22;
  float edge=max(dot(n,V),0.); float a=c*.8*smoothstep(.02,.3,edge)*smoothstep(2.,9.,dist); gl_FragColor=finish(col,a);
}`
const SKY_V = 'varying vec3 vD; uniform mat4 uInv; void main(){ vec4 p=uInv*vec4(position.xy,1.,1.); vD=p.xyz/p.w-cameraPosition; gl_Position=vec4(position.xy,1.,1.); }'
const SKY_F = /* glsl */ `
precision highp float; varying vec3 vD; uniform vec3 uSun,uMoonDir; uniform sampler2D uNoise; uniform float uTime,uAurora;
${TONE}
void main(){
  vec3 D=normalize(vD),C=cameraPosition; float t=-dot(C,D); vec3 P=C+D*max(t,0.); vec3 Cn=normalize(C); float h=length(P)-${R.toFixed(1)}+max(0.,-t)*.55; vec3 n=normalize(P);
  float s=dot(n,uSun),day=smoothstep(-.16,.14,s); float g=exp(-max(h,0.)/2.4),g2=exp(-max(h,0.)/8.);
  vec3 col=vec3(.0032,.0075,.0185)+vec3(.004,.006,.016)*smoothstep(-.6,.8,D.y);
  float band=1.-abs(dot(D,normalize(vec3(.45,.62,-.64)))); float mw=texture2D(uNoise,D.xy*1.3+D.zz*.7).r*texture2D(uNoise,D.yz*2.9).g; col+=vec3(.05,.07,.13)*pow(band,7.)*(.25+mw*1.5)*.8;
  vec3 air=mix(vec3(.04,.115,.24)*(.4+.8*max(dot(n,uMoonDir),0.)),vec3(.2,.46,1.),day); air=mix(air,vec3(1.,.42,.18),smoothstep(.26,0.,abs(s+.03))*.6);
  col+=air*(g*.95+g2*.13);
  // northern (and southern) lights
  float la=abs(n.y); float au=smoothstep(.86,.93,la)*smoothstep(.985,.94,la)*(1.-day); if(au>.001){ float lon=atan(n.z,n.x); float cur=texture2D(uNoise,vec2(lon*1.6+sin(h*.2+uTime*.05)*.05,uTime*.004)).g; float ray=texture2D(uNoise,vec2(lon*9.,uTime*.01)).r; float hh=smoothstep(1.,3.5,h)*exp(-max(h-3.5,0.)/4.5); col+=mix(vec3(.05,.85,.42),vec3(.42,.18,.75),smoothstep(4.,13.,h))*au*hh*smoothstep(.42,.8,cur)*(.4+ray)*.8*uAurora; }
  // the Moon, really full tonight
  float md=acos(clamp(dot(D,uMoonDir),-1.,1.)); float mr=.03; if(md<mr*1.05&&h>0.){ vec3 X=normalize(cross(uMoonDir,vec3(0.,1.,.01))),Y=cross(X,uMoonDir); vec2 q=vec2(dot(D,X),dot(D,Y))/mr; float rr=dot(q,q); float ma=texture2D(uNoise,q*.17+.31).r*.6+texture2D(uNoise,q*.6).g*.4; col=mix(col,vec3(.86,.93,1.)*(.62+.75*smoothstep(.3,.72,ma))*sqrt(max(1.-rr*.55,0.))*1.9,smoothstep(1.05,.96,sqrt(rr))); }
  col+=vec3(.30,.46,.66)*(exp(-md*13.)*.30+exp(-md*3.2)*.045)*step(0.,h);
  float sd=max(dot(D,uSun),0.); col+=vec3(1.,.85,.6)*(pow(sd,3000.)*30.+pow(sd,60.)*.25)*step(0.,h);
  gl_FragColor=finish(col,1.);
}`

export interface GlobeTextures { day: THREE.Texture; night: THREE.Texture; cloud: THREE.Texture }

export class Globe {
  group = new THREE.Group()
  private base: THREE.ShaderMaterial
  private patches: { mesh: THREE.Mesh; mid: THREE.Vector3; url: string; state: 0 | 1 | 2; mat?: THREE.ShaderMaterial }[] = []
  clouds: THREE.Mesh
  sky: THREE.Mesh
  stars: THREE.Points
  uniforms
  constructor(light: Light, private texBase: string, tex: GlobeTextures) {
    const u = this.uniforms = {
      ...light, uDay: { value: tex.day }, uNight: { value: tex.night }, uCloud: { value: tex.cloud }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uSantaV: { value: new THREE.Vector3(0, 1, 0) },
      uTile: { value: new THREE.Vector4(0, 0, 1, 1) }, uTiled: { value: 0 }, uDrift: { value: 0 }, uDetail: { value: 1 }, uClear: { value: 1 }, uAurora: { value: 1 }, uInv: { value: new THREE.Matrix4() },
    }
    this.base = new THREE.ShaderMaterial({ vertexShader: GLOBE_V, fragmentShader: GLOBE_F, uniforms: u })
    for (let y = 0; y < LAT; y++) for (let x = 0; x < LON; x++) {
      const g = new THREE.SphereGeometry(R, 26, 26, (x / LON) * Math.PI * 2, Math.PI * 2 / LON, (y / LAT) * Math.PI, Math.PI / LAT), uv = g.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i)) / LON, 1 - (y + 1 - uv.getY(i)) / LAT)
      g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, this.base); this.group.add(mesh); this.patches.push({ mesh, mid: g.boundingSphere!.center.clone().normalize(), url: `${x}${y}`, state: 0 })
    }
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(R + 1.7, 96, 64), new THREE.ShaderMaterial({ vertexShader: GLOBE_V, fragmentShader: CLOUD_F, uniforms: u, transparent: true, depthWrite: false, side: THREE.FrontSide })); this.clouds.renderOrder = 3; this.group.add(this.clouds)
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    this.sky = new THREE.Mesh(q, new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: u, depthWrite: false, depthFunc: THREE.LessEqualDepth })); this.sky.frustumCulled = false; this.sky.renderOrder = -1
    this.sky.onBeforeRender = (_r, _s, c) => { u.uInv.value.copy((c as THREE.PerspectiveCamera).matrixWorld).multiply((c as THREE.PerspectiveCamera).projectionMatrixInverse) }; this.group.add(this.sky)
    this.stars = makeStars(light); this.group.add(this.stars)
  }
  setBase(day: THREE.Texture, night: THREE.Texture) { this.uniforms.uDay.value = day; this.uniforms.uNight.value = night }
  /** Sharper ground close to a point. keep = how many tiles may stay in memory. */
  sharpen(v: THREE.Vector3, keep: number, load: (url: string) => Promise<THREE.Texture>) {
    const near = [...this.patches].sort((a, b) => b.mid.dot(v) - a.mid.dot(v)).slice(0, keep)
    for (const p of this.patches) {
      if (near.includes(p) && p.state === 0) {
        p.state = 1
        Promise.all([load(`${this.texBase}t/d${p.url}.webp`), load(`${this.texBase}t/n${p.url}.webp`)]).then(([d, n]) => {
          const x = Number(p.url[0]), y = Number(p.url[1])
          p.mat = new THREE.ShaderMaterial({ vertexShader: GLOBE_V, fragmentShader: GLOBE_F, uniforms: { ...this.uniforms, uDay: { value: d }, uNight: { value: n }, uTiled: { value: 1 }, uTile: { value: new THREE.Vector4(x / LON, 1 - (y + 1) / LAT, 1 / LON, 1 / LAT) } } })
          p.mesh.material = p.mat; p.state = 2
        }).catch(() => { p.state = 0 })
      } else if (!near.includes(p) && p.state === 2) { p.mat!.uniforms.uDay.value.dispose(); p.mat!.uniforms.uNight.value.dispose(); p.mat!.dispose(); p.mesh.material = this.base; p.mat = undefined; p.state = 0 }
    }
  }
}
function makeStars(light: Light) {
  const n = 2600, p = new Float32Array(n * 3), a = new Float32Array(n * 2); let s = 99; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  for (let i = 0; i < n; i++) { const z = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - z * z); p.set([q * Math.cos(t), z, q * Math.sin(t)], i * 3); a.set([Math.pow(r(), 5), r()], i * 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 2))
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...light, uPx: { value: 1 } },
    vertexShader: `attribute vec2 aS; uniform float uTime,uPx; varying float b; varying vec3 c; void main(){ vec3 C=cameraPosition,D=position; float t=-dot(C,D); float h=length(C+D*max(t,0.))-${R.toFixed(1)}+max(0.,-t)*.55; b=(.5+aS.x*3.4)*smoothstep(1.,9.,h)*(.75+.25*sin(uTime*(.7+aS.y*2.)+aS.y*90.)); c=mix(vec3(.7,.84,1.),vec3(1.,.86,.68),step(.72,aS.y)); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(D*500.,1.); gl_Position=p.xyww; gl_PointSize=(1.5+aS.x*2.9)*uPx; }`,
    fragmentShader: `varying float b; varying vec3 c; ${TONE} void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=finish(c*b*smoothstep(1.,.1,r),1.); }` }))
  m.frustumCulled = false; m.renderOrder = 0; return m
}
