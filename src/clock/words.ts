import { LANDED_MS, TAKEOFF_MS, type RoutePoint, type SantaState } from './clock'
import { overAt, overNext } from './over'
import { clockBelow, offsetBelow, stateAt } from './below'

const pad = (n: number) => String(n).padStart(2, '0')

/** "17:32", or "1 h 05 min" when it is more than an hour. */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h} h ${pad(m)} min` : `${m}:${pad(s % 60)}`
}

/** Minutes east of UTC that this device believes in for a zone. */
export function deviceOffset(tz: string, ms: number): number {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
  const p: Record<string, number> = {}
  for (const x of f.formatToParts(ms)) if (x.type !== 'literal') p[x.type] = Number(x.value)
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60000) * 60000) / 60000)
}

/** Local clock time. If the device's zone data disagrees with ours for the night, ours wins. */
export function localTime(ms: number, tz: string, offset?: number): string {
  const show = (t: number, zone: string) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t)
  try {
    if (offset === undefined || deviceOffset(tz, ms) === offset) return show(ms, tz)
  } catch { /* unknown zone on an old device */ }
  return show(ms + (offset ?? 0) * 60000, 'UTC')
}
export const stopTime = (ms: number, p: RoutePoint) => localTime(ms, p.tz!, p.offset)

export const withThe = (p: RoutePoint) => (p.the ? 'the ' : '') + p.name
export const fullName = (p: RoutePoint) => (p.country ? `${p.name}, ${p.country}` : p.name)

/** third: a small extra, such as the local time or the next country. */
export interface Status { line: string; detail: string; third?: string; /** The clock below him while he flies. */ clock?: string }
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

/** "Kerala, India", or only the country or sea where a province would say nothing. */
export function placeAt(ms: number): string { const over = overAt(ms), st = stateAt(ms); return st && !over.includes(st) && !/^the .*(Sea|Ocean|Bay|Gulf|Strait|Channel)/i.test(over) ? `${st}, ${over}` : over }
/** The time on the clocks below him. He travels with midnight, so it says when that is near. */
export function clockWords(ms: number): string { const m = ((((ms / 60000 + offsetBelow(ms)) % 1440) + 1440) % 1440); return `Local time ${clockBelow(ms)}${m >= 1380 ? ', nearly midnight' : m < 1 ? ', exactly midnight' : m < 60 ? ', just past midnight' : ''}` }

/** The status line. The same words feed the screen reader description. */
export function statusWords(s: SantaState): Status {
  if (s.phase === 'before') return { line: 'Santa is packing the sleigh', detail: `He leaves in ${countdown(s.from.t - (s.next!.t - s.nextMs))}` }
  if (s.phase === 'home') return { line: 'Santa is home', detail: 'Good night from the North Pole' }
  const now = s.next!.t - s.nextMs, end = s.next!.type === 'END'
  if (s.stop) {
    const third = `Local time ${stopTime(now, s.stop)}`, to = end ? 'home to the North Pole' : `for ${fullName(s.next!)}`
    if (s.stopMs < LANDED_MS) return { line: `Santa is landing in ${s.stop.name}`, detail: `On the ground in ${countdown(LANDED_MS - s.stopMs)}`, third }
    if (s.stopMs < TAKEOFF_MS) return { line: `Santa has landed in ${s.stop.name}`, detail: `Takes off in ${countdown(TAKEOFF_MS - s.stopMs)} ${to}`, third }
    return { line: `Santa is taking off from ${s.stop.name}`, detail: end ? 'Next, home to the North Pole' : `Next, ${fullName(s.next!)} in ${countdown(s.nextMs)}`, third }
  }
  const over = overAt(now), place = placeAt(now), clock = clockWords(now), n = overNext(now), third = n && n.t < s.next!.t ? `${cap(n.name)} in ${countdown(n.t - now)}` : undefined, lands = end ? `Home in ${countdown(s.nextMs)}` : `Lands in ${fullName(s.next!)} in ${countdown(s.nextMs)}`
  if (s.passing) return { line: `Passing ${withThe(s.passing)}`, detail: lands, third: `Over ${over}`, clock }
  return { line: `Santa is flying ${end ? 'home ' : ''}over ${place}`, detail: lands, third, clock }
}

const OCEANS = (lat: number, lon: number) => `${Math.abs(lat).toFixed(0)}° ${lat < 0 ? 'south' : 'north'}, ${Math.abs(lon).toFixed(0)}° ${lon < 0 ? 'west' : 'east'}`
export function describe(s: SantaState): string {
  const w = statusWords(s)
  const where = s.stop ? `${fullName(s.stop)}, where it is ${stopTime(s.stop.t + s.stopMs, s.stop)}. He is at ${s.stop.landmark}` : `He is near ${OCEANS(s.lat, s.lon)}`
  return `${w.line}. ${where}. ${w.detail}.${s.lastStop && !s.stop ? ` His last stop was ${fullName(s.lastStop)}.` : ''}`
}
