/** Every one-off sound, made from noise, plain tones and small filters. Pure: a sample rate in, samples out. */
import type { Shot } from '../scenes/types'
import { edges, filter, glottis, hz, noise, rng, struck, swell, toPeak, type Partial3, type Rnd } from './dsp'

export const HANDBELL: Partial3[] = [[0.5, 0.1, 3.6], [1, 1, 3.4, 0.7], [2.01, 0.2, 1.9], [3, 0.3, 1.2, 1.1], [4.2, 0.1, 0.6], [5.4, 0.06, 0.35], [6.8, 0.03, 0.2]]
export const CELESTA: Partial3[] = [[1, 1, 2.3, 0.3], [2, 0.09, 1.1], [3.99, 0.2, 0.42], [9.2, 0.035, 0.09]]
export const TOWER: Partial3[] = [[0.5, 0.75, 7, 0.3], [1, 0.7, 4.6, 0.5], [1.2, 0.55, 3.6, 0.6], [1.5, 0.22, 2.4], [2, 0.8, 2.6, 0.9], [2.51, 0.24, 1.4], [3.01, 0.26, 1.1], [4.1, 0.16, 0.7]]
export const celesta = (sr: number, midi: number) => struck(sr, hz(midi), CELESTA, 1.9, 0.003)
export const handbell = (sr: number, midi: number) => struck(sr, hz(midi), HANDBELL, 3, 0.004)
export const towerBell = (sr: number, f: number) => { const lo = filter('low', sr, 1500), d = struck(sr, f, TOWER, 6.5, 0.012); for (let i = 0; i < d.length; i++) d[i] = lo.run(d[i]); return toPeak(edges(d, sr, 0.004, 1), 0.5) }

/** One shake of a strap of sleigh bells: a dozen little bells, each rattled two or three times. */
export function jingle(sr: number, seed: number, len = 0.42): Float32Array {
  const r = rng(seed * 97 + 5), n = Math.round(sr * len), d = new Float32Array(n), lo = filter('low', sr, 8200), hi = filter('high', sr, 2100), air = filter('band', sr, 5600, 0.9)
  for (let b = 0; b < 12; b++) {
    const f = 2500 + 4600 * r() ** 1.3, t60 = 0.13 + r() * 0.24, first = r() * 0.026, hits = 2 + Math.floor(r() * 2)
    for (let h = 0; h < hits; h++) { const at = Math.round((first + h * (0.017 + r() * 0.02)) * sr), s = struck(sr, f, [[1, 1, t60, 9], [1.51, 0.4, t60 * 0.6], [2.17, 0.2, t60 * 0.4]], Math.min(len * 0.9, t60 * 1.1), 0.0025, r), a = (0.5 + r() * 0.5) * 0.7 ** h; for (let i = 0; i < s.length && at + i < n; i++) d[at + i] += s[i] * a }
  }
  for (let i = 0; i < n; i++) { const t = i / sr; d[i] = hi.run(lo.run(d[i] + air.run(r() * 2 - 1) * 5 * Math.exp(-t * 34))) }
  return toPeak(edges(d, sr, 0.007, 0.1), 0.5)
}

