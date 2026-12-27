# FitLife V4 · Rapport de validation du 26 décembre 2026

> Rapport initial. La [recette mobile de la PR #44](recette-mobile-v4.md) complète les résultats ci-dessous avec les correctifs iPhone, le client natif et la migration supplémentaire `intelligence.0003_mobile_retries`.

**EMSI Casablanca · Moujtahid Adam · [Pull request #44](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44)**

**Décision proposée** — Présenter la version locale après répétition sur le matériel de soutenance. Garder la V3 en production. Les appareils physiques, la préproduction et la réponse à l’incident de clé restent des étapes de validation.

## 1. Audit et bilan

L’audit de départ a couvert les branches, la PR, les guides, les contrats Django, les dépendances, les migrations et les contrôles existants. Au départ, 129 tests Django et 71 tests JavaScript réussissaient. Le catalogue, les saisies et les historiques existaient déjà. Le Gemini gratuit acceptait seulement des exemples publics. Les besoins principaux concernaient les données personnelles, la frontière entre programme et séance, le verrou mobile et les contrôles avant publication.

L’intervention a suivi cet ordre de priorité. Préparer la rotation et isoler les tests, consolider l’API, compléter les parcours mobiles et IA, mesurer le comportement réel, puis documenter les étapes de diffusion. Le [tableau des cinq contributions](../README.md#equipe) est préservé.

## 2. Fichiers modifiés

Inventaire depuis le point de reprise `bcb03c7`. La [différence complète de la PR](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44/files) inclut aussi les travaux V4 antérieurs.

<details>
<summary>88 fichiers ajoutés ou modifiés</summary>

```text
.github/workflows/deploy-pages.yml
CHANGELOG.md
README.md
app.json
backend/.env.example
backend/README.md
backend/accounts/recovery.py
backend/accounts/reminders.py
backend/accounts/views.py
backend/config/settings.py
backend/config/urls.py
backend/core/operations.py
backend/core/schema.py
backend/core/security.py
backend/core/test_release.py
backend/core/views.py
backend/intelligence/coach.py
backend/intelligence/migrations/0002_programs.py
backend/intelligence/models.py
backend/intelligence/providers.py
backend/intelligence/serializers.py
backend/intelligence/test_ollama.py
backend/intelligence/test_programs.py
backend/intelligence/urls.py
backend/intelligence/views.py
backend/nutrition/scans.py
backend/nutrition/serializers.py
backend/nutrition/views.py
backend/progress/analytics.py
backend/progress/test_tracking.py
backend/progress/tracking_views.py
backend/progress/views.py
backend/requirements.txt
backend/vercel.json
backend/workouts/management/commands/seed_exercises.py
backend/workouts/serializers.py
backend/workouts/views.py
docs/ai.md
docs/api.md
docs/fitlife-v4.md
docs/fitness-v4.md
docs/installation-mobile.md
docs/release-v4.md
docs/secrets.md
docs/security.md
docs/vercel.md
package-lock.json
package.json
scripts/ai_web_server.py
scripts/check-ai.mjs
scripts/check-i18n.mjs
scripts/check-ollama-live.py
scripts/start-dev.sh
src/components/charts/index.js
src/components/fitness/BodyMap.js
src/components/fitness/MovementGuide.js
src/context/AuthContext.js
src/context/biometrics.js
src/i18n/index.js
src/i18n/v4.js
src/navigation/MainNavigator.js
src/navigation/RootNavigator.js
src/reminders/device.js
src/reminders/device.native.js
src/reminders/plan.js
src/reminders/useReminders.js
src/screens/dashboard/HomeScreen.js
src/screens/dashboard/ProgressScreen.js
src/screens/intelligence/CoachScreen.js
src/screens/intelligence/Programs.js
src/screens/intelligence/Space.js
src/screens/intelligence/VisionScreen.js
src/screens/intelligence/photo.js
src/screens/nutrition/NutritionScreen.js
src/screens/profile/ProfileScreen.js
src/screens/workouts/CreateWorkoutScreen.js
src/screens/workouts/ExerciseCatalogScreen.js
src/screens/workouts/workoutValues.js
src/services/api.js
src/services/apiClient.js
src/services/intelligenceService.js
src/services/tokenStore.js
tests/apiClient.test.mjs
tests/biometrics.test.mjs
tests/fitness3d.test.mjs
tests/gemini.test.mjs
tests/reminders.test.mjs
tests/v4.test.mjs
```

</details>

## 3. Fonctionnalités ajoutées et corrigées

- **Coach et Vision** — Modèle local réel avec consentement par destinataire, contexte sportif optionnel, conversations privées, relances, choix du niveau selon le profil et du matériel, calendrier et confirmation. Les photos sont réencodées. Les portions et les aliments sont corrigeables avant inscription. Les références USDA et les produits Open Food Facts déjà importés restent accessibles via le catalogue. Le scanner reste indépendant.
- **Fitness et progression** — 39 guides conservés, quatre nouveaux schémas originaux, sélection du niveau, du matériel et du muscle. Vue 2D et projection interactive. Séries, temps, répétitions, charge et comparaisons sur 7, 30 ou 90 jours. Les moyennes ne comblent pas les jours sans mesure. Seules les séances terminées alimentent les statistiques de réalisation.
- **Mobile** — Verrou local facultatif, renouvellement protégé et réauthentification après cinq minutes. Rappels locaux par compte avec destinations contrôlées, jours, horaires et détection du changement de fuseau. Français, anglais et arabe RTL.
- **API** — Préservation des espaces dans les mots de passe, contrôle des entrées, isolation en écriture, traitement JSON des erreurs et surveillance des pannes. Le schéma est contrôlé automatiquement.

## 4. Architecture

[Expo Router et React Native](../README.md#architecture) utilisent un client Axios commun. Django REST authentifie la requête, filtre par propriétaire et gère les transactions PostgreSQL. Le module intelligence réserve le quota, valide le consentement et la sortie du modèle puis effectue les écritures confirmées. Une planification ne crée aucune performance.

Le mode de soutenance utilise PostgreSQL et Ollama sur la même machine de confiance que Django. Le mode hébergé prévu utilise Vercel et Neon, avec Pages pour le Web et EAS pour les applications natives. Dans cette configuration distante, l’IA reste désactivée. Aucun tunnel vers le Mac.

## 5. Endpoints ajoutés depuis la reprise

| Méthode | Chemin | Usage |
| --- | --- | --- |
| GET | `/api/ready/` | PostgreSQL, 200 ou 503. Le processus conserve `/api/health/`. |
| GET | `/api/docs/` et `/api/schema/` | Swagger et OpenAPI, réservés au personnel hors debug. |
| GET | `/api/internal/purge/` | Maintenance avec secret de tâche distinct. |
| GET, POST | `/api/ai/programs/` | Liste et planification confirmée. |
| DELETE | `/api/ai/programs/{id}/` | Retrait du plan, sans effacer les entraînements lancés. |
| POST | `/api/ai/sessions/{id}/start/` | Création ou récupération de la séance réelle. |

Les routes existantes de statut, de messages et de Vision reconnaissent le mode local. La progression accepte une date de fin `end`. Le [contrat détaillé](api.md) couvre aussi les routes V4 ajoutées avant cette reprise.

## 6. Migrations

Depuis V3, vérifier le plan Django et ses dépendances sur une base isolée. Ne pas utiliser `--fake`.

| Migration | Objet |
| --- | --- |
| `accounts.0004_alter_reminder_kind_preferences_sleepentry` | Coucher, préférences et nuits |
| `core.0001_initial` | Événements de sécurité et révocations |
| `workouts.0004_exerciseguide_exercisefavorite` | Guides et favoris |
| `intelligence.0001_initial` | Conversations, messages, analyses et quotas |
| `intelligence.0002_programs` | Destinataire, propositions et séances planifiées |

Seule la dernière migration s’ajoute au point de reprise. Relancer `seed_reference_foods` et `seed_exercises` après migration. Les guides manquants sont créés pour les exercices existants.

## 7. Résultats des essais

| Contrôle | Résultat et limite |
| --- | --- |
| PostgreSQL 17 local | Base neuve et migration depuis V3 reconstruite à partir de `c6b16cb`. Les 114 lignes témoins de dix modèles sont identiques après migration. 39 guides présents. |
| Django REST | 148 tests réussis. Contrôles JWT, isolation, transactions, pannes, quotas, dates, images et règles du fournisseur. Les appels fournisseurs des tests automatisés sont simulés. |
| Schéma et disponibilité | `spectacular --validate --fail-on-warn` réussi. 48 chemins et 78 opérations. `DEBUG=False` local après collecte des fichiers statiques, 401 anonyme et 200 avec session staff sur les deux routes de documentation. Ressource Swagger servie en 200. |
| Calculs | Huit requêtes SQL pour les agrégations testées à 7 et 90 jours. Aucune série supplémentaire créée par le planning. |
| Client | 79 tests JavaScript réussis. TypeScript sur le périmètre configuré des services et ESLint réussis. Expo Doctor 20/20. |
| Compilation JavaScript | Installation `npm ci`, export Pages et exports Android, iOS et Web réussis. Aucun APK ou IPA V4 signé. |
| Chrome, API Django et PostgreSQL | 243 états inspectés, aucune anomalie détectée par le script, neuf combinaisons de langues, thèmes et largeurs de 360 à 1 280 px. Les refus de caméra et les pannes réseau sont simulés. |
| Chrome avec transport IA simulé | Trois parcours de correction et de confirmation avec JPEG réels, trois parcours Gemini guidés FR, EN et AR, un parcours Gemini personnel. Aucun appel Google ou OpenAI pendant cette intervention. |
| Rotation locale | Deux jeux de clés temporaires. Après changement, refus de l’ancienne signature Django et des anciens jetons d’accès et de renouvellement. Nouvelle paire acceptée. |
| CI | [Premier passage de la nouvelle chaîne](https://github.com/admoujta/fitlife-fitness-nutrition/actions/runs/51982635322) réussi sur les deux jobs. Le statut de la dernière révision est visible dans les [contrôles de la PR](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44/checks). |

### Inférence réelle sur le Mac

Ollama 0.40.18 et [Qwen3-VL 4B Instruct](https://ollama.com/library/qwen3-vl:4b-instruct) ont fonctionné sur un Mac M2 de 16 Go, avec les fonctions cloud désactivées. Les tests ont utilisé une base PostgreSQL éphémère, des questions de test et des photos publiques. Aucun contenu privé d’un membre n’a servi à ces essais.

| Langue | Coach via API | Vision via API |
| --- | --- | --- |
| Français | 201, programme de deux séances sans matériel, 7,7 s | 201, cinq aliments proposés sur la [salade composée](https://images.pexels.com/photos/16723273/pexels-photo-16723273.jpeg), 35,6 s |
| Anglais | 201, question sur la régularité à domicile, 55,8 s | 201, quatre propositions sur le [bol de tomates et de laitue](https://images.pexels.com/photos/4887993/pexels-photo-4887993.jpeg), 20,8 s |
| Arabe | 201, question de récupération, 3,7 s | 201, [pizza au fromage](https://www.pexels.com/photo/top-view-of-a-pizza-margherita-20115306/) identifiée en caractères arabes, 4,9 s |

Durées observées sur une exécution locale en partie concurrente avec Chrome, sans garantie de latence. Le premier modèle testé a produit des réponses tronquées. La variante Instruct a d’abord ajouté des séances à des conseils simples, refusé des photos puis rendu un nom chinois pour une demande arabe. La version retenue distingue les types de réponse, les scènes, les portions et les valeurs pour 100 g. Elle contrôle l’écriture arabe pour les noms alimentaires.

Dans Chrome avec le modèle réel, un essai simultané à la série API a dépassé le délai sur Vision. La reprise seule a réussi. Le scénario a demandé un plan, enregistré les dates, démarré une séance sans série, analysé la salade, corrigé une portion à 123 g puis confirmé le repas. Une nouvelle authentification a permis de relire cinq lignes dont la correction. Pour la démonstration, traiter une demande à la fois et prévoir le temps de chargement initial.

**Limite de reconnaissance** — Le modèle a inclus le romarin posé à côté du bol dans la deuxième image. L’essai confirme le fonctionnement du parcours, sans démontrer l’exactitude des aliments, des poids ou des nutriments. Le membre doit vérifier chaque ligne. Aucune mesure de référence des portions n’était disponible.

## 8. Vulnérabilités et risques

`npm audit` indique zéro alerte, contre quatre au début de cette reprise. La surcharge transitive de `css-select` appelle un essai SVG natif. `pip check` réussit. L’audit Python signale [Pillow 13.0.0 et CVE-2026-137940](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9), sans version corrigée indiquée. Vision n’utilise pas ImageMath. Django signale uniquement `security.W021` concernant le préchargement HSTS. [Revue de sécurité et conservation](security.md).

La rotation de la [clé Django historique](secrets.md) reste à confirmer. Les contrôles locaux ne prouvent pas l’état des coffres ni la conformité de l’infrastructure distante.

## 9. Commits de la reprise

- [`81f5ea6`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/81f5ea627d5a8abaa3c6f5b91e111914bb7be454) feat(api): documenter les routes, isoler la disponibilité SQL et consolider les contrôles
- [`5357be3`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/5357be3213db000c550651feb2903c0b0842b4b1) feat(coach): isoler Gemini personnel et planifier les séances confirmées
- [`f78ffbc`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/f78ffbc0171517ebb323315d488e2001c394526f) feat(mobile): protéger la session, cibler les rappels et aligner Expo SDK 58
- [`aca8f2b`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/aca8f2b912ced43c1cd0bb6390f35f6da4ca2afc) feat(ia): confirmer le partage, les programmes et les photos dans les parcours trilingues
- [`cb18a02`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/cb18a02f47c0703e8a809b41b302bb740c2c0688) feat(fitness): explorer la progression réelle et illustrer les phases des mouvements
- [`18c5f72`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/18c5f72eaf63eac897217e757ef1e66d399943af) ci: vérifier PostgreSQL, OpenAPI et Expo avant la publication Pages
- [`cf095cf`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/cf095cfe0b8f14b6cb926ea89f511334b9af31e3) feat(ia): exécuter le chat et la vision sur Ollama local sans service facturé
- [`44d0707`](https://github.com/admoujta/fitlife-fitness-nutrition/commit/44d0707cece5f1ab14f4bb773538ec1f1bb4d690) fix(vision): séparer la portion des valeurs pour 100 g et contrôler les noms en arabe

Le commit qui publie ce rapport figure dans l’[historique de la PR](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44/commits).

## 10. État GitHub

La [PR #44](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44) reste ouverte de `feature/fitlife-v4` vers `develop`. La branche contient la base `c6b16cb`. Les arbres de `main` et `develop` étaient identiques au contrôle. Aucun remplacement d’historique, aucune fusion et aucune publication de release.

## 11. Lancement local

Suivre le [guide d’installation](../README.md#installation) pour configurer les secrets locaux, créer la base indépendante, migrer et charger les catalogues. Sur le Mac préparé avec Ollama, utiliser deux terminaux depuis la racine.

```bash
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=2 ollama serve
```

```bash
FITLIFE_AI_PROVIDER=ollama FITLIFE_AI_KEY= FITLIFE_GEMINI_PAID_KEY= ./scripts/start-dev.sh
```

Ouvrir [FitLife local](http://localhost:8081). Le [guide IA](ai.md#ollama-local) indique comment installer le modèle sur un autre Mac et reproduire les essais réels.

## 12. Déploiement et retour arrière

Suivre le [guide Vercel et Neon](vercel.md). Vérifier la sauvegarde par restauration isolée, les migrations en préproduction, le plan de rotation et les artefacts compatibles. Après autorisation seulement, migrer via connexion directe, connecter le runtime au pool, contrôler l’API puis publier les clients. Sur incident, limiter les écritures, restaurer les artefacts sûrs et rapprocher les données avant tout basculement de base. Ne jamais réintroduire de clé compromise.

## 13. Recette sur appareils physiques

Appliquer la [matrice Android et iOS](installation-mobile.md). Vérifier les huit rappels application fermée, le fuseau et le changement de compte, les refus de permission, Face ID, Touch ID, Android fort, la récupération de session, la caméra, la galerie, le scanner, les performances 3D, les lecteurs d’écran et le RTL. Aucun appareil physique V4 n’a été validé ici.

## 14. Blocages, coûts et autorisations

Le budget de service est de **0 DH**. Aucun achat ni service payant activé. Le modèle local utilise le stockage et le calcul du Mac. Le projet Gemini gratuit reste limité aux exemples de démonstration conformément aux [conditions Google](https://ai.google.dev/gemini-api/terms). La saisie libre et les photos privées ne lui sont pas transmises.

Il reste à disposer d’une préproduction isolée autorisée, à vérifier les quotas et signatures EAS, les moyens de distribution Apple, la rotation des clés, les alertes d’exploitation et les règles de rétention. Les rappels restent locaux. Aucun push distant n’a été activé. Les autorisations de migration de production, de fusion, de publication et de déploiement restent distinctes.
