/** The sound machine. Loaded and built only after the visitor asks for sound. Works the same on a live or an offline context. */
import type { Shot } from '../scenes/types'
import { AMBIENCE, bed, voices, type Bed, type Kind } from './ambience'
import { ambienceFor, recordingFor, takesOf } from './credits'
import { ceiling, clamp, fadeAt, levelGain, room, type Rnd } from './dsp'
import { Fader, Kit } from './kit'
import { bar, BAR, nextDoor, type Note, type Voice } from './score'
import { celesta, finish, handbell, jingle, shotRate, SHOTS, shotSteps } from './waves'

/** Where the six bands of a recording meet, in Hz. Band 0 and 1 together are still easy to hear on a phone. */
export const SPLITS = [300, 650, 1200, 2200, 4200]
const AHEAD = 1.1, SOFT = 0.5, THEME = 1.4, LOOP_IN = 0.5, LOOP_OUT = 3, LOOP_REST = 0.7
/** The limiter turns quiet sounds up by a fixed 1.465; this takes that back out. */
const TRIM = 1 / 1.465
const wait = () => new Promise<void>(r => setTimeout(r))
/** Null when it is missing or cannot be read: then our own sound is used instead. */
async function load(ctx: BaseAudioContext, url: string, signal?: AbortSignal): Promise<AudioBuffer | null> { try { const r = await fetch(url, { signal }); if (!r.ok) return null; return await ctx.decodeAudioData(await r.arrayBuffer()) } catch { return null } }

/** Plays the tune, one bar at a time, a little ahead of the clock. */
class Theme {
  /** tail is the way to the reverb; it follows the same fades as the tune. */
  out: Fader; private tail: Fader; private hoofs: Fader; private to: Record<Voice, AudioNode>; private n = 0; private at = 0
  constructor(private k: Kit, sum: AudioNode) {
    this.out = new Fader(k.ctx, sum); this.tail = new Fader(k.ctx, k.verb); const o = this.out.node, room = this.tail.node
    const part = (v: number, side: number, wet: number) => { const g = k.gain(v, k.pan(side, o)); g.connect(k.gain(wet, room)); return g }
    this.hoofs = new Fader(k.ctx, part(0.44, 0.05, 0.14), 1); const pads = k.gain(0.042, k.filter('lowpass', 950, -2, o)); pads.connect(k.filter('lowpass', 950, -2, k.gain(0.5, room)))
    this.to = { lead: part(0.3, -0.08, 0.55), bell: part(0.34, 0.16, 0.8), arpL: part(0.3, -0.5, 0.5), arpR: part(0.3, 0.5, 0.5), pad: pads, bass: k.gain(0.09, o), jingle: this.hoofs.node }
  }
  /** soft: Santa has landed, so no hooves. */
  level(v: number, ms: number, soft: boolean) { this.out.to(v, ms); this.tail.to(v, ms); this.hoofs.to(soft ? 0 : 1, ms) }
  private wave(n: Note): [AudioBuffer, number] {
    if (n.v === 'jingle') return [this.k.wave(`jingle${n.midi}`, sr => jingle(sr, n.midi)), 1]
    const m = n.midi - (n.midi % 2), bell = n.v === 'bell'; return [this.k.wave((bell ? 'b' : 'c') + m, sr => (bell ? handbell : celesta)(sr, m)), n.midi === m ? 1 : 1.0594631]
  }
  private tone(n: Note, t: number) {
    const c = this.k.ctx, g = c.createGain(), pad = n.v === 'pad', f = 440 * 2 ** ((n.midi - 69) / 12), up = pad ? 0.9 : 0.06, down = pad ? 1.5 : 0.5, end = t + n.dur; g.connect(this.to[n.v])
    g.gain.setValueAtTime(0, t); for (let i = 1; i <= 6; i++) g.gain.linearRampToValueAtTime(n.vel * fadeAt(0, 1, i / 6), t + (up * i) / 6); g.gain.setValueAtTime(n.vel, Math.max(t + up, end - 0.05)); g.gain.setTargetAtTime(0, Math.max(t + up, end - 0.05), down / 4)
    const strings: [cents: number, loud: number][] = pad ? [[0, 1], [2 + this.k.rnd() * 4, 0.42]] : [[0, 1]] // the second a hair apart and softer: warmth without a throb
    strings.forEach(([cents, loud], i) => { const o = c.createOscillator(); o.type = pad ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = cents; o.connect(loud < 1 ? this.k.gain(loud, g) : g); o.start(t); o.stop(end + down * 1.6); if (!i) o.onended = () => g.disconnect() })
  }
  /** Works out one sound that will be needed soon. Returns false when there is nothing left to do. */
  warm(bars = 4) { for (let i = 0; i < bars; i++) for (const n of bar(this.n + i)) if (n.v !== 'pad' && n.v !== 'bass' && !this.k.has(this.key(n))) { this.wave(n); return true } return false }
  private key(n: Note) { return n.v === 'jingle' ? `jingle${n.midi}` : (n.v === 'bell' ? 'b' : 'c') + (n.midi - (n.midi % 2)) }
  tick(now: number, until: number) {
    if (this.out.target === 0 && now > this.out.end) return
    if (this.at < now) { if (this.at) this.n = nextDoor(this.n); this.at = now + 0.08 } // picked up again after a rest: start at a new verse
    while (this.at < until) { for (const n of bar(this.n)) { const t = this.at + n.t; if (n.v === 'pad' || n.v === 'bass') this.tone(n, t); else { const [w, rate] = this.wave(n); this.k.play(w, t, n.vel, this.to[n.v], rate) } } this.at += BAR; this.n++ }
  }
}

