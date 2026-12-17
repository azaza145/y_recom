/**
 * Suivi du temps passé, en secondes, par compte : pages, leçons ouvertes et médias regardés.
 * Seul le temps où l'onglet est visible compte. Tout reste dans ce navigateur (localStorage) :
 * le panneau d'administration montre donc l'activité des comptes utilisés sur cet appareil.
 * Les fonctions de calcul sont pures et testées dans tests/activity.test.mjs.
 */

export type ActivityKind = 'page' | 'lesson' | 'media'

export interface ActivityEvent {
  /** identifiant de la visite */
  vid: string
  user: string
  name: string
  kind: ActivityKind
  /** route, identifiant de leçon ou de média */
  id: string
  label: string
  seconds: number
  /** début et dernière seconde comptée (ISO) */
  start: string
  last: string
}

export const ACTIVITY_KEY = 'recsys-lab:activity:v1'
const MAX_EVENTS = 5000

export function readActivity(): ActivityEvent[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

/** Enregistre ou met à jour une visite (même vid). */
export function saveVisit(e: ActivityEvent) {
  try {
    const list = readActivity()
    const i = list.findIndex(x => x.vid === e.vid)
    if (i >= 0) list[i] = e; else list.push(e)
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(list.slice(-MAX_EVENTS)))
  } catch { /* stockage indisponible */ }
}

export function clearActivity() {
  try { localStorage.removeItem(ACTIVITY_KEY) } catch { /* ignore */ }
}

export interface Row { key: string; label: string; seconds: number; visits: number }

/** Regroupe les visites et trie par temps décroissant. */
export function groupBy(events: ActivityEvent[], key: (e: ActivityEvent) => string, label: (e: ActivityEvent) => string): Row[] {
  const m = new Map<string, Row>()
  for (const e of events) {
    const k = key(e)
    const r = m.get(k) ?? { key: k, label: label(e), seconds: 0, visits: 0 }
    r.seconds += e.seconds; r.visits += 1
    m.set(k, r)
  }
  return [...m.values()].sort((a, b) => b.seconds - a.seconds || a.label.localeCompare(b.label))
}

export function summarize(events: ActivityEvent[]) {
  const total = events.reduce((s, e) => s + e.seconds, 0)
  return {
    total,
    visits: events.length,
    users: new Set(events.map(e => e.user)).size,
    average: events.length ? Math.round(total / events.length) : 0,
    byUser: groupBy(events, e => e.user, e => e.name),
    byKind: groupBy(events, e => e.kind, e => KIND_LABELS[e.kind]),
    pages: groupBy(events.filter(e => e.kind === 'page'), e => e.id, e => e.label),
    lessons: groupBy(events.filter(e => e.kind === 'lesson'), e => e.id, e => e.label),
    media: groupBy(events.filter(e => e.kind === 'media'), e => e.id, e => e.label),
  }
}

export const KIND_LABELS: Record<ActivityKind, string> = { page: 'Page', lesson: 'Leçon', media: 'Média' }

/** Visites dont la dernière seconde comptée date de moins de `window` secondes. */
export function liveVisits(events: ActivityEvent[], now: number, window = 10): ActivityEvent[] {
  return events.filter(e => now - Date.parse(e.last) <= window * 1000)
}

export function since(events: ActivityEvent[], fromMs: number | null): ActivityEvent[] {
  return fromMs == null ? events : events.filter(e => Date.parse(e.last) >= fromMs)
}

/** 75 → « 1 min 15 s », 3720 → « 1 h 02 min ». */
export function formatSeconds(s: number): string {
  s = Math.max(0, Math.round(s))
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`
}

const csvCell = (v: string | number) => /[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)

export function toCSV(events: ActivityEvent[]): string {
  const head = ['utilisateur', 'type', 'element', 'identifiant', 'debut', 'secondes']
  const rows = events.map(e => [e.name, KIND_LABELS[e.kind], e.label, e.id, e.start, e.seconds].map(csvCell).join(','))
  return [head.join(','), ...rows].join('\n')
}
