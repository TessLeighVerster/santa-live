// Works out what Santa flies over, and makes the borders and place names for the zoomed-out globe.
//   node scripts/overflights.mjs [--list]
// Map data: Natural Earth 1:50m (public domain), downloaded once into .cache/geo/ and only ever read as JSON.
// Writes src/data/over.json, public/tex/borders.bin and src/data/names.json. Run it again if the route changes.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

// The site's own files import each other without ".ts", which Node needs spelled out.
registerHooks({
  resolve(id, context, next) {
    try { return next(id, context) } catch (e) { if (id.startsWith('.')) return next(id + '.ts', context); throw e }
  },
})
const { santaAt, latLonToVec, distanceKm, ROUTE, DEPART, HOME } = await import('../src/clock/clock.ts')

const ROOT = new URL('..', import.meta.url)
const CACHE = new URL('.cache/geo/', ROOT)
const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
mkdirSync(CACHE, { recursive: true })

async function layer(name) {
  const file = new URL(`${name}.geojson`, CACHE)
  if (!existsSync(file)) {
    const res = await fetch(`${SOURCE}${name}.geojson`)
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    const text = await res.text()
    JSON.parse(text)
    const part = new URL(`${name}.part`, CACHE)
    writeFileSync(part, text)
    renameSync(part, file)
  }
  return JSON.parse(readFileSync(file, 'utf8')).features.map(f => ({
    p: Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toUpperCase(), v])),
    g: f.geometry,
  }))
}

// ---------------------------------------------------------------- shapes

/** Polygons of a feature, each with its box, so that most can be ruled out at once. */
const shapes = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(rings => {
  let w = 180, e = -180, s = 90, n = -90
  for (const [x, y] of rings[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y) }
  return { rings, w, e, s, n }
})
const inRing = (x, y, ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j]
    if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside
  }
  return inside
}
const contains = (polys, x, y) => polys.some(o =>
  x >= o.w && x <= o.e && y >= o.s && y <= o.n && inRing(x, y, o.rings[0]) && !o.rings.slice(1).some(r => inRing(x, y, r)))

// ---------------------------------------------------------------- everyday names

/** Natural Earth's name to the everyday one, without "the". Anything not here is used as it stands. */
const EVERYDAY = {
  'United States of America': 'USA', 'United Kingdom': 'UK', "Côte d'Ivoire": 'Ivory Coast', eSwatini: 'Eswatini',
  'Dem. Rep. Congo': 'DR Congo', 'Central African Rep.': 'Central African Republic', 'Dominican Rep.': 'Dominican Republic',
  'S. Sudan': 'South Sudan', 'W. Sahara': 'Western Sahara', 'Eq. Guinea': 'Equatorial Guinea', 'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Solomon Is.': 'Solomon Islands', 'Marshall Is.': 'Marshall Islands', 'N. Mariana Is.': 'Northern Mariana Islands',
  'U.S. Virgin Is.': 'US Virgin Islands', 'British Virgin Is.': 'British Virgin Islands', 'Falkland Is.': 'Falkland Islands',
  'Cayman Is.': 'Cayman Islands', 'Turks and Caicos Is.': 'Turks and Caicos Islands', 'Faeroe Is.': 'Faroe Islands', 'Cook Is.': 'Cook Islands',
  'Pitcairn Is.': 'Pitcairn Islands', 'St. Vin. and Gren.': 'Saint Vincent and the Grenadines', 'St. Kitts and Nevis': 'Saint Kitts and Nevis',
  'Antigua and Barb.': 'Antigua and Barbuda', 'Fr. Polynesia': 'French Polynesia', 'São Tomé and Principe': 'São Tomé and Príncipe',
  'S. Geo. and the Is.': 'South Georgia', 'St-Martin': 'Saint Martin', 'St-Barthélemy': 'Saint Barthélemy', 'Wallis and Futuna Is.': 'Wallis and Futuna',
  'St. Pierre and Miquelon': 'Saint Pierre and Miquelon', 'Br. Indian Ocean Ter.': 'Chagos Islands', Vatican: 'Vatican City',
  'N. Cyprus': 'Cyprus', Somaliland: 'Somalia', // as on the United Nations map
}
/** Parts of a country that people know by their own name, or that Natural Earth files differently from the United Nations. */
const PARTS = {
  Crimea: 'Ukraine', Gaza: 'Palestine', 'West Bank': 'Palestine', 'French Guiana': 'French Guiana', Martinique: 'Martinique', Guadeloupe: 'Guadeloupe',
  Réunion: 'Réunion', Mayotte: 'Mayotte', 'Svalbard Is.': 'Svalbard', 'Jan Mayen I.': 'Jan Mayen', Azores: 'Azores', Madeira: 'Madeira', 'Canary Is.': 'Canary Islands',
  'Caribbean Netherlands': 'Caribbean Netherlands', Tokelau: 'Tokelau', 'Christmas I.': 'Christmas Island', 'Cocos Is.': 'Cocos Islands',
  'Galápagos Is.': 'Galápagos Islands',
}
const WITH_THE = new Set(['USA', 'UK', 'Philippines', 'Netherlands', 'United Arab Emirates', 'Bahamas', 'Gambia', 'Maldives', 'Seychelles', 'Comoros', 'Azores', 'Caribbean Netherlands'])
const LONG = { 'DR Congo': 'the Democratic Republic of the Congo', Congo: 'the Republic of the Congo' }
const spoken = n => LONG[n] ?? (WITH_THE.has(n) || /(Islands|Republic)$/.test(n) ? `the ${n}` : n)

