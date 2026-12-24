/** Where "now" comes from: our own server's Date header, or a preview time in the address bar. */

export interface TimeSource {
  now(): number
  preview: boolean
  /** Offset found from the server, in ms. 0 until known. */
  offset(): number
  ready: Promise<void>
  /** Jump to another time (used by the replay). */
  playFrom(ms: number, speed?: number): void
  live(): void
  /** 1 unless a preview or the replay runs faster. */
  speed(): number
}

export function parsePreview(search: string): { t: number; speed: number } | null {
  const q = new URLSearchParams(search)
  const t = q.has('t') ? Date.parse(q.get('t')!) : NaN
  const s = Number(q.get('speed'))
  const speed = Number.isFinite(s) && s > 0 ? Math.min(s, 3600) : 1
  if (Number.isNaN(t) && speed === 1) return null
  return { t, speed }
}

/**
 * Reads the time from one response. The header has whole seconds, so aim for the middle of that second.
 * Some networks keep the Date of the saved copy and say how old it is (Age); others, GitHub Pages among them, send a fresh Date
 * and an Age as well. Adding the Age there would put the clock up to ten minutes fast. Expires tells the two apart, and if it
 * is missing the reading nearest to this device's own clock is used.
 */
export function offsetFrom(dateHeader: string | null, ageHeader: string | null, sent: number, received: number, expires: string | null = null, cache: string | null = null): number | null {
  const d = dateHeader ? Date.parse(dateHeader) : NaN
  if (Number.isNaN(d)) return null
  const age = (Number(ageHeader) || 0) * 1000, mid = (sent + received) / 2, fresh = d + 500 - mid, old = fresh + age
  const life = Number(/max-age=(\d+)/.exec(cache ?? '')?.[1]) * 1000, made = Date.parse(expires ?? '') - life // when the saved copy was made
  const off = !age ? fresh : Number.isFinite(made) ? (Math.abs(d - made - age) <= Math.abs(d - made) ? fresh : old) : Math.abs(fresh) <= Math.abs(old) ? fresh : old
  return Math.abs(off) < 1500 ? 0 : off
}

export function createTimeSource(win: Window = window): TimeSource {
  let offset = 0
  let seenDate = Date.now(), seenPerf = performance.now()

  const sync = async () => {
    try {
      const sent = Date.now(), p0 = performance.now()
      const url = new URL(win.document.baseURI)
      url.hash = ''
      url.search = '?clock=' + Math.floor(p0 * 1000).toString(36) + Math.random().toString(36).slice(2, 7)
      const r = await fetch(url, { method: 'HEAD', cache: 'no-store', credentials: 'omit' })
      const received = sent + (performance.now() - p0)
      const o = offsetFrom(r.headers.get('date'), r.headers.get('age'), sent, received, r.headers.get('expires'), r.headers.get('cache-control'))
      if (o !== null) offset = o
    } catch { /* offline: keep what we have */ }
  }
  const ready = Promise.race([sync(), new Promise<void>(r => setTimeout(r, 2500))])

  // If somebody changes the device clock while the page is open, Date jumps and performance.now does not.
  setInterval(() => {
    const d = Date.now(), p = performance.now()
    const jump = d - seenDate - (p - seenPerf)
    if (Math.abs(jump) > 1500) { offset -= jump; void sync() }
    seenDate = d; seenPerf = p
  }, 1000)
  win.document.addEventListener('visibilitychange', () => { if (!win.document.hidden) void sync() })

  const real = () => Date.now() + offset
  let play: { from: number; at: number; speed: number } | null = null
  const pv = parsePreview(win.location.search)
  if (pv) play = { from: Number.isNaN(pv.t) ? real() : pv.t, at: performance.now(), speed: pv.speed }
  return {
    now: () => (play ? play.from + (performance.now() - play.at) * play.speed : real()),
    get preview() { return !!pv && !!play },
    offset: () => offset,
    ready,
    playFrom(ms, speed = 1) { play = { from: ms, at: performance.now(), speed } },
    live() { play = null },
    speed: () => play?.speed ?? 1,
  }
}
