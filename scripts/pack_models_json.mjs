// Pour la démo hébergée (qui ne sert pas les .glb) : remplace dist/models/*.glb par *.json { glb: base64 }.
// Usage : npm run build:demo
import { readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
const dir = new URL('../dist/models/', import.meta.url)
for (const f of readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  writeFileSync(new URL(f.replace(/\.glb$/, '.json'), dir), JSON.stringify({ glb: readFileSync(new URL(f, dir)).toString('base64') }))
  rmSync(new URL(f, dir))
  console.log(f, '→ json')
}
