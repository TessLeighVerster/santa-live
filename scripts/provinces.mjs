// Works out which province or state Santa is over and what the clock there says, and makes the province lines and names for the globe.
//   node scripts/provinces.mjs [--list]
// Map data: Natural Earth 1:10m "admin 1 states and provinces" (public domain), downloaded once into .cache/geo/ and only ever read as JSON.
// Needs src/data/over.json, so run scripts/overflights.mjs first. Run both again if the route changes.
// Writes src/data/below.json, public/tex/states.bin, src/data/state-names.json and src/data/midnights.json.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

// The site's own files import each other without ".ts", which Node needs spelled out.
registerHooks({
  resolve(id, context, next) {
    try { return next(id, context) } catch (e) { if (id.startsWith('.')) return next(id + '.ts', context); throw e }
  },
})
const { santaAt, latLonToVec, distanceKm, ROUTE, STOPS, DEPART, HOME } = await import('../src/clock/clock.ts')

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
  return JSON.parse(readFileSync(file, 'utf8')).features.filter(f => f.geometry).map(f => ({
    p: Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toUpperCase(), v])),
    g: f.geometry,
  }))
}

// ---------------------------------------------------------------- shapes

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

/**
 * The countries whose provinces are shown, keyed by Natural Earth's code.
 *   by      the property to group by, where the everyday unit is larger than Natural Earth's (Lazio, not the province of Latina)
 *   name    Natural Earth's name to the everyday English one; anything not here is used as it stands
 *   end     a word to add to names that are only a direction, such as "Central"
 *   only    just these, by everyday name
 *   skip    no text and no label, by everyday name: out of date, a dispute between countries, or a holy place
 *   noLine  no line along these either
 *   lines   false: too small, or too much changed since the map was made, to draw
 *   labels  false: only named in words, never on the globe
 * Left out altogether, so that only the country is named:
 *   changed since the map was made: Algeria, Morocco, Mali, Burkina Faso, DR Congo, Angola, Vietnam, Kenya, South Sudan, Indonesia, Uganda;
 *   very small or little known to visitors: Thailand, Turkey, Iraq, Oman, Tunisia, Czechia, Switzerland, Hungary, Croatia, Slovakia, Uruguay, Paraguay and all smaller countries;
 *   near a dispute: Azerbaijan, Armenia, Georgia, Guyana, Pakistan, Taiwan, and Russia but for its far east.
 */
