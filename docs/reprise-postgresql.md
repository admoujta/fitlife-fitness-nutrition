# Sauvegarde et reprise PostgreSQL · v4.0.0

## Ce qui a été vérifié le 27 décembre 2026

Une connexion directe à Neon PostgreSQL 17 a servi uniquement à la lecture. L’export au format personnalisé et le contrôle des données ont partagé le même instantané en isolation `REPEATABLE READ`, avec `pg_export_snapshot()` et `pg_dump --snapshot`. L’archive a été chiffrée en CMS avec AES-256-GCM. La clé de récupération et la copie chiffrée sont hors dépôt, dans deux répertoires privés du même Mac. Il reste à mettre la clé en coffre et une copie chiffrée sur un support distinct sous le contrôle du responsable. Ne joindre ni l’archive ni la clé à une PR.

1. Le déchiffrement a restitué le flux initial à l’identique. La restauration a ciblé une nouvelle base PostgreSQL 17 locale sur stockage temporaire. Les 25 tables publiques V3 correspondaient à l’instantané, utilisateurs compris. Comparaison en mémoire des empreintes des lignes JSONB avec leurs multiplicités et le même fuseau UTC. Aucune ligne nominative dans le rapport.
2. La nouvelle répétition du 27 décembre à 20 h 05 UTC a appliqué les sept migrations sur une copie fraîche. Les 25 tables V3 correspondent à l’instantané. Les 40 tables obtenues après migration contiennent toutes les lignes d’origine, avec leurs multiplicités. Les relations et séquences ont été contrôlées. Le compteur de recherches utilise explicitement la clé primaire 1, avec une séquence inchangée par rapport à la source.
3. Les deux commandes de peuplement ont été relancées. Aucune ligne V3 modifiée, aucune différence entre le premier et le second passage. Les fiches du catalogue existaient déjà.
4. Une deuxième restauration indépendante du même export a retrouvé l’état initial. La répétition ne valide ni le routage après basculement ni les modifications postérieures à l’instantané. Aucun client de démonstration ou service d’IA n’a été branché sur ces copies.

## Avant toute bascule autorisée

