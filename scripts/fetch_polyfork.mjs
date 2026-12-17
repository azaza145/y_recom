// Télécharge les modèles GLB Polyfork listés dans src/ui/models.ts vers public/models.
// Usage : node scripts/fetch_polyfork.mjs   (il faut que polyfork.dev soit joignable)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const src = readFileSync(new URL('../src/ui/models.ts', import.meta.url), 'utf8')
const ids = [...src.matchAll(/id: '([a-z0-9-]+)'/g)].map(m => m[1])
mkdirSync(new URL('../public/models/', import.meta.url), { recursive: true })
for (const id of ids) {
  const res = await fetch(`https://polyfork.dev/cdn/${id}.glb`)
  if (!res.ok) { console.error(id, res.status); process.exitCode = 1; continue }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.subarray(0, 4).toString() !== 'glTF') { console.error(id, 'pas un GLB'); process.exitCode = 1; continue }
  writeFileSync(new URL(`../public/models/${id}.glb`, import.meta.url), buf)
  console.log(id, (buf.length / 1024).toFixed(0) + ' Ko')
}
