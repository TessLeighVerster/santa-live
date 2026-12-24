import { DEPART, HOME } from './clock'
import BELOW from '../data/below.json'
import MIDNIGHTS from '../data/midnights.json'
/** What is under him: [seconds after he leaves, province or state or null, minutes east of UTC there], each until the next. Made by scripts/provinces.mjs. */
const ROWS = BELOW as unknown as [number, string | null, number][]
const TURNS = (MIDNIGHTS as unknown as [string, string][]).map(([iso, places]) => ({ t: Date.parse(iso), places }))
const row = (ms: number) => { const s = (Math.max(DEPART, Math.min(HOME, ms)) - DEPART) / 1000; let a = 0, b = ROWS.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (ROWS[m][0] <= s) a = m; else b = m - 1 } return ROWS[a] }
/** The province or state below him, or null at sea and where the country's name says enough. The country is overAt() in ./over. */
export const stateAt = (ms: number): string | null => row(ms)[1]
/** Minutes east of UTC on the clocks below him: the place's own time zone, or at sea the one that ships keep. */
export const offsetBelow = (ms: number): number => row(ms)[2]
/** The time on the clocks below him, such as "23:58". */
export const clockBelow = (ms: number): string => new Date(ms + offsetBelow(ms) * 60_000).toISOString().slice(11, 16)
export interface Midnight { t: number; places: string }
/** The latest part of the world to reach midnight, when 25 December began there: "It has just turned midnight in " + places. Null before the first. */
export const midnightAt = (ms: number): Midnight | null => TURNS.filter(m => m.t <= ms).pop() ?? null
/** The next part of the world to reach it. Null after the last. */
export const nextMidnight = (ms: number): Midnight | null => TURNS.find(m => m.t > ms) ?? null
