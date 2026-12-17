/**
 * Moteur de recommandation côté navigateur, inspiré des variantes du projet
 * « Learning Recsys Lab » : popularité, aléatoire avec graine, TF-IDF,
 * TF-IDF + MMR et fusion hybride contenu/popularité.
 * Aucune dépendance : le module est testable directement avec Node.
 */

export interface Item {
  id: string
  title: string
  description: string
  topic: string
  tags: string[]
  views: number
}

export type MethodId = 'popular' | 'random' | 'tfidf' | 'tfidf_mmr' | 'hybrid_mmr'

export interface Params {
  k: number
  /** MMR : 1 = pertinence pure, 0 = diversité pure */
  lambda: number
  /** taille du vivier de candidats pour MMR */
  pool: number
  /** poids du contenu dans la fusion hybride */
  alpha: number
  seed: number
}

export const DEFAULT_PARAMS: Params = { k: 6, lambda: 0.7, pool: 12, alpha: 0.7, seed: 42 }

export interface Profile {
  interests: string
  /** ressources aimées ou marquées utiles : enrichissent le profil */
  liked: string[]
  /** ressources à exclure du classement (déjà consultées par ex.) */
  exclude?: string[]
}

export interface Ranked {
  id: string
  /** pertinence (cosinus, popularité normalisée ou fusion) */
  relevance: number
  /** score MMR final, si diversification */
  mmr?: number
  /** termes du profil qui expliquent le score */
  because: string[]
}

export interface Result {
  requested: MethodId
  used: MethodId
  fallback: boolean
  reason: string
  items: Ranked[]
  ms: number
}

const STOPWORDS = new Set(
  ('le la les un une des du de d l et ou en au aux a à pour par sur dans avec sans ce ces cet cette qui que quoi ' +
    'est sont pas plus son sa ses leur leurs nos vos se ne il elle ils elles on nous vous je tu y comment pourquoi ' +
    'the a an of and or to in on for with without is are be this that it as by from at what how why vraiment dit disent')
    .split(' '),
)

export function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ')
}

/** Unigrammes et bigrammes, accents normalisés, mots vides retirés. */
export function tokenize(text: string): string[] {
  const words = normalize(text).split(/[^a-z0-9@]+/).filter(w => w.length > 1 && !STOPWORDS.has(w))
  const grams = [...words]
  for (let i = 0; i < words.length - 1; i++) grams.push(`${words[i]} ${words[i + 1]}`)
  return grams
}

/** Texte d'une ressource : titre deux fois, thème, mots-clés, description. */
export function itemText(item: Item): string {
  return [item.title, item.title, item.topic, item.tags.join(' '), item.description].join(' ')
}

type Vec = Map<string, number>

export interface TfidfIndex {
  idf: Map<string, number>
  vectors: Map<string, Vec>
}

function weigh(tokens: string[], idf: Map<string, number>): Vec {
  const tf = new Map<string, number>()
  for (const t of tokens) if (idf.has(t)) tf.set(t, (tf.get(t) ?? 0) + 1)
  const v: Vec = new Map()
  let norm = 0
  for (const [t, n] of tf) {
    const w = (1 + Math.log(n)) * idf.get(t)! // TF sous-linéaire
    v.set(t, w)
    norm += w * w
  }
  norm = Math.sqrt(norm)
  if (norm > 0) for (const [t, w] of v) v.set(t, w / norm) // normalisation L2
  return v
}

export function buildIndex(items: Item[]): TfidfIndex {
  const docs = items.map(i => tokenize(itemText(i)))
  const df = new Map<string, number>()
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1)
  const n = items.length
  const idf = new Map<string, number>()
  for (const [t, c] of df) idf.set(t, Math.log((1 + n) / (1 + c)) + 1) // IDF lissé
  const vectors = new Map<string, Vec>()
  items.forEach((item, i) => vectors.set(item.id, weigh(docs[i], idf)))
  return { idf, vectors }
}

export function cosine(a: Vec, b: Vec): number {
  const [small, large] = a.size < b.size ? [a, b] : [b, a]
  let s = 0
  for (const [t, w] of small) {
    const o = large.get(t)
    if (o) s += w * o
  }
  return s
}

function topTerms(profile: Vec, doc: Vec, n = 3): string[] {
  const shared = [...profile.keys()]
    .filter(t => doc.has(t))
    .sort((x, y) => profile.get(y)! * doc.get(y)! - profile.get(x)! * doc.get(x)!)
  // Un bigramme retenu couvre ses mots : « tf idf » plutôt que « tf », « idf », « tf idf ».
  const out: string[] = []
  for (const t of [...shared.filter(t => t.includes(' ')), ...shared.filter(t => !t.includes(' '))]) {
    if (out.length === n) break
    if (!out.some(o => o.split(' ').includes(t))) out.push(t)
  }
  return out
}

