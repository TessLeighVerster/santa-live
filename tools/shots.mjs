// node tools/shots.mjs name "query" ["query" ...] : phone and desktop pictures of the site, in one browser. --js "code" runs first. --wait ms
import { chromium } from 'playwright'
import fs from 'node:fs'
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v }
const port = opt('port', '5199'), wait = Number(opt('wait', '2500')), js = opt('js', ''), sizes = opt('sizes', '390x844,1440x900').split(',').map(s => s.split('x').map(Number)), dpr = Number(opt('dpr', '0'))
const [name, ...qs] = a; fs.mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  await Promise.all(qs.flatMap((q, i) => sizes.map(async ([w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr || (w < 700 ? 2 : 1), isMobile: w < 700, hasTouch: w < 700 }), p = await c.newPage(), f = `shots/${name}${qs.length > 1 ? '-' + i : ''}-${w}.png`
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(f, m.type(), m.text().slice(0, 900), m.location().url) }); p.on('pageerror', e => console.log(f, 'PAGE ERROR', e.message))
    await p.goto(`http://localhost:${port}/santa-live/${q}`, { timeout: 30000 }); await p.waitForSelector("[data-ready='1']", { state: 'attached', timeout: 30000 }).catch(() => console.log(f, 'never ready'))
    if (js) await p.evaluate(js).catch(e => console.log('js', e.message)); await p.waitForTimeout(wait); await p.screenshot({ path: f })
    console.log(f, await p.evaluate(() => { const s = window.santa; return s ? `calls ${s.renderer.info.render.calls} tris ${s.renderer.info.render.triangles} ${s.quality.tier}` : '' }))
  })))
} finally { await b.close() }
