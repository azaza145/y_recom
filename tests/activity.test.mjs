import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { summarize, formatSeconds, liveVisits, since, toCSV, groupBy } from '../src/activity.ts'
import { MEDIA, CONCEPTS, REELS } from '../src/data/media.ts'
import { REELS as REEL_SCENES } from '../scripts/media/reels.js'
import catalogue from '../src/data/fcc-catalogue.json' with { type: 'json' }
import { roleOf, isAdmin } from '../src/auth.ts'
import { SCENES } from '../scripts/media/scenes.js'

const ev = (user, kind, id, seconds, last = '2026-12-17T10:00:00.000Z') =>
  ({ vid: `${user}-${kind}-${id}-${seconds}-${last}`, user, name: user.toUpperCase(), kind, id, label: `L-${id}`, seconds, start: last, last })

test('summarize additionne les secondes par utilisateur, page, leçon et média', () => {
  const s = summarize([ev('a', 'page', 'lab', 30), ev('a', 'lesson', 'x', 12), ev('b', 'page', 'lab', 10), ev('b', 'media', 'm1', 8)])
  assert.equal(s.total, 60)
  assert.equal(s.visits, 4)
  assert.equal(s.users, 2)
  assert.equal(s.average, 15)
  assert.deepEqual(s.byUser.map(r => [r.label, r.seconds]), [['A', 42], ['B', 18]])
  assert.deepEqual(s.pages.map(r => [r.key, r.seconds, r.visits]), [['lab', 40, 2]])
  assert.equal(s.lessons[0].seconds, 12)
  assert.equal(s.media[0].key, 'm1')
})

test('summarize gère une liste vide', () => {
  const s = summarize([])
  assert.equal(s.total, 0); assert.equal(s.average, 0); assert.deepEqual(s.byUser, [])
})

test('groupBy trie par temps décroissant', () => {
  const rows = groupBy([ev('a', 'page', 'p', 5), ev('b', 'page', 'p', 50)], e => e.user, e => e.name)
  assert.deepEqual(rows.map(r => r.key), ['b', 'a'])
})

test('formatSeconds écrit les durées en français', () => {
  assert.equal(formatSeconds(42), '42 s')
  assert.equal(formatSeconds(75), '1 min 15 s')
  assert.equal(formatSeconds(3720), '1 h 02 min')
})

test('liveVisits et since filtrent sur la dernière seconde comptée', () => {
  const now = Date.parse('2026-12-17T10:00:10.000Z')
  const list = [ev('a', 'page', 'p', 5, '2026-12-17T10:00:05.000Z'), ev('b', 'page', 'p', 5, '2026-12-17T09:00:00.000Z')]
  assert.deepEqual(liveVisits(list, now).map(e => e.user), ['a'])
  assert.equal(since(list, Date.parse('2026-12-17T09:30:00.000Z')).length, 1)
  assert.equal(since(list, null).length, 2)
})

test('toCSV échappe les virgules et guillemets', () => {
  const e = { ...ev('a', 'lesson', 'x', 3), label: 'Titre, avec "guillemets"' }
  const [head, row] = toCSV([e]).split('\n')
  assert.equal(head, 'utilisateur,type,element,identifiant,debut,secondes')
  assert.ok(row.includes('"Titre, avec ""guillemets"""'))
})

test('30 médias : 15 vidéos et 15 schémas, fichiers présents et synchronisés avec les scènes', () => {
  assert.equal(MEDIA.length, 30)
  assert.equal(MEDIA.filter(m => m.type === 'video').length, 15)
  assert.equal(new Set(MEDIA.map(m => m.id)).size, 30)
  assert.deepEqual(CONCEPTS.map(c => c.id), SCENES.map(s => s.id))
  assert.deepEqual(CONCEPTS.map(c => c.title), SCENES.map(s => s.title))
  for (const m of MEDIA) for (const f of [m.src, m.poster]) assert.ok(existsSync(new URL(`../public/${f.slice(2)}`, import.meta.url)), f)
})

test('10 reels : fichiers présents, synchronisés avec les scènes, liés à une leçon du catalogue', () => {
  assert.equal(REELS.length, 10)
  assert.deepEqual(REELS.map(r => [r.id, r.hook, r.lesson]), REEL_SCENES.map(r => [r.id, r.hook, r.lesson]))
  const ids = new Set(catalogue.map(r => r.id))
  for (const r of REELS) {
    assert.ok(ids.has(r.lesson), r.lesson)
    for (const f of [r.src, r.poster]) assert.ok(existsSync(new URL(`../public/${f.slice(2)}`, import.meta.url)), f)
  }
})

test('rôles : utilisateur par défaut, admin seulement si le rôle le dit', () => {
  assert.equal(roleOf({ email: 'x@y.fr' }), 'user')
  assert.equal(roleOf({ email: 'admin@e-withme.app' }), 'admin')
  assert.equal(roleOf({ email: 'admin@e-withme.app', role: 'user' }), 'user')
  assert.equal(roleOf({ email: 'x@y.fr', role: 'admin' }), 'admin')
  assert.equal(isAdmin({ id: '1', name: 'A', email: 'a@b.fr', role: 'user' }), false)
  assert.equal(isAdmin({ id: '1', name: 'A', email: 'a@b.fr', role: 'admin' }), true)
  assert.equal(isAdmin(null), false)
})

test('Explorer : une bande-annonce par certification, et des couches tirées du contenu', async () => {
  const { topicSlug, topicLayers, lessonLayers } = await import('../src/ui/trailer-core.js')
  const topics = [...new Set(catalogue.map(r => r.topic))]
  for (const topic of topics) {
    for (const ext of ['webm', 'mp4', 'jpg']) assert.ok(existsSync(new URL(`../public/media/trailer-${topicSlug(topic)}.${ext}`, import.meta.url)), `${topic} ${ext}`)
    const l = topicLayers(topic, catalogue)
    assert.ok(l.mid.length > 0 && l.far.length > 0)
  }
  assert.equal(topicSlug('Bases de données relationnelles'), 'bases-de-donnees-relationnelles')
  const one = lessonLayers(catalogue[0])
  assert.deepEqual(one.near, [catalogue[0].title])
})
