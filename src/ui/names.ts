import * as THREE from 'three'
import type { App } from '../app'
import { STOPS, latLonToVec, santaAt } from '../clock/clock'
import { R } from '../world/globe'
import NAMES from '../data/names.json'
import { h } from './sheet'
interface Name { key: string; text: string; p: THREE.Vector3; kind: string; pri: number; up?: number }
let STATES: Name[] = []; const midLon = (ms: number) => ((24 - (ms / 3600000) % 24) * 15 + 540) % 360 - 180
const LANDS: Name[] = (NAMES as unknown as [string, number, number, number][]).map(([n, la, lo, r]) => ({ key: 'c' + n, text: n, p: new THREE.Vector3(...latLonToVec(la, lo)), kind: 'land', pri: 10 + r })), TV = new THREE.Vector3(), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const WATCH = 60_000
/** Names on the Earth: countries and seas below him while he flies, and his stops as well when the whole globe is open. */
export class Names {
  /** The moment being looked at on the open globe, or null for now. */
  at: number | null = null; private el = h('div', { id: 'names', 'aria-hidden': 'true' }); private pool = new Map<string, { el: HTMLElement; n: Name }>(); private laid = 0; private show = 0
  constructor(private app: App, private time: App['time']) { document.body.append(this.el); setTimeout(() => void import('../data/state-names.json').then(m => { STATES = (m.default as unknown as [string, number, number, number][]).map(([n, la, lo, r]) => ({ key: 'p' + n + la, text: n, p: new THREE.Vector3(...latLonToVec(la, lo)), kind: 'state', pri: r })) }), 2500); app.onFrame.push((_m, dt) => this.frame(dt)) }
  faces(v: THREE.Vector3) { const c = this.app.world.cam.position; return v.dot(c) > R * (this.app.world.tour.on ? 1.12 : 1.004) + (c.length() - R) * 0.02 }
  private lay() {
    const w = this.app.world, T = w.tour, alt = T.alt, now = this.time.now(), cur = this.at ?? now, live = santaAt(now), list: Name[] = [], boxes: number[][] = [[innerWidth / 2 - 190, 0, innerWidth / 2 + 190, 104]], keep = new Set<string>(), foot = T.on ? 160 : innerWidth < 720 ? 150 : 92
    if (T.on) {
      const i = STOPS.findIndex(p => p.t > cur - 300_000); if (this.at !== null) list.push({ key: 'now', text: 'Santa is here now', p: new THREE.Vector3(...live.v), kind: 'now', pri: 1, up: -22 })
      STOPS.forEach((p, k) => { const near = Math.abs(k - (i < 0 ? STOPS.length : i)); list.push({ key: 's' + p.id, text: p.name, p: new THREE.Vector3(...p.v), kind: p.t <= now ? 'been' : 'go', pri: this.at !== null && Math.abs(p.t + WATCH - this.at) < 1000 ? 0 : 2 + Math.min(7.9, near * 0.5), up: 15 }) }); const max = alt > 250 ? 11 : alt > 140 ? 12 : alt > 70 ? 13 : 14; for (const c of LANDS) if (c.pri <= max) list.push(c); if (alt < 95) for (const n of STATES) if (n.pri <= (alt < 45 ? 9 : alt < 70 ? 2 : 1)) list.push({ ...n, pri: 30 + n.pri })
      const la = clamp((Math.asin(T.v.y) * 180) / Math.PI + (T.v.y > 0 ? -1 : 1) * Math.min(26, alt * 0.1), -60, 60); list.push({ key: 'mid', text: this.at === null ? 'Midnight now' : 'Midnight', p: new THREE.Vector3(...latLonToVec(la, midLon(cur))), kind: 'mid', pri: 1.5 })
    } else {
      // close behind him: only what lies ahead on the ground, and never across the sleigh
      const S = w.team.slots, a = [new THREE.Vector3(0, 2.4, -1.4), new THREE.Vector3(0, 0, -1.4), ...S.map(s => new THREE.Vector3(s.x, 2, s.z + 0.8)), ...S.map(s => new THREE.Vector3(s.x, 0, s.z))].map(v => w.screenOf(v.applyMatrix4(w.team.group.matrixWorld))); boxes.push([Math.min(...a.map(s => s.x)) * innerWidth - 4, Math.min(...a.map(s => s.y)) * innerHeight - 4, Math.max(...a.map(s => s.x)) * innerWidth + 4, Math.max(...a.map(s => s.y)) * innerHeight + 4])
      const c = w.cam.position; for (const n of LANDS) { const d = TV.copy(n.p).multiplyScalar(R).distanceTo(c); if (d < 46) list.push({ ...n, pri: d }) } for (const n of STATES) { const d = TV.copy(n.p).multiplyScalar(R).distanceTo(c); if (d < 26 + (n.pri < 2 ? 8 : 0)) list.push({ ...n, pri: 60 + d }) } if (live.next) list.push({ key: 's' + live.next.id, text: live.next.name, p: new THREE.Vector3(...live.next.v), kind: 'go', pri: 0.5, up: 12 })
    }
    const card = document.querySelector('.note.on')?.getBoundingClientRect(); if (card) boxes.push([card.left, card.top, card.right, card.bottom])
    for (const n of list.sort((a, b) => a.pri - b.pri)) { if (!this.faces(n.p)) continue; const s = w.screenOf(TV.copy(n.p).multiplyScalar(R)); if (!s.front) continue; const x = s.x * innerWidth, y = s.y * innerHeight + (n.up ?? 0), hw = n.text.length * (n.kind === 'land' ? 4.5 : n.kind === 'state' ? 3.9 : 3.9) + 6, b = [x - hw, y - 10, x + hw, y + 10]; if (b[0] < 4 || b[2] > innerWidth - 4 || y > innerHeight - foot || boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; boxes.push(b); keep.add(n.key); let e = this.pool.get(n.key); if (!e) { e = { el: h('span', {}, n.text), n }; this.pool.set(n.key, e); this.el.append(e.el); this.put(e); void e.el.offsetWidth } e.n = n; e.el.className = 'on ' + n.kind + (n.pri === 0 ? ' sel' : ''); if (keep.size > (T.on ? 34 : 4)) break }
    for (const [k, e] of this.pool) if (!keep.has(k)) { if (e.el.classList.contains('on')) e.el.classList.remove('on'); else { e.el.remove(); this.pool.delete(k) } }
  }
  private put(e: { el: HTMLElement; n: Name }) { const s = this.app.world.screenOf(TV.copy(e.n.p).multiplyScalar(R)); e.el.style.transform = `translate(${(s.x * innerWidth).toFixed(1)}px,${(s.y * innerHeight + (e.n.up ?? 0)).toFixed(1)}px) translate(-50%,-50%)` }
  private frame(dt: number) {
    const a = this.app, w = a.world, s = w.frame.state, busy = w.tour.on ? w.tour.k < 0.55 : w.tour.k > 0.02 || a.inPlace || a.filming || w.cueing || w.flypast > 0.02 || s.phase !== 'flying' || this.time.speed() > 12
    this.show = clamp(this.show + (busy ? -dt * 4 : dt * 1.4), 0, 1); this.el.style.opacity = this.show.toFixed(2); if (this.show <= 0) return
    const t = performance.now(); if (t - this.laid > 260 && !busy) { this.laid = t; this.lay() } for (const e of this.pool.values()) this.put(e)
  }
}
