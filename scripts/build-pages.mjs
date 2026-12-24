// After vite build: one small page per city, so that WhatsApp shows the right city and time.
import fs from 'node:fs'
import { createServer } from 'vite'
const v = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' })
const { SITE } = await v.ssrLoadModule('/src/site.ts'), { cardWords, closest } = await v.ssrLoadModule('/src/share/closest.ts'), cities = (await v.ssrLoadModule('/src/share/cities.json')).default; await v.close()
const base = fs.readFileSync('dist/index.html', 'utf8'), esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
if (!base.includes('<!--SHARE-->')) throw new Error('index.html has lost its <!--SHARE--> mark')
const tags = (title, text, url, img, alt) => `<link rel="canonical" href="${url}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Santa, live">\n<meta property="og:locale" content="en_GB">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(text)}">\n<meta property="og:url" content="${url}">\n<meta property="og:image" content="${img}">\n<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(alt)}">\n<meta name="twitter:card" content="summary_large_image">`
const page = (title, text, url, img, alt) => base.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`).replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(text)}">`).replace('<!--SHARE-->', tags(title, text, url, img, alt))
const stamp = Math.floor(Date.now() / 1000).toString(36); let n = 0
for (const c of cities) {
  const w = cardWords(c, closest(c)), pic = `og/${c.slug}.jpg`, size = fs.statSync(`dist/${pic}`).size
  if (size > 300 * 1024) throw new Error(`${pic} is ${size} bytes: over 300 KB, WhatsApp may skip it`)
  fs.mkdirSync(`dist/to/${c.slug}`, { recursive: true }); fs.writeFileSync(`dist/to/${c.slug}/index.html`, page(w.title, `${w.small}. Watch his sleigh live and find your own city.`, SITE + w.url, `${SITE}${pic}?v=${stamp}`, `Santa's sleigh over the globe at night. ${w.title}.`)); n++
}
fs.writeFileSync('dist/index.html', page('Santa, live: see where he is right now', "Follow Santa's sleigh around the world, stop by stop, and find out when he reaches your city.", SITE, `${SITE}og/home.jpg?v=${stamp}`, "Santa's sleigh flying over a moonlit globe"))
console.log(`${n} city pages`)

for (const f of fs.existsSync('dist/pl') ? fs.readdirSync('dist/pl') : []) if (f.endsWith('-hero.bin')) fs.rmSync('dist/pl/' + f) // workbench tests, not scenes
// VITE_HOLD_MUSIC=1 builds the site with no recordings at all, credited or not, until somebody has listened to them
if (fs.existsSync('dist/audio')) { const ok = fs.existsSync('data/music/credits.json') ? JSON.parse(fs.readFileSync('data/music/credits.json', 'utf8')).map(c => c.file) : [], out = fs.readdirSync('dist/audio').filter(f => process.env.VITE_HOLD_MUSIC || !ok.includes('audio/' + f)); if (out.length && !process.env.VITE_HOLD_MUSIC) throw new Error('uncredited recordings: ' + out.join(', ')); for (const f of out) fs.rmSync('dist/audio/' + f); if (out.length) console.log(`${out.length} recordings held back`) }
