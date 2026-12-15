# Contrat API commun FitLife

Utilisez `Accept: application/json` et envoyez les corps de requête avec `Content-Type: application/json`. Les chemins ci-dessous incluent leur barre oblique finale.

| Endpoint | Corps JSON ou en-tête | Réponse `200` |
| --- | --- | --- |
| `GET /api/health/` | Public | `{"status":"success","application":"FitLife","service":"Backend API","message":"FitLife API is running"}` |
| `POST /api/auth/token/` | `{"username":"…","password":"…"}` | `{"access":"…","refresh":"…"}` |
| `POST /api/auth/token/refresh/` | `{"refresh":"…"}` | `{"access":"…"}` |
| `GET /api/auth/me/` | `Authorization: Bearer <access>` | `{"id":1,"username":"…","email":"…"}` |

Health vérifie que le processus Django sert l’API. L’état de PostgreSQL est indiqué par le healthcheck Compose. Les jetons d’accès durent 15 minutes. Les jetons de renouvellement durent 24 heures, et le renouvellement conserve le jeton d’origine et son échéance. `/api/auth/me/` permet d’identifier le compte connecté. Le profil métier reste géré par le membre 1.

| HTTP | Signification | Format JSON courant |
| --- | --- | --- |
| `400` | Champ obligatoire absent ou corps invalide | `{"username":["…"]}`, `{"refresh":["…"]}` ou `{"detail":"…"}` |
| `401` | Identifiants refusés, jeton requis, invalide, expiré ou de mauvais type | `{"detail":"…"}`, avec `code` et parfois `messages` pour les erreurs JWT |
| `403` | Authentification réussie mais permission insuffisante, ou échec CSRF avec une session Django | `{"detail":"…"}` |
| `405` | Méthode indisponible sur la route | `{"detail":"…"}` avec l’en-tête `Allow` |

Une réponse `401` JWT inclut `WWW-Authenticate: Bearer realm="api"`. Un client peut utiliser `status`, `code` et les clés de champs pour distinguer les erreurs. Les textes de `detail` sont destinés à l’affichage.

## Connexion Expo

Depuis la racine, lancez `npm ci`, copiez `.env.example` en `.env.local` et renseignez `EXPO_PUBLIC_API_URL`. Cette valeur est intégrée au bundle Expo. [Variables d’environnement Expo](https://docs.expo.dev/guides/environment-variables/)

| Cible | Exemple d’URL |
| --- | --- |
| Simulateur iOS | `http://127.0.0.1:8000/api/` |
| Émulateur Android Studio | `http://10.0.2.2:8000/api/` |
| Téléphone sur le même Wi-Fi | `http://192.168.1.20:8000/api/`, avec l’IP réelle et Django accessible sur le réseau |
| Application distribuée | `https://api.fitlife.example/api/`, avec l’hôte déployé |

Lancez `npx expo start` et rechargez l’application après une modification de l’URL. Si le téléphone ne peut pas joindre l’API, ouvrez le chemin `/api/health/` dans son navigateur pour vérifier le réseau et `ALLOWED_HOSTS`. Si une build native refuse le HTTP local, utilisez un endpoint HTTPS de développement. La version distribuée exige HTTPS. Un éventuel déploiement web doit servir l’API sous la même origine ou configurer CORS pour son origine.

### Interface du client partagé

Importez depuis `src/services/api.js`.

- `await login({ username, password })` ouvre la session et persiste le jeton de renouvellement avec Expo SecureStore sur Android et iOS. Le jeton d’accès reste en mémoire. Sur le web, la session reste en mémoire jusqu’au rechargement. [Expo SecureStore pour le SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)
- `const { data } = await api.get('auth/me/')` appelle une route protégée. Au redémarrage, ce premier appel peut renouveler la session depuis SecureStore.
- `const { data } = await publicApi.get('health/')` appelle une route publique. Fournissez un chemin relatif à l’URL de base, sans barre oblique initiale ni préfixe `api/`.
- `await clearSession()` efface la session locale. Cette opération laisse les jetons déjà délivrés expirer côté serveur.
- `const unsubscribe = onSessionExpired(handler)` permet au membre 1 de mettre à jour son état d’authentification quand le serveur refuse le jeton de renouvellement. Appelez `unsubscribe()` au démontage de l’abonnement.

Les requêtes expirent après 10 secondes. Le client partage un seul renouvellement entre les requêtes concurrentes et rejoue chaque requête au plus une fois après un `401`. Une erreur réseau lors du renouvellement conserve la session pour un prochain essai. Les erreurs du client exposent `code`, `status`, `message` et `data`. Utilisez `session_expired` pour demander une reconnexion, `storage_error` pour signaler un échec de SecureStore, `network_error` ou `timeout` pour permettre une nouvelle tentative, et `http_error` pour traiter les réponses de validation ou de permission. Évitez de consigner les identifiants et les en-têtes d’authentification.

Vérifications depuis la racine.

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/apiClient.test.mjs
npx expo lint
npx tsc --noEmit
```

## Responsabilités de l’équipe

| Membre | Intégration |
| --- | --- |
| 1 · Authentification et profil | Relier `login`, `clearSession`, `onSessionExpired` et `auth/me/` à ses écrans et à son état de session. Définir ses routes d’inscription et de profil. |
| 2 · Fitness | Appeler ses routes d’exercices et de séances via `api`. Vérifier côté serveur l’appartenance des séances et de l’historique à l’utilisateur. |
| 3 · Nutrition | Appeler ses routes via `api`. Vérifier côté serveur l’accès aux repas et données nutritionnelles de l’utilisateur. |
| 4 · Tableau de bord | Appeler ses routes de statistiques et d’objectifs via `api` et traiter les états de disponibilité dans ses écrans. |
| 5 · Backend et intégration | Maintenir les contrats communs, la configuration PostgreSQL et Django, le client HTTP et les tests partagés. |