const SHOWN = {
  USA: { skip: ['District of Columbia'] },
  CAN: { name: { Québec: 'Quebec' } },
  MEX: { name: { México: 'State of Mexico', 'Distrito Federal': 'Mexico City' } },
  CUB: { name: { 'Ciudad de la Habana': 'Havana' }, skip: ['Isla de la Juventud'] },
  COL: { name: { Bogota: 'Bogotá' }, skip: ['San Andrés y Providencia'] },
  VEN: { name: { Vargas: 'La Guaira', 'Distrito Capital': 'Capital District' }, skip: ['Dependencias Federales'] },
  PER: { name: { 'Lima Province': 'Lima' } },
  BOL: { name: { 'El Beni': 'Beni' } },
  CHL: { name: { 'Arica y Parinacota': 'Arica and Parinacota', 'Región Metropolitana de Santiago': 'Santiago', "Libertador General Bernardo O'Higgins": "O'Higgins", 'La Araucanía': 'Araucanía', 'Bío-Bío': 'Biobío', 'Aisén del General Carlos Ibáñez del Campo': 'Aysén', 'Magallanes y Antártica Chilena': 'Magallanes' } },
  ARG: { name: { 'Ciudad de Buenos Aires': 'Buenos Aires' }, skip: ['Tierra del Fuego'] },
  BRA: { name: { 'Distrito Federal': 'Federal District' } },
  GRL: { name: { 'Kommuneqarfik Sermersooq': 'Sermersooq', 'Kommune Kujalleq': 'Kujalleq', 'Qeqqata Kommunia': 'Qeqqata', Nationalparken: 'Northeast Greenland National Park' }, skip: ['Qaasuitsup Kommunia', 'Pituffik'] },
  GBR: { by: 'GEONUNIT' },
  FRA: { by: 'REGION', name: { Bretagne: 'Brittany', Normandie: 'Normandy', Corse: 'Corsica', 'Bourgogne-Franche-Comté': 'Burgundy-Franche-Comté', "Provence-Alpes-Côte-d'Azur": "Provence-Alpes-Côte d'Azur" }, skip: ['Guyane française', 'Martinique', 'Guadeloupe', 'Réunion', 'Mayotte'] },
  ESP: { by: 'REGION', name: { 'Foral de Navarra': 'Navarre', 'País Vasco': 'Basque Country', Aragón: 'Aragon', Cataluña: 'Catalonia', Andalucía: 'Andalusia', 'Castilla y León': 'Castile and León', 'Castilla-La Mancha': 'Castile-La Mancha', Valenciana: 'Valencia', 'Islas Baleares': 'Balearic Islands', 'Canary Is.': 'Canary Islands' }, skip: ['Ceuta', 'Melilla'] },
  ITA: { by: 'REGION', name: { "Valle d'Aosta": 'Aosta Valley', Piemonte: 'Piedmont', Lombardia: 'Lombardy', 'Trentino-Alto Adige': 'Trentino-South Tyrol', Toscana: 'Tuscany', Sardegna: 'Sardinia' } },
  DEU: { name: { Sachsen: 'Saxony', Bayern: 'Bavaria', 'Rheinland-Pfalz': 'Rhineland-Palatinate', Niedersachsen: 'Lower Saxony', 'Nordrhein-Westfalen': 'North Rhine-Westphalia', Hessen: 'Hesse', Thüringen: 'Thuringia', 'Sachsen-Anhalt': 'Saxony-Anhalt', 'Mecklenburg-Vorpommern': 'Mecklenburg-Western Pomerania' } },
  AUT: { name: { Niederösterreich: 'Lower Austria', Oberösterreich: 'Upper Austria', Tirol: 'Tyrol', Kärnten: 'Carinthia', Steiermark: 'Styria', Wien: 'Vienna' } },
  POL: { name: { Silesian: 'Silesia', Subcarpathian: 'Subcarpathia', 'Lower Silesian': 'Lower Silesia', Podlachian: 'Podlaskie', 'Warmian-Masurian': 'Warmia-Masuria', 'West Pomeranian': 'West Pomerania', Pomeranian: 'Pomerania', Masovian: 'Mazovia', 'Kuyavian-Pomeranian': 'Kuyavia-Pomerania' } },
  UKR: { name: { Kiev: 'Kyiv', 'Kiev City': 'Kyiv', Odessa: 'Odesa', Mykolayiv: 'Mykolaiv', Transcarpathia: 'Zakarpattia', "Ivano-Frankivs'k": 'Ivano-Frankivsk', Vinnytsya: 'Vinnytsia', "L'viv": 'Lviv', "Khmel'nyts'kyy": 'Khmelnytskyi', "Ternopil'": 'Ternopil', "Dnipropetrovs'k": 'Dnipropetrovsk' },
    skip: ["Luhans'k", "Donets'k", 'Kherson', 'Zaporizhzhya'], noLine: ["Luhans'k", "Donets'k", 'Kherson', 'Zaporizhzhya'] },
  ZAF: {},
  NAM: { name: { Caprivi: 'Zambezi Region' }, skip: ['Kavango'] },
  BWA: { end: 'District', skip: ['North-West', 'South-East', 'Gaborone', 'Jwaneng', 'Francistown', 'Lobatse', 'Selebi-Phikwe', 'Sowa'], noLine: ['Gaborone', 'Jwaneng', 'Francistown', 'Lobatse', 'Selebi-Phikwe', 'Sowa'] },
  ZWE: { end: 'Province' },
  ZMB: { end: 'Province' },
  NGA: { name: { Niger: 'Niger State', Delta: 'Delta State', Rivers: 'Rivers State', Plateau: 'Plateau State', 'Cross River': 'Cross River State', Nassarawa: 'Nasarawa', 'Federal Capital Territory': 'Abuja' } },
  NER: {},
  ETH: { name: { Oromiya: 'Oromia', 'Benshangul-Gumaz': 'Benishangul-Gumuz', 'Gambela Peoples': 'Gambela', 'Harari People': 'Harari', Somali: 'Somali Region' }, skip: ['Southern Nations, Nationalities and Peoples'], noLine: ['Southern Nations, Nationalities and Peoples'], noPair: [['Tigray', 'Amhara']] },
  SDN: { end: 'State', name: { 'North Kordufan': 'North Kordofan', Gedarif: 'Gedaref', 'River Nile': 'River Nile State', 'Blue Nile': 'Blue Nile State', 'White Nile': 'White Nile State' }, skip: ['Red Sea', 'South Kordufan', 'Southern Darfur', 'Western Darfur', 'Eastern Darfur', 'Central Darfur', 'North Darfur'], noLine: ['South Kordufan', 'Southern Darfur', 'Western Darfur', 'Eastern Darfur', 'Central Darfur'] },
  EGY: { lines: false, labels: false, // the middle of Giza is far out in the desert, nowhere near its pyramids
    only: ['Giza', 'New Valley', 'Matrouh', 'Aswan'], name: { 'Al Jizah': 'Giza', 'Al Wadi at Jadid': 'New Valley', Matruh: 'Matrouh' } },
  GHA: { lines: false, only: ['Greater Accra', 'Ashanti'] },
  TZA: { lines: false, labels: false, only: ['Kilimanjaro'] }, // the middle of the region is 130 km from the mountain
  SAU: { name: { 'Ash Sharqiyah': 'Eastern Province', 'Al Hudud ash Shamaliyah': 'Northern Borders', 'Al Jawf': 'Al Jouf', '`Asir': 'Asir', Jizan: 'Jazan', 'Ar Riyad': 'Riyadh', 'Al Quassim': 'Qassim' }, skip: ['Makkah', 'Al Madinah'] },
  ARE: { lines: false, only: ['Dubai', 'Sharjah', 'Abu Dhabi'], name: { Dubay: 'Dubai' } },
  IRN: { name: { 'West Azarbaijan': 'West Azerbaijan', 'East Azarbaijan': 'East Azerbaijan', Ardebil: 'Ardabil', Kordestan: 'Kurdistan Province', Esfahan: 'Isfahan', 'Chahar Mahall and Bakhtiari': 'Chaharmahal and Bakhtiari', 'Kohgiluyeh and Buyer Ahmad': 'Kohgiluyeh and Boyer-Ahmad' } },
  IND: { name: { Kerala: 'Keralam', 'Andaman and Nicobar': 'Andaman and Nicobar Islands' }, skip: ['Jammu and Kashmir', 'Ladakh', 'Arunachal Pradesh', 'Chandigarh', 'Puducherry', 'Dadra and Nagar Haveli and Daman and Diu'], noLine: ['Jammu and Kashmir', 'Ladakh', 'Arunachal Pradesh', 'Puducherry', 'Dadra and Nagar Haveli and Daman and Diu'] },
  BGD: { name: { Chittagong: 'Chattogram', Barisal: 'Barishal' }, skip: ['Dhaka'] },
  MMR: { name: { Kayin: 'Kayin State', Chin: 'Chin State', Mon: 'Mon State', Kayah: 'Kayah State', Kachin: 'Kachin State', Shan: 'Shan State', Rakhine: 'Rakhine State' } },
  KHM: { lines: false, only: ['Siem Reap'], name: { Siemréab: 'Siem Reap' } },
  CHN: { name: { 'Inner Mongol': 'Inner Mongolia' }, skip: ['Xizang', 'Xinjiang', 'Qinghai', 'Paracel Islands'], noLine: ['Xizang', 'Xinjiang', 'Paracel Islands'] },
  KOR: {},
  JPN: { name: { Ōita: 'Oita', Kōchi: 'Kochi', Hyōgo: 'Hyogo', Kyōto: 'Kyoto', Ōsaka: 'Osaka', Hokkaidō: 'Hokkaido' } },
  PHL: { by: 'REGION', name: { 'National Capital Region': 'Metro Manila', 'Cordillera Administrative Region (CAR)': 'Cordillera', 'MIMAROPA (Region IV-B)': 'Mimaropa', 'CALABARZON (Region IV-A)': 'Calabarzon', 'Dinagat Islands (Region XIII)': 'Caraga' }, tidy: n => n.replace(/ \(Region .*\)$/, ''), skip: ['Autonomous Region in Muslim Mindanao (ARMM)', 'SOCCSKSARGEN (Region XII)', 'Western Visayas (Region VI)', 'Central Visayas (Region VII)'] },
  PNG: { end: 'Province', name: { 'National Capital District': 'Port Moresby', Northern: 'Oro', 'North Solomons': 'Bougainville' }, skip: ['Southern Highlands', 'Western Highlands'] },
  RUS: { lines: false, only: ['Chukotka'], name: { 'Chukchi Autonomous Okrug': 'Chukotka' } },
  AUS: { skip: ['Jervis Bay Territory', 'Macquarie Island', 'Lord Howe Island'] },
  NZL: { name: { 'Marlborough District': 'Marlborough', 'Nelson City': 'Nelson', 'Tasman District': 'Tasman', 'Gisborne District': 'Gisborne', 'Manawatu-Wanganui': 'Manawatū-Whanganui' }, skip: ['Auckland Islands', 'Campbell Islands', 'Antipodes Islands', 'Chatham Islands Territory', 'Kermadec Islands', 'Tokelau', 'The Snares', 'Three Kings Islands'] },
}
/** Only a direction, which means nothing without the word that follows it. */
const DIRECTION = /^(North|South|East|West|Northern|Southern|Eastern|Western|Central|North-West|North-East|South-East|South-West|North-Western|Northwestern|Midlands|Gulf)$/

