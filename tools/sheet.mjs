// node tools/sheet.mjs out.png height a.png b.png ... : pictures side by side
import sharp from 'sharp'
const [o, H, ...f] = process.argv.slice(2), h = Number(H), im = await Promise.all(f.map(async p => { const b = await sharp(p).resize({ height: h }).png().toBuffer({ resolveWithObject: true }); return b })); let x = 0; const c = im.map(i => { const r = { input: i.data, left: x, top: 0 }; x += i.info.width + 8; return r })
await sharp({ create: { width: x, height: h, channels: 3, background: '#fff' } }).composite(c).png().toFile(o)
