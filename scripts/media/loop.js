// Boucle vidéo de l'accueil (1600×900, 12 s, sans raccord visible) : les leçons du catalogue
// forment trois familles qui dérivent lentement ; un profil se déplace et des liens de
// recommandation s'allument vers les leçons les plus proches. Tout mouvement a une période de 12 s.
import { C } from './scenes.js'

export const LW = 1600, LH = 900, LOOP_S = 12

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 }

const R = rng(2026)
const FAMILIES = [[0.52, 0.14], [0.97, 0.46], [0.55, 0.88]]
const POINTS = Array.from({ length: 130 }, (_, i) => {
  const f = i % 3, a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.17
  return {
    x: FAMILIES[f][0] + Math.cos(a) * r * 0.85, y: FAMILIES[f][1] + Math.sin(a) * r * 0.75,
    orbit: 0.004 + R() * 0.01, phase: R() * Math.PI * 2, size: 3 + R() * 5, f, turns: R() < 0.5 ? 1 : -1,
  }
})
// Quelques points épars sur toute la largeur, pour que le texte reste lisible à gauche.
for (let i = 0; i < 26; i++) POINTS.push({ x: 0.05 + R() * 0.5, y: 0.08 + R() * 0.84, orbit: 0.006 + R() * 0.01, phase: R() * Math.PI * 2, size: 2 + R() * 3, f: 3, turns: 1 })

const TAU = Math.PI * 2
const pos = (p, u) => [(p.x + Math.cos(p.phase + p.turns * TAU * u) * p.orbit) * LW, (p.y + Math.sin(p.phase + p.turns * TAU * u) * p.orbit) * LH]

/** u : position dans la boucle, de 0 à 1 (0 et 1 donnent la même image). */
export function loopFrame(g, u) {
  g.fillStyle = C.paper; g.fillRect(0, 0, LW, LH)
  // profil : trajet de Lissajous fermé sur la période
  const px = (0.74 + 0.24 * Math.sin(TAU * u)) * LW, py = (0.5 + 0.36 * Math.sin(TAU * 2 * u + 0.6)) * LH
  const pts = POINTS.map(p => pos(p, u))
  // liens vers les 5 plus proches, qui apparaissent et s'éteignent en douceur
  const near = pts.map((q, i) => [Math.hypot(q[0] - px, q[1] - py), i]).filter(([, i]) => POINTS[i].f < 3).sort((a, b) => a[0] - b[0]).slice(0, 5)
  near.forEach(([d, i], k) => {
    const fade = Math.max(0, 1 - d / 260) * (0.55 + 0.45 * Math.sin(TAU * u * 3 + k))
    g.save(); g.globalAlpha = 0.5 * fade; g.strokeStyle = C.accent; g.lineWidth = 2
    g.beginPath(); g.moveTo(px, py); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.restore()
  })
  // leçons
  pts.forEach(([x, y], i) => {
    const p = POINTS[i], lit = near.some(([d, j]) => j === i && d < 230)
    g.save(); g.globalAlpha = p.f === 3 ? 0.35 : lit ? 0.9 : 0.55
    g.fillStyle = lit ? C.accent : p.f === 1 ? C.muted : C.strong
    g.beginPath(); g.arc(x, y, p.size, 0, TAU); g.fill(); g.restore()
  })
  // profil
  g.save(); g.globalAlpha = 0.2; g.fillStyle = C.accent; g.beginPath(); g.arc(px, py, 22 + 6 * Math.sin(TAU * u * 2), 0, TAU); g.fill(); g.restore()
  g.save(); g.fillStyle = C.accent; g.beginPath(); g.arc(px, py, 9, 0, TAU); g.fill(); g.restore()
}
