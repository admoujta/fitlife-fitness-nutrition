# FitLife V4 · Rapport de validation du 22 décembre 2026

> Archive du 22 décembre. Consulter le [rapport du 26 décembre](release-v4.md) pour les migrations, l’IA, la biométrie et les résultats actuels.

La branche `feature/fitlife-v4` part de `develop` au commit `c6b16cb`. Elle conserve les contributions des [cinq membres](../README.md#equipe). La V3 reste la version distribuée. La validation utilise PostgreSQL 17 local et des données fictives. Aucune migration sur Neon, signature mobile, publication de version ou souscription à un service IA.

## Galerie avant et après

Les captures viennent de Chrome sur les exports Expo Web. Les accueils montrent le même compte de démonstration. Les vues Coach et Vision montrent le service désactivé. Les [deux captures Fitness](fitness-v4.md) utilisent une API de test simulée.

| Écran | V3 | V4 |
| --- | --- | --- |
| Bienvenue | <img src="screenshots/v4/bienvenue-v3.png" alt="Bienvenue V3" width="275"> | <img src="screenshots/v4/bienvenue-v4.png" alt="Bienvenue V4" width="275"> |
| Accueil | <img src="screenshots/v4/accueil-v3.png" alt="Accueil V3" width="275"> | <img src="screenshots/v4/accueil-v4.png" alt="Accueil V4" width="275"> |

| Coach | Vision | Sommeil |
| --- | --- | --- |
| <img src="screenshots/v4/coach-v4.png" width="235" alt="Coach sans fournisseur"> | <img src="screenshots/v4/vision-v4.png" width="235" alt="Aperçu Vision"> | <img src="screenshots/v4/sommeil-v4.png" width="235" alt="Sommeil et statistiques"> |

[Arabe](screenshots/v4/arabe-v4.png) · [Sommeil en anglais](screenshots/v4/sleep-en.png) · [Vision en arabe](screenshots/v4/vision-ar.png) · [Grand écran](screenshots/v4/bureau-v4.png)

## Mise à jour Gemini

Le [second fournisseur IA](ai.md#google-gemini-en-démonstration-locale) est réservé à une démonstration locale pour adultes, sans profil, texte libre ou photo du membre. Les parcours personnalisés et la caméra décrits ci-dessous restent ceux d’OpenAI. Le fournisseur est sélectionné sur le serveur, sans basculement automatique. Aucune migration supplémentaire.

Le test réel du 22 décembre a renvoyé trois statuts 201. Deux séances proposées en français ont été ramenées à une seule en anglais. Une photo publique de pomme a été reconnue en arabe. Aucune inscription automatique au journal. Les scénarios Chrome avec Gemini simulé ont réussi dans les trois langues, y compris le contrôle RTL. Le scénario OpenAI simulé a également réussi.

## Parcours livrés et limites

| Parcours | Fonctionnement | Limite de validation |
| --- | --- | --- |
| [Coach](ai.md) | Fils privés, historique paginé, suggestions, programmes, conseils de récupération et comparaison de deux semaines. Le partage des statistiques nécessite un accord distinct. | Le modèle choisit parmi des options contrôlées. Le serveur compose la réponse après validation complète, sans diffusion progressive. Pertinence en conditions réelles à évaluer. |
| [Nutrition Vision](ai.md) | Appareil photo ou galerie, compression, aperçu et consentement, estimation de plusieurs aliments, correction et substitution par une fiche existante avant confirmation. Scanner conservé. | Test sur une image neutre et réponses simulées. Aucune précision de reconnaissance mesurée. Les fiches de catalogue et les estimations IA ont des provenances distinctes. |
| [Sport](fitness-v4.md) | Rotation, zoom, déplacement, sélections, face et dos, schéma de secours, guides et favoris reliés aux séances. | Modèle stylisé, quatre démonstrations articulées. Les autres mouvements gardent leurs consignes écrites. |
| Sommeil | Saisie et correction par date de réveil, historique, statistiques et sélection dans le graphique, résumé sur l’accueil, rappel local facultatif. | Durée calculée entre deux heures déclarées. Aucune phase, mesure physiologique ou synchronisation de capteur. Les suggestions relèvent de [l’hygiène du sommeil](https://www.cdc.gov/sleep/about/index.html). |
| [Interface](i18n.md) | Palette Midnight Neon, cartes, anneaux interactifs, navigation à six onglets, transitions, indicateurs de chargement, réduction des mouvements et retours haptiques compatibles. Trois langues et trois thèmes. | Les contenus personnels et produits externes conservent leur libellé. Les textes système de permission configurés dans Expo restent en français. Accessibilité et haptique à contrôler sur appareils. |

## Architecture et évolution des données

Voir également les [composants et hébergements](../README.md#architecture), la [séquence IA](ai.md#trajet-des-données-et-consentement) et le [contrat de chaque route](api.md#extensions-v4).

```mermaid
erDiagram
    User ||--o| Preferences : choisit
    User ||--o{ SleepEntry : saisit
    User ||--o{ ExerciseFavorite : conserve
    Exercise ||--o{ ExerciseFavorite : concerne
    Exercise ||--o| ExerciseGuide : precise
    User ||--o{ Conversation : ouvre
    Conversation ||--o{ Message : contient
    User ||--o{ MealAnalysis : corrige
    User ||--o{ MealEntry : confirme
    Food ||--o{ MealEntry : reference
```

| Migration | Périmètre |
| --- | --- |
| `accounts.0004_alter_reminder_kind_preferences_sleepentry` | Choix de rappel étendus, préférence par compte et nuit unique par date de réveil. |
| `workouts.0004_exerciseguide_exercisefavorite` | Guide par exercice, favori par couple compte et exercice. |
| `intelligence.0001_initial` | Fils, messages, estimations alimentaires et quotas. La base ne conserve aucune photographie. |
| `core.0001_initial` | Compteurs d’événements et révocations de renouvellement. |

Les migrations ont été exercées sur base neuve et sur une base V3 reconstruite depuis `c6b16cb`. Pour le second essai, les deux catalogues ont été chargés avant de créer un utilisateur, un profil, un rappel, un objectif, une entrée d’eau, un repas, une séance et une série. Après migration et nouvel amorçage, les 114 lignes des dix tables comparées par identifiant étaient identiques, avec 39 guides supplémentaires. Cette vérification porte sur les données du scénario.

## Résultats obtenus

| Contrôle local | Résultat et périmètre |
| --- | --- |
| Django et PostgreSQL | 129 tests réussis. Comptes, droits, isolation, migrations, nutrition, progression, rappels, entraînement, sécurité et IA. |
| JavaScript sous Node 26 | 71 tests réussis sans omission. Sessions concurrentes, erreurs réseau, refus et annulation de caméra simulés, fichiers, rappels, traduction et 3D. |
| TypeScript et ESLint | `npx tsc --noEmit` et `npx expo lint --no-cache` réussis. Le périmètre strict de [tsconfig.json](../tsconfig.json) couvre les services JavaScript. |
| Expo Doctor | 20 contrôles réussis sur 20. |
| Chrome et Django local avant Gemini | [27 écrans ou états × 3 langues × 3 thèmes](i18n.md) donnent 243 passages réussis. Trois formats répartis sur les combinaisons, de 360 × 800 à 1 280 × 820. Aucun débordement horizontal détecté dans les zones contrôlées. |
| Chrome et IA simulée | [Scénario reproductible](ai.md#parcours-de-validation-web-sans-frais) réussi avec consentement, absence de clé, indisponibilité, quota, délai, reprise, historique et confirmation de deux aliments corrigés. |
| Performance 3D | Sur 360 projections Node après chauffe, médiane de 0,288 ms et 95e centile de 0,493 ms. Le test exclut React et le rendu SVG. [Protocole et limites](fitness-v4.md#validation-et-limites). |
| Construction | Exports Expo Web, Android et iOS réussis. Paquets Hermes d’environ 3,6 Mo par plateforme mobile. Construction Pages réussie après installation npm isolée. |
| Dépendances et secrets | [Revue OWASP](security.md), aucune alerte sur les versions Python analysées, 15 entrées npm transitives ouvertes et [rotation historique à confirmer](secrets.md). |

**Coûts** — Trois appels réels Gemini sur un projet Free Tier confirmé, sans activation de facturation. L’adaptateur OpenAI optionnel cible GPT-5.4 mini. Aux [tarifs standard consultés](https://developers.openai.com/api/docs/models/gpt-5.4-mini), un million de jetons d’entrée hors cache coûte 0,75 USD et un million de jetons de sortie 4,50 USD. Les images consomment des jetons d’entrée. Le [guide IA](ai.md) précise les limites, la conservation et les conditions à réexaminer avant toute activation.

## Validation à reproduire

1. Suivre le [guide local](../README.md#installation) en conservant le fournisseur désactivé. Appliquer les quatre migrations et relancer les deux commandes de peuplement. Exécuter les [tests du dépôt](../README.md#vérifications) et les deux parcours Chrome référencés ci-dessus.
2. Avec un compte fictif, choisir l’arabe puis relancer la session. Enregistrer une nuit de 23 h 15 à 7 h, vérifier 465 minutes et comparer les trois périodes. Vérifier la protection contre le remplacement involontaire d’une nuit.
3. Faire pivoter la silhouette, sélectionner un muscle, basculer en 2D, ajouter un favori puis créer une séance. Enregistrer une série, terminer la séance et retrouver son bilan. Vérifier les menus et le journal avec un second compte.
4. Ouvrir Coach et Vision sans clé, vérifier le message explicite et l’absence d’ajout automatique. Pour tester les réponses et la correction, utiliser uniquement le scénario local simulé.
5. Avant diffusion, confirmer la rotation des secrets, traiter les alertes de dépendances, tester la [préproduction isolée](vercel.md) et les [appareils physiques](installation-mobile.md). Prévoir une revue du traitement des données et du budget avant tout élargissement de la démo.

## Historique de réalisation

| Commit | Contenu |
| --- | --- |
| `f47e31f` | Guides et favoris Django |
| `d648ea0` | Coach, Vision, quotas et consentement |
| `954897f` | Comptes, sommeil, sécurité et routes |
| `1460b84` | Modèle 3D et alternative 2D |
| `6cf9d2e` | Écrans et services mobiles V4 |
| `827ee25` | Intégration, navigation, design, langues et rappels |
| `643f202` | Scénarios Chrome |

Le commit de documentation et les éventuels ajustements figurent dans [l’historique de la branche](https://github.com/admoujta/fitlife-fitness-nutrition/commits/feature/fitlife-v4/).
