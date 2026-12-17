# e-withme

**e-withme** est une plateforme d'e-learning : elle recommande votre prochaine leçon du curriculum [freeCodeCamp](https://github.com/freeCodeCamp/freeCodeCamp), montre pourquoi, et permet de **comparer les algorithmes de recommandation**. Le moteur est
inspiré du MVP [Learning Recsys Lab](https://github.com/MDSBD/sysrecomandation).

- **Pour vous** : profil d'intérêts, choix de la méthode (Popularité, Aléatoire, TF-IDF, TF-IDF + MMR, Hybride + MMR),
  réglage de K, λ, du vivier de candidats et de α. Chaque résultat affiche la méthode réellement utilisée, le repli
  éventuel sur la popularité, les scores et les termes qui les expliquent.
- **Catalogue** : recherche, filtres thème / niveau / type, favoris, pagination.
- **Laboratoire** : fiches de méthode (étapes, formule, limites) et comparaison côte à côte avec redondance,
  nouveauté, thèmes couverts et temps de calcul.
- **Médias** : 15 vidéos de 8 s et 15 schémas sur les notions de recommandation (popularité, TF-IDF, cosinus, MMR…).
- **Explorer** : le catalogue façon plateforme vidéo. Une leçon recommandée à la une sur la bande-annonce de sa certification (parallaxe au défilement et à la souris), des rangées d'affiches animées, un aperçu vidéo tiré du contenu de la leçon au survol (ou au premier appui sur mobile), et un fond qui prend la teinte de la certification survolée. Les pages s'enchaînent en fondu.
- **Cinéma** : une scène interactive où la caméra voyage dans les 464 leçons et va chercher vos recommandations ; chaque page a son plan séquence en en-tête.
- **Reels** : 10 vidéos verticales de 12 s sur les bases du web (Flexbox, Grid, fetch…), chacune liée à sa leçon.
- **Admin** : temps actif à la seconde par compte, page, leçon et média ; rôles utilisateur / administrateur et création de comptes.
  Comptes de test : `test@e-withme.app` / `test-e-withme` (utilisateur) et `admin@e-withme.app` / `admin-e-withme` (administrateur).
- **Connexion / inscription** : comptes locaux (mot de passe haché SHA-256 avec sel, jamais en clair), un profil séparé par compte et un compte de démonstration. Sans serveur, ce n'est pas une authentification sécurisée : un vrai déploiement passera par une API.
- Les favoris et les ressources jugées utiles enrichissent le profil ; « pas utile » exclut la ressource.
  Tout est conservé dans le navigateur (localStorage), sans serveur.

## Design

Refait avec la méthode [Taste Index](https://github.com/admud/taste-index) : brief, spécification de style
(`design-system/recsys-lab/STYLE-SPEC.md`), texte d'abord, puis revue avec la checklist. Fond clair aux neutres teintés,
un seul accent (outremer), Inter Tight + Inter, le produit réel en vitrine (classement en direct dans le hero, tableau
comparatif calculé dans le navigateur), mouvements courts et sans défilement détourné.

## Lancer

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # tests du moteur de recommandation (Node 22.18+)
npm run build
```


## Docker

L'image construit le site (tests compris) avec Node 22, puis le sert avec nginx sur le port 80.

```sh
docker compose up --build -d     # http://localhost:8080
# ou
docker build -t recommendation-site .
docker run -d -p 8080:80 recommendation-site
```

`docker/nginx.conf` sert les modèles `.glb`, les vidéos et les schémas avec les bons types, met en cache les fichiers
versionnés et renvoie `index.html` pour le reste (les routes sont dans le `#`).

## Structure

| Chemin | Rôle |
|---|---|
| `src/recsys/engine.ts` | Moteur sans dépendance : tokenisation, TF-IDF (uni/bigrammes, TF sous-linéaire, L2), MMR, fusion hybride, métriques |
| `src/auth.ts`, `src/pages/Auth.tsx` | Comptes locaux, session, page de connexion et d'inscription |
| `src/data/fcc-catalogue.json` | 464 blocs (cours, ateliers, labs, projets) de 9 certifications freeCodeCamp, générés par `scripts/import_fcc.py` |
| `src/data/resources.ts` | Types et accès au catalogue |
| `src/pages/` | Accueil, Pour vous, Catalogue, Laboratoire, Médias, Reels, Admin, Connexion |
| `src/data/media.ts`, `scripts/media/` | 15 vidéos + 15 schémas sur les notions de recommandation , 10 reels verticaux la boucle vidéo de l’accueil (`loop.js`) et les plans séquence des en-têtes (`films.js`, calculés avec le vrai moteur), dessinés sur canvas et rendus par `scripts/media/render.mjs` (`npm i --no-save puppeteer-core`, Chrome, ffmpeg pour la boucle) |
| `src/activity.ts`, `src/pages/Admin.tsx` | Temps actif par compte (pages, leçons, médias), panneau d'administration, rôles et création de comptes |
| `src/ui/LessonSpace.tsx` | Carte 3D interactive des leçons (MDS des similarités TF-IDF, `embed3d`) : glisser pour tourner, Ctrl + molette ou boutons pour zoomer, survol pour lire, clic pour ouvrir. Dans « Pour vous » (vue Carte 3D) et dans le Laboratoire |
| `src/ui/CinemaScene.tsx`, `src/ui/cinema-core.js` | Scène cinématique interactive : la caméra visite les certifications, puis, dès qu'on choisit un intérêt, glisse vers votre profil et trace vos 5 recommandations (TF-IDF + MMR). Sur l'accueil et dans « Pour vous » (vue Cinéma) |
| `src/pages/Explorer.tsx`, `src/ui/trailer-core.js` | Page Explorer et bandes-annonces du contenu : une vidéo par certification (`render.mjs trailers`) et un aperçu dessiné en direct pour chaque leçon |
| `src/ui/PageFilm.tsx` | En-têtes de page en bande sombre avec un plan séquence en boucle (Pour vous, Catalogue, Laboratoire, Médias), à l'arrêt si l'utilisateur réduit les animations |
| `src/ui/ModelStage.tsx`, `src/ui/models.ts` | Objets 3D low-poly [Polyfork](https://polyfork.dev) (un par format de leçon), recolorés dans la palette du site, three.js chargé à la demande. Télécharger les GLB : `node scripts/fetch_polyfork.mjs` (icône de repli si absents). Modèles sous CC BY 4.0, crédit dans le pied de page |
| `src/components/reactbits/` | Composants [React Bits](https://github.com/DavidHDev/react-bits) (TS + CSS) : CountUp, AnimatedContent et TiltedCard (carte 3D retournable) |
| `design-system/recsys-lab/STYLE-SPEC.md` | Spécification de style (méthode Taste Index) |

## Ajouter un composant React Bits

Copiez la variante `ts-default` depuis `react-bits/src/ts-default/<Catégorie>/<Composant>` dans
`src/components/reactbits/`, ou utilisez la commande shadcn/jsrepo indiquée sur https://reactbits.dev.
Licence : MIT + Commons Clause (voir `src/components/reactbits/LICENSE.md`).

## Mettre à jour le catalogue freeCodeCamp

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/freeCodeCamp/freeCodeCamp /tmp/fcc
git -C /tmp/fcc sparse-checkout set curriculum/structure client/i18n/locales/english
python3 scripts/import_fcc.py /tmp/fcc src/data/fcc-catalogue.json
```

Titres et descriptions viennent du curriculum freeCodeCamp (licence BSD-3-Clause), en anglais. freeCodeCamp ne publie pas d'audience par bloc :
la popularité est **estimée** (décroissante le long du parcours) et les durées sont estimées à partir du nombre d'étapes.