// ---------------------------------------------------------------- time zones

/** The zone of each country or part that he flies over, by its name in over.json. Those with several are worked out below. */
const ZONE = {
  Kiribati: 'Pacific/Kiritimati', 'New Zealand': 'Pacific/Auckland', Fiji: 'Pacific/Fiji', 'Papua New Guinea': 'Pacific/Port_Moresby', Japan: 'Asia/Tokyo', 'South Korea': 'Asia/Seoul',
  'the Philippines': 'Asia/Manila', Vietnam: 'Asia/Ho_Chi_Minh', Cambodia: 'Asia/Phnom_Penh', Thailand: 'Asia/Bangkok', Myanmar: 'Asia/Yangon', Bangladesh: 'Asia/Dhaka', India: 'Asia/Kolkata',
  Oman: 'Asia/Muscat', 'the United Arab Emirates': 'Asia/Dubai', Iran: 'Asia/Tehran', Azerbaijan: 'Asia/Baku', Armenia: 'Asia/Yerevan', Georgia: 'Asia/Tbilisi', Turkey: 'Europe/Istanbul', Iraq: 'Asia/Baghdad',
  'Saudi Arabia': 'Asia/Riyadh', Eritrea: 'Africa/Asmara', Ethiopia: 'Africa/Addis_Ababa', Kenya: 'Africa/Nairobi', Tanzania: 'Africa/Dar_es_Salaam', Sudan: 'Africa/Khartoum', 'South Sudan': 'Africa/Juba',
  Egypt: 'Africa/Cairo', Ukraine: 'Europe/Kyiv', 'the Central African Republic': 'Africa/Bangui', Zambia: 'Africa/Lusaka', Zimbabwe: 'Africa/Harare', Botswana: 'Africa/Gaborone',
  'South Africa': 'Africa/Johannesburg', Namibia: 'Africa/Windhoek', Nigeria: 'Africa/Lagos', Niger: 'Africa/Niamey', Algeria: 'Africa/Algiers', Tunisia: 'Africa/Tunis', Italy: 'Europe/Rome', Croatia: 'Europe/Zagreb',
  'Bosnia and Herzegovina': 'Europe/Sarajevo', Hungary: 'Europe/Budapest', Slovakia: 'Europe/Bratislava', Poland: 'Europe/Warsaw', Czechia: 'Europe/Prague', Germany: 'Europe/Berlin', Switzerland: 'Europe/Zurich',
  France: 'Europe/Paris', Spain: 'Europe/Madrid', 'the UK': 'Europe/London', Mali: 'Africa/Bamako', 'Burkina Faso': 'Africa/Ouagadougou', Ghana: 'Africa/Accra', Morocco: 'Africa/Casablanca', Portugal: 'Europe/Lisbon',
  Iceland: 'Atlantic/Reykjavik', 'Cabo Verde': 'Atlantic/Cape_Verde', Argentina: 'America/Argentina/Buenos_Aires', Paraguay: 'America/Asuncion', Uruguay: 'America/Montevideo', Bolivia: 'America/La_Paz',
  Peru: 'America/Lima', Venezuela: 'America/Caracas', 'Puerto Rico': 'America/Puerto_Rico', Colombia: 'America/Bogota', Jamaica: 'America/Jamaica', Cuba: 'America/Havana', 'American Samoa': 'Pacific/Pago_Pago',
}
const all = (zone, names) => Object.fromEntries(names.split(', ').map(n => [n, zone]))
/** Countries with several zones: by Natural Earth's name of the province, sometimes split by a line within it. A province that is not here stops the script. */
const ZONES = {
  'the USA': {
    ...all('America/New_York', 'Maine, New Hampshire, Vermont, Massachusetts, Rhode Island, Connecticut, New York, New Jersey, Pennsylvania, Delaware, Maryland, District of Columbia, Virginia, West Virginia, North Carolina, South Carolina, Georgia, Ohio'),
    ...all('America/Chicago', 'Alabama, Mississippi, Louisiana, Arkansas, Missouri, Iowa, Minnesota, Wisconsin, Illinois, Oklahoma'),
    ...all('America/Denver', 'Montana, Wyoming, Colorado, Utah, New Mexico'),
    ...all('America/Los_Angeles', 'Washington, California'),
    Arizona: 'America/Phoenix', Hawaii: 'Pacific/Honolulu',
    Florida: (_, lon) => lon < -85.1 ? 'America/Chicago' : 'America/New_York',
    Texas: (_, lon) => lon < -104.92 ? 'America/Denver' : 'America/Chicago', // El Paso and Hudspeth counties
    Nevada: (lat, lon) => lon > -114.1 && lat > 40.6 && lat < 40.85 ? 'America/Denver' : 'America/Los_Angeles', // West Wendover
    Idaho: lat => lat < 45.45 ? 'America/Boise' : 'America/Los_Angeles',
    Oregon: (lat, lon) => lon > -118.21 && lat > 42.45 && lat < 44.45 ? 'America/Boise' : 'America/Los_Angeles', // most of Malheur County
    Alaska: (lat, lon) => lat < 54 && (lon < -169.5 || lon > 170) ? 'America/Adak' : 'America/Anchorage', // the western Aleutian Islands
  },
  Canada: {
    ...all('America/Vancouver', 'British Columbia'), ...all('America/Whitehorse', 'Yukon'), ...all('America/Edmonton', 'Alberta'), ...all('America/Regina', 'Saskatchewan'), ...all('America/Winnipeg', 'Manitoba'),
    ...all('America/Toronto', 'Québec'), ...all('America/Halifax', 'New Brunswick, Nova Scotia, Prince Edward Island'), Ontario: (_, lon) => lon < -90 ? 'America/Winnipeg' : 'America/Toronto',
    'Newfoundland and Labrador': (lat, lon) => lat > 51.7 && lon < -55.6 ? 'America/Goose_Bay' : 'America/St_Johns',
  },
  Mexico: {
    ...all('America/Mexico_City', 'Coahuila, Tamaulipas, Nuevo León, Campeche, Tabasco, Chiapas, Colima, Yucatán, Veracruz, Jalisco, Michoacán, Guerrero, Oaxaca, México, Puebla, Morelos, Querétaro, Hidalgo, Guanajuato, San Luis Potosí, Zacatecas, Aguascalientes, Durango, Tlaxcala, Distrito Federal'),
    ...all('America/Mazatlan', 'Sinaloa, Nayarit, Baja California Sur'), Chihuahua: 'America/Chihuahua', Sonora: 'America/Hermosillo', 'Baja California': 'America/Tijuana', 'Quintana Roo': 'America/Cancun',
  },
  Brazil: {
    ...all('America/Sao_Paulo', 'Rio Grande do Sul, Paraná, Santa Catarina, Espírito Santo, Rio de Janeiro, São Paulo, Goiás, Distrito Federal, Minas Gerais'),
    ...all('America/Fortaleza', 'Maranhão, Piauí, Ceará, Rio Grande do Norte, Paraíba'), ...all('America/Recife', 'Pernambuco'), ...all('America/Maceio', 'Alagoas, Sergipe'), ...all('America/Belem', 'Pará, Amapá'),
    ...all('America/Bahia', 'Bahia'), ...all('America/Araguaina', 'Tocantins'), ...all('America/Cuiaba', 'Mato Grosso'), ...all('America/Campo_Grande', 'Mato Grosso do Sul'),
    ...all('America/Porto_Velho', 'Rondônia'), ...all('America/Boa_Vista', 'Roraima'), ...all('America/Rio_Branco', 'Acre'),
    // The law draws a straight line from Tabatinga to Porto Acre. West of it is an hour behind Manaus.
    Amazonas: (lat, lon) => lon < -69.94 + (lat + 4.25) * (-67.53 + 69.94) / (-9.59 + 4.25) ? 'America/Eirunepe' : 'America/Manaus',
  },
  Australia: {
    Queensland: 'Australia/Brisbane', 'New South Wales': (lat, lon) => lon < 141.9 && lat > -32.6 ? 'Australia/Broken_Hill' : 'Australia/Sydney', ...all('Australia/Melbourne', 'Victoria'), ...all('Australia/Sydney', 'Australian Capital Territory, Jervis Bay Territory'),
    Tasmania: 'Australia/Hobart', 'South Australia': 'Australia/Adelaide', 'Northern Territory': 'Australia/Darwin', 'Western Australia': 'Australia/Perth',
  },
  'the Democratic Republic of the Congo': {
    ...all('Africa/Lubumbashi', 'Orientale, Sud-Kivu, Nord-Kivu, Katanga, Kasaï-Occidental, Kasaï-Oriental, Maniema'), ...all('Africa/Kinshasa', 'Équateur, Bandundu, Kinshasa City, Bas-Congo'),
  },
  Greenland: { ...all('America/Nuuk', 'Kommuneqarfik Sermersooq, Kommune Kujalleq, Qeqqata Kommunia'), Pituffik: 'America/Thule', Nationalparken: 'America/Danmarkshavn', 'Qaasuitsup Kommunia': (_, lon) => lon < -67 ? 'America/Thule' : 'America/Nuuk' },
  Chile: { ...all('America/Santiago', "Arica y Parinacota, Tarapacá, Antofagasta, Atacama, Coquimbo, Región Metropolitana de Santiago, Valparaíso, Maule, Libertador General Bernardo O'Higgins, Ñuble, La Araucanía, Bío-Bío, Los Ríos, Los Lagos") },
  Russia: { 'Chukchi Autonomous Okrug': 'Asia/Anadyr' },
}
/**
 * Changes for this winter that came after the time zone database in Node 24 (2026c), from the notes of releases 2026d, e and f:
 * Cuba did not put its clocks back on 1 November 2026, and Manitoba and the Northwest Territories have stopped changing theirs.
 * All other zones were compared with 2026f for this night on 24 December 2026 and are the same.
 */
