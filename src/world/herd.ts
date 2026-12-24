/**
 * What makes each of the nine reindeer itself: build, antlers, ears, coat and habits.
 * The model in actors/herd.ts is one ordinary reindeer that wears every kind of antlers at once. The graphics card gives each animal its own
 * proportions before it moves (SHAPE), folds away the antlers it does not wear, and paints its own coat over the baked one (COAT).
 * Order: Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, Blitzen, Rudolph (DEER in team.ts).
 */
export const CLASSIC = 0, GRAND = 1, LYRE = 2, YOUNG = 3
export interface Look {
  /** Whole animal, 1 = the model. */
  size: number
  /** a step forwards or back from his place, so that no hoof stands over a crack between two planks at any stop */
  at?: number
  /** long: longer body (units). hair: size of the tuft on the forehead, 0 = none. */
  long: number; hair?: number
  /** legs, neck: longer or shorter by this many units. chest, rump: wider by this part of their width. deep: how far belly and withers go out. mane: fullness of the ruff. leg: thicker legs. */
  legs: number; neck: number; chest: number; rump: number; deep: number; mane: number; leg: number
  /** head: size of the head. nose: length of the muzzle, in units. eye: size of the eyes. lid: how far the lid comes down, in radians. */
  head: number; nose: number; eye: number; lid: number
  /** kind, size, spread (outwards) and lean (backwards), in radians; uneven: how much the left one differs from the right one; tone: 0 pale bone to 1 dark horn. */
  antlers: [kind: number, size: number, spread: number, lean: number, uneven: number, tone: number]
  /** up (radians, minus hangs down), forward (radians), size. */
  ears: [number, number, number]
  /** Fur, the pale fur of mane, muzzle and belly, and how dark the back is (0 to 1.5). */
  fur: string; pale: string; back: number
  /** How pale mane, muzzle and belly are, 0 = like the fur, 1 = as pale as it gets. bib: 0 = the whole neck is pale, 1 = only its front. */
  mark: [mane: number, muzzle: number, belly: number, bib: number]
  /** Up to which height the legs are pale (1) or dark (-1). */
  socks: [number, number]
  /** A white mark on the face, freckles with small pale spots on the back, a dark saddle. */
  face?: 'star' | 'blaze'; spots?: number; saddle?: number
  /** beat: where in the stride it is, in radians. step: how far it reaches. neckDown, noseDown: how it carries its head, in radians. nod: how much the head moves with the stride. */
  beat: number; step: number; neckDown: number; noseDown: number; nod: number
}
export const HERD: Look[] = [
  { // Dasher: a slim runner with long legs, antlers swept back, a white blaze
    size: 0.99, long: 0, legs: 0.085, neck: 0.045, chest: -0.15, rump: -0.1, deep: -0.5, mane: 0, leg: -0.0015, head: 0.97, nose: 0.012, eye: 1, lid: 0, antlers: [CLASSIC, 0.95, -0.06, 0.36, 0.05, 0.55], ears: [-0.17, -0.42, 1],
    fur: '#7d4a30', pale: '#eadcc4', back: 0.9, mark: [0.85, 1, 0.8, 1], socks: [0.27, 1], face: 'blaze', beat: 0, step: 1, neckDown: -0.1, noseDown: 0.02, nod: 1 },
  { // Dancer: light and elegant, long neck, antlers like a lyre
    size: 0.95, long: 0.02, legs: 0.06, neck: 0.075, chest: -0.16, rump: -0.12, deep: -0.35, mane: 0.1, leg: -0.002, head: 0.93, nose: 0, eye: 1.06, lid: 0.12, antlers: [LYRE, 0.86, 0, 0.04, 0.02, 0.15], ears: [0.09, 0.35, 1.05],
    fur: '#c4a57a', pale: '#f3ead8', back: 0.45, mark: [1, 1, 1, 0], socks: [0.16, 1], beat: 0.6, step: 1, neckDown: -0.12, noseDown: 0.14, nod: 0.8 },
  { // Prancer: grey with a silver mane, proud chest, wide antlers
    size: 1.01, long: 0, at: -0.02, legs: 0.02, neck: 0.03, chest: 0.08, rump: 0.02, deep: 0.3, mane: 0.9, leg: 0, head: 1, nose: 0, eye: 1, lid: 0.15, antlers: [GRAND, 0.86, 0.1, -0.04, -0.06, 0.4], ears: [-0.2, -0.05, 1],
    fur: '#7b6a59', pale: '#e2ded6', back: 1, mark: [1, 0.5, 0.7, 0], socks: [0.2, 0.7], saddle: 0.5, beat: 4.4, step: 0.98, neckDown: -0.16, noseDown: 0.16, nod: 1.1 },
  { // Vixen: small and neat, russet with dark stockings
    size: 0.905, long: -0.03, legs: -0.01, neck: 0, chest: -0.07, rump: -0.02, deep: -0.1, mane: 0.15, leg: -0.001, head: 0.97, nose: -0.006, eye: 1.08, lid: 0, antlers: [YOUNG, 1.1, -0.05, 0.14, 0.05, 0.3], ears: [0.3, 0.45, 1.25],
    fur: '#a05c35', pale: '#f2e4cc', back: 0.6, mark: [1, 1, 0.9, 0.25], socks: [0.4, -0.9], beat: 5, step: 0.98, neckDown: -0.03, noseDown: 0, nod: 1 },
  { // Comet: honey gold, a star on the forehead
    size: 0.99, long: 0, at: -0.02, legs: 0.015, neck: 0.01, chest: 0, rump: 0.02, deep: 0, mane: 0.35, leg: 0, head: 1, nose: -0.006, eye: 1, lid: 0, antlers: [CLASSIC, 1.02, 0.16, -0.12, 0.07, 0.8], ears: [-0.05, 0.5, 1],
    fur: '#a97d48', pale: '#ead0a4', back: 1.1, mark: [0.8, 0.45, 0.7, 0.55], socks: [0.3, 0.9], face: 'star', beat: 8.8, step: 1, neckDown: -0.1, noseDown: 0.07, nod: 1.05 },
  { // Cupid: the round little one, cocoa with freckles
    size: 0.88, long: -0.055, hair: 1.15, legs: -0.04, neck: -0.035, chest: 0.14, rump: 0.14, deep: 0.25, mane: 0.1, leg: 0.001, head: 1.13, nose: -0.018, eye: 1.18, lid: 0, antlers: [YOUNG, 0.95, 0.12, 0, 0.08, 0.1], ears: [-0.4, 0.1, 1.22],
    fur: '#6d4833', pale: '#e4c9aa', back: 0.7, mark: [0.8, 1, 0.9, 0.75], socks: [0.13, 1], spots: 1, beat: 9.4, step: 0.96, neckDown: -0.05, noseDown: 0.05, nod: 1.2 },
  { // Donner: big, dark and calm, the widest antlers
    size: 1.08, long: -0.04, legs: -0.02, neck: -0.005, chest: 0.24, rump: 0.16, deep: 0.8, mane: 1.15, leg: 0.005, head: 1.05, nose: 0.006, eye: 0.95, lid: 0.3, antlers: [GRAND, 0.92, -0.05, 0.06, 0.04, 1], ears: [-0.45, -0.1, 0.95],
    fur: '#513629', pale: '#b3a08c', back: 0.8, mark: [0.8, 0.7, 0.3, 0], socks: [0.12, 0.5], beat: 13.2, step: 0.97, neckDown: 0.06, noseDown: 0.02, nod: 0.8 },
  { // Blitzen: pale and quick, darker along the back
    size: 0.98, long: 0, at: -0.02, legs: 0.055, neck: 0.02, chest: -0.08, rump: -0.06, deep: -0.35, mane: 0.3, leg: -0.001, head: 0.97, nose: 0.006, eye: 1, lid: 0, antlers: [LYRE, 0.98, 0, -0.1, 0.06, 0.65], ears: [0.08, 0.8, 1],
    fur: '#cdbfa8', pale: '#f6f0e4', back: 0.9, mark: [1, 1, 1, 0], socks: [0.34, -0.6], saddle: 1, beat: 13.8, step: 1.04, neckDown: 0, noseDown: -0.02, nod: 1 },
  { // Rudolph: the youngest, warm brown
    size: 0.915, long: 0, at: 0.02, hair: 0.95, legs: 0.005, neck: -0.01, chest: 0, rump: 0, deep: 0, mane: 0, leg: 0.001, head: 1.1, nose: -0.012, eye: 1.16, lid: 0, antlers: [YOUNG, 1.1, 0.02, 0.06, 0.04, 0.35], ears: [-0.14, 0.28, 1.2],
    fur: '#8a6040', pale: '#e9dabf', back: 0.8, mark: [0.95, 1, 0.8, 0], socks: [0.13, 1], beat: 17.6, step: 1, neckDown: -0.06, noseDown: 0.04, nod: 1.1 },
]
export const ROWS = 10 // numbers for one animal, four at a time
const lin = (h: string) => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
/** The whole table as the shader reads it. */
export function herdTable() {
  const o = new Float32Array(9 * ROWS * 4)
  HERD.forEach((d, i) => o.set([d.legs, d.neck, d.chest, d.rump, d.deep, d.mane, d.leg, d.nose, d.head, d.eye, d.lid, d.antlers[5], d.antlers[0], d.antlers[1], d.antlers[2], d.antlers[3], d.antlers[4], ...d.ears,
    ...lin(d.fur), d.back, ...lin(d.pale), d.socks[1], ...d.mark.slice(0, 3), d.socks[0], d.face === 'star' ? 1 : d.face === 'blaze' ? 2 : 0, d.mark[3], d.spots ?? 0, d.saddle ?? 0, d.long, d.hair ?? 0, 0, 0], i * ROWS * 4))
  return o
}
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Where a point on the flank of the standing model is on animal i, in its own slot. The same sums as SHAPE. */
export function flank(i: number, x: number, y: number, z: number): [number, number, number] {
  const d = HERD[i], t = soft(0.5, 0.68, y), g = d.rump + (d.chest - d.rump) * soft(-0.25, 0.15, z)
  return [x * (1 + g * t) * d.size, (y + d.legs - d.deep * 0.05 * t * soft(0.8, 0.6, y) * soft(-0.42, -0.1, z)) * d.size, (z - d.long * soft(0.12, -0.2, z)) * d.size]
}
/** Where a point on the middle line of the head is on animal i, in its own slot: height and forward. run: 1 in flight, 0 standing. */
export function headOf(i: number, y: number, z: number, run = 1): [number, number] {
  const d = HERD[i], m = soft(0.6, 0.79, z) * d.nose, hold = 1 - 0.3 * run, a = d.noseDown * hold - 0.02 * run, b = d.neckDown * hold + 0.07 * run, ry = (y - 0.32 * m - 1.13) * d.head, rz = (z + 0.95 * m - 0.51) * d.head
  const hy = 0.27 + 0.836 * d.neck + Math.cos(a) * ry - Math.sin(a) * rz, hz = 0.18 + 0.548 * d.neck + Math.sin(a) * ry + Math.cos(a) * rz
  return [(0.86 + Math.cos(b) * hy - Math.sin(b) * hz + d.legs + 0.03 * run) * d.size, (0.33 + Math.sin(b) * hy + Math.cos(b) * hz) * d.size]
}
/** How far Rudolph flies above the others, so that his nose is seen from behind. */
export const LEAD = 0.46
/** Goes in front of main() of the vertex shader, after aDeer, aBend and aPart. */
export const HERD_VERT = /* glsl */ `
uniform vec4 uHerd[${9 * ROWS}]; varying vec3 vR; varying float vFur; flat varying vec4 vC0,vC1,vC2,vC3;
vec4 herd(int me,int k){ return uHerd[me*${ROWS}+k]; }
float legs,rear;
// joints and skin below the body sink by the extra length of the leg, and the whole animal is lifted by it at the end; the hind legs stand further back under a long body
vec2 low(vec2 v){ return vec2(v.x-legs*(1.-clamp((v.x-.1)*2.,0.,1.)),v.y-rear*step(v.y,0.)); }`
/** p, n: the point of the ordinary standing reindeer, and what it becomes for this animal. */
export const SHAPE = /* glsl */ `
  vec4 h0=herd(me,0),h1=herd(me,1),h2=herd(me,2),h3=herd(me,3),h4=herd(me,4); legs=h0.x; rear=herd(me,9).x; vR=p; vC0=herd(me,5); vC1=herd(me,6); vC2=herd(me,7); vC3=herd(me,8);
  vFur=an==20.||an==36.||an==37.?1.:an==14.||an==15.?2.:an>31.5&&an<35.5?3.:0.; if(vFur>2.5) vC0.x=h2.w;
  if(an>31.5&&an<35.5){ // antlers
    float s=sign(p.x); vec3 o=vec3(.043*s,1.25,.536); if(abs(an-32.-h3.x)>.5){ gl_Position=vec4(0.,0.,2.,1.); return; } // not his: behind everything, so never drawn
    { vec3 r=(p-o)*h3.y; float a=(h3.z+s*h4.x)*s,c=cos(a),d=sin(a); r.xy=vec2(c*r.x+d*r.y,-d*r.x+c*r.y); n.xy=vec2(c*n.x+d*n.y,-d*n.x+c*n.y); a=-h3.w-s*h4.x*.6; c=cos(a); d=sin(a); r.yz=vec2(c*r.y-d*r.z,d*r.y+c*r.z); n.yz=vec2(c*n.y-d*n.z,d*n.y+c*n.z); p=o+r+n*(abs(h3.x-2.)<.5?.0034:.0018)*smoothstep(1.28,1.38,vR.y); } } // a little thicker above the foot, the slim lyre most: thin points break into dots on a phone at low quality
  else if(an==14.||an==15.){ float s=an>14.5?1.:-1.; vec3 o=vec3(.058*s,1.212,.537),r=(p-o)*h4.w; float a=-h4.y*s,c=cos(a),d=sin(a); r.xy=vec2(c*r.x+d*r.y,-d*r.x+c*r.y); n.xy=vec2(c*n.x+d*n.y,-d*n.x+c*n.y); a=-h4.z*s+(s>0.?b2.z:b2.y); c=cos(a); d=sin(a); r.xz=vec2(c*r.x+d*r.z,-d*r.x+c*r.z); n.xz=vec2(c*n.x+d*n.z,-d*n.x+c*n.z); p=o+r; }
  else if(an==37.){ float k=herd(me,9).y; if(k<.01){ gl_Position=vec4(0.,0.,2.,1.); return; } vec3 o=vec3(0.,1.232,.54); p=o+(p-o)*k; }
  else if(an==36.||an==38.){ vec3 o=vec3(.0565*sign(p.x),1.178,.628),r=(p-o)*h2.y; if(an==36.){ float c=cos(h2.z),d=sin(h2.z); r.yz=vec2(c*r.y-d*r.z,d*r.y+c*r.z); n.yz=vec2(c*n.y-d*n.z,d*n.y+c*n.z); } p=o+r; }
  { float t=smoothstep(.5,.68,p.y)*(1.-aPart.y),m=smoothstep(.36,.47,p.z)*smoothstep(.6,.7,p.y)*(1.-smoothstep(1.,1.09,p.y));
    p.x*=1.+mix(h0.w,h0.z,smoothstep(-.25,.15,p.z))*t+h1.y*.22*m+h0.z*.5*aPart.y*(1.-aPart.z);
    p.y+=h1.x*(.022*smoothstep(.84,.96,p.y)*exp(-(p.z-.16)*(p.z-.16)*28.)*(1.-aPart.y)-.05*t*smoothstep(.8,.6,p.y)*smoothstep(-.42,-.1,p.z));
    p.z+=m*h1.y*.045; p.y-=m*h1.y*.045*smoothstep(.98,.74,p.y); }
  if(an>9.5&&an<13.5||an==20.&&p.y<.5) p+=n*h1.z*step(.055,p.y);
  p.z-=rear*smoothstep(.12,-.2,p.z);
  if(aPart.z>0.){ p.yz+=vec2(-.32,.95)*h1.w*smoothstep(.6,.79,p.z)*aPart.z; vec3 o=vec3(0.,${1.13},${0.51}); p=mix(p,o+(p-o)*h2.x,aPart.z); }
  p.yz+=vec2(.836,.548)*h0.y*aPart.y; p.y-=legs*(1.-clamp((p.y-.1)*2.,0.,1.))*step(p.y,.6);`
