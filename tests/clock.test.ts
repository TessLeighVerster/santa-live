import { describe as group, expect, it } from 'vitest'
import { ROUTE, STOPS, VIAS, DEPART, HOME, santaAt, distanceKm, giftsAt, STOP_MS } from '../src/clock/clock'
import { countdown, deviceOffset, statusWords, stopTime } from '../src/clock/words'
import { overAt, overNext } from '../src/clock/over'
import { offsetFrom, parsePreview } from '../src/clock/time'

const at = (s: string) => santaAt(Date.parse(s))

group('route', () => {
  it('has 39 stops and 15 landmarks on the way, in time order', () => {
    expect(STOPS).toHaveLength(39)
    expect(VIAS).toHaveLength(15)
    for (let i = 1; i < ROUTE.length; i++) expect(ROUTE[i].t).toBeGreaterThan(ROUTE[i - 1].leave)
    expect(new Set(ROUTE.map(p => p.id)).size).toBe(ROUTE.length)
  })
  it.each(STOPS.map(s => [s.name, s] as const))('%s: arrives between 23:00 and 00:59 local time', (_n, s) => {
    const hhmm = stopTime(s.t, s)
    expect(hhmm >= '23:00' || hhmm <= '00:59').toBe(true)
  })
  it('agrees with this machine\'s time zone data', () => {
    for (const s of STOPS) expect([s.name, deviceOffset(s.tz!, s.t)]).toEqual([s.name, s.offset])
  })
})

group('santaAt', () => {
  it('lands in Cape Town at 22:00 UTC, then counts down to the next take-off and country', () => {
    const s = at('2026-12-24T22:00:00Z')
    expect(statusWords(s).line).toBe('Santa is landing in Cape Town')
    const down = statusWords(at('2026-12-24T22:01:44Z')); expect(down.line).toBe('Santa has landed in Cape Town'); expect(down.detail).toBe('Takes off in 3:00 for Lagos, Nigeria'); expect(down.third).toBe('Local time 00:01')
    expect(statusWords(at('2026-12-24T22:04:50Z')).line).toBe('Santa is taking off from Cape Town')
    expect(stopTime(s.stop!.t, s.stop!)).toBe('00:00')
    expect(s.next!.name).toBe('Lagos')
  })
  it('stays five minutes, then leaves', () => {
    for (const p of STOPS) {
      expect(santaAt(p.t).stop?.id).toBe(p.id)
      expect(santaAt(p.t + STOP_MS - 1).stop?.id).toBe(p.id)
      expect(santaAt(p.t + STOP_MS).stop).toBeNull()
      expect(santaAt(p.t - 1).stop).toBeNull()
    }
  })
  it('never names a VIA as the next stop, and shows it as passing', () => {
    for (let t = DEPART; t < HOME; t += 7000) expect(santaAt(t).next!.type).not.toBe('VIA')
    const taj = at('2026-12-24T17:40:00Z')
    expect(statusWords(taj).line).toBe('Passing the Taj Mahal')
    expect(taj.next!.name).toBe('Kochi')
  })
  it('moves smoothly: no jumps, never faster than the leg allows', () => {
    let prev = santaAt(DEPART)
    for (let t = DEPART + 1000; t <= HOME; t += 1000) {
      const s = santaAt(t)
      expect(distanceKm(prev.v, s.v)).toBeLessThan(25)
      expect(Math.abs(s.altitude - prev.altitude)).toBeLessThan(0.05)
      prev = s
    }
  }, 20000)
  it('is a pure function of time', () => {
    const t = Date.parse('2026-12-24T19:20:33Z')
    const a = santaAt(t); santaAt(HOME); santaAt(DEPART)
    expect(santaAt(t)).toEqual(a)
  })
  it('counts down before, and is home after', () => {
    expect(at('2026-12-24T08:00:00Z').phase).toBe('before')
    expect(statusWords(at('2026-12-24T08:59:00Z')).detail).toBe('He leaves in 1:00')
    expect(statusWords(at('2026-12-25T12:30:00Z')).line).toBe('Santa is home')
    expect(statusWords(at('2026-12-25T12:00:00Z')).line).toBe('Santa is flying home over the Bering Sea')
  })
  it('names the country or sea below him all the way, and the next one', () => {
    expect(statusWords(at('2026-12-24T16:45:00Z')).line).toBe('Santa is flying over Vietnam')
    for (let t = DEPART; t < HOME; t += 60000) { expect(overAt(t).length).toBeGreaterThan(2); const n = overNext(t); if (n) { expect(n.t).toBeGreaterThan(t); expect(overAt(n.t)).toBe(n.name); expect(overAt(n.t - 1)).toBe(overAt(t)) } }
    for (const p of STOPS) expect([p.name, overAt(p.t + 1000).replace(/^the /, '')]).toEqual([p.name, p.country])
  })
  it('gift estimate only ever grows', () => {
    let g = -1
    for (let t = DEPART; t <= HOME; t += 60000) { const n = giftsAt(t); expect(n).toBeGreaterThan(g); g = n }
  })
})

group('time source', () => {
  it('corrects a device clock that is an hour wrong', () => {
    const truth = Date.parse('2026-12-24T22:00:00Z'), device = truth + 3600_000
    const off = offsetFrom(new Date(truth).toUTCString(), null, device - 40, device + 40)!
    expect(Math.abs(device + off - truth)).toBeLessThanOrEqual(1000)
  })
  it('ignores sub-second noise and missing headers', () => {
    const now = Date.parse('2026-12-24T22:00:00.700Z')
    expect(offsetFrom('Thu, 24 Dec 2026 22:00:00 GMT', '0', now - 50, now + 50)).toBe(0)
    expect(offsetFrom(null, null, now, now)).toBeNull()
  })
  it('is not fooled by the age of a saved copy', () => {
    const now = Date.parse('2026-12-24T17:03:10.400Z'), read = (date: string, age: string, exp: string | null, cc: string | null = 'max-age=600', device = now) => offsetFrom(date, age, device - 40, device + 40, exp, cc)!
    // GitHub Pages: a fresh Date and the age of the copy as well
    expect(read('Thu, 24 Dec 2026 17:03:10 GMT', '24', 'Thu, 24 Dec 2026 17:12:45 GMT')).toBe(0)
    expect(read('Thu, 24 Dec 2026 17:03:10 GMT', '598', 'Thu, 24 Dec 2026 17:03:12 GMT')).toBe(0)
    // a network that keeps the old Date
    expect(read('Thu, 24 Dec 2026 16:53:12 GMT', '598', 'Thu, 24 Dec 2026 17:03:12 GMT')).toBe(0)
    // no Expires: the reading nearest to the device wins
    expect(read('Thu, 24 Dec 2026 17:03:10 GMT', '598', null, null)).toBe(0)
    // a device that is an hour slow is still put right, with a fresh Date and an old copy
    expect(Math.abs(read('Thu, 24 Dec 2026 17:03:10 GMT', '598', 'Thu, 24 Dec 2026 17:03:12 GMT', 'max-age=600', now - 3_600_000) - 3_600_000)).toBeLessThan(1000)
  })
  it('reads the preview address', () => {
    expect(parsePreview('?t=2026-12-24T22:00:00Z&speed=60')).toEqual({ t: Date.parse('2026-12-24T22:00:00Z'), speed: 60 })
    expect(parsePreview('')).toBeNull()
  })
  it('formats countdowns', () => {
    expect(countdown(61_000)).toBe('1:01')
    expect(countdown(3_900_000)).toBe('1 h 05 min')
  })
})