const LATER = { 'America/Havana': -240, 'America/Winnipeg': -300, 'America/Rainy_River': -300, 'America/Inuvik': -360 }
/** Minutes east of UTC in a zone at a moment of this night, from the time zone database that comes with Node. */
const formats = new Map()
const offsetIn = (tz, ms) => {
  if (tz in LATER) return LATER[tz]
  if (!formats.has(tz)) formats.set(tz, new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }))
  const p = Object.fromEntries(formats.get(tz).formatToParts(ms).map(x => [x.type, +x.value]))
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60_000) * 60_000) / 60_000)
}

// ---------------------------------------------------------------- 1. the province below him, and its clock

const OVER = JSON.parse(readFileSync(new URL('src/data/over.json', ROOT), 'utf8'))
const countryAt = s => { let n = OVER[0][1]; for (const [t, name] of OVER) if (t <= s) n = name; else break; return n }
const isSea = n => /^the .*(Ocean|Sea|Gulf|Bay|Channel)\b/.test(n) || /^the (Bay|Gulf|Sea) of /.test(n)
/** Natural Earth's codes for the names in over.json. */
const CODE = { 'the USA': 'USA', 'the UK': 'GBR', 'the United Arab Emirates': 'ARE', 'the Philippines': 'PHL', 'the Democratic Republic of the Congo': 'COD', 'the Central African Republic': 'CAF', 'South Sudan': 'SDS', 'Cabo Verde': 'CPV', Tanzania: 'TZA', Czechia: 'CZE' }

