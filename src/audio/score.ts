/**
 * Our own tune for the flight: "Sleigh over snow". Written for this site, in D with a raised fourth, in twelve quick steps to the bar like hooves.
 * bar(n) gives the notes of bar n. It is pure, and n may run for ever: the 40-bar form (a little over two minutes) comes back each time
 * with another accompaniment, other ornaments and other instruments, so no two rounds are the same.
 */
import { rng } from './dsp'
export const BEAT = 60 / 74, STEP = BEAT / 3, BAR = BEAT * 4
export type Voice = 'lead' | 'bell' | 'arpL' | 'arpR' | 'pad' | 'bass' | 'jingle'
/** t and dur in seconds from the start of the bar; vel 0 to 1. For jingle, midi is the number of the shake to use. */
export interface Note { v: Voice; t: number; dur: number; midi: number; vel: number }
type N = [step: number, len: number, midi: number]

// pad voicings, bass first
const C = {
  D: [38, 57, 61, 64, 66], ED: [38, 56, 59, 64, 68], Bm: [47, 54, 57, 61, 66], Bd: [47, 54, 57, 62, 66], G: [43, 54, 59, 62, 66], Em: [40, 55, 59, 62, 64], As: [45, 55, 59, 62, 64], Fm: [42, 52, 57, 61, 64],
  DF: [42, 57, 62, 64, 69], Cm: [36, 55, 59, 62, 64], GB: [47, 55, 59, 62, 67], Gm: [46, 55, 58, 62, 64], A: [45, 57, 61, 64, 71], GmD: [38, 55, 58, 62, 64],
} as const
type Ch = keyof typeof C
interface Bar { ch: Ch[]; tune: N[] }
const A1: Bar[] = [
  { ch: ['D'], tune: [[0, 4, 78], [4, 2, 81], [6, 6, 76]] }, { ch: ['ED'], tune: [[3, 3, 80], [6, 2, 78], [8, 4, 71]] },
  { ch: ['Bm'], tune: [[0, 3, 73], [3, 1, 74], [4, 2, 78], [6, 6, 85]] }, { ch: ['G'], tune: [[0, 3, 83], [3, 2, 81], [5, 6, 78]] },
  { ch: ['Em'], tune: [[3, 2, 79], [5, 1, 78], [6, 3, 76], [9, 3, 71]] }, { ch: ['As'], tune: [[0, 3, 74], [3, 3, 76], [6, 6, 83]] },
  { ch: ['Fm'], tune: [[0, 4, 81], [4, 2, 76], [6, 6, 73]] }, { ch: ['G', 'A'], tune: [[2, 3, 71], [5, 1, 74], [6, 5, 76]] },
]
const A2: Bar[] = [
  ...A1.slice(0, 4),
  { ch: ['Em'], tune: [[0, 3, 79], [3, 3, 83], [6, 4, 81], [10, 2, 78]] }, { ch: ['As'], tune: [[0, 6, 76], [6, 3, 74], [9, 3, 71]] },
  { ch: ['G'], tune: [[0, 3, 71], [3, 3, 74], [6, 6, 81]] }, { ch: ['D'], tune: [[0, 2, 80], [2, 9, 78]] },
]
const B: Bar[] = [
  { ch: ['Bd'], tune: [[0, 3, 74], [3, 3, 73], [6, 5, 69]] }, { ch: ['Fm'], tune: [[0, 3, 69], [3, 3, 73], [6, 5, 76]] },
  { ch: ['G'], tune: [[0, 3, 78], [3, 3, 76], [6, 5, 74]] }, { ch: ['DF'], tune: [[0, 2, 76], [2, 4, 74], [6, 5, 69]] },
  { ch: ['Cm'], tune: [[0, 3, 71], [3, 3, 74], [6, 6, 79]] }, { ch: ['GB'], tune: [[0, 2, 78], [2, 4, 74], [6, 5, 71]] },
  { ch: ['Gm'], tune: [[0, 3, 70], [3, 3, 74], [6, 6, 76]] }, { ch: ['As', 'A'], tune: [[0, 6, 74], [6, 5, 73]] },
]
const REST: Bar[] = [{ ch: ['D'], tune: [[6, 6, 88]] }, { ch: ['GmD'], tune: [[0, 6, 82], [6, 6, 86]] }, { ch: ['D'], tune: [[3, 8, 81]] }, { ch: ['As', 'A'], tune: [[0, 6, 83], [6, 5, 85]] }]
type Part = 'intro' | 'a1' | 'a2' | 'b' | 'a3' | 'rest'
const FORM: [Part, Bar[]][] = [['intro', REST], ['a1', A1], ['a2', A2], ['b', B], ['a3', A2], ['rest', REST]]
const FLAT = FORM.flatMap(([part, bars]) => bars.map((b, i) => ({ part, b, i })))
export const BARS = FLAT.length
/** Bars at which the tune may be picked up again after a pause. */
export const DOORS = FLAT.flatMap((f, n) => (f.i === 0 ? [n] : []))
export const nextDoor = (n: number) => { const r = ((n % BARS) + BARS) % BARS, d = DOORS.find(x => x >= r); return n - r + (d ?? BARS) }

