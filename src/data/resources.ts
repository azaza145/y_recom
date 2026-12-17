export type Kind = 'video' | 'pdf' | 'article'
export type Level = 'Débutant' | 'Intermédiaire' | 'Avancé'

export interface Resource {
  id: string
  title: string
  description: string
  topic: string
  level: Level
  kind: Kind
  /** minutes */
  duration: number
  tags: string[]
  /** synthetic count of past opens, used by the popularity baseline */
  views: number
}

/**
 * Synthetic demo catalogue. Les compteurs de vues sont fictifs : ils servent
 * à tester les traitements, pas à prouver la qualité pédagogique.
 */
export const RESOURCES: Resource[] = [
  { id: 'r01', title: 'Introduction aux systèmes de recommandation', description: 'Panorama des approches : popularité, contenu, filtrage collaboratif et hybrides. Vocabulaire et cas d’usage.', topic: 'Recommandation', level: 'Débutant', kind: 'video', duration: 18, tags: ['recommandation', 'panorama', 'collaboratif', 'contenu'], views: 940 },
  { id: 'r02', title: 'TF-IDF expliqué pas à pas', description: 'Fréquence des termes, fréquence inverse des documents, normalisation L2 et similarité cosinus sur un mini corpus.', topic: 'Traitement du texte', level: 'Débutant', kind: 'video', duration: 14, tags: ['tf-idf', 'texte', 'cosinus', 'vectorisation'], views: 720 },
  { id: 'r03', title: 'Filtrage collaboratif : utilisateurs et items', description: 'Voisinages utilisateur-utilisateur et item-item, matrice d’interactions creuse et problème du démarrage à froid.', topic: 'Recommandation', level: 'Intermédiaire', kind: 'video', duration: 22, tags: ['collaboratif', 'matrice', 'démarrage à froid', 'similarité'], views: 610 },
  { id: 'r04', title: 'Factorisation matricielle et ALS', description: 'Décomposer la matrice d’interactions en facteurs latents ; moindres carrés alternés et régularisation.', topic: 'Apprentissage automatique', level: 'Avancé', kind: 'pdf', duration: 35, tags: ['factorisation', 'facteurs latents', 'collaboratif', 'optimisation'], views: 280 },
  { id: 'r05', title: 'Diversifier une liste avec MMR', description: 'Maximal Marginal Relevance : arbitrer pertinence et redondance avec le paramètre lambda.', topic: 'Recommandation', level: 'Intermédiaire', kind: 'article', duration: 9, tags: ['mmr', 'diversité', 'reranking', 'pertinence'], views: 390 },
  { id: 'r06', title: 'Embeddings de phrases multilingues', description: 'Représenter des textes par des vecteurs sémantiques avec Sentence Transformers ; comparaison avec TF-IDF.', topic: 'Traitement du texte', level: 'Intermédiaire', kind: 'video', duration: 20, tags: ['embeddings', 'sémantique', 'texte', 'transformers'], views: 530 },
  { id: 'r07', title: 'Évaluer hors ligne : Precision@K, Recall@K, NDCG', description: 'Découpage temporel, définition d’un résultat pertinent et métriques de classement classiques.', topic: 'Évaluation', level: 'Intermédiaire', kind: 'pdf', duration: 25, tags: ['évaluation', 'ndcg', 'précision', 'métriques'], views: 470 },
  { id: 'r08', title: 'Tests A/B pour recommandeurs', description: 'Affectation stable, impressions visibles, attribution par identifiant de requête et prudence statistique.', topic: 'Expérimentation', level: 'Avancé', kind: 'article', duration: 12, tags: ['a/b', 'expérience', 'impressions', 'statistiques'], views: 260 },
  { id: 'r09', title: 'Signaux implicites dans la lecture vidéo', description: 'Pauses, retours arrière, couverture et abandons : ce que les interactions vidéo disent vraiment.', topic: 'Analyse des interactions', level: 'Débutant', kind: 'video', duration: 16, tags: ['interactions', 'vidéo', 'engagement', 'signaux implicites'], views: 580 },
  { id: 'r10', title: 'Pandas pour l’analyse d’événements', description: 'Charger, dédupliquer et agréger des journaux d’événements ; fenêtres temporelles et sessions.', topic: 'Données', level: 'Débutant', kind: 'video', duration: 24, tags: ['pandas', 'données', 'événements', 'python'], views: 820 },
  { id: 'r11', title: 'Scikit-learn : pipelines de vectorisation', description: 'TfidfVectorizer, n-grammes, listes de mots vides et persistance de modèles dans un pipeline.', topic: 'Apprentissage automatique', level: 'Intermédiaire', kind: 'article', duration: 11, tags: ['scikit-learn', 'tf-idf', 'pipeline', 'python'], views: 450 },
  { id: 'r12', title: 'Biais de popularité et longue traîne', description: 'Pourquoi les recommandeurs favorisent les items déjà populaires et comment mesurer la couverture du catalogue.', topic: 'Évaluation', level: 'Intermédiaire', kind: 'pdf', duration: 19, tags: ['popularité', 'biais', 'couverture', 'longue traîne'], views: 330 },
  { id: 'r13', title: 'Recommandation hybride : fusion de scores', description: 'Combiner contenu, collaboratif et règles ; normalisation des scores et pondération alpha.', topic: 'Recommandation', level: 'Avancé', kind: 'video', duration: 27, tags: ['hybride', 'fusion', 'pondération', 'contenu'], views: 240 },
  { id: 'r14', title: 'Protéger les données d’apprentissage', description: 'Pseudonymisation, minimisation et politique de conservation pour les exports de recherche.', topic: 'Données', level: 'Débutant', kind: 'article', duration: 8, tags: ['rgpd', 'pseudonymisation', 'données', 'éthique'], views: 210 },
  { id: 'r15', title: 'Réseaux de neurones pour la recommandation', description: 'Two-tower, séquences de sessions et apprentissage de représentations utilisateur et item.', topic: 'Apprentissage automatique', level: 'Avancé', kind: 'video', duration: 31, tags: ['deep learning', 'two-tower', 'séquences', 'embeddings'], views: 360 },
  { id: 'r16', title: 'Tableaux de bord d’engagement', description: 'Visualiser couverture vidéo, passages revus et abandons pour piloter un catalogue pédagogique.', topic: 'Analyse des interactions', level: 'Intermédiaire', kind: 'pdf', duration: 15, tags: ['tableau de bord', 'engagement', 'visualisation', 'interactions'], views: 300 },
  { id: 'r17', title: 'Démarrage à froid : nouveaux utilisateurs', description: 'Questionnaire d’intérêts, replis par popularité et exploration pour les profils vides.', topic: 'Recommandation', level: 'Débutant', kind: 'article', duration: 7, tags: ['démarrage à froid', 'popularité', 'profil', 'exploration'], views: 500 },
  { id: 'r18', title: 'Bandits manchots pour l’exploration', description: 'Epsilon-greedy, UCB et Thompson sampling pour équilibrer exploration et exploitation.', topic: 'Expérimentation', level: 'Avancé', kind: 'pdf', duration: 29, tags: ['bandits', 'exploration', 'thompson', 'expérience'], views: 190 },
]

export const TOPICS = [...new Set(RESOURCES.map(r => r.topic))].sort((a, b) => a.localeCompare(b, 'fr'))
export const LEVELS: Level[] = ['Débutant', 'Intermédiaire', 'Avancé']
export const KIND_LABEL: Record<Kind, string> = { video: 'Vidéo', pdf: 'PDF', article: 'Article' }
