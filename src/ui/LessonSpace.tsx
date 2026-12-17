import { useEffect, useMemo, useRef, useState } from 'react'
import { RESOURCES, TOPICS, type Resource } from '../data/resources'
import { embed3d, placeProfile, type TfidfIndex } from '../recsys/engine'
import { IconRefresh } from './icons'

type V3 = [number, number, number]

/** Teintes sourdes par certification (lisibles sur fond clair) ; l'accent reste réservé au profil. */
const TONES = ['#c0392b', '#b7791f', '#2f855a', '#2b6cb0', '#6b46c1', '#b83280', '#2c7a7b', '#718096', '#6b7d1a']
export const topicTone = (topic: string) => TONES[TOPICS.indexOf(topic) % TONES.length]

let cache: Map<string, V3> | null = null
/** Calcul paresseux et mémorisé de la carte (≈ 0,3 s une seule fois). */
export function lessonCoords(index: TfidfIndex): Map<string, V3> {
  if (!cache) {
    const ids = RESOURCES.map(r => r.id)
    const raw = embed3d(ids, index)
    // Racine signée par axe : desserre le centre (dense) sans changer l'ordre des points.
    const c = raw.map(p => p.map(v => Math.sign(v) * Math.sqrt(Math.abs(v))) as V3)
    cache = new Map(ids.map((id, i) => [id, c[i]]))
  }
  return cache
}

interface Props {
  index: TfidfIndex
  interests: string
  liked?: string[]
  /** identifiants recommandés, reliés au profil par un trait */
  highlight: string[]
  onOpen?: (r: Resource) => void
  height?: number
  caption?: string
}

const reduce = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Carte 3D interactive des leçons : glisser pour tourner, molette ou boutons pour zoomer,
 * flèches du clavier, survol ou toucher pour lire un titre, clic pour ouvrir la leçon.
 */
