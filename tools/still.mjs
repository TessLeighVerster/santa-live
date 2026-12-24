// node tools/still.mjs : the two still pictures shown when a device has no WebGL
import { chromium } from 'playwright'
import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try { await Promise.all([['tall', 540, 1100], ['wide', 1440, 900]].map(async ([n, w, h]) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 })).newPage(); await p.goto('http://localhost:5199/santa-live/?t=2026-12-24T21:40:00Z&q=high'); await p.waitForSelector("[data-sharp='1']", { state: 'attached', timeout: 40000 }); await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' }); await p.waitForTimeout(3500); const f = `public/still-${n}.webp`; await sharp(await p.screenshot()).webp({ quality: 78 }).toFile(f); console.log(f) })) } finally { await b.close() }
