import { santaAt, giftsAt } from './clock/clock'
import { createTimeSource } from './clock/time'
import { statusWords, fullName, stopTime } from './clock/words'
const time = createTimeSource()
const app = document.getElementById('app')!
app.innerHTML = '<h1></h1><p></p><p></p><p></p><p></p>'
const [h, ...p] = [...app.children] as HTMLElement[]
const tick = () => {
  const now = time.now(), s = santaAt(now), w = statusWords(s)
  h.textContent = w.line
  p[0].textContent = w.detail
  p[1].textContent = `Position ${s.lat.toFixed(2)}, ${s.lon.toFixed(2)}`
  p[2].textContent = (s.lastStop ? `Last stop ${fullName(s.lastStop)}. ` : '') + (s.next ? `Next ${fullName(s.next)}${s.next.tz ? `, ${stopTime(s.next.t, s.next)} there` : ''}` : '')
  p[3].textContent = `${giftsAt(now).toLocaleString('en-GB')} gifts, elf estimate${time.preview ? ' (preview)' : ''}`
}
void time.ready.then(() => { tick(); setInterval(tick, 250) })
