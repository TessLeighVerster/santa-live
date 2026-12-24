import { DEPART, HOME } from './clock'
import DATA from '../data/over.json'
/** What is under him: [seconds after he leaves, name], each until the next. Made by scripts/overflights.mjs from Natural Earth. */
const OVER = DATA as unknown as [number, string][]
const find = (ms: number) => { const s = (ms - DEPART) / 1000; let a = 0, b = OVER.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (OVER[m][0] <= s) a = m; else b = m - 1 } return a }
export const overAt = (ms: number) => OVER[find(Math.max(DEPART, Math.min(HOME, ms)))][1]
/** The next country or sea on his way, and when he gets there. */
export const overNext = (ms: number): { name: string; t: number } | null => { const n = OVER[find(ms) + 1]; return n ? { name: n[1], t: DEPART + n[0] * 1000 } : null }
