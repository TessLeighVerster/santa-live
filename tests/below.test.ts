import { readFileSync } from 'node:fs'
import { describe as group, expect, it } from 'vitest'
import { DEPART, HOME, STOPS, VIAS, santaAt } from '../src/clock/clock'
import { clockBelow, midnightAt, nextMidnight, offsetBelow, stateAt } from '../src/clock/below'
import { overAt } from '../src/clock/over'
import BELOW from '../src/data/below.json'
import MIDNIGHTS from '../src/data/midnights.json'
import NAMES from '../src/data/names.json'
import STATES from '../src/data/state-names.json'

const T = (s: string) => Date.parse(`2026-12-${s}:00Z`)
const rows = BELOW as unknown as [number, string | null, number][]
const labels = STATES as unknown as [string, number, number, number][]
/** Hours and minutes to the nearest midnight, before or after. */
const fromMidnight = (ms: number) => { const m = (((ms / 60_000 + offsetBelow(ms)) % 1440) + 1440) % 1440; return m > 720 ? m - 1440 : m }

group('the province and the clock below him', () => {
  it('has rows in order, each different from the one before', () => {
    expect(rows[0][0]).toBe(0)
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i][0]).toBeGreaterThan(rows[i - 1][0])
      expect([rows[i][1], rows[i][2]]).not.toEqual([rows[i - 1][1], rows[i - 1][2]])
    }
    expect(rows.at(-1)![0]).toBeLessThan((HOME - DEPART) / 1000)
    for (const [, name, off] of rows) { if (name !== null) expect(name.length).toBeGreaterThan(2); expect(Math.abs(off % 15)).toBe(0); expect(Math.abs(off)).toBeLessThanOrEqual(840) }
  })
  it.each(STOPS.map(s => [s.name, s] as const))('%s: the clock below him is the clock of the stop, all the time he is there', (_n, s) => {
    for (const t of [s.t, s.t + 150_000, s.leave - 1]) expect(offsetBelow(t)).toBe(s.offset)
    expect(new Set([s.t, s.t + 150_000, s.leave - 1].map(stateAt)).size).toBe(1)
  })
  it('names the province of each stop, or none where the country says enough', () => {
    const none = ['kiritimati', 'suva', 'ho-chi-minh-city', 'tbilisi', 'nairobi', 'reykjavik', 'praia', 'san-juan', 'kingston', 'pago-pago']
    const own: Record<string, string> = {
      auckland: 'Auckland', sydney: 'New South Wales', 'port-moresby': 'Port Moresby', tokyo: 'Tokyo', seoul: 'Seoul', 'san-fernando': 'Central Luzon', kochi: 'Keralam', lalibela: 'Amhara', kyiv: 'Kyiv', 'cape-town': 'Western Cape',
      lagos: 'Lagos', naples: 'Campania', krakow: 'Lesser Poland', nuremberg: 'Bavaria', barcelona: 'Catalonia', london: 'England', accra: 'Greater Accra', nuuk: 'Sermersooq', salvador: 'Bahia', 'buenos-aires': 'Buenos Aires',
      caracas: 'Capital District', bogota: 'Bogotá', 'new-york': 'New York', 'new-orleans': 'Louisiana', oaxaca: 'Oaxaca', 'santa-fe': 'New Mexico', vancouver: 'British Columbia', anchorage: 'Alaska', honolulu: 'Hawaii',
    }
    expect(STOPS.map(s => [s.id, stateAt(s.t + 60_000)])).toEqual(STOPS.map(s => [s.id, none.includes(s.id) ? null : own[s.id]]))
  })
  it('names the province of every landmark he passes', () => {
    const own: Record<string, string> = {
      'Angkor Wat': 'Siem Reap', 'Taj Mahal': 'Uttar Pradesh', 'Burj Khalifa': 'Dubai', Kilimanjaro: 'Kilimanjaro', 'Great Pyramid of Giza': 'Giza', 'Victoria Falls': 'Southern Province', Colosseum: 'Lazio', 'Eiffel Tower': 'Île-de-France',
      'Christ the Redeemer': 'Rio de Janeiro', 'Iguazu Falls': 'Misiones', 'Machu Picchu': 'Cusco', 'Angel Falls': 'Bolívar', 'Chichén Itzá': 'Yucatán', 'Grand Canyon': 'Arizona', Denali: 'Alaska',
    }
    expect(VIAS.map(p => [p.name, stateAt(p.t)])).toEqual(VIAS.map(p => [p.name, own[p.name] ?? 'missing from this test']))
  })
  it('is right at places worked out by hand', () => {
    const by: [string, string, string | null, string][] = [ // time in UTC, country, province, clock there
      ['24T13:20', 'Australia', 'Queensland', '23:20'], // no summer time there, unlike Sydney
      ['24T17:15', 'Myanmar', 'Bago', '23:45'], // half an hour off
      ['24T17:40', 'India', 'Uttar Pradesh', '23:10'], // the Taj Mahal
      ['24T19:20', 'Iran', 'Fars', '22:50'],
      ['24T21:15', 'Egypt', 'Giza', '23:15'],
      ['24T21:55', 'South Africa', 'Northern Cape', '23:55'],
      ['24T23:36', 'France', 'Île-de-France', '00:36'], // the Eiffel Tower
      ['25T03:20', 'Brazil', 'Amazonas', '22:20'], // far west of Brazil, an hour behind Manaus
      ['25T03:22', 'Brazil', 'Amazonas', '23:22'],
      ['25T04:53', 'Cuba', 'Granma', '00:53'], // Cuba did not put its clocks back in 2026
      ['25T07:03', 'the USA', 'Arizona', '00:03'], // the Grand Canyon
      ['25T07:20', 'the USA', 'Nevada', '23:20'],
      ['25T07:28', 'the USA', 'Oregon', '00:28'], // the eastern corner of Oregon keeps Mountain Time
      ['25T07:40', 'the USA', 'Washington', '23:40'],
      ['25T08:05', 'Canada', 'British Columbia', '01:05'], // no longer changes its clocks
    ]
    for (const [t, country, state, clock] of by) expect([t, overAt(T(t)), stateAt(T(t)), clockBelow(T(t))]).toEqual([t, country, state, clock])
  })
  it('keeps the time of ships at sea, and names no province there', () => {
    for (let t = DEPART + 1000; t < HOME; t += 7000) {
      if (!/^the .*(Ocean|Sea|Gulf|Bay|Channel)\b/.test(overAt(t))) continue
      expect(stateAt(t)).toBeNull()
      const zone = Math.round(santaAt(t).lon / 15) * 60, near = [t - 21_000, t + 21_000].map(q => Math.round(santaAt(q).lon / 15) * 60)
      expect([zone, ...near]).toContain(offsetBelow(t))
    }
  })
  it('works before he leaves and after he is home', () => {
    expect(stateAt(DEPART - 3_600_000)).toBeNull(); expect(stateAt(HOME + 3_600_000)).toBeNull()
    expect(clockBelow(DEPART)).toBe('23:00')
    expect(clockBelow(HOME)).toMatch(/^\d\d:\d\d$/)
  })
  it('stays close to midnight all night long', () => {
    let low = 0, high = 0, lowAt = 0, highAt = 0, within = 0, n = 0
    for (let t = DEPART; t <= HOME; t += 1000) {
      const m = fromMidnight(t); n++
      if (Math.abs(m) <= 60) within++
      if (m < low) { low = m; lowAt = t }
      if (m > high) { high = m; highAt = t }
    }
    console.log(`Clock below him: from ${clockBelow(lowAt)} (${overAt(lowAt)}) to ${clockBelow(highAt)} (${overAt(highAt)}); within an hour of midnight ${Math.round(100 * within / n)}% of the way`)
    expect(low).toBeGreaterThan(-120); expect(high).toBeLessThan(120)
  })
})

