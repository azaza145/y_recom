// Génère les 30 médias de public/media : 15 vidéos WebM (8 s) et 15 schémas PNG, depuis scenes.js,
// plus une image d'aperçu par vidéo (milieu de l'animation), et les 10 reels verticaux (reels.js).
// Usage : npm i --no-save puppeteer-core && CHROME=/chemin/vers/chrome node scripts/media/render.mjs
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const here = new URL('./', import.meta.url)
const out = new URL('../../public/media/', import.meta.url)
mkdirSync(out, { recursive: true })
const { SCENES } = await import('./scenes.js')
const { REELS } = await import('./reels.js')
// `node render.mjs reels` ne refait que les reels.
const only = process.argv[2]

const server = createServer((req, res) => {
  const name = req.url === '/' ? 'render.html' : req.url.slice(1)
  if (!['render.html', 'scenes.js', 'reels.js'].includes(name)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(readFileSync(new URL(name, here)))
}).listen(0)
const url = `http://localhost:${server.address().port}/`

const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 720 })
await page.goto(url, { waitUntil: 'networkidle0' })
await page.evaluate(() => window.ready)
for (let n = 0; n < (only === 'reels' ? 0 : SCENES.length); n++) {
  const id = SCENES[n].id
  writeFileSync(new URL(`${id}.png`, out), Buffer.from(await page.evaluate(i => window.still(i), n), 'base64'))
  writeFileSync(new URL(`${id}-apercu.png`, out), Buffer.from(await page.evaluate(i => window.still(i, 0.45, false), n), 'base64'))
  writeFileSync(new URL(`${id}.webm`, out), Buffer.from(await page.evaluate(i => window.video(i), n), 'base64'))
  console.log(id)
}
for (let n = 0; n < REELS.length; n++) {
  const id = REELS[n].id
  writeFileSync(new URL(`${id}.png`, out), Buffer.from(await page.evaluate(i => window.reelStill(i, 0.62), n), 'base64'))
  writeFileSync(new URL(`${id}.webm`, out), Buffer.from(await page.evaluate(i => window.reel(i), n), 'base64'))
  console.log(id)
}
await browser.close(); server.close()
