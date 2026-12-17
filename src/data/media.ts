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

/** Reels verticaux (720×1280, 12 s), rendus depuis scripts/media/reels.js ; chacun renvoie à une leçon. */
export interface Reel { id: string; topic: string; hook: string; takeaway: string; lesson: string; src: string; poster: string; duration: number }

export const REELS: Reel[] = [
  { id: "reel-flex-centrer", topic: "CSS", hook: "Centrer une div en 3 lignes", takeaway: "Flexbox aligne sur deux axes.", lesson: "lecture-working-with-css-flexbox" },
  { id: "reel-grid-auto", topic: "CSS", hook: "Une galerie responsive en une ligne", takeaway: "Les colonnes suivent la largeur, sans media query.", lesson: "lecture-working-with-css-grid" },
  { id: "reel-html-semantique", topic: "HTML", hook: "Arrêtez les div partout", takeaway: "Les balises sémantiques guident lecteurs d’écran et moteurs.", lesson: "lecture-importance-of-semantic-html" },
  { id: "reel-css-variables", topic: "CSS", hook: "Changer tout un thème avec une variable", takeaway: "Une valeur, définie une fois, partout.", lesson: "lecture-working-with-css-variables" },
  { id: "reel-mobile-dabord", topic: "Responsive", hook: "Pensez mobile d’abord", takeaway: "Une colonne par défaut, plus quand l’écran le permet.", lesson: "lecture-best-practices-for-responsive-web-design" },
  { id: "reel-map-filter", topic: "JavaScript", hook: "filter puis map en 10 secondes", takeaway: "filter garde, map transforme.", lesson: "lecture-working-with-higher-order-functions-and-callbacks" },
  { id: "reel-fetch", topic: "JavaScript", hook: "Charger des données avec fetch", takeaway: "await attend la réponse sans bloquer la page.", lesson: "lecture-understanding-asynchronous-programming" },
  { id: "reel-alt-image", topic: "Accessibilité", hook: "Le texte alternatif décrit l’image", takeaway: "Décrivez ce que l’image apporte, en une phrase.", lesson: "lecture-importance-of-accessibility-and-good-html-structure" },
  { id: "reel-label-for", topic: "HTML", hook: "Un libellé cliquable pour chaque champ", takeaway: "for relie le libellé au champ : plus grand, plus clair.", lesson: "lecture-working-with-forms" },
  { id: "reel-boucle-for", topic: "JavaScript", hook: "La boucle for, pas à pas", takeaway: "Départ, condition, pas : la boucle s’arrête seule.", lesson: "lecture-working-with-loops" },
].map(r => ({ ...r, src: `./media/${r.id}.webm`, poster: `./media/${r.id}.png`, duration: 12 }))
