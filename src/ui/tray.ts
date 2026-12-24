import type { App } from '../app'
import type { Play } from '../play/play'
import { h, icon } from './sheet'
// The tray: a carrot to drag, a snowball to flick, something of the place (or your lantern), and a film.
const CARROT = '<path d="M14.5 9.5c2 2 1.2 4-1 5.6L5 20.2c-.8.5-1.7-.4-1.2-1.2l5.1-8.5c1.600-2.200 3.600-3 5.600-1z" fill="#ff8a2a" stroke="#ffb876" stroke-width="1.2"/><path d="M14.600 9.400c-.6-2.200.2-4.200 1.800-5.400M14.800 9.200c1.400-1.800 3.400-2.400 5.200-1.800M14.800 9.200l4-4" stroke="#7fcf63" stroke-width="2"/>'
const BALL = '<circle cx="12" cy="12" r="7.500" fill="#f3f7fb" stroke="#cfe0ee" stroke-width="1"/><path d="M9 9.200c.8-.9 1.800-1.300 3-1.300M15.500 15.200h.01M12.500 16.500h.01" stroke="#a9c3d8" stroke-width="1.6"/>'
const LANTERN = '<path d="M8 8h8l1 9H7z" fill="#FFB24A" stroke="#ffdc9e"/><path d="M9 8a3 3 0 0 1 6 0M6.500 20h11M12 11.500v2.500"/>'
const FILM = '<rect x="3.500" y="7" width="12" height="10.500" rx="2.500"/><path d="M15.500 11.200l5-2.700v7.500l-5-2.700"/>'
const NOTE = '<path d="M9 18V6l10-2v11.500"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>', BUS = '<path d="M3.500 16V8.500A2.500 2.500 0 0 1 6 6h10.500l4 5v5zM3.500 11h16.500M10 6v5"/><circle cx="7.500" cy="17" r="1.800"/><circle cx="16.500" cy="17" r="1.800"/>', STAR = '<path d="M12 3.500l2.500 5.600 6 .6-4.500 4 1.300 6L12 16.600l-5.300 3.100 1.300-6-4.500-4 6-.6z"/>', SPARK = '<path d="M12 3.500l1.900 5.600 5.600 1.900-5.600 1.900L12 18.500l-1.900-5.600L4.500 11l5.600-1.900zM19 16.500v4M17 18.500h4"/>'
const OWN: Record<string, string> = { 'cape-town': NOTE, lagos: BUS, oaxaca: STAR }
const GLOBE = '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.600 2.300 3.900 5.200 3.900 8.500s-1.300 6.200-3.900 8.500c-2.600-2.300-3.900-5.200-3.900-8.500s1.300-6.200 3.900-8.500z"/>'
export function makeTray(app: App, play: Play, film: () => void, lantern: () => void, globe: () => void) {
  const btn = (label: string, d: string, run: () => void) => h('button', { class: 'tool', type: 'button', 'aria-label': label, title: label, onclick: run }, icon(d))
  /** A thing you can pull out of the tray. A plain tap or a key press works too. */
  const pull = (label: string, d: string, tap: () => void, drop: (x: number, y: number, vx: number, vy: number) => void) => {
    let ghost: HTMLElement | null = null, sx = 0, sy = 0, used = false, trail: { x: number; y: number; t: number }[] = []; const b = btn(label, d, () => { if (!used) tap(); used = false })
    b.addEventListener('pointerdown', e => { if (e.button) return; b.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; used = false; trail = [{ x: sx, y: sy, t: e.timeStamp }] })
    b.addEventListener('pointermove', e => { if (!trail.length) return; trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (trail.length > 6) trail.shift(); if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { ghost = h('div', { class: 'ghost', 'aria-hidden': 'true' }, icon(d)); document.body.append(ghost) } if (ghost) ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)` })
    const end = (e: PointerEvent) => { if (ghost) { ghost.remove(); ghost = null; used = true; setTimeout(() => (used = false), 60); if (e.type === 'pointerup') { const a = trail[0], dt = Math.max(16, e.timeStamp - a.t); drop(e.clientX, e.clientY, (e.clientX - a.x) / dt, (e.clientY - a.y) / dt) } } trail = [] }
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); return b
  }
  const carrot = pull('Give a reindeer a carrot', CARROT, () => play.feed(), (x, y) => { const i = play.deerNear(x, y); if (i >= 0) play.feed(i) }), ball = pull('Throw a snowball', BALL, () => play.throwBall(), (_x, _y, vx, vy) => { if (Math.hypot(vx, vy) > 0.12) play.throwBall(vx, vy) }), slot = h('span', { class: 'slot' }), el = h('div', { id: 'tray', class: 'glass', role: 'group', 'aria-label': 'Things to do' }, carrot, ball, slot, btn('Film a fly-past', FILM, film), btn('See the whole globe and his journey', GLOBE, globe))
  const fill = () => { const t = app.inPlace ? play.tray()[0] : undefined; slot.replaceChildren(t ? btn(t.label, t.icon ?? OWN[app.place?.id ?? ''] ?? SPARK, t.run) : btn(play.saved() ? `See your lantern over ${play.saved()!.name}` : 'Light a lantern on your city', LANTERN, lantern)) }
  play.onTray = fill; fill(); return { el, fill }
}
