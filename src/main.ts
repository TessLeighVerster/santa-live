import { santaAt, giftsAt, HOME, LANDED_MS, type RoutePoint } from './clock/clock'
import { createTimeSource } from './clock/time'
import { describe, statusWords } from './clock/words'
import { App } from './app'
import { h, icon } from './ui/sheet'
import { count } from './share/count'
import type { Journey } from './ui/journey'
import type { Names } from './ui/names'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const time = createTimeSource(), root = document.documentElement
const line = $('line'), detail = $('detail'), gifts = $('gifts'), live = $('live'), note = $('note')
let spoken = '', app: App | null = null, tour: Journey | null = null, phase = ''
function tickWords() {
  const now = time.now(), s = santaAt(now), look = tour?.words() ?? null, w = look ?? statusWords(s), set = (el: HTMLElement, t: string) => { if (el.textContent !== t) el.textContent = t }
  set(line, w.line); set(detail, w.detail)
  const again = root.classList.contains('replay'), n = look ? look.third ?? '' : s.phase === 'before' ? '' : `${w.third ? w.third + '. ' : ''}${giftsAt(now).toLocaleString('en-GB')} gifts, elf estimate`, tag = again ? 'replay' : time.preview ? 'preview' : ''
  if (tag) gifts.replaceChildren(n, h('span', { class: 'tag' }, tag)); else set(gifts, now >= HOME && !look ? 'Tap to watch the night again' : n)
  if (w.line !== spoken) { spoken = w.line; if (look) live.textContent = `${w.line}. ${w.detail}.`; else if (time.speed() < 12) live.textContent = s.phase === 'flying' && phase === 'flying' ? `${w.line}.` : describe(s); phase = s.phase }
  set(ask, again ? 'Back to live' : 'When does he reach me?')
}

// ---------- captions: what just happened, or something true about this stop
let hush = 0
const say = (t: string, secs = 3.2) => { note.textContent = t; note.classList.add('on'); clearTimeout(hush); hush = window.setTimeout(() => note.classList.remove('on'), secs * 1000) }

const q = new URLSearchParams(location.search), here = /\/to\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1]
if (here && !q.has('t')) count('shared-visit')
const reach = () => import('./ui/reach')
const ask = h('button', { class: 'pill solid ask', type: 'button', onclick: () => root.classList.contains('replay') ? (time.live(), root.classList.remove('replay'), tickWords()) : void reach().then(m => m.openPicker(stand())) }, 'When does he reach me?'), dock = h('div', { class: 'dock' }, ask); $('ui').append(dock)
void time.ready.then(() => { tickWords(); setInterval(tickWords, 250) })
$('more').addEventListener('click', () => void import('./ui/about').then(m => m.openAbout(app, time)))
/** Without 3D the picker still works: it only needs the time. */
const stand = () => app ?? ({ time } as unknown as App)
const arrived = () => { if (here) void reach().then(m => { const c = m.CITIES.find(x => x.slug === here); if (c) m.openCard(stand(), c, true) }) }

const gl = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c } catch { return false } }
try { if (q.has('still') || !gl()) throw new Error('this device cannot draw 3D'); app = new App($<HTMLCanvasElement>('view'), time) } catch (e) {
  // no WebGL on this device: a still picture, and everything in words
  console.info('Showing a still picture:', (e as Error).message); root.classList.add('still'); document.body.style.backgroundImage = `url(${import.meta.env.BASE_URL}still-${innerWidth < innerHeight ? 'tall' : 'wide'}.webp)`; document.body.dataset.sharp = document.body.dataset.ready = '1'; arrived()
}
if (app) {
  const a = app; void a.start().then(() => { document.body.dataset.sharp = '1'; arrived(); void toys(a) })
  if (import.meta.env.DEV || q.has('debug')) Object.assign(window, { santa: a, home: async () => (await (await import('./share/card')).drawHome(a)).toDataURL('image/jpeg', 0.84), card: async (slug: string, shape: 'tall' | 'square' | 'wide') => { const [m, r] = await Promise.all([import('./share/card'), reach()]); return (await m.drawCard(a, r.CITIES.find(c => c.slug === slug)!, shape)).toDataURL('image/jpeg', 0.82) } })
}

