# Fitness V4

Dans **Entraînements → Explorer les exercices**, ouvre **Anatomie 3D** pour toucher un groupe musculaire et filtrer les fiches. Pour lire une démonstration, ouvre une fiche puis **Voir le mouvement**. Les 39 exercices du catalogue disposent d’un mouvement. Les consignes, les erreurs à éviter, les favoris et les performances restent disponibles dans la fiche.

- Fais glisser horizontalement le mannequin pour tourner sur 360°. Un glissement vertical fait défiler la fiche. La double flèche alterne les vues avant et arrière.
- Utilise **+** ou **−** pour zoomer de 1× à 3× par pas de 0,5×. Après un agrandissement, active **Déplacer** pour ajuster le cadrage sur les deux axes. Reviens à **Rotation** pour pivoter ou à **Recentrer** pour retrouver la vue de départ.
- La lecture démarre sur demande. Le bouton de répétition est actif au départ. Choisis 0,5×, 1× ou 1,5×. Les flèches de phase mettent en pause et positionnent le modèle au début de la phase choisie. Avec la réduction des animations, seul le pas à pas reste disponible.
- Le plein écran conserve le cadrage et la phase. **2D** affiche un tracé articulé avec le même mouvement et ses accessoires. Il sert aussi de secours si le rendu du maillage échoue.
- Le vert signale les muscles principaux et le cyan les muscles secondaires. La légende les nomme même quand la vue masque une zone. Ces couleurs sont indicatives et ne mesurent aucune activité musculaire.

| Squat | Tirage vertical | Rameur |
| --- | --- | --- |
| <img src="screenshots/v4/mouvement-squat.png" width="245" alt="Flexion des genoux et des hanches"> | <img src="screenshots/v4/mouvement-tirage.png" width="245" alt="Tirage à la poulie haute, dos en vert"> | <img src="screenshots/v4/mouvement-rameur.png" width="245" alt="Transition de la poussée des jambes vers le tirage au rameur"> |

Captures de la troisième phase dans Chrome à 393 × 852 pixels CSS, sur l’export Expo Web avec le catalogue Django de test.

## Les 39 démonstrations

Chaque ligne décrit la variante représentée. Les deux colonnes de droite servent à consigner la recette sur téléphone. Le tiret indique un essai physique en attente. Les contrôles logiciels sont détaillés plus bas.

