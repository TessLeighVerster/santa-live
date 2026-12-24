export type Tier = 'low' | 'medium' | 'high'
export interface Quality { tier: Tier; dpr: number; samples: number; post: boolean; levels: number; tiles: number; puffs: number; detail: number }
export const TIERS: Record<Tier, Quality> = {
  low: { tier: 'low', dpr: 1, samples: 0, post: false, levels: 0, tiles: 0, puffs: 10, detail: 0.8 },
  medium: { tier: 'medium', dpr: 1.5, samples: 2, post: true, levels: 5, tiles: 2, puffs: 22, detail: 1 },
  high: { tier: 'high', dpr: 2, samples: 4, post: true, levels: 6, tiles: 4, puffs: 34, detail: 1 },
}
export function firstGuess(): Tier {
  const q = new URLSearchParams(location.search).get('q'); if (q === 'low' || q === 'medium' || q === 'high') return q
  const n = navigator as Navigator & { deviceMemory?: number }, small = Math.min(screen.width, screen.height) < 700
  if ((n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency ?? 8) <= 3) return 'low'
  return small ? 'medium' : (n.hardwareConcurrency ?? 8) >= 8 ? 'high' : 'medium'
}
/** Middle frame time of the first 60 frames decides whether to step down. */
export function judge(times: number[], now: Tier): Tier {
  const s = [...times].sort((a, b) => a - b), mid = s[Math.floor(s.length / 2)]
  if (mid > 45) return 'low'
  if (mid > 27) return now === 'high' ? 'medium' : 'low'
  return now
}
