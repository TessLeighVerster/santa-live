import type { App } from '../app'
import { DEPART, HOME, ROUTE } from '../clock/clock'
import { localTime, stopTime } from '../clock/words'
import stops from '../data/stops.json'
import { h, sheet } from './sheet'
interface Told { facts: { text: string; sources: string[] }[]; greeting: { text: string; language: string; meaning: string } | null }
const DATA = stops as unknown as Record<string, Told>, extra = import.meta.glob<{ allCredits(): HTMLElement }>('./credit.ts')
/** Tonight's route, what is true at each stop, where that comes from, and who made what. */
export async function openAbout(app: App | null, time: App['time']) {
  const root = document.documentElement, replaying = root.classList.contains('replay'), go = (ms: number, speed: number) => { time.playFrom(ms, speed); root.classList.add('replay'); s.close() }
  const now = time.now(), done = now >= HOME || replaying, mine = ROUTE.filter(p => p.type === 'STOP'), at = [...mine].reverse().find(p => p.t <= now)
  const rows = mine.map(p => { const d = DATA[p.id], here = p === at && !done; return h('li', here ? { class: 'now', 'aria-current': 'true' } : {}, h('time', { dateTime: new Date(p.t).toISOString() }, stopTime(p.t, p)), h('details', {}, h('summary', {}, `${p.name}`, h('small', {}, p.t <= now ? (here ? 'latest stop' : 'visited') : `${localTime(p.t, Intl.DateTimeFormat().resolvedOptions().timeZone)} your time`)), d?.greeting ? h('p', { lang: undefined }, `${d.greeting.text}: ${d.greeting.meaning} (${d.greeting.language})`) : null, ...(d?.facts ?? []).flatMap(f => [h('p', { class: 'fact' }, f.text), h('p', { class: 'credit' }, `Sources: ${f.sources.join('; ')}`)]), done || time.preview ? h('button', { class: 'pill glass', type: 'button', onclick: () => go(p.t, 1) }, `Watch ${p.name} again`) : null)) })
  const replay = done || replaying ? h('div', { class: 'row' }, h('button', { class: 'pill solid', type: 'button', onclick: () => go(DEPART, 120) }, 'Watch the night again'), replaying ? h('button', { class: 'pill glass', type: 'button', onclick: () => { time.live(); root.classList.remove('replay'); s.close() } }, 'Back to live') : null) : null
  const credits = h('div', {}); const s = sheet('Tonight’s route', h('p', {}, 'Times are local at each stop, on the night of 24 to 25 December.'), replay, h('ul', { class: 'route' }, ...rows), h('h3', {}, 'Credits'), credits, h('h3', {}, 'Your privacy'), h('p', {}, 'No accounts, no cookies, no adverts and no trackers. Your lantern and your passport stamps are kept on this device only.')); void app
  try { const m = await extra['./credit.ts']?.(); if (m) credits.append(m.allCredits()); else throw 0 } catch { credits.append(h('p', {}, 'Earth pictures: NASA Blue Marble and Black Marble. Typeface: Inter, SIL Open Font Licence. 3D: three.js, MIT Licence. Everything else was made for this site.')) }
  s.panel.querySelector('.now')?.scrollIntoView({ block: 'center' })
}
