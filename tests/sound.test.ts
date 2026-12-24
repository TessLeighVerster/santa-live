import { describe, expect, it } from 'vitest'
import { AMBIENCE } from '../src/audio/ambience'
import { ambienceFor, isAmbience, isTake, recordingFor, takesOf, type Credit } from '../src/audio/credits'
import { ceiling, fadeAt, levelGain, loopable, noise, peak, rng, room } from '../src/audio/dsp'
import { bar, BAR, BARS, DOORS, nextDoor, tune } from '../src/audio/score'
import { jingle, PEAK, SHOTS, shotWave, celesta, handbell, murmur, finish } from '../src/audio/waves'
import { STOPS } from '../src/clock/clock'
const SR = 24000

describe('the tune', () => {
  it('is long, and no two rounds are the same', () => {
    expect(BARS * BAR).toBeGreaterThan(40)
    const round = (r: number) => JSON.stringify(Array.from({ length: BARS }, (_, i) => bar(r * BARS + i).map(n => [n.v, n.midi]))); expect(new Set([0, 1, 2, 3, 4].map(round)).size).toBe(5)
  })
  it('gives the same notes for the same bar', () => { for (const n of [0, 7, 53, 401]) expect(bar(n)).toEqual(bar(n)) })
  it('stays gentle: sensible notes, never crowded, never loud', () => {
    for (let n = 0; n < BARS * 5; n++) { const b = bar(n); expect(b.length).toBeLessThan(48); for (const x of b) { expect(x.t).toBeGreaterThanOrEqual(0); expect(x.t).toBeLessThan(BAR + 0.02); expect(x.dur).toBeGreaterThan(0); expect(x.vel).toBeGreaterThan(0); expect(x.vel).toBeLessThan(0.85); if (x.v !== 'jingle') { expect(x.midi).toBeGreaterThan(35); expect(x.midi).toBeLessThan(100) } } }
  })
  it('has no harsh semitone between the tune and the chord under it', () => {
    for (let n = 0; n < BARS * 3; n++) { const b = bar(n), pads = b.filter(x => x.v === 'pad'); for (const x of b) if ((x.v === 'lead' || x.v === 'bell') && x.dur > BAR / 7) for (const p of pads) if (x.t < p.t + p.dur - 0.1 && x.t + 0.6 > p.t + 0.3 && x.midi > p.midi) expect((x.midi - p.midi) % 12, `bar ${n}`).not.toBe(1) }
  })
  it('does not share a run of notes with well-known tunes of the season', () => {
    // opening steps, in semitones from note to note
    const known: Record<string, number[]> = {
      'Jingle Bells': [0, 0, 0, 0, 0, 3, -7, 2, 2], 'Jingle Bells verse': [9, -2, -2, -5, 0, 9, -2, -2], 'Silent Night': [2, -2, -3, 3, 2, -2, -3], 'Carol of the Bells': [-1, 1, -3, 3, -1, 1, -3], 'Deck the Halls': [-2, -1, -2, -2, 2, 2, -4],
      'We Wish You': [5, 0, 2, -2, -1, -2, 0], 'Joy to the World': [-1, -2, -2, -1, -2, -2], 'The First Nowell': [-2, -2, 2, 2, 1, 2], 'O Christmas Tree': [5, 0, 0, 2, 2, 0, 0], 'Sugar Plum Fairy': [-3, 3, -1, 0, -4, 1, 0], 'Walking in the Air': [7, -2, 2, -4, 2, 2],
      'Hedwig': [5, 3, -1, -2, 7, -2, -5], 'Rudolph': [2, -2, -3, 8, -3, -2], 'Santa Claus Is Coming': [-3, 1, 2, 0, 0, 2, 2, 1], 'Winter Wonderland': [0, 0, -3, 3, 0, -3], 'Frosty': [-3, 1, 2, 5, -1, 2], 'Let It Snow': [0, 12, 0, -2, -1, -2, -2], 'Greensleeves': [3, 2, 2, 1, -1, -2], 'Coventry': [0, -1, 1, 2, -2, -1], 'Ding Dong Merrily': [0, 2, -2, -1, -2, -2], 'White Christmas': [1, -1, -1, 1, 1, 1],
    }
    const line = tune().flat(), step = line.slice(1).map((m, i) => m - line[i]), runs = new Set(step.map((_, i) => step.slice(i, i + 5).join()))
    for (const [name, k] of Object.entries(known)) for (let i = 0; i + 5 <= k.length; i++) expect(runs.has(k.slice(i, i + 5).join()), name).toBe(false)
  })
  it('is picked up again only at the start of a verse', () => { for (let n = 0; n < BARS * 2; n++) { const d = nextDoor(n); expect(d).toBeGreaterThanOrEqual(n); expect(DOORS).toContain(d % BARS) } })
})

