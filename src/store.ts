import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { profileKey } from './auth'

export interface UserState {
  interests: string
  favorites: string[]
  useful: string[]
  notUseful: string[]
  seen: string[]
}

const EMPTY: UserState = { interests: '', favorites: [], useful: [], notUseful: [], seen: [] }

function load(key: string): UserState {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}

const toggle = (list: string[], id: string, on?: boolean) => {
  const has = list.includes(id)
  const want = on ?? !has
  return want ? (has ? list : [...list, id]) : list.filter(x => x !== id)
}

/** Profil du compte connecté : intérêts, favoris et retours explicites, conservés dans le navigateur. */
export function useUser(userId: string) {
  const key = profileKey(userId)
  const [user, setUser] = useState<UserState>(() => load(key))
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(user)) } catch { /* stockage indisponible */ }
  }, [key, user])

  const setInterests = useCallback((interests: string) => setUser(u => ({ ...u, interests })), [])
  const toggleFavorite = useCallback((id: string) => setUser(u => ({ ...u, favorites: toggle(u.favorites, id) })), [])
  const markSeen = useCallback((id: string) => setUser(u => ({ ...u, seen: toggle(u.seen, id, true) })), [])
  const setFeedback = useCallback((id: string, value: boolean | null) =>
    setUser(u => ({ ...u, useful: toggle(u.useful, id, value === true), notUseful: toggle(u.notUseful, id, value === false) })), [])
  const reset = useCallback(() => setUser(EMPTY), [])

  return { user, setInterests, toggleFavorite, markSeen, setFeedback, reset }
}

export type UserApi = ReturnType<typeof useUser>

/** Les favoris et les ressources jugées utiles enrichissent le profil de contenu. */
export const likedIds = (u: UserState) => [...new Set([...u.favorites, ...u.useful])]

export function useHashRoute(): [string, (r: string) => void] {
  const get = () => window.location.hash.replace(/^#\/?/, '') || ''
  const [route, setRoute] = useState(get)
  useEffect(() => {
    // Changement de page en fondu (View Transitions), sauf si l'utilisateur réduit les animations.
    const on = () => {
      const next = get()
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
      if (doc.startViewTransition && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => flushSync(() => setRoute(next)))
      else setRoute(next)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return [route, (r: string) => { window.location.hash = r }]
}