const FIGURES = [[0, 2, 1, 3, 2, 4, 3, 1], [0, 1, 2, 3, 4, 3, 2, 1], [2, 0, 3, 1, 4, 2, 3, 0], [4, 3, 2, 3, 1, 2, 0, 2]], SPOTS = [[0, 2, 3, 5, 6, 8, 9, 11], [0, 3, 5, 6, 9, 11], [2, 3, 5, 8, 9, 11], [0, 2, 5, 6, 8, 11]]
/** The next note up in the scale of D with a raised fourth, for ornaments. */
const above = (m: number) => { let k = m + 1; while (![2, 4, 6, 8, 9, 11, 1].includes(k % 12)) k++; return k }

export function bar(n: number): Note[] {
  const pos = ((n % BARS) + BARS) % BARS, round = Math.floor(n / BARS), { part, b, i } = FLAT[pos], r = rng(n * 7919 + 31), form = rng(round * 101 + 7), out: Note[] = []
  const style = Array.from({ length: 6 }, () => form()) // the choices for this whole round
  const add = (v: Voice, step: number, len: number, midi: number, vel: number, loose = 0.012) => out.push({ v, t: Math.max(0, step * STEP + (r() - 0.5) * 2 * loose), dur: len * STEP, midi, vel: vel * (0.9 + r() * 0.2) })
  const quiet = part === 'intro' || part === 'rest', silent = part === 'a2' && round % 3 === 1 // in some rounds the second verse is left to the accompaniment
  // the tune
  const high = part === 'a3' || (part === 'b' && style[0] > 0.6), bells = quiet || part === 'a3' || (part === 'a1' && style[1] > 0.55)
  if (!silent) for (const [s, len, m] of b.tune) {
    const loud = quiet ? 0.42 : s === 0 || s === 6 ? 0.62 : 0.52
    if (part === 'a3' || (part === 'b' && high)) { add('lead', s, len, m, loud * 0.9); if (len >= 3) add('bell', s, len, m + (m < 81 ? 12 : 0), loud * 0.4) }
    else add(bells ? 'bell' : 'lead', s, len, m, loud * (bells ? 0.8 : 1))
    if (!quiet && round + (part === 'a1' ? 0 : 1) > 0 && len >= 4 && s > 0 && r() < 0.24) add('lead', s - 0.34, 0.4, above(m), loud * 0.34, 0.004)
  }
  // a far bell answers at the end of a phrase
  if (!quiet && (i % 4 === 3 || silent) && r() < 0.85) { const c = C[b.ch[b.ch.length - 1]], up = c[2 + Math.floor(r() * 3)] + 24; add('bell', 8, 3, up, 0.2); if (r() < 0.6) add('bell', 10, 2, c[3] + 24, 0.15) }
  // rolling accompaniment, another figure every two bars
  const pick = Math.floor(rng(round * 53 + Math.floor(pos / 2) * 17 + 3)() * 16), fig = FIGURES[pick % 4], spots = SPOTS[(pick >> 2) % 4], soft = quiet ? 0.2 : silent ? 0.32 : 0.23
  spots.forEach((s, j) => { const c = C[b.ch[s >= 6 && b.ch.length > 1 ? 1 : 0]], m = c[1 + (fig[j] % 4)] + (fig[j] === 4 ? 24 : 12); if (r() > (quiet ? 0.28 : 0.07)) add(j % 2 ? 'arpR' : 'arpL', s, 2, m, soft * (s % 3 === 0 ? 1.1 : 0.82)) })
  // warm pad and a soft low note
  b.ch.forEach((ch, j) => { const c = C[ch], len = 12 / b.ch.length; for (const m of c.slice(1)) out.push({ v: 'pad', t: j * len * STEP, dur: len * STEP, midi: m, vel: quiet ? 0.5 : 0.42 }); add('bass', j * len, len, c[0] < 40 ? c[0] + 12 : c[0], quiet ? 0.34 : 0.42, 0) })
  // sleigh bells: DUM, da-da DUM, the gallop. Brushed, never struck hard, and resting in the quiet bars.
  for (let q = 0; q < 4; q++) {
    const k = quiet ? 0.34 + 0.1 * i : 0.62 + (part === 'b' ? -0.16 : 0)
    add('jingle', q * 3, 1, Math.floor(r() * 6), k * (q === 0 ? 1 : q === 2 ? 0.84 : 0.66), 0.006)
    if (!quiet || q % 2) add('jingle', q * 3 + 2, 1, Math.floor(r() * 6), k * 0.4, 0.008)
    if (q % 2 === 1 && !quiet) add('jingle', q * 3 + 1, 1, Math.floor(r() * 6), k * 0.28, 0.008)
  }
  return out.sort((x, y) => x.t - y.t)
}
/** The tune alone, as written, for checking. */
export const tune = () => FLAT.map(f => f.b.tune.map(x => x[2]))
