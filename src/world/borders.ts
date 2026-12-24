import { latLonToVec } from '../clock/clock'

/**
 * Land borders as xyz pairs for THREE.LineSegments, on a globe of radius R.
 * The file is made by scripts/overflights.mjs, little-endian: Uint32 number of lines, a Uint16 point count
 * for each line, padding to a multiple of 4 bytes, then Int16 pairs (lon * 180, lat * 180).
 */
export async function loadBorders(url: string, R: number): Promise<Float32Array> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Borders: ${res.status}`)
  const data = new DataView(await res.arrayBuffer())
  const lines = data.getUint32(0, true)
  const head = Math.ceil((4 + lines * 2) / 4) * 4
  const points = (data.byteLength - head) / 4
  const out = new Float32Array((points - lines) * 6)
  let at = head, o = 0
  for (let i = 0; i < lines; i++) {
    const n = data.getUint16(4 + i * 2, true)
    for (let k = 0; k < n; k++, at += 4) {
      const v = latLonToVec(data.getInt16(at + 2, true) / 180, data.getInt16(at, true) / 180)
      const x = v[0] * R, y = v[1] * R, z = v[2] * R
      if (k > 0) { out[o++] = x; out[o++] = y; out[o++] = z }
      if (k < n - 1) { out[o++] = x; out[o++] = y; out[o++] = z }
    }
  }
  return out
}