/** Goes in front of main() of the fragment shader. coat() turns the painted colour (as stored: its square root) into this animal's own. Light, shadow and grain come afterwards, as before. */
export const COAT = /* glsl */ `
varying vec3 vR; varying float vFur; flat varying vec4 vC0,vC1,vC2,vC3;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
vec3 coat(vec3 c){
  vec3 q=vR; float s=dot(c,vec3(.33333)),pale=clamp((s-.36)/.4,0.,1.),dark=clamp((.35-s)/.09,0.,2.2),X=abs(q.x); // the painted tone says where the coat is pale and where it is dark
  if(vFur>2.5) return c*c*mix(vec3(1.25),vec3(.55,.45,.38),vC0.x);
  if(vFur>1.5) return mix(vC0.rgb*.9,c*c*mix(vec3(1.),vC1.rgb*1.3,.5),pale*1.3); // ears stay pink inside
  vec2 w=texture2D(uNoise,q.zy*1.9+q.x*1.3).rg-.5; float u=(q.z-.61)*.95-(q.y-1.148)*.32; // u: along the face, from the eyes to the nose
  float head=smoothstep(.5,.565,q.z+(q.y-1.13)*.55)*step(1.,q.y),leg=smoothstep(.57,.5,q.y),mane=smoothstep(.3,.38,q.z)*smoothstep(.56,.64,q.y);
  vec3 o=vC0.rgb*mix(1.,.5,min(dark,1.)*min(vC0.w,1.5)*(1.-head*.4)); o*=mix(1.,.42,vC3.w*smoothstep(.72,.87,q.y+w.x*.09)*smoothstep(.36,.24,q.z)); o*=.93+.14*smoothstep(.6,.85,q.y);
  mane*=1.-head; pale*=1.-max(mane,(1.-head)*smoothstep(.82,.88,q.y)*smoothstep(0.,.08,q.z))*vC3.y*smoothstep(.03,-.05,(q.z-.33)*.836-(q.y-.86)*.548+w.x*.05); // a bib leaves the back of the neck in the colour of the coat
  o=mix(o,vC1.rgb,pale*(1.-leg)*mix(mix(vC2.z,vC2.x,mane),vC2.y,head));
  float sock=smoothstep(vC2.w+.035,vC2.w-.03,q.y+w.x*.05+.012*sign(q.x*q.z)); o=mix(o,vC1.w>0.?vC1.rgb:vC0.rgb*.2,sock*abs(vC1.w)*leg); // stockings
  if(vC3.x>.5&&q.y>1.148-(q.z-.61)*.34){ float m; vec2 f=vec2(q.x,u-.028);
    if(vC3.x<1.5) m=smoothstep(1.1,.85,length(f)/(.0165+.0115*pow(.5+.5*cos(5.*atan(f.x,-f.y)),1.6))); // a star, one point up
    else m=smoothstep(.0035,-.0015,X-(.0075+.0085*smoothstep(.05,0.,abs(u-.012))+.004*smoothstep(.09,.13,u)+w.y*.0025))*smoothstep(-.045,-.03,u-X*.9); // a blaze, widest between the eyes
    o=mix(o,vC1.rgb,m*head); }
  if(vC3.z>0.){ vec3 g=q*mix(23.,62.,step(.5,head)),id=floor(g),j=vec3(h31(id),h31(id+7.),h31(id+13.)); float r=length(fract(g)-.5-(j-.5)*.5),keep=step(.52,h31(id+3.)),where=head>.5?smoothstep(.62,.66,q.z)*smoothstep(.77,.74,q.z)*step(1.09,q.y)*smoothstep(.01,.03,X):smoothstep(.74,.8,q.y+w.x*.1)*smoothstep(.12,-.02,q.z);
    o=mix(o,head>.5?vC0.rgb*.45:vC1.rgb,vC3.z*keep*where*smoothstep(.38,.24,r)*(head>.5?.8:.6)); }
  return mix(o,c*c,smoothstep(1.2,2.,dark)); // the line above the hoof
}`