const fill = (sr: number, secs: number, fn: (t: number, i: number) => number) => { const n = Math.round(sr * secs), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = fn(i / sr, i); return d }
const put = (d: Float32Array, s: Float32Array, at: number, k = 1) => { for (let i = 0; i < s.length && at + i < d.length; i++) d[at + i] += s[i] * k }
/** A voice from a buzz and four resonances. f and the formants may move with x, 0 to 1. */
function voice(sr: number, secs: number, r: Rnd, o: { f: (x: number) => number; mouth: (x: number) => number[]; breath: (x: number) => number; loud: (x: number) => number; gains?: number[] }): Float32Array {
  const F = [0, 1, 2, 3].map(i => filter('band', sr, 500, [5, 7, 13, 14][i])), G = o.gains ?? [1, 0.62, 0.16, 0.07]; let p = r(), wob = 0
  return fill(sr, secs, (t, i) => {
    const x = t / secs; wob += (r() - 0.5 - wob) * 0.0009; p += (o.f(x) * (1 + wob * 0.5)) / sr; p -= Math.floor(p)
    if (i % 32 === 0) o.mouth(x).forEach((f, j) => F[j].set(f))
    const src = glottis(p) * o.loud(x) + (r() * 2 - 1) * o.breath(x); let y = 0; for (let j = 0; j < 4; j++) y += F[j].run(src) * G[j]; return y + src * 0.05
  })
}
/** One "ho" of a big, relaxed man: a breath, then soft pulses of the throat through a mouth saying "oh". f is the pitch from start to end. Its spectrum follows a real recorded laugh, band by band. */
function ho(sr: number, secs: number, r: Rnd, f: number[]): Float32Array {
  const long = secs > 0.5, H = 0.055, tilt = filter('low', sr, 1500, 0.6), chest = filter('high', sr, 70), P = noise('pink', Math.round(sr * secs), r), h = filter('band', sr, 1300, 0.5)
  // the two strong resonances come one after the other, as in a throat; the faint upper ones side by side
  const low = [90, 105].map(bw => ({ bw, a: 0, b: 0, c: 0, y1: 0, y2: 0 })), high = [[2130, 14, 1], [2620, 16, 1.1], [3240, 14, 0.45], [4080, 18, 0.7]].map(([at, q, g]) => ({ at, g, b: filter('band', sr, at, q) }))
  let p = 0.99, jit = 1, shim = 1, slow = 0, was = 0
  return edges(fill(sr, secs, (t, i) => {
    const v = Math.max(0, (t - H) / (secs - H)), k = v * (f.length - 1), j = Math.min(f.length - 2, Math.floor(k)), e = k - j
    if (i % 32 === 0) {
      const open = Math.sin(Math.min(1, v * 3) * Math.PI / 2) * (1 - v * 0.6) // the jaw drops, then closes again
      low.forEach((q, m) => { const at = m ? 750 + 140 * open : 420 + 120 * open, z = Math.exp((-Math.PI * q.bw * (t < H ? 1.8 : 1)) / sr); q.c = -z * z; q.b = 2 * z * Math.cos((2 * Math.PI * at) / sr); q.a = 1 - q.b - q.c }); for (const x of high) x.b.set(x.at * (1 + 0.03 * v))
    }
    // no two pulses are quite the same length or strength: that is what keeps a voice from buzzing
    slow += (r() - 0.5 - slow) * 0.0012; p += ((f[j] + (f[j + 1] - f[j]) * e * e * (3 - 2 * e)) * jit * (1 + slow * 0.35 + 0.006 * Math.sin(33 * t))) / sr
    if (p >= 1) { p -= 1; jit = 1 + (r() - 0.5) * 0.035; shim = 1 + (r() - 0.5) * 0.14 }
    const flow = p < 0.48 ? 0.5 - 0.5 * Math.cos((p / 0.48) * Math.PI) : p < 0.7 ? Math.cos(((p - 0.48) / 0.22) * Math.PI / 2) : 0
    const loud = swell(Math.max(0, t - H), 9, 0.045, 1) * (long ? 0.08 + 0.92 * (1 - v) ** 1.25 : 1 - 0.45 * v ** 1.5), breath = swell(t, H + 0.045, H * 0.7, 0.05) + (0.05 + 0.2 * flow) * loud
    const raw = (((flow - was) * sr) / 1000) * shim * loud, pulse = tilt.run(raw), x = pulse * 1.2 + raw * 0.5 + (r() * 2 - 1) * breath * 0.2; was = flow
    let y = pulse + h.run(P[i]) * breath * 0.35, z = 0; for (const q of high) z += q.b.run(x) * q.g
    for (const q of low) { const o = q.a * y + q.b * q.y1 + q.c * q.y2; q.y2 = q.y1; q.y1 = o; y = o } return chest.run(y + z)
  }), sr, 0.01, long ? 0.14 : 0.05)
}
const grains = (sr: number, secs: number, r: Rnd, rate: (t: number) => number, f: number, q: number) => { const b = filter('band', sr, f, q); return fill(sr, secs, t => b.run(r() < rate(t) / sr ? (r() * 2 - 1) * 9 : 0)) }

