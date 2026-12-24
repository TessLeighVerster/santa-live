/** Plays every stop's recording on a phone and a wide screen, and checks that it is heard, credited, and that the credit fits. node tools/credits.mjs [--port 5199] */
import fs from 'node:fs'; import { chromium } from 'playwright'
const at = process.argv.indexOf('--port'), port = at > 0 ? process.argv[at + 1] : 5199, all = JSON.parse(fs.readFileSync('data/music/credits.json', 'utf8')).filter(c => !/amb-/.test(c.file) && c.stop !== 'all')
const { RAW_ROUTE: stops } = await import('../src/clock/route-data.ts')
const bad = []
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const one = async (c, i) => {
  const wide = i % 4 === 3, s = stops.find(x => x.id === c.stop), t = new Date(Date.parse(s.at) + 75000).toISOString(), x = await b.newContext({ viewport: wide ? { width: 1440, height: 900 } : { width: 390, height: 844 } }), p = await x.newPage(), got = []
  p.on('pageerror', e => bad.push(`${c.stop}: ${e.message}`)); p.on('response', r => /\.m4a/.test(r.url()) && got.push([r.status(), r.url().split('/').pop()]))
  try {
    await p.goto(`http://localhost:${port}/${port == 5199 ? "santa-live/" : ""}?q=low&t=${t}`); await p.waitForSelector('#tray', { timeout: 40000 }); await p.waitForTimeout(2500); await p.locator('.sound').click(); await p.waitForSelector('#credit', { timeout: 12000 }); await p.waitForTimeout(1500)
    const m = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), k = r('#credit'), l = r('#more'); return { text: document.getElementById('credit').textContent, below: k.top >= l.bottom - 1, tall: k.height, out: k.left < 0 || k.right > innerWidth, line: r('#line').width } })
    if (!m.below || m.out || m.tall > 88 || m.line < 150) bad.push(`${c.stop}: credit does not fit ${JSON.stringify(m)}`)
    if (!got.some(g => g[0] < 300 && g[1] === c.file.split('/').pop())) bad.push(`${c.stop}: its recording did not load ${JSON.stringify(got)}`)
    if (!got.some(g => g[0] < 300 && /^hoho/.test(g[1]))) bad.push(`${c.stop}: the recorded ho ho ho did not load`)
    if (!m.text.includes(c.performer) || !m.text.includes(c.licence)) bad.push(`${c.stop}: credit incomplete: ${m.text}`)
    if (['honolulu', 'kochi', 'cape-town', 'nuremberg'].includes(c.stop)) await p.screenshot({ path: `shots/cr-${c.stop}.png` })
  } catch (e) { bad.push(`${c.stop}: ${e.message.split('\n')[0]}`) } await x.close()
}
const q = all.map((c, i) => [c, i]); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) await one(...q.shift()) })); await b.close()
console.log(`${all.length} recordings tried`); console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : 'no problems'); process.exit(bad.length ? 1 : 0)
