import { latLonToVec, type Vec3 } from '../clock/clock'
/** Where the real Sun and Moon stand overhead at a moment. Short formulas, good to about half a degree. */
const R = Math.PI / 180, S = (d: number) => Math.sin(d * R), C = (d: number) => Math.cos(d * R)
function overhead(lambda: number, beta: number, d: number): Vec3 {
  const e = 23.4393 - 3.563e-7 * d
  const x = C(beta) * C(lambda), y = C(e) * C(beta) * S(lambda) - S(e) * S(beta), z = S(e) * C(beta) * S(lambda) + C(e) * S(beta)
  const ra = Math.atan2(y, x) / R, dec = Math.asin(z) / R, gmst = 280.46061837 + 360.98564736629 * d
  return latLonToVec(dec, ((((ra - gmst) % 360) + 540) % 360) - 180)
}
const days = (ms: number) => ms / 86400000 + 2440587.5 - 2451545
export function sunDir(ms: number): Vec3 { const d = days(ms), g = 357.529 + 0.98560028 * d; return overhead(280.459 + 0.98564736 * d + 1.915 * S(g) + 0.02 * S(2 * g), 0, d) }
export function moonDir(ms: number): Vec3 {
  const d = days(ms), L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, D = 297.85 + 12.190749 * d, Ms = 357.529 + 0.98560028 * d
  return overhead(L + 6.289 * S(M) + 1.274 * S(2 * D - M) + 0.658 * S(2 * D) - 0.186 * S(Ms), 5.128 * S(F) + 0.28 * S(M + F), d)
}
