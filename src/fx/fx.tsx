/**
 * Effets d'interaction inspirés des techniques vues dans des sites primés (défilement fluide
 * Lenis + ScrollTrigger, curseur à bulle, boutons magnétiques, inclinaison 3D, titres mot à mot,
 * double bandeau défilant, section horizontale épinglée, cartes empilées, révélation clip-path).
 * Code original ; tout est désactivé avec prefers-reduced-motion et sur écran tactile quand il le faut.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const finePointer = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

let lenis: Lenis | null = null
/** Ancre interne sans toucher au hash (réservé au routage). */
export const jumpTo = (e: { preventDefault: () => void }, id: string) => {
  e.preventDefault()
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: -70 }); else el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
export const scrollToTop = () => (lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo({ top: 0 }))

/** Défilement fluide, synchronisé avec ScrollTrigger. */
export function SmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return
    lenis = new Lenis({ duration: 1.1, easing: t => Math.min(1, 1.001 - 2 ** (-10 * t)), smoothWheel: true })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis?.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = null }
  }, [])
  return null
}

/**
 * Curseur suiveur : un point qui grossit en bulle avec un libellé au survol des éléments
 * marqués data-cursor="Texte". Le curseur système reste visible.
 */
export function CursorFollower() {
  const dot = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')
  useEffect(() => {
    const el = dot.current
    if (!el || !finePointer() || reducedMotion()) return
    el.style.display = 'grid'
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' })
    let current = ''
    const move = (e: PointerEvent) => { xTo(e.clientX); yTo(e.clientY) }
    const over = (e: Event) => {
      const t = (e.target as Element | null)?.closest?.('[data-cursor], a, button, [role="tab"], input, select, textarea, label')
      const text = t?.getAttribute('data-cursor') ?? ''
      const hover = !!t
      if (text === current && el.classList.contains('is-hover') === hover) return
      current = text
      setLabel(text)
      el.classList.toggle('is-hover', hover)
      el.classList.toggle('has-label', !!text)
      gsap.to(el, { scale: text ? 1 : hover ? 0.55 : 0.22, duration: text ? 0.9 : 0.3, ease: text ? 'elastic.out(1, 0.5)' : 'power3.out' })
    }
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.2 })
    const enter = () => gsap.to(el, { opacity: 1, duration: 0.2 })
    gsap.set(el, { scale: 0.22, xPercent: -50, yPercent: -50 })
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerover', over)
    document.documentElement.addEventListener('pointerleave', leave)
    document.documentElement.addEventListener('pointerenter', enter)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.documentElement.removeEventListener('pointerenter', enter)
    }
  }, [])
  return <div ref={dot} className="cursor" aria-hidden="true"><span>{label}</span></div>
}

/** Élément magnétique : suit légèrement le pointeur à proximité, puis revient en ressort. */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !finePointer() || reducedMotion()) return
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      xTo((e.clientX - (r.left + r.width / 2)) * strength)
      yTo((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const reset = () => { xTo(0); yTo(0) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', reset)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', reset) }
  }, [strength])
  return <span ref={ref} className={`magnetic ${className ?? ''}`}>{children}</span>
}

/** Inclinaison 3D légère au survol. */
export function Tilt({ children, className, max = 6 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({})
  const on = finePointer() && !reducedMotion()
  return (
    <div ref={ref} className={`tilt ${className ?? ''}`} style={style}
      onPointerMove={on ? e => {
        const r = ref.current!.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        setStyle({ transform: `perspective(900px) rotateX(${-y * max}deg) rotateY(${x * max}deg) scale3d(0.98, 0.98, 0.98)` })
      } : undefined}
      onPointerLeave={on ? () => setStyle({}) : undefined}>
      {children}
    </div>
  )
}

/** Titre révélé mot à mot avec une légère rotation 3D, au passage dans l'écran. */
export function KineticTitle({ text, as: Tag = 'h2', className, id }: { text: string; as?: 'h1' | 'h2' | 'h3'; className?: string; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('.kword > span', {
        yPercent: 110, rotateX: -60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.05,
        scrollTrigger: { trigger: ref.current, start: 'top 85%', toggleActions: 'play none none reverse' },
      })
    }, ref)
    return () => ctx.revert()
  }, [text])
  return (
    <Tag ref={ref} id={id} className={`kinetic ${className ?? ''}`} aria-label={text}>
      {text.split(' ').map((w, i) => <span key={i} className="kword" aria-hidden="true"><span>{w}</span></span>)}
    </Tag>
  )
}

