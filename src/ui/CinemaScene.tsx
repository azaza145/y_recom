import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { RESOURCES, TOPICS, type Resource } from '../data/resources'
import { DEFAULT_PARAMS, placeProfile, recommend, type TfidfIndex } from '../recsys/engine'
import { damp, dampAngle, drawCinema, type Cam, type CinemaPoint, type Projected, type V3 } from './cinema-core.js'
import { lessonCoords } from './LessonSpace'
import { IconArrowRight } from './icons'

/** Teintes claires et sourdes par certification, lisibles sur le fond sombre. */
const DARK_TONES = ['#e8a59c', '#e3c07f', '#9fd0b2', '#9cc1ea', '#c3b2ef', '#e9a9cb', '#94d0cd', '#b9b6ad', '#c7d08e']
const tone = (topic: string) => DARK_TONES[TOPICS.indexOf(topic) % DARK_TONES.length]
const PRESETS = ['css flexbox', 'react hooks', 'python classes', 'sql joins', 'accessibility', 'javascript arrays']
const reduceMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

type Shot = { cam: Cam; title: string; sub: string }

/**
 * Scène « cinéma » : les 464 leçons placées en 3D d'après leur texte (TF-IDF + MDS).
 * Sans action, la caméra visite les certifications comme des chapitres. Choisir un intérêt
 * fait glisser la caméra vers votre profil et trace vos 5 recommandations, une à une.
 * Glisser pour tourner, survoler pour lire, cliquer pour ouvrir.
 */