type Make = (sr: number) => Float32Array | Generator<void, Float32Array>
const make: Record<Shot, Make> = {
  *bells(sr) { const d = new Float32Array(Math.round(sr * 1.15)); let i = 11; for (const [t, a] of [[0, 1], [0.17, 0.62], [0.34, 0.85], [0.51, 0.5], [0.66, 0.32]]) { put(d, jingle(sr, i++), Math.round(t * sr), a); yield } return d },
  // three deep notes, each falling in pitch, the last one long
  *hoho(sr) {
    const r = rng(12), d = new Float32Array(Math.round(sr * 1.5)), three: [at: number, secs: number, loud: number, pitch: number[]][] = [[0, 0.28, 1, [172, 197, 190, 158, 112]], [0.33, 0.28, 0.92, [154, 170, 160, 136, 102]], [0.67, 0.74, 0.9, [141, 146, 135, 120, 104, 93, 85]]]
    for (const [at, secs, loud, pitch] of three) { put(d, ho(sr, secs, r, pitch), Math.round(at * sr), loud); yield } return d
  },
  pop: sr => { let p = 0; return fill(sr, 0.16, t => { p += (330 + 620 * Math.min(1, t / 0.045)) / sr; return Math.sin(p * 2 * Math.PI) * Math.exp(-t * 32) }) },
  crunch: sr => { const r = rng(31), d = new Float32Array(Math.round(sr * 0.56)); [[0, 1], [0.15, 0.75], [0.31, 0.6]].forEach(([at, a], i) => { put(d, edges(grains(sr, 0.13, r, t => 2600 * Math.exp(-t * 24), 1500 + i * 260, 0.8), sr, 0.002, 0.04), Math.round(at * sr), a); put(d, edges(grains(sr, 0.11, r, t => 900 * Math.exp(-t * 26), 480, 1.1), sr, 0.002, 0.04), Math.round(at * sr), a * 0.8) }); return d },
  splat: sr => { const r = rng(41), lo = filter('low', sr, 2400, 0.9); let p = 0; const d = fill(sr, 0.5, (t, i) => { if (i % 32 === 0) lo.set(300 + 2300 * Math.exp(-t * 17)); p += (62 + 90 * Math.exp(-t * 30)) / sr; return lo.run(r() * 2 - 1) * Math.exp(-t * 15) + Math.sin(p * 2 * Math.PI) * 0.65 * Math.exp(-t * 20) }); for (let k = 0; k < 6; k++) put(d, struck(sr, 700 + r() * 900, [[1, 1, 0.05]], 0.06, 0.004, r), Math.round((0.1 + r() * 0.26) * sr), 0.1); return d },
  whoosh: sr => { const r = rng(51), b = filter('band', sr, 400, 1.1), c = filter('band', sr, 900, 1.4), P = noise('pink', Math.round(sr * 0.85), r); return fill(sr, 0.85, (t, i) => { const x = t / 0.85, f = 320 + 1500 * Math.sin(Math.pow(x, 0.8) * Math.PI) ** 2; if (i % 32 === 0) { b.set(f); c.set(f * 2.3) } return (b.run(P[i]) + c.run(P[i]) * 0.4) * Math.sin(Math.pow(x, 0.7) * Math.PI) ** 2 }) },
  // a friendly minibus: two reeds a third apart, short then long
  horn: sr => { const lo = filter('low', sr, 2300), body = filter('band', sr, 900, 0.8), reed = (f: number, t: number) => { let s = 0; for (let k = 1; k < 9; k++) s += Math.sin(2 * Math.PI * f * k * t + k) / Math.pow(k, 0.85); return s }; return fill(sr, 0.66, t => { const g = swell(t, 0.13, 0.012, 0.03) + (t > 0.2 ? swell(t - 0.2, 0.42, 0.014, 0.07) : 0); const x = lo.run(g ? (reed(392, t) + reed(494, t) * 0.9) * g : 0); return x * 0.5 + body.run(x) }) },
  chime: sr => { const d = new Float32Array(Math.round(sr * 2.4)); [86, 90, 93, 100].forEach((m, i) => put(d, struck(sr, hz(m), HANDBELL, 2, 0.003, rng(i + 60)), Math.round(i * 0.085 * sr), [0.8, 0.7, 0.75, 0.6][i])); return d },
  // a dozen people a little way off: "heyyy!", and a few claps
  *cheer(sr) {
    const r = rng(71), d = new Float32Array(Math.round(sr * 1.7)), lo = filter('low', sr, 3600)
    for (let k = 0; k < 11; k++) { const f = 140 + r() * 200, len = 0.75 + r() * 0.5, up = 1.15 + r() * 0.25, s = r() * 0.12 + 0.94; put(d, edges(voice(sr, len, r, { f: x => f * (1 + (up - 1) * Math.sin(Math.min(1, x * 1.5) * Math.PI)), mouth: x => [(640 - 220 * x) * s, (1500 + 460 * x) * s, 2600 * s, 3500 * s], loud: x => Math.sin(Math.pow(x, 0.6) * Math.PI) * 0.8, breath: x => 0.05 * (1 - x), gains: [1, 0.6, 0.3, 0.12] }), sr, 0.03, 0.12), Math.round(r() * 0.22 * sr), 0.5 + r() * 0.5); yield }
    for (let k = 0; k < 16; k++) { const b = filter('band', sr, 1000 + r() * 900, 1.3); put(d, fill(sr, 0.05, t => b.run(r() * 2 - 1) * Math.exp(-t * 95) * Math.min(1, t / 0.0012)), Math.round((0.35 + r() * 1.2) * sr), 1.1 + r() * 0.7) }
    for (let i = 0; i < d.length; i++) d[i] = lo.run(d[i]); return edges(d, sr, 0.005, 0.25)
  },
  // a reindeer's: breath in, "tchoo", then glitter
  sneeze: sr => {
    const r = rng(81), d = new Float32Array(Math.round(sr * 1.7)), a = filter('band', sr, 900, 1.2), b = filter('band', sr, 3000, 0.8)
    put(d, fill(sr, 0.32, (t, i) => { if (i % 32 === 0) a.set(700 + 2600 * t); return a.run(r() * 2 - 1) * swell(t, 0.32, 0.26, 0.05) * 0.5 }), 0); put(d, fill(sr, 0.16, t => b.run(r() * 2 - 1) * Math.exp(-t * 24) * Math.min(1, t / 0.004) * 1.5), Math.round(0.4 * sr))
    put(d, edges(voice(sr, 0.26, r, { f: x => 330 - 130 * x, mouth: x => [430 - 90 * x, 1100 - 350 * x, 2500, 3300], loud: x => (1 - x) * 0.9, breath: x => 0.1 * (1 - x) }), sr, 0.01, 0.1), Math.round(0.43 * sr), 1.1)
    for (let k = 0; k < 9; k++) put(d, struck(sr, hz(98 + [0, 2, 4, 7, 9][Math.floor(r() * 5)]), [[1, 1, 0.5], [2.8, 0.2, 0.15]], 0.5, 0.003, r), Math.round((0.6 + k * 0.055 + r() * 0.03) * sr), 0.13 * (1 - k * 0.07)); return edges(d, sr, 0.004, 0.2)
  },
  light: sr => { const r = rng(91), b = filter('band', sr, 1500, 0.8), d = new Float32Array(Math.round(sr * 1.9)); put(d, fill(sr, 0.3, t => b.run(r() * 2 - 1) * swell(t, 0.3, 0.05, 0.24) * 0.34), 0); put(d, struck(sr, hz(74), CELESTA, 1.6, 0.012), Math.round(0.09 * sr), 0.7); put(d, struck(sr, hz(81), CELESTA, 1.6, 0.012), Math.round(0.2 * sr), 0.55); return d },
  crack: sr => { const r = rng(101), d = new Float32Array(Math.round(sr * 0.5)); [[0, 1], [0.045, 0.5], [0.075, 0.75], [0.15, 0.32]].forEach(([at, a], i) => { const b = filter('band', sr, 1700 + i * 330, 0.9); put(d, fill(sr, 0.09, t => b.run(r() * 2 - 1) * Math.exp(-t * 75) * Math.min(1, t / 0.0008) * 2), Math.round(at * sr), a); put(d, struck(sr, 310 + i * 70, [[1, 1, 0.09], [2.3, 0.5, 0.05]], 0.12, 0.001, r), Math.round(at * sr), a * 0.7) }); return d },
  // in: a soft rattle; out: a little whistle
  snore: sr => {
    const r = rng(111), a = filter('band', sr, 330, 1.6), c = filter('band', sr, 1050, 2), w = filter('band', sr, 640, 9); let p = 0
    return fill(sr, 2.3, (t, i) => { const inn = t < 1.05 ? swell(t, 1.05, 0.5, 0.2) : 0, out = t > 1.25 ? swell(t - 1.25, 1, 0.3, 0.6) : 0, x = (t - 1.25) / 1; if (out && i % 32 === 0) w.set(720 - 190 * x); p += (27 + 5 * Math.sin(t * 3)) / sr; p -= Math.floor(p); const n = r() * 2 - 1, rattle = Math.pow(1 - p, 3); return (a.run(inn ? n * rattle : 0) * 1.9 + c.run(inn ? n * rattle : 0) * 0.5) * inn + w.run(out ? n : 0) * out * 0.62 })
  },
}
/** How loud each one is at its loudest point. */
export const PEAK: Record<Shot, number> = { bells: 0.3, hoho: 0.5, pop: 0.32, crunch: 0.34, splat: 0.42, whoosh: 0.3, horn: 0.3, chime: 0.3, cheer: 0.36, sneeze: 0.4, light: 0.28, crack: 0.42, snore: 0.3 }
export const SHOTS: Shot[] = ['hoho', 'bells', 'pop', 'horn', 'whoosh', 'crunch', 'splat', 'sneeze', 'light', 'chime', 'crack', 'snore', 'cheer'] // in the order they are likely to be needed
/** Voices have nothing above 4 kHz worth keeping, so they are made at half the rate, in half the time. */
export const shotRate = (name: Shot, sr: number) => (['cheer', 'hoho', 'snore'].includes(name) ? sr / 2 : sr)
/** Makes a sound in small steps, for doing in the background. sr is the rate it will be played at: see shotRate. */
export function* shotSteps(name: Shot, sr: number): Generator<void, Float32Array> { const m = make[name](sr), d = m instanceof Float32Array ? m : yield* m; return toPeak(edges(d, sr, 0.001, 0.03), PEAK[name]) }
export const finish = <T>(g: Generator<void, T>): T => { let r = g.next(); while (!r.done) r = g.next(); return r.value }
export const shotWave = (name: Shot, sr: number): Float32Array => finish(shotSteps(name, sr))

