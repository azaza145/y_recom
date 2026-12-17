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
        const url = modelUrl(model.id)
        const gltf = url.endsWith('.json') ? await new GLTFLoader().parseAsync(await unpack(url), './') : await new GLTFLoader().loadAsync(url)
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

/** Modèle emballé par scripts/pack_models_json.mjs : { glb: base64 }. */
async function unpack(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(String(res.status))
  const bin = atob(((await res.json()) as { glb: string }).glb)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

function recolor(THREE: Three, root: import('three').Object3D) {
  // Les modèles Polyfork portent leurs couleurs par sommet (COLOR_0), sur un seul matériau.
  // La teinte la plus saturée devient l'accent outremer (en gardant l'ombrage d'origine) ;
  // tout le reste passe en neutres teintés, interpolés selon la luminance d'origine.
  const sRGB = THREE.SRGBColorSpace
  const stops = PALETTE.map(h => new THREE.Color(h))
  const accent = new THREE.Color(ACCENT)
  const accentHsl = accent.getHSL({ h: 0, s: 0, l: 0 }, sRGB)
  const c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }
  const score = (x: typeof hsl) => x.s * (1 - Math.abs(x.l - 0.5) * 2)
  const attrs: import('three').BufferAttribute[] = []
  root.traverse(o => {
    const mesh = o as import('three').Mesh
    if (!mesh.isMesh) return
    const col = mesh.geometry.getAttribute('color') as import('three').BufferAttribute | undefined
    if (col && !attrs.includes(col)) attrs.push(col)
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const std = m as import('three').MeshStandardMaterial
      if (col) std.color?.set('#ffffff')
      std.map = null; std.roughness = 0.85; std.metalness = 0; std.emissive?.set('#000000'); std.needsUpdate = true
    }
  })
  // Couleur clé : la plus saturée (et ni trop sombre ni trop claire) du modèle.
  let key: typeof hsl | null = null
  for (const a of attrs) for (let i = 0; i < a.count; i++) {
    c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHSL(hsl, sRGB)
    if (score(hsl) > 0.25 && (!key || score(hsl) > score(key))) key = { ...hsl }
  }
  const hueDist = (h: number, k: number) => Math.min(Math.abs(h - k), 1 - Math.abs(h - k))
  for (const a of attrs) {
    for (let i = 0; i < a.count; i++) {
      c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHSL(hsl, sRGB)
      if (key && hsl.s > 0.3 && hueDist(hsl.h, key.h) < 0.045) {
        c.setHSL(accentHsl.h, accentHsl.s, Math.max(0.22, Math.min(0.8, accentHsl.l + (hsl.l - key.l) * 0.8)), sRGB)
      } else {
        const t = hsl.l * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(t))
        c.copy(stops[j]).lerp(stops[j + 1], t - j)
      }
      a.setXYZ(i, c.r, c.g, c.b)
    }
    a.needsUpdate = true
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
