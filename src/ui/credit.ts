/** Who made what. creditFor() is the short line shown at a stop while its recording plays; allCredits() is the full list. */
import { CREDITS, isAmbience, isTake, recordingFor, type Credit } from '../audio/credits'
import { ROUTE } from '../clock/clock'
import { h } from './sheet'

const link = (href: string | undefined, text: string, rel = '') => (/^https?:\/\//.test(href ?? '') ? h('a', { href, target: '_blank', rel: `noopener noreferrer ${rel}`.trim() }, text) : text)
const PLACE = / \(place sound\)$/
const stopped = (t: string) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`)
/** Public domain needs no permission, but it still gets its link. */
const licence = (c: Credit) => link(c.licenceUrl, c.licence, 'license')
const line = (c: Credit, full = false) => {
  const e = h('p', { class: 'credit' }, isAmbience(c) || isTake(c) || PLACE.test(c.title) ? 'Sound: ' : 'Music: ', h('cite', {}, c.title.replace(PLACE, '')), ` by ${c.performer}`)
  if (full && c.place) e.append(`, ${c.place}`)
  e.append('. ', licence(c), '. ', link(c.source, 'Source'), '.'); if (c.changes) e.append(full ? ` Changes: ${stopped(c.changes)}` : ' Shortened.')
  return e
}
/** Null when there is no recording for this stop: then only our own sounds are playing. */
export function creditFor(id: string): HTMLElement | null { const c = recordingFor(id); return c ? line(c) : null }

export function allCredits(): HTMLElement {
  const order = (c: Credit) => { const i = ROUTE.findIndex(p => p.id === c.stop); return isAmbience(c) ? 1000 : i < 0 ? 999 : i }, p = (...kids: (Node | string)[]) => h('p', { class: 'credit' }, ...kids)
  const songs = CREDITS.filter(c => c.file).sort((a, b) => order(a) - order(b)).map(c => { const name = isAmbience(c) ? '' : ROUTE.find(r => r.id === c.stop)?.name; const e = line(c, true); if (name) e.prepend(h('b', {}, `${name}. `)); return e })
  return h('div', { class: 'credits' }, ...songs,
    p('The sleigh-bell tune, and every sound not named above, was made for this site.'),
    p('Earth by day: ', link('https://science.nasa.gov/earth/earth-observatory/collections/blue-marble/', 'Blue Marble'), ', NASA Earth Observatory. Colours adjusted.'),
    p('City lights: ', link('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/', 'Black Marble'), ', NASA Earth Observatory. Lights separated from the ground. NASA does not endorse this site.'),
    p('Typeface: ', link('https://rsms.me/inter/', 'Inter'), ' by The Inter Project Authors, ', link('https://openfontlicense.org', 'SIL Open Font Licence 1.1'), '.'),
    p('3D: ', link('https://threejs.org', 'three.js'), ' by the three.js authors, ', link('https://github.com/mrdoob/three.js/blob/dev/LICENSE', 'MIT Licence'), '.'))
}