/** Seas a child may meet in an atlas. */
const SEAS = new Set(['Arctic Ocean', 'Southern Ocean', 'Atlantic Ocean', 'Pacific Ocean', 'Indian Ocean', 'Black Sea', 'Philippine Sea', 'Tasman Sea',
  'Bay of Bengal', 'South China Sea', 'Arabian Sea', 'Beaufort Sea', 'Caribbean Sea', 'Gulf of Mexico', 'Labrador Sea', 'Hudson Bay', 'Caspian Sea', 'Baffin Bay',
  'Gulf of Alaska', 'Red Sea', 'Sea of Okhotsk', 'Persian Gulf', 'Mediterranean Sea', 'Coral Sea', 'Sea of Japan', 'Celebes Sea', 'Sulu Sea', 'Norwegian Sea',
  'Greenland Sea', 'Banda Sea', 'Bay of Biscay', 'Mozambique Channel', 'Gulf of Guinea', 'Baltic Sea', 'Barents Sea', 'North Sea', 'Irish Sea', 'Java Sea',
  'Andaman Sea', 'Yellow Sea', 'East China Sea', 'Arafura Sea', 'Timor Sea', 'Gulf of Thailand', 'Kara Sea', 'Laptev Sea', 'Bering Sea',
  'Gulf of Aden', 'Gulf of Oman', 'Gulf of California', 'English Channel', 'Adriatic Sea', 'Aegean Sea'])
