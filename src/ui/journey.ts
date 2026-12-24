import * as THREE from 'three'
import type { App } from '../app'
import { DEPART, HOME, STOPS, latLonToVec, santaAt, type RoutePoint } from '../clock/clock'
import { clockWords, countdown, fullName, placeAt, localTime, stopTime, statusWords, type Status } from '../clock/words'
import { R } from '../world/globe'
import { WATCH, type Names } from './names'
import { h, icon } from './sheet'
const mine = Intl.DateTimeFormat().resolvedOptions().timeZone, yours = (t: number) => `${localTime(t, mine)} your time`, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** The whole globe: turn it, zoom it, and move along the night to see where he has been and where he is going. Looking around never changes where he really is. */
export class Journey {
  open = false; at: number | null = null; el: HTMLElement; onchange?: () => void
  /** The city being looked round, when somebody has gone in. */
  city: RoutePoint | null = null; onvisit?: (p: RoutePoint | null) => void; slot = h('span', { class: 'slot', hidden: true })
  private range: HTMLInputElement; private bar: HTMLElement; private watch: HTMLButtonElement; private into: HTMLButtonElement; private home: HTMLButtonElement; private pass: HTMLButtonElement; private left = h('span', {}); private right = h('span', {})
  constructor(private app: App, private time: App['time'], private names: Names, private replay: (p: RoutePoint) => void, passport: () => void) {
    const span = (HOME - DEPART) / 1000, tick = (p: RoutePoint) => h('i', { style: `--x:${((p.t - DEPART) / 1000 / span).toFixed(4)}` })
    this.range = h('input', { type: 'range', min: '0', max: String(span), step: '5', 'aria-label': 'Move along the night' }); this.range.addEventListener('input', () => { if (this.city) this.leave(); this.go(DEPART + Number(this.range.value) * 1000, true) })
    this.range.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); this.step(d) } })
    const arrow = (d: number, label: string) => h('button', { class: 'tool', type: 'button', 'aria-label': label, title: label, onclick: () => this.step(d) }, icon(d < 0 ? '<path d="M14.500 5.500L8 12l6.500 6.500"/>' : '<path d="M9.500 5.500L16 12l-6.500 6.500"/>'))
    this.watch = h('button', { class: 'pill glass', type: 'button', onclick: () => { const p = this.stop(); if (p) { this.hide(); this.replay(p) } } }, 'Watch him land here')
    this.into = h('button', { class: 'pill glass', type: 'button', onclick: () => { const p = this.picked(); if (p) this.enter(p) } }); this.pass = h('button', { class: 'pill glass', type: 'button', onclick: passport }, 'My passport'); this.home = h('button', { class: 'pill solid', type: 'button', onclick: () => this.city ? this.leave() : this.hide() }, 'Back to Santa')
    this.bar = h('div', { class: 'glass bar', role: 'group', 'aria-label': 'Santa’s journey' }, arrow(-1, 'Previous stop'), h('div', { class: 'way' }, h('div', { class: 'ticks', 'aria-hidden': 'true' }, ...STOPS.map(tick)), this.range), arrow(1, 'Next stop'), h('p', { class: 'ends' }, this.left, this.right))
    this.el = h('div', { id: 'journey', hidden: true }, this.bar, h('div', { class: 'row' }, this.home, this.slot, this.into, this.watch, this.pass))
    document.body.append(this.el); setInterval(() => { if (this.open && this.at === null) this.paint() }, 500); addEventListener('keydown', e => { if (this.open && e.key === 'Escape' && !document.querySelector('dialog')) this.city ? this.leave() : this.hide() })
  }
  private stop() { const t = this.at ?? this.time.now(); return this.at === null ? null : santaAt(t).stop && this.at <= this.time.now() ? santaAt(t).stop : null }
  /** The stop that is picked on the globe, whether he has been there yet or not. */
  private picked() { return this.at === null ? null : santaAt(this.at).stop ?? null }
  /** Into a city: see the place itself, whether he has been there yet or not. He is not shown there, because he is somewhere else. */
  enter(p: RoutePoint) {
    const now = santaAt(this.time.now()); if (now.stop === p && this.time.speed() < 12) { this.hide(); return } // he is there at this moment: go and see him
    if (!this.city) this.wide = Math.max(90, this.app.world.tour.toAlt); this.city = p; this.at = this.app.at = this.names.at = p.t + WATCH; const T = this.app.world.tour; T.follow = true; T.toAlt = 24; this.app.goInto(p); document.documentElement.classList.add('visiting'); this.paint(); this.onchange?.(); this.onvisit?.(p)
  }
  /** And out again, to the globe above it. */
  leave() { if (!this.city) return; this.city = null; const T = this.app.world.tour; T.alt = 30; T.toAlt = this.wide; this.app.goInto(null); this.hands(); document.documentElement.classList.remove('visiting'); this.paint(); this.onchange?.(); this.onvisit?.(null); this.home.focus({ preventScroll: true }) }
  private wide = 262
  show() {
    if (this.open) return; this.open = true; this.at = this.names.at = null; const w = this.app.world, T = w.tour, s = santaAt(this.time.now()); T.on = true; T.follow = true; T.v.set(...s.v); T.to.copy(T.v); T.alt = T.toAlt = innerWidth / innerHeight < 0.8 ? 400 : 262; this.app.at = null
    this.hands(); this.el.hidden = false; document.documentElement.classList.add('touring'); this.paint(); this.onchange?.(); (this.el.querySelector('.solid') as HTMLElement).focus({ preventScroll: true })
  }
  private hands() {
    const w = this.app.world, T = w.tour; w.rig.hand = { turn: (y, p) => { T.follow = false; const k = 0.36 * (T.toAlt / 260); const la = clamp(Math.asin(T.to.y) + p * k * 1.2, -1.35, 1.35), lo = Math.atan2(-T.to.z, T.to.x) + y * k; T.to.set(...latLonToVec((la * 180) / Math.PI, (lo * 180) / Math.PI)) }, zoom: k => { T.toAlt = clamp(T.toAlt * k, 20, 480); if (T.toAlt < 25) { const p = this.under(); if (p) this.enter(p); else if (this.at === null && T.follow) this.hide(); else T.toAlt = 25 } }, tap: (x, y) => this.tap(x, y) }
  }
  /** The stop in the middle of the picture, for zooming in. */
  private under() { const p = this.picked(); if (p) return p; const v = this.app.world.tour.to; let best: RoutePoint | null = null, d = 0.12; if (this.at === null && this.app.world.tour.follow) return null; for (const q of STOPS) { const e = Math.hypot(q.v[0] - v.x, q.v[1] - v.y, q.v[2] - v.z); if (e < d) { d = e; best = q } } return best }
  hide() { if (!this.open) return; this.open = false; if (this.city) { this.city = null; this.app.goInto(null); document.documentElement.classList.remove('visiting'); this.onvisit?.(null) } this.at = this.names.at = null; const w = this.app.world; w.tour.on = false; w.rig.hand = null; w.rig.reset(); this.app.at = null; this.el.hidden = true; document.documentElement.classList.remove('touring'); this.onchange?.(); document.querySelector<HTMLElement>('.ask')?.focus({ preventScroll: true }) }
  /** Look at another moment. Near a stop it settles on the stop, near this moment it goes back to live. */
  go(ms: number, snap = false) {
    const now = clamp(this.time.now(), DEPART, HOME); let t: number | null = clamp(ms, DEPART, HOME); if (snap) { if (Math.abs(ms - now) < 100_000) t = null; else { const p = STOPS.find(q => Math.abs(q.t + WATCH - ms) < 170_000); if (p) t = p.t + WATCH } }
    this.at = this.app.at = this.names.at = t; this.app.world.tour.follow = true; this.paint(); this.onchange?.()
  }
  step(d: number) { if (this.city) { const n = STOPS[(STOPS.indexOf(this.city) + d + STOPS.length) % STOPS.length]; return this.enter(n) } const cur = this.at ?? this.time.now(), all = [...STOPS.map(p => p.t + WATCH), HOME], t = d > 0 ? all.find(x => x > cur + 45_000) : [DEPART, ...all].reverse().find(x => x < cur - 45_000); if (t !== undefined) this.go(t) }
  private tap(x: number, y: number) { let best: RoutePoint | null = null, d = 34; const w = this.app.world, v = new THREE.Vector3(); for (const p of STOPS) { v.set(...p.v); if (!this.names.faces(v)) continue; const s = w.screenOf(v.multiplyScalar(R)), e = Math.hypot(s.x * innerWidth - x, s.y * innerHeight - y); if (e < d) { d = e; best = p } } if (best) this.go(best.t + WATCH) }
  /** What the status line says while looking around. Null when this is simply now. */
  words(): Status | null {
    if (this.city) { const c = this.city, now = this.time.now(), T = c.t + 44_000; return { line: fullName(c), detail: now < T ? `Santa lands here in ${countdown(T - now)}` : `Santa landed here at ${yours(T)}`, third: `It is ${stopTime(now, c)} here now` } }
    if (!this.open || this.at === null) return null; const t = this.at, now = this.time.now(), s = santaAt(t), past = t <= now, nth = s.stop ? STOPS.indexOf(s.stop) + 1 : 0
    if (s.phase === 'home') return { line: 'Home to the North Pole', detail: past ? `He got home at ${yours(HOME)}` : `Home at ${yours(HOME)}, in ${countdown(HOME - now)}`, third: 'The end of the night' }
    if (s.stop) return { line: fullName(s.stop), detail: past ? `Landed at ${yours(s.stop.t)}` : `Lands at ${yours(s.stop.t)}, in ${countdown(s.stop.t - now)}`, third: `Stop ${nth} of ${STOPS.length}, local time ${stopTime(s.stop.t, s.stop)}` }
    const o = placeAt(t); return { line: `Over ${o}`, detail: past ? `He flew here at ${yours(t)}` : `He will fly here at ${yours(t)}`, third: `${clockWords(t)}${s.next ? `. On the way to ${fullName(s.next)}` : ''}` }
  }
  paint() {
    const now = clamp(this.time.now(), DEPART, HOME), t = this.at ?? now, n = STOPS.filter(p => p.t <= now).length; const f = (x: number) => ((x - DEPART) / (HOME - DEPART)).toFixed(4); this.bar.style.setProperty('--now', f(now)); this.range.value = String((t - DEPART) / 1000)
    const w = this.words() ?? statusWords(santaAt(this.time.now())); this.range.setAttribute('aria-valuetext', `${this.at === null ? 'Now. ' : ''}${w.line}. ${w.detail}`); const past = this.stop(), pick = this.picked(); this.watch.hidden = !past; this.into.hidden = !pick || !!this.city; this.into.textContent = pick ? (past ? 'Look around' : `Look around ${pick.name}`) : ''; this.pass.hidden = !!pick; this.slot.hidden = !this.city; this.home.textContent = this.city ? 'Back to the globe' : 'Back to Santa'; this.bar.setAttribute('aria-label', this.city ? 'Other cities' : 'Santa’s journey')
    if (this.city) { const i = STOPS.indexOf(this.city), N = STOPS.length; this.left.textContent = STOPS[(i + N - 1) % N].name; this.right.textContent = STOPS[(i + 1) % N].name } else { this.left.textContent = `${n} ${n === 1 ? 'stop' : 'stops'} visited`; this.right.textContent = `${STOPS.length - n} to go` } this.bar.querySelectorAll('.ticks i').forEach((e, i) => e.classList.toggle('been', STOPS[i].t <= now))
  }
}
