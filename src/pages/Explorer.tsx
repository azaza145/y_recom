import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { REELS, type Reel } from '../data/media'
import { KIND_LABEL, RESOURCES, TOPICS, type Resource } from '../data/resources'
import { DEFAULT_PARAMS, recommend } from '../recsys/engine'
import { likedIds, type UserApi } from '../store'
import { INDEX } from './ForYou'
import { drawTrailer, lessonLayers, TONES, topicSlug } from '../ui/trailer-core.js'
import { IconArrowRight, IconClock, IconHeart, IconPlay } from '../ui/icons'

const byId = new Map(RESOURCES.map(r => [r.id, r]))
const reelOf = new Map(REELS.map(r => [r.lesson, r]))
const toneOf = (topic: string) => TONES[Math.max(0, TOPICS.indexOf(topic)) % TONES.length]
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const trailer = (topic: string) => `./media/trailer-${topicSlug(topic)}`

/**
 * Explorer : le catalogue façon plateforme vidéo. Une leçon à la une sur la bande-annonce de sa
 * certification, puis des rangées d'affiches animées. Au survol, l'affiche joue un aperçu tiré du
 * contenu de la leçon (ou son reel). Le fond prend la teinte de la certification survolée.
 */
export function Explorer({ api, open }: { api: UserApi; open: (r: Resource) => void }) {
  const { user } = api
  const liked = likedIds(user)
  const recs = useMemo(
    () => recommend('tfidf_mmr', { interests: user.interests, liked, exclude: user.notUseful }, RESOURCES, { ...DEFAULT_PARAMS, k: 12 }, INDEX).items
      .map(i => ({ r: byId.get(i.id)!, because: i.because })).filter(x => x.r),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user.interests, liked.join(), user.notUseful.join()],
  )
  const featured = recs.slice(0, 5)
  const [at, setAt] = useState(0)
  const [hold, setHold] = useState(false)
  const [tone, setTone] = useState<string | null>(null)
  const hero = featured[at % Math.max(1, featured.length)]?.r

  // La une change toutes les 9 s, sauf au survol, au clavier ou si l'utilisateur réduit les animations.
  useEffect(() => {
    if (hold || featured.length < 2 || reduceMotion()) return
    const t = window.setTimeout(() => setAt(a => (a + 1) % featured.length), 9000)
    return () => window.clearTimeout(t)
  }, [at, hold, featured.length])

  const rows = useMemo(() => TOPICS
    .map(topic => ({ topic, items: RESOURCES.filter(r => r.topic === topic).sort((a, b) => b.views - a.views).slice(0, 14) }))
    .filter(row => row.items.length >= 3), [])
  const seen = user.seen.map(id => byId.get(id)).filter((r): r is Resource => !!r).slice(-12).reverse()

  const style = { '--tone': tone ?? (hero ? toneOf(hero.topic) : TONES[0]) } as CSSProperties
  const card = (r: Resource, rank?: number) => (
    <Poster key={r.id} r={r} rank={rank} saved={user.favorites.includes(r.id)} onSave={() => api.toggleFavorite(r.id)}
      onOpen={() => open(r)} onTone={setTone} />
  )

  return (
    <div className="explorer" style={style}>
      <div className="explorer__bg" aria-hidden="true" />
      {hero && (
        <Hero r={hero} because={featured[at % featured.length].because} saved={user.favorites.includes(hero.id)}
          onSave={() => api.toggleFavorite(hero.id)} onOpen={() => open(hero)} onHold={setHold}
          dots={featured.map(f => f.r.title)} at={at % featured.length} setAt={setAt} />
      )}
      <div className="explorer__rows">
        <Row title={user.interests.trim() || liked.length ? 'Recommandé pour vous' : 'Les plus suivies'} note={user.interests.trim() ? `Profil : ${user.interests}` : 'Ajoutez des intérêts dans « Pour vous » pour personnaliser.'}>
          {recs.map((x, i) => card(x.r, i + 1))}
        </Row>
        <Row title="Reels à regarder" note="12 secondes pour une notion, puis la leçon qui va plus loin.">
          {REELS.map(reel => <ReelPoster key={reel.id} reel={reel} onOpen={() => { const l = byId.get(reel.lesson); if (l) open(l) }} onTone={setTone} />)}
        </Row>
        {seen.length > 0 && <Row title="Reprendre">{seen.map(r => card(r))}</Row>}
        {rows.map(row => <Row key={row.topic} title={row.topic}>{row.items.map(r => card(r))}</Row>)}
      </div>
    </div>
  )
}

