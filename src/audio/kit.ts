import { fadeAt, loopable, noise, rng, toRms, type Rnd } from './dsp'

/** A volume that moves with equal power, and can be sent elsewhere half way without a jump. */
export class Fader {
  node: GainNode; private a = 0; private b = 0; private t0 = 0; private len = 0
  constructor(private ctx: BaseAudioContext, to: AudioNode, level = 0) { this.node = ctx.createGain(); this.node.gain.value = this.a = this.b = level; this.node.connect(to) }
  at(t: number) { return this.len > 0 ? fadeAt(this.a, this.b, (t - this.t0) / this.len) : this.b }
  to(level: number, ms: number) {
    const now = this.ctx.currentTime, g = this.node.gain, n = 24; this.a = this.at(now); this.b = level; this.t0 = now; this.len = Math.max(0.02, ms / 1000)
    g.cancelScheduledValues(now); g.setValueAtTime(this.a, now); for (let i = 1; i <= n; i++) g.linearRampToValueAtTime(fadeAt(this.a, this.b, i / n), now + (this.len * i) / n)
  }
  get target() { return this.b }
  get end() { return this.t0 + this.len }
}

/** Shared by everything that makes a sound: finished waves are kept, so each is worked out once. */
export class Kit {
  private waves = new Map<string, AudioBuffer>()
  constructor(public ctx: BaseAudioContext, public verb: AudioNode, public rnd: Rnd = Math.random) {}
  has(key: string) { return this.waves.has(key) }
  buffer(d: Float32Array, sr = this.ctx.sampleRate) { const b = this.ctx.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b }
  wave(key: string, make: (sr: number) => Float32Array): AudioBuffer { let b = this.waves.get(key); if (!b) this.waves.set(key, (b = this.buffer(make(this.ctx.sampleRate)))); return b }
  keep(key: string, b: AudioBuffer) { this.waves.set(key, b); return b }
  /** Seven seconds of noise that loop without a seam. */
  hiss(kind: 'pink' | 'brown'): AudioBuffer {
    if (this.has(kind)) return this.waves.get(kind)!
    const sr = Math.round(this.ctx.sampleRate / 2) // nothing in surf or wind needs more, and it takes half the time to make
    return this.keep(kind, this.buffer(toRms(loopable(noise(kind, Math.round(sr * 7.5), rng(kind === 'pink' ? 3 : 6)), Math.round(sr * 0.5)), 0.2), sr))
  }
  gain(v: number, to: AudioNode) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g }
  pan(p: number, to: AudioNode): AudioNode { if (!this.ctx.createStereoPanner) return to; const n = this.ctx.createStereoPanner(); n.pan.value = p; n.connect(to); return n }
  filter(type: BiquadFilterType, f: number, q: number, to: AudioNode) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }
  /** Plays a wave once. */
  play(b: AudioBuffer, at: number, vol: number, to: AudioNode, rate = 1) { const s = this.ctx.createBufferSource(), g = this.gain(vol, to); s.buffer = b; s.playbackRate.value = rate; s.connect(g); s.onended = () => g.disconnect(); s.start(Math.max(at, this.ctx.currentTime)); return s }
  loop(b: AudioBuffer, to: AudioNode, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(this.ctx.currentTime, this.rnd() * b.duration); return s }
}
