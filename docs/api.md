# API FitLife · 4.0.0

[Schéma OpenAPI 3.0.3 validé](openapi-v4.yaml) · 49 chemins et 79 opérations. Le document décrit le candidat V4. La production publique sert toujours V3. Pour reproduire le schéma sur une base de test configurée, exécuter depuis la racine `backend/.venv/bin/python backend/manage.py spectacular --validate --fail-on-warn --file /tmp/fitlife-openapi.yaml`.

La déconnexion révoque le jeton de renouvellement fourni. Un jeton d’accès déjà émis conserve sa durée de validité. Les données biométriques restent sur l’appareil. La tâche planifiée et les vues de documentation ne font pas partie des 78 opérations métier.

Utilisez `Accept: application/json` et envoyez les corps de requête avec `Content-Type: application/json`. Les chemins ci-dessous incluent leur barre oblique finale.

| Endpoint | Corps JSON ou en-tête | Réponse `200` |
| --- | --- | --- |
| `GET /api/health/` | Public | `{"status":"success","application":"FitLife","service":"Backend API","message":"FitLife API is running"}` |
| `POST /api/auth/token/` | `{"username":"…","password":"…"}` | `{"access":"…","refresh":"…"}` |
| `POST /api/auth/token/refresh/` | `{"refresh":"…"}` | `{"access":"…"}` |
| `GET /api/auth/me/` | `Authorization: Bearer <access>` | `{"id":1,"username":"…","email":"…"}` |

Health vérifie que le processus Django sert l’API. La sonde publique `GET /api/ready/` effectue `SELECT 1` et renvoie `{"status":"ready"}` ou 503 avec `{"code":"database_unavailable"}` et `Retry-After: 10`. Elle ne contrôle ni les migrations ni le fournisseur IA. Les jetons d’accès durent 15 minutes. Les jetons de renouvellement durent 24 heures, et le renouvellement conserve le jeton d’origine et son échéance. `/api/auth/me/` permet d’identifier le compte connecté.

## Exploration et exploitation

