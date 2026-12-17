// Rendu « cinéma » partagé par la scène interactive (CinemaScene.tsx) et par les boucles
// vidéo des en-têtes (scripts/media/render.mjs) : les leçons en 3D sur fond sombre,
// caméra perspective, profondeur de champ (les points hors du plan net s'agrandissent
// et pâlissent), liens de recommandation tracés depuis le profil.

export const INK = '#16161a'
export const ACCENT = '#2c3df5'
export const ACCENT_LIGHT = '#8b95ff'

/** Caméra : orbite autour d'une cible. */
export function cameraBasis(cam) {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch)
  const eye = [cam.tx + cam.dist * cp * sy, cam.ty + cam.dist * sp, cam.tz + cam.dist * cp * cy]
  const f = norm([cam.tx - eye[0], cam.ty - eye[1], cam.tz - eye[2]])
  const r = norm(cross(f, [0, 1, 0]))
  const u = cross(r, f)
  return { eye, f, r, u }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }

export function projectPoint(p, basis, cam, w, h) {
  const d = [p[0] - basis.eye[0], p[1] - basis.eye[1], p[2] - basis.eye[2]]
  const z = d[0] * basis.f[0] + d[1] * basis.f[1] + d[2] * basis.f[2]
  if (z < 0.05) return null
  const k = (h * 0.9) / (2 * Math.tan((cam.fov ?? 0.8) / 2)) / z
  return { x: w / 2 + (d[0] * basis.r[0] + d[1] * basis.r[1] + d[2] * basis.r[2]) * k, y: h / 2 - (d[0] * basis.u[0] + d[1] * basis.u[1] + d[2] * basis.u[2]) * k, z, k }
}

/**
 * Dessine une image. s = { points: [{ id, p: [x,y,z], tone }], cam, highlight: Map id→ordre,
 * profile: [x,y,z] | null, links: 0→1 (avancement du tracé), hover: id | null, time: secondes, dpr }
 * Renvoie les points projetés (pour le survol et le clic).
 */
export function drawCinema(g, w, h, s) {
  g.fillStyle = INK; g.fillRect(0, 0, w, h)
  const basis = cameraBasis(s.cam)
  const focus = s.cam.dist
  const out = []
  for (const pt of s.points) {
    const q = projectPoint(pt.p, basis, s.cam, w, h)
    if (!q || q.x < -80 || q.x > w + 80 || q.y < -80 || q.y > h + 80) continue
    out.push({ id: pt.id, tone: pt.tone, ...q })
  }
  out.sort((a, b) => b.z - a.z) // du plus loin au plus proche
  const unit = Math.min(w, h) / 700 * (s.dpr ?? 1)
  // profil projeté
  const prof = s.profile ? projectPoint(s.profile, basis, s.cam, w, h) : null
  // liens, sous les points
  if (prof && s.highlight?.size) {
    const order = [...s.highlight.entries()].sort((a, b) => a[1] - b[1])
    const n = order.length
    order.forEach(([id], i) => {
      const t = clamp((s.links ?? 1) * n - i)
      const q = out.find(o => o.id === id)
      if (!q || t <= 0) return
      g.save(); g.strokeStyle = ACCENT_LIGHT; g.globalAlpha = 0.85; g.lineWidth = 1.6 * unit
      g.beginPath(); g.moveTo(prof.x, prof.y); g.lineTo(prof.x + (q.x - prof.x) * t, prof.y + (q.y - prof.y) * t); g.stroke(); g.restore()
    })
  }
  for (const o of out) {
    const lit = s.highlight?.has(o.id), hov = s.hover === o.id
    // profondeur de champ : écart au plan net → flou (rayon plus grand, opacité plus faible)
    const blur = Math.min(1, Math.abs(o.z - focus) / (focus * 0.9))
    const r = Math.max(0.8, (lit ? 4.6 : 2.6) * unit * (o.k / 240) * (1 + blur * 1.8))
    g.save()
    g.globalAlpha = lit || hov ? 1 : (0.75 - blur * 0.55)
    g.fillStyle = lit || hov ? (lit ? ACCENT_LIGHT : '#ffffff') : o.tone
    g.beginPath(); g.arc(o.x, o.y, r, 0, Math.PI * 2); g.fill()
    if (lit) { g.globalAlpha = 0.25; g.beginPath(); g.arc(o.x, o.y, r * 2.4, 0, Math.PI * 2); g.fill() }
    g.restore()
    o.r = r
  }
  if (prof) {
    const pulse = 1 + 0.12 * Math.sin((s.time ?? 0) * 2.4)
    g.save(); g.fillStyle = ACCENT; g.globalAlpha = 0.3; g.beginPath(); g.arc(prof.x, prof.y, 16 * unit * pulse, 0, Math.PI * 2); g.fill()
    g.globalAlpha = 1; g.beginPath(); g.arc(prof.x, prof.y, 7 * unit, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#ffffff'; g.lineWidth = 2 * unit; g.stroke(); g.restore()
  }
  // bandes cinéma
  if (s.letterbox) { g.fillStyle = '#000000'; const b = h * s.letterbox; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b) }
  return { points: out, profile: prof }
}

const clamp = x => Math.max(0, Math.min(1, x))

/** Amortissement exponentiel indépendant de la fréquence d'images. */
export function damp(a, b, rate, dt) { return b + (a - b) * Math.exp(-rate * dt) }
export function dampAngle(a, b, rate, dt) {
  let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
  return b - d * Math.exp(-rate * dt)
}