const units = (await layer('ne_10m_admin_1_states_provinces')).map(({ p, g }) => {
  const c = SHOWN[p.ADM0_A3], raw = c?.by ? p[c.by] : p.NAME
  let name = raw && (c?.name?.[raw] ?? c?.tidy?.(raw) ?? raw)
  if (name && DIRECTION.test(name)) name = c?.end ? `${name} ${c.end}` : null
  const show = !!c && !!name && !c.skip?.includes(raw) && (!c.only || c.only.includes(name))
  return { code: p.ADM0_A3, admin: p.ADMIN, ne: p.NAME, raw, name: show ? name : null, polys: shapes(g) }
})
for (const [code, c] of Object.entries(SHOWN)) { // a name in the lists above that no longer matches the map is a mistake
  const mine = units.filter(u => u.code === code), raws = new Set(mine.map(u => u.raw))
  const lost = [...Object.keys(c.name ?? {}), ...(c.skip ?? []), ...(c.noLine ?? []), ...(c.noPair ?? []).flat()].filter(n => !raws.has(n)).concat((c.only ?? []).filter(n => !mine.some(u => u.name === n)))
  if (!mine.length || lost.length) throw new Error(`Not on the map in ${code}: ${lost.join(', ')}`)
}
const ofCountry = new Map()
for (const n of new Set(OVER.map(o => o[1]))) {
  if (isSea(n)) continue
  const mine = units.filter(u => CODE[n] ? u.code === CODE[n] : u.admin === n || u.admin === n.replace(/^the /, ''))
  if (!mine.length) throw new Error(`No provinces on the map for ${n}: its code belongs in CODE`)
  ofCountry.set(n, mine)
}
const SHORE_KM = 150
/** The province at a point, or the nearest one of that country if the point is just off its coast. */
function unitAt(country, lat, lon) {
  const mine = ofCountry.get(country)
  const hit = mine.find(u => contains(u.polys, lon, lat))
  if (hit) return hit
  const squash = Math.cos(lat * Math.PI / 180)
  let best = SHORE_KM / 111, near = null
  for (const u of mine) for (const o of u.polys) {
    if (lat < o.s - best || lat > o.n + best) continue
    for (const [x, y] of o.rings[0]) { const d = Math.hypot((x - lon) * squash, y - lat); if (d < best) { best = d; near = u } }
  }
  return near
}
function zoneAt(country, unit, lat, lon) {
  if (ZONE[country]) return ZONE[country]
  const z = ZONES[country]?.[unit?.ne]
  if (!z) throw new Error(`No time zone for ${country}, ${unit?.ne ?? 'no province'} at ${lat.toFixed(2)}, ${lon.toFixed(2)}`)
  return typeof z === 'function' ? z(lat, lon) : z
}
const end = Math.round((HOME - DEPART) / 1000)
function under(s) {
  const at = santaAt(DEPART + Math.max(1, Math.min(end - 1, s)) * 1000) // the Pole itself is in every zone at once, so use the second beside it
  const country = countryAt(s)
  if (isSea(country)) return { country, name: null, off: Math.round(at.lon / 15) * 60 }
  const unit = unitAt(country, at.lat, at.lon)
  return { country, name: unit?.name ?? null, off: offsetIn(zoneAt(country, unit, at.lat, at.lon), DEPART + s * 1000) }
}
const same = (a, b) => a.country === b.country && a.name === b.name && a.off === b.off
const STEP = 5
let runs = [{ from: 0, ...under(0) }]
for (let t = STEP; t <= end; t += STEP) {
  const now = under(t)
  if (same(now, runs.at(-1))) continue
  let a = t - STEP, b = t // find the second at which it changes
  while (b - a > 1) { const m = (a + b) >> 1; if (same(under(m), runs.at(-1))) a = m; else b = m }
  runs.push({ from: b, ...under(b) })
  if (!same(under(b), now)) t = b // two changes within one step
}
const length = i => (runs[i + 1]?.from ?? end) - runs[i].from
const raw = runs.length, dropped = []
// Too short to read: the longer neighbour in the same country takes it over. A clock never moves to the next country or the sea.
const SHORT = 20
for (;;) {
  let pick = -1
  for (let i = 0; i < runs.length; i++) {
    const friends = [i - 1, i + 1].filter(k => runs[k]?.country === runs[i].country)
    if (length(i) < SHORT && friends.length && (pick < 0 || length(i) < length(pick))) pick = i
  }
  if (pick < 0) break
  const [to] = [pick - 1, pick + 1].filter(k => runs[k]?.country === runs[pick].country).sort((a, b) => length(b) - length(a))
  dropped.push(`${runs[pick].from}s ${runs[pick].name} (${length(pick)}s)`)
  Object.assign(runs[pick], { name: runs[to].name, off: runs[to].off })
  runs = runs.filter((r, i) => i === 0 || !same(r, runs[i - 1]))
}
for (let i = 0; i < runs.length; i++) if (runs[i].name && length(i) < SHORT) { dropped.push(`${runs[i].from}s ${runs[i].name} (${length(i)}s)`); runs[i].name = null }
const below = runs.map(r => [r.from, r.name, r.off]).filter((r, i, l) => i === 0 || r[1] !== l[i - 1][1] || r[2] !== l[i - 1][2])
// There and back within a few seconds, as over the corner of a country: the clock stays as it was, or it would flicker.
for (let i = 1; i < below.length - 1; i++) {
  const [a, b, c] = [below[i - 1], below[i], below[i + 1]]
  if (c[0] - b[0] < SHORT && a[2] === c[2] && b[2] !== a[2]) { dropped.push(`${b[0]}s the clock ${b[2]} (${c[0] - b[0]}s)`); b[2] = a[2] }
}
for (let i = below.length - 1; i > 0; i--) if (below[i][1] === below[i - 1][1] && below[i][2] === below[i - 1][2]) below.splice(i, 1)
const belowAt = ms => { let r = below[0]; for (const q of below) if (q[0] * 1000 <= ms - DEPART) r = q; else break; return r }
const wrong = STOPS.filter(p => belowAt(p.t)[2] !== p.offset || belowAt(p.leave - 1)[2] !== p.offset || belowAt(p.t)[1] !== belowAt(p.leave - 1)[1])
if (wrong.length) throw new Error(`Wrong clock at ${wrong.map(p => `${p.name}: ${belowAt(p.t)}, should be ${p.offset}`).join('; ')}`)
writeFileSync(new URL('src/data/below.json', ROOT), JSON.stringify(below) + '\n')

// ---------------------------------------------------------------- 2. lines