/** Lesser known waters go by the name of the sea they belong to. Any not listed take the nearest known one. */
const PART_OF = {
  'Laccadive Sea': 'Arabian Sea', 'Gulf of Kutch': 'Arabian Sea', 'Gulf of Mannar': 'Indian Ocean', 'Great Australian Bight': 'Southern Ocean',
  'Tyrrhenian Sea': 'Mediterranean Sea', 'Ionian Sea': 'Mediterranean Sea', 'Balearic Sea': 'Mediterranean Sea', 'Gulf of Lion': 'Mediterranean Sea',
  'Strait of Gibraltar': 'Mediterranean Sea', 'Bay of Campeche': 'Gulf of Mexico', 'Gulf of Honduras': 'Caribbean Sea', 'Florida Strait': 'Atlantic Ocean',
  'Sargasso Sea': 'Atlantic Ocean', 'Gulf of Maine': 'Atlantic Ocean', 'Bay of Fundy': 'Atlantic Ocean', 'Chesapeake Bay': 'Atlantic Ocean',
  'Gulf of Saint Lawrence': 'Atlantic Ocean', 'Río de la Plata': 'Atlantic Ocean', 'San Jorge Gulf': 'Atlantic Ocean', 'Bristol Channel': 'Atlantic Ocean',
  'Sea of the Hebrides': 'Atlantic Ocean', 'Davis Strait': 'Labrador Sea', 'Hudson Strait': 'Labrador Sea', 'Ungava Bay': 'Labrador Sea', 'James Bay': 'Hudson Bay',
  'Chukchi Sea': 'Arctic Ocean', 'Melville Bay': 'Baffin Bay', 'Northwest Passage': 'Arctic Ocean', 'Viscount Melville Sound': 'Arctic Ocean', 'Amundsen Gulf': 'Beaufort Sea',
  'White Sea': 'Barents Sea', 'Gulf of Bothnia': 'Baltic Sea', 'Gulf of Finland': 'Baltic Sea', 'Luzon Strait': 'Philippine Sea', 'Bismarck Sea': 'Pacific Ocean',
  'Solomon Sea': 'Pacific Ocean', 'Bay of Plenty': 'Pacific Ocean', 'Seto Inland Sea': 'Pacific Ocean', 'Gulf of Panama': 'Pacific Ocean',
  'Molucca Sea': 'Pacific Ocean', 'Ceram Sea': 'Banda Sea', 'Makassar Strait': 'Java Sea', 'Gulf of Carpentaria': 'Arafura Sea', 'Great Barrier Reef': 'Coral Sea',
  'Gulf of Tonkin': 'South China Sea', 'Taiwan Strait': 'South China Sea', 'Singapore Strait': 'South China Sea', 'Strait of Malacca': 'Andaman Sea',
  'Bohai Sea': 'Yellow Sea', 'Korea Strait': 'Sea of Japan', 'Shelikhov Gulf': 'Sea of Okhotsk', 'Tikahtnu Inlet': 'Gulf of Alaska', 'Bristol Bay': 'Bering Sea',
  'Weddell Sea': 'Southern Ocean', 'Ross Sea': 'Southern Ocean', 'Scotia Sea': 'Southern Ocean', 'Drake Passage': 'Southern Ocean',
  'Bellingshausen Sea': 'Southern Ocean', 'Amundsen Sea': 'Southern Ocean',
}
/** Lakes open to the sea, which the outlines leave out: [name, west, south, east, north]. */
const LAKES = [['Venezuela', -72.3, 9, -70.9, 11]] // Lake Maracaibo

// ---------------------------------------------------------------- 1. what is under him

const lands = (await layer('ne_50m_admin_0_map_subunits')).map(({ p, g }) => ({ sub: p.NAME, admin: p.ADMIN, polys: shapes(g) }))
const units = await layer('ne_50m_admin_0_map_units')
const countries = await layer('ne_50m_admin_0_countries')
const unitOf = new Map(units.map(({ p }) => [p.SU_A3, p.NAME]))
const countryOf = new Map(countries.map(({ p }) => [p.ADMIN, p.NAME]))
for (const [i, { p }] of (await layer('ne_50m_admin_0_map_subunits')).entries()) {
  const country = countryOf.get(p.ADMIN)
  if (!country) throw new Error(`No country for ${p.NAME} (${p.ADMIN})`)
  lands[i].name = PARTS[p.NAME] ?? PARTS[unitOf.get(p.SU_A3)] ?? EVERYDAY[country] ?? country
}
const seas = (await layer('ne_50m_geography_marine_polys')).filter(({ p }) => SEAS.has(PART_OF[p.NAME_EN] ?? p.NAME_EN))
  .map(({ p, g }) => ({ name: `the ${PART_OF[p.NAME_EN] ?? p.NAME_EN}`, rank: p.FEATURECLA === 'ocean' ? 1 : 0, polys: shapes(g) }))
  .sort((a, b) => a.rank - b.rank) // a sea before the ocean it is part of
for (const s of seas) s.shore = s.polys.flatMap(o => o.rings.flatMap(r => r.filter(([, y]) => y > -89).map(([x, y]) => latLonToVec(y, x))))

const seaAt = (lat, lon) => {
  const hit = seas.find(s => contains(s.polys, lon, lat))
  if (hit) return hit.name
  const v = latLonToVec(lat, lon)
  let best = -2, name = ''
  for (const s of seas) for (const q of s.shore) { const d = v[0] * q[0] + v[1] * q[1] + v[2] * q[2]; if (d > best) { best = d; name = s.name } }
  return name
}
const landAt = (lat, lon) => {
  const l = lands.find(o => contains(o.polys, lon, lat))
  return l ? spoken(l.name) : LAKES.find(([, w, s, e, n]) => lon > w && lon < e && lat > s && lat < n)?.[0] ?? ''
}

