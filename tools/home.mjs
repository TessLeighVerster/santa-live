// node tools/home.mjs : the preview picture for the front page
import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] }); try { const p = await b.newPage(); await p.goto('http://localhost:5199/santa-live/?t=2026-12-24T22:00:30Z&q=high&debug'); await p.waitForSelector("[data-sharp='1']", { state: 'attached' }); await p.waitForTimeout(2500); fs.writeFileSync('public/og/home.jpg', Buffer.from((await p.evaluate(() => window.home())).split(',')[1], 'base64')) } finally { await b.close() }