const CORRIDOR_KM = 1300
const path = []
for (let t = DEPART; t <= HOME; t += 1000) { const v = santaAt(t).v; if (!path.length || distanceKm(path.at(-1), v) > 40) path.push(v) }
const FAR = Math.cos(CORRIDOR_KM / 6371)
const near = (lat, lon) => { const [x, y, z] = latLonToVec(lat, lon); return path.some(q => q[0] * x + q[1] * y + q[2] * z > FAR) }

const TOLERANCE = 0.02, PIECE = 1.5, SCALE = 180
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
/** A province line is an edge that two different provinces of one country share, so a country's own border and its coast never appear. */
const DISPUTED = (await layer('ne_10m_admin_0_disputed_areas')).flatMap(f => shapes(f.g))
const edges = new Map(), key = ([x, y]) => `${x.toFixed(5)},${y.toFixed(5)}`
const group = u => u.name ?? `?${u.raw}`
for (const u of units) {
  if (!SHOWN[u.code]) continue
  for (const o of u.polys) for (const r of o.rings) for (let i = 1; i < r.length; i++) {
    const a = key(r[i - 1]), b = key(r[i])
    if (a === b) continue
    const id = a < b ? `${a} ${b}` : `${b} ${a}`, e = edges.get(id)
    if (!e) edges.set(id, { ends: [r[i - 1], r[i]], keys: [a, b], units: [u] })
    else e.units.push(u)
  }
}
const pairs = new Map()
let left = 0
for (const e of edges.values()) {
  const [a, b] = e.units
  if (!b || a.code !== b.code || group(a) === group(b)) continue
  const c = SHOWN[a.code], both = [a.raw, b.raw]
  if (c.lines === false || c.noLine?.some(n => both.includes(n)) || c.noPair?.some(p => p.every(n => both.includes(n)))) continue
  if (contains(DISPUTED, (e.ends[0][0] + e.ends[1][0]) / 2, (e.ends[0][1] + e.ends[1][1]) / 2)) { left++; continue } // the last stretch of a line may run into one
  const id = `${a.code}|${[group(a), group(b)].sort().join('|')}`
  if (!pairs.has(id)) pairs.set(id, [])
  pairs.get(id).push(e)
}
const lines = []
let whole = 0
for (const [, list] of pairs) {
  // join the edges between the same two provinces, end to end
  const at = new Map()
  for (const e of list) for (const k of e.keys) { if (!at.has(k)) at.set(k, []); at.get(k).push(e) }
  const used = new Set()
  const walk = (e, k) => {
    const out = [e.ends[e.keys.indexOf(k)]]
    for (let now = e, from = k; now;) {
      used.add(now)
      const i = 1 - now.keys.indexOf(from)
      from = now.keys[i]; out.push(now.ends[i])
      const next = at.get(from)
      now = next.length === 2 ? next.find(q => !used.has(q)) : null
    }
    return out
  }
  const chains = []
  for (const e of list) for (const k of e.keys) if (!used.has(e) && at.get(k).length !== 2) chains.push(walk(e, k))
  for (const e of list) if (!used.has(e)) chains.push(walk(e, e.keys[0]))
  for (const chain of chains) {
    whole++
    const line = simplify(chain), out = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / PIECE)
      for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n])
    }
    let part = []
    const done = () => {
      const ints = part.map(([x, y]) => [Math.round(x * SCALE), Math.round(y * SCALE)]).filter((q, i, l) => !i || q[0] !== l[i - 1][0] || q[1] !== l[i - 1][1])
      if (ints.length > 1) lines.push(ints)
      part = []
    }
    for (const q of out) { if (near(q[1], q[0])) part.push(q); else done() }
    done()
  }
}
const points = lines.reduce((n, l) => n + l.length, 0)
const head = Math.ceil((4 + lines.length * 2) / 4) * 4
const bin = Buffer.alloc(head + points * 4)
bin.writeUInt32LE(lines.length, 0)
let put = head
lines.forEach((l, i) => { bin.writeUInt16LE(l.length, 4 + i * 2); for (const [x, y] of l) { bin.writeInt16LE(x, put); bin.writeInt16LE(y, put + 2); put += 4 } })
if (bin.length > 170_000) throw new Error(`states.bin is ${bin.length} bytes`)
writeFileSync(new URL('public/tex/states.bin', ROOT), bin)

// ---------------------------------------------------------------- 3. names

/** Known the world over: first to appear. */
const RANK_1 = new Set(['California', 'Texas', 'Alaska', 'Florida', 'New York', 'Arizona', 'Hawaii', 'Chukotka', 'British Columbia', 'Alberta', 'Saskatchewan', 'Manitoba', 'Yukon', 'Northwest Territories', 'Ontario', 'Quebec', 'Queensland',
  'New South Wales', 'Victoria', 'Northern Territory', 'South Australia', 'Tasmania', 'Western Cape', 'Northern Cape', 'KwaZulu-Natal', 'Keralam', 'Rajasthan', 'Uttar Pradesh', 'Maharashtra', 'Tamil Nadu', 'Bavaria',
  'England', 'Scotland', 'Wales', 'Catalonia', 'Andalusia', 'Tuscany', 'Sicily', 'Normandy', 'Amazonas BRA', 'Bahia', 'Minas Gerais', 'São Paulo', 'Mato Grosso', 'Yucatán', 'Oaxaca', 'Hokkaido', 'Cusco'])
const RANK_2 = new Set(['Louisiana', 'Colorado', 'Utah', 'Nevada', 'New Mexico', 'Georgia', 'Tennessee', 'Virginia', 'Massachusetts', 'Pennsylvania', 'Goa', 'Delhi', 'West Bengal', 'Punjab', 'Gujarat', 'Rio de Janeiro', 'Lombardy', 'Campania', 'Lazio',
  'Sardinia', 'Galicia', 'Brittany', "Provence-Alpes-Côte d'Azur", 'Île-de-France', 'Tyrol', 'Saxony', 'Gauteng', 'Eastern Cape', 'Free State', 'Limpopo', 'Tokyo', 'Kyoto', 'Osaka', 'Nagano', 'Okinawa', 'Jeju', 'Gangwon', 'Dubai',
  'Lagos', 'Buenos Aires', 'Northern Ireland', 'Nova Scotia', 'Newfoundland and Labrador', 'Mendoza', 'Corsica', 'Balearic Islands', 'Canary Islands', 'Basque Country', 'Siem Reap', 'Otago', 'Auckland', 'Canterbury',
  'Isfahan', 'Fars', 'Riyadh', 'Lesser Poland', 'Greater Accra', 'Ashanti', 'Central Luzon', 'Kyiv', 'Amhara', 'Quintana Roo'])
