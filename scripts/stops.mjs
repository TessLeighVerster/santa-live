// data/stops/*.json -> src/data/stops.json : only what visitors see (sentence, names of its sources, greeting, ambience).
// Source addresses stay in the repo and are not links on the site: some of those pages talk to adults about how presents are arranged.
import fs from 'node:fs'
const out = {}
for (const f of fs.readdirSync('data/stops').filter(x => x.endsWith('.json')).sort()) { const d = JSON.parse(fs.readFileSync('data/stops/' + f, 'utf8')), S = s => [...new Set(s.map(x => x.publisher || x.title || new URL(x.url).hostname.replace(/^www\./, '')))]; out[d.id] = { facts: (d.facts ?? []).filter(x => x.verified === true).map(x => ({ text: x.text, sources: S(x.sources) })), greeting: d.greeting?.verified === true ? { text: d.greeting.text, language: d.greeting.language, meaning: d.greeting.meaning } : null, other: d.otherDate ?? null, palette: d.palette, ambience: d.ambience ?? [] } }
fs.mkdirSync('src/data', { recursive: true }); fs.writeFileSync('src/data/stops.json', JSON.stringify(out)); console.log(Object.keys(out).length, 'stops for the site')
