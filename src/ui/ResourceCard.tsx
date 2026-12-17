import SpotlightCard from '../components/reactbits/SpotlightCard/SpotlightCard'
import { KIND_LABEL, type Resource } from '../data/resources'
import { IconClock, IconHeart, KindIcon } from './icons'

interface Props {
  resource: Resource
  rank?: number
  score?: number
  mmr?: number
  because?: string[]
  favorite: boolean
  seen: boolean
  onOpen: () => void
  onFavorite: () => void
}

export function ResourceCard({ resource: r, rank, score, mmr, because, favorite, seen, onOpen, onFavorite }: Props) {
  return (
    <SpotlightCard data-cursor="Ouvrir" className="rcard" spotlightColor="rgba(139, 92, 246, 0.22)" theme="dark">
      <div className="rcard__top">
        <span className={`kind kind--${r.kind}`}><KindIcon kind={r.kind} />{KIND_LABEL[r.kind]}</span>
        {rank !== undefined && <span className="rank" aria-label={`Rang ${rank}`}>#{rank}</span>}
        <button
          className={`icon-btn ${favorite ? 'is-on' : ''}`}
          onClick={onFavorite}
          aria-pressed={favorite}
          aria-label={favorite ? `Retirer ${r.title} des favoris` : `Ajouter ${r.title} aux favoris`}
        >
          <IconHeart fill={favorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <h3 className="rcard__title">
        <button className="link-btn" onClick={onOpen}>{r.title}</button>
      </h3>
      <p className="rcard__desc">{r.description}</p>

      <div className="rcard__meta">
        <span>{r.topic}</span>
        <span aria-hidden="true">·</span>
        <span>{r.level}</span>
        <span aria-hidden="true">·</span>
        <span className="with-icon"><IconClock width={14} height={14} />≈ {r.duration} min</span>
        {seen && <span className="chip chip--seen">Consulté</span>}
      </div>

      {score !== undefined && (
        <div className="score">
          <div className="score__row">
            <span>Pertinence</span>
            <span className="mono">{score.toFixed(3)}{mmr !== undefined && <span className="muted"> · MMR {mmr.toFixed(3)}</span>}</span>
          </div>
          <div className="bar" role="meter" aria-valuemin={0} aria-valuemax={1} aria-valuenow={Number(score.toFixed(3))} aria-label="Pertinence">
            <span style={{ transform: `scaleX(${Math.min(1, Math.max(0.02, score))})` }} />
          </div>
          {because && because.length > 0 && (
            <p className="because">Parce que : {because.map(t => <span key={t} className="chip">{t}</span>)}</p>
          )}
        </div>
      )}
    </SpotlightCard>
  )
}
