import catalogue from './fcc-catalogue.json'

export type Kind = 'cours' | 'atelier' | 'lab' | 'projet'
export type Level = 'Débutant' | 'Intermédiaire' | 'Avancé'

export interface Resource {
  /** identifiant du bloc freeCodeCamp (dashedName) */
  id: string
  title: string
  description: string
  /** certification freeCodeCamp */
  topic: string
  level: Level
  kind: Kind
  /** minutes, estimation à partir du nombre d'étapes */
  duration: number
  tags: string[]
  /** nombre d'étapes (challenges) du bloc */
  steps: number
  /** popularité estimée : freeCodeCamp ne publie pas d'audience par bloc */
  views: number
  url: string
}

/**
 * Catalogue issu du curriculum freeCodeCamp (https://github.com/freeCodeCamp/freeCodeCamp, BSD-3-Clause),
 * généré par scripts/import_fcc.py. Titres et descriptions en anglais, comme sur freeCodeCamp.
 */
export const RESOURCES = catalogue as Resource[]

export const TOPICS = [...new Set(RESOURCES.map(r => r.topic))]
export const LEVELS: Level[] = ['Débutant', 'Intermédiaire', 'Avancé']
export const KIND_LABEL: Record<Kind, string> = { cours: 'Cours', atelier: 'Atelier', lab: 'Lab', projet: 'Projet' }
