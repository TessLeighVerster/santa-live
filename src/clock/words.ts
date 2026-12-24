import type { RoutePoint, SantaState } from './clock'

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

export interface Status { line: string; detail: string }

/** The status line. The same words feed the screen reader description. */
export function statusWords(s: SantaState): Status {
  const to = s.next ? (s.next.type === 'END' ? 'Home to the North Pole' : `Next stop ${s.next.name}`) : ''
  if (s.phase === 'before') return { line: 'Santa is packing the sleigh', detail: `He leaves in ${countdown(s.from.t - (s.next!.t - s.nextMs))}` }
  if (s.phase === 'home') return { line: 'Santa is home', detail: 'Good night from the North Pole' }
  if (s.stop) return { line: `Santa is visiting ${s.stop.name}`, detail: `${to} in ${countdown(s.nextMs)}` }
  if (s.passing) return { line: `Passing ${withThe(s.passing)}`, detail: `${s.passing.country ? s.passing.country + '. ' : ''}${to} in ${countdown(s.nextMs)}` }
  if (s.next?.type === 'END') return { line: 'Santa is flying home', detail: `North Pole in ${countdown(s.nextMs)}` }
  return { line: `Santa is flying to ${s.next!.name}`, detail: `He lands in ${countdown(s.nextMs)}` }
}

const OCEANS = (lat: number, lon: number) => `${Math.abs(lat).toFixed(0)}° ${lat < 0 ? 'south' : 'north'}, ${Math.abs(lon).toFixed(0)}° ${lon < 0 ? 'west' : 'east'}`
export function describe(s: SantaState): string {
  const w = statusWords(s)
  const where = s.stop ? `${fullName(s.stop)}, where it is ${stopTime(s.stop.t + s.stopMs, s.stop)}. He is at ${s.stop.landmark}` : `He is near ${OCEANS(s.lat, s.lon)}`
  return `${w.line}. ${where}. ${w.detail}.${s.lastStop && !s.stop ? ` His last stop was ${fullName(s.lastStop)}.` : ''}`
}
