// Boucles « cinéma » des en-têtes de page (1600×440, 12 s, sans raccord) : même monde que la
// scène interactive (src/ui/cinema-core.js), chaque page a son plan. Les coordonnées des leçons
// et les recommandations sont calculées par render.mjs avec le vrai moteur.
import { drawCinema } from '../../src/ui/cinema-core.js'

export const FW = 1600, FH = 440
const TAU = Math.PI * 2

/**
 * Plans : centre visé, distance, lacet de base et amplitude, recommandations tracées.
 * u va de 0 à 1 ; toutes les fonctions de u sont périodiques, la boucle est continue.
 */
export const SHOTS = {
  'pour-vous': { focus: 'profile', dist: [1.25, 0.12], yaw: [0.5, 0.45], pitch: [0.2, 0.06], links: true },
  catalogue: { focus: 'center', dist: [2.6, 0.25], yaw: [0.2, 0.6], pitch: [0.32, 0.05], links: false },
  lab: { focus: 'profile', dist: [1.6, 0.2], yaw: [2.4, 0.5], pitch: [0.1, 0.08], links: true },
  medias: { focus: 'topic', dist: [1.1, 0.15], yaw: [4.0, 0.4], pitch: [0.35, 0.06], links: false },
}

export function filmFrame(g, world, id, u) {
  const s = SHOTS[id]
  const c = s.focus === 'profile' ? world.profile : s.focus === 'topic' ? world.topic : [0, 0, 0]
  const cam = {
    yaw: s.yaw[0] + s.yaw[1] * Math.sin(TAU * u),
    pitch: s.pitch[0] + s.pitch[1] * Math.sin(TAU * u + 1.1),
    dist: s.dist[0] + s.dist[1] * Math.sin(TAU * u + 0.4),
    tx: c[0], ty: c[1], tz: c[2], fov: 0.75,
  }
  const highlight = s.links ? new Map(world.recs.map((r, i) => [r, i])) : new Map()
  // les liens se tracent puis s'effacent, une fois par boucle
  const links = s.links ? Math.min(1, Math.max(0, 1.6 * Math.sin(Math.PI * u))) : 0
  drawCinema(g, FW, FH, { points: world.points, cam, highlight: links > 0.02 ? highlight : new Map(), profile: s.links ? world.profile : null, links, time: u * 12, dpr: 1 })
}
