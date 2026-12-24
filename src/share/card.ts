import type { App } from '../app'
import { SITE } from '../site'
import { distanceKm, latLonToVec, VIAS } from '../clock/clock'
import { cardWords, closest, type City } from './closest'

export type Shape = 'tall' | 'square' | 'wide'
const SIZE: Record<Shape, [number, number]> = { tall: [1080, 1920], square: [1080, 1080], wide: [1200, 630] }
export { SITE }
export const SITE_NAME = SITE.replace(/^https:\/\//, '').replace(/\/$/, '')

let font: Promise<unknown> | null = null
const loadFont = () => (font ??= Promise.all([['inter-600.woff2', 'U+0000-00FF,U+2000-206F'], ['inter-600-ext.woff2', 'U+0100-02BA,U+1E00-1EFF']].map(([f, r]) => new FontFace('Inter', `url(${import.meta.env.BASE_URL}fonts/${f})`, { weight: '600', unicodeRange: r }).load().then(x => document.fonts.add(x)))).catch(() => undefined))

/** Draws one card. The first name is only ever painted here: it is never stored, sent or put in a link. */
export async function drawCard(app: App, city: City, shape: Shape, firstName = ''): Promise<HTMLCanvasElement> {
  await loadFont(); const [w, h] = SIZE[shape], p = closest(city), words = cardWords(city, p), wide = shape === 'wide'
  const stand = p.kind !== 'near' ? p.stop : VIAS.find(v => distanceKm(v.v, latLonToVec(city.lat, city.lon)) < 60)
  if (stand) await app.world.bring(stand).catch(() => { /* the lamp on the map is enough */ })
  const target = p.kind === 'stop' ? p.stop : city, { canvas, at } = app.picture(p.at + (p.kind === 'near' ? 0 : 60000), latLonToVec(target.lat, target.lon), w, h), g = canvas.getContext('2d')!
  const F = (px: number) => `600 ${px}px Inter, -apple-system, "Segoe UI", Roboto, sans-serif`
  const shade = wide ? g.createLinearGradient(0, 0, w * 0.72, 0) : g.createLinearGradient(0, 0, 0, h * 0.5); shade.addColorStop(0, 'rgba(5,12,28,.9)'); shade.addColorStop(0.55, 'rgba(5,12,28,.55)'); shade.addColorStop(1, 'rgba(5,12,28,0)'); g.fillStyle = shade; g.fillRect(0, 0, w, h)
  const foot = g.createLinearGradient(0, h * 0.84, 0, h); foot.addColorStop(0, 'rgba(5,12,28,0)'); foot.addColorStop(1, 'rgba(5,12,28,.85)'); g.fillStyle = foot; g.fillRect(0, h * 0.84, w, h * 0.16)
  // the city's own lantern
  const x = at.x * w, y = at.y * h, r = wide ? 9 : 13; const glow = g.createRadialGradient(x, y, 0, x, y, r * 6); glow.addColorStop(0, 'rgba(255,196,110,.85)'); glow.addColorStop(0.25, 'rgba(255,178,74,.4)'); glow.addColorStop(1, 'rgba(255,178,74,0)'); g.fillStyle = glow; g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12); g.fillStyle = '#FFF3DC'; g.beginPath(); g.arc(x, y, r * 0.62, 0, 7); g.fill()
  g.font = F(wide ? 24 : 34); g.fillStyle = '#F6F1E7'; g.textBaseline = 'alphabetic'; const label = p.kind === 'stop' ? p.stop.name : city.name, lw = g.measureText(label).width, right = x + r * 2.2 + lw < w - 30; g.shadowColor = 'rgba(4,10,24,.95)'; g.shadowBlur = 14; g.textAlign = right ? 'left' : 'right'; g.fillText(label, x + (right ? r * 2.2 : -r * 2.2), y + (wide ? 8 : 12))
  // words
  const left = wide ? 64 : 76, room = wide ? w * 0.56 : w - left * 2; g.textAlign = 'left'
  const fit = (t: string, max: number, min: number) => { let s = max; for (; s > min; s -= 2) { g.font = F(s); if (g.measureText(t).width <= room) break } return s }
  const lines = (t: string, size: number) => { g.font = F(size); const out: string[] = []; let l = ''; for (const wd of t.split(' ')) { const n = l ? l + ' ' + wd : wd; if (g.measureText(n).width > room && l) { out.push(l); l = wd } else l = n } out.push(l); return out }
  const name = firstName.trim().slice(0, 24), U = wide ? 1 : shape === 'tall' ? 1.62 : 1.18; let cy = wide ? 150 : shape === 'tall' ? 230 : 112
  const intro = name ? `${name}, ${words.before[0] === 'S' ? words.before : words.before}` : words.before
  g.fillStyle = '#F6F1E7'; for (const l of lines(intro, 36 * U)) { g.fillText(l, left, cy); cy += 44 * U }
  const s1 = fit(words.place, 104 * U, 44); cy += s1 * 0.78 - 14 * U; g.font = F(s1); try { (g as unknown as { letterSpacing: string }).letterSpacing = `${-0.035 * s1}px` } catch { /* older browsers */ } g.fillText(words.place, left - s1 * 0.04, cy); (g as unknown as { letterSpacing: string }).letterSpacing = '0px'
  const s2 = fit(words.after, 48 * U, 40); cy += 24 * U + s2 * 0.86; g.fillStyle = '#FFCB82'; for (const l of lines(words.after, s2)) { g.fillText(l, left, cy); cy += s2 * 1.16 }
  g.fillStyle = 'rgba(246,241,231,.86)'; cy += 2 * U; for (const l of lines(words.small, 26 * U)) { g.fillText(l, left, cy); cy += 34 * U }
  g.font = F(wide ? 24 : 32); g.fillStyle = '#F6F1E7'; g.fillText(wide ? 'Follow him live and find your city' : shape === 'tall' ? 'Find your city' : '', left, h - (wide ? 52 : 108)); if (!wide) { g.fillStyle = 'rgba(246,241,231,.86)'; g.font = F(30); g.fillText(SITE_NAME, left, h - (shape === 'tall' ? 64 : 48)) }
  return canvas
}
/** The picture for the front page link. */
export async function drawHome(app: App): Promise<HTMLCanvasElement> {
  await loadFont(); const [w, h] = SIZE.wide, { canvas } = app.picture(Date.parse('2026-12-24T22:01:00Z'), latLonToVec(-33.92, 18.42), w, h), g = canvas.getContext('2d')!
  const s = g.createLinearGradient(0, 0, w * 0.6, 0); s.addColorStop(0, 'rgba(5,12,28,.85)'); s.addColorStop(1, 'rgba(5,12,28,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h)
  g.fillStyle = '#F6F1E7'; g.shadowColor = 'rgba(4,10,24,.9)'; g.shadowBlur = 14; g.font = '600 92px Inter, sans-serif'; (g as unknown as { letterSpacing: string }).letterSpacing = '-3px'; g.fillText('Where is', 60, 190); g.fillText('Santa', 60, 286); g.fillText('right now?', 60, 382); (g as unknown as { letterSpacing: string }).letterSpacing = '0px'; g.font = '600 28px Inter, sans-serif'; g.fillStyle = '#FFCB82'; g.fillText('Watch his sleigh live, and find your city', 64, 450); return canvas
}
export const toFile = (c: HTMLCanvasElement, name: string, type = 'image/png', q?: number) => new Promise<File>((ok, no) => c.toBlob(b => (b ? ok(new File([b], name, { type })) : no(new Error('no image'))), type, q))
