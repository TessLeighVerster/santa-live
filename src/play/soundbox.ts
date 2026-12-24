import type { SceneApi, Shot } from '../scenes/types'
type Real = { on: boolean; toggle(): Promise<void>; scene(id: string | null, ms?: number): void; shot(n: Shot, o?: { pitch?: number; gain?: number }): void; layer(i: number, a: number): void }
const files = import.meta.glob('../audio/sound.ts')
/** Sound stays off, and no recording is downloaded, until somebody asks for it. The small starter is fetched ahead, because iPhones only allow sound that begins inside the tap itself. */
export class SoundBox {
  private real: Real | null = null; private where: string | null = null; private layers: number[] = [1, 1, 1, 1, 1, 1]; onchange?: () => void; private make: ((base: string) => Real) | null = null
  constructor() { void this.fetch().catch(() => {}) }
  private async fetch() { const load = files['../audio/sound.ts']; if (load && !this.make) this.make = ((await load()) as { createSound(base: string): Real }).createSound; return this.make }
  get on() { return this.real?.on ?? false }
  async toggle() { if (!this.real) { const make = this.make ?? (await this.fetch()); if (!make) return; this.real ??= make(import.meta.env.BASE_URL); this.real.scene(this.where) } await this.real.toggle(); this.real.scene(this.where); this.layers.forEach((a, i) => this.real!.layer(i, a)); this.onchange?.() }
  scene(id: string | null) { if (id !== this.where) { this.where = id; this.layers = [1, 1, 1, 1, 1, 1]; this.real?.scene(id); this.layers.forEach((a, i) => this.real?.layer(i, a)) } }
  api: SceneApi['sound'] = (() => { const me = this; return { get on() { return me.on }, shot(n: Shot, o?: { pitch?: number; gain?: number }) { if (me.on) me.real!.shot(n, o) }, layer(i: number, a: number) { me.layers[i] = a; me.real?.layer(i, a) } } })()
}
