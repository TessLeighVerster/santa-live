import type { Place } from '../world/place'
import type { Team } from '../world/team'
export type Shot = 'bells' | 'hoho' | 'pop' | 'crunch' | 'splat' | 'whoosh' | 'horn' | 'chime' | 'cheer' | 'sneeze' | 'light' | 'crack' | 'snore'
/** What a scene's own code may use. */
export interface SceneApi {
  place: Place; team: Team; calm: boolean
  /** One-off sounds (silent while sound is off) and the layers of the stop's recording: layer(i, 0..1), i = 0 lowest to 5 highest. */
  sound: { on: boolean; shot(name: Shot, o?: { pitch?: number; gain?: number }): void; layer(i: number, amount: number): void }
  /** Reads a short line to screen readers and shows it for three seconds. */
  say(text: string): void
}
/** Optional code for one stop: src/scenes/<id>.ts exports `scene: SceneCode`. Loaded only at that stop. */
export interface SceneCode {
  start?(a: SceneApi): void | Promise<void>
  /** dt and t in seconds, ms since Santa arrived. */
  update?(dt: number, t: number, ms: number): void
  /** A hot spot from meta.hot was tapped, clicked, or chosen by keyboard. */
  tap?(id: string): void
  /** Buttons for the tray, at most two. The same actions as tapping, for keyboard and screen readers. */
  tray?: { id: string; label: string; run(): void; /** SVG path data, 24 x 24, drawn as a line. */ icon?: string }[]
  stop?(): void
}
