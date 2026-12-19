# FitLife V2 · Comptes et profils

## Origine du code

La branche `feature/final-auth-integration` part de `develop` à `0d2f667` (PR #27). La [PR #28](https://github.com/admoujta/fitlife-fitness-nutrition/pull/28) de mouaddaryf-web ciblait `main` et avait douze commits de retard sur `develop` au moment de la comparaison. Son unique commit [084a84a](https://github.com/admoujta/fitlife-fitness-nutrition/commit/084a84a697b38d9ed624b789111839bb3f921639) a été repris par `git cherry-pick -x` dans `55c3634`, avec son auteur. Le membre 1 a livré l’application Accounts, ses tests, l’inscription, la connexion, le profil, le contexte et la séparation des parcours public et privé.

Les trois conflits ont été résolus en conservant le thème global et le fournisseur de session dans `App.js`, les cinq onglets et leur barre flottante dans `AppNavigator.js`, puis le formulaire Django et les messages de connexion dans `LoginScreen.js`. La PR #28 reste indépendante.

## Parcours et session

Les routes Expo Router se trouvent dans `src/app`. L’accueil public présente une illustration créée pour FitLife. Les formulaires, l’avatar, les cartes et les animations utilisent Manrope et le thème Midnight Neon. Depuis chaque onglet, l’avatar ouvre le profil. Une modification actualise le prénom et les initiales dans toute l’application.

`AuthContext` fournit l’identité et l’état de connexion. Le client Axios V2 reste responsable des jetons et du renouvellement partagé. Le démarrage attend la lecture du stockage, puis vérifie l’identité et le profil si une session existe. Le changement de compte démonte les écrans privés. Une erreur réseau permet de réessayer. Une session expirée renvoie à l’accueil public.

- Sur appareil, le jeton de renouvellement reste dans [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/).
- Sur le Web, les deux jetons restent en mémoire. Un rechargement complet demande une nouvelle connexion. La persistance proposée dans `localStorage` exposerait le jeton à tout script exécuté sur cette origine après un rechargement. Voir les [recommandations OWASP sur le stockage local](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage).
- L’apparence est une préférence de l’appareil. Les données personnelles et l’historique sont chargés avec le JWT du compte connecté. La déconnexion efface la session côté client. Le serveur conserve la durée de validité des jetons déjà émis.

## Migration PostgreSQL

Sur la base locale, `django_migrations` indiquait déjà `accounts.0001_initial`. La table historique `accounts_profile` comportait notamment `user_id`, `height_cm` et `weight_kg`. Elle était vide et la table `accounts_userprofile` attendue par le membre 1 était absente. Un compte Django existait avant l’intégration.

La migration originale est conservée. `0002_reconcile_profile` crée la table attendue si elle manque. Si elle existe, la migration vérifie les colonnes attendues et l’unicité de `user_id`. Elle s’arrête en cas d’incompatibilité détectée. Le retour arrière de cette opération ne supprime aucune table. Les anciennes mesures restent dans leur table. Les pesées, les objectifs chiffrés et les badges affichés proviennent des API V2. Le champ `fitness_goal` est une motivation qualitative.

Pour une autre base, contrôler l’historique et les tables avant application depuis `backend/`, avec l’environnement Python activé.

```bash
python manage.py showmigrations accounts
python manage.py shell -c "from django.db import connection; print([t for t in connection.introspection.table_names() if t.startswith('accounts_')])"
python manage.py migrate --plan
python manage.py migrate
python manage.py migrate --check
```

## Validation du 19 décembre 2026

Chrome a utilisé Expo Web sur `localhost:8081`, Django sur `127.0.0.1:8001` et PostgreSQL local. Les fiches de test ont été créées par l’API avec des adresses réservées à la validation. Les captures ne contiennent aucun identifiant du compte préexistant.

| Étapes | Résultat observé |
| --- | --- |
| 1 à 5 | Inscription 201, connexion 200, accueil personnalisé, consultation et modification du profil. Changement du prénom visible au retour. Doublons refusés en français et connexion incorrecte rejetée. |
| 6 à 9 | Objectifs de 2 180 kcal, 3 séances et 2 000 ml sauvegardés. Collation de 150 g ajoutée, 250 ml d’eau et 71,8 kg enregistrés. |
| 10 à 13 | Séance créée, squat sélectionné, séries ajoutées, modifiées et supprimées, séance clôturée. Statistiques sur 30 jours, résumé hebdomadaire et deux badges vérifiés. |
| 14 à 17 | Passage sombre/clair, déconnexion, reconnexion et vérification du profil, du poids et des objectifs persistés. |
| 18 et 19 | Second compte dans le même navigateur. Aucun prénom ou objectif du compte précédent. Avec son JWT, quatre tentatives de modification de la séance, du repas, de l’eau et du poids du premier compte renvoient 404. Un identifiant de propriétaire imposé au profil renvoie 400. |
| 20 | Jetons expirés signés par SimpleJWT injectés dans le navigateur de validation. Django a effectivement répondu 401. Un accès expiré a déclenché un renouvellement et une reprise. Après expiration du renouvellement, retour à l’accueil public sans boucle. |
| Compte historique | JWT de validation signé pour le compte existant. Identité, profil, statistiques, nutrition, séances et objectifs lisibles sans créer de profil ni modifier le mot de passe. |

Les 14 comptes temporaires créés durant les essais ont été retirés avec leurs données de validation, après vérification individuelle des identifiants et adresses. Le compte préexistant et la table historique ont été conservés.

Les [commandes de contrôle](fitlife-v2.md#contrôles-reproductibles) couvrent la compilation Python, Django, les migrations, 82 tests Django, 40 tests JavaScript, TypeScript sur les services, ESLint, Expo Doctor (20/20) et les exports Web, iOS et Android. Tous ces contrôles ont réussi. Les tests automatiques du dépôt sont complétés par des parcours Chrome locaux.

Les exports ne valident pas le clavier, les gestes, les retours haptiques ou la restauration SecureStore sur matériel. Aucun appareil ou simulateur Android/iOS n’était disponible. L’audit npm signale trois alertes modérées dans la chaîne `react-native-svg` → `css-select` → `css-what`. Aucun changement forcé de version.

## Captures Chrome

| Écran | Sombre | Clair |
| --- | --- | --- |
| Bienvenue | ![Bienvenue sombre](screenshots/auth/welcome-dark.png) | ![Bienvenue claire](screenshots/auth/welcome-light.png) |
| Connexion | ![Connexion sombre](screenshots/auth/login-dark.png) | ![Connexion claire](screenshots/auth/login-light.png) |
| Inscription | ![Inscription sombre](screenshots/auth/register-dark.png) | ![Inscription claire](screenshots/auth/register-light.png) |
| Accueil | ![Accueil sombre](screenshots/auth/home-dark.png) | ![Accueil clair](screenshots/auth/home-light.png) |
| Profil | ![Profil sombre](screenshots/auth/profile-dark.png) | ![Profil clair](screenshots/auth/profile-light.png) |
| Modification | ![Modification sombre](screenshots/auth/editor-dark.png) | ![Modification claire](screenshots/auth/editor-light.png) |

[Bienvenue sur grand écran](screenshots/auth/welcome-wide.png) · [Contrat API](api.md)