/** Everything heard at one stop: its recording in six bands, and the sounds around it. */
class Stop {
  out: Fader; private beds: Bed[] = []; private bands: GainNode[] = []; private music: AudioBuffer | null = null; private vol = 1; private at = 0; private src = new Set<AudioBufferSourceNode>(); private quit = new AbortController(); private entry!: AudioNode; dead = false; private air: GainNode; private wet: Fader; private haze: GainNode
  constructor(private k: Kit, sum: AudioNode, private base: string, public id: string, private layers: number[], private failed: () => void) {
    this.out = new Fader(k.ctx, sum); this.wet = new Fader(k.ctx, k.verb); const song = recordingFor(id), kinds = AMBIENCE[id] ?? [], low = song ? 0.5 : 1; this.air = k.gain(low, this.out.node); this.haze = k.gain(low, this.wet.node)
    kinds.forEach((kind, i) => { const v = [1, 0.8, 0.65][i] ?? 0.5, real = ambienceFor(kind, id); if (real) void this.load(real.file).then(b => { if (b) this.beds.push(this.recorded(b, v)); else this.synth(kind, v) }); else this.synth(kind, v) })
    if (song) { this.split(); void this.load(song.file).then(b => { if (this.dead) return; if (!b) { for (const g of [this.air, this.haze]) g.gain.setTargetAtTime(1, k.ctx.currentTime, 0.6); return failed() } this.vol = levelGain(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), b.sampleRate); this.music = b }) }
  }
  level(v: number, ms: number) { this.out.to(v, ms); this.wet.to(v, ms) }
  private synth(kind: Kind, v: number) { if (!this.dead) this.beds.push(bed(this.k, kind, this.air, this.haze, this.id, v)) }
  private load(file: string) { return load(this.k.ctx, this.base + file, this.quit.signal) }
  /** A real recording of a place, overlapping itself for three seconds at each join. */
  private recorded(b: AudioBuffer, v: number): Bed {
    const vol = v * levelGain([b.getChannelData(0)], b.sampleRate, 0.02), lap = Math.min(3, b.duration / 3); let at = 0
    return { tick: (now, until) => { if (at < now) at = now; while (at < until) { this.once(b, at, vol, this.air, lap, lap); at += b.duration - lap } }, stop() {} }
  }
  private once(b: AudioBuffer, at: number, vol: number, to: AudioNode, up: number, down: number) {
    const c = this.k.ctx, s = c.createBufferSource(), g = this.k.gain(0, to), end = at + b.duration; s.buffer = b; s.connect(g); g.gain.setValueAtTime(0, at)
    for (let i = 1; i <= 16; i++) g.gain.linearRampToValueAtTime(vol * fadeAt(0, 1, i / 16), at + (up * i) / 16); g.gain.setValueAtTime(vol, end - down); for (let i = 1; i <= 16; i++) g.gain.linearRampToValueAtTime(vol * fadeAt(1, 0, i / 16), end - down + (down * i) / 16)
    s.start(at); this.src.add(s); s.onended = () => { g.disconnect(); this.src.delete(s) }
  }
  /** Steep crossovers (Linkwitz-Riley). With all six up, the parts add up to the recording again. */
  private split() {
    const k = this.k, c = k.ctx, B = -3.0103, two = (type: 'lowpass' | 'highpass', f: number, to: AudioNode) => { const b = k.filter(type, f, B, to); return k.filter(type, f, B, b) }
    this.bands = SPLITS.concat(0).map((_, i) => { const g = c.createGain(); g.gain.value = this.layers[i]; return g })
    // lower bands pass through the same turn of phase that the later splits give the upper ones
    let line: AudioNode = this.bands[0]; const input = c.createGain(); let rest: AudioNode = input; this.entry = input
    SPLITS.forEach((f, i) => {
      rest.connect(two('lowpass', f, this.bands[i])); const up = c.createGain(); rest.connect(two('highpass', f, up)); rest = up
      if (i > 0) { const ap = c.createBiquadFilter(); ap.type = 'allpass'; ap.frequency.value = f; ap.Q.value = Math.SQRT1_2; line.connect(ap); const s = c.createGain(); ap.connect(s); this.bands[i].connect(s); line = s }
    })
    rest.connect(this.bands[5]); line.connect(this.out.node); this.bands[5].connect(this.out.node)
  }
  layer(i: number) { const g = this.bands[i]?.gain; g?.setTargetAtTime(this.layers[i], this.k.ctx.currentTime, 0.14) }
  tick(now: number, until: number) {
    for (const b of this.beds) b.tick(now, until)
    if (this.music) { if (this.at < now) this.at = now + 0.05; while (this.at < until) { this.once(this.music, this.at, this.vol, this.entry, LOOP_IN, Math.min(LOOP_OUT, this.music.duration / 4)); this.at += this.music.duration + LOOP_REST } }
  }
  end() { if (this.dead) return; this.dead = true; this.quit.abort(); for (const b of this.beds) b.stop(); for (const s of this.src) { s.onended = null; s.stop() } this.src.clear(); this.out.node.disconnect(); this.wet.node.disconnect(); this.music = null }
}