export function CinemaScene({ index, interests = '', liked = [], onOpen, height = 560, title = 'Le film de vos recommandations' }: {
  index: TfidfIndex; interests?: string; liked?: string[]; onOpen?: (r: Resource) => void; height?: number; title?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [query, setQuery] = useState(interests)
  const [asked, setAsked] = useState(interests)
  const [hover, setHover] = useState<{ r: Resource; x: number; y: number } | null>(null)
  const [caption, setCaption] = useState<{ title: string; sub: string } | null>(null)
  const [playing, setPlaying] = useState(!reduceMotion())
  const byId = useMemo(() => new Map(RESOURCES.map(r => [r.id, r])), [])

  // Points et centres des certifications (calcul paresseux, à l'approche de l'écran).
  const world = useRef<{ points: CinemaPoint[]; centers: Map<string, V3> } | null>(null)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return
      io.disconnect()
      setTimeout(() => {
        const coords = lessonCoords(index)
        const points = RESOURCES.map(r => ({ id: r.id, p: coords.get(r.id)!, tone: tone(r.topic) }))
        const centers = new Map(TOPICS.map(t => {
          const ps = RESOURCES.filter(r => r.topic === t).map(r => coords.get(r.id)!)
          return [t, ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length, a[2] + p[2] / ps.length], [0, 0, 0]) as V3]
        }))
        world.current = { points, centers }
        setReady(true)
      }, 30)
    }, { rootMargin: '300px' })
    io.observe(el)
    return () => io.disconnect()
  }, [index])

  // Recommandations du profil demandé.
  const rec = useMemo(() => {
    if (!ready || !asked.trim()) return null
    const res = recommend('tfidf_mmr', { interests: asked, liked }, RESOURCES, { ...DEFAULT_PARAMS, k: 5 }, index)
    const prof = placeProfile({ interests: asked, liked }, RESOURCES, index, lessonCoords(index))
    return { ids: res.items.map(i => i.id), scores: res.items.map(i => i.relevance), prof }
  }, [ready, asked, liked.join(','), index]) // eslint-disable-line react-hooks/exhaustive-deps

  // État d'animation hors React (60 i/s).
  const anim = useRef({ cam: { yaw: 0.6, pitch: 0.25, dist: 3.2, tx: 0, ty: 0, tz: 0, fov: 0.8 } as Cam, target: null as Cam | null, links: 0, drag: false, moved: false, lx: 0, ly: 0, shot: 0, shotAt: 0, userAt: -1e9, proj: [] as Projected[], t: 0 })

  useEffect(() => { anim.current.links = 0; anim.current.userAt = performance.now() }, [rec])

  useEffect(() => {
    const cv = canvas.current, el = wrap.current
    if (!ready || !cv || !el) return
    const g = cv.getContext('2d')!
    let raf = 0, last = performance.now(), visible = true
    const shots: Shot[] = TOPICS.map((t, i) => {
      const c = world.current!.centers.get(t)!
      return { cam: { yaw: 0.4 + i * 0.9, pitch: 0.18 + (i % 3) * 0.12, dist: 1.5, tx: c[0], ty: c[1], tz: c[2], fov: 0.8 }, title: `Chapitre ${i + 1}`, sub: t }
    })
    const wide: Shot = { cam: { yaw: 0.6, pitch: 0.3, dist: 3.1, tx: 0, ty: 0, tz: 0, fov: 0.8 }, title: `${RESOURCES.length} leçons`, sub: 'placées selon leur texte' }

    const frame = (now: number) => {
      const a = anim.current, dt = Math.min(0.05, (now - last) / 1000); last = now; a.t += dt
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
      const r = rec
      // Choix de la cible : profil s'il y en a un, sinon les chapitres (mise en scène automatique).
      let target: Cam
      if (r?.prof) {
        target = { yaw: a.cam.yaw + (playing && !a.drag ? dt * 0.08 : 0), pitch: 0.22, dist: 1.35, tx: r.prof[0], ty: r.prof[1], tz: r.prof[2], fov: 0.8 }
        a.links = Math.min(1, a.links + dt * (playing ? 0.45 : 10))
        setCaption(c => c?.title === 'Votre profil' ? c : { title: 'Votre profil', sub: `« ${asked} »` })
      } else {
        if (playing && now - a.shotAt > 6500 && !a.drag) { a.shot = (a.shot + 1) % (shots.length + 1); a.shotAt = now }
        const s = a.shot === 0 ? wide : shots[a.shot - 1]
        target = { ...s.cam, yaw: s.cam.yaw + Math.sin(a.t * 0.15) * 0.25 }
        setCaption(c => c?.sub === s.sub ? c : { title: s.title, sub: s.sub })
      }
      const userMoving = a.drag || now - a.userAt < 2500
      const rate = playing ? 1.4 : 12
      if (!userMoving) a.cam.yaw = dampAngle(a.cam.yaw, target.yaw, rate * 0.6, dt)
      if (!a.drag) a.cam.pitch = damp(a.cam.pitch, target.pitch, rate * 0.6, dt)
      a.cam.dist = damp(a.cam.dist, target.dist, rate * 0.5, dt)
      a.cam.tx = damp(a.cam.tx, target.tx, rate * 0.5, dt); a.cam.ty = damp(a.cam.ty, target.ty, rate * 0.5, dt); a.cam.tz = damp(a.cam.tz, target.tz, rate * 0.5, dt)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const highlight = new Map((r?.ids ?? []).map((id, i) => [id, i]))
      a.proj = drawCinema(g, w, h, { points: world.current!.points, cam: a.cam, highlight, profile: r?.prof ?? null, links: a.links, hover: hover?.r.id ?? null, time: a.t, dpr: 1, letterbox: 0 }).points
      if (visible) raf = requestAnimationFrame(frame)
    }
    const vis = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) { last = performance.now(); raf = requestAnimationFrame(frame) } })
    vis.observe(el)
    return () => { vis.disconnect(); cancelAnimationFrame(raf) }
  }, [ready, rec, playing, hover?.r.id, asked])

  // Glisser pour tourner ; un clic (sans glisser) ouvre la leçon visée.
  const pick = (x: number, y: number) => {
    let best: Projected | null = null, bd = 18
    for (const p of anim.current.proj) { const d = Math.hypot(p.x - x, p.y - y); if (d < Math.max(bd, p.r + 6) && d < bd + 6) { bd = d; best = p } }
    return best
  }
  const onDown = (e: React.PointerEvent) => { const a = anim.current; a.drag = true; a.moved = false; a.lx = e.clientX; a.ly = e.clientY; (e.target as Element).setPointerCapture(e.pointerId) }
  const onMove = (e: React.PointerEvent) => {
    const a = anim.current, rect = canvas.current!.getBoundingClientRect()
    if (a.drag) {
      const dx = e.clientX - a.lx, dy = e.clientY - a.ly
      if (Math.abs(dx) + Math.abs(dy) > 3) a.moved = true
      a.cam.yaw -= dx * 0.006; a.cam.pitch = Math.max(-1.2, Math.min(1.2, a.cam.pitch + dy * 0.005)); a.lx = e.clientX; a.ly = e.clientY; a.userAt = performance.now()
      return
    }
    const p = pick(e.clientX - rect.left, e.clientY - rect.top)
    setHover(p ? { r: byId.get(p.id)!, x: p.x, y: p.y } : null)
  }
  const onUp = (e: React.PointerEvent) => {
    const a = anim.current; a.drag = false
    if (!a.moved && onOpen) { const rect = canvas.current!.getBoundingClientRect(); const p = pick(e.clientX - rect.left, e.clientY - rect.top); if (p) onOpen(byId.get(p.id)!) }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); setAsked(query.trim()) }
  const choose = (q: string) => { setQuery(q); setAsked(q) }

  const top = rec?.ids.map((id, i) => ({ r: byId.get(id)!, s: rec.scores[i] })) ?? []

  return (
    <section className="cinema" ref={wrap} aria-label={title}>
      <div className="cinema__stage" style={{ height }}>
        <canvas ref={canvas} className="cinema__canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
          onPointerLeave={() => setHover(null)} role="img"
          aria-label={top.length ? `Vos recommandations : ${top.map(t => t.r.title).join(', ')}` : `${RESOURCES.length} leçons placées en 3D selon leur texte`} />
        {!ready && <p className="cinema__loading">Préparation de la scène…</p>}
        {caption && <div className="cinema__caption" aria-live="polite"><span>{caption.title}</span><strong>{caption.sub}</strong></div>}
        {hover && <div className="cinema__tip" style={{ left: hover.x, top: hover.y }}>{hover.r.title}<span>{hover.r.topic}</span></div>}
        {top.length > 0 && (
          <ol className="cinema__credits">
            {top.map((t, i) => (
              <li key={t.r.id} style={{ animationDelay: `${0.4 + i * 0.45}s` }}>
                <button onClick={() => onOpen?.(t.r)}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{t.r.title}<em className="mono">{t.s.toFixed(2)}</em></button>
              </li>
            ))}
          </ol>
        )}
        <button className="cinema__play" onClick={() => setPlaying(p => !p)} aria-pressed={!playing}>{playing ? 'Pause' : 'Lecture'}</button>
      </div>
      <form className="cinema__controls" onSubmit={submit}>
        <h2 className="cinema__title">{title}</h2>
        <div className="cinema__chips" role="group" aria-label="Exemples d’intérêts">
          {PRESETS.map(p => <button type="button" key={p} className={`chip chip--btn ${asked === p ? 'is-on' : ''}`} onClick={() => choose(p)}>{p}</button>)}
        </div>
        <label className="cinema__field">
          <span className="sr-only">Ce que vous voulez apprendre</span>
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Ce que vous voulez apprendre, en anglais" />
          <button className="btn btn--primary">Lancer<IconArrowRight /></button>
        </label>
        {asked && <button type="button" className="link-btn small" onClick={() => { setAsked(''); setQuery('') }}>Revenir à la visite des chapitres</button>}
      </form>
    </section>
  )
}
