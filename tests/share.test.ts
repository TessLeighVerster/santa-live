import { expect, it } from 'vitest'
import cities from '../src/share/cities.json'
import { cardWords, closest, REACH_KM, search, type City } from '../src/share/closest'
import { distanceKm, latLonToVec, santaAt, STOPS } from '../src/clock/clock'
import { deviceOffset, localTime } from '../src/clock/words'
const C = cities as City[], by = (s: string) => C.find(c => c.slug === s)!
it('has about 150 cities with unique addresses', () => { expect(C.length).toBeGreaterThanOrEqual(150); expect(new Set(C.map(c => c.slug)).size).toBe(C.length) })
it.each(C.map(c => [c.slug, c] as const))('%s: the card agrees with the route', (_s, c) => {
  const p = closest(c), v = latLonToVec(c.lat, c.lon), w = cardWords(c, p)
  expect(deviceOffset(c.tz, p.at)).toBe(c.offset)
  if (p.kind === 'stop') { const best = Math.min(...STOPS.map(s => distanceKm(s.v, v))); expect(p.km).toBeCloseTo(best, 3); expect(santaAt(p.at).stop!.id).toBe(p.stop.id) }
  else {
    expect(distanceKm(santaAt(p.at).v, v)).toBeLessThanOrEqual(REACH_KM)
    for (const m of [-10, -3, 3, 10]) expect(distanceKm(santaAt(p.at + m * 60000).v, v)).toBeGreaterThanOrEqual(p.km - 1)
    const t = localTime(p.at, c.tz, c.offset); expect(t >= '22:00' || t <= '02:00').toBe(true)
  }
  expect(w.title).toMatch(/on Christmas (Eve|Day)$/); expect(w.title).not.toMatch(/tonight| in \d+ min/); expect(w.title.length).toBeLessThan(95)
})
it('Johannesburg is reached just before midnight', () => { expect(cardWords(by('johannesburg')).title).toMatch(/^Santa is closest to Johannesburg at 23:5\d on Christmas Eve$/) })
it('finds cities by other names', () => { expect(search('jozi', C)[0].slug).toBe('johannesburg'); expect(search('sao', C)[0].slug).toBe('sao-paulo'); expect(search('kaap', C)[0].slug).toBe('cape-town') })