function Hero({ r, because, saved, onSave, onOpen, onHold, dots, at, setAt }: {
  r: Resource; because: string[]; saved: boolean; onSave: () => void; onOpen: () => void; onHold: (h: boolean) => void
  dots: string[]; at: number; setAt: (i: number) => void
}) {
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(!reduceMotion())

  // Parallaxe : la vidéo descend moins vite que la page, le texte remonte et s'efface ; léger suivi du pointeur.
  useEffect(() => {
    const el = ref.current
    if (!el || reduceMotion()) return
    let raf = 0
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => el.style.setProperty('--sy', String(Math.min(window.scrollY, 900)))) }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const b = el.getBoundingClientRect()
      el.style.setProperty('--px', ((e.clientX - b.left) / b.width - 0.5).toFixed(3))
      el.style.setProperty('--py', ((e.clientY - b.top) / b.height - 0.5).toFixed(3))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('pointermove', onMove)
    return () => { window.removeEventListener('scroll', onScroll); el.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (playing) v.play().catch(() => setPlaying(false)); else v.pause()
  }, [playing, r.topic])

  return (
    <section ref={ref} className="xhero" aria-label="À la une" onPointerEnter={() => onHold(true)} onPointerLeave={() => onHold(false)}
      onFocus={() => onHold(true)} onBlur={() => onHold(false)}>
      <div className="xhero__media" aria-hidden="true">
        <video key={r.topic} ref={video} className="xhero__video" muted loop playsInline autoPlay={playing} poster={`${trailer(r.topic)}.jpg`} tabIndex={-1}>
          <source src={`${trailer(r.topic)}.webm`} type="video/webm" />
          <source src={`${trailer(r.topic)}.mp4`} type="video/mp4" />
        </video>
      </div>
      <div className="xhero__shade" aria-hidden="true" />
      <div key={r.id} className="xhero__copy container">
        <p className="xhero__kicker">À la une pour vous · {r.topic}</p>
        <h1 className="xhero__title">{r.title}</h1>
        <p className="xhero__meta">
          <span>{KIND_LABEL[r.kind]}</span><span>{r.level}</span><span><IconClock /> ≈ {r.duration} min</span><span>{r.steps} étapes</span>
        </p>
        <p className="xhero__desc">{r.description}</p>
        {because.length > 0 && <p className="xhero__because">Parce que : {because.slice(0, 3).join(' · ')}</p>}
        <div className="xhero__actions">
          <button className="xbtn xbtn--primary xbtn--lg" onClick={onOpen}><IconPlay />Commencer la leçon</button>
          <button className={`xbtn xbtn--lg ${saved ? 'is-on' : ''}`} onClick={onSave} aria-pressed={saved}><IconHeart />{saved ? 'Dans mes favoris' : 'Ma liste'}</button>
        </div>
      </div>
      <div className="xhero__dots container" role="group" aria-label="Choisir la leçon à la une">
        {dots.map((t, i) => <button key={i} className={i === at ? 'is-on' : ''} onClick={() => setAt(i)} aria-label={t} aria-pressed={i === at} />)}
        <button className="xhero__toggle" onClick={() => setPlaying(p => !p)} aria-pressed={!playing}>{playing ? 'Pause' : 'Lecture'}</button>
      </div>
    </section>
  )
}

function Row({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const [inView, setInView] = useState(false)
  const update = () => {
    const t = track.current
    if (t) setEdge({ start: t.scrollLeft < 8, end: t.scrollLeft + t.clientWidth > t.scrollWidth - 8 })
  }
  useEffect(() => {
    update()
    const t = track.current
    if (!t) return
    // Les affiches ne s'animent que lorsque la rangée est à l'écran.
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '120px 0px' })
    io.observe(t)
    return () => io.disconnect()
  }, [])
  const by = (dir: number) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: reduceMotion() ? 'auto' : 'smooth' })
  return (
    <section className={`xrow ${inView ? 'is-live' : ''}`} aria-label={title}>
      <div className="xrow__head container">
        <h2 className="xrow__title">{title}</h2>
        {note && <p className="xrow__note">{note}</p>}
        <div className="xrow__arrows">
          <button onClick={() => by(-1)} disabled={edge.start} aria-label={`${title} : précédent`}><IconArrowRight /></button>
          <button onClick={() => by(1)} disabled={edge.end} aria-label={`${title} : suivant`}><IconArrowRight /></button>
        </div>
      </div>
      <div className="xrow__track" ref={track} onScroll={update}>{children}</div>
    </section>
  )
}

/** Survol à la souris : l'aperçu démarre après un court délai. Au toucher : premier appui = aperçu. */
function usePreview(onTone: (t: string | null) => void, tone: string) {
  const [on, setOn] = useState(false)
  const timer = useRef(0)
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    onTone(tone)
    timer.current = window.setTimeout(() => setOn(true), 380)
  }
  const leave = () => { window.clearTimeout(timer.current); setOn(false); onTone(null) }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { on, setOn, enter, leave }
}