const own = c => c.split(' and ').map(n => spoken(n === 'UAE' ? 'United Arab Emirates' : n)) // "Zambia and Zimbabwe" are two
const marks = ROUTE.filter(p => p.type === 'STOP' || p.type === 'VIA')
const NEAR_KM = 40

function under(ms) {
  const s = santaAt(ms)
  for (const p of [s.from, s.to]) {
    if (p.type !== 'STOP' && p.type !== 'VIA') continue
    if (distanceKm(p.v, s.v) > NEAR_KM) continue
    if (p.type === 'STOP') return own(p.country)[0]
    return landAt(s.lat, s.lon) || own(p.country)[0]
  }
  return landAt(s.lat, s.lon) || seaAt(s.lat, s.lon)
}

const end = Math.round((HOME - DEPART) / 1000), STEP = 5
let runs = []
{
  let last = under(DEPART)
  runs.push({ from: 0, name: last })
  for (let t = STEP; t <= end; t += STEP) {
    const now = under(DEPART + t * 1000)
    if (now === last) continue
    let a = t - STEP, b = t // find the second at which it changes
    while (b - a > 1) { const m = (a + b) >> 1; if (under(DEPART + m * 1000) === last) a = m; else b = m }
    runs.push({ from: b, name: last = now })
  }
}
const isSea = n => /^the .*(Ocean|Sea|Gulf|Bay|Channel)\b/.test(n) || /^the (Bay|Gulf|Sea) of /.test(n)
const length = i => (runs[i + 1]?.from ?? end) - runs[i].from
const join = () => { runs = runs.filter((r, i) => i === 0 || r.name !== runs[i - 1].name) }
/** A country he truly crosses, though quickly: not a second glimpse of one that he flies over just before or after. */
const quickCountry = i => !isSea(runs[i].name) && length(i) >= 5
  && !runs.some((r, k) => k !== i && r.name === runs[i].name && (k < i ? runs[i].from - runs[k + 1].from : r.from - runs[i + 1].from) < 600)
const raw = runs.length, INLET = 70
// The edge of a sea wanders, so a short spell of open ocean between two stretches of the same sea is still that sea.
runs = runs.filter((r, i) => !(/Ocean$/.test(r.name) && i > 0 && isSea(runs[i - 1].name) && runs[i - 1].name === runs[i + 1]?.name && length(i) < 180))
join()
const dropped = []
// Sounds and inlets: a minute or so of water between two stretches of one country is still that country, or the words flicker along a ragged coast.
runs = runs.filter((r, i) => {
  if (!(isSea(r.name) && i > 0 && runs[i - 1].name === runs[i + 1]?.name && !isSea(runs[i - 1].name) && length(i) <= INLET)) return true
  dropped.push(`${r.from}s ${r.name} (${length(i)}s)`)
  return false
})
join()
for (;;) {
  let pick = -1
  for (let i = 1; i < runs.length - 1; i++) if (length(i) < 12 && !quickCountry(i) && (pick < 0 || length(i) < length(pick))) pick = i
  if (pick < 0) break
  dropped.push(`${runs[pick].from}s ${runs[pick].name} (${length(pick)}s)`)
  if (length(pick - 1) >= length(pick + 1)) runs.splice(pick, 1)
  else { runs[pick + 1].from = runs[pick].from; runs.splice(pick, 1) }
  join()
}

const over = runs.map(r => [r.from, r.name])
const nameAt = ms => { let n = ''; for (const [t, name] of over) if (t * 1000 <= ms - DEPART) n = name; return n }
const wrong = marks.filter(p => !own(p.country).includes(nameAt(p.t)) || (p.type === 'STOP' && nameAt(p.leave) !== own(p.country)[0]))
if (wrong.length) throw new Error(`Wrong country at ${wrong.map(p => `${p.name}: ${nameAt(p.t)}`).join(', ')}`)
const odd = over.filter(([, n]) => !n || /\.|undefined|^the the/.test(n))
if (odd.length) throw new Error(`Odd names: ${odd.join('; ')}`)
writeFileSync(new URL('src/data/over.json', ROOT), JSON.stringify(over) + '\n')

