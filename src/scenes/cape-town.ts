import type { SceneApi, SceneCode } from './types'
// Tap the players to bring in each part. The recording is split into six bands of sound, from the low strings to the bright brass.
const PARTS = ['cello', 'guitar', 'banjo', 'sax', 'trumpet', 'drum'], NAMES = ['The cello', 'The guitar', 'The banjo', 'The saxophone', 'The trumpet', 'The drum']
let a: SceneApi | null = null, on: boolean[] = [], beat = 0, done = false
const bring = (i: number) => { if (!a) return; on[i] = true; a.sound.layer(i, 1); a.sound.shot('chime', { pitch: 0.8 + i * 0.12, gain: 0.5 }); a.place.pulse(PARTS[i], 1); if (on.every(Boolean) && !done) { done = true; a.sound.shot('cheer'); a.place.fireworks.visible = true; const m = a.place.fireworks.material as unknown as { uniforms: { uAt: { value: { set(x: number, y: number, z: number, w: number): void } } } }; m.uniforms.uAt.value.set(0, 5.4, -10, 5); a.say('The whole band is playing.') } else a.say(`${NAMES[i]} joins in.`) }
export const scene: SceneCode = {
  start(api) { a = api; done = false; on = PARTS.map((_, i) => i < 2); PARTS.forEach((_, i) => api.sound.layer(i, on[i] ? 1 : 0.06)) },
  update(dt) { if (!a) return; beat -= dt; if (beat <= 0) { beat = 1; PARTS.forEach((p, i) => { if (on[i]) a!.place.pulse(p, 0.55) }) } },
  tap: id => { const i = PARTS.indexOf(id); if (i >= 0) bring(i) },
  tray: [{ id: 'band', label: 'Bring in a player', run() { const i = on.findIndex(x => !x); bring(i < 0 ? Math.floor(Math.random() * 6) : i) } }],
  stop() { if (a) { a.place.fireworks.visible = false; PARTS.forEach((_, i) => a!.sound.layer(i, 1)) } a = null },
}
