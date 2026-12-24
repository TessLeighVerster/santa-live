// node tools/shot.mjs "<path?query>" out.png [--size 390x844] [--dpr 2] [--wait 0] [--sel "[data-ready='1']"] [--port 5199]
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }
const [w, h] = opt('size', '1000x700').split('x').map(Number), port = opt('port', '5199')
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt('dpr', '1')) })
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 600)) }); p.on('pageerror', e => console.log('PAGE ERROR', e.message))
  await p.goto(`http://localhost:${port}/santa-live/${a[0]}`, { waitUntil: 'load', timeout: 25000 })
  await p.waitForSelector(opt('sel', "[data-ready='1']"), { state: 'attached', timeout: 25000 }); await p.waitForTimeout(Number(opt('wait', '200')))
  fs.mkdirSync(path.dirname(a[1]), { recursive: true }); await p.screenshot({ path: a[1] }); console.log(a[1], await p.title())
} finally { await b.close() }