/** Double bandeau défilant en sens opposés ; la vitesse suit celle du défilement. */
export function DoubleMarquee({ rows }: { rows: string[][] }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      const tracks = gsap.utils.toArray<HTMLElement>('.marquee__track')
      const tweens = tracks.map((t, i) => gsap.fromTo(t, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 40, ease: 'none', repeat: -1 }))
      ScrollTrigger.create({
        trigger: ref.current, start: 'top bottom', end: 'bottom top',
        onUpdate: self => {
          const boost = 1 + Math.min(4, Math.abs(self.getVelocity()) / 400)
          tweens.forEach(tw => gsap.to(tw, { timeScale: boost, duration: 0.2, overwrite: true, onComplete: () => { gsap.to(tw, { timeScale: 1, duration: 0.8 }) } }))
        },
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <div ref={ref} className="marquee" aria-hidden="true">
      {rows.map((row, i) => (
        <div key={i} className={`marquee__row marquee__row--${i % 2 ? 'b' : 'a'}`}>
          <div className="marquee__track">
            {[...row, ...row].map((w, j) => <span key={j} className="marquee__item">{w}<i>✦</i></span>)}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Section épinglée qui fait défiler son contenu horizontalement (verticale sur petit écran). */
export function HorizontalPin({ children, className }: { children: ReactNode; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !wrap.current || !track.current) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px)', () => {
      const distance = () => track.current!.scrollWidth - wrap.current!.clientWidth
      gsap.to(track.current, {
        x: () => -distance(), ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      })
    })
    return () => mm.revert()
  }, [])
  return (
    <div ref={wrap} className={`hpin ${className ?? ''}`}>
      <div ref={track} className="hpin__track">{children}</div>
    </div>
  )
}

/** Cartes empilées : chaque carte reste collée en haut et la précédente recule. */
export function StackCards({ children }: { children: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.stack__card')
      cards.forEach((card, i) => {
        if (i === cards.length - 1) return
        gsap.to(card.firstElementChild, {
          scale: 0.92 - (cards.length - i) * 0.01, filter: 'brightness(0.78)', ease: 'none',
          scrollTrigger: { trigger: cards[i + 1], start: 'top 75%', end: 'top 25%', scrub: true },
        })
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <div ref={ref} className="stack">
      {children.map((c, i) => <div key={i} className="stack__card" style={{ top: `calc(90px + ${i * 22}px)` }}>{c}</div>)}
    </div>
  )
}

/** Panneau qui s'ouvre d'une petite forme vers la pleine largeur au défilement (clip-path). */
export function ClipReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(ref.current, { clipPath: 'inset(18% 30% 18% 30% round 40px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 85%', end: 'top 15%', scrub: true },
      })
    }, ref)
    return () => ctx.revert()
  }, [])
  return <div ref={ref} className={`clip-reveal ${className ?? ''}`}>{children}</div>
}

/** Rideau de transition entre les pages. */
export function PageCurtain({ route }: { route: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    scrollToTop()
    ScrollTrigger.refresh()
    if (reducedMotion() || !ref.current) return
    gsap.fromTo(ref.current, { yPercent: 0, display: 'block' }, { yPercent: -100, duration: 0.7, ease: 'power3.inOut', onComplete: () => { gsap.set(ref.current, { display: 'none' }) } })
  }, [route])
  return <div ref={ref} className="curtain" aria-hidden="true" />
}