export function LessonSpace({ index, interests, liked = [], highlight, onOpen, height = 520, caption }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState<Map<string, V3> | null>(cache)
  const [hover, setHover] = useState<{ r: Resource; x: number; y: number } | null>(null)
  const [active, setActive] = useState<string | null>(null)
  const view = useRef({ yaw: -0.6, pitch: 0.35, zoom: 1, auto: !reduce(), dragging: false, moved: false })
  const projected = useRef<{ id: string; x: number; y: number; r: number }[]>([])
  const byId = useMemo(() => new Map(RESOURCES.map(r => [r.id, r])), [])

  // Calcul hors du premier rendu, quand la carte approche de l'écran.
  useEffect(() => {
    if (coords || !wrap.current) return
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect()
        setTimeout(() => setCoords(lessonCoords(index)), 30)
      }
    }, { rootMargin: '300px' })
    io.observe(wrap.current)
    return () => io.disconnect()
  }, [coords, index])

  const profile = useMemo(() => coords ? placeProfile({ interests, liked }, RESOURCES, index, coords) : null, [coords, interests, liked.join(), index]) // eslint-disable-line react-hooks/exhaustive-deps
  const hl = useMemo(() => new Set(highlight), [highlight.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !coords) return
    const ctx = cv.getContext('2d')!
    let raf = 0
    let w = 0, h = 0
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = cv.clientWidth; h = cv.clientHeight
      cv.width = w * dpr; cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    resize()

    const project = (p: V3) => {
      const v = view.current
      const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch)
      const x1 = p[0] * cy - p[2] * sy, z1 = p[0] * sy + p[2] * cy
      const y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp
      const s = Math.min(w, h) * 0.42 * v.zoom
      const persp = 3 / (3 + z2)
      return { x: w / 2 + x1 * s * persp, y: h / 2 + y2 * s * persp, z: z2, k: persp }
    }

    const draw = () => {
      const v = view.current
      if (v.auto && !v.dragging) v.yaw += 0.0022
      ctx.clearRect(0, 0, w, h)

      // Axes discrets pour donner la profondeur.
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(22,22,26,0.08)'
      for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]) {
        const p1 = project([-a[0], -a[1], -a[2]]), p2 = project(a)
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke()
      }

      const pts = RESOURCES.map(r => ({ r, p: project(coords.get(r.id)!) })).sort((a, b) => b.p.z - a.p.z)
      const pp = profile ? project(profile) : null

      // Traits du profil vers les recommandations.
      if (pp) {
        ctx.strokeStyle = 'rgba(44,61,245,0.55)'
        ctx.lineWidth = 1.25
        for (const { r, p } of pts) if (hl.has(r.id)) { ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(p.x, p.y); ctx.stroke() }
      }

      const hits: typeof projected.current = []
      for (const { r, p } of pts) {
        const isHl = hl.has(r.id)
        const rad = (isHl ? 5.5 : 3) * p.k * Math.sqrt(v.zoom)
        ctx.globalAlpha = isHl ? 1 : Math.max(0.25, Math.min(0.85, 0.55 + p.k * 0.25 - (hl.size ? 0.25 : 0)))
        ctx.fillStyle = topicTone(r.topic)
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill()
        if (isHl || active === r.id) { ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = active === r.id ? '#16161a' : '#ffffff'; ctx.stroke() }
        hits.push({ id: r.id, x: p.x, y: p.y, r: Math.max(rad, 6) })
      }
      ctx.globalAlpha = 1
      projected.current = hits

      if (pp) {
        ctx.fillStyle = '#2c3df5'
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 8 * pp.k, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = 'rgba(44,61,245,0.25)'; ctx.lineWidth = 6
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 13 * pp.k, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = '#16161a'; ctx.font = '600 12px Inter, system-ui, sans-serif'
        ctx.fillText('Vous', pp.x + 14, pp.y + 4)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [coords, profile, hl, active])

  const pick = (x: number, y: number) => {
    let best: { id: string; d: number } | null = null
    for (const p of projected.current) {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d <= p.r + 4 && (!best || d < best.d)) best = { id: p.id, d }
    }
    return best ? byId.get(best.id)! : null
  }
  const local = (e: React.PointerEvent) => { const b = canvas.current!.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }

  const onDown = (e: React.PointerEvent) => {
    const v = view.current
    v.dragging = true; v.moved = false; v.auto = false
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const v = view.current
    if (v.dragging && (e.buttons || e.pointerType !== 'mouse')) {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) v.moved = true
      v.yaw += e.movementX * 0.008
      v.pitch = Math.max(-1.3, Math.min(1.3, v.pitch + e.movementY * 0.008))
      setHover(null)
      return
    }
    const { x, y } = local(e)
    const r = pick(x, y)
    setHover(r ? { r, x, y } : null)
  }
  const onUp = (e: React.PointerEvent) => {
    const v = view.current
    v.dragging = false
    if (v.moved) return
    const { x, y } = local(e)
    const r = pick(x, y)
    if (r) { setActive(r.id); setHover({ r, x, y }); if (e.pointerType === 'mouse') onOpen?.(r) }
  }
  const zoom = (f: number) => { const v = view.current; v.zoom = Math.max(0.6, Math.min(3, v.zoom * f)) }
  const onKey = (e: React.KeyboardEvent) => {
    const v = view.current
    const step = 0.12
    if (e.key === 'ArrowLeft') v.yaw -= step
    else if (e.key === 'ArrowRight') v.yaw += step
    else if (e.key === 'ArrowUp') v.pitch = Math.max(-1.3, v.pitch - step)
    else if (e.key === 'ArrowDown') v.pitch = Math.min(1.3, v.pitch + step)
    else if (e.key === '+' || e.key === '=') zoom(1.15)
    else if (e.key === '-') zoom(1 / 1.15)
    else return
    e.preventDefault(); v.auto = false
  }

  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1) }
    cv.addEventListener('wheel', wheel, { passive: false })
    return () => cv.removeEventListener('wheel', wheel)
  }, [coords])

  return (
    <figure className="space" ref={wrap}>
      <div className="space__stage" style={{ height }}>
        {coords ? (
          <canvas
            ref={canvas}
            className="space__canvas"
            tabIndex={0}
            role="img"
            aria-label={`Carte 3D des ${RESOURCES.length} leçons, regroupées par similarité de contenu.${profile ? ` Votre profil est relié à ${highlight.length} recommandations.` : ''} Flèches pour tourner, plus et moins pour zoomer.`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={() => { if (!view.current.dragging) setHover(null) }}
            onKeyDown={onKey}
          />
        ) : (
          <div className="space__loading">Calcul de la carte…</div>
        )}
        {hover && (
          <div className="space__tip" style={{ left: hover.x, top: hover.y }} role="status">
            <span className="space__dot" style={{ background: topicTone(hover.r.topic) }} />
            <strong>{hover.r.title}</strong>
            <span className="muted small">{hover.r.topic}{hl.has(hover.r.id) ? ' · recommandée' : ''}</span>
            {onOpen && <button className="link-btn accent small" onClick={() => onOpen(hover.r)}>Ouvrir la leçon</button>}
          </div>
        )}
        <div className="space__controls">
          <button className="icon-btn" onClick={() => zoom(1.2)} aria-label="Zoomer">+</button>
          <button className="icon-btn" onClick={() => zoom(1 / 1.2)} aria-label="Dézoomer">−</button>
          <button className="icon-btn" onClick={() => { view.current.auto = !view.current.auto }} aria-label="Lancer ou arrêter la rotation automatique"><IconRefresh /></button>
        </div>
        <p className="space__help small">Glisser pour tourner · Ctrl + molette ou +/− pour zoomer · survoler pour lire</p>
      </div>
      <figcaption className="space__legend">
        {caption && <span className="space__caption">{caption}</span>}
        <ul>
          {TOPICS.map(t => <li key={t}><span className="space__dot" style={{ background: topicTone(t) }} />{t}</li>)}
          <li><span className="space__dot space__dot--you" />Votre profil</li>
        </ul>
      </figcaption>
    </figure>
  )
}
