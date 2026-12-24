// node tools/og.mjs [slug ...] : draws the 1200x630 preview picture for every city with the real globe. Needs the dev server.
import { chromium } from 'playwright'
import fs from 'node:fs'
const all = JSON.parse(fs.readFileSync('src/share/cities.json', 'utf8')).map(c => c.slug), a = process.argv.slice(2), shape = a[0]?.startsWith('--') ? a.shift().slice(2) : 'wide', want = a.length ? a : all, out = shape === 'wide' ? 'public/og' : 'shots/cards'
fs.mkdirSync(out, { recursive: true }); const q = [...want], t0 = Date.now(); let big = 0
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try { await Promise.all(Array.from({ length: Math.min(3, want.length) }, async () => { const p = await b.newPage({ viewport: { width: 500, height: 300 } }); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:5199/santa-live/?q=medium&debug'); await p.waitForSelector("[data-sharp='1']", { state: 'attached', timeout: 60000 }); for (let s; (s = q.shift());) { const d = Buffer.from((await p.evaluate(([x, y]) => window.card(x, y), [s, shape])).split(',')[1], 'base64'); big = Math.max(big, d.length); fs.writeFileSync(`${out}/${s}${shape === 'wide' ? '' : '-' + shape}.jpg`, d) } })) } finally { await b.close() }
console.log(want.length, 'pictures, largest', Math.round(big / 1024), 'KB,', Math.round((Date.now() - t0) / 1000), 's')
