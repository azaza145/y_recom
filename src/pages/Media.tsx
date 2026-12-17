import { useEffect, useRef, useState } from 'react'
import { IN_LAB, MEDIA, type MediaItem, type MediaType } from '../data/media'
import { IconImage, IconPlay, IconVideo, IconX } from '../ui/icons'
import { useTimeTracker, type Who } from '../ui/useTimeTracker'
import { PageFilm } from '../ui/PageFilm'

const FILTERS: { id: MediaType | ''; label: string }[] = [
  { id: '', label: `Tout (${MEDIA.length})` },
  { id: 'video', label: `Vidéos (${MEDIA.filter(m => m.type === 'video').length})` },
  { id: 'image', label: `Schémas (${MEDIA.filter(m => m.type === 'image').length})` },
]

/** Médiathèque : vidéos courtes et schémas sur les notions de recommandation. */
export function Media({ who }: { who: Who }) {
  const [type, setType] = useState<MediaType | ''>('')
  const [opened, setOpened] = useState<MediaItem | null>(null)
  const list = MEDIA.filter(m => !type || m.type === type)

  return (
    <div className="container page">
      <PageFilm id="medias">
        <h1 className="h1">Médias</h1>
        <p className="section__lead">Quinze notions du moteur de recommandation, chacune en vidéo de 8 secondes et en schéma à garder sous les yeux.</p>
      </PageFilm>

      <div className="segmented media__filter" role="group" aria-label="Type de média">
        {FILTERS.map(f => <button key={f.id} aria-pressed={type === f.id} onClick={() => setType(f.id)}>{f.label}</button>)}
      </div>

      <ul className="media__grid">
        {list.map(m => (
          <li key={m.id}>
            <button className="media__card" onClick={() => setOpened(m)} aria-label={`${m.type === 'video' ? 'Lire la vidéo' : 'Voir le schéma'} : ${m.title}`}>
              <span className="media__thumb">
                <img src={m.poster} alt="" loading="lazy" width={640} height={360} />
                {m.type === 'video' && <span className="media__play" aria-hidden="true"><IconPlay /></span>}
              </span>
              <span className="media__meta">
                <span className="kind">{m.type === 'video' ? <><IconVideo />Vidéo · {m.duration} s</> : <><IconImage />Schéma</>}</span>
                <span className="media__title">{m.title}</span>
                <span className="muted small">{m.caption}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {opened && <MediaViewer key={opened.id} item={opened} who={who} onClose={() => setOpened(null)} />}
    </div>
  )
}

function MediaViewer({ item: m, who, onClose }: { item: MediaItem; who: Who; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useTimeTracker(who, 'media', m.id, `${m.title} (${m.type === 'video' ? 'vidéo' : 'schéma'})`)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])

  return (
    <dialog ref={ref} className="modal modal--media" onClose={onClose} onClick={e => { if (e.target === ref.current) ref.current?.close() }} aria-labelledby="media-title">
      <div className="modal__body">
        <button className="icon-btn modal__close" onClick={() => ref.current?.close()} aria-label="Fermer"><IconX /></button>
        <span className="kind">{m.type === 'video' ? <><IconVideo />Vidéo · {m.duration} s</> : <><IconImage />Schéma</>}</span>
        <h2 id="media-title">{m.title}</h2>
        <div className="media__stage">
          {m.type === 'video'
            ? <video src={m.src} poster={m.poster} controls autoPlay muted playsInline loop width={1280} height={720} />
            : <img src={m.src} alt={`${m.title} : ${m.caption}`} width={1280} height={720} />}
        </div>
        <p className="media__caption">{m.caption}</p>
        {IN_LAB.has(m.concept) && <p className="small"><a href="#lab" onClick={() => ref.current?.close()}>Essayer cette notion dans le laboratoire</a></p>}
      </div>
    </dialog>
  )
}
