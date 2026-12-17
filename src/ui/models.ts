import type { Kind } from '../data/resources'

/**
 * Modèles 3D low-poly de Polyfork (https://polyfork.dev), un par format de leçon.
 * Fichiers GLB gratuits sous licence CC BY 4.0 ; téléchargés dans public/models
 * par `node scripts/fetch_polyfork.mjs`. Seuls les .glb sont redistribués, jamais les .mjs.
 */
export const KIND_MODELS: Record<Kind, { id: string; title: string; caption: string }> = {
  cours: { id: 'open-book-9d546e', title: 'Open Book', caption: 'Lire la théorie' },
  atelier: { id: 'laptop-e775ba', title: 'Laptop', caption: 'Coder pas à pas, guidé' },
  lab: { id: 'lab-notebook-e60f7a', title: 'Lab Notebook', caption: 'Refaire seul, sans guide' },
  projet: { id: 'trophy-8b9bd5', title: 'Trophy', caption: 'Livrer un projet certifiant' },
}

// La démo hébergée ne sert pas les .glb : `npm run build:demo` les emballe en JSON (base64).
const EXT = import.meta.env.VITE_MODEL_FORMAT === 'json' ? 'json' : 'glb'
export const modelUrl = (id: string) => `./models/${id}.${EXT}`
export const POLYFORK_CREDIT = 'Modèles 3D : Polyfork (polyfork.dev), CC BY 4.0'
