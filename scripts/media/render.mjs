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
// `node render.mjs reels|loop|films|trailers` ne refait que les reels, la boucle de l'accueil, les en-têtes ou les bandes-annonces (ffmpeg requis).
const only = process.argv[2]

const server = createServer((req, res) => {
  const name = req.url === '/' ? 'render.html' : req.url.slice(1)
  const files = { 'render.html': 1, 'scenes.js': 1, 'reels.js': 1, 'loop.js': 1, 'films.js': 1, 'src/ui/cinema-core.js': '../../src/ui/cinema-core.js', 'src/ui/trailer-core.js': '../../src/ui/trailer-core.js' }
  const key = name.replace(/^(\.\.\/)+/, '')
  if (!files[key]) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': key.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(readFileSync(new URL(files[key] === 1 ? key : files[key], here)))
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
if (!only || only === 'films') {
  // Monde réel : coordonnées 3D des leçons (MDS du TF-IDF), un profil « css flexbox » et ses 5 recommandations.
  const { buildIndex, embed3d, placeProfile, recommend, DEFAULT_PARAMS } = await import('../../src/recsys/engine.ts')
  const catalogue = JSON.parse(readFileSync(new URL('../../src/data/fcc-catalogue.json', import.meta.url)))
  const topics = [...new Set(catalogue.map(r => r.topic))]
  const TONES = ['#e8a59c', '#e3c07f', '#9fd0b2', '#9cc1ea', '#c3b2ef', '#e9a9cb', '#94d0cd', '#b9b6ad', '#c7d08e']
  const index = buildIndex(catalogue)
  const raw = embed3d(catalogue.map(r => r.id), index)
  const xyz = raw.map(p => p.map(v => Math.sign(v) * Math.sqrt(Math.abs(v))))
  const coords = new Map(catalogue.map((r, i) => [r.id, xyz[i]]))
  const profile = { interests: 'css flexbox', liked: [] }
  const t0 = catalogue.filter(r => r.topic === topics[2]).map(r => coords.get(r.id))
  const world = {
    points: catalogue.map(r => ({ id: r.id, p: coords.get(r.id), tone: TONES[topics.indexOf(r.topic) % TONES.length] })),
    profile: placeProfile(profile, catalogue, index, coords),
    topic: t0.reduce((a, p) => a.map((v, k) => v + p[k] / t0.length), [0, 0, 0]),
    recs: recommend('tfidf_mmr', profile, catalogue, { ...DEFAULT_PARAMS, k: 5 }, index).items.map(i => i.id),
  }
  const { SHOTS } = await import('./films.js')
  for (const id of Object.keys(SHOTS)) {
    const dir = mkdtempSync(join(tmpdir(), 'film-')), FPS = 24, N = 12 * FPS
    for (let i = 0; i < N; i++) writeFileSync(join(dir, `${String(i).padStart(4, '0')}.jpg`), Buffer.from(await page.evaluate((w, s, u) => window.filmStill(w, s, u), world, id, i / N), 'base64'))
    writeFileSync(new URL(`film-${id}.jpg`, out), Buffer.from(await page.evaluate((w, s) => window.filmStill(w, s, 0.25), world, id), 'base64'))
    const input = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg')]
    execFileSync('ffmpeg', [...input, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-an', new URL(`film-${id}.webm`, out).pathname])
    execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', new URL(`film-${id}.mp4`, out).pathname])
    rmSync(dir, { recursive: true })
    console.log(`film-${id}`)
  }
}
if (!only || only === 'trailers') {
  // Une bande-annonce de 10 s par certification, tirée de son contenu (mots-clés, titres, nom).
  const { topicLayers, topicSlug, TONES, P } = await import('../../src/ui/trailer-core.js')
  const catalogue = JSON.parse(readFileSync(new URL('../../src/data/fcc-catalogue.json', import.meta.url)))
  const topics = [...new Set(catalogue.map(r => r.topic))]
  for (const [i, topic] of topics.entries()) {
    const d = { tone: TONES[i % TONES.length], ...topicLayers(topic, catalogue) }, id = `trailer-${topicSlug(topic)}`
    const dir = mkdtempSync(join(tmpdir(), 'trailer-')), FPS = 24, N = P * FPS
    for (let k = 0; k < N; k++) writeFileSync(join(dir, `${String(k).padStart(4, '0')}.jpg`), Buffer.from(await page.evaluate((d, u) => window.trailerStill(d, u), d, k / N), 'base64'))
    writeFileSync(new URL(`${id}.jpg`, out), Buffer.from(await page.evaluate(d => window.trailerStill(d, 0.3), d), 'base64'))
    const input = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg')]
    execFileSync('ffmpeg', [...input, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-an', new URL(`${id}.webm`, out).pathname])
    execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-crf', '31', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', new URL(`${id}.mp4`, out).pathname])
    rmSync(dir, { recursive: true })
    console.log(id)
  }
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
