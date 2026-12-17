import { useEffect, useRef, useState } from 'react'
import type { Kind } from '../data/resources'
import { KIND_MODELS, modelUrl } from './models'
import { KindIcon } from './icons'

/**
 * Petite scène three.js qui affiche un modèle Polyfork du format de leçon,
 * recoloré dans la palette du site : neutres teintés + l'accent outremer.
 * Glisser pour tourner (pas de zoom à la molette). Repli sur l'icône si le modèle manque.
 */

// Palette du site (src/styles.css) : la luminance d'origine choisit le ton.
const PALETTE = ['#16161a', '#5e5c57', '#a9a59b', '#dedbd3', '#f4f3ef']
const ACCENT = '#2c3df5'

export function ModelStage({ kind, size = 180, label }: { kind: Kind; size?: number; label?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'ready' | 'failed'>('idle')
  const model = KIND_MODELS[kind]

  useEffect(() => {
    const el = host.current
    if (!el) return
    let stop = () => {}
    let cancelled = false
    const io = new IntersectionObserver(async entries => {
      if (!entries.some(e => e.isIntersecting)) return
      io.disconnect()
      try {
        const THREE = await import('three')
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
        const gltf = await new GLTFLoader().loadAsync(modelUrl(model.id))
        if (cancelled) return
        stop = mount(THREE, el, gltf.scene, size)
        setState('ready')
      } catch {
        if (!cancelled) setState('failed')
      }
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => { cancelled = true; io.disconnect(); stop() }
  }, [model.id, size])

  return (
    <div ref={host} className={`model model--${state}`} style={{ width: size, height: size }} role="img"
      aria-label={label ?? `Modèle 3D : ${model.title}`}>
      {state !== 'ready' && <span className="model__fallback" aria-hidden="true"><KindIcon kind={kind} /></span>}
    </div>
  )
}

type Three = typeof import('three')

function recolor(THREE: Three, root: import('three').Object3D) {
  // Le matériau le plus saturé du modèle prend l'accent ; les autres passent en neutres teintés.
  const mats: import('three').MeshStandardMaterial[] = []
  root.traverse(o => {
    const m = (o as import('three').Mesh).material
    if (!m) return
    for (const x of Array.isArray(m) ? m : [m]) if ('color' in x && !mats.includes(x as never)) mats.push(x as import('three').MeshStandardMaterial)
  })
  const hsl = { h: 0, s: 0, l: 0 }
  let accent: import('three').MeshStandardMaterial | null = null, best = 0.15
  for (const m of mats) { m.color.getHSL(hsl); if (hsl.s * (1 - Math.abs(hsl.l - 0.5)) > best) { best = hsl.s * (1 - Math.abs(hsl.l - 0.5)); accent = m } }
  for (const m of mats) {
    m.map = null
    m.color.getHSL(hsl)
    const tone = m === accent ? ACCENT : PALETTE[Math.min(PALETTE.length - 1, Math.round(hsl.l * (PALETTE.length - 1)))]
    m.color = new THREE.Color(tone)
    m.roughness = 0.85; m.metalness = 0
    m.emissive?.set('#000000')
    m.needsUpdate = true
  }
}

function mount(THREE: Three, el: HTMLElement, scene3d: import('three').Object3D, size: number) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.setSize(size, size)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  el.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfcabe', 2.2))
  const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(3, 5, 4); scene.add(sun)

  recolor(THREE, scene3d)
  // Centrer et mettre à l'échelle dans une boîte de 2 unités.
  const box = new THREE.Box3().setFromObject(scene3d)
  const dim = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
  const pivot = new THREE.Group()
  scene3d.position.sub(c)
  pivot.add(scene3d)
  pivot.scale.setScalar(2 / Math.max(dim.x, dim.y, dim.z))
  scene.add(pivot)

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 1.4, 4.6); camera.lookAt(0, 0, 0)

  let yaw = -0.5, pitch = 0.1, drag = false, lx = 0, ly = 0, raf = 0, auto = !reduce
  const canvas = renderer.domElement
  canvas.style.touchAction = 'pan-y'
  const down = (e: PointerEvent) => { drag = true; auto = false; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => { if (!drag) return; yaw += (e.clientX - lx) * 0.012; pitch = Math.max(-0.6, Math.min(0.8, pitch + (e.clientY - ly) * 0.008)); lx = e.clientX; ly = e.clientY }
  const up = () => { drag = false }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up)

  const tick = () => {
    if (auto) yaw += 0.006
    pivot.rotation.set(pitch, yaw, 0)
    renderer.render(scene, camera)
    raf = requestAnimationFrame(tick)
  }
  // Rendu continu seulement quand c'est visible.
  const vis = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) tick() })
  vis.observe(el)

  return () => {
    vis.disconnect(); cancelAnimationFrame(raf)
    canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up)
    renderer.dispose(); canvas.remove()
  }
}
