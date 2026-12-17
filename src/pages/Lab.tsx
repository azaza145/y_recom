import { useMemo, useState } from 'react'
import { RESOURCES, type Resource } from '../data/resources'
import { DEFAULT_PARAMS, METHODS, novelty, recommend, redundancy, type MethodId, type Params } from '../recsys/engine'
import { likedIds, type UserApi } from '../store'
import { INDEX, ParamControls } from './ForYou'
import { LessonSpace } from '../ui/LessonSpace'
import { PageFilm } from '../ui/PageFilm'

const DOCS: Record<MethodId, { steps: string[]; formula: string; limits: string }> = {
  popular: {
    steps: ['Estimer l’audience de chaque bloc (décroissante le long du parcours freeCodeCamp).', 'Normaliser par le maximum.', 'Trier par ordre décroissant.'],
    formula: 'score(i) = vues(i) / max vues',
    limits: 'Identique pour tous ; renforce le biais de popularité et ignore la longue traîne.',
  },
  random: {
    steps: ['Initialiser un générateur avec la graine.', 'Tirer un score par ressource.', 'Trier.'],
    formula: 'score(i) ~ U(0, 1), graine fixée',
    limits: 'Aucune personnalisation : sert de référence minimale reproductible.',
  },
  tfidf: {
    steps: ['Texte = titre ×2, thème, mots-clés, description.', 'Unigrammes + bigrammes, accents normalisés, mots vides retirés.', 'TF sous-linéaire × IDF lissé, normalisation L2.', 'Profil = intérêts + ressources aimées ; cosinus.'],
    formula: 'w(t,d) = (1 + ln tf) · (ln((1+N)/(1+df)) + 1)\ncos(p, d) = p · d   (vecteurs L2)',
    limits: 'Lexical : « embeddings » et « représentations » ne se rapprochent pas sans terme commun.',
  },
  tfidf_mmr: {
    steps: ['Prendre les meilleurs candidats TF-IDF (vivier).', 'Choisir itérativement le candidat qui maximise le compromis.', 'Arrêter à K.'],
    formula: 'MMR(i) = λ · rel(i) − (1 − λ) · max_{j∈S} sim(i, j)',
    limits: 'λ=1 conserve l’ordre TF-IDF ; un λ trop bas peut remonter des ressources peu pertinentes.',
  },
  hybrid_mmr: {
    steps: ['Normaliser le cosinus TF-IDF par son maximum.', 'Fusionner avec la popularité normalisée.', 'Diversifier avec MMR.'],
    formula: 'rel(i) = α · cos̃(p, i) + (1 − α) · pop̃(i)\npuis MMR(λ)',
    limits: 'Les poids α et λ doivent être choisis et versionnés avant l’évaluation.',
  },
}