Ouvrir [Swagger en local](http://127.0.0.1:8001/api/docs/) ou télécharger [OpenAPI JSON](http://127.0.0.1:8001/api/schema/). Hors debug, se connecter via une session administrateur. Les ressources Swagger sont servies localement. Les actions dans Swagger utilisent la base courante. Ne saisir qu’un jeton de test. Les erreurs de validation conservent les noms des champs. Les erreurs de routage et de serveur sous `/api/` ont un corps JSON sans trace interne.

La tâche interne `GET /api/internal/purge/` est réservée au planificateur avec son propre Bearer. Elle renvoie 404 si le secret est absent ou incorrect et 200 après nettoyage. Elle est exclue du schéma interactif. Voir la [politique de conservation](security.md).

## Extensions V4

Ces routes sont disponibles après migration du backend V4. Le JWT d’accès est obligatoire sauf pour la révocation qui exige le jeton à invalider. Les ressources privées sont filtrées par propriétaire. Le serveur refuse tout identifiant de propriétaire dans la saisie du sommeil.

| Méthode et chemin | Données et réponse |
| --- | --- |
| `POST /api/auth/logout/` | Corps avec le seul champ `refresh`. Révocation idempotente du jeton valide, 204. |
| `GET /api/preferences/` | Renvoie la langue du compte, français par défaut. |
| `PATCH /api/preferences/` | `{"language":"ar"}` avec `fr`, `en` ou `ar`. Renvoie le choix enregistré. |
| `GET /api/sleep/?days=7&end=2026-12-22` | Période de 7, 30 ou 90 jours, fin incluse. Par défaut 7 jours jusqu’au jour UTC courant. |
| `PUT /api/sleep/{day}/` | Crée une nuit (201) ou remplace celle du compte (200). Pour une création seule, utiliser `If-None-Match: *`. Le statut 412 indique que la nuit existe déjà. |
| `DELETE /api/sleep/{day}/` | 204 ou 404 si absente pour ce compte. |
| `PUT /api/workouts/exercises/{id}/favorite/` | Corps vide JSON. Le serveur renvoie `{"is_favorite":true}`. |
| `DELETE /api/workouts/exercises/{id}/favorite/` | Retire le favori du compte, 204. |
| `GET /api/ai/status/` | Fournisseur et quota. Désactivé, le serveur renvoie `{"configured":false,"provider":null,"remaining":0}`. |
| `GET, POST /api/ai/conversations/` | Liste ou création d’un fil. |
| `DELETE /api/ai/conversations/{id}/` | Suppression du fil et de ses messages. |
| `GET, POST /api/ai/conversations/{id}/messages/` | Lecture ou envoi avec consentement et contexte sportif optionnel. |
| `GET /api/ai/jobs/{request_id}/` | JWT du propriétaire. 202 en attente ou en calcul, 200 lorsque le traitement est terminé. Accès étranger 404. |
| `GET /api/ai/vision/sample/` | JPEG public de démonstration pour Gemini local uniquement. |
| `GET, POST /api/ai/vision/` | Historique ou analyse d’un JPEG après consentement. |
| `DELETE /api/ai/vision/{id}/` | Suppression de l’analyse. |
| `POST /api/ai/vision/{id}/confirm/` | Confirmation atomique des lignes corrigées, 201. Une seconde confirmation renvoie 409. |
| `GET /api/ai/programs/` | Liste personnelle des programmes et de leurs séances datées, avec état de la séance réelle si elle existe. |
| `POST /api/ai/programs/` | `{"confirm":true,"message":42,"dates":["2027-01-15"]}` pour une proposition d’une séance. Création 201, doublon ou plafond de 100 plans 409. |
| `DELETE /api/ai/programs/{id}/` | 204. Les séances réellement ouvertes sont conservées. |
| `POST /api/ai/sessions/{id}/start/` | `{"confirm":true}` avec l’identifiant planifié. Retourne `id` et `status` de l’entraînement créé (201) ou déjà associé (200). |

Chaque date correspond à une séance de la réponse validée, dans l’ordre strict, entre aujourd’hui UTC et J+365 inclus. La création verrouille le message et le compte. La suppression du fil détache le programme enregistré. Le démarrage ne valide aucune série. Les identifiants privés étrangers renvoient 404.

Le [mode privé du Mac](agent-prive.md) exige `request_id` au format UUID, `consent: true` et `private_mac: true` pour les messages et les photos. Le statut du compte pilote contient `private_mac: true`, `configured` et le solde réel. En cas de 202, consulter uniquement la tâche indiquée, avec le même JWT. Les états intermédiaires sont `queued` et `running`. Au terme du traitement, le corps contient les messages, une analyse ou `{"state":"failed","error":504,"request_id":"…"}`. Un nouvel envoi strictement identique pendant la conservation du reçu retrouve la même tâche ou renvoie directement le résultat en 201. Changer la demande sous le même UUID provoque un conflit. Une panne réseau conserve l’identifiant. Une nouvelle tentative après échec terminal reçoit un nouvel identifiant. L’application ne conserve aucune clé machine.

Les opérations IA de création acceptent un `request_id` UUID pour une nouvelle tentative. La confirmation Vision accepte une `date` de journal UTC. Voir le [contrat et le comportement en cas de coupure](ai.md#contrat-http).

Le mode local `gemini` accepte uniquement les [questions et photo de démonstration avec consentement Google](ai.md#contrat-de-démonstration). Pour Ollama, ajouter le consentement `local_inference: true` au [contrat local](ai.md#ollama-local). Pour `gemini_paid`, voir le [contrat personnel](ai.md#gemini-personnel). Voir les [schémas, limites, pagination et erreurs IA](ai.md#contrat-http) et les [champs des guides sportifs](fitness-v4.md#api-et-migration). Le journal expose en lecture seule la provenance `source_reference` des aliments. Le préfixe `ai:` désigne une estimation.

### Exemple de nuit déclarée

Pour la date locale de réveil au format `YYYY-MM-DD`, envoyer les heures locales sur 24 h, la qualité de 1 à 5, le nombre de réveils de 0 à 100 et éventuellement une note de 1 000 caractères maximum.

```json
{"bedtime":"23:15","wake_time":"07:00","quality":4,"awakenings":1,"notes":"Lecture avant le coucher"}
```

La réponse ajoute `date` et `duration_minutes` (465 ici). Les heures identiques sont refusées. La durée est l’intervalle sur l’horloge, avec passage éventuel de minuit. Elle ignore la durée des réveils et les changements d’heure. La liste fournit `entries`, `nights`, `average_minutes`, `average_quality` et le total `awakenings`. Les deux moyennes et le total valent `null` si aucune nuit n’a été saisie. Les jours absents sont exclus du calcul.

### Inscription et profil personnel

- `POST /api/auth/register/` est public. Le corps comporte `username`, `email`, `password`, `password_confirm` et, au choix, `first_name` et `last_name`. Django valide le mot de passe avec les attributs du compte et conserve les espaces du secret. Le nom d’utilisateur et l’e-mail doivent être disponibles, y compris avec une casse différente. La réponse `201` contient l’identité publique du nouveau compte. La connexion utilise ensuite le nom d’utilisateur.
- `GET /api/profile/` et `PATCH /api/profile/` exigent un JWT. La réponse contient `first_name`, `last_name`, `email`, `fitness_goal` et `activity_level`. Une modification accepte un sous-ensemble non vide de ces champs. Les identifiants de propriétaire et champs inconnus sont rejetés. Les données proviennent exclusivement de l’utilisateur authentifié.
- La motivation accepte `general_fitness`, `weight_loss`, `muscle_gain` ou `maintenance`. Le niveau accepte `beginner`, `intermediate` ou `advanced`. Les valeurs par défaut sont `general_fitness` et `beginner`. Pour un compte ancien, la première lecture utilise ces valeurs sans écrire en base. Le premier PATCH valide crée le profil associé.
- Les objectifs chiffrés, pesées et statistiques restent accessibles via les services Progress, Nutrition et Workouts. Voir [la migration et les parcours de validation](auth-integration.md).

### Erreurs

| HTTP | Signification | Format JSON courant |
| --- | --- | --- |
| `400` | Champ obligatoire absent ou corps invalide | `{"username":["…"]}`, `{"refresh":["…"]}` ou `{"detail":"…"}` |
| `401` | Identifiants refusés, jeton requis, invalide, expiré ou de mauvais type | `{"detail":"…"}`, avec `code` et parfois `messages` pour les erreurs JWT |
| `403` | Authentification réussie mais permission insuffisante, ou échec CSRF avec une session Django | `{"detail":"…"}` |
| `405` | Méthode indisponible sur la route | `{"detail":"…"}` avec l’en-tête `Allow` |

Une réponse `401` JWT inclut `WWW-Authenticate: Bearer realm="api"`. Un client peut utiliser `status`, `code` et les clés de champs pour distinguer les erreurs. Les textes de `detail` sont destinés à l’affichage.

## Fitness & workouts

Toutes les routes ci-dessous exigent `Authorization: Bearer <access>` et acceptent les requêtes JSON. Les séances et séries ne sont visibles que par leur propriétaire; un identifiant appartenant à un autre compte répond `404`. Le catalogue d’exercices est partagé et en lecture seule via l’API.

| Méthode et route | Résultat |
| --- | --- |
| `GET /api/workouts/exercises/?search=...&muscle_group=...` | Catalogue, recherche partielle insensible à la casse sur le nom et filtre exact (insensible à la casse) par groupe musculaire |
| `GET /api/workouts/exercises/{id}/` | Détail d’un exercice, ou `404` |
| `GET /api/workouts/sessions/?status=in_progress` | Historique du compte connecté, 20 par page (`count`, `next`, `previous`, `results`), ordre `started_at` puis `id` décroissant. `status` est facultatif (`in_progress` ou `completed`). |
| `POST /api/workouts/sessions/` | Crée une séance (`title`, `notes` facultatif); le compte et l’heure de début sont imposés par le serveur. Réponse `201`. |
| `GET /api/workouts/sessions/{id}/` | Séance et séries ordonnées par `set_number`, puis `id` |
| `PATCH /api/workouts/sessions/{id}/` | Modifie `title` et `notes`; `status: "completed"` clôt la séance automatiquement à l’heure UTC du serveur. Réponse `200`. |
| `DELETE /api/workouts/sessions/{id}/` | Supprime la séance et ses séries; réponse `204` |
| `POST /api/workouts/sessions/{id}/sets/` | Ajoute une série avec `exercise`, `set_number` et au moins `reps` ou `duration_seconds`; `weight_kg` est facultatif. Réponse `201`. |
| `PATCH /api/workouts/sets/{id}/` | Modifie `exercise`, `set_number`, `reps`, `weight_kg` ou `duration_seconds`; réponse `200` |
| `DELETE /api/workouts/sets/{id}/` | Supprime une série; réponse `204` |
| `GET /api/workouts/summary/?period=week` | Statistiques de la semaine ISO courante en UTC, fondées sur `ended_at` |

Dans les réponses de séance, `id`, `started_at`, `ended_at`, `created_at`, `updated_at`, `duration_minutes` et `sets` sont en lecture seule. `user`, `user_id` et les dates gérées par le serveur sont rejetés si le client les envoie. Les séries exposent `id`, `exercise_name` et `created_at` en lecture seule. Une séance terminée et ses séries sont immuables; la séance complète peut néanmoins être supprimée. Une séance en cours doit avoir `ended_at: null`; une séance terminée a un `ended_at` non antérieur à `started_at`. Les répétitions, poids et durées ne peuvent pas être négatifs; une série doit renseigner répétitions ou durée. Le numéro d’une série est unique par exercice et séance.

Le résumé a la forme `{"period":"week","week_start":"YYYY-MM-DD","week_end_exclusive":"YYYY-MM-DD","completed_sessions":0,"total_duration_minutes":0,"last_session":null}`. Les séances sont attribuées à la semaine selon leur date de fin UTC. Le total additionne les durées exactes des séances puis arrondit le nombre total de minutes à la minute la plus proche (30 secondes arrondies vers le haut). `last_session` contient `id`, `title`, `ended_at` pour la dernière séance de la période ou `null`. Le lundi est inclus et le lundi suivant exclu. Les autres valeurs de `period` répondent `400`.

Les réponses de validation sont `400`, l’absence ou l’invalidité de JWT donne `401`, les objets absents ou appartenant à un autre compte donnent `404`. Les écritures réussies répondent `200` (PATCH), `201` (POST) ou `204` (DELETE).

Le catalogue se peuple sans écraser les valeurs existantes et complète les traductions manquantes avec `python manage.py seed_exercises`. L’administration Django permet ensuite de maintenir les exercices. Les routes client n’autorisent aucune modification du catalogue.

Pour une base ayant enregistré la version préliminaire de `workouts.0001_initial`, la migration `0002_workoutset_unique_number` adapte les anciennes colonnes et contraintes dans une transaction. Les identifiants, relations, heures de séance et mesures restent conservés. Les horodatages manquants sont initialisés à partir du début ou de la fin de séance, ou de l’heure de migration pour les exercices. Une donnée incompatible avec les contraintes actuelles interrompt la migration afin de permettre sa correction sans perte de lignes.

Le service mobile `src/services/workoutService.js` utilise le client Axios commun `api` pour toutes les routes. L’onglet Entraînements ouvre un navigateur React Navigation avec l’historique paginé, le catalogue, la création et le détail. Les données de session sont enregistrées dans PostgreSQL par Django; aucune séance n’est gardée uniquement en mémoire côté application.

## Connexion Expo

Depuis la racine, lancez `npm ci`, copiez `.env.example` en `.env.local` et renseignez `EXPO_PUBLIC_API_URL`. Cette valeur est intégrée au bundle Expo. [Variables d’environnement Expo](https://docs.expo.dev/guides/environment-variables/)

Pour Expo Web sur macOS, lancez `./scripts/start-dev.sh` depuis la racine. Le script vérifie Docker, les dépendances et les migrations, puis utilise une API locale sur le port 8001 et Metro sur le port 8081. Il peut choisir un port API libre entre 8002 et 8010, ou utiliser le port indiqué par `FITLIFE_API_PORT`. La variable Expo est définie pour le processus lancé. L'arrêt avec Ctrl+C libère les serveurs démarrés par le script et PostgreSQL conserve ses données.

| Cible | Exemple d’URL |
| --- | --- |
| Simulateur iOS | `http://127.0.0.1:8001/api/` |
| Émulateur Android Studio | `http://10.0.2.2:8001/api/` |
| Téléphone sur le même Wi-Fi | `http://<IP_WIFI_DU_MAC>:8001/api/` |
| Application distribuée | `https://api.fitlife.example/api/`, avec l’hôte déployé |

Sur macOS, repérez l’interface Wi-Fi avec `networksetup -listallhardwareports`, puis lisez son adresse avec `ipconfig getifaddr en0` si l’interface est `en0`. Ajoutez cette adresse à `ALLOWED_HOSTS` dans `backend/.env`, lancez Django sur `0.0.0.0:8001` et utilisez la même IP dans `.env.local`. Si le port est occupé, utilisez le même port libre pour Django et dans `EXPO_PUBLIC_API_URL`. Depuis le téléphone, testez `/api/health/` avant de lancer Expo Go.

Lancez `npx expo start` et rechargez l’application après une modification de l’URL. Si le téléphone ne peut pas joindre l’API, ouvrez le chemin `/api/health/` dans son navigateur pour vérifier le réseau et `ALLOWED_HOSTS`. Si une build native refuse le HTTP local, utilisez un endpoint HTTPS de développement. La version distribuée exige HTTPS. Un éventuel déploiement web doit servir l’API sous la même origine ou configurer CORS pour son origine.

### Interface du client partagé

Importez depuis `src/services/api.js`.

- `await login({ username, password })` ouvre la session et persiste le jeton de renouvellement avec Expo SecureStore sur Android et iOS. Le jeton d’accès reste en mémoire. Sur le web, la session reste en mémoire jusqu’au rechargement. [Expo SecureStore pour le SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)
- `const { data } = await api.get('auth/me/')` appelle une route protégée. Au redémarrage, ce premier appel peut renouveler la session depuis SecureStore.
- `const { data } = await publicApi.get('health/')` appelle une route publique. Fournissez un chemin relatif à l’URL de base, sans barre oblique initiale ni préfixe `api/`.
- `await clearSession()` efface la session locale. Cette opération laisse les jetons déjà délivrés expirer côté serveur.
- `const unsubscribe = onSessionExpired(handler)` permet de revenir à l'écran de connexion quand le serveur refuse le jeton de renouvellement. Appelez `unsubscribe()` au démontage de l’abonnement.

Au démarrage, `AuthContext` attend `hasSession()`. Si une session est présente, il charge `auth/me/` puis `profile/` avant de monter les six onglets protégés. Le formulaire de connexion utilise `login` avec un compte Django existant. Le bouton Déconnexion appelle `clearSession({ revoke: true })` pour demander aussi la révocation au serveur. Hors ligne, le jeton distant peut rester valide jusqu’à son expiration. Une session web vit en mémoire, donc un rechargement complet demande une nouvelle connexion. Sur Android et iOS, le refresh token est restauré depuis SecureStore.

Le délai par défaut est de 10 secondes. Le délai client de génération est de 100 secondes pour Ollama et de 35 secondes pour les autres fournisseurs. Les appels distants sont désactivés pour la diffusion prévue. Le client partage un seul renouvellement entre les requêtes concurrentes et rejoue chaque requête au plus une fois après un `401`. Une erreur réseau lors du renouvellement conserve la session pour un prochain essai. Les erreurs du client exposent `code`, `status`, `message` et `data`. Utilisez `session_expired` pour demander une reconnexion, `storage_error` pour signaler un échec de SecureStore, `network_error` ou `timeout` pour permettre une nouvelle tentative, et `http_error` pour traiter les réponses de validation ou de permission. Évitez de consigner les identifiants et les en-têtes d’authentification.

Vérifications depuis la racine.

```bash
node --experimental-test-module-mocks --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/*.test.mjs
npx expo lint
npx tsc --noEmit
```

## Nutrition

Toutes ces routes utilisent le JWT d’accès. Le client mobile appelle les chemins relatifs à `EXPO_PUBLIC_API_URL`.

Le catalogue initial facultatif se peuple depuis `backend/` avec `python manage.py seed_reference_foods`. Les valeurs correspondent à 100 g de portion comestible, à partir des fiches USDA Standard Reference. Les aliments existants sont préservés. Les nouvelles fiches proviennent du [fichier CSV FoodData Central SR Legacy, avril 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). Chaque entrée du fichier `backend/nutrition/data/reference_foods.json` porte son identifiant FDC. Les codes USDA 1008, 1003, 1005 et 1004 correspondent respectivement aux kcal, protéines, glucides et lipides. Les quatre références du catalogue historique sont détaillées ci-dessous.

- Pomme crue avec peau, NDB 09003. [Rapport USDA](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR27/reports/sr27fg09.pdf#page=60)
- Banane crue, NDB 09040. [Rapport USDA](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR27/reports/sr27fg09.pdf#page=146)
- Œuf dur entier, NDB 01129. [Rapport USDA](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR/SR28/reports/sr28fg01.pdf#page=384)
- Riz blanc à grain long enrichi, cuit, NDB 20045. [Rapport USDA](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg20.pdf#page=325)

| Méthode et route | Résultat |
| --- | --- |
| `GET /api/nutrition/foods/?search=...` | Liste triée par nom, filtrable sur une partie du nom ou du libellé français sans distinction de casse |
| `GET /api/nutrition/foods/{id}/` | Détail de l’aliment, ou `404` |
| `GET /api/nutrition/entries/?date=YYYY-MM-DD` | Repas du compte connecté pour le jour indiqué, ou tous ses repas si le paramètre est omis |
| `POST /api/nutrition/entries/` | Crée un repas et le renvoie avec le statut `201` |
| `GET /api/nutrition/entries/{id}/` | Repas et valeurs calculées, ou `404` |
| `PATCH /api/nutrition/entries/{id}/` et `DELETE /api/nutrition/entries/{id}/` | Modification `200` ou suppression `204`. Les repas d’un autre compte renvoient `404`. |
| `GET /api/nutrition/summary/?date=YYYY-MM-DD` | `date`, `entries_count` et `totals`. Sans date, utilise le jour courant. |

Pour créer un repas, envoyez `food`, `meal_type` parmi `breakfast`, `lunch`, `dinner` et `snack`, puis `quantity_grams` de `0.01` à `100000.00`. `consumed_at` accepte un horodatage ISO 8601. Il prend l’heure courante à la création si omis. Le journal et le résumé utilisent le fuseau Django, configuré en UTC, avec une borne basse incluse et une borne haute exclue. Une date impossible renvoie `400`.

Pour les clients issus de `main`, le contrat V2 ci-dessous remplace les chaînes de caractères des macros calculées. Les applications peuvent additionner les calories des repas directement. Le format des quantités et des fiches alimentaires reste inchangé. Voir aussi la [jonction des migrations Nutrition](../backend/README.md).

Les quantités et les valeurs pour 100 g sont des chaînes JSON à deux décimales, comme `"150.00"`. Les champs calculés `calories`, `protein`, `carbs` et `fat` sont des **nombres JSON**, comme `180.0`, dans les repas et sous `totals`. Le backend calcule ces valeurs avec `Decimal`, arrondit chaque repas à deux décimales au demi supérieur, puis additionne les valeurs arrondies. Un jour vide retourne zéro repas et quatre totaux numériques à zéro. [Documentation DRF sur les décimaux](https://www.django-rest-framework.org/api-guide/fields/#decimalfield)

Expo Go peut ouvrir le projet via le manifeste de Metro. L’émulateur iOS exige une installation Xcode avec un runtime de simulateur. Si `xcrun simctl` ne trouve pas Xcode alors que l’application est installée au chemin standard, vous pouvez vérifier les runtimes depuis le terminal avec `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcrun simctl list runtimes`. [Simulateur iOS avec Expo](https://docs.expo.dev/workflow/ios-simulator/)

## Tableau de bord et objectifs

`/api/progress/goals/` représente l’unique objectif personnel du compte associé au JWT d’accès. L’API exige un en-tête `Authorization: Bearer <access>` et renvoie `401` si le jeton est absent ou invalide. Elle utilise le compte authentifié et rejette les identifiants de compte et autres champs non modifiables dans le corps JSON.

| Méthode et route | Résultat |
| --- | --- |
| `GET /api/progress/goals/` | `200` avec l’objectif enregistré ou `{"goal":null}` si le compte n’en a jamais défini. |
| `PUT /api/progress/goals/` | Les deux valeurs sont obligatoires. Renvoie `201` à la création ou `200` après le remplacement des valeurs. |
| `PATCH /api/progress/goals/` | Met à jour un ou les deux champs et renvoie `200`. Sans objectif existant, renvoie `404` avec un champ `detail`. |

Envoyez des entiers JSON. `daily_calorie_target` accepte de 500 à 10 000 kcal par jour et `weekly_workout_target` de 0 à 21 séances par semaine, bornes incluses. Une valeur hors limites, `null`, une fraction, un booléen ou une chaîne numérique déclenche un `400`. Un `PATCH` vide renvoie également `400`.

Exemple de corps pour `PUT`.

```json
{
  "daily_calorie_target": 2200,
  "weekly_workout_target": 4
}
```

Exemple de réponse pour un objectif enregistré.

```json
{
  "goal": {
    "id": 1,
    "daily_calorie_target": 2200,
    "weekly_workout_target": 4,
    "created_at": "2026-12-16T12:00:00Z",
    "updated_at": "2026-12-16T12:00:00Z"
  }
}
```

La migration `progress.0001_personal_goals` crée `progress_personal_goal` avec une relation unique vers le compte et des contraintes PostgreSQL sur les deux bornes. Le nom de table permet de conserver une éventuelle ancienne table locale `progress_goal`.

Dans Expo, le tableau de bord combine `getGoals()` avec le résumé quotidien Nutrition. Le formulaire appelle `saveGoals(payload)` via le client partagé. La progression utilise les résumés Nutrition des sept derniers jours UTC. Un jour sans repas enregistré apparaît avec un tiret dans le graphique. Les statistiques sportives sont accessibles dans l'onglet Entraînements.

Les tests du Dashboard utilisent la simulation de modules de `node:test`.

```bash
node --experimental-test-module-mocks --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/dashboard.test.mjs
```

## Responsabilités de l’équipe

| Membre | Intégration |
| --- | --- |
| 1 · Authentification et profil | Inscription, connexion, session partagée et profil personnel. |
| 2 · Fitness | Appeler ses routes d’exercices et de séances via `api`. Vérifier côté serveur l’appartenance des séances et de l’historique à l’utilisateur. |
| 3 · Nutrition | Appeler ses routes via `api`. Vérifier côté serveur l’accès aux repas et données nutritionnelles de l’utilisateur. |
| 4 · Tableau de bord | Appeler ses routes de statistiques et d’objectifs via `api` et traiter les états de disponibilité dans ses écrans. |
| 5 · Backend et intégration | Maintenir les contrats communs, la configuration PostgreSQL et Django, le client HTTP et les tests partagés. |

## Extensions FitLife V2

Le client envoie le JWT dans `Authorization: Bearer <access>`. Les nouvelles routes de suivi et d’historique sportif exigent ce mécanisme. Les routes Nutrition conservent les permissions DRF du journal. Les lectures et les écritures personnelles sont limitées au compte authentifié. Une ressource privée d’un autre compte renvoie `404`.

| Méthode et chemin sous `/api/` | Comportement |
| --- | --- |
| `GET progress/analytics/?days=7` | Accepte 7, 30 ou 90 jours et une fin `end=YYYY-MM-DD` incluse, au plus tard aujourd’hui UTC. Renvoie `daily`, `totals`, `previous`, `milestones`, `period` et le prénom du compte si renseigné. |
| `daily`, `totals`, `previous` | Séries, répétitions, durée des séries en secondes, volume en kg (charge × répétitions), eau, sommeil et poids. Les moyennes portent sur les jours renseignés. Les mesures absentes restent nulles. Les badges sont évalués à la date courante. |
| `GET`, `PATCH progress/targets/` | Champs facultatifs `daily_water_target_ml` (150 à 10 000) et `target_weight_kg` (1 à 500, deux décimales). La valeur JSON `null` retire une cible. |
| `GET progress/water/?date=AAAA-MM-JJ` | Liste des prises du jour demandé, aujourd’hui par défaut. |
| `POST progress/water/` | Enregistre `date` et `amount_ml` (1 à 5 000). |
| `GET progress/weight/?days=90` | Mesures des 7, 30 ou 90 derniers jours, de la plus récente à la plus ancienne. |
| `POST progress/weight/` | Enregistre `date` et `weight_kg` (1 à 500, deux décimales). Une seule mesure par jour et par compte. |
| `GET`, `PUT`, `PATCH`, `DELETE progress/water/{id}/` ou `progress/weight/{id}/` | Consultation, remplacement, modification ou suppression. Les dates futures sont refusées en écriture. |
| `GET nutrition/foods/recent/` | Les huit derniers aliments distincts du journal. |
| `GET nutrition/foods/favorites/` | Liste personnelle des favoris. |
| `PUT`, `DELETE nutrition/foods/{id}/favorite/` | Ajout et retrait idempotents. Envoyer un objet vide pour le PUT. |
| `GET workouts/exercises/{id}/history/` | Les 30 dernières séances terminées pour cet exercice, avec séries, répétitions, charge maximale et volume calculable. |

Le catalogue sportif accepte aussi `equipment` et regroupe biceps et triceps avec `muscle_group=Arms`. Les deux catalogues cherchent dans les noms anglais et français. Les représentations ajoutent `display_name_fr`, `description_fr` pour les exercices et `source_reference` pour les aliments. Le journal et les séries ajoutent `food_name_fr` et `exercise_name_fr`.

Les journées statistiques sont en UTC. Chaque ligne donne la date, les calories, les trois macros en grammes, le nombre de repas, les séances terminées, la durée en secondes et le volume d’eau en ml. Les calories sont nulles en JSON (`null`) si aucun repas n’a été saisi. Une saisie de zéro kcal entre dans la moyenne. La période précédente est adjacente et de même longueur. Une journée active comporte au moins un repas, une séance terminée ou une prise d’eau. Les objectifs sportifs utilisent la semaine ISO et les séances sont affectées à la date de fin.

## FitLife V3

Les quatre opérations exigent `Authorization: Bearer <access>`. Django détermine le propriétaire à partir du JWT. Un jeton absent ou expiré entraîne un code `401`. Une entrée invalide entraîne un code `400`. Voir aussi [le guide mobile et les licences des données](fitlife-v3.md).

### Rappels

`GET /api/profile/reminders/` renvoie les préférences enregistrées du compte, triées par type. Une liste vide signifie que le client doit présenter ses huit rappels désactivés.

`PUT /api/profile/reminders/` remplace un seul rappel, le crée au besoin et renvoie la liste actualisée avec le statut `200`.

```json
{"kind":"water","enabled":true,"local_time":"09:15","weekdays":[1,3,7]}
```

- `kind` accepte `water`, `workout`, `breakfast`, `lunch`, `dinner`, `weight`, `goals` ou `bedtime`.
- `enabled` est un booléen. Pour désactiver un rappel, envoyer les quatre champs avec `enabled` à `false`.
- `local_time` indique l’heure locale au format 24 h `HH:mm`. `weekdays` contient de un à sept entiers distincts, du lundi (1) au dimanche (7).
- Le téléphone applique son fuseau horaire. Les permissions et les identifiants des notifications restent locaux.

### Scanner alimentaire

`GET /api/nutrition/scans/` renvoie les 50 dernières fiches du compte par ordre décroissant de lecture, avec une seule fiche par code.

`POST /api/nutrition/scans/` recherche ou retrouve un produit et met à jour son rang dans l’historique. Conserver les zéros initiaux du code en utilisant une chaîne de 8, 12, 13 ou 14 chiffres. Les codes entièrement nuls sont refusés.

```json
{"barcode":"3017620422003"}
```

La réponse `200` contient `barcode`, `name`, `brand`, `image`, `nutriscore`, `source` (`off`, `manual` ou `off+manual`), `scanned_at`, `favorite` et `food`. Les valeurs par 100 g sont des chaînes décimales ou `null`. Les calories sont exprimées en kcal, les autres valeurs en grammes. Une valeur nulle au sens JSON est inconnue. La chaîne `"0.00"` indique un zéro mesuré.

Lorsque le nom, les calories, les protéines, les glucides ou les lipides manquent, `food` vaut `null`. Pour compléter le produit ou saisir une étiquette sans recherche externe, envoyer au même endpoint un objet `manual`. Exemple de format de saisie personnelle à adapter aux valeurs de l’étiquette réelle.

```json
{
  "barcode": "12345678",
  "manual": {
    "name": "Produit de démonstration",
    "calories": "110",
    "protein": "3",
    "carbs": "20",
    "fat": "2"
  }
}
```

Le nom et la marque facultative ont une limite de 120 caractères chacun. Les valeurs acceptent deux décimales, de 0 à 1 000 kcal ou de 0 à 100 g. Omettre les champs facultatifs `sugars`, `fiber` et `salt` lorsqu’ils sont inconnus. La saisie personnelle reste privée. Une fiche complète est conservée pour préserver les calculs des repas déjà enregistrés.

Utiliser l’identifiant `food` avec `POST /api/nutrition/entries/` et `PUT` ou `DELETE /api/nutrition/foods/{id}/favorite/`. Le scan seul ne crée aucun repas.

| Statut de la recherche | Comportement du client |
| --- | --- |
| `404` | Vérifier le code ou saisir l’étiquette |
| `429` | Attendre le délai `Retry-After` ou saisir l’étiquette |
| `503` | Service indisponible ou réponse inexploitable. Réessayer plus tard ou saisir l’étiquette |
