import type { App } from '../app'
import cities from '../share/cities.json'
import { drawCard, SITE, toFile, type Shape } from '../share/card'
import { cardWords, closest, search, type City } from '../share/closest'
import { count } from '../share/count'
import { countdown } from '../clock/words'
import { h, icon, sheet } from './sheet'

export const CITIES = cities as City[]
const SHARE = '<path d="M12 15V4M8 7.5L12 3.5l4 4M5 12v7h14v-7"/>', SAVE = '<path d="M12 4v11M8 11.5l4 4 4-4M5 20h14"/>', CHAT = '<path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z"/>'

/** "When does he reach me?" */
export function openPicker(app: App, title = 'When does he reach me?', pick: (c: City) => void = c => openCard(app, c)) {
  let mine = ''; try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { /* fine */ }
  const first = [...CITIES.filter(c => c.tz === mine), ...CITIES.filter(c => c.tz !== mine && ['johannesburg', 'lagos', 'london', 'new-york', 'manila', 'sao-paulo', 'mumbai', 'sydney'].includes(c.slug))].slice(0, 7)
  const list = h('ul', { class: 'list', role: 'listbox', id: 'cities', 'aria-label': 'Cities' }), field = h('input', { class: 'field', type: 'text', placeholder: 'Type your city', 'aria-label': 'Your city', autocomplete: 'off', autocapitalize: 'words', spellcheck: false, enterKeyHint: 'search', role: 'combobox', 'aria-controls': 'cities', 'aria-expanded': 'true' }), none = h('p', { hidden: true }, 'We do not have that one yet. Try the nearest big city.')
  let shown: City[] = [], sel = 0
  const show = (cs: City[]) => { shown = cs; sel = 0; list.replaceChildren(...cs.map((c, i) => h('li', { role: 'option', id: 'city-' + c.slug, 'aria-selected': i === 0 && !!field.value ? 'true' : 'false' }, h('button', { type: 'button', tabIndex: field.value ? -1 : 0, onclick: () => choose(c) }, c.name, h('small', {}, c.country))))); none.hidden = cs.length > 0; mark() }
  const mark = () => { [...list.children].forEach((l, i) => l.setAttribute('aria-selected', String(!!field.value && i === sel))); if (field.value && shown[sel]) field.setAttribute('aria-activedescendant', 'city-' + shown[sel].slug); else field.removeAttribute('aria-activedescendant') }
  field.addEventListener('input', () => show(field.value.trim() ? search(field.value, CITIES) : first))
  field.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % Math.max(1, shown.length); mark() } else if (e.key === 'Enter' && shown[sel]) choose(shown[sel]) })
  const choose = (c: City) => { if (title === 'When does he reach me?') pick(c); else { s.close(); pick(c) } }
  const s = sheet(title, title.startsWith('Light') ? h('p', {}, 'It glows on the globe, and only this device remembers it.') : null, field, none, list); show(first); if (matchMedia('(pointer:fine)').matches) field.focus()
}

export function openCard(app: App, city: City, arrived = false) {
  count('card-opened')
  const p = closest(city), w = cardWords(city, p), link = `${SITE}${w.url}`, text = `${w.title}. Watch him live and find your city:`
  let shape: Shape = 'tall', name = '', canvas: HTMLCanvasElement | null = null, turn = 0
  const pic = h('div', {}), left = p.at - app.time.now(), wait = h('p', {}, left > 0 ? `That is in ${countdown(left)}. ${w.small}.` : `${w.small}. He has already been past tonight.`)
  const draw = async () => { const t = ++turn; try { const c = await drawCard(app, city, shape, name); if (t !== turn) return; canvas = c; c.className = 'cardview'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Card: ${w.title}`); pic.replaceChildren(c) } catch { if (t === turn) pic.replaceChildren(h('img', { class: 'cardview', src: `${import.meta.env.BASE_URL}og/${city.slug}.jpg`, alt: w.title })) } }
  const file = async () => (canvas ? toFile(canvas, `santa-${city.slug}.png`) : null)
  const share = h('button', { class: 'pill solid', type: 'button' }, icon(SHARE), 'Share'), wa = h('a', { class: 'pill glass', href: `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`, target: '_blank', rel: 'noopener noreferrer', style: 'text-decoration:none', onclick: () => count('card-shared') }, icon(CHAT), 'WhatsApp'), save = h('button', { class: 'pill glass art', type: 'button' }, icon(SAVE), 'Save image'), said = h('p', { role: 'status', class: 'credit' })
  share.addEventListener('click', async () => {
    try {
      const f = await file(), data: ShareData = { text: `${text} ${link}` }
      if (f && navigator.canShare?.({ files: [f] })) data.files = [f]
      if (navigator.share) { await navigator.share(data); count('card-shared') } else { await navigator.clipboard.writeText(link); said.textContent = 'Link copied. Paste it into your family group.'; count('card-shared') }
    } catch (e) { if ((e as Error).name !== 'AbortError') said.textContent = `Copy this link: ${link}` }
  })
  save.addEventListener('click', async () => { const f = await file(); if (!f) return; const a = h('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) })
  let timer = 0; const field = h('input', { class: 'field art', type: 'text', maxLength: 24, placeholder: 'Add a first name (optional)', 'aria-label': 'First name for the picture', autocomplete: 'off', oninput: () => { name = field.value; clearTimeout(timer); timer = window.setTimeout(draw, 350) } })
  const shapes = h('div', { class: 'row art', role: 'group', 'aria-label': 'Picture shape', style: 'margin:0 0 12px' }, ...(['tall', 'square'] as Shape[]).map(s => h('button', { class: 'pill glass shape', type: 'button', 'aria-pressed': String(s === shape), onclick: (e: Event) => { shape = s; [...shapes.children].forEach(b => b.setAttribute('aria-pressed', 'false')); (e.currentTarget as HTMLElement).setAttribute('aria-pressed', 'true'); void draw() } }, s === 'tall' ? 'Story' : 'Square')))
  const other = h('button', { class: 'pill glass', type: 'button', onclick: () => openPicker(app) }, arrived ? 'Pick your city' : 'Another city')
  sheet(w.title, wait, pic, h('div', { class: 'row' }, share, wa), h('div', { style: 'height:14px' }), field, h('p', { class: 'credit art' }, 'The name goes on the picture only. It never leaves this phone in a link.'), shapes, h('div', { class: 'row' }, save, other), said)
  void draw()
}