// ---------- places
/** People talking a little way off, with no words in it: eight seconds that loop. Made at 16 kHz, because distance takes the high notes away. */
export function* murmur(sr = 16000, secs = 8, people = 11): Generator<void, Float32Array> {
  const r = rng(131), n = Math.round(sr * secs), d = new Float32Array(n), vowels = [[620, 1150], [480, 1750], [340, 2050], [450, 850], [340, 900], [560, 1450]]
  for (let k = 0; k < people; k++) {
    const f = r() < 0.5 ? 105 + r() * 35 : 175 + r() * 60, near = 0.35 + r() * 0.65, size = f > 150 ? 1.13 : 1; let t = r() * 1.5
    while (t < secs) { // a phrase of a few syllables, then a pause
      const words = 3 + Math.floor(r() * 8), tone = 0.95 + r() * 0.2
      for (let s = 0; s < words; s++) {
        const len = 0.09 + r() * 0.14, [a, b] = vowels[Math.floor(r() * 6)], [c, e] = vowels[Math.floor(r() * 6)], g = near * (0.5 + r() * 0.5), pitch = f * tone * (1.12 - 0.22 * (s / words)) * (0.96 + r() * 0.08)
        const w = edges(voice(sr, len, r, { f: () => pitch, mouth: x => [(a + (c - a) * x) * size, (b + (e - b) * x) * size, 2500 * size, 3400], loud: x => Math.sin(x * Math.PI), breath: () => 0.03 }), sr, 0.015, 0.03), at = Math.round(t * sr)
        for (let i = 0; i < w.length; i++) d[(at + i) % n] += w[i] * g; t += len * (0.95 + r() * 0.35)
      }
      t += 0.5 + r() * 2.2
    }
    yield
  }
  return toPeak(d, 0.5)
}
/** One cricket's chirp: a few quick pulses of a single high note. */
export const chirp = (sr: number, f: number, pulses: number) => fill(sr, pulses * 0.021 + 0.01, t => { const k = Math.floor(t / 0.021), x = (t - k * 0.021) / 0.015; return k < pulses && x < 1 ? Math.sin(2 * Math.PI * f * t) * Math.sin(x * Math.PI) ** 2 * (0.6 + 0.4 * (k / pulses)) * 0.5 : 0 })
/** Puerto Rico's little tree frog says its own name: a short low note, then a rising one. */
export const coqui = (sr: number, k = 1) => { let p = 0; return fill(sr, 0.42, t => { const two = t > 0.17; p += ((two ? 1950 + 900 * Math.min(1, (t - 0.17) / 0.2) : 1240) * k) / sr; return Math.sin(2 * Math.PI * p) * (two ? swell(t - 0.17, 0.22, 0.05, 0.08) * 0.5 : swell(t, 0.11, 0.02, 0.05) * 0.34) }) }
/** A larger frog or toad: a low, soft, purring trill. */
export const croak = (sr: number, f: number) => { const b = filter('band', sr, f, 5); let p = 0; return toPeak(edges(fill(sr, 0.9, t => { p += 22 / sr; p -= Math.floor(p); return b.run(glottis((t * f * 0.5) % 1)) * Math.pow(Math.sin(p * Math.PI), 2) * swell(t, 0.9, 0.25, 0.3) }), sr, 0.02, 0.05), 0.4) }
export const crackle = (sr: number, seed: number) => { const r = rng(seed * 13 + 3), b = filter('band', sr, 1300 + r() * 2600, 1.1), n = 1 + Math.floor(r() * 4), at = Array.from({ length: n }, () => r() * 0.05); return toPeak(edges(fill(sr, 0.12, t => b.run(at.reduce((s, a) => s + (t >= a ? (r() * 2 - 1) * Math.exp(-(t - a) * 260) : 0), 0))), sr, 0.0008, 0.03), 0.5) }
export const drip = (sr: number, f: number) => { let p = 0; return fill(sr, 0.11, t => { p += (f * (1 + 1.1 * (t / 0.11) ** 2)) / sr; return Math.sin(2 * Math.PI * p) * swell(t, 0.11, 0.006, 0.1) * 0.5 }) }
export const tweet = (sr: number, seed: number) => { const r = rng(seed * 29 + 1), f = 2300 + r() * 900, n = 2 + Math.floor(r() * 3); let p = 0; return fill(sr, n * 0.15, t => { const k = Math.floor(t / 0.15), x = (t - k * 0.15) / 0.1; p += (f * (1 + 0.18 * Math.sin(Math.min(1, x) * Math.PI) + k * 0.05)) / sr; return x < 1 ? Math.sin(2 * Math.PI * p) * Math.sin(x * Math.PI) ** 2 * 0.4 : 0 }) }