| Exercice | Mouvement à observer | iOS | Android |
| --- | --- | --- | --- |
| Burpee | Accroupissement, appui des mains, jambes en arrière, planche, pieds ramenés puis redressement. Variante du guide sans pompe ni saut final. | — | — |
| Pompes | Mains et pointes fixes, flexion des coudes, tronc solidaire du bassin. | — | — |
| Squat | Pieds fixes, hanches en arrière, genoux fléchis et bras en contrepoids. | — | — |
| Développé couché | Barre horizontale, descente vers le thorax puis poussée sur banc plat. | — | — |
| Soulevé de terre | Disques au sol puis extension des jambes et des hanches avec passage de la barre devant les genoux. | — | — |
| Tractions | Mains fixes sur la barre, déplacement du tronc et genoux légèrement fléchis. | — | — |
| Gainage planche | Maintien sur les avant-bras, faible variation du tronc. | — | — |
| Course à pied | Appuis alternés, suspension, talon qui remonte et bras opposé. | — | — |
| Fentes avant | Avancée du pied, talon arrière levé, retour puis changement de jambe. | — | — |
| Développé épaules | Deux haltères remontent des épaules au-dessus de la tête. | — | — |
| Crunch abdominal | Le haut du buste s’enroule tandis que le bassin reste au sol. | — | — |
| Développé couché haltères | Deux charges indépendantes se rapprochent en haut sur banc plat. | — | — |
| Développé incliné haltères | Dossier incliné, épaules surélevées et poussée vers le haut. | — | — |
| Écarté haltères | Ouverture en arc des bras légèrement fléchis sur le banc. | — | — |
| Rowing barre | Tronc incliné, barre tirée vers le tronc, retour contrôlé. | — | — |
| Rowing unilatéral | Genou et main sur le banc, coude opposé tiré vers la hanche. | — | — |
| Tirage vertical | Poignée large depuis la poulie haute vers le haut de la poitrine. | — | — |
| Tirage horizontal | Assis, poignée rapprochée de l’abdomen, câble en tension. | — | — |
| Élévations latérales | Haltères de chaque côté, bras élevés dans le plan frontal. | — | — |
| Élévations frontales | Haltères levés devant le corps puis abaissés. | — | — |
| Oiseau haltères | Ouverture latérale, buste penché, coudes légèrement fléchis. | — | — |
| Curl biceps | Deux haltères en supination, coudes stables. | — | — |
| Curl marteau | Prise neutre, axes des haltères solidaires des avant-bras. | — | — |
| Curl barre | Deux mains sur une barre commune pendant la flexion. | — | — |
| Extension triceps poulie | Coudes près du tronc, extension vers le bas depuis une poulie haute. | — | — |
| Extension triceps au-dessus de la tête | Une charge à deux mains derrière la tête puis au-dessus. | — | — |
| Squat gobelet | Haltère vertical près du sternum pendant la flexion et la remontée. | — | — |
| Presse à cuisses | Dos soutenu, pieds solidaires de la plateforme sur rails. | — | — |
| Soulevé de terre roumain | Départ debout, hanches en arrière et barre arrêtée avant le sol. | — | — |
| Extensions de mollets | Rotation autour des pointes des pieds, montée des talons. | — | — |
| Pont fessier | Élévation du bassin, épaules et pieds fixes. | — | — |
| Montée sur banc | Pose du premier pied, transfert, deuxième pied puis descente en ordre inverse. | — | — |
| Gainage latéral | Maintien sur un avant-bras, bassin élevé, pieds superposés. | — | — |
| Bird-dog | À quatre pattes, extension croisée puis alternance après retour au centre. | — | — |
| Dead bug | Sur le dos, abaissement du bras et de la jambe opposée puis alternance. | — | — |
| Vélo | Pédales diamétralement opposées, mains au guidon. | — | — |
| Corde à sauter | Rotation de la corde autour des poignées et saut au passage sous les pieds. | — | — |
| Marche | Appuis alternés avec double appui et déroulé du pied. | — | — |
| Rameur | Déplacement du siège, ouverture du tronc puis tirage. Les bras repartent avant les jambes. | — | — |

