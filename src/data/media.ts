/**
 * Médiathèque : 15 notions de recommandation, chacune en vidéo animée (WebM, 8 s) et en schéma (PNG).
 * Créés pour le site par scripts/media/render.mjs à partir de scripts/media/scenes.js (mêmes id, titres et légendes).
 */
export type MediaType = 'video' | 'image'

export interface MediaItem {
  id: string
  concept: string
  type: MediaType
  title: string
  caption: string
  src: string
  /** image d'aperçu */
  poster: string
  /** secondes, vidéos seulement */
  duration?: number
}

export const CONCEPTS = [
  { id: "popularite", title: "Popularité", caption: "Le même classement pour tout le monde : on trie par audience." },
  { id: "tokenisation", title: "Tokenisation", caption: "Le texte devient des mots normalisés, sans mots vides, plus des bigrammes." },
  { id: "tfidf", title: "TF-IDF", caption: "Un mot pèse lourd s’il est fréquent ici et rare ailleurs." },
  { id: "cosinus", title: "Similarité cosinus", caption: "Deux textes sont proches si leurs vecteurs pointent dans la même direction." },
  { id: "profil", title: "Profil utilisateur", caption: "Intérêts saisis et leçons aimées se fondent en un seul vecteur." },
  { id: "contenu", title: "Filtrage par contenu", caption: "On compare le profil à chaque leçon, puis on trie par score." },
  { id: "collaboratif", title: "Filtrage collaboratif", caption: "Des personnes aux goûts proches suggèrent ce que vous n’avez pas encore vu." },
  { id: "matrice", title: "Matrice utilisateur × leçon", caption: "Les cases vides sont à prédire : c’est tout le travail du moteur." },
  { id: "mmr", title: "Diversité avec MMR", caption: "Chaque choix équilibre pertinence et différence avec ce qui est déjà choisi." },
  { id: "hybride", title: "Score hybride", caption: "On mélange pertinence et popularité avec un poids α." },
  { id: "demarrage-froid", title: "Démarrage à froid", caption: "Sans historique, on montre les leçons populaires ; deux avis suffisent pour personnaliser." },
  { id: "retours", title: "Retours explicites", caption: "« Utile » renforce les leçons proches ; « Pas utile » les fait descendre." },
  { id: "precision", title: "Précision@5 et rappel", caption: "On mesure combien des 5 premiers résultats sont vraiment pertinents." },
  { id: "bulle", title: "Bulle de filtre", caption: "Sans diversité, tout se ressemble ; avec MMR, les thèmes se mélangent." },
  { id: "carte", title: "Carte des leçons", caption: "Réduire les vecteurs TF-IDF en 2D ou 3D fait apparaître des familles de leçons." },
]

/** Notions illustrées dans le laboratoire (méthodes comparées). */
export const IN_LAB = new Set(['popularite', 'tfidf', 'cosinus', 'mmr', 'hybride', 'precision'])

export const MEDIA: MediaItem[] = CONCEPTS.flatMap(c => [
  { id: `${c.id}-video`, concept: c.id, type: 'video' as const, title: c.title, caption: c.caption, src: `./media/${c.id}.webm`, poster: `./media/${c.id}-apercu.png`, duration: 8 },
  { id: `${c.id}-schema`, concept: c.id, type: 'image' as const, title: c.title, caption: c.caption, src: `./media/${c.id}.png`, poster: `./media/${c.id}.png` },
])