/** Small ones would only crowd the map: the cities that are provinces of their own, and a few long names. */
const NO_LABEL = new Set(['Metro Manila', 'Port Moresby', 'Capital District', 'Federal District', 'Bogotá', 'Mexico City', 'Seoul', 'Busan', 'Incheon', 'Daejeon', 'Sejong', 'Gwangju', 'Daegu', 'Ulsan', 'Berlin', 'Bremen', 'Hamburg', 'Vienna',
  'Harare', 'Bulawayo', 'Niamey', 'Addis Ababa', 'Dire Dawa', 'Harari', 'Callao', 'Shanghai', 'Beijing', 'Tianjin', 'Lakshadweep', 'Northeast Greenland National Park', 'Havana', 'Abuja', 'Australian Capital Territory'])
const groups = new Map()
for (const u of units) if (u.name && !NO_LABEL.has(u.name) && SHOWN[u.code].labels !== false) { const id = `${u.code}|${u.name}`; if (!groups.has(id)) groups.set(id, { code: u.code, name: u.name, units: [] }); groups.get(id).units.push(u) }
const area = o => { let a = 0; const r = o.rings[0]; for (let i = 1; i < r.length; i++) a += (r[i][0] - r[i - 1][0]) * (Math.sin(r[i][1] * Math.PI / 180) + Math.sin(r[i - 1][1] * Math.PI / 180)) / 2; return Math.abs(a) * Math.PI / 180 * 6371 ** 2 }
const names = [], known = new Set([...RANK_1, ...RANK_2])
let outside = 0
for (const { code, name, units: mine } of groups.values()) {
  const polys = mine.flatMap(u => u.polys), km2 = polys.reduce((n, o) => n + area(o), 0)
  // the outline of the whole province: edges that no other part of it shares
  const count = new Map()
  for (const o of polys) for (const r of o.rings) for (let i = 1; i < r.length; i++) { const a = key(r[i - 1]), b = key(r[i]), id = a < b ? `${a} ${b}` : `${b} ${a}`; count.set(id, count.has(id) ? null : [r[i - 1], r[i]]) }
  const outline = [...count.values()].filter(Boolean)
  const main = polys.reduce((a, b) => area(b) > area(a) ? b : a)
  // of one piece that is made of several, look over all the parts that touch the largest
  let box = main
  if (mine.length > 1) { const big = polys.filter(o => area(o) > area(main) / 30); box = { w: Math.min(...big.map(o => o.w)), e: Math.max(...big.map(o => o.e)), s: Math.min(...big.map(o => o.s)), n: Math.max(...big.map(o => o.n)) } }
  const squash = Math.cos((box.s + box.n) / 2 * Math.PI / 180)
  const room = (x, y) => { // how far from the edge, a little wider than high because words are
    let d = 1e9
    for (const [[ax, ay], [bx, by]] of outline) {
      const px = (x - ax) * squash * 0.8, py = y - ay, dx = (bx - ax) * squash * 0.8, dy = by - ay, l = dx * dx + dy * dy
      const k = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0
      d = Math.min(d, (px - k * dx) ** 2 + (py - k * dy) ** 2)
    }
    return Math.sqrt(d)
  }
  let best = -1, lat = 0, lon = 0
  const look = (w, e, s, n, steps) => {
    for (let i = 1; i < steps; i++) for (let k = 1; k < steps; k++) {
      const x = w + (e - w) * i / steps, y = s + (n - s) * k / steps
      if (!contains(polys, x, y)) continue
      const d = room(x, y)
      if (d > best) { best = d; lat = y; lon = x }
    }
  }
  const N = 24
  look(box.w, box.e, box.s, box.n, N)
  const dx = (box.e - box.w) / N, dy = (box.n - box.s) / N
  look(lon - dx, lon + dx, lat - dy, lat + dy, 9)
  lat = Math.round(lat * 100) / 100; lon = Math.round(lon * 100) / 100
  if (!contains(polys, lon, lat)) throw new Error(`The label of ${name} (${code}) is outside it`)
  if (!near(lat, lon)) { outside++; known.delete(name); continue }
  const has = r => r.has(name) || r.has(`${name} ${code}`)
  const rank = has(RANK_1) ? 1 : has(RANK_2) || km2 > 160_000 ? 2 : km2 > 45_000 ? 3 : 4
  known.delete(name); known.delete(`${name} ${code}`)
  names.push([name, lat, lon, rank])
}
if (known.size) throw new Error(`Ranked, but not on the map: ${[...known].join(', ')}`)
names.sort((a, b) => a[3] - b[3] || a[0].localeCompare(b[0], 'en') || a[1] - b[1])
const text = JSON.stringify(names) + '\n'
if (names.length > 900 || Buffer.byteLength(text) > 45_000) throw new Error(`state-names.json has ${names.length} rows, ${Buffer.byteLength(text)} bytes`)
writeFileSync(new URL('src/data/state-names.json', ROOT), text)

// ---------------------------------------------------------------- 4. midnights

