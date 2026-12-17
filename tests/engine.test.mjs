import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recommend, buildIndex, tokenize, mmr, diversity, DEFAULT_PARAMS } from '../src/recsys/engine.ts'
import catalogue from '../src/data/fcc-catalogue.json' with { type: 'json' }

const RESOURCES = catalogue
const index = buildIndex(RESOURCES)
const top = (interests, method = 'tfidf', params = DEFAULT_PARAMS, extra = {}) =>
  recommend(method, { interests, liked: [], ...extra }, RESOURCES, params, index)

test('le catalogue freeCodeCamp est chargé avec des identifiants uniques', () => {
  assert.ok(RESOURCES.length > 300)
  assert.equal(new Set(RESOURCES.map(r => r.id)).size, RESOURCES.length)
  for (const r of RESOURCES) assert.ok(r.title && r.url.startsWith('https://www.freecodecamp.org/learn/'))
})

test('tokenize normalise les accents et ajoute des bigrammes', () => {
  const t = tokenize('Évaluer la Diversité')
  assert.ok(t.includes('evaluer'))
  assert.ok(t.includes('evaluer diversite'))
  assert.ok(!t.includes('la'))
})

test('profil vide : repli explicite sur la popularité', () => {
  const r = top('')
  assert.equal(r.used, 'popular')
  assert.equal(r.fallback, true)
  const maxViews = Math.max(...RESOURCES.map(x => x.views))
  assert.equal(RESOURCES.find(x => x.id === r.items[0].id).views, maxViews)
})

test('TF-IDF met en tête un bloc sur flexbox pour cet intérêt', () => {
  const r = top('css flexbox')
  assert.equal(r.used, 'tfidf')
  assert.match(r.items[0].id, /flexbox/)
  assert.ok(r.items[0].because.length > 0)
})

test('TF-IDF trouve React pour un profil React', () => {
  const byId = new Map(RESOURCES.map(r => [r.id, r]))
  const items = top('react state hooks').items.map(i => byId.get(i.id))
  assert.ok(items.every(r => /react/i.test(`${r.title} ${r.description} ${r.tags.join(' ')}`)), items.map(r => r.id).join())
})

test('aléatoire reproductible avec la même graine', () => {
  assert.deepEqual(top('', 'random').items.map(i => i.id), top('', 'random').items.map(i => i.id))
})

test('MMR avec λ=1 conserve l’ordre de pertinence', () => {
  const base = top('javascript arrays', 'tfidf').items.map(i => i.id)
  const m = top('javascript arrays', 'tfidf_mmr', { ...DEFAULT_PARAMS, lambda: 1, pool: 50 }).items.map(i => i.id)
  assert.deepEqual(m, base)
})

test('MMR avec λ faible augmente la diversité', () => {
  const rel = top('javascript arrays', 'tfidf_mmr', { ...DEFAULT_PARAMS, lambda: 1, pool: 50 }).items.map(i => i.id)
  const div = top('javascript arrays', 'tfidf_mmr', { ...DEFAULT_PARAMS, lambda: 0.3, pool: 50 }).items.map(i => i.id)
  assert.ok(diversity(div, index) >= diversity(rel, index))
})

test('les ressources exclues ne sont pas recommandées', () => {
  const first = top('css flexbox').items[0].id
  const r = top('css flexbox', 'hybrid_mmr', DEFAULT_PARAMS, { exclude: [first] })
  assert.ok(!r.items.some(i => i.id === first))
})

test('mmr ne dépasse pas k', () => {
  const c = [1, 2, 3].map(n => ({ id: String(n), relevance: n / 3, because: [] }))
  assert.equal(mmr(c, 2, 0.5, () => 0).length, 2)
})

test('les explications ne répètent pas les mots d’un bigramme', () => {
  const because = top('css flexbox').items[0].because
  assert.ok(because.includes('css flexbox'), because.join())
  assert.ok(!because.includes('flexbox') && !because.includes('css'))
})

test('carte 3D : coordonnées bornées et voisins TF-IDF proches', async () => {
  const { embed3d } = await import('../src/recsys/engine.ts')
  const ids = RESOURCES.map(r => r.id)
  const t0 = performance.now()
  const coords = embed3d(ids, index)
  const ms = performance.now() - t0
  assert.equal(coords.length, ids.length)
  for (const c of coords) for (const v of c) assert.ok(Number.isFinite(v) && Math.abs(v) <= 1 + 1e-9)
  // Les blocs les plus similaires sont plus proches que la moyenne des paires.
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const pos = new Map(ids.map((id, i) => [id, coords[i]]))
  const a = 'lecture-working-with-css-flexbox', b = 'workshop-flexbox-photo-gallery'
  let mean = 0, n = 0
  for (let i = 0; i < ids.length; i += 7) for (let j = i + 3; j < ids.length; j += 11) { mean += dist(coords[i], coords[j]); n++ }
  assert.ok(dist(pos.get(a), pos.get(b)) < mean / n, `flexbox pair ${dist(pos.get(a), pos.get(b))} vs mean ${mean / n}`)
  console.log(`embed3d: ${ms.toFixed(0)} ms`)
})
