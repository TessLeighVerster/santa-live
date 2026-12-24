// node tools/vias.mjs [seconds after the pass, default -2] : every landmark he flies past, phone size, on one sheet
import { spawnSync, spawn } from 'node:child_process'
import { RAW_ROUTE as ROUTE } from '../src/clock/route-data.ts'
const off = Number(process.argv[2] ?? -2), V = ROUTE.filter(p => p.type === 'VIA'), q = V.map(p => `?t=${new Date(Date.parse(p.at) + (off - 5) * 1000).toISOString().replace('.000', '')}&q=high`)
const part = (a, n) => new Promise(r => spawn('node', ['tools/shots.mjs', n, ...a, '--sizes', '390x844', '--dpr', '1', '--wait', '4500'], { stdio: 'inherit' }).on('exit', r))
await Promise.all([0, 1].map(async i => { const h = q.filter((_, k) => k % 2 === i); await part(h, 'via' + i) }))
const files = V.map((_, k) => `shots/via${k % 2}-${Math.floor(k / 2)}-390.png`); spawnSync('node', ['tools/sheet.mjs', 'shots/s1.png', '620', ...files.slice(0, 8)]); spawnSync('node', ['tools/sheet.mjs', 'shots/s2.png', '620', ...files.slice(8)]); console.log(V.map(p => p.id).join(' '))
