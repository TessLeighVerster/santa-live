import { santaAt, giftsAt } from './clock/clock'
import { createTimeSource } from './clock/time'
import { describe, statusWords, stopTime } from './clock/words'
import { App } from './app'
import { h } from './ui/sheet'
import { count } from './share/count'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const time = createTimeSource()
const line = $('line'), detail = $('detail'), gifts = $('gifts'), live = $('live')
let spoken = ''
export function tickWords() {
  const now = time.now(), s = santaAt(now), w = statusWords(s)
  const set = (el: HTMLElement, t: string) => { if (el.textContent !== t) el.textContent = t }
  set(line, w.line)
  const there = s.stop ? `, local time ${stopTime(now, s.stop)}` : ''
  set(detail, w.detail + there)
  if (time.preview) gifts.innerHTML = `${giftsAt(now).toLocaleString('en-GB')} gifts, elf estimate<span class="tag">preview</span>`
  else set(gifts, s.phase === 'before' ? '' : `${giftsAt(now).toLocaleString('en-GB')} gifts, elf estimate`)
  const key = w.line; if (key !== spoken) { spoken = key; live.textContent = describe(s) }
}
void time.ready.then(() => { tickWords(); setInterval(tickWords, 250) })

const app = new App($<HTMLCanvasElement>('view'), time)
const q = new URLSearchParams(location.search)
const here = /\/to\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1]
if (here && !q.has('t')) count('shared-visit')
const reach = () => import('./ui/reach')
const ask = h('button', { class: 'pill solid', type: 'button', onclick: () => void reach().then(m => m.openPicker(app)) }, 'When does he reach me?')
const dock = h('div', { class: 'dock' }, ask); document.getElementById('ui')!.append(dock)
void app.start().then(() => { document.body.dataset.sharp = '1'; if (here) void reach().then(m => { const c = m.CITIES.find(x => x.slug === here); if (c) m.openCard(app, c, true) }) })
if (import.meta.env.DEV || location.search.includes('debug')) Object.assign(window, { santa: app, home: async () => (await (await import('./share/card')).drawHome(app)).toDataURL('image/jpeg', 0.84), card: async (slug: string, shape: 'tall' | 'square' | 'wide') => { const [m, r] = await Promise.all([import('./share/card'), reach()]); return (await m.drawCard(app, r.CITIES.find(c => c.slug === slug)!, shape)).toDataURL('image/jpeg', 0.82) } })
