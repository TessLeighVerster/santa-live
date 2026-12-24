/** Sounds of a place at night, made from noise and plain tones: surf, wind, insects, far voices. Never music. */
import stops from '../data/stops.json'
import type { Kit } from './kit'
import { chirp, coqui, crackle, croak, drip, murmur, towerBell, tweet } from './waves'
export type Kind = 'sea' | 'wind' | 'crickets' | 'frogs' | 'bells' | 'crowd' | 'birds' | 'water' | 'fire' | 'snow-hush' | 'traffic'
/** What is heard at each stop, from the small file the page already has for its facts. */
export const AMBIENCE = Object.fromEntries(Object.entries(stops as unknown as Record<string, { ambience?: Kind[] }>).map(([id, s]) => [id, s.ambience ?? []])) as Record<string, Kind[]>

/** Sets events going up to a moment a little ahead of now. */
export type Tick = (now: number, until: number) => void
/** One running ambience: tick() adds what comes next, stop() ends the endless parts. */
export interface Bed { tick: Tick; stop(): void }
const between = (k: Kit, a: number, b: number) => a + k.rnd() * (b - a)
/** Calls fn again and again with a random pause between two limits. */
const often = (k: Kit, a: number, b: number, fn: (t: number) => void, first = k.rnd() * a): Tick => { let at = -1; return (now, until) => { if (at < 0) at = now + first; if (at < now - 1) at = now; while (at < until) { fn(at); at += between(k, a, b) } } }

const making = new WeakMap<Kit, Generator<void, Float32Array>>()
/** The far voices, worked out one speaker at a time over a dozen calls. Null until they are ready. */
export function voices(k: Kit): AudioBuffer | null {
  if (k.has('murmur')) return k.wave('murmur', () => new Float32Array(1))
  let g = making.get(k); if (!g) making.set(k, (g = murmur())); const r = g.next(); return r.done ? k.keep('murmur', k.buffer(r.value, 16000)) : null
}