describe('waves', () => {
  it.each(SHOTS)('%s: heard, within its level, and silent at both ends', s => {
    const d = shotWave(s, SR); expect(d.every(Number.isFinite)).toBe(true); expect(peak(d)).toBeCloseTo(PEAK[s], 3); expect(d.length / SR).toBeLessThan(2.6); expect(Math.abs(d[0])).toBeLessThan(0.002); expect(Math.abs(d[d.length - 1])).toBeLessThan(0.002)
    let e = 0; for (const v of d) e += v * v; expect(Math.sqrt(e / d.length)).toBeGreaterThan(0.01)
  })
  it('ho ho ho: three deep notes with a breath before each, the last one longest', () => {
    const d = shotWave('hoho', SR), w = SR / 100, e = Array.from({ length: Math.floor(d.length / w) }, (_, i) => Math.sqrt(d.slice(i * w, (i + 1) * w).reduce((s, v) => s + v * v, 0) / w)), top = Math.max(...e), runs: [number, number][] = []
    e.forEach((v, i) => { if (v < top * 0.2) return; const last = runs[runs.length - 1]; if (last && i - last[1] < 8) last[1] = i; else runs.push([i, i]) })
    const long = runs.map(([a, b]) => (b - a + 1) / 100); expect(long.length).toBe(3); expect(long[2]).toBeGreaterThan(long[0] * 1.4); for (const [a] of runs) expect(peak(d.slice(Math.max(0, a - 4) * w, a * w))).toBeGreaterThan(0.002)
    const pitch = (at: number) => { let best = 0, hz = 0; for (let L = SR / 260 | 0; L < SR / 75; L++) { let s = 0, x = 0, y = 0; for (let i = at; i < at + 1100; i++) { s += d[i] * d[i + L]; x += d[i] ** 2; y += d[i + L] ** 2 } const c = s / Math.sqrt(x * y); if (c > best + 0.02) { best = c; hz = SR / L } } return hz }
    const f = runs.map(([a]) => pitch((a + 7) * w)); expect(f[0]).toBeGreaterThan(f[1]); expect(f[1]).toBeGreaterThan(f[2]); expect(f[0]).toBeLessThan(215); expect(pitch((runs[2][0] + 32) * w)).toBeLessThan(f[2] * 0.9)
  })
  it('bells ring and die away', () => { for (const d of [celesta(SR, 78), handbell(SR, 82), jingle(SR, 1)]) { const n = d.length, a = peak(d.slice(0, n >> 2)), b = peak(d.slice((n * 3) >> 2)); expect(a).toBeGreaterThan(0.3); expect(b).toBeLessThan(a * 0.35) } })
  it('noise loops without a jump at the join', () => {
    for (const kind of ['pink', 'brown'] as const) { const d = loopable(noise(kind, SR * 3, rng(2)), SR / 2); expect(d.length).toBe(SR * 2.5); let m = 0; for (let i = 1; i < d.length; i++) m = Math.max(m, Math.abs(d[i] - d[i - 1])); expect(Math.abs(d[0] - d[d.length - 1])).toBeLessThanOrEqual(m) }
  })
  it('far voices are made in small steps', () => { const d = finish(murmur(8000, 4, 5)); expect(d.length).toBe(32000); expect(peak(d)).toBeCloseTo(0.5, 3) })
  it('the room fades to nothing', () => { for (const d of room(SR, 1.4)) { expect(d.every(Number.isFinite)).toBe(true); expect(peak(d.slice(-SR / 10))).toBeLessThan(peak(d) * 0.02) } })
})

