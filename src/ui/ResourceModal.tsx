import { useEffect, useRef } from 'react'
import { KIND_LABEL, type Resource } from '../data/resources'
import type { UserApi } from '../store'
import { ModelStage } from './ModelStage'
import { useTimeTracker, type Who } from './useTimeTracker'
import { IconCheck, IconClock, IconExternal, IconHeart, IconThumbDown, IconThumbUp, IconX, KindIcon } from './icons'

export function ResourceModal({ resource: r, api, who, onClose }: { resource: Resource; api: UserApi; who?: Who; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useTimeTracker(who ?? null, 'lesson', r.id, r.title)
  const { user } = api
  const fav = user.favorites.includes(r.id)
  const useful = user.useful.includes(r.id) ? true : user.notUseful.includes(r.id) ? false : null
  const seen = user.seen.includes(r.id)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current?.close() }} aria-labelledby="modal-title">
      <div className="modal__body">
        <button className="icon-btn modal__close" onClick={() => ref.current?.close()} aria-label="Fermer"><IconX /></button>
        <div className="modal__model"><ModelStage kind={r.kind} size={120} /></div>
        <span className={`kind kind--${r.kind}`}><KindIcon kind={r.kind} />{KIND_LABEL[r.kind]}</span>
        <h2 id="modal-title">{r.title}</h2>
        <p className="muted">{r.topic} · {r.level} · <span className="with-icon"><IconClock width={14} height={14} />≈ {r.duration} min</span></p>
        <p>{r.description}</p>
        <div className="tags">{r.tags.map(t => <span key={t} className="chip">{t}</span>)}</div>

        <div className="source">
          <a className="btn btn--primary" href={r.url} target="_blank" rel="noreferrer"><IconExternal />Ouvrir sur freeCodeCamp</a>
          <span className="muted">{r.steps} étape{r.steps > 1 ? 's' : ''} · certification {r.topic}</span>
        </div>

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={() => api.markSeen(r.id)} disabled={seen}>
            <IconCheck />{seen ? 'Consulté' : 'Marquer comme consulté'}
          </button>
          <button className={`btn btn--ghost ${fav ? 'is-on' : ''}`} aria-pressed={fav} onClick={() => api.toggleFavorite(r.id)}>
            <IconHeart fill={fav ? 'currentColor' : 'none'} />Favori
          </button>
          <div className="segmented" role="group" aria-label="Cette ressource vous a-t-elle été utile ?">
            <button aria-pressed={useful === true} onClick={() => api.setFeedback(r.id, useful === true ? null : true)}><IconThumbUp />Utile</button>
            <button aria-pressed={useful === false} onClick={() => api.setFeedback(r.id, useful === false ? null : false)}><IconThumbDown />Pas utile</button>
          </div>
        </div>
        <p className="hint">Les favoris et les ressources utiles enrichissent votre profil de contenu. Les ressources consultées peuvent être exclues des recommandations.</p>
      </div>
    </dialog>
  )
}
