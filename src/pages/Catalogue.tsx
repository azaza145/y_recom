import { useMemo, useState } from 'react'
import ShinyText from '../components/reactbits/ShinyText/ShinyText'
import { KIND_LABEL, LEVELS, RESOURCES, TOPICS, type Kind, type Resource } from '../data/resources'
import { normalize } from '../recsys/engine'
import type { UserApi } from '../store'
import { ResourceCard } from '../ui/ResourceCard'
import { IconSearch } from '../ui/icons'

const PAGE = 12

export function Catalogue({ api, open }: { api: UserApi; open: (r: Resource) => void }) {
  const { user } = api
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('')
  const [kind, setKind] = useState<Kind | ''>('')
  const [onlyFav, setOnlyFav] = useState(false)
  const [page, setPage] = useState(1)

  const items = useMemo(() => {
    const nq = normalize(q.trim())
    return RESOURCES.filter(r =>
      (!nq || normalize(`${r.title} ${r.tags.join(' ')} ${r.description}`).includes(nq)) &&
      (!topic || r.topic === topic) && (!level || r.level === level) && (!kind || r.kind === kind) &&
      (!onlyFav || user.favorites.includes(r.id)))
  }, [q, topic, level, kind, onlyFav, user.favorites])

  const pages = Math.max(1, Math.ceil(items.length / PAGE))
  const current = Math.min(page, pages)
  const shown = items.slice((current - 1) * PAGE, current * PAGE)
  const reset = (fn: () => void) => { fn(); setPage(1) }

  return (
    <div className="container page">
      <header className="page__head">
        <h1><ShinyText text="Catalogue" color="#EDEBF5" shineColor="#C4B5FD" speed={3} /></h1>
        <p className="section__lead">Les blocs du curriculum <a href="https://www.freecodecamp.org/learn" target="_blank" rel="noreferrer">freeCodeCamp</a> : recherche par titre ou mot-clé, filtres par certification, niveau et type.</p>
      </header>

      <div className="filters" role="search">
        <label className="search">
          <IconSearch />
          <span className="sr-only">Rechercher</span>
          <input type="search" placeholder="Rechercher une ressource" value={q} onChange={e => reset(() => setQ(e.target.value))} />
        </label>
        <label className="select"><span className="sr-only">Certification</span>
          <select value={topic} onChange={e => reset(() => setTopic(e.target.value))}>
            <option value="">Toutes les certifications</option>{TOPICS.map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="select"><span className="sr-only">Niveau</span>
          <select value={level} onChange={e => reset(() => setLevel(e.target.value))}>
            <option value="">Tous les niveaux</option>{LEVELS.map(l => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="select"><span className="sr-only">Type</span>
          <select value={kind} onChange={e => reset(() => setKind(e.target.value as Kind | ''))}>
            <option value="">Tous les types</option>
            {(Object.keys(KIND_LABEL) as Kind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={onlyFav} onChange={e => reset(() => setOnlyFav(e.target.checked))} />Favoris uniquement</label>
      </div>

      <p className="muted" aria-live="polite">{items.length} ressource{items.length > 1 ? 's' : ''}</p>

      {shown.length ? (
        <div className="grid">
          {shown.map(r => (
            <ResourceCard key={r.id} resource={r} favorite={user.favorites.includes(r.id)} seen={user.seen.includes(r.id)}
              onOpen={() => open(r)} onFavorite={() => api.toggleFavorite(r.id)} />
          ))}
        </div>
      ) : (
        <div className="empty">Aucune ressource ne correspond. Essayez un autre mot-clé ou retirez un filtre.</div>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button className="btn btn--ghost" disabled={current === 1} onClick={() => setPage(current - 1)}>Précédent</button>
          <span className="mono">{current} / {pages}</span>
          <button className="btn btn--ghost" disabled={current === pages} onClick={() => setPage(current + 1)}>Suivant</button>
        </nav>
      )}
    </div>
  )
}
