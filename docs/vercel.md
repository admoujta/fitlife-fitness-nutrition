# Vercel, Neon et GitHub Actions · préparation V4

Le 27 décembre, l’API V3 répond en HTTPS sur le projet existant. La [PR #44](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44) est déjà intégrée à `develop`. Aucune mise en service V4 autorisée. [Rapport](release-v4.md) · [Sauvegarde, migrations et reprise](reprise-postgresql.md).

**Attention à Pages** — Le workflow publie depuis `main` hors PR. Une fusion dans `main` peut donc déclencher la publication. Conserver la branche en attente jusqu’à autorisation explicite de fusion **et** de diffusion. Ne pas déclencher manuellement le workflow sur `main`.

## Préparer une préproduction V4 isolée

La procédure de production V3 en fin de guide reste réservée à la version publiée. Conserver les variables de production, les domaines, le déploiement V3 et ses bases inchangés pendant la validation.

1. Pour la répétition gratuite, utiliser PostgreSQL 17 local isolé. Si une préproduction distante est ensuite autorisée et couverte par le forfait, préparer une base Neon vide ou anonymisée avec son propre rôle et une sauvegarde restaurable. Charger les clés serveur de test décrites ci-dessous. Depuis un poste de confiance, utiliser une connexion **directe** TLS à la base de test, sans variable `VERCEL`, avec `DEBUG=False` et un hôte de test explicite. Contrôler la cible dans le gestionnaire de secrets avant de lancer les commandes.
2. Depuis la racine, dans l’environnement Python du projet, exécuter sur la base de test les commandes ci-dessous. Le peuplement est idempotent.

```bash
python backend/manage.py migrate --plan
python backend/manage.py migrate
python backend/manage.py seed_reference_foods
python backend/manage.py seed_exercises
python backend/manage.py migrate --check
```

3. Dans le projet Vercel existant, préparer après accord une Preview isolée sur le répertoire `backend/`, avec des variables de test distinctes de la production et une [connexion Neon mutualisée](https://neon.com/docs/connect/connection-pooling) pour `DATABASE_URL`. Django impose TLS, désactive les curseurs serveur sur le pool et libère la connexion à la fin de la requête. Ne pas lancer les migrations au démarrage d’une fonction.
4. Fournir `DJANGO_SECRET_KEY` et `DJANGO_JWT_SIGNING_KEY` indépendants et spécifiques à la préproduction. Laisser `FITLIFE_AI_PROVIDER=disabled` et omettre `FITLIFE_AI_KEY`. Vérifier la taille du paquet avec simplejpeg et NumPy, les délais et les [limites de Vercel](https://vercel.com/docs/functions/limitations). Le maximum Vision applicatif est de 2,1 Mo avec le JSON. Éviter la capture du corps et des en-têtes dans la télémétrie.
5. Vérifier la santé, l’inscription, une nuit et un favori avec deux comptes fictifs, la révocation et l’état IA désactivé. Prévoir la [purge des événements](security.md). Pour une prévisualisation Web sur une autre origine, ajouter uniquement cette origine à la configuration CORS du backend de test. La configuration actuelle hors debug autorise l’origine Pages existante.
6. Construire localement avec `EXPO_PUBLIC_API_URL` pointant vers l’API de test HTTPS puis `npm run build:pages`. Le workflow de PR vérifie la construction. La publication est réservée à `main` hors PR. Les clients [EAS](installation-mobile.md) doivent viser le même serveur de test. Ne remplacer la variable Pages de production qu’après validation d’une mise en service.
7. En cas de défaut, revenir à l’artefact de test précédent compatible et conserver la base pour diagnostic. Tester la restauration dans une autre base avant tout basculement. Éviter les migrations inverses qui supprimeraient les lignes V4.

## Mise en service V4 après validation

1. Obtenir un accord explicite pour chaque environnement. Vérifier la [rotation des clés](secrets.md), la restauration d’une sauvegarde dans une base distincte, les comptes témoins, le nombre de lignes, la version des catalogues et les migrations attendues. Conserver les identifiants des artefacts de secours compatibles et la référence du point de restauration hors Git.
2. Refaire les contrôles sur une préproduction isolée. Tester `/api/health/`, `/api/ready/`, le refus anonyme de Swagger, les fichiers statiques, la déconnexion et les accès croisés. Vérifier `DEBUG=False` et les limites de taille. Le mode Ollama reste réservé à un hébergement privé avec PostgreSQL local. Ne pas ouvrir de tunnel public vers le Mac. Garder l’IA désactivée sur Vercel avec le budget actuel.
3. Le 27 décembre, `CRON_SECRET` est absent des métadonnées de production. La tâche V4 est prévue à 03 h 15 UTC et renvoie 404 sans ce secret. Préparer après autorisation un `CRON_SECRET` indépendant dans le coffre de la cible. Vérifier le [fonctionnement de Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) et le forfait avant activation. Les aperçus ne prouvent pas le déclenchement automatique en production. En test, vérifier la purge uniquement sur des données jetables.
4. Après accord de mise en service, limiter les écritures, prendre une sauvegarde finale, appliquer le même plan de migration et les deux commandes de peuplement via connexion directe. Déployer le backend du commit validé avec la connexion mutualisée. Vérifier la compatibilité des clients V3 avant de publier Web et les [binaires EAS signés](installation-mobile.md). Valider les contrôles GitHub des deux jobs. Le workflow ne publie Pages que depuis `main` hors PR.
5. Sur incident, suspendre les écritures, désactiver les appels IA et revenir aux artefacts compatibles en conservant les clés sûres. Si les données doivent être restaurées, restaurer dans une autre base, comparer et rapprocher les écritures postérieures puis obtenir l’accord de basculement. Rejouer les contrôles avant de rouvrir. Documenter la durée et les pertes éventuelles.

## Référence de production V3

Le [site GitHub Pages](https://admoujta.github.io/fitlife-fitness-nutrition/) et les applications EAS du profil `preview` utilisent `https://fitlife-v3-api.vercel.app/api/`. Le [contrôle de santé](https://fitlife-v3-api.vercel.app/api/health/) vérifie le démarrage de Django. Pour tester aussi PostgreSQL, ouvrir une session et relire le profil.

## Architecture et configuration

Le projet Vercel `fitlife-v3-api` reçoit uniquement le contenu suivi de `backend/`. Le [runtime Django](https://vercel.com/docs/frameworks/full-stack/django) identifie `manage.py`, charge `config.wsgi.application` et exécute `collectstatic` pendant la construction. Les fichiers statiques sont servis par le CDN. La fonction s’exécute à Francfort (`fra1`), près de Neon. Render, WhiteNoise, Gunicorn et Docker restent disponibles.

Dans Vercel, définir les trois variables suivantes comme **Sensitive**, uniquement pour **Production**. Ne jamais les placer dans Expo, les journaux de construction ou le dépôt.

| Nom | Valeur attendue |
| --- | --- |
| `DATABASE_URL` | URL mutualisée de la base `fitlife` avec hôte Neon contenant `-pooler`. Django impose la vérification complète du certificat et la liaison de canal TLS. |
| `DJANGO_SECRET_KEY` | Clé Django aléatoire et privée, générée à partir de 64 octets. |
| `DJANGO_JWT_SIGNING_KEY` | Seconde clé indépendante. Sa rotation invalide les JWT existants et impose une reconnexion. |

Laisser les variables système Vercel activées. Django reconnaît `VERCEL=1`, refuse le mode debug et utilise les hôtes exacts de `VERCEL_PROJECT_PRODUCTION_URL` et `VERCEL_URL`. Ajouter tout domaine personnalisé dans `ALLOWED_HOSTS`. Seule l’origine `https://admoujta.github.io` est autorisée pour CORS en production. Les routes privées exigent toujours une session authentifiée. Les applications mobiles utilisent un JWT.

## Procédure de production V3 après autorisation

1. Tester les migrations sur une base isolée. Depuis un poste de confiance, charger les clés et utiliser temporairement la connexion **directe** Neon comme `DATABASE_URL`, avec `DEBUG=False` et `ALLOWED_HOSTS=fitlife-v3-api.vercel.app`. Laisser `VERCEL` absent pour cette étape. Depuis `backend/`, exécuter `python manage.py migrate --plan`, vérifier le plan et les sauvegardes, puis `python manage.py migrate` si nécessaire. Terminer par `python manage.py migrate --check`. Ne jamais lancer les migrations dans une requête ou une construction Vercel.
2. Depuis la racine du dépôt, vérifier le commit et le forfait Hobby de l’équipe avant de déployer. Utiliser la CLI authentifiée dans un dossier temporaire privé.

```sh
git status --short --branch
stage=$(mktemp -d)
git archive HEAD:backend | tar -x -C "$stage"
(
  cd "$stage" || exit 1
  vercel link --project fitlife-v3-api --scope adams-projects-5700549a --yes &&
  vercel deploy --prod --scope adams-projects-5700549a
)
```

3. Vérifier la santé, les fichiers statiques, le précontrôle CORS, la connexion JWT et une écriture suivie d’une lecture. En cas de régression, réaffecter le domaine à une version connue et compatible avec le schéma et les clés actuels. Supprimer le dossier temporaire une fois le contrôle terminé, car la CLI peut y écrire un jeton local.

```sh
curl -fsS https://fitlife-v3-api.vercel.app/api/health/
curl -fsSI https://fitlife-v3-api.vercel.app/static/admin/css/base.css
curl -isS -X OPTIONS https://fitlife-v3-api.vercel.app/api/profile/ \
  -H 'Origin: https://admoujta.github.io' \
  -H 'Access-Control-Request-Method: PATCH' \
  -H 'Access-Control-Request-Headers: authorization,content-type'
```

## Clients Web et mobiles

La seule variable publique requise est `EXPO_PUBLIC_API_URL=https://fitlife-v3-api.vercel.app/api/`. Elle est intégrée au bundle pendant la compilation. Toute modification exige un nouvel export ou une nouvelle compilation.

- **Web** — Utiliser la variable de dépôt GitHub Actions puis lancer `deploy-pages.yml` sur `main`. Une PR exécute les validations sans publier le site.
- **Android** — Utiliser la variable de projet EAS dans l’environnement `preview`. Lancer `npx eas-cli@latest build --platform android --profile preview` après contrôle du quota gratuit. Vérifier la signature, l’installation et la connexion avant de remplacer le QR code et les deux liens du README.
- **iOS** — Le profil `preview` partage l’URL de l’API. Une installation sur iPhone exige une compilation signée et un appareil provisionné. L’APK concerne uniquement Android.

## Limites opérationnelles

- [Vercel Hobby](https://vercel.com/docs/plans/hobby) convient à cet usage académique non commercial. Surveiller les quotas Vercel, Neon et EAS. En cas d’épuisement, attendre leur renouvellement sans activer de facturation.
- Les [limites des fonctions](https://vercel.com/docs/functions/limitations) incluent la durée d’exécution et une taille de requête de 4,5 Mo sur Hobby. Les démarrages à froid de la fonction ou de Neon peuvent ralentir la première requête.
- Ne rien conserver sur disque entre deux requêtes. Les données persistantes et le cache partagé des produits résident dans Neon. Une panne ou une limitation d’Open Food Facts peut nécessiter une saisie manuelle.
- Les notifications sont planifiées sur le téléphone. Leur déclenchement ne dépend pas d’un processus permanent sur Vercel.
- Django active HSTS pendant une heure. L’avertissement `security.W021` concerne le préchargement HSTS, laissé désactivé sur le sous-domaine hébergé.