export class Engine {
  private kit: Kit; private master: Fader; private theme: Theme; private sum: GainNode; private shots: GainNode; private stop: Stop | null = null; private old: Stop[] = []; private id: string | null | undefined; private last = new Map<Shot, number>(); private busy = 0; private making: [Shot, Generator<void, Float32Array>] | null = null; private laughs: AudioBuffer[] = []; private lastLaugh = -1; private hush: (() => void) | null = null
  constructor(private ctx: BaseAudioContext, private base: string, private layers: number[], rnd: Rnd = Math.random) {
    // everything -> master volume -> limiter -> ceiling -> speakers
    const top = ctx.createWaveShaper(); top.curve = ceiling(); top.connect(ctx.destination); const trim = ctx.createGain(); trim.gain.value = TRIM; trim.connect(top)
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2; lim.connect(trim)
    this.master = new Fader(ctx, lim, 1); this.sum = ctx.createGain(); this.sum.connect(this.master.node)
    const verb = ctx.createConvolver(), ir = room(ctx.sampleRate, 1.4), b = ctx.createBuffer(2, ir[0].length, ctx.sampleRate); b.getChannelData(0).set(ir[0]); b.getChannelData(1).set(ir[1]); verb.normalize = false; verb.buffer = b; const back = ctx.createGain(); back.gain.value = 0.5; verb.connect(back); back.connect(this.sum)
    this.kit = new Kit(ctx, verb, rnd); this.theme = new Theme(this.kit, this.sum); this.shots = this.kit.gain(1, this.sum); this.shots.connect(this.kit.gain(0.22, verb))
    void this.record()
  }
  /** Santa's laugh, spoken by a real person. One take after another, so that the music comes first; until one is here, the laugh made by code is used. */
  private async record() { for (const c of takesOf('hoho')) { const b = await load(this.ctx, this.base + c.file); if (b) this.laughs.push(b) } }
  /** Gets the first notes ready in small steps, so that the picture does not stutter. */
  async ready() { for (let i = 0; i < 40 && this.theme.warm(1); i++) await wait() }
  level(v: number, ms: number) { this.master.to(v, ms) }
  scene(id: string | null, ms = 2000) {
    if (id === this.id) return; this.id = id; if (this.stop) { this.stop.level(0, ms); this.old.push(this.stop); this.stop = null }
    if (id === null) return this.theme.level(THEME, ms, false)
    const s = (this.stop = new Stop(this.kit, this.sum, this.base, id, this.layers, () => { if (this.stop === s) this.theme.level(SOFT, 2000, true) })); s.level(1, ms); this.theme.level(recordingFor(id) ? 0 : SOFT, ms, true)
  }
  /** Applied a moment later, so that a scene that puts all parts back as it ends does not swell up while it fades out. */
  layer(i: number) { queueMicrotask(() => this.stop?.layer(i)) }
  /** o.pitch: 1 is normal, 1.2 higher, 0.8 lower. o.gain: 1 is normal. */
  shot(name: Shot, o: { pitch?: number; gain?: number } = {}) {
    const now = this.ctx.currentTime; if (this.busy > 9 || now - (this.last.get(name) ?? -1) < 0.05) return; this.last.set(name, now); this.busy++; if (name === 'hoho') return this.laugh(o, now)
    const s = this.kit.play(this.wave(name), now, clamp(o.gain ?? 1, 0, 1.5), this.shots, clamp(o.pitch ?? 1, 0.4, 2.5) * (0.985 + this.kit.rnd() * 0.03)), done = s.onended; s.onended = e => { this.busy--; done?.call(s, e) }
  }
  /** Never the same take twice running, a little higher or lower each time, and never two at once: a new laugh takes over from the old one. */
  private laugh(o: { pitch?: number; gain?: number }, now: number) {
    const k = this.kit, n = this.laughs.length; let i = n ? Math.floor(k.rnd() * n) % n : -1; if (n > 1 && i === this.lastLaugh) i = (i + 1) % n; this.lastLaugh = i
    this.hush?.(); const g = k.gain(1, this.shots), s = k.play(n ? this.laughs[i] : this.wave('hoho'), now, clamp(o.gain ?? 1, 0, 1.5), g, clamp(o.pitch ?? 1, 0.4, 2.5) * (0.97 + k.rnd() * 0.06)), done = s.onended
    const hush = (this.hush = () => { g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); s.stop(this.ctx.currentTime + 0.25) })
    s.onended = e => { this.busy--; if (this.hush === hush) this.hush = null; done?.call(s, e); g.disconnect() }
  }
  private wave(name: Shot) {
    const key = 'shot-' + name, sr = shotRate(name, this.ctx.sampleRate); if (this.kit.has(key)) return this.kit.wave(key, () => new Float32Array(1))
    const g = this.making?.[0] === name ? this.making[1] : shotSteps(name, sr); this.making = null; return this.kit.keep(key, this.kit.buffer(finish(g), sr))
  }
  /** Prepares the one-off sounds, one small step at a time, so that the first tap answers at once. */
  private prepare() {
    for (const h of ['pink', 'brown'] as const) if (!this.kit.has(h)) return void this.kit.hiss(h)
    if (!this.kit.has('murmur') && this.kit.has('shot-bells')) return void voices(this.kit)
    if (!this.making) { const n = SHOTS.find(x => !this.kit.has('shot-' + x) && !(x === 'hoho' && this.laughs.length)); if (!n) return; this.making = [n, shotSteps(n, shotRate(n, this.ctx.sampleRate))] }
    const [name, g] = this.making, r = g.next(); if (r.done) { this.making = null; this.kit.keep('shot-' + name, this.kit.buffer(r.value, shotRate(name, this.ctx.sampleRate))) }
  }
  /** Call several times a second. */
  tick() {
    const now = this.ctx.currentTime, until = now + AHEAD; this.theme.tick(now, until); if (!this.theme.warm()) this.prepare(); this.stop?.tick(now, until)
    this.old = this.old.filter(s => { if (now > s.out.end + 0.05) { s.end(); return false } s.tick(now, until); return true })
  }
}