group('names', () => {
  const said = [...rows.map(r => r[1]).filter(n => n !== null), ...labels.map(l => l[0])]
  it('leaves out places that are in dispute between countries', () => {
    const no = /Kashmir|Ladakh|Arunachal|Gilgit|Tibet|Xizang|Xinjiang|Paracel|Spratly|Taiwan|Crimea|Sevastopol|Donetsk|Luhansk|Kherson|Zaporizh|Abkhaz|Ossetia|Karabakh|Golan|Gaza|West Bank|Sahara|Laayoune|Essequibo|Halai?b|Abyei|Falkland|Malvinas|Cyprus|Kosovo|Transnistria|Kuril/i
    expect(said.filter(n => no.test(n))).toEqual([])
  })
  it('uses the everyday names of this site', () => {
    expect(said).toContain('Keralam'); expect(said).not.toContain('Kerala'); expect(said).not.toContain('Kiev'); expect(said).not.toContain('Odessa')
    expect(said.filter(n => /\(|\)|\bRegion [IVX]+|Prefecture|Voivodeship|undefined|null|^(Northern|Southern|Eastern|Western|Central)$/.test(n))).toEqual([])
  })
  it('does not read as weather, a river, a people or another country', () => {
    expect(said.filter(n => /^(Hail|River Nile|Blue Nile|White Nile|Zambezi|Somali|Kurdistan|Niger|Rivers|Delta)$/.test(n))).toEqual([])
    expect(labels.map(l => l[0])).not.toContain('Kilimanjaro') // the middle of the region is nowhere near the mountain
  })
  it('has labels in order of rank, few enough to load quickly', () => {
    expect(labels.length).toBeLessThanOrEqual(900)
    expect(Buffer.byteLength(JSON.stringify(labels))).toBeLessThan(45_000)
    for (let i = 1; i < labels.length; i++) expect(labels[i][3]).toBeGreaterThanOrEqual(labels[i - 1][3])
    for (const [n, lat, lon, rank] of labels) { expect(n).toBeTruthy(); expect(Math.abs(lat)).toBeLessThan(85); expect(Math.abs(lon)).toBeLessThanOrEqual(180); expect([1, 2, 3, 4]).toContain(rank) }
    expect((NAMES as unknown[]).length).toBeGreaterThan(0)
  })
})

