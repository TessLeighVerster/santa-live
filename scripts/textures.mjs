// Turns the NASA source pictures in .cache/nasa into small web textures. Run once: node scripts/textures.mjs
import sharp from 'sharp'
import fs from 'node:fs'
sharp.cache(false); sharp.concurrency(4)
const N = '.cache/nasa/', O = 'public/tex/', big = { limitInputPixels: false }
fs.mkdirSync(O + 't', { recursive: true })
const day = await sharp(N + 'blue.jpg', big).resize(8192, 4096).modulate({ saturation: 1.12 }).toBuffer({ resolveWithObject: true, }).then(r => sharp(r.data, big).png({ compressionLevel: 1 }).toBuffer())
await sharp(day).resize(1024, 512).webp({ quality: 55 }).toFile(O + 'day-1k.webp')
await sharp(day).resize(4096, 2048).webp({ quality: 58, effort: 5 }).toFile(O + 'day-4k.webp')
// city lights only: warm light minus the blue moonlit ground
const lights = async (img, w, h) => {
  const { data, info } = await img.resize(w, h).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const o = Buffer.alloc(info.width * info.height)
  for (let i = 0; i < o.length; i++) { const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]; const v = (r * 0.7 + g * 0.3) - 26 - Math.max(0, b * 1.02 - r) * 1.6; o[i] = Math.max(0, Math.min(255, v * 1.25)) }
  return sharp(o, { raw: { width: info.width, height: info.height, channels: 1 } })
}
await (await lights(sharp(N + 'black.jpg', big), 4096, 2048)).webp({ quality: 52, effort: 5 }).toFile(O + 'night-4k.webp')
await (await lights(sharp(N + 'black.jpg', big), 1024, 512)).webp({ quality: 50 }).toFile(O + 'night-1k.webp')
// clouds: our own, from layered noise bent by a few slow swirls
{
  const W = 2048, H = 1024, h = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
  const f = t => t * t * (3 - 2 * t), n3 = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = f(x - a), v = f(y - b), w = f(z - c), L = (p, q, t) => p + (q - p) * t, k = q => L(L(h(a, b, q), h(a + 1, b, q), u), L(h(a, b + 1, q), h(a + 1, b + 1, q), u), v); return L(k(c), k(c + 1), w) }
  const fbm = (x, y, z, o) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x = x * 2.07 + 5.2; y = y * 2.07 + 1.3; z = z * 2.07 + 9.1; a *= 0.52 } return s }
  const o = Buffer.alloc(W * H)
  for (let j = 0; j < H; j++) { const la = Math.PI / 2 - (j + 0.5) / H * Math.PI, cy = Math.cos(la), sy = Math.sin(la); for (let i = 0; i < W; i++) { const lo = i / W * Math.PI * 2; let x = cy * Math.cos(lo) * 2.6 + 20, z = cy * Math.sin(lo) * 2.6 + 20, y = sy * 3.6 + 20; const q = fbm(x, y, z, 3), r = fbm(x + 4 * q, y + 1.6 * q + 3, z + 4 * q, 3); const v = fbm(x + 2.6 * r, y + 1.1 * r, z + 2.6 * r, 7), band = 0.05 * Math.cos(la * 6) + 0.045 * Math.sin(Math.abs(la) * 2.6); o[j * W + i] = Math.max(0, Math.min(255, (v + band - 0.5) * 620)) } }
  await sharp(o, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 50, effort: 5 }).toFile(O + 'clouds.webp')
}
// sharper tiles, 8 across and 4 down, loaded only near Santa
const src = await sharp(N + 'blue.jpg', big).modulate({ saturation: 1.12 }).raw().toBuffer({ resolveWithObject: true })
const nb = await sharp(N + 'black.jpg', big).resize(16384, 8192).removeAlpha().raw().toBuffer({ resolveWithObject: true })
await Promise.all(Array.from({ length: 32 }, async (_, k) => {
  const x = k % 8, y = Math.floor(k / 8)
  await sharp(src.data, { raw: src.info, ...big }).extract({ left: x * 2700, top: y * 2700, width: 2700, height: 2700 }).resize(2048, 2048).sharpen(0.6).webp({ quality: 60, effort: 4 }).toFile(`${O}t/d${x}${y}.webp`)
  await (await lights(sharp(nb.data, { raw: nb.info, ...big }).extract({ left: x * 2048, top: y * 2048, width: 2048, height: 2048 }), 2048, 2048)).webp({ quality: 48, effort: 4 }).toFile(`${O}t/n${x}${y}.webp`)
}))
