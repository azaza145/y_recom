import { useMemo, useState } from 'react'
import AnimatedContent from '../components/reactbits/AnimatedContent/AnimatedContent'
import { RESOURCES, type Resource } from '../data/resources'
import { DEFAULT_PARAMS, METHODS, buildIndex, recommend, type MethodId, type Params } from '../recsys/engine'
import { likedIds, type UserApi } from '../store'
import { ResourceCard } from '../ui/ResourceCard'
import { IconInfo, IconRefresh } from '../ui/icons'
import { LessonSpace } from '../ui/LessonSpace'
import { CinemaScene } from '../ui/CinemaScene'
import { PageFilm } from '../ui/PageFilm'

const SUGGESTIONS = ['html forms', 'css flexbox', 'accessibility', 'javascript arrays', 'react', 'python', 'sql', 'node express', 'data visualization']
export const INDEX = buildIndex(RESOURCES)

export function ParamControls({ method, params, setParams }: { method: MethodId; params: Params; setParams: (p: Params) => void }) {
  const usesMmr = method === 'tfidf_mmr' || method === 'hybrid_mmr'
  const slider = (key: keyof Params, label: string, min: number, max: number, step: number, help: string) => (
    <label className="field">
      <span className="field__label">{label} <span className="mono">{key === 'k' || key === 'pool' || key === 'seed' ? params[key] : params[key].toFixed(2)}</span></span>
      <input type="range" min={min} max={max} step={step} value={params[key]}
        onChange={e => setParams({ ...params, [key]: Number(e.target.value) })} aria-describedby={`help-${key}`} />
      <span className="field__help" id={`help-${key}`}>{help}</span>
    </label>
  )
  return (
    <div className="params">
      {slider('k', 'K résultats', 1, 12, 1, 'Nombre de ressources affichées.')}
      {usesMmr && slider('lambda', 'λ MMR', 0, 1, 0.05, 'Plus λ est haut, plus la pertinence prime sur la diversité.')}
      {usesMmr && slider('pool', 'Vivier de candidats', 1, 100, 1, 'MMR travaille dans ces meilleurs candidats.')}
      {method === 'hybrid_mmr' && slider('alpha', 'α contenu', 0, 1, 0.05, 'α=1 : contenu seul ; α=0 : popularité seule.')}
      {method === 'random' && slider('seed', 'Graine', 1, 100, 1, 'Même graine, même tirage.')}
    </div>
  )
}

export function ForYou({ api, open }: { api: UserApi; open: (r: Resource) => void }) {
  const { user } = api
  const [method, setMethod] = useState<MethodId>('tfidf_mmr')
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS)
  const [hideSeen, setHideSeen] = useState(false)
  const [view, setView] = useState<'list' | 'space' | 'cinema'>('list')
  const liked = likedIds(user)

  const result = useMemo(
    () => recommend(method, { interests: user.interests, liked, exclude: [...(hideSeen ? user.seen : []), ...user.notUseful] }, RESOURCES, params, INDEX),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [method, params, user.interests, liked.join(), hideSeen, user.seen.join(), user.notUseful.join()],
  )
  const byId = useMemo(() => new Map(RESOURCES.map(r => [r.id, r])), [])

  const addInterest = (term: string) => {
    const parts = user.interests.split(',').map(s => s.trim()).filter(Boolean)
    if (!parts.includes(term)) api.setInterests([...parts, term].join(', '))
  }

  return (
    <div className="container page">
      <PageFilm id="pour-vous">
        <h1 className="h1">Pour vous</h1>
        <p className="section__lead">Votre liste est recalculée à chaque changement de profil, de méthode ou de paramètre.</p>
      </PageFilm>

      <div className="foryou">
        <aside className="panel" aria-label="Profil et réglages">
          <label className="field">
            <span className="field__label">Vos centres d’intérêt</span>
            <textarea rows={3} value={user.interests} placeholder="ex. css grid, react hooks, sql"
              onChange={e => api.setInterests(e.target.value)} aria-describedby="interests-help" />
            <span className="field__help" id="interests-help">Séparés par des virgules, en anglais comme le contenu freeCodeCamp. {liked.length > 0 && `${liked.length} ressource(s) aimée(s) enrichissent aussi le profil.`}</span>
          </label>
          <div className="suggest" role="group" aria-label="Suggestions d’intérêts">
            {SUGGESTIONS.map(s => <button key={s} className="chip chip--btn" onClick={() => addInterest(s)}>+ {s}</button>)}
          </div>

          <fieldset className="field">
            <legend className="field__label">Méthode</legend>
            <div className="method-pick">
              {METHODS.map(m => (
                <label key={m.id} className={`method-opt ${method === m.id ? 'is-on' : ''}`}>
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span className="method-opt__name">{m.name}</span>
                  <span className="method-opt__fam">{m.family}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <ParamControls method={method} params={params} setParams={setParams} />

          <label className="check">
            <input type="checkbox" checked={hideSeen} onChange={e => setHideSeen(e.target.checked)} />
            Exclure les ressources déjà consultées
          </label>
          <button className="btn btn--ghost" onClick={() => { setParams(DEFAULT_PARAMS); setMethod('tfidf_mmr') }}><IconRefresh />Réinitialiser les réglages</button>
        </aside>

        <section aria-live="polite" aria-label="Recommandations">
          <div className={`notice ${result.fallback ? 'notice--warn' : ''}`}>
            <IconInfo />
            <div>
              <strong>{METHODS.find(m => m.id === result.used)?.name}</strong>
              {result.fallback && <> (demandé : {METHODS.find(m => m.id === result.requested)?.name})</>}
              {' — '}{result.reason}
              <span className="muted mono"> {result.ms.toFixed(1)} ms</span>
            </div>
          </div>
          <div className="segmented view-toggle" role="group" aria-label="Affichage">
            <button aria-pressed={view === 'list'} onClick={() => setView('list')}>Liste</button>
            <button aria-pressed={view === 'cinema'} onClick={() => setView('cinema')}>Cinéma</button>
            <button aria-pressed={view === 'space'} onClick={() => setView('space')}>Carte 3D</button>
          </div>
          {view === 'cinema' ? (
            <CinemaScene key={user.interests} index={INDEX} interests={user.interests} liked={liked} onOpen={open} height={520} title="Vos recommandations, en plan séquence" />
          ) : view === 'space' ? (
            <LessonSpace index={INDEX} interests={user.interests} liked={liked} highlight={result.items.map(i => i.id)} onOpen={open} height={560}
              caption="Vos recommandations sont reliées à votre profil. Cliquez un point pour ouvrir la leçon." />
          ) : (
          <div className="grid">
            {result.items.map((it, i) => {
              const r = byId.get(it.id)!
              return (
                <AnimatedContent key={`${result.used}-${it.id}`} distance={24} duration={0.45} delay={i * 0.04} trigger="mount">
                  <ResourceCard resource={r} rank={i + 1} score={it.relevance} mmr={it.mmr} because={it.because}
                    favorite={user.favorites.includes(r.id)} seen={user.seen.includes(r.id)}
                    onOpen={() => open(r)} onFavorite={() => api.toggleFavorite(r.id)} />
                </AnimatedContent>
              )
            })}
          </div>
          )}
          <p className="hint">Les scores sont des pertinences, pas des probabilités. Avec MMR, une pertinence plus faible peut passer devant si elle apporte de la diversité.</p>
        </section>
      </div>
    </div>
  )
}
