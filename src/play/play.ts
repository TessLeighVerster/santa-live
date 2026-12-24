import * as THREE from 'three'
import type { App } from '../app'
import { DEER } from '../world/team'
import { fetchMini, makeMini, solidMaterial } from '../world/mini'
import { makeFlakes, type Place } from '../world/place'
import { R } from '../world/globe'
import { LANDED_MS, TAKEOFF_MS, latLonToVec } from '../clock/clock'
import { fullName } from '../clock/words'
import type { SceneApi, SceneCode } from '../scenes/types'
import { Burst } from './burst'
import type { SoundBox } from './soundbox'
import { h } from '../ui/sheet'

const codes = import.meta.glob<{ scene: SceneCode }>('../scenes/*.ts'), ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }
const DAY = 'santa-live-lantern'
/** Everything you can do with Santa. Nothing here can be failed, and nothing changes where he is. */
export class Play {
  private burst: Burst; private v = new THREE.Vector3(); private u = new THREE.Vector3(); private taps = 0; private tapAt = -9; private wave = 0; private idle = 0; private asleep = 0; private hatT = -1; private hatHost = 3; private nod: { i: number; t: number; kind: 'eat' | 'no' | 'sneeze' | 'steal' | 'glow' | 'nudge' }[] = []; private fed = 0; private refused = false; private thief = false; private balls: { m: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; t: number; back: boolean; hit: boolean }[] = []; private ballGeo = new THREE.IcosahedronGeometry(1, 2); private snow: THREE.Points | null = null; private snowing = 0; private nose = 0; private code: SceneCode | null = null; private penguin: THREE.Group | null = null; private flap = 0; private lantern: THREE.Points | null = null; private bubble = h('div', { id: 'bubble', 'aria-hidden': 'true' }); private bubbleT = 0; private t = 0; onTray?: () => void; private moonTaps = 0; private before = -1
  constructor(private app: App, private sound: SoundBox, private say: (t: string) => void) {
    this.burst = new Burst(app.world.light); app.world.scene.add(this.burst.points); document.body.append(this.bubble); app.world.rig.onTap = (x, y) => this.tap(x, y); app.onFrame.push((ms, dt, t) => this.frame(ms, dt, t)); app.onPlace.push(p => void this.enter(p)); this.shake(); void this.stowaway()
    const saved = this.saved(); if (saved) this.setLantern(saved.lat, saved.lon); for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => { this.idle = 0 }, { passive: true })
  }
  private get T() { return this.app.world.team }
  private get cam() { return this.app.world.cam }
  private get scene() { return this.app.inPlace && this.app.place ? this.app.place.scene : this.app.world.scene }
  private unit() { return this.T.group.scale.x }
  private up() { return this.app.inPlace ? this.u.set(0, 1, 0) : this.u.copy(this.app.world.frame.up) }
  /** A point on the sleigh team, in the scene. */
  private at(x: number, y: number, z: number, o = new THREE.Vector3()) { return o.set(x, y, z).applyMatrix4(this.T.group.matrixWorld) }
  private deerAt(i: number) { return this.T.head(i, 1.13, 0.5).applyMatrix4(this.T.group.matrixWorld) }
  screen(p: THREE.Vector3) { this.v.copy(p).project(this.cam); return { x: (this.v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - this.v.y * 0.5) * innerHeight, ok: this.v.z < 1 } }

  // ---------- taps
  tap(x: number, y: number) {
    this.idle = 0; const near = (p: THREE.Vector3, r: number) => { const s = this.screen(p); return s.ok && Math.hypot(s.x - x, s.y - y) < r }, big = Math.max(34, 1.1 * this.unit() * innerHeight / (2 * this.cam.position.distanceTo(this.T.group.position) * Math.tan(this.cam.fov * Math.PI / 360)))
    if (this.app.visit) { const id = this.app.inPlace && this.app.place?.pick(x, y, this.cam); if (id) this.hot(id); return }
    if (this.app.inPlace && this.app.place) { const id = this.app.place.pick(x, y, this.cam); const s = this.screen(this.at(0, 1, 0)); if (id && Math.hypot(s.x - x, s.y - y) > big * 0.5) { this.hot(id); return } }
    if (this.penguin && near(this.at(0, 0.7, -1.35), big * 0.4) && this.behind()) { this.flap = 1; this.sound.api.shot('chime', { pitch: 1.6 }); this.say('A penguin is riding on the back of the sleigh.'); return }
    if (near(this.at(0, 0.95, 0), big)) { this.santa(); return }
    for (let i = 0; i < 9; i++) if (near(this.deerAt(i), big * 0.5)) { this.react(i, i === 8 ? 'glow' : 'eat', false); this.sound.api.shot('bells'); this.say(`That is ${DEER[i]}.`); this.speak(this.deerAt(i), DEER[i]); return }
    const L = this.app.inPlace && this.app.place ? this.app.place.light : this.app.world.light, m = this.screen(this.cam.position.clone().addScaledVector(L.uMoonDir.value, 100)); if (m.ok && Math.hypot(m.x - x, m.y - y) < 44) this.letItSnow()
  }
  private behind() { return this.app.inPlace || this.cam.position.clone().sub(this.T.group.position).dot(this.app.world.frame.fwd) < 0 }
  hot(id: string) { this.idle = 0; if (this.code?.tap) this.code.tap(id); else { this.app.place?.pulse(id, 1); this.sound.api.shot('chime'); const q = this.app.place?.meta.hot?.find(k => k.id === id); if (q) this.say(q.label) } }
  santa() {
    this.idle = 0; this.asleep = 0; this.wave = 2.4; this.taps = this.t - this.tapAt < 6 ? this.taps + 1 : 1; this.tapAt = this.t; this.sound.api.shot('hoho'); this.speak(this.at(0, 2.2, 0), 'Ho ho ho!')
    if (this.taps >= 3 && this.hatT < 0) { this.taps = 0; this.hatT = 0; this.hatHost = this.t % 2 < 1 ? 0 : 1; this.sound.api.shot('whoosh'); this.say(`Santa's hat fell off! ${DEER[this.hatHost]} caught it.`) } else this.say('Santa waves and says: Ho ho ho!')
  }
  private speak(p: THREE.Vector3, text: string) { const s = this.screen(p); this.bubble.textContent = text; this.bubble.style.transform = `translate(${Math.max(60, Math.min(innerWidth - 60, s.x))}px,${Math.max(130, s.y)}px) translate(-50%,-100%)`; this.bubble.className = 'on'; this.bubbleT = 1.9 }

  // ---------- carrots
  /** Give a carrot. Without a reindeer (keyboard, or a plain tap on the button) the next one in line gets it. */
  feed(i = [2, 4, 5, 0, 8, 6, 1, 3, 7][this.fed % 9]) {
    this.idle = 0; if (this.thief && i !== 0) { this.thief = false; this.react(0, 'steal', true); this.say('Dasher stole that carrot!'); this.speak(this.deerAt(0), 'Mine!'); this.sound.api.shot('crunch'); return } this.fed++
    const n = DEER[i]
    if (i === 4) { this.react(i, 'sneeze', true); this.say('Comet sneezes glitter.'); this.speak(this.deerAt(i), 'A-a-atchoo!'); setTimeout(() => { this.sound.api.shot('sneeze'); this.burst.fire(this.deerAt(4), this.up(), { colors: ['#FFB24A', '#ffe0a0', '#ff8fb0', '#7fd3ff'], speed: this.unit() * 2.6, size: this.unit() * 0.06, n: 70, life: 2, fall: this.unit() * 0.35, bright: 3 }) }, 520) }
    else if (i === 5 && !this.refused) { this.refused = true; this.fed--; this.react(i, 'no', true); this.say('Cupid is picky and turns away. Try once more.'); this.speak(this.deerAt(i), 'Hmm. No.') }
    else if (i === 8) { this.react(i, 'glow', true); this.nose = 1; this.say("Rudolph's nose lights up the clouds."); this.sound.api.shot('light') }
    else { this.refused = false; this.react(i, 'eat', true); this.say(`${n} crunches the carrot.`); this.speak(this.deerAt(i), 'Crunch!'); this.sound.api.shot('crunch'); if (i === 0) this.thief = true }
  }
  private react(i: number, kind: Play['nod'][number]['kind'], carrot: boolean) { this.nod = this.nod.filter(n => n.i !== i); this.nod.push({ i, t: 0, kind }); if (carrot && kind !== 'no') this.burst.fire(this.deerAt(i), this.up(), { colors: ['#ff8a2a', '#5fae4a'], speed: this.unit() * 0.9, size: this.unit() * 0.045, n: 14, life: 0.9, bright: 1.1 }) }
  /** The reindeer nearest to a point on the screen. */
  deerNear(x: number, y: number) { let b = -1, d = 95; for (let i = 0; i < 9; i++) { const s = this.screen(this.deerAt(i)), e = Math.hypot(s.x - x, s.y - y); if (s.ok && e < d) { d = e; b = i } } return b }

  // ---------- snowballs
  throwBall(vx = 0, vy = -1) {
    this.idle = 0; if (this.balls.length > 5) return; const m = new THREE.Mesh(this.ballGeo, new THREE.ShaderMaterial({ uniforms: { uDirect: this.app.world.light.uDirect }, vertexShader: 'varying vec3 n; void main(){ n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uDirect; varying vec3 n; void main(){ vec3 c=vec3(.32,.42,.55)+vec3(.35,.32,.28)*max(n.y,0.); gl_FragColor=vec4(uDirect>.5?sqrt(c):c,1.); }' })), s = this.unit(), aim = this.at(0, 0.95, 0), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion)
    const from = this.cam.position.clone().addScaledVector(dir, 0.6).addScaledVector(up, -0.22), miss = Math.abs(vx) > 0.75; if (miss) aim.addScaledVector(right, Math.sign(vx) * s * 3).addScaledVector(up, s); void vy; m.scale.setScalar(s * 0.13); m.position.copy(from); this.scene.add(m); this.balls.push({ m, from, to: aim, t: 0, back: false, hit: !miss }); this.sound.api.shot('whoosh')
  }
  private splat() { const e = h('div', { class: 'splat', 'aria-hidden': 'true' }); e.style.left = `${28 + Math.random() * 44}%`; e.style.top = `${24 + Math.random() * 22}%`; document.body.append(e); setTimeout(() => e.remove(), 4200); this.sound.api.shot('splat') }

  // ---------- lantern on your city: kept on this device only
  saved(): { slug: string; name: string; lat: number; lon: number } | null { try { return JSON.parse(localStorage.getItem(DAY) ?? 'null') } catch { return null } }
  light(c: { slug: string; name: string; lat: number; lon: number }) { try { localStorage.setItem(DAY, JSON.stringify({ slug: c.slug, name: c.name, lat: c.lat, lon: c.lon })) } catch { /* private window: it glows until the page closes */ } this.setLantern(c.lat, c.lon); this.sound.api.shot('light'); this.app.world.showCity(new THREE.Vector3(...latLonToVec(c.lat, c.lon))); this.say(`Your lantern is shining over ${c.name}.`) }
  private setLantern(lat: number, lon: number) {
    if (!this.lantern) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); const w = this.app.world; this.lantern = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: w.light.uTime, uDirect: w.light.uDirect }, vertexShader: 'uniform float uTime; varying float b; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); vec3 n=normalize((modelMatrix*vec4(position,1.)).xyz); b=smoothstep(-.05,.1,dot(n,normalize(cameraPosition-n*100.)))*(.85+.15*sin(uTime*2.1)); gl_Position=projectionMatrix*v; gl_PointSize=clamp(5200./-v.z,46.,190.); }', fragmentShader: `uniform float uDirect; varying float b; void main(){ vec2 q=(gl_PointCoord-.5)*2.; float r=length(q); float body=smoothstep(.17,.13,length(q*vec2(1.25,.95))); vec3 c=vec3(1.,.56,.17)*(exp(-r*4.6)*1.2*smoothstep(1.,.5,r)+body*1.7)+vec3(1.,.9,.7)*smoothstep(.09,.0,r)*2.; c*=b; gl_FragColor=vec4(uDirect>.5?sqrt(c)*.8:c,1.); }` })); this.lantern.frustumCulled = false; this.lantern.renderOrder = 6; w.scene.add(this.lantern) }
    this.lantern.position.set(...latLonToVec(lat, lon)).multiplyScalar(R + 0.45)
  }

  // ---------- hidden delights
  letItSnow() { this.snowing = 14; this.say('It is snowing, even here.'); this.sound.api.shot('chime') }
  private shake() { let hits = 0, last = 0; addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a) return; const g = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0), n = performance.now(); if (Math.abs(g - 9.8) > 11) { hits = n - last < 700 ? hits + 1 : 1; last = n; if (hits > 3 && this.snowing <= 0) { hits = 0; this.letItSnow() } } }) }
  private async stowaway() { while (!this.T.slots.length || !document.body.dataset.sharp) await new Promise(r => setTimeout(r, 600)); const d = await fetchMini(import.meta.env.BASE_URL + 'ac/penguin.bin').catch(() => null); if (!d) return; const g = new THREE.Group(), m = new THREE.Mesh(d.solid, solidMaterial(this.T.light, { scale: 3, uniforms: { uFill: this.T.uFill } })); m.frustumCulled = false; g.add(m); g.position.set(0.26, 0.2, -1.16); g.scale.setScalar(1.15); this.T.group.add(g); this.T.relight(); this.penguin = g; void makeMini }

  // ---------- stops with their own code
  private async enter(p: Place | null) {
    this.code?.stop?.(); this.code = null; this.sound.scene(p?.id ?? null); for (const b of this.balls) b.m.removeFromParent(); this.balls = []; (p ? p.scene : this.app.world.scene).add(this.burst.points); this.snow?.removeFromParent(); this.snow = null; this.onTray?.()
    const load = p && codes[`../scenes/${p.id}.ts`]; if (!load) return; const c = (await load()).scene; if (this.app.place !== p) return; await c.start?.({ place: p, team: this.T, calm: this.app.calm, sound: this.sound.api, say: this.say }); this.code = c; this.onTray?.()
  }
  tray(): NonNullable<SceneCode['tray']> { return this.code?.tray ?? (this.app.place?.meta.hot ?? []).slice(0, 1).map(q => ({ id: q.id, label: q.label, run: () => this.hot(q.id) })) }

  /** Santa is always in his seat. If anything ever knocks a part of him out of place (a bad number, a lost parent), he is back in the next frame. */
  private seat() {
    const T = this.T, ok = (o: THREE.Object3D) => [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x].every(Number.isFinite)
    const put = (o: THREE.Object3D, parent: THREE.Object3D, x: number, y: number, z: number, far: number, rx = 0) => { if (o.parent !== parent) parent.add(o); o.visible = true; if (!ok(o) || Math.hypot(o.position.x - x, o.position.y - y, o.position.z - z) > far) { o.position.set(x, y, z); o.rotation.set(rx, 0, 0); o.scale.setScalar(1) } }
    put(T.santa, T.group, 0, 0.5, -0.03, 0.01); put(T.arm, T.santa, -0.22, 0.38, 0.02, 0.01); put(T.hat, T.santa, 0, 0.7, -0.012, this.hatT >= 0 ? 99 : 0.01, -0.12); T.santa.scale.setScalar(1)
    if (![this.wave, this.idle, this.asleep].every(Number.isFinite)) { this.wave = this.idle = this.asleep = 0 }
  }

  // ---------- every frame
  private frame(ms: number, dt: number, t: number) {
    this.t = t; const T = this.T, calm = this.app.calm; if (!T.deerInfo) return
    this.seat()
    this.burst.px(this.app.renderer.domElement.height / (2 * Math.tan((this.cam.fov * Math.PI) / 360)))
    if (this.bubbleT > 0 && (this.bubbleT -= dt) <= 0) this.bubble.className = ''
    // waving, and nodding off
    this.wave = Math.max(0, this.wave - dt); T.setArm(ease(this.wave / 0.5) * ease((2.4 - this.wave) / 0.35), calm ? 0 : t); this.idle += dt; const flying = !this.app.inPlace
    if (this.app.visit) { this.idle = 0; this.asleep = 0; this.wave = 0; this.bubble.className = '' }
    if (this.idle > 30 && this.asleep === 0 && !document.querySelector('dialog')) { this.asleep = 0.001; this.sound.api.shot('snore') }
    if (this.asleep > 0) { this.asleep += dt; if (this.asleep > 8 && this.asleep - dt <= 8) { this.react(1, 'nudge', false); this.sound.api.shot('bells') } if (this.asleep > 9) { this.asleep = 0; this.idle = -45; this.wave = 1.6; this.speak(this.at(0, 2.2, 0), 'Oh! Ho ho!') } else if (Math.floor(this.asleep / 2.6) !== Math.floor((this.asleep - dt) / 2.6)) this.speak(this.at(0.1, 1.8, 0), 'z z z') }
    const doze = this.asleep > 0 ? ease(this.asleep / 2) : 0; T.santa.rotation.x += ((doze * 0.42 + (calm ? 0 : Math.sin(t * 1.3) * 0.02)) - T.santa.rotation.x) * Math.min(1, dt * 4); void flying
    // he turns round to wave at you
    const local = T.group.worldToLocal(this.v.copy(this.cam.position)), turn = this.wave > 0.35 ? Math.max(-0.75, Math.min(0.75, Math.atan2(local.x, local.z) || 0)) : 0; T.santa.rotation.y += (turn - T.santa.rotation.y) * Math.min(1, dt * 7)
    // the hat falls off, a reindeer catches it, and gives it back
    if (this.hatT >= 0) { this.hatT += dt; const home = new THREE.Vector3(0, 0.7, -0.012), host = new THREE.Vector3(), nod = T.crown(this.hatHost, host), still = T.santa.quaternion.clone().invert(), a = this.hatT, go = ease(a / 1.1), back = ease((a - 5.2) / 1); const k = go - back; host.sub(T.santa.position).applyQuaternion(still); T.hat.position.copy(home).lerp(host, k); T.hat.position.y += Math.sin(Math.PI * k) * (k > 0 && k < 1 ? 0.75 : 0); T.hat.rotation.set(-0.12 - Math.sin(k * Math.PI) * 5 + nod * k, 0, k * 0.25); T.hat.quaternion.premultiply(new THREE.Quaternion().slerp(still, k)); if (a > 1.05 && a - dt <= 1.05) { this.react(this.hatHost, 'eat', false); this.sound.api.shot('bells') } if (a > 6.3) { this.hatT = -1; T.hat.position.copy(home); T.hat.rotation.set(-0.12, 0, 0) } }
    // reindeer heads
    for (let i = 0; i < 9; i++) T.deerInfo.setZ(i, 0)
    for (const n of this.nod) { n.t += dt; const a = n.t; let z = 0; if (n.kind === 'eat' || n.kind === 'steal') z = 0.28 * Math.sin(a * 13) * Math.exp(-a * 1.2) + 0.25 * ease(a / 0.3) * ease((1.6 - a) / 0.5); else if (n.kind === 'sneeze') z = a < 0.5 ? -0.55 * ease(a / 0.45) : 0.8 * Math.exp(-(a - 0.5) * 4); else if (n.kind === 'no') z = -0.4 * ease(a / 0.3) * ease((1.8 - a) / 0.4); else if (n.kind === 'nudge') z = -0.5 * Math.abs(Math.sin(a * 5)) * ease((1.5 - a) / 0.4); else z = -0.3 * ease(a / 0.4) * ease((2.4 - a) / 0.5); T.deerInfo.setZ(n.i, z) } this.nod = this.nod.filter(n => n.t < 2.6); T.deerInfo.needsUpdate = true
    // Rudolph lights the clouds
    this.nose = Math.max(0, this.nose - dt / 5); const glow = ease(this.nose * 2.5); this.app.world.setNoseGlow(glow); T.team8(1 + glow * 5)
    if (this.penguin) { this.flap = Math.max(0, this.flap - dt / 1.6); this.penguin.position.y = 0.2 + Math.abs(Math.sin(t * 9)) * 0.09 * this.flap; this.penguin.rotation.y = calm ? 0 : Math.sin(t * 0.8) * 0.15 + this.flap * Math.sin(t * 12) * 0.2 }
    // snowballs, there and back
    for (const b of this.balls) { b.t += dt / (b.back ? 0.75 : 0.62); const e = Math.min(1, b.t); if (b.back) b.to.copy(this.cam.position); b.m.position.copy(b.from).lerp(b.to, e).addScaledVector(this.up(), Math.sin(Math.PI * e) * this.unit() * 0.9); if (b.t >= 1) { b.m.removeFromParent(); (b.m.material as THREE.Material).dispose(); if (b.back) this.splat(); else { this.burst.fire(b.to, this.up(), { colors: ['#dfe9f2', '#b8cfe2'], speed: this.unit() * 1.6, size: this.unit() * 0.07, n: 30, life: 0.8, bright: 0.7 }); this.sound.api.shot('splat', { gain: 0.6 }); if (b.hit) { this.wave = 1.2; setTimeout(() => { const m = b.m.clone(); m.material = (b.m.material as THREE.ShaderMaterial).clone(); (m.material as THREE.ShaderMaterial).uniforms.uDirect = this.app.world.light.uDirect; m.position.copy(this.at(-0.3, 1.3, 0.2)); this.scene.add(m); this.balls.push({ m, from: m.position.clone(), to: this.cam.position.clone(), t: 0, back: true, hit: false }); this.speak(this.at(0, 2.2, 0), 'Got you!'); this.say('Santa throws a snowball back. Splat, right on your screen.') }, 420) } } } } this.balls = this.balls.filter(b => b.t < 1)
    // snow, wherever you are
    if (this.snowing > 0) { this.snowing -= dt; if (!this.snow) { this.snow = makeFlakes(this.app.inPlace && this.app.place ? this.app.place.light : this.app.world.light, 5, 1500, 2.3); this.scene.add(this.snow) } const S = this.snow; (S.material as THREE.ShaderMaterial).uniforms.uAmount.value = ease(this.snowing / 2) * ease((14 - this.snowing) / 1.5); const up = this.up(); S.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); S.position.copy(this.cam.position).addScaledVector(up, -2.8); (S.material as THREE.ShaderMaterial).uniforms.uPx.value = this.app.renderer.domElement.height / (2 * Math.tan((this.cam.fov * Math.PI) / 360)); if (this.snowing <= 0) { S.removeFromParent(); this.snow = null } }
    this.code?.update?.(dt, t, this.app.visit ? 60000 + (t * 1000) % 200000 : this.app.world.frame.state.stopMs); void ms
    // wheels down, and up again
    const st = this.app.world.frame.state, now = st.stop ? st.stopMs : -1, was = this.before; this.before = now; const past = (at: number) => was >= 0 && was < at && now >= at && now - was < 2500
    if (this.app.inPlace && st.stop && !this.app.visit) {
      if (past(LANDED_MS)) { for (const z of [-0.6, 1.4, 3.6]) this.burst.fire(this.at(0, 0.05, z), this.up(), { colors: ['#fff3d6', '#ffd58a', '#cfe3f7'], speed: this.unit() * 1.7, size: this.unit() * 0.055, n: 34, life: 1.5, fall: this.unit() * 0.7, bright: 1.6 }); this.wave = 2.4; this.speak(this.at(0, 2.2, 0), 'Ho ho ho!'); this.say(`Touchdown in ${st.stop.name}!`); this.sound.api.shot('bells'); setTimeout(() => this.sound.api.shot('hoho'), 500) }
      if (past(TAKEOFF_MS)) { this.say(st.next?.type === 'END' ? 'Up, up and home to the North Pole!' : `Up, up and away to ${fullName(st.next!)}!`); this.sound.api.shot('bells'); this.sound.api.shot('whoosh') }
    }
  }
}
