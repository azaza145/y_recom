// Génère les 30 médias de public/media : 15 vidéos WebM (8 s) et 15 schémas PNG, depuis scenes.js,
// plus une image d'aperçu par vidéo (milieu de l'animation), et les 10 reels verticaux (reels.js).
// Usage : npm i --no-save puppeteer-core && CHROME=/chemin/vers/chrome node scripts/media/render.mjs
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const here = new URL('./', import.meta.url)
const out = new URL('../../public/media/', import.meta.url)
mkdirSync(out, { recursive: true })
const { SCENES } = await import('./scenes.js')
const { REELS } = await import('./reels.js')
// `node render.mjs reels` ne refait que les reels ; `node render.mjs loop` que la boucle de l'accueil (ffmpeg requis).
const only = process.argv[2]

const server = createServer((req, res) => {
  const name = req.url === '/' ? 'render.html' : req.url.slice(1)
  if (!['render.html', 'scenes.js', 'reels.js', 'loop.js'].includes(name)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(readFileSync(new URL(name, here)))
}).listen(0)
const url = `http://localhost:${server.address().port}/`

const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 720 })
await page.goto(url, { waitUntil: 'networkidle0' })
await page.evaluate(() => window.ready)
for (let n = 0; n < (only ? 0 : SCENES.length); n++) {
  const id = SCENES[n].id
  writeFileSync(new URL(`${id}.png`, out), Buffer.from(await page.evaluate(i => window.still(i), n), 'base64'))
  writeFileSync(new URL(`${id}-apercu.png`, out), Buffer.from(await page.evaluate(i => window.still(i, 0.45, false), n), 'base64'))
  writeFileSync(new URL(`${id}.webm`, out), Buffer.from(await page.evaluate(i => window.video(i), n), 'base64'))
  console.log(id)
}
for (let n = 0; n < (only && only !== 'reels' ? 0 : REELS.length); n++) {
  const id = REELS[n].id
  writeFileSync(new URL(`${id}.png`, out), Buffer.from(await page.evaluate(i => window.reelStill(i, 0.62), n), 'base64'))
  writeFileSync(new URL(`${id}.webm`, out), Buffer.from(await page.evaluate(i => window.reel(i), n), 'base64'))
  console.log(id)
}
if (!only || only === 'loop') {
  // 12 s à 24 i/s : la dernière image précède la première, la boucle est continue.
  const dir = mkdtempSync(join(tmpdir(), 'loop-')), FPS = 24, N = 12 * FPS
  for (let i = 0; i < N; i++) writeFileSync(join(dir, `${String(i).padStart(4, '0')}.jpg`), Buffer.from(await page.evaluate(u => window.loopStill(u), i / N), 'base64'))
  writeFileSync(new URL('hero-loop.jpg', out), Buffer.from(await page.evaluate(() => window.loopStill(0)), 'base64'))
  const input = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg')]
  execFileSync('ffmpeg', [...input, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '40', '-row-mt', '1', '-an', new URL('hero-loop.webm', out).pathname])
  execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', new URL('hero-loop.mp4', out).pathname])
  rmSync(dir, { recursive: true })
  console.log('hero-loop')
}
await browser.close(); server.close()