group('the lines', () => {
  it('can be read the way borders.ts reads them', () => {
    const b = readFileSync(new URL('../public/tex/states.bin', import.meta.url)), lines = b.readUInt32LE(0), head = Math.ceil((4 + lines * 2) / 4) * 4
    let points = 0; for (let i = 0; i < lines; i++) { const n = b.readUInt16LE(4 + i * 2); expect(n).toBeGreaterThan(1); points += n }
    expect(b.length).toBe(head + points * 4); expect(b.length).toBeLessThan(170_000)
    for (let at = head; at < b.length; at += 4) { expect(Math.abs(b.readInt16LE(at) / 180)).toBeLessThanOrEqual(180); expect(Math.abs(b.readInt16LE(at + 2) / 180)).toBeLessThan(85) }
  })
})

group('midnight around the world', () => {
  it('goes from Kiritimati to American Samoa in 37 steps', () => {
    expect(MIDNIGHTS).toHaveLength(37)
    const t = (MIDNIGHTS as unknown as [string, string][]).map(m => Date.parse(m[0]))
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1])
    expect(t[0]).toBe(T('24T10:00')); expect(t.at(-1)).toBe(T('25T11:00'))
  })
  it('knows the latest and the next', () => {
    expect(midnightAt(DEPART)).toBeNull(); expect(nextMidnight(DEPART)!.places).toContain('Kiritimati')
    expect(midnightAt(T('24T10:00'))!.places).toContain('Kiritimati')
    expect(midnightAt(T('24T17:00'))!.places).toBe('Vietnam, Thailand, Cambodia and western Indonesia')
    expect(midnightAt(T('24T18:20'))).toEqual({ t: T('24T18:15'), places: 'Nepal' })
    expect(nextMidnight(T('24T18:20'))!.places).toBe('India and Sri Lanka')
    expect(midnightAt(T('24T22:00'))!.places).toContain('South Africa')
    expect(nextMidnight(T('25T11:00'))).toBeNull(); expect(midnightAt(HOME)!.places).toContain('American Samoa')
  })
  it('agrees with the clocks of his stops', () => {
    for (const s of STOPS) expect([s.name, (MIDNIGHTS as unknown as [string, string][]).some(m => Date.parse(m[0]) === Date.UTC(2026, 11, 25) - s.offset! * 60_000)]).toEqual([s.name, true])
  })
})