// ---------------------------------------------------------------- 2. borders

const TOLERANCE = 0.04, PIECE = 1.5, SCALE = 180
const simplify = line => {
  const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1
  const todo = [[0, line.length - 1]]
  while (todo.length) {
    const [a, b] = todo.pop(), [ax, ay] = line[a], squash = Math.cos(ay * Math.PI / 180)
    const dx = (line[b][0] - ax) * squash, dy = line[b][1] - ay, len = dx * dx + dy * dy
    let far = 0, at = -1
    for (let i = a + 1; i < b; i++) {
      const px = (line[i][0] - ax) * squash, py = line[i][1] - ay
      const k = len ? Math.max(0, Math.min(1, (px * dx + py * dy) / len)) : 0
      const d = Math.hypot(px - k * dx, py - k * dy)
      if (d > far) { far = d; at = i }
    }
    if (far > TOLERANCE) { keep[at] = 1; todo.push([a, at], [at, b]) }
  }
  return line.filter((_, i) => keep[i])
}
const lines = []
let left = 0
// Only lines that are settled: not those the United Nations view (FCLASS_ISO) leaves out, nor Macao and Hong Kong, which are within China.
const settled = p => /^International boundary/.test(p.FEATURECLA) && (!p.FCLASS_ISO || /^International boundary/.test(p.FCLASS_ISO)) && !['B95', 'B96'].includes(p.BRK_A3)
for (const { p, g } of await layer('ne_50m_admin_0_boundary_lines_land')) {
  if (!settled(p)) { left++; continue }
  for (const part of g.type === 'LineString' ? [g.coordinates] : g.coordinates) {
    const line = simplify(part), out = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / PIECE)
      for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n])
    }
    const ints = out.map(([x, y]) => [Math.round(x * SCALE), Math.round(y * SCALE)]).filter((q, i, all) => !i || q[0] !== all[i - 1][0] || q[1] !== all[i - 1][1])
    if (ints.length > 1) lines.push(ints)
  }
}
const points = lines.reduce((n, l) => n + l.length, 0)
const head = Math.ceil((4 + lines.length * 2) / 4) * 4
const bin = Buffer.alloc(head + points * 4)
bin.writeUInt32LE(lines.length, 0)
let at = head
lines.forEach((l, i) => { bin.writeUInt16LE(l.length, 4 + i * 2); for (const [x, y] of l) { bin.writeInt16LE(x, at); bin.writeInt16LE(y, at + 2); at += 4 } })
writeFileSync(new URL('public/tex/borders.bin', ROOT), bin)

// ---------------------------------------------------------------- 3. names

const RANK_1 = new Set(['USA', 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Peru', 'Greenland', 'Iceland', 'UK', 'France', 'Spain', 'Germany', 'Italy', 'Russia', 'Turkey',
  'Egypt', 'Algeria', 'Nigeria', 'Kenya', 'DR Congo', 'South Africa', 'Saudi Arabia', 'Iran', 'India', 'China', 'Kazakhstan', 'Japan', 'Indonesia', 'Philippines', 'Australia',
  'New Zealand', 'Antarctica'])
/** Too small to label on a globe, or already covered by the country that the United Nations map shows. */
const NO_LABEL = new Set(['N. Cyprus', 'Somaliland', 'Siachen Glacier', 'Åland', 'Jersey', 'Guernsey', 'Isle of Man', 'St-Martin', 'St-Barthélemy', 'Sint Maarten', 'Anguilla',
  'Montserrat', 'Br. Indian Ocean Ter.', 'Heard I. and McDonald Is.', 'Ashmore and Cartier Is.', 'Indian Ocean Ter.', 'Norfolk Island', 'Wallis and Futuna Is.',
  'St. Pierre and Miquelon', 'Fr. S. Antarctic Lands', 'Macao', 'Hong Kong', 'Aruba', 'Curaçao', 'Turks and Caicos Is.', 'British Virgin Is.', 'U.S. Virgin Is.', 'Cayman Is.',
  'Pitcairn Is.', 'Niue', 'Saint Helena', 'N. Mariana Is.', 'S. Geo. and the Is.', 'Guam'])