export function profileVector(profile: Profile, items: Item[], index: TfidfIndex): Vec {
  const byId = new Map(items.map(i => [i.id, i]))
  const liked = profile.liked.map(id => byId.get(id)).filter((i): i is Item => !!i)
  const text = [profile.interests, ...liked.map(itemText)].join(' ')
  return weigh(tokenize(text), index.idf)
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Maximal Marginal Relevance : à chaque étape, choisit le candidat qui
 * maximise λ·pertinence − (1−λ)·max similarité avec les éléments déjà choisis.
 */
export function mmr(candidates: Ranked[], k: number, lambda: number, sim: (a: string, b: string) => number): Ranked[] {
  const rest = [...candidates]
  const chosen: Ranked[] = []
  while (chosen.length < k && rest.length) {
    let best = 0
    let bestScore = -Infinity
    rest.forEach((c, i) => {
      const redundancy = chosen.length ? Math.max(...chosen.map(s => sim(c.id, s.id))) : 0
      const score = lambda * c.relevance - (1 - lambda) * redundancy
      if (score > bestScore) { bestScore = score; best = i }
    })
    const [pick] = rest.splice(best, 1)
    chosen.push({ ...pick, mmr: bestScore })
  }
  return chosen
}

export const METHODS: { id: MethodId; name: string; family: string; short: string }[] = [
  { id: 'popular', name: 'Popularité', family: 'Références', short: 'Les blocs les plus suivis (popularité estimée), identiques pour tous.' },
  { id: 'random', name: 'Aléatoire (graine)', family: 'Références', short: 'Tirage reproductible : la ligne de base à battre.' },
  { id: 'tfidf', name: 'TF-IDF', family: 'Basés sur le contenu', short: 'Similarité cosinus entre votre profil et le texte des ressources.' },
  { id: 'tfidf_mmr', name: 'TF-IDF + MMR', family: 'Basés sur le contenu', short: 'Candidats TF-IDF, puis réordonnancement pour la diversité.' },
  { id: 'hybrid_mmr', name: 'Hybride + MMR', family: 'Hybrides', short: 'Fusion contenu/popularité pondérée par α, puis MMR.' },
]

export function recommend(method: MethodId, profile: Profile, items: Item[], params: Params = DEFAULT_PARAMS, index = buildIndex(items)): Result {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const excluded = new Set(profile.exclude ?? [])
  const pool = items.filter(i => !excluded.has(i.id))
  const k = Math.max(1, Math.min(params.k, pool.length))
  const maxViews = Math.max(1, ...pool.map(i => i.views))
  const pop = (i: Item) => i.views / maxViews
  const sim = (a: string, b: string) => cosine(index.vectors.get(a)!, index.vectors.get(b)!)
  const done = (used: MethodId, items: Ranked[], reason: string, fallback = false): Result => ({
    requested: method, used, fallback, reason, items,
    ms: (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0,
  })

  const popular = () =>
    pool.map(i => ({ id: i.id, relevance: pop(i), because: [] as string[] }))
      .sort((a, b) => b.relevance - a.relevance).slice(0, k)

  if (method === 'popular') return done('popular', popular(), 'Classement par nombre de consultations.')

  if (method === 'random') {
    const r = rng(params.seed)
    const shuffled = pool.map(i => ({ id: i.id, relevance: r(), because: [] as string[] }))
      .sort((a, b) => b.relevance - a.relevance).slice(0, k)
    return done('random', shuffled, `Tirage aléatoire reproductible (graine ${params.seed}).`)
  }

  const pv = profileVector(profile, items, index)
  const content = pool.map(i => {
    const dv = index.vectors.get(i.id)!
    return { id: i.id, relevance: cosine(pv, dv), because: topTerms(pv, dv) }
  })
  const signal = content.some(c => c.relevance > 0)
  if (pv.size === 0 || !signal) {
    return done('popular', popular(),
      pv.size === 0 ? 'Profil vide : repli explicite sur la popularité.' : 'Aucun terme du profil ne recoupe le catalogue : repli sur la popularité.', true)
  }

  if (method === 'tfidf') {
    return done('tfidf', content.sort((a, b) => b.relevance - a.relevance).slice(0, k), 'Similarité cosinus TF-IDF entre votre profil et chaque ressource.')
  }

  let ranked = content
  if (method === 'hybrid_mmr') {
    const maxC = Math.max(...content.map(c => c.relevance))
    const byId = new Map(pool.map(i => [i.id, i]))
    ranked = content.map(c => ({ ...c, relevance: params.alpha * (c.relevance / maxC) + (1 - params.alpha) * pop(byId.get(c.id)!) }))
  }
  const candidates = ranked.sort((a, b) => b.relevance - a.relevance).slice(0, Math.max(k, params.pool))
  const label = method === 'hybrid_mmr' ? `Fusion α=${params.alpha.toFixed(2)} contenu/popularité` : 'Candidats TF-IDF'
  return done(method, mmr(candidates, k, params.lambda, sim), `${label}, puis MMR λ=${params.lambda.toFixed(2)} sur ${candidates.length} candidats.`)
}

/** Similarité cosinus moyenne entre paires de la liste (plus bas = plus diversifié). */
export function redundancy(ids: string[], index: TfidfIndex): number {
  if (ids.length < 2) return 0
  let s = 0, n = 0
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) { s += cosine(index.vectors.get(ids[i])!, index.vectors.get(ids[j])!); n++ }
  return s / n
}

/** Diversité intra-liste : 1 − similarité moyenne entre paires. */
export const diversity = (ids: string[], index: TfidfIndex) => 1 - redundancy(ids, index)

/** Nouveauté : −log2 de la part de vues moyenne (plus haut = moins populaire). */
export function novelty(ids: string[], items: Item[]): number {
  const total = items.reduce((s, i) => s + i.views, 0)
  const byId = new Map(items.map(i => [i.id, i]))
  if (!ids.length) return 0
  return ids.reduce((s, id) => s - Math.log2(byId.get(id)!.views / total), 0) / ids.length
}

/**
 * Carte 3D du catalogue : positionnement multidimensionnel classique (MDS) sur la matrice
 * des similarités cosinus TF-IDF, centrée deux fois ; les 3 premiers vecteurs propres
 * (itération de la puissance avec déflation) donnent les coordonnées x, y, z.
 * Les ressources proches dans l'espace TF-IDF sont proches sur la carte.
 */
export function embed3d(ids: string[], index: TfidfIndex, iterations = 60): [number, number, number][] {
  const n = ids.length
  const vecs = ids.map(id => index.vectors.get(id)!)
  const K = Array.from({ length: n }, () => new Float64Array(n))
  for (let i = 0; i < n; i++) {
    K[i][i] = 1
    for (let j = i + 1; j < n; j++) { const s = cosine(vecs[i], vecs[j]); K[i][j] = s; K[j][i] = s }
  }
  // Double centrage : B = J K J
  const row = K.map(r => r.reduce((a, b) => a + b, 0) / n)
  const all = row.reduce((a, b) => a + b, 0) / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i][j] = K[i][j] - row[i] - row[j] + all

  const coords: [number, number, number][] = ids.map(() => [0, 0, 0])
  const r = rng(7)
  for (let d = 0; d < 3; d++) {
    let v = Float64Array.from({ length: n }, () => r() - 0.5)
    let lambda = 0
    for (let it = 0; it < iterations; it++) {
      const w = new Float64Array(n)
      for (let i = 0; i < n; i++) { let s = 0; const Ki = K[i]; for (let j = 0; j < n; j++) s += Ki[j] * v[j]; w[i] = s }
      const norm = Math.hypot(...w) || 1
      lambda = norm
      v = w.map(x => x / norm)
    }
    const scale = Math.sqrt(Math.max(lambda, 0))
    for (let i = 0; i < n; i++) coords[i][d] = v[i] * scale
    // Déflation : B ← B − λ v vᵀ
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i][j] -= lambda * v[i] * v[j]
  }
  // Normalisation dans le cube [-1, 1]
  const max = Math.max(...coords.flat().map(Math.abs), 1e-9)
  return coords.map(c => [c[0] / max, c[1] / max, c[2] / max])
}

/** Position d'un profil sur la carte : barycentre de ses voisins pondéré par la similarité. */
export function placeProfile(profile: Profile, items: Item[], index: TfidfIndex, coords: Map<string, [number, number, number]>, k = 8): [number, number, number] | null {
  const pv = profileVector(profile, items, index)
  if (!pv.size) return null
  const near = items.map(i => ({ id: i.id, s: cosine(pv, index.vectors.get(i.id)!) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k)
  const total = near.reduce((a, b) => a + b.s, 0)
  if (!total) return null
  const p: [number, number, number] = [0, 0, 0]
  for (const { id, s } of near) { const c = coords.get(id)!; for (let d = 0; d < 3; d++) p[d] += (c[d] * s) / total }
  return p
}