Les repères de mouvement s’appuient sur les consignes des fiches et sur les descriptions de l’ACE pour les [exercices avec haltères](https://www.acefitness.org/resources/everyone/exercise-library/equipment/dumbbells/) et le [bird-dog](https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/). L’ordre de la propulsion et du retour au rameur suit la [description de Concept2](https://www.concept2.com/training/rowing-technique). Les trajectoires sont des illustrations paramétrées, avec une morphologie unique et des équipements simplifiés. Une revue technique par un professionnel du mouvement reste souhaitable.

## De la proposition aux mesures

Les 39 guides sont conservés. [Quatre schémas originaux en deux phases](../src/components/fitness/MovementGuide.js) illustrent les pompes, le pont fessier, le crunch et le bird-dog. La projection animée vise 30 images par seconde. Cette cible doit être mesurée sur téléphone. La vue 2D et les instructions textuelles restent disponibles.

Depuis le Coach, choisir les jours et le matériel. Le partage du profil est facultatif. Sans niveau partagé, le serveur limite les choix au niveau débutant. Relire la proposition, confirmer les dates puis ouvrir le programme pour démarrer. Le lancement crée une séance vide de séries avec les consignes en notes. Les objectifs proposés ne sont jamais comptabilisés comme une performance.

La progression compare deux périodes consécutives. Les séries sont agrégées par séance terminée. La durée de séance est comptée une fois et la durée cumulée des séries reste distincte. Le volume additionne les produits de charge et de répétitions renseignés. Un jour sans mesure n’est pas interpolé.

## Architecture et attribution

Le maillage et les mouvements ont été créés spécifiquement pour FitLife V4 dans [mesh.js](../src/components/fitness/mesh.js). Ils sont distribués avec le code du projet sous [licence MIT](../LICENSE). Aucune texture, animation ou géométrie 3D tierce n’est téléchargée. Les anciennes photos de squat et de planche ont été retirées du catalogue et des fiches.

Le moteur JavaScript construit des anneaux de sommets XYZ et les relie par des quadrilatères. Le [squelette](../src/components/fitness/skeleton.js) utilise des segments de longueur constante et des articulations à deux segments pour atteindre les points d’appui. Le bassin, le tronc, la tête, les épaules, les coudes, les mains, les jambes et les pieds suivent les [trajectoires du catalogue](../src/components/fitness/motions.js). La [projection](../src/components/fitness/projection.js) calcule une enveloppe de cadrage par mouvement, projette le corps et les accessoires en perspective et conserve le cadrage pendant la répétition. Le moteur masque les faces tournées vers l’arrière et calcule l’éclairage. Les faces sont regroupées par nuance et tranche de profondeur pour réduire le nombre de tracés. Le tri est approximatif à l’intersection des volumes et peut produire de petites superpositions. Le clic teste les polygones visibles dans l’ordre inverse du dessin.

[BodyMap.js](../src/components/fitness/BodyMap.js) associe [PanResponder de React Native 0.88](https://reactnative.dev/docs/0.88/panresponder) à [react-native-svg pour Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/svg/), déjà installé pour les graphiques. Les événements de déplacement sont regroupés par image. La fiche suspend son défilement pendant la manipulation et le catalogue désactive le balayage de retour de la pile pendant l’affichage du modèle. Le [lecteur](../src/components/fitness/player.js) sépare le temps du mouvement de la caméra. La boucle s’arrête à la perte de focus de la route et quand l’application quitte l’état actif. Les démonstrations évitent de stocker les polygones destinés à la sélection tactile. Le tracé SVG représente le résultat de la projection. Le bouton 2D bascule sur un schéma interactif fait de vues React Native, également affiché si le composant 3D échoue au rendu. Les filtres textuels restent accessibles dans les deux modes.

## API et migration

Après application de la migration additive `workouts.0004_exerciseguide_exercisefavorite`, exécuter `python backend/manage.py seed_exercises` sur la base de validation. La commande rattache 39 guides aux entrées de référence sans effacer les séances, les identifiants ni les descriptions existantes. Les exercices anciens sans guide conservent leur fiche. Les noms, descriptions originales et conseils de référence ont des traductions dans [fitness.js](../src/i18n/fitness.js). Le catalogue chargé est filtré localement dans les trois langues.

Toutes ces opérations nécessitent un JWT.

| Requête sous `/api/workouts/` | Réponse |
| --- | --- |
| `GET exercises/` et `GET exercises/{id}/` | Champs historiques, booléen personnel `is_favorite` et objet `guide` ou `null`. |
| `PUT exercises/{id}/favorite/` avec `{}` | `200` et `{"is_favorite": true}`. L’ajout est idempotent. |
| `DELETE exercises/{id}/favorite/` | `204`. Seul le favori du demandeur est supprimé. |

Le guide fournit `difficulty`, `mistake_fr`, `secondary_groups` et `motion`. Le lecteur choisit la démonstration par le champ stable `name` du catalogue, indépendamment de la langue et des anciens codes `motion`. Les fiches hors catalogue conservent leurs informations sans afficher de lecteur vide. Les bases déjà amorcées ne demandent aucune modification pour activer les 39 démonstrations. La restriction d’unicité en base porte sur le couple utilisateur et exercice. Le catalogue utilise une jointure et une sous-requête `EXISTS` pour éviter une requête supplémentaire par ligne.

## Validation et limites

Le contrôle de correspondance lit les noms des 39 entrées de la commande Django. Le test individuel examine 121 instants par cycle et 13 projections en rotation. Il vérifie la longueur des membres, la continuité des axes, la fermeture du cycle, le cadrage et la présence des zones musculaires. D’autres assertions contrôlent les appuis, les prises, les pédales, les câbles et la différence entre marche et course. Les projections ont également été examinées à quatre instants par mouvement.

- 55 tests du moteur dans les 133 tests JavaScript. Les 151 tests Django passent avec PostgreSQL 17 isolé. Les exports iOS, Android et Web, ESLint et TypeScript passent.
- Sur le Web, ouverture des 39 fiches en français, passage en plein écran et changement de phase avec comparaison du tracé. Sur 320 × 568, le parcours en français, en anglais et en arabe RTL vérifie le glissement horizontal, le zoom, le déplacement, le recentrage, la vue arrière, la vue avant, le retour au défilement, la pause, les vitesses, la fin sans répétition et le pas à pas avec animations réduites.
- Le profilage Node chronomètre 360 projections d’un curl en rotation après 30 images de chauffe. Le calcul enregistre environ 101 tracés par image en moyenne. Le test exclut React, le dessin natif SVG et les transferts vers l’écran. La cible de 30 images par seconde et la consommation mémoire restent à mesurer sur téléphone.

### Reproduire les contrôles

À la racine du projet, avec les [prérequis de validation Web](ai.md#parcours-de-validation-web-sans-frais), Chrome et une base PostgreSQL locale jetable sur `127.0.0.1`. Adapter uniquement le chemin de Playwright. Le scénario `--history` exécute aussi le parcours du catalogue et n’appelle aucun fournisseur d’IA.

```bash
node --test tests/fitness3d.test.mjs
node --experimental-test-module-mocks --test tests/*.test.mjs
npx expo lint --no-cache
npx tsc --noEmit
EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL=https://local.example/api/ npx expo export --platform all --output-dir /tmp/fitlife-mouvements
export NODE_PATH=/chemin/qa/node_modules
FITLIFE_QA_ALL_MOTIONS=1 node scripts/check-ai.mjs /tmp/fitlife-mouvements --history fr
node scripts/check-ai.mjs /tmp/fitlife-mouvements --history en
node scripts/check-ai.mjs /tmp/fitlife-mouvements --history ar
```

### Recette sur téléphone

Les 39 mouvements restent à tester sur iPhone et Android physiques. Utiliser le [client de développement local](recette-mobile-v4.md) et renseigner les deux colonnes du tableau avec le modèle, la version du système et le résultat. Aucun changement de dépendances natives pour ce moteur.

1. Revoir chaque mouvement à 0,5× de face, de côté et de dos, puis à 1,5× en boucle. Contrôler contacts, amplitude, trajectoire des charges et lisibilité des couleurs. Le tri des faces est approximatif aux intersections. Vérifier surtout les flexions profondes, les poignets et les bancs.
2. Glisser au centre puis près du bord de l’écran, relâcher et faire défiler la fiche. Tester la reprise après interruption du geste, le geste système de retour, la fermeture du plein écran et le retour au catalogue.
3. À 3×, déplacer le modèle, recentrer puis comparer les mêmes phases en 2D. Contrôler les marges près des encoches, le texte agrandi et l’arabe RTL.
4. Passer en arrière-plan pendant la lecture puis revenir. Vérifier l’absence de saut temporel. Activer la réduction des animations et contrôler les phases manuelles. Mesurer les images perdues et la mémoire lors de plusieurs ouvertures et fermetures, notamment sur la corde à sauter.
