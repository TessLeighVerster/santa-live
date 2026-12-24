/**
 * Sound, off until somebody asks for it. This file is the small part that is always there; the machine itself (engine.ts), the recordings
 * and the AudioContext are only fetched or made inside the first toggle().
 */
import type { Shot } from '../scenes/types'
import type { Engine } from './engine'

export interface Sound {
  on: boolean
  /** Call it straight from a tap or key press, or phones will stay silent. */
  toggle(): Promise<void>
  /** A stop's id, or null while flying. May be called at any time, also while sound is off. */
  scene(id: string | null, ms?: number): void
  shot(name: Shot, o?: { pitch?: number; gain?: number }): void
  /** Part i (0 lowest to 5 highest) of the stop's recording, 0 to 1. All parts go back to 1 when Santa leaves a stop. */
  layer(i: number, amount: number): void
  /** Quiet for a while, without changing the visitor's choice. */
  mute(b: boolean): void
  onchange?: () => void
}
interface Run { ctx: AudioContext; engine: Engine | null; timer: number }
type Win = typeof globalThis & { webkitAudioContext?: typeof AudioContext }

export function createSound(base: string): Sound {
  const layers = [1, 1, 1, 1, 1, 1]; let here: string | null = null, run: Run | null = null, muted = false, listening = false
  const level = () => (muted || document.hidden ? 0 : 1)
  // iPhones: play even when the ring switch is set to silent, because the visitor has just asked for sound
  const session = (type: string) => { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; try { if (s) s.type = type } catch { /* not supported */ } }
  const wake = () => { if (run && !document.hidden && run.ctx.state !== 'running') void run.ctx.resume().catch(() => {}) }
  function listen() {
    if (listening) return; listening = true
    document.addEventListener('visibilitychange', () => { const r = run; if (!r) return; r.engine?.level(level(), document.hidden ? 60 : 600); if (document.hidden) setTimeout(() => { if (document.hidden && run === r) void r.ctx.suspend().catch(() => {}) }, 90); else wake() })
    for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { capture: true, passive: true }) // after a phone call or an alarm, the next tap brings it back
  }
  function off() { const r = run; run = null; api.on = false; session('auto'); if (r) { clearInterval(r.timer); r.engine?.level(0, 400); setTimeout(() => void r.ctx.close().catch(() => {}), r.engine ? 480 : 0) } api.onchange?.() }
  const api: Sound = {
    on: false,
    async toggle() {
      if (run) return off()
      const AC = globalThis.AudioContext ?? (globalThis as Win).webkitAudioContext; if (!AC) return
      let ctx: AudioContext; try { ctx = new AC({ latencyHint: 'balanced' }) } catch { return }
      const me: Run = (run = { ctx, engine: null, timer: 0 }); api.on = true; session('playback'); listen()
      // these two lines have to run inside the tap itself
      void ctx.resume().catch(() => {}); try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0) } catch { /* nothing to unlock */ }
      api.onchange?.()
      try {
        const { Engine } = await import('./engine'); if (run !== me) return
        const e = new Engine(ctx, base, layers); await e.ready(); if (run !== me) return
        me.engine = e; if (!level()) e.level(0, 0); e.scene(here, 1400); e.tick(); me.timer = window.setInterval(() => { if (ctx.state === 'running') e.tick() }, 140)
      } catch (err) { console.warn('Sound could not start', err); if (run === me) off() }
    },
    scene(id, ms = 2000) { if (id === here) return; if (here !== null) layers.fill(1); here = id; run?.engine?.scene(id, ms) },
    layer(i, amount) { if (!(i in layers)) return; layers[i] = Math.max(0, Math.min(1, amount || 0)); run?.engine?.layer(i) },
    shot(name, o) { if (api.on && !muted && !document.hidden) run?.engine?.shot(name, o) },
    mute(b) { muted = b; run?.engine?.level(level(), 250) },
  }
  return api
}
