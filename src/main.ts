import { santaAt, giftsAt } from './clock/clock'
import { createTimeSource } from './clock/time'
import { describe, statusWords, stopTime } from './clock/words'
import { App } from './app'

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
void app.start()
if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { santa: App }).santa = app
