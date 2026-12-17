// Bandes-annonces du contenu, partagées par l'Explorer (aperçu en direct d'une leçon au survol)
// et par scripts/media/render.mjs (une vidéo en boucle par certification).
// Trois couches de texte tiré du catalogue défilent à des vitesses différentes (parallaxe) :
// les mots-clés au loin, les titres au milieu, de grands mots au premier plan.
// Avec loop = true, tout est périodique sur P secondes : la vidéo boucle sans raccord.

/** Une teinte par certification, dans l'ordre de TOPICS (mêmes teintes que la carte des leçons). */
export const TONES = ['#e8a59c', '#e3c07f', '#9fd0b2', '#9cc1ea', '#c3b2ef', '#e9a9cb', '#94d0cd', '#b9b6ad', '#c7d08e']
export const P = 10

export const topicSlug = topic => topic.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const TAU = Math.PI * 2

/**
 * d : { tone, far: string[], mid: string[], near: string[], steps?: number, label?: string }
 * t : secondes. loop : boucle parfaite (vidéos) ; sinon une entrée en fondu (aperçu en direct).
 */
export function drawTrailer(g, w, h, d, t, loop = false) {
  const u = loop ? (t % P) / P : t / P
  const unit = h / 720
  g.save()
  g.fillStyle = '#111114'; g.fillRect(0, 0, w, h)
  // Lumière de la certification qui dérive lentement (période P).
  const blob = (cx, cy, r, color, a) => {
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r)
    grad.addColorStop(0, hexA(color, a)); grad.addColorStop(1, hexA(color, 0))
    g.fillStyle = grad; g.fillRect(0, 0, w, h)
  }
  blob(w * (0.68 + 0.12 * Math.cos(TAU * u)), h * (0.4 + 0.12 * Math.sin(TAU * u)), Math.max(w, h) * 0.6, d.tone, 0.34)
  blob(w * (0.2 + 0.08 * Math.sin(TAU * u + 1)), h * (0.85 + 0.06 * Math.cos(TAU * u)), Math.max(w, h) * 0.45, '#2c3df5', 0.2)

  const intro = loop ? 1 : ease(Math.min(1, t / 1.2))
  g.translate(w / 2, h / 2); g.rotate(-0.08); g.translate(-w / 2, -h / 2)
  const lane = (items, font, size, y, color, alpha, dir, cycles, outline = false) => {
    if (!items.length) return
    g.font = `${font.replace('$', String(Math.round(size * unit)))}`
    const text = items.join('   ·   ') + '   ·   '
    const L = g.measureText(text).width
    if (!L) return
    let x = -(((dir * cycles * u * L) % L) + L) % L - Math.ceil((w * 0.3) / L + 0.5) * L
    g.globalAlpha = alpha * intro
    g.textBaseline = 'middle'
    for (; x < w * 1.3; x += L) {
      if (outline) { g.strokeStyle = color; g.lineWidth = 1.4 * unit; g.strokeText(text, x, y) }
      else { g.fillStyle = color; g.fillText(text, x, y) }
    }
  }
  const far = d.far, mid = d.mid, near = d.near
  lane(far, '500 $px "JetBrains Mono", monospace', 20, h * 0.16, '#d9d7f5', 0.32, 1, 1)
  lane(mid, '600 $px Inter, sans-serif', 34, h * 0.3, '#ffffff', 0.42, -1, 1)
  lane(far.slice().reverse(), '500 $px "JetBrains Mono", monospace', 20, h * 0.44, d.tone, 0.5, -1, 1)
  lane(near, '700 $px "Inter Tight", Inter, sans-serif', 150, h * 0.64, d.tone, 0.55, 1, 1, true)
  lane(mid.slice().reverse(), '600 $px Inter, sans-serif', 34, h * 0.86, '#ffffff', 0.3, 1, 1)
  g.restore()

  // Étapes de la leçon qui se remplissent, en haut de l’aperçu (aperçu en direct seulement).
  if (d.steps) {
    const n = Math.min(d.steps, 40), gap = 6 * unit, size = Math.min(14 * unit, (w * 0.8 - gap * (n - 1)) / n)
    const done = Math.floor(n * Math.min(1, Math.max(0, (t - 0.6) / 4)))
    const x0 = 24 * unit, y0 = 46 * unit
    for (let i = 0; i < n; i++) {
      g.fillStyle = i < done ? '#8b95ff' : 'rgba(255,255,255,.18)'
      g.beginPath(); g.roundRect(x0 + i * (size + gap), y0, size, size, size / 3); g.fill()
    }
    if (d.label) {
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 ${Math.round(13 * unit)}px Inter, sans-serif`; g.textBaseline = 'bottom'
      g.fillText(`${d.label} · ${done} / ${d.steps}`, x0, y0 - 8 * unit)
    }
  }
}

const ease = x => 1 - Math.pow(1 - x, 3)
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

/** Couches d'une certification : ses mots-clés fréquents, ses titres les plus suivis, son nom. */
export function topicLayers(topic, resources) {
  const own = resources.filter(r => r.topic === topic)
  const freq = new Map()
  for (const r of own) for (const tag of r.tags) freq.set(tag, (freq.get(tag) ?? 0) + 1)
  const far = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => k)
  const mid = [...own].sort((a, b) => b.views - a.views).slice(0, 12).map(r => r.title)
  return { far, mid, near: [topic, `${own.length} leçons`] }
}

/** Couches d'une leçon : ses mots-clés, les phrases de sa description, son titre. */
export function lessonLayers(r) {
  const mid = r.description.split(/[.,;:]\s+/).map(s => s.trim()).filter(s => s.length > 8).slice(0, 4)
  return { far: r.tags.length ? r.tags : [r.kind], mid: mid.length ? mid : [r.title], near: [r.title] }
}