function Poster({ r, rank, saved, onSave, onOpen, onTone }: {
  r: Resource; rank?: number; saved: boolean; onSave: () => void; onOpen: () => void; onTone: (t: string | null) => void
}) {
  const tone = toneOf(r.topic)
  const { on, setOn, enter, leave } = usePreview(onTone, tone)
  const reel = reelOf.get(r.id)
  const words = (r.tags.length ? r.tags : [r.title]).slice(0, 6).join(' · ')
  return (
    <article className={`poster ${on ? 'is-preview' : ''}`} style={{ '--c': tone } as CSSProperties}
      onPointerEnter={enter} onPointerLeave={leave} onFocus={() => onTone(tone)} onBlur={() => onTone(null)}>
      <button className="poster__hit" aria-label={`${r.title}, ${KIND_LABEL[r.kind]}, ${r.level}`}
        onClick={e => {
          // Au toucher, le premier appui montre l'aperçu ; le bouton « Voir la leçon » ouvre ensuite.
          if ((e.nativeEvent as PointerEvent).pointerType === 'touch' && !on) { setOn(true); onTone(tone); return }
          onOpen()
        }} />
      <div className="poster__art" aria-hidden="true">
        <span className="poster__drift"><span>{r.title} · {r.title} · </span><span>{r.title} · {r.title} · </span></span>
        <span className="poster__drift poster__drift--b"><span>{words} · {words} · </span><span>{words} · {words} · </span></span>
        <span className="poster__drift poster__drift--c"><span>{KIND_LABEL[r.kind]} · {KIND_LABEL[r.kind]} · </span><span>{KIND_LABEL[r.kind]} · {KIND_LABEL[r.kind]} · </span></span>
        {on && <LivePreview r={r} tone={tone} />}
      </div>
      {rank !== undefined && <span className="poster__rank" aria-hidden="true">{rank}</span>}
      <div className="poster__body">
        <p className="poster__kind">{KIND_LABEL[r.kind]} · {r.level}</p>
        <h3 className="poster__title">{r.title}</h3>
        <div className="poster__more">
          <p className="poster__desc">{r.description}</p>
          <p className="poster__meta"><IconClock /> ≈ {r.duration} min · {r.steps} étapes{reel ? ' · un reel' : ''}</p>
          <div className="poster__actions">
            <button className="xbtn xbtn--primary xbtn--sm" onClick={onOpen}><IconPlay />Voir la leçon</button>
            <button className={`xbtn xbtn--sm xbtn--icon ${saved ? 'is-on' : ''}`} onClick={onSave} aria-pressed={saved}
              aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}><IconHeart /></button>
          </div>
        </div>
      </div>
    </article>
  )
}

function ReelPoster({ reel, onOpen, onTone }: { reel: Reel; onOpen: () => void; onTone: (t: string | null) => void }) {
  const lesson = byId.get(reel.lesson)
  const tone = lesson ? toneOf(lesson.topic) : TONES[0]
  const { on, setOn, enter, leave } = usePreview(onTone, tone)
  return (
    <article className={`poster poster--reel ${on ? 'is-preview' : ''}`} style={{ '--c': tone } as CSSProperties} onPointerEnter={enter} onPointerLeave={leave}>
      <button className="poster__hit" aria-label={`Reel : ${reel.hook}`}
        onClick={e => { if ((e.nativeEvent as PointerEvent).pointerType === 'touch' && !on) { setOn(true); return } onOpen() }} />
      <div className="poster__art" aria-hidden="true">
        <img src={reel.poster} alt="" loading="lazy" />
        {on && <video className="poster__live" src={reel.src} muted loop playsInline autoPlay />}
      </div>
      <div className="poster__body">
        <p className="poster__kind">Reel · {reel.topic}</p>
        <h3 className="poster__title">{reel.hook}</h3>
        <div className="poster__more">
          <p className="poster__desc">{reel.takeaway}</p>
          {lesson && <div className="poster__actions"><button className="xbtn xbtn--primary xbtn--sm" onClick={onOpen}>La leçon<IconArrowRight /></button></div>}
        </div>
      </div>
    </article>
  )
}

/** Aperçu en direct : la bande-annonce de la leçon, dessinée à partir de son contenu. */
function LivePreview({ r, tone }: { r: Resource; tone: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const g = cv?.getContext('2d')
    if (!cv || !g) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = cv.clientWidth, h = cv.clientHeight
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
    const d = { tone, ...lessonLayers(r), steps: r.steps, label: KIND_LABEL[r.kind] }
    const t0 = performance.now(), still = reduceMotion()
    let raf = 0
    const tick = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Animations réduites : une seule image, prise une fois les étapes remplies.
      drawTrailer(g, w, h, d, still ? 5 : (performance.now() - t0) / 1000)
      if (!still) raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [r, tone])
  return <canvas ref={ref} className="poster__live" />
}