/** Places that reach 25 December together: words for "It has just turned midnight in ...", and a zone for each to prove it. */
const MIDNIGHT = [
  ['Kiritimati and the other Line Islands of Kiribati', 'Pacific/Kiritimati'],
  ['the Chatham Islands, New Zealand', 'Pacific/Chatham'],
  ['New Zealand, Samoa and Tonga', 'Pacific/Auckland', 'Pacific/Apia', 'Pacific/Tongatapu'],
  ['Fiji, Tuvalu and the Marshall Islands', 'Pacific/Fiji', 'Pacific/Funafuti', 'Pacific/Majuro'],
  ['Sydney, Melbourne, Vanuatu and the Solomon Islands', 'Australia/Sydney', 'Australia/Melbourne', 'Pacific/Efate', 'Pacific/Guadalcanal'],
  ['Adelaide and the rest of South Australia', 'Australia/Adelaide'],
  ['Brisbane, Papua New Guinea and Guam', 'Australia/Brisbane', 'Pacific/Port_Moresby', 'Pacific/Guam'],
  ['Darwin and the rest of the Northern Territory of Australia', 'Australia/Darwin'],
  ['Japan, South Korea, Timor-Leste and Palau', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Dili', 'Pacific/Palau'],
  ['Eucla, a tiny village on the south coast of Australia', 'Australia/Eucla'],
  ['the Philippines, China, Singapore and Malaysia', 'Asia/Manila', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Kuching'],
  ['Vietnam, Thailand, Cambodia and western Indonesia', 'Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Phnom_Penh', 'Asia/Jakarta'],
  ['Myanmar and the Cocos Islands', 'Asia/Yangon', 'Indian/Cocos'],
  ['Bangladesh, Bhutan and Kyrgyzstan', 'Asia/Dhaka', 'Asia/Thimphu', 'Asia/Bishkek'],
  ['Nepal', 'Asia/Kathmandu'],
  ['India and Sri Lanka', 'Asia/Kolkata', 'Asia/Colombo'],
  ['Pakistan, Uzbekistan, Kazakhstan and the Maldives', 'Asia/Karachi', 'Asia/Tashkent', 'Asia/Almaty', 'Asia/Aqtau', 'Asia/Qyzylorda', 'Indian/Maldives'],
  ['Afghanistan', 'Asia/Kabul'],
  ['the United Arab Emirates, Oman, Georgia and Mauritius', 'Asia/Dubai', 'Asia/Muscat', 'Asia/Tbilisi', 'Indian/Mauritius'],
  ['Iran', 'Asia/Tehran'],
  ['Kenya, Ethiopia, Madagascar and Turkey', 'Africa/Nairobi', 'Africa/Addis_Ababa', 'Indian/Antananarivo', 'Europe/Istanbul'],
  ['South Africa, Egypt, Greece and Ukraine', 'Africa/Johannesburg', 'Africa/Cairo', 'Europe/Athens', 'Europe/Kyiv'],
  ['Nigeria, Italy, France and Germany', 'Africa/Lagos', 'Europe/Rome', 'Europe/Paris', 'Europe/Berlin'],
  ['the UK, Ireland, Ghana and Iceland', 'Europe/London', 'Europe/Dublin', 'Africa/Accra', 'Atlantic/Reykjavik'],
  ['Cabo Verde and the Azores', 'Atlantic/Cape_Verde', 'Atlantic/Azores'],
  ['Greenland and the Brazilian island of Fernando de Noronha', 'America/Nuuk', 'America/Noronha'],
  ['Rio de Janeiro, Argentina, Uruguay and Chile', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires', 'America/Montevideo', 'America/Santiago'],
  ['Newfoundland, Canada', 'America/St_Johns'],
  ['Venezuela, Bolivia, Puerto Rico and Barbados', 'America/Caracas', 'America/La_Paz', 'America/Puerto_Rico', 'America/Barbados'],
  ['New York, Toronto, Colombia and Jamaica', 'America/New_York', 'America/Toronto', 'America/Bogota', 'America/Jamaica'],
  ['Chicago, Mexico City, Guatemala and Costa Rica', 'America/Chicago', 'America/Mexico_City', 'America/Guatemala', 'America/Costa_Rica'],
  ['Denver, Phoenix and Vancouver', 'America/Denver', 'America/Phoenix', 'America/Vancouver'],
  ['Los Angeles, San Francisco, Seattle and Tijuana', 'America/Los_Angeles', 'America/Tijuana'],
  ['Alaska and the Gambier Islands, French Polynesia', 'America/Anchorage', 'America/Nome', 'Pacific/Gambier'],
  ['the Marquesas Islands, French Polynesia', 'Pacific/Marquesas'],
  ['Hawaii, Tahiti and the Cook Islands', 'Pacific/Honolulu', 'Pacific/Tahiti', 'Pacific/Rarotonga'],
  ['American Samoa and Niue', 'Pacific/Pago_Pago', 'Pacific/Niue'],
]
const NOON = Date.UTC(2026, 11, 25)
const midnights = MIDNIGHT.map(([places, ...zones]) => {
  const t = zones.map(z => { const guess = NOON - offsetIn(z, NOON) * 60_000; return NOON - offsetIn(z, guess) * 60_000 })
  if (new Set(t).size !== 1) throw new Error(`Not the same midnight: ${places}: ${t.map(x => new Date(x).toISOString()).join(', ')}`)
  return [new Date(t[0]).toISOString().replace('.000', ''), places]
}).sort((a, b) => a[0].localeCompare(b[0]))
/** Every place with people in the time zone database must have its midnight in the list. */
const missing = Intl.supportedValuesOf('timeZone').filter(z => !midnights.some(([iso]) => Date.parse(iso) === NOON - offsetIn(z, NOON) * 60_000))
if (missing.length || new Set(midnights.map(m => m[0])).size !== midnights.length) throw new Error(`Midnights missing or twice: ${missing.join(', ')}`)
writeFileSync(new URL('src/data/midnights.json', ROOT), '[\n' + midnights.map(m => JSON.stringify(m)).join(',\n') + '\n]\n')

// ---------------------------------------------------------------- report

const size = f => readFileSync(new URL(f, ROOT)).length
const clock = s => new Date(DEPART + s * 1000).toISOString().slice(11, 19)
console.log(`below.json       ${below.length} pieces (from ${raw}), ${new Set(below.map(b => b[1]).filter(Boolean)).size} names, ${size('src/data/below.json')} bytes`)
console.log(`states.bin       ${lines.length} lines (from ${whole}), ${points} points, ${bin.length} bytes; ${left} edges left out in disputed areas`)
console.log(`state-names.json ${names.length} names (${outside} too far away), ${size('src/data/state-names.json')} bytes; by rank ${[1, 2, 3, 4].map(r => names.filter(n => n[3] === r).length).join(', ')}`)
console.log(`midnights.json   ${midnights.length} midnights`)
if (process.argv.includes('--list')) {
  const place = s => { const { lat, lon } = santaAt(DEPART + s * 1000); return `${lat.toFixed(1)},${lon.toFixed(1)}` }
  const local = (s, off) => new Date(DEPART + s * 1000 + off * 60_000).toISOString().slice(11, 16)
  console.log(below.map(([t, n, o], i) => `${clock(t)} ${String((below[i + 1]?.[0] ?? end) - t).padStart(5)}s  ${String(o).padStart(5)}  ${local(t, o)}  ${n ?? '-'}, ${countryAt(t)}  (from ${place(t)})`).join('\n'))
  console.log(`\nMerged away: ${dropped.join('; ')}`)
  console.log(`\n${[1, 2, 3, 4].map(r => `${r}: ${names.filter(n => n[3] === r).map(n => n[0]).join(', ')}`).join('\n')}`)
}
