import * as THREE from 'three'
import { fetchMini, solidMaterial, TONE } from '../world/mini'
import type { SceneApi, SceneCode } from './types'
// Honk a danfo and the street answers. Three danfos on springs, one of them rolling in, stopping and driving on; a crowd that dances harder when something happens.

/** Where the danfos stand (x, z, heading) and how they sound. The same numbers as DANFO in places/lagos.ts. */
const BUS = [{ at: [-0.42, 0.14, 0.56], pitch: 1, name: 'danfo-1' }, { at: [0.66, 0.78, Math.PI + 0.04], pitch: 0.8, name: 'danfo-2' }, { at: [-0.74, -2.55, 0.08], pitch: 1.22, name: 'danfo-3' }]
/** Dancers in the road: x, z, heading, size. The same numbers as DANCERS in places/lagos.ts. */
const CROWD = [[-0.47, 1.22, 0.5, 1.82], [-0.13, 1.25, 0.15, 1.86], [0.18, 1.2, -0.5, 1.78], [-0.33, 1.55, 0.35, 1.8], [0, 1.6, -0.1, 1.84], [0.31, 1.53, -0.45, 1.86], [0.24, 0.36, 0.1, 1.76], [-0.62, 1.5, 0.9, 1.3]]
const GONE = -99, BEAT = 1.75, ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }

