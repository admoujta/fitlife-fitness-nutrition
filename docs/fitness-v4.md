# Fitness V4

Dans **Entraînements → Explorer les exercices**, les 39 fiches partagent le même format compact. Utilise les filtres par niveau, groupe et matériel ou ouvre **Anatomie 3D** pour toucher un muscle. Fais glisser horizontalement pour effectuer une rotation complète. La double flèche inverse la vue. Les commandes + et − règlent le zoom de 1 à 3. Après avoir agrandi le modèle, active le déplacement pour le faire glisser dans les deux directions. La flèche circulaire rétablit le cadrage.

Dans la vue anatomique, le vert indique le groupe principal. Les groupes secondaires apparaissent en cyan et sont aussi nommés. Pour les activités cardio, les jambes apparaissent en cyan à titre indicatif. Le modèle illustre des zones générales. Les couleurs ne mesurent aucune activité musculaire. Les difficultés et erreurs courantes sont des repères éditoriaux.

Le bouton **Voir le mouvement** ouvre une démonstration articulée à la demande sur quatre exercices avec haltères. Il s’agit des élévations latérales et frontales, du curl biceps et du curl marteau. La rotation et le zoom restent utilisables pendant la démonstration. Les animations restent arrêtées en arrière-plan de navigation ou lorsque la préférence de réduction des animations est active. Chaque fiche conserve les consignes écrites, les performances récentes et le bouton de création de séance. Dans une séance commencée, le sélecteur ajoute directement l’exercice au formulaire de série.

| Catalogue en français | Démonstration de curl |
| --- | --- |
| <img src="screenshots/v4/fitness-3d.png" width="290" alt="Catalogue avec pectoraux sélectionnés"> | <img src="screenshots/v4/fitness-curl.png" width="290" alt="Flexion des coudes avec haltères en cours de lecture"> |

Captures de l’export Expo Web exécuté dans Chrome via Playwright, fenêtre de 393 × 880 pixels CSS, API simulée avec deux exercices. Ces captures précèdent le passage à l’ouverture optionnelle du modèle. La capture de droite est une image de l’animation.

## De la proposition aux mesures

Les 39 guides sont conservés. [Quatre schémas originaux en deux phases](../src/components/fitness/MovementGuide.js) illustrent les pompes, le pont fessier, le crunch et le bird-dog. La projection animée vise 30 images par seconde. Cette cible doit être mesurée sur téléphone. La vue 2D et les instructions textuelles restent disponibles.

Depuis le Coach, choisir les jours et le matériel. Le partage du profil est facultatif. Sans niveau partagé, le serveur limite les choix au niveau débutant. Relire la proposition, confirmer les dates puis ouvrir le programme pour démarrer. Le lancement crée une séance vide de séries avec les consignes en notes. Les objectifs proposés ne sont jamais comptabilisés comme une performance.

La progression compare deux périodes consécutives. Les séries sont agrégées par séance terminée. La durée de séance est comptée une fois et la durée cumulée des séries reste distincte. Le volume additionne les produits de charge et de répétitions renseignés. Un jour sans mesure n’est pas interpolé.

## Architecture et attribution

Le maillage et les mouvements ont été créés spécifiquement pour FitLife V4 dans [mesh.js](../src/components/fitness/mesh.js). Ils sont distribués avec le code du projet sous [licence MIT](../LICENSE). Aucune texture, animation ou géométrie 3D tierce n’est téléchargée. Les anciennes photos de squat et de planche ont été retirées du catalogue et des fiches.

Le moteur JavaScript construit des anneaux de sommets XYZ et les relie par des quadrilatères. Il articule les bras autour des épaules et des coudes, effectue une rotation dans l’espace, applique une projection en perspective, masque les faces orientées à l’opposé de la caméra et calcule l’éclairage. Les faces sont regroupées par nuance et tranche de profondeur pour réduire le nombre de tracés. Le tri est approximatif à l’intersection des volumes et peut produire de petites superpositions. Le clic teste les polygones visibles dans l’ordre inverse du dessin.

[BodyMap.js](../src/components/fitness/BodyMap.js) associe [PanResponder de React Native 0.88](https://reactnative.dev/docs/0.88/panresponder) à [react-native-svg pour Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/svg/), déjà installé pour les graphiques. Le tracé SVG représente le résultat de la projection. Le bouton 2D bascule sur un schéma interactif fait de vues React Native, également affiché si le composant 3D échoue au rendu. Les filtres textuels restent accessibles dans les deux modes.

## API et migration

Après application de la migration additive `workouts.0004_exerciseguide_exercisefavorite`, exécuter `python backend/manage.py seed_exercises` sur la base de validation. La commande rattache 39 guides aux entrées de référence sans effacer les séances, les identifiants ni les descriptions existantes. Les exercices anciens sans guide conservent leur fiche. Les noms, descriptions originales et conseils de référence ont des traductions dans [fitness.js](../src/i18n/fitness.js). Le catalogue chargé est filtré localement dans les trois langues.

Toutes ces opérations nécessitent un JWT.

| Requête sous `/api/workouts/` | Réponse |
| --- | --- |
| `GET exercises/` et `GET exercises/{id}/` | Champs historiques, booléen personnel `is_favorite` et objet `guide` ou `null`. |
| `PUT exercises/{id}/favorite/` avec `{}` | `200` et `{"is_favorite": true}`. L’ajout est idempotent. |
| `DELETE exercises/{id}/favorite/` | `204`. Seul le favori du demandeur est supprimé. |

Le guide fournit `difficulty`, `mistake_fr`, `secondary_groups` et `motion`. Une chaîne vide pour `motion` indique l’absence de démonstration. Les mouvements reconnus sont `lateral_raise`, `front_raise` et `curl`. Le client ignore les identifiants inconnus. La restriction d’unicité en base porte sur le couple utilisateur et exercice. Le catalogue utilise une jointure et une sous-requête `EXISTS` pour éviter une requête supplémentaire par ligne.

## Validation initiale et limites

- `(cd backend && .venv/bin/python manage.py test workouts)` sur une instance PostgreSQL 17 isolée a exécuté 15 tests avec succès, dont la conservation des données antérieures, le double amorçage, les requêtes anonymes, l’isolation des favoris et les séances.
- `node --test tests/fitness3d.test.mjs` a exécuté six tests avec succès, dont la sélection avant et arrière, la fermeture de la rotation, les poses articulées, les couleurs et la recherche en arabe.
- Le test de projection réalise 30 images de chauffe puis 360 projections avec rotation et curl. Une exécution sous Node 26.13.0, macOS arm64, donne une médiane de 0,288 ms, un 95e centile de 0,493 ms et 114 tracés par image en moyenne. Le fichier du maillage et du moteur pèse environ 7,4 ko en source et 2,9 ko en gzip. Ces mesures excluent React, le rendu SVG et les transferts natifs. La cadence sur appareil physique reste à mesurer.
- Les essais Chrome avec API simulée couvrent le clic sur le torse à 393 px en français, 340 px en arabe RTL et 900 px en anglais. Le parcours français couvre aussi la rotation par glissement, le zoom, le déplacement, l’inversion de vue, la bascule 2D, un favori, le lancement et la pause du curl et l’ouverture d’une nouvelle séance. La vérification des gestes sur téléphones Android et iOS reste nécessaire.