/** Sound, the tray, facts and keys: loaded after he is on screen. */
async function toys(a: App) {
  const [{ Play }, { SoundBox }, { makeTray }, facts, credit] = await Promise.all([import('./play/play'), import('./play/soundbox'), import('./ui/tray'), import('./data/stops.json').then(m => m.default as unknown as Record<string, { facts: { text: string }[]; greeting: { text: string; language: string; meaning: string } | null }>), import.meta.glob<{ creditFor(id: string): HTMLElement | null }>('./ui/credit.ts')['./ui/credit.ts']?.()])
  const box = new SoundBox(), play = new Play(a, box, t => say(t))
  const film = () => void import('./ui/film').then(m => m.film(a)), lantern = () => { const c = play.saved(); if (c) { play.light(c); return } void reach().then(m => m.openPicker(a, 'Light a lantern on your city', c => play.light(c))) }
  const words = h('span', {}), sound = h('button', { class: 'pill glass sound', type: 'button', 'aria-pressed': 'false' }, icon('<path d="M4.500 9.500v5h3.300L12.500 18.500v-13L7.800 9.500z"/><path class="wave" d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.500a8 8 0 0 1 0 11"/>'), words)
  const label = () => { const name = santaAt(time.now()).stop?.name, t = box.on ? 'Sound on' : `Hear ${name ?? 'the sleigh'}`; if (words.textContent !== t) words.textContent = t; sound.setAttribute('aria-pressed', String(box.on)); sound.classList.toggle('long', t.length > 15) }
  const played = () => { const id = a.inPlace ? a.place?.id : undefined, c = box.on && id ? credit?.creditFor(id) : null; const old = $('credit'); old?.remove(); if (c) { c.id = 'credit'; $('status').append(c) } }
  sound.addEventListener('click', () => void box.toggle().catch(() => say('Sound is not available on this device.')).then(() => { label(); played() })); box.onchange = label
  const replay = (p: RoutePoint) => { time.playFrom(p.t + 18000, 1); root.classList.add('replay'); tickWords() }, passport = () => void import('./ui/passport').then(m => m.openPassport(time.now() < HOME && root.classList.contains('replay') ? Date.now() + time.offset() : time.now(), replay))
  let names: Names | null = null; const named = () => import('./ui/names').then(m => (names ??= new m.Names(a, time))); void named()
  const globe = () => void (tour ? Promise.resolve(tour) : Promise.all([import('./ui/journey'), named(), a.world.lines().catch(() => {})]).then(([m, nm]) => { tour ??= new m.Journey(a, time, nm, replay, passport); tour.onchange = tickWords; return tour })).then(j => j.show()); a.world.rig.onOut = globe; if (q.has('globe')) globe()
  const tray = makeTray(a, play, film, lantern, globe), santa = h('button', { class: 'pill solid skip', type: 'button', onclick: () => play.santa() }, 'Say hello to Santa'); document.body.prepend(santa); dock.append(sound, tray.el); label()
  Object.assign(window, import.meta.env.DEV || q.has('debug') ? { play, box } : {})
  a.onPlace.push(() => { label(); tray.fill(); played() }); let told = ''
  // a stamp in the passport for every landing you see
  let stamped = '', met = '', metAt = 0; setInterval(() => { const t = santaAt(time.now()); if (!t.stop || stamped === t.stop.id || t.stopMs < LANDED_MS + 9500 || t.stopMs > 280000 || time.speed() > 12 || document.hidden || note.classList.contains('on') || root.classList.contains('filming') || tour?.open || document.querySelector('dialog') || (!a.inPlace && t.stopMs < LANDED_MS + 20000)) return; const p = t.stop; if (met !== p.id) { met = p.id; metAt = performance.now() } if (performance.now() - metAt < 6000 && t.stopMs > LANDED_MS + 20000) return; stamped = p.id; void import('./ui/passport').then(m => { if (m.stamps().includes(p.id)) return; m.thump(p, !time.preview); setTimeout(() => box.api.shot('pop'), 330) }) }, 700)
  // one true thing at a time, while he is on the ground; nothing may cover the touchdown itself
  setInterval(() => { label(); const s = santaAt(time.now()), d = s.stop && time.speed() < 12 ? facts[s.stop.id] : null; if (!d || !s.stop || tour?.open || root.classList.contains('filming') || document.querySelector('dialog, .page') || note.classList.contains('on')) return; const m = s.stopMs / 1000, cues: [number, string][] = [...(d.greeting ? [[9, `${d.greeting.text}. That is ${d.greeting.language} for ${d.greeting.meaning}.`] as [number, string]] : []), ...d.facts.map((f, i) => [[18, 90, 165][i] ?? 230, f.text] as [number, string])]
    const c = m > 30 && m < 53 ? undefined : [...cues].reverse().find(([at]) => m >= at && m < at + 45), key = c ? s.stop.id + c[0] : ''; if (c && key !== told) { told = key; say(c[1], Math.max(6, c[1].length / 13)) } }, 500)
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog') || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return; const r = a.world.rig, k = e.key; if (k === 'ArrowLeft') r.nudge(-0.18, 0); else if (k === 'ArrowRight') r.nudge(0.18, 0); else if (k === 'ArrowUp') r.nudge(0, 0.14); else if (k === 'ArrowDown') r.nudge(0, -0.14); else if (k === '+' || k === '=') r.scale(0.82); else if (k === '-') r.scale(1.22); else return; e.preventDefault() })
}