// ---------- the round of the rolling danfo: in from behind us, a stop for passengers, off round the corner
const LOOP = 50, IN = 3, STOP = 11, GO = 36, OUT = 47
const way = new THREE.CatmullRomCurve3(([[0.94, 7.6], [0.9, 5], [0.76, 2.6], [0.675, 1.5], [0.66, 0.78], [0.71, 0.34], [1.02, 0.07], [1.5, 0.04], [2.2, 0.05], [2.9, 0.0], [3.3, -0.4], [3.38, -1.4], [3.4, -2.6], [3.42, -4.2]] as [number, number][]).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
const total = way.getLength(), halt = (() => { let best = 0, d = 9; for (let i = 0; i <= 400; i++) { const p = way.getPointAt(i / 400), e = Math.hypot(p.x - 0.66, p.z - 0.78); if (e < d) { d = e; best = i / 400 } } return best * total })()
/** Distance along the road, seconds after Santa arrived. The first round starts with the danfo already at its stop. */
const along = (s: number) => { const q = ((s + STOP + 6) % LOOP + LOOP) % LOOP; return q < IN ? GONE : q < STOP ? halt * (1 - Math.pow(1 - (q - IN) / (STOP - IN), 2.2)) : q < GO ? halt : q < OUT ? halt + (total - halt) * Math.pow((q - GO) / (OUT - GO), 1.9) : GONE }

// ---------- what moves on the graphics chip
const BUS_EXTRA = 'uniform vec4 uMove,uLamp; uniform float uKind; vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }'
const BUS_POSE = /* glsl */ `
  if(an>49.5){
    if(an>50.5&&an<52.5){ vec2 o=vec2(.074,an<51.5?.3:-.3); p.yz=o+turn(p.yz-o,uMove.w); n.yz=turn(n.yz,uMove.w); p.y+=max(0.,uMove.x-.03)*.8; }
    else {
      if(an>59.5&&an<62.5&&abs(an-60.-uKind)>.5) p=vec3(0.,.2,0.);
      if(an>66.5&&an<67.5){ vec2 o=vec2(-.249,.273); p.xy=o+turn(p.xy-o,.16*sin(uTime*5.)*uLamp.w); }
      vec2 o=vec2(.09,0.); p.yz=o+turn(p.yz-o,uMove.y); n.yz=turn(n.yz,uMove.y); vec2 q=vec2(0.,.1); p.xy=q+turn(p.xy-q,uMove.z); n.xy=turn(n.xy,uMove.z); p.y+=uMove.x;
      if(an>52.5&&an<53.5) vTw=uLamp.x; else if(an>53.5&&an<54.5) vTw=uLamp.y;
    }
  }`
const CROWD_EXTRA = `uniform vec4 uAt[${CROWD.length}]; uniform vec2 uDance; vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }`
// feet stay on the road; knees bounce on the beat, hips sway, shoulders twist, arms pump. uDance: beats so far, energy.
const CROWD_POSE = /* glsl */ `
  if(an>99.5){
    float id=floor((an-100.)/4.+.01),part=an-100.-id*4.; vec4 A=uAt[int(id)]; float E=uDance.y, b=(uDance.x+fract(id*.37)*.22)*3.14159, side=sin(b), sid2=sin(b*.5+id);
    vec3 q=vec3(p.x-A.x,p.y,p.z-A.y); q.xz=turn(q.xz,A.z)/A.w; q.y/=A.w; vec2 m=turn(n.xz,A.z);
    float up=smoothstep(.0,.07,q.y), tw=(.32*side*up+.25*sid2)*min(E,1.6);
    if(part>.5){ vec2 o=vec2(0.,.07); q.xy=o+turn(q.xy-o,.15*side*min(E,1.7)); }
    if(part>1.5){ float s=part<2.5?-1.:1.; vec2 o=vec2(s*.029,.112); q.xy=o+turn(q.xy-o,s*(.12+.3*sin(b*2.+id*1.7))*min(E,1.8)); vec2 r=vec2(.112,0.); q.yz=r+turn(q.yz-r,.35*sin(b+s*1.2+id)*min(E,1.6)); }
    q.x+=.011*side*up*E; q.y-=.008*(.5+.5*cos(b*2.))*up*min(E,1.5); q.y+=max(0.,E-1.)*.042*abs(sin(b));
    float a=tw-A.z; q.xz=turn(q.xz,a); m=turn(m,a); p=vec3(A.x+q.x*A.w,q.y*A.w,A.y+q.z*A.w); n.xz=m;
  }`
/** Soft shadows below, light from the lamps in front and behind. Shadow darkens, light adds: one flat piece per thing. */
const FLOOR_VS = 'attribute vec2 aQ; attribute float aK; varying vec2 q; varying float k; void main(){ q=aQ; k=aK; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
const FLOOR_FS = `varying vec2 q; varying float k; uniform vec2 uGlow; ${TONE}
float box(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){ if(k>.5){ gl_FragColor=vec4(0.,0.,0.,.74*smoothstep(1.,.2,length(q))); return; }
  float sh=.86*smoothstep(.14,-.1,box(q,vec2(.15,.4),.04)); float a=q.y-.5; vec3 c=vec3(0.);
  for(int i=0;i<2;i++){ float x=q.x+(i==0?.125:-.125); float w=.07+a*.34; c+=vec3(1.,.72,.38)*step(0.,a)*exp(-x*x/(w*w))*smoothstep(0.,.1,a)*exp(-a*2.6)*smoothstep(1.35,.8,a)*uGlow.x; }
  float r=length(vec2(q.x*.8,q.y+.6)); c+=vec3(1.,.1,.05)*smoothstep(.42,0.,r)*step(q.y,-.44)*uGlow.y; gl_FragColor=finish(c,sh); if(uDirect>.5) gl_FragColor=vec4(filmic(c)*.45,sh); }`

interface Bus { g: THREE.Group; move: THREE.Vector4; lamp: THREE.Vector4; glow: THREE.Vector2; y: number; v: number; roll: number; rv: number; pitch: number; hold: number; bright: number; cool: number; kick: number; s: number; sp: number; here: boolean }
let a: SceneApi | null = null, root: THREE.Group | null = null, buses: Bus[] = [], dance = { value: new THREE.Vector2() }, energy = 1, jump = 0, thump = 0, last = GONE, later: { in: number; run(): void }[] = [], clock = 0, mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [], home: [number, number, number] | null = null, cheered = GONE, honks = 0

function floorPiece(items: { x: number; z: number; w: number; l: number; k: number }[], glow: THREE.Vector2) {
  const p: number[] = [], q: number[] = [], k: number[] = []
  for (const i of items) for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { p.push(i.x + u * i.w, 0.007, i.z + v * i.l); q.push(...(i.k ? [u, v] : [u * i.w, v * i.l + i.z])); k.push(i.k) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1))
  const m = new THREE.ShaderMaterial({ vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS, uniforms: { uGlow: { value: glow }, uDirect: a!.place.light.uDirect }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
  const o = new THREE.Mesh(g, m); o.renderOrder = 1; o.frustumCulled = false; mats.push(m); geos.push(g); return o
}
const wait = (s: number, run: () => void) => later.push({ in: s, run })

/** One danfo sounds its horn: a hop on its springs and brighter headlights. Lights never come on more than three times a second, however fast you tap. */
function honk(i: number, gain = 1) {
  const b = buses[i], calm = a!.calm
  if (b?.here) { if (b.hold > 0 || clock - last > 0.4) { if (b.hold <= 0) last = clock; b.hold = 0.75 } if (!calm && b.kick <= 0) { b.v += 0.62 * (0.6 + gain * 0.4); b.rv += (i % 2 ? -1 : 1) * 1.5; b.kick = 0.3 } a!.place.pulse(BUS[i].name, calm ? 0.35 : 1) }
  a!.sound.shot('horn', { pitch: BUS[i].pitch * (0.97 + 0.06 * ((honks * 0.618) % 1)), gain: b?.here ? gain : gain * 0.5 })
}
/** You honk, and the street answers: other horns at their own pitch, the crowd, the balconies, and the bells of a parked sleigh. */
function start(i: number) {
  const b = buses[i]; if (!a || (b && b.cool > 0)) return; if (b) b.cool = 0.4; honks++; honk(i); energy = Math.max(energy, a.calm ? 1.2 : 2); jump = 1.8
  if (later.length) return
  const [n, m] = [[1, 2], [2, 0], [0, 1]][i]; wait(0.5, () => { honk(n, 0.6); a?.place.pulse('dancers', a.calm ? 0.3 : 0.8) }); wait(1.05, () => { honk(m, 0.5); a?.place.pulse(i === 1 ? 'balcony-right' : 'balcony-left', a.calm ? 0.25 : 0.7) }); wait(1.5, () => { a?.place.pulse(i === 1 ? 'balcony-left' : 'balcony-right', a.calm ? 0.25 : 0.7); if (honks % 3 === 1) cheer(0.7) }); wait(2.1, () => { if (a && a.place.parked > 0.95) a.sound.shot('bells', { gain: 0.7 }) })
  a.say(['Beep beep! The street answers.', 'More horns join in.', 'The whole street is honking and dancing.'][(honks - 1) % 3])
}
function cheer(gain = 1, pitch = 1) { if (!a || clock - cheered < 1.1) return; cheered = clock; a.sound.shot('cheer', { gain, pitch }) }
const party = (id: string, words: string) => { if (!a) return; energy = Math.max(energy, a.calm ? 1.2 : 2); jump = 2.4; a.place.pulse(id, a.calm ? 0.35 : 1); cheer(); a.say(words) }

export const scene: SceneCode = {
  async start(api) {
    a = api; energy = 1; jump = thump = clock = honks = 0; last = cheered = GONE; later = []; mats = []; geos = []; buses = []; const L = api.place.light, base = import.meta.env.BASE_URL, group = (root = new THREE.Group()); api.place.extra.add(group)
    const sky = (api.place.fireworks.material as THREE.ShaderMaterial).uniforms; sky.uAt.value.set(2.6, 4.9, -21, 5); sky.uC.value = ['#FFC400', '#FF5AA8', '#5AD2FF'].map(c => new THREE.Color(c)); api.place.fireworks.visible = true
    const [bus, folk] = await Promise.all([fetchMini(`${base}ac/lagos-danfo.bin`).catch(() => null), fetchMini(`${base}ac/lagos-dancers.bin`).catch(() => null)]); if (a !== api || root !== group) return
    if (bus) BUS.forEach((q, i) => {
      const move = new THREE.Vector4(), lamp = new THREE.Vector4(0.6, 0.6, 0, api.calm ? 0 : 1), glow = new THREE.Vector2(), g = new THREE.Group(), m = solidMaterial(L, { scale: 2, extra: BUS_EXTRA, pose: BUS_POSE, uniforms: { uMove: { value: move }, uLamp: { value: lamp }, uKind: { value: i }, uFill: { value: 0.1 } } }), o = new THREE.Mesh(bus.solid, m); mats.push(m); o.frustumCulled = false
      g.add(o, floorPiece([{ x: 0, z: 0.35, w: 0.85, l: 1.5, k: 0 }], glow)); g.position.set(q.at[0], 0, q.at[1]); g.rotation.y = q.at[2]; group.add(g); buses.push({ g, move, lamp, glow, y: 0, v: 0, roll: 0, rv: 0, pitch: 0, hold: 0, bright: 0, cool: 0, kick: 0, s: halt, sp: 0, here: true })
    })
    if (folk) { const m = solidMaterial(L, { scale: 3, extra: CROWD_EXTRA, pose: CROWD_POSE, uniforms: { uAt: { value: CROWD.map(c => new THREE.Vector4(...(c as [number, number, number, number]))) }, uDance: dance, uFill: { value: 0.14 } } }), o = new THREE.Mesh(folk.solid, m); mats.push(m); o.frustumCulled = false; group.add(o, floorPiece(CROWD.map(([x, z, , s]) => ({ x, z, w: s * 0.066, l: s * 0.056, k: 1 })), new THREE.Vector2())) }
    const h = api.place.meta.hot?.find(k => k.id === 'danfo-2'); home = h ? [...h.p] : null
  },
  update(dt, t, ms) {
    if (!a) return; const calm = a.calm, d = Math.min(0.05, dt); clock += d; for (const l of later) l.in -= d; const due = later.filter(l => l.in <= 0); later = later.filter(l => l.in > 0); for (const l of due) l.run()
    jump = Math.max(0, jump - d); energy += ((jump > 0 && !calm ? 2 : 1) - energy) * Math.min(1, d * 3); dance.value.y = calm ? 0.12 : energy; dance.value.x += d * (calm ? 0.5 : BEAT)
    // the speakers thump on the beat for a while after somebody taps them
    if (thump > 0) { const was = thump; thump -= d; if (Math.floor(was * BEAT * 0.5) !== Math.floor(thump * BEAT * 0.5)) a.place.pulse('sound', calm ? 0.25 : 0.8) }
    buses.forEach((b, i) => {
      b.hold = Math.max(0, b.hold - d); b.cool = Math.max(0, b.cool - d); b.kick = Math.max(0, b.kick - d); b.bright += ((b.hold > 0 ? 1 : 0) - b.bright) * Math.min(1, d * (b.hold > 0 ? 14 : 4)); let brake = 0, lean = 0
      if (i === 1) { // the one that rolls
        const s = calm ? halt : along(ms / 1000), nxt = calm ? halt : along(ms / 1000 + 0.12), prev = calm ? halt : along(ms / 1000 - 0.12); b.here = s !== GONE; b.g.visible = b.here
        if (b.here) { const u = Math.min(0.9999, Math.max(0.0001, s / total)), p = way.getPointAt(u), f = way.getTangentAt(u); b.g.position.set(p.x, 0, p.z); b.g.rotation.y = Math.atan2(f.x, f.z); b.move.w = (s / 0.074) % (Math.PI * 2); if (nxt !== GONE && prev !== GONE) { const acc = (nxt - 2 * s + prev) / 0.0144, v = (nxt - prev) / 0.24; lean = THREE.MathUtils.clamp(-acc * 0.09, -0.045, 0.06); brake = acc < -0.05 || v < 0.02 ? 1 : 0 } }
        const h = a!.place.meta.hot?.find(k => k.id === 'danfo-2'); if (h) { h.p[0] = b.here ? b.g.position.x : 0; h.p[1] = b.here ? 0.07 : GONE; h.p[2] = b.here ? b.g.position.z : 0 }
      } else brake = 1
      // springs: up and down, and a roll from side to side
      for (let k = 0; k < 4; k++) { const e = d / 4; b.v += (-210 * b.y - 7.5 * b.v) * e; b.y += b.v * e; b.rv += (-150 * b.roll - 5.5 * b.rv) * e; b.roll += b.rv * e } if (b.y < -0.022) { b.y = -0.022; b.v = Math.abs(b.v) * 0.3 } b.pitch += (lean - b.pitch) * Math.min(1, d * 6)
      const idle = calm ? 0 : 0.0011 * Math.sin(t * 38 + i * 2) + 0.0016 * Math.sin(t * 2.3 + i * 4); b.move.x = b.y + idle; b.move.y = b.pitch - b.v * 0.035; b.move.z = b.roll * 0.55
      b.lamp.x = 0.5 + b.bright * 0.9; b.lamp.y = 0.35 + brake * 0.45 + b.bright * 0.2; b.glow.set(0.55 + b.bright * 1.05, 0.12 + brake * 0.2)
    })
  },
  tap(id) {
    const i = BUS.findIndex(b => b.name === id); if (i >= 0) return start(i)
    if (id === 'dancers') party(id, 'The dancers jump higher.'); else if (id === 'sound') { thump = 7; party(id, 'The speakers are booming.') } else if (id === 'food') { if (!a) return; a.place.pulse(id, a.calm ? 0.35 : 1); a.sound.shot('light', { gain: 0.7 }); a.say('Hot snacks by lamplight.') } else party(id, 'A cheer from the balcony.')
  },
  tray: [{ id: 'horn', label: 'Honk a danfo', run() { const free = [0, 1, 2].filter(i => buses[i]?.here); if (free.length) start(free[honks % free.length]) } }, { id: 'dance', label: 'Get everyone dancing', run() { party('dancers', 'The dancers jump higher.') } }],
  stop() {
    if (a) { a.place.fireworks.visible = false; const h = a.place.meta.hot?.find(k => k.id === 'danfo-2'); if (h && home) h.p = [...home] } root?.removeFromParent(); root = null; for (const m of mats) m.dispose(); for (const g of geos) g.dispose(); mats = []; geos = []; buses = []; later = []; a = null
  },
}
