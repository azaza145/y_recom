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

export const modelUrl = (id: string) => `./models/${id}.glb`
export const POLYFORK_CREDIT = 'Modèles 3D : Polyfork (polyfork.dev), CC BY 4.0'
