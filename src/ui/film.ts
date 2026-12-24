import type { App } from '../app'
import { fullName, withThe } from '../clock/words'
import { SITE_NAME } from '../share/card'
import { count } from '../share/count'
import { h, sheet } from './sheet'
/** Hides the interface for ten seconds, plays a landmark fly-past in 9:16 and, where the browser can, keeps it as a video. Nothing is uploaded. */
export async function film(app: App) {
  if (app.filming) return; const via = app.filmSubject(), name = withThe(via), title = name[0].toUpperCase() + name.slice(1), root = document.documentElement; root.classList.add('filming'); (document.activeElement as HTMLElement | null)?.blur()
  const cap = h('p', { id: 'caption', 'aria-hidden': 'true' }, title, h('small', {}, via.country ?? '')); document.body.append(cap)
  const type = typeof MediaRecorder === 'undefined' ? '' : ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) ?? '', reel = h('canvas', { width: 720, height: 1280 }), g = reel.getContext('2d')!, parts: Blob[] = []; let rec: MediaRecorder | null = null
  if (type && reel.captureStream) try { rec = new MediaRecorder(reel.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) } } catch { rec = null }
  await document.fonts?.load('600 46px Inter').catch(() => {})
  const each = () => { if (!rec) return; g.drawImage(app.canvas, 0, 0, 720, 1280); const s = g.createLinearGradient(0, 940, 0, 1280); s.addColorStop(0, 'rgba(7,18,38,0)'); s.addColorStop(1, 'rgba(7,18,38,.82)'); g.fillStyle = s; g.fillRect(0, 940, 720, 340); g.textAlign = 'center'; g.fillStyle = '#F6F1E7'; let z = 50; do g.font = `600 ${z}px Inter, system-ui, sans-serif`; while (g.measureText(title).width > 640 && --z > 26); g.fillText(title, 360, 1132); g.font = '600 28px Inter, system-ui, sans-serif'; if (via.country) g.fillText(via.country, 360, 1174); g.font = '600 22px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(246,241,231,.86)'; g.fillText(SITE_NAME, 360, 1236); if (rec.state === 'inactive') rec.start(500) }
  await app.film(via, each); cap.remove(); root.classList.remove('filming'); if (!rec || rec.state === 'inactive') return
  await new Promise<void>(r => { rec!.onstop = () => r(); rec!.stop() }); const ext = type.includes('mp4') ? 'mp4' : 'webm', file = new File(parts, `santa-${via.id}.${ext}`, { type: type.split(';')[0] }); if (file.size < 20000) return
  const url = URL.createObjectURL(file), v = h('video', { src: url, controls: true, muted: true, autoplay: !app.calm, loop: true, playsInline: true, class: 'cardview', 'aria-label': `Santa flying past ${fullName(via)}` }), said = h('p', { role: 'status', class: 'credit' }), data = { files: [file], text: `Santa flying past ${name}. ${'https://' + SITE_NAME}/` }
  const save = h('a', { class: 'pill glass', href: url, download: file.name, style: 'text-decoration:none' }, 'Save film'), send = navigator.canShare?.({ files: [file] }) ? h('button', { class: 'pill solid', type: 'button', onclick: () => { navigator.share(data).then(() => count('card-shared')).catch(e => { if (e.name !== 'AbortError') said.textContent = 'Use Save film, then send it from your photos.' }) } }, 'Share') : null
  const s = sheet(`Your film: ${name}`, v, h('div', { class: 'row' }, send, save), said); s.el.addEventListener('close', () => URL.revokeObjectURL(url))
}