const EXTRA = new Set(['French Guiana', 'Svalbard Is.'])
/** Small places that Natural Earth would show early, and small ones where he lands. */
const RANK_3 = new Set(['Samoa', 'Rwanda', 'Puerto Rico', 'Costa Rica', 'Svalbard', 'Kiribati', 'Dominican Republic',
  'Israel', 'Palestine', 'Taiwan', 'Western Sahara']) // neighbours in a dispute appear together, or as early as places their size
const RANK_4 = new Set(['Dominica', 'Grenada', 'Bermuda', 'Bahrain'])
const names = [], adrift = []
const tenth = x => Math.round(x * 10) / 10
const label = ({ p, g }, name) => {
  const rank = RANK_1.has(name) ? 1 : RANK_3.has(name) ? 3 : RANK_4.has(name) ? 4 : p.MIN_LABEL <= 3 ? 2 : p.MIN_LABEL <= 4 ? 3 : 4
  let lat = tenth(p.LABEL_Y), lon = tenth(p.LABEL_X)
  const polys = shapes(g)
  if (!contains(polys, lon, lat)) { lat = Math.round(p.LABEL_Y * 100) / 100; lon = Math.round(p.LABEL_X * 100) / 100 }
  if (!contains(polys, lon, lat)) { // a point in the sea between islands: use the middle of the largest one
    const o = polys.reduce((a, b) => (b.e - b.w) * (b.n - b.s) > (a.e - a.w) * (a.n - a.s) ? b : a)
    let best = -1
    for (let i = 1; i < 40; i++) for (let k = 1; k < 40; k++) {
      const x = o.w + (o.e - o.w) * i / 40, y = o.s + (o.n - o.s) * k / 40
      if (!inRing(x, y, o.rings[0])) continue
      const d = Math.min(...o.rings[0].map(([a, b]) => Math.hypot((a - x) * Math.cos(y * Math.PI / 180), b - y)))
      if (d > best) { best = d; lat = Math.round(y * 100) / 100; lon = Math.round(x * 100) / 100 }
    }
    adrift.push(`${name} ${lat},${lon}`)
  }
  names.push([name, lat, lon, rank])
}
for (const f of countries) if (!NO_LABEL.has(f.p.NAME)) label(f, EVERYDAY[f.p.NAME] ?? f.p.NAME)
for (const f of units) if (EXTRA.has(f.p.NAME)) label(f, PARTS[f.p.NAME])
names.sort((a, b) => a[3] - b[3] || a[0].localeCompare(b[0], 'en'))
names.push(['Arctic Ocean', 83, -165, 1], ['North Atlantic Ocean', 32, -42, 1], ['South Atlantic Ocean', -28, -14, 1], ['North Pacific Ocean', 30, -165, 1],
  ['South Pacific Ocean', -30, -125, 1], ['Indian Ocean', -22, 80, 1], ['Southern Ocean', -62, 100, 1])
writeFileSync(new URL('src/data/names.json', ROOT), JSON.stringify(names) + '\n')

// ---------------------------------------------------------------- report

const size = f => readFileSync(new URL(f, ROOT)).length
const clock = s => new Date(DEPART + s * 1000).toISOString().slice(11, 19)
console.log(`over.json     ${over.length} pieces (from ${raw}), ${new Set(over.map(o => o[1])).size} names, ${size('src/data/over.json')} bytes`)
console.log(`borders.bin   ${lines.length} lines, ${points} points, ${left} unsettled lines left out, ${size('public/tex/borders.bin')} bytes`)
console.log(`names.json    ${names.length} names, ${size('src/data/names.json')} bytes; label moved ashore: ${adrift.join(', ') || 'none'}`)
if (process.argv.includes('--list')) {
  const place = s => { const { lat, lon } = santaAt(DEPART + s * 1000); return `${lat.toFixed(1)},${lon.toFixed(1)}` }
  console.log(over.map(([t, n], i) => `${clock(t)} ${String((over[i + 1]?.[0] ?? end) - t).padStart(5)}s  ${n}  (from ${place(t)})`).join('\n'))
  console.log(`\nMerged away: ${dropped.join('; ')}`)
  console.log(`\n${[1, 2, 3, 4].map(r => `${r}: ${names.filter(n => n[3] === r).map(n => n[0]).join(', ')}`).join('\n')}`)
}
