# Backend FitLife

Le backend utilise Django 5.2, Django REST Framework et PostgreSQL 17. Docker Compose lance PostgreSQL. Django s’exécute dans un environnement virtuel Python sur la machine de développement.

La production utilise [Vercel et Neon](../docs/vercel.md). Le [guide Render](../docs/render.md) reste disponible.

## Installation locale

Depuis la racine du dépôt, avec Python 3.13 et Docker Compose v2.

```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
```

Lors de la première installation, copiez `backend/.env.example` vers `backend/.env`. Générez la clé Django et, pour une nouvelle base, le mot de passe PostgreSQL avec la commande suivante. Conservez les valeurs dans le fichier local.

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Renseignez le même mot de passe dans `POSTGRES_PASSWORD` et dans `DATABASE_URL`. Pour un mot de passe existant qui contient des caractères réservés, encodez ces caractères uniquement dans l’URL. Une instance locale déjà initialisée utilise son mot de passe actuel. Modifier la variable Compose seule ne change pas le mot de passe du rôle en base.

```bash
docker compose --env-file backend/.env up -d --wait
cd backend
python manage.py migrate --plan
python manage.py migrate
python manage.py seed_reference_foods
python manage.py seed_exercises
python manage.py runserver 127.0.0.1:8001
```

Depuis un autre terminal, vérifiez l’API avec `curl -fsS http://127.0.0.1:8001/api/health/`. Tester aussi PostgreSQL avec `curl -fsS http://127.0.0.1:8001/api/ready/`. Le [Swagger local](http://127.0.0.1:8001/api/docs/) permet des écritures dans cette base. Utiliser des comptes de test. Pour utiliser l’admin ou tester la connexion JWT, créez un utilisateur local avec `python manage.py createsuperuser`. Pour un téléphone sur le même réseau, ajoutez l’adresse IP de la machine dans `ALLOWED_HOSTS` et lancez Django avec `python manage.py runserver 0.0.0.0:8001`. Les URL Expo figurent dans le [contrat API](../docs/api.md).

Le catalogue d’exercices peut être initialisé avec `python manage.py seed_exercises`, et le catalogue alimentaire avec `python manage.py seed_reference_foods`. Ces commandes préservent les entrées existantes. Après la configuration initiale, lancez `./scripts/start-dev.sh` depuis la racine pour démarrer l’environnement Expo Web.

## Variables d’environnement

| Variable | Développement | Production |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Clé générée d’au moins 50 caractères | Clé distincte gérée avec les secrets du déploiement |
| `DJANGO_JWT_SIGNING_KEY` | Facultative. Django utilise sa propre clé par défaut | Requise, générée indépendamment de la clé Django |
| `DEBUG` | `True` dans le fichier d’exemple | `False` par défaut |
| `ALLOWED_HOSTS` | Liste séparée par des virgules, avec l’IP de développement si nécessaire | Noms d’hôte explicites, sans schéma, port ni joker `*` |
| `POSTGRES_PASSWORD` | Mot de passe interpolé par Compose | Géré par l’environnement PostgreSQL |
| `DATABASE_URL` | URL PostgreSQL du rôle `fitlife`, hôte `127.0.0.1`, port `5433`, base `fitlife` | URL mutualisée Neon avec vérification TLS du serveur |
| `DIRECT_DATABASE_URL` | Inutile avec Docker | URL directe vers la même base, réservée aux migrations sur Render |
| `CRON_SECRET` | Absent sauf essai isolé | Secret distinct de 50 caractères minimum pour la purge quotidienne |
| `FITLIFE_AI_PROVIDER` | `disabled` | Laisser désactivé jusqu’à [vérification du projet et accord](../docs/ai.md) |
| `TRUST_PROXY_SSL_HEADER` | Désactivé | Activez uniquement derrière un proxy de confiance qui remplace `X-Forwarded-Proto` |

En local, Django lit `backend/.env` en complément des variables de processus. Sur Render, Django ignore ce fichier et ajoute `RENDER_EXTERNAL_HOSTNAME` à la liste des hôtes autorisés. La configuration de production redirige vers HTTPS, sécurise les cookies, active HSTS pendant une heure, sous-domaines inclus, et sert les réponses DRF en JSON. Utilisez un serveur WSGI ou ASGI de production et servez les fichiers statiques de l’admin depuis `STATIC_ROOT` après `python manage.py collectstatic`. Configurez la limitation des tentatives de connexion et de renouvellement au niveau du proxy. [Liste de contrôle de déploiement Django](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/)

Toute instance ayant utilisé l’ancienne clé Django publiée doit recevoir une nouvelle clé et une clé JWT indépendante avant d’être exposée. Les sessions signées avec la clé retirée et les jetons signés avec l’ancienne clé de signature nécessitent une nouvelle connexion.

## Vérifications

Depuis `backend/`, dans l’environnement virtuel.

```bash
python manage.py check
python manage.py spectacular --validate --fail-on-warn --file /tmp/fitlife-openapi.yml
python manage.py test
python manage.py makemigrations --check --dry-run
```

Pour la V4, consulter les [cinq migrations attendues](../docs/release-v4.md#6-migrations) et contrôler le rôle et la base cible. Isoler la base de test de toute instance partagée.

La migration `0003_reconcile_legacy_schema` suit `0002_alter_mealentry_quantity_grams`. Elle réconcilie les tables issues de la version préliminaire de `0001_initial`, conserve les données et les relations, et rétablit l’index du journal si nécessaire. Sur ces anciennes tables, les repas prennent `consumed_at` comme date de création approximative et les aliments reçoivent la date de migration.

La branche `main` a livré une autre migration, `0002_reconcile_legacy_schema`. Les deux migrations numérotées `0002` ont des noms distincts. La migration de jonction `0006_merge_nutrition_histories` dépend de cette version et de `0005_food_favorites`. Elle ne contient aucune opération de schéma ou de données. Sur une base déjà à jour des deux branches, seule la jonction est à enregistrer. Sur une base issue d’une seule branche, Django applique aussi les migrations manquantes.

Depuis `backend/`, vérifiez les noms complets et le plan avant la mise à jour. Conservez les entrées de `django_migrations` et utilisez le plan normal, sans `--fake`.

```bash
python manage.py showmigrations nutrition
python manage.py migrate --plan
python manage.py migrate
python manage.py migrate --check
```

La suite crée une base PostgreSQL temporaire, généralement `test_fitlife`. Le rôle de développement doit pouvoir créer cette base. La base de l’application reste disponible pour le travail local. Depuis la racine, `docker compose --env-file backend/.env ps` affiche l’état du service.

| Symptôme | Vérification |
| --- | --- |
| `POSTGRES_PASSWORD` manquant | Indiquez `--env-file backend/.env` à Compose et vérifiez la variable. |
| `connection refused` | Vérifiez l’état de Compose et le port hôte `5433`. |
| `password authentication failed` | Vérifiez le mot de passe associé au rôle du volume existant et l’encodage dans `DATABASE_URL`. |
| `permission denied to create database` | Utilisez un rôle PostgreSQL de développement disposant de `CREATEDB`. |
| `DisallowedHost` | Ajoutez l’hôte contacté à `ALLOWED_HOSTS`, puis redémarrez Django. |
| Redirection HTTPS en boucle | Vérifiez la transmission contrôlée de `X-Forwarded-Proto` par le proxy. |
