import { useEffect, useRef, useState } from 'react'
import { REELS, type Reel } from '../data/media'
import { RESOURCES, type Resource } from '../data/resources'
import type { UserApi } from '../store'
import { IconArrowRight, IconHeart, IconPlay } from '../ui/icons'
import { useTimeTracker, type Who } from '../ui/useTimeTracker'

const byId = new Map(RESOURCES.map(r => [r.id, r]))

/**
 * Reels : fil vertical de vidéos courtes. Défilement natif avec accroche (scroll-snap),
 * boutons et flèches du clavier pour passer d'un reel à l'autre. Seul le reel visible joue.
 */
export function Reels({ who, api, open }: { who: Who; api: UserApi; open: (r: Resource) => void }) {
  const feed = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const root = feed.current
    if (!root) return
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i))
    }, { root, threshold: 0.6 })
    root.querySelectorAll('.reel').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  const go = (i: number) => {
    const n = Math.max(0, Math.min(REELS.length - 1, i))
    feed.current?.querySelector<HTMLElement>(`[data-i="${n}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, dialog')) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(active + 1) }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  return (
    <div className="reels">
      <div className="reels__side container">
        <h1 className="h1">Reels</h1>
        <p className="section__lead">Dix vidéos de 12 secondes pour apprendre une notion de code. Faites défiler, puis ouvrez la leçon qui va plus loin.</p>
        <div className="reels__nav">
          <button className="btn btn--ghost" onClick={() => go(active - 1)} disabled={active === 0}>Précédent</button>
          <span className="mono small" aria-live="polite">{active + 1} / {REELS.length}</span>
          <button className="btn btn--ghost" onClick={() => go(active + 1)} disabled={active === REELS.length - 1}>Suivant</button>
        </div>
      </div>
      <div className="reels__feed" ref={feed} aria-label="Fil de reels">
        {REELS.map((r, i) => (
          <ReelItem key={r.id} reel={r} i={i} active={i === active} who={who}
            saved={api.user.favorites.includes(r.lesson)} onSave={() => api.toggleFavorite(r.lesson)}
            onOpen={() => { const l = byId.get(r.lesson); if (l) open(l) }} />
        ))}
      </div>
    </div>
  )
}

function ReelItem({ reel: r, i, active, who, saved, onSave, onOpen }: {
  reel: Reel; i: number; active: boolean; who: Who; saved: boolean; onSave: () => void; onOpen: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(false)
  const lesson = byId.get(r.lesson)
  useTimeTracker(who, 'media', r.id, `Reel : ${r.hook}`, active && !paused)

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (active) { v.currentTime = 0; v.play().then(() => setPaused(false)).catch(() => setPaused(true)) }
    else v.pause()
  }, [active])

  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.paused) { v.play().catch(() => {}); setPaused(false) } else { v.pause(); setPaused(true) }
  }

  return (
    <section className="reel" data-i={i} aria-label={`Reel ${i + 1} : ${r.hook}`}>
      <div className="reel__frame">
        <video ref={video} src={r.src} poster={r.poster} muted loop playsInline preload={i < 2 ? 'auto' : 'metadata'}
          onClick={toggle} aria-label={`${r.hook}. ${r.takeaway}`} />
        <button className="reel__toggle" onClick={toggle} aria-label={paused ? 'Lire' : 'Mettre en pause'}>
          {paused ? <IconPlay /> : <span className="reel__pause" aria-hidden="true" />}
        </button>
        <div className="reel__actions">
          <button className={`reel__action ${saved ? 'is-on' : ''}`} onClick={onSave} aria-pressed={saved}
            aria-label={saved ? 'Retirer la leçon des favoris' : 'Ajouter la leçon aux favoris'}><IconHeart /></button>
        </div>
      </div>
      <div className="reel__info">
        {lesson && <button className="btn btn--primary" onClick={onOpen}>Voir la leçon : {lesson.title}<IconArrowRight /></button>}
      </div>
    </section>
  )
}