export function Lab({ api, open }: { api: UserApi; open: (r: Resource) => void }) {
  const { user } = api
  const [focus, setFocus] = useState<MethodId>('tfidf_mmr')
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS)
  const byId = useMemo(() => new Map(RESOURCES.map(r => [r.id, r])), [])
  const liked = likedIds(user)

  const runs = useMemo(() => METHODS.map(m => {
    const res = recommend(m.id, { interests: user.interests, liked }, RESOURCES, params, INDEX)
    const ids = res.items.map(i => i.id)
    return {
      method: m, res,
      red: redundancy(ids, INDEX),
      nov: novelty(ids, RESOURCES),
      topics: new Set(ids.map(id => byId.get(id)!.topic)).size,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [user.interests, liked.join(), params, byId])

  const doc = DOCS[focus]
  const maxNov = Math.max(...runs.map(r => r.nov), 1)
  const maxRed = Math.max(...runs.map(r => r.red), 1e-9)

  return (
    <div className="container page">
      <PageFilm id="lab">
        <h1 className="h1">Laboratoire d’algorithmes</h1>
        <p className="section__lead">
          Même profil, mêmes paramètres, même catalogue : comparez les classements côte à côte.
          {user.interests.trim() ? <> Profil actuel : <em>{user.interests}</em>.</> : <> Votre profil est vide : les méthodes de contenu se replient sur la popularité. <a href="#pour-vous">Ajoutez des intérêts</a>.</>}
        </p>
      </PageFilm>

      <div className="lab-top">
        <div className="panel lab-doc">
          <div className="tabs" role="tablist" aria-label="Fiche de méthode">
            {METHODS.map(m => (
              <button key={m.id} role="tab" aria-selected={focus === m.id} className={focus === m.id ? 'is-on' : ''} onClick={() => setFocus(m.id)}>{m.name}</button>
            ))}
          </div>
          <div role="tabpanel">
            <p className="method__family">{METHODS.find(m => m.id === focus)!.family}</p>
            <ol className="doc-steps">{doc.steps.map(s => <li key={s}>{s}</li>)}</ol>
            <pre className="formula"><code>{doc.formula}</code></pre>
            <p className="hint"><strong>Limites :</strong> {doc.limits}</p>
          </div>
        </div>
        <div className="panel">
          <h2 className="panel__title">Paramètres de l’essai</h2>
          <ParamControls method={focus} params={params} setParams={setParams} />
          <p className="hint">Les paramètres s’appliquent à toutes les colonnes. Ils ne modifient pas votre profil.</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="metrics">
          <caption>Indicateurs descriptifs de chaque liste (K={params.k})</caption>
          <thead>
            <tr><th scope="col">Méthode</th><th scope="col">Utilisée</th><th scope="col">Redondance (cos. moyen)</th><th scope="col">Nouveauté</th><th scope="col">Thèmes couverts</th><th scope="col">Temps</th></tr>
          </thead>
          <tbody>
            {runs.map(r => (
              <tr key={r.method.id} className={focus === r.method.id ? 'is-focus' : ''}>
                <th scope="row">{r.method.name}</th>
                <td>{r.res.fallback ? <span className="chip chip--warn">repli : popularité</span> : 'oui'}</td>
                <td><Meter value={r.red / maxRed} label={r.red.toFixed(3)} /></td>
                <td><Meter value={r.nov / maxNov} label={r.nov.toFixed(2)} /></td>
                <td className="mono">{r.topics}</td>
                <td className="mono">{r.res.ms.toFixed(1)} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Redondance = similarité cosinus TF-IDF moyenne entre paires de la liste : plus elle est basse, plus la liste est diversifiée (barre relative au maximum). Nouveauté = −log₂ de la part de vues moyenne. Résultats descriptifs sur un catalogue synthétique, sans valeur statistique.</p>

      <section className="lab-space" aria-label="Carte 3D de la méthode sélectionnée">
        <h2 className="h2">Où se trouvent les choix de « {METHODS.find(m => m.id === focus)!.name} » ?</h2>
        <LessonSpace index={INDEX} interests={user.interests} liked={liked} onOpen={open} height={480}
          highlight={runs.find(r => r.method.id === focus)!.res.items.map(i => i.id)}
          caption="Changez de méthode avec les onglets : une liste diversifiée (MMR) s’étale davantage sur la carte." />
      </section>

      <div className="columns">
        {runs.map(r => (
          <section key={r.method.id} className={`col ${focus === r.method.id ? 'is-focus' : ''}`} aria-label={r.method.name}>
            <h3><button className="link-btn" onClick={() => setFocus(r.method.id)}>{r.method.name}</button></h3>
            <ol>
              {r.res.items.map(it => {
                const res = byId.get(it.id)!
                return (
                  <li key={it.id}>
                    <button className="col__item" onClick={() => open(res)}>
                      <span className="col__title">{res.title}</span>
                      <span className="mono muted">{it.relevance.toFixed(2)}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <span className="meter">
      <span className="bar" aria-hidden="true"><span style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, value))})` }} /></span>
      <span className="mono">{label}</span>
    </span>
  )
}
