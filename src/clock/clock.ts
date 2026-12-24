import { RAW_ROUTE, type RawPoint } from './route-data'

/** Santa's position is a pure function of UTC time. Nothing here keeps state. */

export type Vec3 = [number, number, number]
export interface RoutePoint extends RawPoint { index: number; t: number; leave: number; v: Vec3 }

export const STOP_MS = 5 * 60_000
export const PASSING_MS = 90_000
export const FLYPAST_MS = 20_000
export const EARTH_KM = 6371

const RAD = Math.PI / 180
export const latLonToVec = (lat: number, lon: number): Vec3 => {
  const p = lat * RAD, l = lon * RAD
  return [Math.cos(p) * Math.cos(l), Math.sin(p), -Math.cos(p) * Math.sin(l)]
}
export const vecToLatLon = ([x, y, z]: Vec3) => ({
  lat: Math.asin(Math.max(-1, Math.min(1, y))) / RAD,
  lon: Math.atan2(-z, x) / RAD,
})
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const smoothstep = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c) }

export const slerp = (a: Vec3, b: Vec3, t: number): Vec3 => {
  const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))))
  if (w < 1e-9) return [...a]
  const s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]
}
export const distanceKm = (a: Vec3, b: Vec3) => {
  const c: Vec3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  return Math.atan2(Math.hypot(...c), dot(a, b)) * EARTH_KM
}

export const ROUTE: RoutePoint[] = RAW_ROUTE.map((p, index) => {
  const t = Date.parse(p.at)
  return { ...p, index, t, leave: p.type === 'STOP' ? t + STOP_MS : t, v: latLonToVec(p.lat, p.lon) }
})
export const STOPS = ROUTE.filter(p => p.type === 'STOP')
export const VIAS = ROUTE.filter(p => p.type === 'VIA')
/** Within a stop: wheels down after 44 seconds, up again after 4 minutes 44. */
export const LANDED_MS = 44_000, TAKEOFF_MS = 284_000
export const DEPART = ROUTE[0].t
export const HOME = ROUTE[ROUTE.length - 1].t

export type Phase = 'before' | 'flying' | 'stop' | 'home'
export interface SantaState {
  phase: Phase
  /** Unit vector on the globe. */
  v: Vec3
  lat: number
  lon: number
  /** 0 on the ground to 1 at the top of the leg. */
  altitude: number
  /** Eased 0 to 1 along the current leg. */
  progress: number
  from: RoutePoint
  to: RoutePoint
  /** The stop he is standing at. */
  stop: RoutePoint | null
  /** Milliseconds since he arrived at that stop. */
  stopMs: number
  /** Landmark he is passing without stopping, and ms to it (negative before). */
  passing: RoutePoint | null
  passingMs: number
  lastStop: RoutePoint | null
  /** Next real STOP, or the North Pole at the end. VIA points are never named here. */
  next: RoutePoint | null
  nextMs: number
}

const END = ROUTE.length - 1

export function santaAt(ms: number): SantaState {
  let i = 0
  if (ms >= HOME) i = END
  else if (ms > DEPART) while (i < END && ROUTE[i + 1].t <= ms) i++
  const from = ROUTE[i], to = ROUTE[Math.min(i + 1, END)]

  const parked = ms < from.leave || i === END || ms <= DEPART
  const linear = parked ? 0 : (ms - from.leave) / (to.t - from.leave)
  const progress = smoothstep(linear)
  const v = parked ? from.v : slerp(from.v, to.v, progress)
  const phase: Phase = ms < DEPART ? 'before' : ms >= HOME ? 'home' : from.type === 'STOP' && parked ? 'stop' : 'flying'

  let lastStop: RoutePoint | null = null
  for (let k = i; k >= 0; k--) if (ROUTE[k].type === 'STOP') { lastStop = ROUTE[k]; break }
  let next: RoutePoint | null = null
  if (phase === 'before') next = STOPS[0]
  else if (phase !== 'home') for (let k = i + 1; k <= END; k++) if (ROUTE[k].type !== 'VIA') { next = ROUTE[k]; break }

  let passing: RoutePoint | null = null, passingMs = 0
  if (phase === 'flying') {
    if (from.type === 'VIA' && ms - from.t <= PASSING_MS) { passing = from; passingMs = ms - from.t }
    else if (to.type === 'VIA' && to.t - ms <= PASSING_MS) { passing = to; passingMs = ms - to.t }
  }
  return {
    phase, v, ...vecToLatLon(v), altitude: Math.sin(Math.PI * progress), progress, from, to,
    stop: phase === 'stop' ? from : null, stopMs: phase === 'stop' ? ms - from.t : 0,
    passing, passingMs, lastStop, next, nextMs: next ? next.t - ms : 0,
  }
}

/** The elves' own estimate: grows all night, faster while he is at a stop. */
export const ELF_TOTAL = 2_214_861_730
export function giftsAt(ms: number): number {
  if (ms <= DEPART) return 0
  if (ms >= HOME) return ELF_TOTAL
  let inStops = 0
  for (const s of STOPS) inStops += Math.max(0, Math.min(STOP_MS, ms - s.t))
  const byTime = (ms - DEPART) / (HOME - DEPART), byStop = inStops / (STOPS.length * STOP_MS)
  return Math.floor(ELF_TOTAL * (0.55 * byTime + 0.45 * byStop))
}
