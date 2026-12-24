// node tools/stops.mjs [--sec 90] [--sizes 390x844] id id ... : each stop's scene as a visitor sees it, joined on sheets of six (shots/stops-1.png, -2.png ...)
import { spawn, spawnSync } from 'node:child_process'
import { RAW_ROUTE } from '../src/clock/route-data.ts'
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v }
const sec = Number(opt('sec', '90')), size = opt('sizes', '390x844'), out = opt('out', 'stops'), w = size.split('x')[0], S = RAW_ROUTE.filter(p => p.type === 'STOP' && (a.length ? a.includes(p.id) : true))
const run = (n, q) => new Promise(r => spawn('node', ['tools/shots.mjs', n, ...q, '--sizes', size, '--dpr', '1.5', '--wait', '9500'], { stdio: ['ignore', 'pipe', 'inherit'] }).on('exit', r).stdout.on('data', d => /error|warning|PAGE|never/i.test(d) && process.stdout.write(d)))
const files = []; for (let i = 0; i < S.length; i += 6) { const part = S.slice(i, i + 6), n = `${out}-p${i / 6}`; await run(n, part.map(p => `?t=${new Date(Date.parse(p.at) + sec * 1000).toISOString().replace('.000', '')}&q=high`)); const f = part.map((_, k) => `shots/${n}${part.length > 1 ? '-' + k : ''}-${w}.png`), o = `shots/${out}-${i / 6 + 1}.png`; spawnSync('node', ['tools/sheet.mjs', o, '760', ...f]); files.push(o + ': ' + part.map(p => p.id).join(' ')) }
console.log(files.join('\n'))
