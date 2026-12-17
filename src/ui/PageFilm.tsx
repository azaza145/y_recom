import { useEffect, useRef, useState, type ReactNode } from 'react'

/** En-tête de page en bande sombre, avec un plan séquence du moteur en boucle derrière le titre. */
export function PageFilm({ id, children }: { id: 'pour-vous' | 'catalogue' | 'lab' | 'medias'; children: ReactNode }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [playing, setPlaying] = useState(!reduce)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (playing) v.play().catch(() => setPlaying(false)); else v.pause()
  }, [playing])
  return (
    <header className="page__head page-film">
      <video ref={ref} className="page-film__video" muted loop playsInline preload={reduce ? 'none' : 'auto'} poster={`./media/film-${id}.jpg`} aria-hidden="true" tabIndex={-1}>
        <source src={`./media/film-${id}.webm`} type="video/webm" />
        <source src={`./media/film-${id}.mp4`} type="video/mp4" />
      </video>
      <div className="page-film__copy">{children}</div>
      <button className="page-film__toggle" onClick={() => setPlaying(p => !p)} aria-pressed={!playing}>
        {playing ? 'Pause' : 'Lecture'}
      </button>
    </header>
  )
}