const beds: Record<Kind, (k: Kit, out: AudioNode, wet: AudioNode, id: string) => { ticks?: Tick[]; loops?: AudioBufferSourceNode[] }> = {
  sea(k, out) { // a low, steady body, and waves that run up the sand and draw back
    const loops: AudioBufferSourceNode[] = [], ticks: Tick[] = []; loops.push(k.loop(k.hiss('brown'), k.filter('lowpass', 420, 0, k.gain(0.16, out)), 0.9))
    for (const side of [-0.45, 0.5]) {
      const g = k.gain(0.05, k.pan(side, out)), f = k.filter('lowpass', 700, 0, g); loops.push(k.loop(k.hiss('pink'), k.filter('highpass', 180, 0, f), 0.95 + k.rnd() * 0.1))
      ticks.push(often(k, 7, 11.5, t => { const h = between(k, 0.3, 0.62), up = between(k, 1.0, 1.5); g.gain.setTargetAtTime(h, t, up * 0.6); f.frequency.setTargetAtTime(2600, t, up); g.gain.setTargetAtTime(0.05, t + up * 2.1, 1.5); f.frequency.setTargetAtTime(650, t + up * 2.1, 1.1) }, side > 0 ? 3.5 : 0.4))
    }
    return { loops, ticks }
  },
  wind(k, out) { // two bands that wander on their own
    const loops: AudioBufferSourceNode[] = [], ticks: Tick[] = []
    for (const [f0, q, side, v] of [[300, 1.5, -0.35, 0.75], [560, 5, 0.4, 0.42], [190, 0.6, 0, 0.6]]) { const g = k.gain(v * 0.5, k.pan(side, out)), f = k.filter('bandpass', f0, q, g); loops.push(k.loop(k.hiss('pink'), f)); ticks.push(often(k, 2.4, 5.5, t => { const x = k.rnd(); f.frequency.setTargetAtTime(f0 * (0.75 + x * 0.75), t, 1.6); g.gain.setTargetAtTime(v * (0.25 + x * 0.85), t, 1.4) })) }
    return { loops, ticks }
  },
  crickets(k, out) {
    const ticks = [[4150, 3, -0.6, 0.5, 0.62], [4480, 4, 0.55, 0.36, 0.78], [3820, 3, 0.1, 0.2, 0.7]].map(([f, n, side, v, gap], i): Tick => {
      const to = k.pan(side, out), wave = () => k.wave(`chirp${i}`, sr => chirp(sr, f, n)); let rest = 0
      return often(k, gap * 0.97, gap * 1.05, t => { if (rest > 0) { rest--; return } if (k.rnd() < 0.05) rest = 2 + Math.floor(k.rnd() * 5); k.play(wave(), t, v * (0.75 + k.rnd() * 0.25), to, 0.995 + k.rnd() * 0.01) }, i * 0.23)
    }); return { ticks }
  },
  frogs(k, out, wet, id) {
    if (id === 'san-juan') return { ticks: [[1, -0.5, 0.36, 1.7], [1.07, 0.45, 0.22, 2.1], [0.94, 0.1, 0.13, 2.6]].map(([p, side, v, gap], i) => { const to = k.pan(side, out); return often(k, gap * 0.8, gap * 1.5, t => { const w = k.wave(`coqui${i}`, sr => coqui(sr, p)); k.play(w, t, v, to); k.play(w, t, v * 0.3, wet) }, i * 0.6) }) }
    return { ticks: [[430, -0.5, 0.8], [520, 0.5, 0.55], [365, 0, 0.45]].map(([f, side, v], i) => { const to = k.pan(side, out); return often(k, 2.2, 6, t => k.play(k.wave(`croak${i}`, sr => croak(sr, f)), t, v * (0.6 + k.rnd() * 0.4), to, 0.97 + k.rnd() * 0.06), i * 1.3) }) }
  },
  bells(k, out, wet) { // a church tower across the town: a few slow strokes, then a long quiet
    let left = 0; const far = k.pan(-0.25, out), F = [262, 330, 392]
    return { ticks: [often(k, 1.9, 2.9, t => { if (left <= -5) left = 3 + Math.floor(k.rnd() * 5); if (left-- > 0) { const f = F[Math.floor(k.rnd() * 3)], w = k.wave(`tower${f}`, sr => towerBell(sr, f)), v = 0.55 + k.rnd() * 0.35; k.play(w, t, v, far); k.play(w, t + 0.05, v * 0.55, wet) } }, 1.2)] }
  },
  crowd(k, out) { // far, friendly voices with no words
    const loops: AudioBufferSourceNode[] = [], a = k.gain(0, k.pan(-0.4, out)), b = k.gain(0, k.pan(0.45, out)); let on = false
    return { loops, ticks: [now => { if (on) return; const w = voices(k); if (!w) return; on = true; loops.push(k.loop(w, a), k.loop(w, b, 0.93)); a.gain.setTargetAtTime(0.8, now, 0.5); b.gain.setTargetAtTime(0.7, now, 0.5) }] }
  },
  birds(k, out, wet) { return { ticks: [-0.6, 0.55].map((side, i) => { const to = k.pan(side, out); return often(k, 3.5, 9, t => { const s = Math.floor(k.rnd() * 5), w = k.wave(`tweet${s}`, sr => tweet(sr, s)); k.play(w, t, 0.4 + k.rnd() * 0.3, to); k.play(w, t, 0.12, wet) }, 1 + i * 2) }) } },
  water(k, out) { // small water against stone or wood
    const g = k.gain(0.4, out), drops = [k.pan(-0.4, out), k.pan(0.4, out)]
    return { loops: [k.loop(k.hiss('pink'), k.filter('bandpass', 620, 0.7, g))], ticks: [often(k, 0.5, 1.7, t => { g.gain.setTargetAtTime(between(k, 0.2, 0.62), t, 0.22) }), often(k, 0.07, 0.55, t => k.play(k.wave('drip', sr => drip(sr, 520)), t, 0.08 + k.rnd() * 0.24, drops[k.rnd() < 0.5 ? 0 : 1], 0.6 + k.rnd() * 1.3))] }
  },
  fire(k, out) {
    const g = k.gain(0.28, out), sides = [k.pan(-0.3, out), k.pan(0.3, out)]
    return { loops: [k.loop(k.hiss('brown'), k.filter('lowpass', 300, 0, g))], ticks: [often(k, 0.3, 1.1, t => { g.gain.setTargetAtTime(between(k, 0.16, 0.4), t, 0.2) }), often(k, 0.03, 0.42, t => { const s = Math.floor(k.rnd() * 6); k.play(k.wave(`crackle${s}`, sr => crackle(sr, s)), t, 0.1 + 0.75 * k.rnd() ** 3, sides[k.rnd() < 0.5 ? 0 : 1], 0.8 + k.rnd() * 0.5) })] }
  },
  'snow-hush'(k, out) { const g = k.gain(0.5, out); return { loops: [k.loop(k.hiss('pink'), k.filter('lowpass', 480, 0, g), 0.8)], ticks: [often(k, 4, 8, t => { g.gain.setTargetAtTime(between(k, 0.3, 0.7), t, 2.2) })] } },
  traffic(k, out) { // a city some streets away, now and then a car
    const loops = [k.loop(k.hiss('brown'), k.filter('lowpass', 230, 0, k.gain(0.2, out)))]
    return { loops, ticks: [often(k, 4.5, 10, t => {
      const c = k.ctx, len = between(k, 4.5, 7), p = c.createStereoPanner?.(), g = c.createGain(), to = p ?? g; if (p) { const d = k.rnd() < 0.5 ? -1 : 1; p.pan.setValueAtTime(-0.8 * d, t); p.pan.linearRampToValueAtTime(0.8 * d, t + len); g.connect(p) } to.connect(out)
      const f = k.filter('lowpass', 900, 0, g), s = k.ctx.createBufferSource(); f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1050, t + len * 0.45); f.frequency.linearRampToValueAtTime(330, t + len); g.gain.setValueAtTime(0, t); const v = between(k, 0.25, 0.5); for (let i = 1; i <= 16; i++) g.gain.linearRampToValueAtTime(v * Math.sin((i / 16) * Math.PI) ** 2, t + (len * i) / 16)
      s.buffer = k.hiss('pink'); s.loop = true; s.connect(f); s.start(t, k.rnd() * 7); s.stop(t + len + 0.05); s.onended = () => to.disconnect()
    })] }
  },
}
/** Brings every kind to its place in the background: steady sounds near -34 dB, small high ones lower. Set by measuring each one. */
const LEVEL: Record<Kind, number> = { sea: 0.53, wind: 0.5, crickets: 0.45, frogs: 0.45, bells: 0.7, crowd: 0.46, birds: 0.35, water: 0.45, fire: 0.4, 'snow-hush': 0.15, traffic: 0.37 }
export function bed(k: Kit, kind: Kind, to: AudioNode, wet: AudioNode, id: string, vol = 1): Bed {
  const v = (LEVEL[kind] ?? 0) * vol, g = k.gain(v, to), w = k.gain(v, wet), b = beds[kind]?.(k, g, w, id) ?? {}
  return { tick(now, until) { for (const t of b.ticks ?? []) t(now, until) }, stop() { for (const s of b.loops ?? []) s.stop(); g.disconnect(); w.disconnect() } }
}
