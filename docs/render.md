# Déployer FitLife V3 avec Render et Neon

Le [Blueprint](../render.yaml) déclare un service Web Python gratuit à Francfort. GitHub Pages héberge Expo Web. Django utilise la base PostgreSQL 17 `fitlife` du projet Neon `fitlife-production` dans la région AWS `eu-central-1`. Le Blueprint ne crée aucune autre base.

## Préparer la publication

1. Intégrer la PR de déploiement dans `develop`, puis publier `develop` dans `main` après revue. Vérifier que `render.yaml` est présent à la racine de `main`.
2. Dans la [console Neon](https://console.neon.tech/), sélectionner le projet existant, la branche Neon `main`, la base `fitlife` et le même rôle pour les deux connexions. La branche Neon et les branches Git sont indépendantes. La base initialisée contient déjà les migrations et les catalogues publics. Ne pas importer la base Docker locale.
3. Dans le [tableau de bord Render](https://dashboard.render.com/), vérifier si un service FitLife existe déjà. Pour une première installation, choisir **New → Blueprint**, connecter `admoujta/fitlife-fitness-nutrition`, puis sélectionner `main` et `render.yaml`. Vérifier que l’aperçu indique un unique service Web **Free** à Francfort. Si Render propose un plan payant, interrompre la création.
4. Saisir les quatre secrets demandés par Render. Les champs `sync: false` sont renseignés à la création du Blueprint. Pour les modifier plus tard, ouvrir **Environment** sur le service. [Référence des Blueprints](https://render.com/docs/blueprint-spec)

| Variable privée | Valeur attendue |
| --- | --- |
| `DATABASE_URL` | Connexion Neon mutualisée, option **Connection pooling** activée. Le nom de l’endpoint contient `-pooler`. |
| `DIRECT_DATABASE_URL` | Même branche, rôle et base avec **Connection pooling** désactivée. Cette connexion sert aux migrations. |
| `DJANGO_SECRET_KEY` | Clé aléatoire de production d’au moins 50 caractères. Conserver la même valeur entre les déploiements. |
| `DJANGO_JWT_SIGNING_KEY` | Seconde clé indépendante, d’au moins 50 caractères. Une rotation invalide les JWT existants. |

Garder les valeurs dans un stockage privé. Ne les envoyer ni à Expo ni à GitHub Pages. Ne jamais exécuter de commande qui affiche les secrets dans les journaux de build. En cas de perte d’une clé, créer sa remplaçante dans un gestionnaire de mots de passe. Ne réutiliser aucune ancienne clé du dépôt.

## Démarrage et sécurité

- Render exécute les commandes depuis `backend/`. Le build installe les dépendances, vérifie les réglages avec `check --deploy` et collecte les ressources statiques. WhiteNoise sert les fichiers de l’administration et leurs versions compressées.
- Le [script de démarrage](../backend/start-render.sh) exécute `migrate --noinput` sur la connexion directe avant Gunicorn. Cette étape est répétable. Le [hook de pré-déploiement Render](https://render.com/docs/deploys#pre-deploy-command) est réservé aux services payants. En cas d’échec, corriger la cause avant de relancer le déploiement. Ne pas effacer les migrations ni recourir à `--fake`.
- Gunicorn écoute le port attribué par Render. Django utilise ensuite la connexion mutualisée, désactive les curseurs serveur sur celle-ci et impose `sslmode=verify-full` avec validation du certificat et `channel_binding=require`. [Connexions Neon](https://neon.com/docs/connect/connection-pooling)
- Django utilise `RENDER_EXTERNAL_HOSTNAME` pour autoriser le nom exact du service. Pour un domaine personnalisé, ajouter son nom à `ALLOWED_HOSTS` sans protocole ni chemin. Le réglage `TRUST_PROXY_SSL_HEADER=True` suppose que le proxy de confiance contrôle `X-Forwarded-Proto`.
- Le mode production impose HTTPS, des cookies sécurisés et HSTS pendant une heure. Le contrôle Django peut signaler `security.W021` car le préchargement HSTS est volontairement désactivé sur le domaine fourni par Render. La soumission d’un domaine au préchargement exige une décision distincte du propriétaire.
- CORS et CSRF autorisent l’origine Web exacte `https://admoujta.github.io`. Les routes privées exigent toujours une authentification. Les formulaires d’administration conservent leurs protections CSRF. Prévoir une limitation des tentatives de connexion et de renouvellement au niveau du proxy avant une diffusion large.
- Les deux commandes `seed_reference_foods` et `seed_exercises` sont réservées à l’initialisation des catalogues ou à une mise à jour volontaire. Les tests automatisés utilisent une base de test isolée. Ne pas lancer la suite Django avec les identifiants de production.

## Vérifier l’API et connecter le Web

Ouvrir le service déployé et relever son URL publique réelle. Dans les commandes suivantes, remplacer le domaine d’exemple par celui du service.

```sh
API=https://votre-service.onrender.com/api
curl -fsS "$API/health/"
curl -si "$API/profile/reminders/"
curl -si -X OPTIONS "$API/profile/reminders/" \
  -H 'Origin: https://admoujta.github.io' \
  -H 'Access-Control-Request-Method: PUT' \
  -H 'Access-Control-Request-Headers: authorization,content-type'
```

Attendre respectivement une réponse `200`, une réponse `401` sans JWT et un précontrôle autorisant uniquement l’origine attendue. La route de santé vérifie le processus HTTP. Une connexion avec un compte de test autorisé, puis la consultation du profil, vérifient la base de données.

1. Dans le dépôt GitHub, ouvrir **Settings → Secrets and variables → Actions → Variables**.
2. Définir la variable de dépôt `EXPO_PUBLIC_API_URL` avec l’adresse HTTPS réelle terminée par `/api/`. C’est la seule valeur destinée au navigateur.
3. Dans **Actions → Deploy Expo Web to GitHub Pages**, lancer **Run workflow** sur `main`. La modification d’une variable seule ne reconstruit pas le site.
4. Sur [FitLife Web](https://admoujta.github.io/fitlife-fitness-nutrition/), vérifier la disparition du message d’aperçu, la connexion, les catalogues, les rappels et le scanner. Si la variable est absente, l’aperçu reste en lecture seule.

Le [service gratuit Render](https://render.com/docs/free) peut se mettre en veille. Si le premier appel dépasse le délai du client, attendre que la route de santé réponde puis réessayer. Contrôler la consommation des quotas gratuits Render et Neon. Pour le scanner, consulter aussi les [conditions Open Food Facts](fitlife-v3.md#données-et-exploitation).