describe('levels', () => {
  it('crossfades keep the same loudness all the way', () => { for (let i = 0; i <= 20; i++) { const x = i / 20; expect(fadeAt(0, 1, x) ** 2 + fadeAt(1, 0, x) ** 2).toBeCloseTo(1, 9) } expect(fadeAt(0.3, 0.8, 0)).toBeCloseTo(0.3); expect(fadeAt(0.3, 0.8, 1)).toBeCloseTo(0.8) })
  it('the ceiling leaves quiet sound alone and is never passed', () => { const c = ceiling(), at = (x: number) => c[Math.round(((x + 1) / 2) * (c.length - 1))]; expect(at(0)).toBe(0); expect(at(0.5)).toBeCloseTo(0.5, 5); expect(at(-0.5)).toBeCloseTo(-0.5, 5); expect(peak(c)).toBeLessThan(0.95); for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThan(c[i - 1]) })
  it('quiet and loud recordings end up equally loud', () => {
    const tone = (a: number) => Float32Array.from({ length: SR * 3 }, (_, i) => a * Math.sin(i * 0.2)), out = [0.08, 0.3, 0.9].map(a => a * levelGain([tone(a)], SR)); for (const v of out) expect(v).toBeCloseTo(out[0], 2)
    expect(levelGain([new Float32Array(SR)], SR)).toBe(1); expect(levelGain([new Float32Array(10)], SR)).toBe(1)
  })
})

describe('what plays where', () => {
  it('every stop has one to three sounds that we can make', () => { const known = ['sea', 'wind', 'crickets', 'frogs', 'bells', 'crowd', 'birds', 'water', 'fire', 'snow-hush', 'traffic']; for (const s of STOPS) { const a = AMBIENCE[s.id]; expect(a?.length, s.id).toBeGreaterThan(0); expect(a.length, s.id).toBeLessThan(4); for (const k of a) expect(known, s.id).toContain(k) } })
  it('tells music from recorded ambience, and prefers the one made at the stop', () => {
    const c = (stop: string, file: string) => ({ stop, file }) as Credit, list = [c('naples', 'audio/amb-sea.m4a'), c('naples', 'audio/naples.m4a'), c('honolulu', 'audio/amb-sea-honolulu.m4a'), c('x', 'audio/amb-snow-hush.m4a')]
    expect(recordingFor('naples', list)?.file).toBe('audio/naples.m4a'); expect(recordingFor('honolulu', list)).toBeUndefined(); expect(ambienceFor('sea', 'honolulu', list)?.file).toBe('audio/amb-sea-honolulu.m4a'); expect(ambienceFor('sea', 'praia', list)?.file).toBe('audio/amb-sea.m4a'); expect(ambienceFor('snow-hush', 'nuuk', list)?.file).toBe('audio/amb-snow-hush.m4a'); expect(ambienceFor('wind', 'nuuk', list)).toBeUndefined()
  })
  it('keeps Santa’s recorded laugh apart from the music and the sounds of places', () => {
    const c = (stop: string, file: string) => ({ stop, file }) as Credit, list = [c('all', 'audio/hoho.m4a'), c('all', 'audio/hoho-2.m4a'), c('naples', 'audio/hoho-3.m4a'), c('naples', 'audio/naples.m4a'), c('all', 'audio/amb-sea.m4a')]
    expect(takesOf('hoho', list).length).toBe(3); expect(takesOf('hoho', [])).toEqual([]); expect(recordingFor('all', list)).toBeUndefined(); expect(recordingFor('naples', list)?.file).toBe('audio/naples.m4a'); expect(list.map(isTake)).toEqual([true, true, true, false, false]); expect(list.map(isAmbience)).toEqual([false, false, false, false, true])
  })
})
