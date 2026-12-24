// Fails the build when a recording has no full credit, or an on-screen fact has fewer than two sources.
import fs from 'node:fs'
const bad = [], need = ['stop', 'file', 'title', 'performer', 'place', 'source', 'licence', 'licenceUrl', 'songRights', 'checked'], ok = /^(public domain|pd|cc0|cc by(-sa)? \d)/i
const credits = fs.existsSync('data/music/credits.json') ? JSON.parse(fs.readFileSync('data/music/credits.json', 'utf8')) : []
for (const c of credits) { for (const k of need) if (!String(c[k] ?? '').trim()) bad.push(`music ${c.file ?? c.stop}: no ${k}`); if (!ok.test(c.licence ?? '')) bad.push(`music ${c.file}: licence "${c.licence}" is not allowed`); if (c.file && !fs.existsSync('public/' + c.file)) bad.push(`music ${c.file}: file missing`) }
if (fs.existsSync('public/audio')) for (const f of fs.readdirSync('public/audio')) if (!credits.some(c => c.file === 'audio/' + f) && !process.env.VITE_HOLD_MUSIC) bad.push(`public/audio/${f} has no credit`)
let facts = 0
for (const f of ['data/stops/', 'data/more/'].flatMap(p => fs.existsSync(p) ? fs.readdirSync(p).filter(x => x.endsWith('.json')).map(x => p + x) : [])) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const x of [...(d.facts ?? []), ...(d.greeting ? [d.greeting] : [])]) { if (f.startsWith('data/more/') && x.verified !== true) continue; /* not on the site until it is checked */ facts++; const s = x.sources ?? []; if (s.length < 2 || s.some(y => !/^https?:\/\//.test(y.url ?? '') || !y.quote || !y.checked)) bad.push(`${f}: "${(x.text ?? '').slice(0, 50)}" lacks two full sources`); if (x.verified !== true) bad.push(`${f}: "${(x.text ?? '').slice(0, 50)}" is not verified`); if (/everyone in/i.test(x.text)) bad.push(`${f}: says "everyone in"`) } }
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log(`${credits.length} recordings and ${facts} facts, all with sources`)
