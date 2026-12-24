import { DEPART, distanceKm, HOME, latLonToVec, santaAt, STOPS, type RoutePoint } from '../clock/clock'
import { localTime } from '../clock/words'
export interface City { slug: string; name: string; country: string; lat: number; lon: number; tz: string; offset: number; also?: string[] }
export type Pass =
  | { kind: 'visit'; at: number; km: number; stop: RoutePoint }
  | { kind: 'near'; at: number; km: number }
  | { kind: 'stop'; at: number; km: number; stop: RoutePoint }
export const REACH_KM = 1500, VISIT_KM = 40

/** His closest approach between 22:00 on the 24th and 02:00 on the 25th, local time. Worked out from the route, never invented. */
export function closest(c: City): Pass {
  const v = latLonToVec(c.lat, c.lon), local = (h: number) => Date.UTC(2026, 11, 24, h) - c.offset * 60000
  const from = Math.max(DEPART, local(22)), to = Math.min(HOME, local(26)), d = (t: number) => distanceKm(santaAt(t).v, v)
  let at = from, km = Infinity
  for (let t = from; t <= to; t += 15000) { const k = d(t); if (k < km - 0.05) { km = k; at = t } }
  for (const step of [2000, 200]) for (let t = Math.max(from, at - step * 8); t <= Math.min(to, at + step * 8); t += step) { const k = d(t); if (k < km - 0.01) { km = k; at = t } }
  // If he is still coming closer (or was closer before) at the edge of the window, "closest" would not be true.
  const edge = (at <= from + 1000 && from > DEPART && d(from - 60000) < km) || (at >= to - 1000 && to < HOME && d(to + 60000) < km)
  if (km <= REACH_KM && !edge) {
    const stop = STOPS.find(s => distanceKm(s.v, v) <= VISIT_KM)
    return stop && km <= VISIT_KM ? { kind: 'visit', at: stop.t, km, stop } : { kind: 'near', at, km }
  }
  let stop = STOPS[0], best = Infinity
  for (const s of STOPS) { const k = distanceKm(s.v, v); if (k < best) { best = k; stop = s } }
  return { kind: 'stop', at: stop.t, km: best, stop }
}

/** "at 23:52 on Christmas Eve", "at midnight on Christmas Eve", "at 00:20 on Christmas Day". Stays true whenever it is read. */
export function when(at: number, tz: string, offset: number): string {
  const t = localTime(at, tz, offset), h = Number(t.slice(0, 2)), day = new Date(at + offset * 60000).getUTCDate()
  if (t === '00:00') return 'at midnight on Christmas Eve'
  return `at ${t} on Christmas ${day === 24 ? 'Eve' : h < 24 && day === 25 ? 'Day' : 'Eve'}`
}
export interface CardWords { before: string; place: string; after: string; small: string; title: string; url: string }
export function cardWords(c: City, p: Pass = closest(c)): CardWords {
  const url = `to/${c.slug}/`, km = Math.max(10, Math.round(p.km / 10) * 10).toLocaleString('en-GB')
  if (p.kind === 'visit') { const w = when(p.at, c.tz, c.offset); return { before: 'Santa lands in', place: c.name, after: w, small: 'He stays for five minutes', title: `Santa lands in ${c.name} ${w}`, url } }
  if (p.kind === 'near') { const w = when(p.at, c.tz, c.offset); return { before: 'Santa is closest to', place: c.name, after: w, small: `About ${km} km away: look up and wave`, title: `Santa is closest to ${c.name} ${w}`, url } }
  const w = when(p.at, p.stop.tz!, p.stop.offset!)
  return { before: `Santa's nearest stop to ${c.name} is`, place: p.stop.name, after: w, small: `${p.stop.name} time, ${km} km from ${c.name}`, title: `Santa's nearest stop to ${c.name} is ${p.stop.name}, ${w}`, url }
}
export const search = (q: string, list: City[]) => {
  const f = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), n = f(q.trim()); if (!n) return []
  const score = (c: City) => { const names = [c.name, ...(c.also ?? [])].map(f); if (names.some(x => x.startsWith(n))) return 0; if (names.some(x => x.split(/[\s-]/).some(w => w.startsWith(n)))) return 1; if (f(c.country).startsWith(n)) return 2; return names.some(x => x.includes(n)) ? 3 : 9 }
  return list.map(c => [score(c), c] as const).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).slice(0, 7).map(x => x[1])
}
