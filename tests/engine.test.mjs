import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recommend, buildIndex, tokenize, mmr, diversity, DEFAULT_PARAMS } from '../src/recsys/engine.ts'
import { RESOURCES } from '../src/data/resources.ts'

test('tokenize normalise les accents et ajoute des bigrammes', () => {
  const t = tokenize('Évaluer la Diversité')
  assert.ok(t.includes('evaluer'))
  assert.ok(t.includes('evaluer diversite'))
  assert.ok(!t.includes('la'))
})

test('profil vide : repli explicite sur la popularité', () => {
  const r = recommend('tfidf', { interests: '', liked: [] }, RESOURCES)
  assert.equal(r.used, 'popular')
  assert.equal(r.fallback, true)
  assert.equal(r.items[0].id, 'r01')
})

test('TF-IDF classe la ressource TF-IDF en tête pour cet intérêt', () => {
  const r = recommend('tfidf', { interests: 'tf-idf cosinus vectorisation', liked: [] }, RESOURCES)
  assert.equal(r.used, 'tfidf')
  assert.equal(r.items[0].id, 'r02')
  assert.ok(r.items[0].because.length > 0)
})

test('aléatoire reproductible avec la même graine', () => {
  const a = recommend('random', { interests: '', liked: [] }, RESOURCES).items.map(i => i.id)
  const b = recommend('random', { interests: '', liked: [] }, RESOURCES).items.map(i => i.id)
  assert.deepEqual(a, b)
})

test('MMR avec λ=1 conserve l’ordre de pertinence', () => {
  const index = buildIndex(RESOURCES)
  const profile = { interests: 'collaboratif évaluation diversité', liked: [] }
  const base = recommend('tfidf', profile, RESOURCES, { ...DEFAULT_PARAMS, k: 6 }, index).items.map(i => i.id)
  const m = recommend('tfidf_mmr', profile, RESOURCES, { ...DEFAULT_PARAMS, k: 6, lambda: 1, pool: 18 }, index).items.map(i => i.id)
  assert.deepEqual(m, base)
})

test('MMR avec λ faible augmente la diversité', () => {
  const index = buildIndex(RESOURCES)
  const profile = { interests: 'recommandation collaboratif contenu', liked: [] }
  const rel = recommend('tfidf_mmr', profile, RESOURCES, { ...DEFAULT_PARAMS, lambda: 1, pool: 18 }, index).items.map(i => i.id)
  const div = recommend('tfidf_mmr', profile, RESOURCES, { ...DEFAULT_PARAMS, lambda: 0.3, pool: 18 }, index).items.map(i => i.id)
  assert.ok(diversity(div, index) >= diversity(rel, index))
})

test('les ressources exclues ne sont pas recommandées', () => {
  const r = recommend('hybrid_mmr', { interests: 'tf-idf', liked: [], exclude: ['r02'] }, RESOURCES)
  assert.ok(!r.items.some(i => i.id === 'r02'))
})

test('mmr ne dépasse pas k', () => {
  const c = [1, 2, 3].map(n => ({ id: String(n), relevance: n / 3, because: [] }))
  assert.equal(mmr(c, 2, 0.5, () => 0).length, 2)
})

test('les explications ne répètent pas les mots d’un bigramme', () => {
  const r = recommend('tfidf', { interests: 'tf-idf', liked: [] }, RESOURCES)
  assert.deepEqual(r.items[0].because, ['tf idf'])
})
