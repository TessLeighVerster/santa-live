import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { Place } from '../src/world/place'
/** How the sleigh moves through a whole visit at every stop: never on its end, never a jump. */
const gunzip = (b: Buffer) => (b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b)
const metaOf = (f: string) => { const b = gunzip(fs.readFileSync(f)); return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()).meta }
const files = fs.readdirSync('public/pl').filter(f => f.endsWith('.bin') && !f.includes('hero'))
describe('the sleigh at a stop', () => {
  for (const f of files) it(`stays level and moves smoothly: ${f.replace('.bin', '')}`, () => {
    const meta = metaOf('public/pl/' + f); let last: ReturnType<Place['santa']> | null = null, turn = 0, at = 0, jump = 0, tilt = 0
    for (let ms = 0; ms <= 300_000; ms += ms > 30_000 && ms < 50_000 ? 16 : 32) {
      const s = Place.prototype.santa.call({ meta } as unknown as Place, ms, false); expect(Number.isFinite(s.f.x + s.p.x + s.p.y)).toBe(true)
      if (ms > 43_900 && ms < 284_000) tilt = Math.max(tilt, Math.abs(s.f.y))
      if (last) { const d = (s.f.angleTo(last.f) * 180) / Math.PI / (ms > 30_000 && ms < 50_000 ? 1 : 2); if (d > turn) { turn = d; at = ms } jump = Math.max(jump, s.p.distanceTo(last.p)) } last = s
    }
    expect(tilt).toBeLessThan(0.02); expect(jump).toBeLessThan(0.7); expect(turn, `turns ${turn.toFixed(1)} degrees in one frame at ${at} ms`).toBeLessThan(3)
  })
})
