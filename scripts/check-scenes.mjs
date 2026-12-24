// Every approved scene must exist, unpack whole, and stay under 1.2 MB, with its landmark and facts present.
import fs from 'node:fs'; import zlib from 'node:zlib'
const ready = JSON.parse(fs.readFileSync('src/data/ready.json')), stops = JSON.parse(fs.readFileSync('src/data/stops.json')), bad = []
for (const id of ready) { const f = `public/pl/${id}.bin`; if (!fs.existsSync(f)) { bad.push(`${id}: no scene`); continue } const b = fs.readFileSync(f); if (b.length > 1.2e6) bad.push(`${id}: ${Math.round(b.length / 1000)} KB`); try { if (b[0] === 0x1f) zlib.gunzipSync(b) } catch (e) { bad.push(`${id}: damaged file, ${e.message}`) } if (!fs.existsSync(`public/lm/${id}.bin`)) bad.push(`${id}: no landmark`); if (!stops[id]?.facts?.length) bad.push(`${id}: no facts`) }
if (bad.length) { console.error('Scene check failed:\n' + bad.join('\n')); process.exit(1) } console.log(`Scenes: ${ready.length} approved, all whole.`)
