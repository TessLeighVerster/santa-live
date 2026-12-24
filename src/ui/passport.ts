import { STOPS, type RoutePoint } from '../clock/clock'
import { localTime, stopTime } from '../clock/words'
import { h, sheet } from './sheet'
// Santa's passport: one stamp for every landing you see. Kept on this device only.
const KEY = 'santa-live-passport', INK = ['#a8283b', '#1c5a8a', '#2b6e46', '#6f3b94', '#9a5312'], esc = (t: string) => t.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)
let mem: string[] | null = null
export const stamps = (): string[] => { if (mem) return mem; try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); mem = Array.isArray(v) ? v.filter(x => STOPS.some(p => p.id === x)) : [] } catch { mem = [] } return mem }
const add = (id: string, keep: boolean) => { const s = stamps(); if (s.includes(id)) return; mem = [...s, id]; if (keep) try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { /* private window: kept until the page closes */ } }
/** An ink stamp for a stop: its own shape, colour and tilt, with the real local date and time of his landing. */
export function stamp(p: RoutePoint) {
  const i = STOPS.indexOf(p), c = INK[i % 5], f = p.name.length > 11 ? [1, 3][i % 2] : i % 4, shape = ['<circle cx="80" cy="60" r="53"/><circle cx="80" cy="60" r="47" stroke-width="1.2"/>', '<rect x="10" y="16" width="140" height="88" rx="10"/><rect x="16" y="22" width="128" height="76" rx="6" stroke-width="1.2"/>', '<path d="M45 10h70l35 50-35 50H45L10 60z"/><path d="M48 17h64l30 43-30 43H48L18 60z" stroke-width="1.2"/>', '<ellipse cx="80" cy="60" rx="73" ry="49"/><ellipse cx="80" cy="60" rx="67" ry="43" stroke-width="1.2"/>'][f], w = [86, 116, 104, 118][f], name = p.name.toUpperCase(), land = (p.country || '').toUpperCase(), fit = (t: string, wide: number, most: number) => Math.min(most, (wide / t.length) * 1.42).toFixed(1), edge = [70, 116, 84, 92][f], size = Number(fit(name, w, 19)), day = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(p.t + (p.offset ?? 0) * 60000).toUpperCase()
  const e = document.createElement('div'); e.className = 'stamp'; e.style.setProperty('--tilt', `${((i * 47) % 19) - 9}deg`)
  e.innerHTML = `<svg viewBox="0 0 160 120" aria-hidden="true"><g fill="none" stroke="${c}" stroke-width="3">${shape}</g><g fill="${c}" text-anchor="middle" font-weight="700"><text x="80" y="42" font-size="${fit(land, edge, 10)}" letter-spacing=".3">${esc(land)}</text><text x="80" y="${62 + size * 0.1}" font-size="${size.toFixed(1)}">${esc(name)}</text><text x="80" y="78" font-size="${[7.2, 9.500, 8.600, 9][f]}">${day}  ${stopTime(p.t, p)}</text><path d="M80 82.500l1.700 4 4.300.3-3.300 2.800 1 4.200-3.700-2.300-3.700 2.300 1-4.200-3.300-2.800 4.300-.3z"/></g></svg>`; return e
}
/** The stamp comes down on a page of the passport, stays a moment, and goes away by itself. */
export function thump(p: RoutePoint, keep: boolean) {
  add(p.id, keep); document.querySelector('.page')?.remove(); const n = stamps().length, el = h('div', { class: 'page', role: 'status' }, h('b', {}, 'Santa’s passport'), stamp(p), h('small', {}, n === STOPS.length ? 'Every stamp! What a night.' : `Stamp ${n} of ${STOPS.length}`)); document.body.append(el); requestAnimationFrame(() => el.classList.add('on')); setTimeout(() => el.classList.remove('on'), 5200); setTimeout(() => el.remove(), 5800)
}
export function openPassport(now: number, replay: (p: RoutePoint) => void) {
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone, have = stamps(), missed = STOPS.filter(p => p.t + 44000 <= now && !have.includes(p.id)).length
  const s = sheet('My Santa passport', h('p', {}, `${have.length} of ${STOPS.length} stamps. You get one each time you see him land.${missed ? ' Tap a stop he has already visited to watch him land there and catch its stamp.' : ''}`), h('ul', { class: 'stamps' }, ...STOPS.map(p => have.includes(p.id) ? h('li', { class: 'got' }, stamp(p), h('span', { class: 'sr' }, `${p.name}, stamped`)) : p.t + 44000 <= now ? h('li', {}, h('button', { type: 'button', 'aria-label': `Watch him land in ${p.name}`, onclick: () => { s.close(); replay(p) } }, h('b', {}, p.name), h('small', {}, 'Watch him land'))) : h('li', { class: 'wait' }, h('b', {}, p.name), h('small', {}, `${localTime(p.t, mine)} your time`)))))
}
