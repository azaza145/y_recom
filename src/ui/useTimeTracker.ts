import { useEffect } from 'react'
import { saveVisit, type ActivityKind } from '../activity'

export interface Who { id: string; name: string }

/**
 * Compte les secondes passées sur un élément tant que l'onglet est visible,
 * et les enregistre toutes les 5 s, au masquage de l'onglet et à la sortie.
 */
export function useTimeTracker(who: Who | null, kind: ActivityKind, id: string, label: string, active = true) {
  useEffect(() => {
    if (!who || !active || !id) return
    const visit = {
      vid: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      user: who.id, name: who.name, kind, id, label,
      seconds: 0, start: new Date().toISOString(), last: new Date().toISOString(),
    }
    let dirty = false
    const flush = () => { if (dirty && visit.seconds > 0) { saveVisit({ ...visit }); dirty = false } }
    const tick = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      visit.seconds += 1; visit.last = new Date().toISOString(); dirty = true
      if (visit.seconds % 5 === 0) flush()
    }, 1000)
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      clearInterval(tick); flush()
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
    }
  }, [who?.id, who?.name, kind, id, label, active]) // eslint-disable-line react-hooks/exhaustive-deps
}
