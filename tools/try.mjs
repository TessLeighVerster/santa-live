// node tools/try.mjs : clicks through the share flow like a visitor and takes pictures. --port for the built site
import { chromium, devices } from 'playwright'
const i = process.argv.indexOf('--port'), port = i > 0 ? process.argv[i + 1] : '5199', b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const bad = []
try {
  await Promise.all([[390, 844], [1440, 900]].map(async ([w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 700 ? 2 : 1, hasTouch: w < 700, isMobile: w < 700, timezoneId: 'Africa/Johannesburg' }), p = await c.newPage(); p.on('console', m => m.type() === 'error' && bad.push(m.text())); p.on('pageerror', e => bad.push(e.message))
    await p.goto(`http://localhost:${port}/santa-live/`); await p.waitForSelector("[data-sharp='1']", { state: 'attached' }); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/ui-home-${w}.png` })
    await p.getByRole('button', { name: 'When does he reach me?' }).click(); await p.waitForTimeout(500); await p.screenshot({ path: `shots/ui-pick-${w}.png` })
    await p.getByLabel('Your city').fill('jobu'); await p.waitForTimeout(100); await p.getByLabel('Your city').fill('joha'); await p.keyboard.press('Enter'); await p.waitForSelector('.cardview'); await p.getByLabel('First name for the picture').fill('Lerato'); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/ui-card-${w}.png` })
    const wa = await p.getByRole('link', { name: 'WhatsApp' }).getAttribute('href'); if (/Lerato/i.test(wa)) bad.push('the name leaked into the link'); console.log(decodeURIComponent(wa)); await p.keyboard.press('Escape'); await p.waitForTimeout(400); if (await p.locator('dialog').count()) bad.push('Escape did not close the sheet')
    await p.goto(`http://localhost:${port}/santa-live/${port === '5199' ? '' : 'to/lagos/'}`); await p.waitForSelector("[data-sharp='1']", { state: 'attached' }); await p.waitForTimeout(1500); await p.screenshot({ path: `shots/ui-to-${w}.png` }); console.log(await p.title())
  }))
} finally { await b.close() }
console.log(bad.length ? 'PROBLEMS\n' + [...new Set(bad)].join('\n') : 'no problems')