Geler les écritures, relever le commit, les versions de configuration et l’heure UTC. Refaire une sauvegarde fraîche. La copie du 27 décembre sert à la répétition. [Neon](https://neon.com/docs/connect/connection-pooling) utilise un point d’accès mutualisé pour Django sur Vercel. Pour les opérations ci-dessous, utiliser une connexion **directe**, le certificat racine de confiance, `sslmode=verify-full` et `channel_binding=require`.

Préparer les profils libpq privés `fitlife_source` et `fitlife_reprise` dans le gestionnaire de configuration de l’opérateur. Utiliser un fichier de mots de passe protégé en mode 0600. Le second profil doit viser une **base neuve dédiée** nommée `fitlife_reprise` sur `127.0.0.1`, créée depuis `template0`. Ne réutiliser ni le compte applicatif de production ni une base de développement existante pour la restauration. Préparer un certificat public de chiffrement et sa clé privée séparée. Renseigner les chemins `CERTIFICAT` et `CLE_REPRISE` localement. Utiliser Bash, OpenSSL compatible CMS GCM et les outils PostgreSQL de version au moins égale au serveur.

```bash
set -euo pipefail
umask 077
: "${CERTIFICAT:?certificat public requis}"
: "${CLE_REPRISE:?clé privée locale requise}"
mkdir -p "$HOME/Library/Application Support/FitLife/Backups"
archive="$HOME/Library/Application Support/FitLife/Backups/fitlife-v3-$(date -u +%Y%m%dT%H%M%SZ).dump.cms"
PGOPTIONS='-c default_transaction_read_only=on' PGSERVICE=fitlife_source \
  pg_dump --no-password --format=custom --no-owner --no-acl --lock-wait-timeout=5s |
  openssl cms -encrypt -binary -aes-256-gcm -outform DER -out "$archive.partial" "$CERTIFICAT"
mv -n "$archive.partial" "$archive"
```

Vérifier la cible et l’intégrité du flux complet avant d’appliquer une restauration. Pour une répétition à partir d’une archive existante, utiliser le chemin de cette archive comme valeur de `archive`. Ne restaurer que des sauvegardes de provenance vérifiée.

```bash
set -euo pipefail
: "${archive:?archive requise}" "${CLE_REPRISE:?clé de récupération requise}"
dechiffrer_fitlife() {
  openssl cms -decrypt -binary -inform DER -inkey "$CLE_REPRISE" -in "$archive"
}
dechiffrer_fitlife >/dev/null
cible='service=fitlife_reprise host=127.0.0.1 hostaddr=127.0.0.1 dbname=fitlife_reprise'
test "$(psql "$cible" -XAtw -v ON_ERROR_STOP=1 -c \
  "SELECT inet_server_addr() IS NOT NULL AND NOT EXISTS
   (SELECT 1 FROM pg_tables WHERE schemaname='public')")" = t
dechiffrer_fitlife | pg_restore --no-password --dbname="$cible" \
  --single-transaction --exit-on-error --no-owner --no-acl
```

Références PostgreSQL pour [l’export](https://www.postgresql.org/docs/17/app-pgdump.html) et [la restauration](https://www.postgresql.org/docs/17/app-pgrestore.html). Les rôles globaux, ACL, certificats, fichiers et paramètres de la plateforme demandent un inventaire séparé. Vérifier les propriétaires et les droits minimaux avant un basculement.

## Migrations sur la copie isolée

Charger les variables éphémères de test depuis le coffre, dont une `DATABASE_URL` visant la même base neuve, et les deux clés Django et JWT distinctes. Ne jamais charger une URL de production dans ce terminal. Depuis la racine du dépôt, activer le venv et vérifier que le plan contient exactement les sept migrations attendues pour cette V3.

```bash
set -euo pipefail
source backend/.venv/bin/activate
export DEBUG=False FITLIFE_AI_PROVIDER=disabled FITLIFE_AI_KEY= FITLIFE_GEMINI_PAID_KEY=
export ALLOWED_HOSTS=localhost,127.0.0.1
python -c 'import os,sys,urllib.parse as u; db=u.urlsplit(os.environ["DATABASE_URL"]); sys.exit(db.hostname != "127.0.0.1" or db.path != "/fitlife_reprise" or bool(db.query))'
python backend/manage.py showmigrations --plan
python backend/manage.py migrate --plan
```

| Migration | Effet principal |
| --- | --- |
| `accounts.0004_alter_reminder_kind_preferences_sleepentry` | Rappels, langue et sommeil |
| `core.0001_initial` | Révocation et événements de sécurité |
| `workouts.0004_exerciseguide_exercisefavorite` | Guides et favoris |
| `intelligence.0001_initial` | Conversations, messages, analyses et quotas |
| `intelligence.0002_programs` | Propositions et programmes |
| `intelligence.0003_mobile_retries` | Reprise des demandes mobiles |
| `intelligence.0004_private_jobs` | Présence du Mac, file et reçus du pilote. Deux nouvelles tables sans transformation des lignes existantes. |

La septième migration a été validée sur la restauration V3 et sur le projet Neon de recette. Dans une autre base synthétique au schéma V4, le code V3 de `5045855` a réussi les contrôles de santé, de connexion, de profil, de journal et de séances. Pour désactiver le pilote, arrêter les admissions et l’agent et conserver les tables. Revenir à 0003 détruirait les tâches et reçus du pilote.

```bash
python backend/manage.py migrate --noinput
python backend/manage.py migrate --check
python backend/manage.py seed_reference_foods
python backend/manage.py seed_exercises
python backend/manage.py check --deploy
```

Comparer les données d’origine, contrôler les séquences, les clés étrangères et les erreurs. Relancer les deux commandes de peuplement et comparer de nouveau. Réserver les essais applicatifs aux comptes fictifs dans un environnement anonymisé séparé.

## Retour arrière

En cas d’écart, arrêter la procédure et maintenir les écritures suspendues. Conserver la base V4 et ses journaux. Si les schémas restent compatibles, rétablir les artefacts V3 vérifiés avec des clés sûres. Si une reprise des données est nécessaire, restaurer la dernière archive saine dans une autre base vide, vérifier les droits et rapprocher les écritures postérieures. Obtenir un accord de basculement avant de changer la connexion. Vérifier santé, accès, renouvellement, isolation et journaux avant reprise des écritures. Ne pas utiliser de migration inverse destructrice, de `--clean` sur une base active ni de clé compromise. Consigner les délais et pertes réellement observés.
