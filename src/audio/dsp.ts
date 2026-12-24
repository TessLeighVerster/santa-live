/** Small pure sound tools: numbers in, numbers out. No Web Audio here, so all of it can be tested in Node. */
export type Rnd = () => number
export const rng = (seed: number): Rnd => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
/** 0 to 1 and back over the length of a sound: up in a, down in r (seconds), held between. */
export const swell = (t: number, dur: number, a: number, r: number) => { const k = Math.min(1, t / a, (dur - t) / r); return k <= 0 ? 0 : Math.sin(k * Math.PI / 2) ** 2 }

/** Equal-power move from level a to level b, x from 0 to 1. Two of these running opposite ways always add up to the same loudness. */
export const fadeAt = (a: number, b: number, x: number) => { const s = Math.sin(clamp(x, 0, 1) * Math.PI / 2) ** 2; return Math.sqrt(a * a + (b * b - a * a) * s) }

/** One ringing part of a struck object: ratio to the pitch, loudness, seconds to die away (60 dB), slow beat in Hz. */
export type Partial3 = [ratio: number, amp: number, t60: number, beat?: number]
/** A struck bell or bar: every partial is a tone that only ever dies away. */
export function struck(sr: number, f0: number, parts: Partial3[], secs: number, attack = 0.002, rnd: Rnd = rng(1)): Float32Array {
  const n = Math.round(sr * secs), out = new Float32Array(n)
  for (const [ratio, amp, t60, beat = 0] of parts) for (const side of beat ? [-0.5, 0.5] : [0]) {
    const f = f0 * ratio + side * beat; if (f > sr * 0.45) continue
    const w = (2 * Math.PI * f) / sr, k = Math.exp(-6.9078 / (t60 * sr)), c = Math.cos(w) * k, s = Math.sin(w) * k, a = amp * (beat ? (side < 0 ? 0.7 : 0.3) : 1), ph = rnd() * 0.6
    let x = Math.cos(ph) * a, y = Math.sin(ph) * a; const end = Math.min(n, Math.round(t60 * sr * 1.4)) // by then it is 84 dB down
    for (let i = 0; i < end; i++) { out[i] += y; const q = x * c - y * s; y = x * s + y * c; x = q }
  }
  return edges(out, sr, attack, Math.min(0.25, secs * 0.3))
}
/** Smooth start and end, so nothing clicks. */
export function edges(d: Float32Array, sr: number, a: number, r: number): Float32Array {
  const A = Math.max(1, Math.round(a * sr)), R = Math.max(1, Math.round(r * sr)), n = d.length
  for (let i = 0; i < A && i < n; i++) d[i] *= Math.sin((i / A) * Math.PI / 2) ** 2
  for (let i = 0; i < R && i < n; i++) d[n - 1 - i] *= Math.sin((i / R) * Math.PI / 2) ** 2
  return d
}
export const peak = (d: Float32Array) => { let p = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v } return p }
export function toPeak(d: Float32Array, p: number): Float32Array { const k = p / (peak(d) || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return d }

/** pink: like rain or surf far away. brown: deeper, like a distant rumble. */
export function noise(kind: 'white' | 'pink' | 'brown', n: number, rnd: Rnd): Float32Array {
  const d = new Float32Array(n); let a = 0, b = 0, c = 0, e = 0
  for (let i = 0; i < n; i++) {
    const w = rnd() * 2 - 1
    if (kind === 'white') d[i] = w
    else if (kind === 'pink') { a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; d[i] = (a + b + c + w * 0.1848) * 0.22 }
    else { e = e * 0.996 + w * 0.06; d[i] = e }
  }
  return d
}
/** Sets the average loudness. */
export function toRms(d: Float32Array, r: number): Float32Array { let s = 0; for (const v of d) s += v * v; const k = r / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return d }
/** Turns a recording of n + f samples into a loop of n samples whose end flows into its start. */
export function loopable(d: Float32Array, f: number): Float32Array {
  const n = d.length - f, o = d.slice(0, n)
  for (let i = 0; i < f; i++) { const x = i / f; o[i] = d[i] * Math.sin(x * Math.PI / 2) + d[n + i] * Math.cos(x * Math.PI / 2) }
  return o
}

/** A filter that remembers. set() moves it while it runs. */
export function filter(type: 'low' | 'high' | 'band', sr: number, f: number, q = 0.7071) {
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0
  const set = (freq: number, Q = q) => {
    const w = (2 * Math.PI * clamp(freq, 10, sr * 0.47)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al
    if (type === 'low') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2 } else if (type === 'high') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2 } else { b0 = al / a0; b1 = 0; b2 = -b0 }
    a1 = (-2 * c) / a0; a2 = (1 - al) / a0
  }
  set(f)
  return { set, run(x: number) { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y } }
}
/** The buzz of a voice before the mouth shapes it. phase 0 to 1. */
export const glottis = (p: number) => (p < 0.6 ? 0.5 - 0.5 * Math.cos((p / 0.6) * Math.PI) : p < 0.82 ? Math.cos(((p - 0.6) / 0.22) * Math.PI / 2) : 0) - 0.42

/** A small, soft room: early taps, then a tail that gets darker as it fades. Two sides. */
export function room(sr: number, secs = 1.9, rnd: Rnd = rng(4)): [Float32Array, Float32Array] {
  const n = Math.round(sr * secs), side = () => {
    const d = new Float32Array(n); let y = 0, z = 0
    for (let i = 0; i < n; i++) { const t = i / sr, cut = 0.62 * Math.exp(-t * 2.1) + 0.06; y += (rnd() * 2 - 1 - y) * cut; z += (y - z) * 0.012; d[i] = (y - z) * Math.exp((-6.9 * t) / secs) * Math.min(1, t / 0.012) }
    for (const [ms, a] of [[13, 0.5], [23, 0.4], [37, 0.32], [53, 0.22]]) d[Math.round(sr * (ms + rnd() * 5) / 1000)] += a * 0.6
    edges(d, sr, 0.0005, 0.2); let e = 0; for (const v of d) e += v * v; const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k; return d
  }
  return [side(), side()]
}

/** How much to turn a recording up or down so that every stop sounds equally loud. Quiet passages are left out of the measurement. */
export function levelGain(ch: Float32Array[], sr: number, target = 0.1): number {
  const step = 5, block = Math.round(sr * 0.4), p: number[] = []; let top = 0
  for (let i = 0; i + block <= ch[0].length; i += block) { let s = 0, n = 0; for (const c of ch) for (let j = i; j < i + block; j += step) { const v = c[j]; s += v * v; n++; if (v > top) top = v; else if (-v > top) top = -v } p.push(s / n) }
  const loud = p.filter(x => x > 1e-6); if (!loud.length) return 1
  const m = loud.reduce((a, b) => a + b, 0) / loud.length, gate = loud.filter(x => x > m * 0.1), r = Math.sqrt(gate.reduce((a, b) => a + b, 0) / gate.length)
  return clamp(Math.min(target / r, 0.8 / (top || 1)), 0.1, 4)
}
/** The last safety net: exact up to 0.7, then a soft shoulder that can never pass 0.92. */
export function ceiling(points = 4097): Float32Array<ArrayBuffer> {
  const c = new Float32Array(points)
  for (let i = 0; i < points; i++) { const x = (i / (points - 1)) * 2 - 1, a = Math.abs(x); c[i] = a <= 0.7 ? x : Math.sign(x) * (0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22)) }
  return c
}
