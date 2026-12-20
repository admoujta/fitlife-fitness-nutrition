<a id="top"></a>

<div align="center">

<img src="assets/brand/logo.png" width="128" alt="Logo FitLife" />

# FitLife V3

**Ton activité. Ton alimentation. Ta progression.**

Application mobile et web de suivi sportif et nutritionnel · Projet académique EMSI Casablanca

![Release](https://img.shields.io/badge/Version-3.0.0-8B5CF6?style=for-the-badge)
![Web](https://img.shields.io/badge/Web-GitHub%20Pages-090B14?style=for-the-badge&logo=github)
![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![API](https://img.shields.io/badge/API-Vercel-090B14?style=for-the-badge&logo=vercel)

[![Ouvrir FitLife Web](https://img.shields.io/badge/OUVRIR-FITLIFE%20WEB-8B5CF6?style=for-the-badge)](https://admoujta.github.io/fitlife-fitness-nutrition/)
[![Installer FitLife Android](https://img.shields.io/badge/INSTALLER-ANDROID-16A34A?style=for-the-badge&logo=android&logoColor=white)](https://expo.dev/accounts/admoujta/projects/fitlife-fitness-nutrition/builds/c3fa5ee7-84dd-4dbe-9696-6f33d30bb4a7)

[Installation](#android) · [Fonctionnalités](#parcours-utilisateur) · [Architecture](#architecture) · [Développement](#installation) · [Tests](#vérifications) · [Équipe](#equipe)

</div>

## Le projet

FitLife réunit le suivi des entraînements, le journal alimentaire et les objectifs personnels dans une interface commune. Le tableau de bord rend les données du quotidien accessibles, tandis que les historiques aident à consulter l’évolution de son activité sur plusieurs périodes.

L’application React Native utilise une API Django REST partagée et une base PostgreSQL distante. Les utilisateurs peuvent accéder à leurs données depuis le navigateur et la version Android distribuée, avec le même compte.

<div align="center">

| Tableau de bord | Fitness | Nutrition | Progression |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/v2/dashboard-sombre.png" width="190" alt="Tableau de bord et anneaux" /> | <img src="docs/screenshots/v2/workouts-sombre.png" width="190" alt="Entraînements" /> | <img src="docs/screenshots/v3/product-dark.png" width="190" alt="Produit et code-barres" /> | <img src="docs/screenshots/v2/progress-sombre.png" width="190" alt="Statistiques et progression" /> |

<sub>Midnight Neon · Captures Web des versions V2 et V3 · <a href="docs/fitlife-v3.md">Galerie des fonctionnalités mobiles</a></sub>

</div>

<a id="android"></a>

## Accéder à FitLife

| Plateforme | Accès | Disponibilité |
| --- | --- | --- |
| Web | [Ouvrir FitLife](https://admoujta.github.io/fitlife-fitness-nutrition/) | En ligne |
| Android | [Installer l’APK signé](https://expo.dev/accounts/admoujta/projects/fitlife-fitness-nutrition/builds/c3fa5ee7-84dd-4dbe-9696-6f33d30bb4a7) | Version 3.0.0, build 2 |
| API REST | [Contrôle de santé](https://fitlife-v3-api.vercel.app/api/health/) | HTTPS |
| iOS | [Guide de compilation](docs/fitlife-v3.md#installation) | Compilation signée sur iPhone à réaliser |

<table>
<tr>
<td align="center" width="30%">
<a href="https://expo.dev/accounts/admoujta/projects/fitlife-fitness-nutrition/builds/c3fa5ee7-84dd-4dbe-9696-6f33d30bb4a7"><img src="docs/images/fitlife-android.png" width="210" alt="QR code du build Android 2" /></a>
<p><strong>Scanner pour installer</strong></p>
</td>
<td>

### FitLife sur Android

1. Scanne le QR code avec ton téléphone ou ouvre le lien d’installation.
2. Télécharge le fichier APK puis confirme l’installation.
3. Crée un compte ou connecte-toi avec le compte utilisé sur le Web.

L’APK inclut l’adresse HTTPS de production. Expo Go et les serveurs locaux ne sont pas nécessaires. L’équipe a confirmé le fonctionnement sur mobile le 20 décembre 2026, après validation de l’application Web.

**Important** — Expo indique que l’artefact du build 2 expire le 3 janvier 2027. Conserve une copie du fichier APK avant cette date. Un futur build nécessitera un nouveau lien et un nouveau QR code.

</td>
</tr>
</table>

<details>
<summary><strong>Vérifier l’intégrité de l’APK</strong></summary>

Empreinte SHA-256 du fichier signé (build 2).

```text
c954d3fbf982d0304c9bc0f07008e8f1d7af55083fab20b099385c85b9328c35
```

Depuis le dossier de téléchargement, calcule l’empreinte avec `shasum -a 256 FitLife-v3.0.0-preview-2.apk` si le fichier porte ce nom.

</details>

## La V3 en chiffres

| Catalogue d’exercices | Aliments de référence | Rappels configurables | Tests automatisés réussis |
| :---: | :---: | :---: | :---: |
| **39** | **67** | **7** | **146** |

## Parcours utilisateur

| Écran | Actions disponibles |
| --- | --- |
| **Accueil** | Lire les anneaux d’activité, consulter le bilan de la semaine et accéder aux actions rapides. |
| **Entraînements** | Filtrer 39 exercices, enregistrer les séries, chronométrer la récupération et reprendre une séance. |
| **Nutrition** | Choisir parmi 67 aliments de référence, scanner un produit, ajuster les grammes et enregistrer un repas. |
| **Progression** | Comparer les périodes, consulter le calendrier d’activité et suivre le poids et l’hydratation. |
| **Objectifs** | Ajuster les cibles personnelles et consulter les badges obtenus. |
| **Profil** | Modifier son compte, choisir le thème et régler sept types de rappels locaux. |

<details>
<summary><strong>Démonstration guidée en cinq étapes</strong></summary>

Avec une API disponible et un compte de test, suis ce parcours pour vérifier que les écrans partagent les mêmes données.

1. Crée un compte et définis un objectif de séances par semaine.
2. Dans **Nutrition**, ajoute un aliment en précisant la portion. Compare le total du journal à celui de l’accueil pour la même date.
3. Dans **Entraînements**, démarre une séance, ajoute une série et termine la séance. Vérifie son apparition dans l’historique.
4. Ajoute un verre d’eau puis consulte **Progression** sur sept jours.
5. Déconnecte-toi puis reconnecte-toi pour vérifier que le journal et les objectifs ont été conservés.

</details>

## Expérience mobile et design

- **Midnight Neon** — Thèmes clair, sombre et automatique, typographie Manrope, animations et prise en compte de la réduction des mouvements.
- **Scanner alimentaire** — Caméra, lampe torche, saisie manuelle, données Open Food Facts et calcul des valeurs selon la portion.
- **Rappels locaux** — Hydratation, séances, repas, poids et objectifs, avec des horaires personnalisés et des préférences liées au compte.
- **Authentification** — Inscription, connexion, profil et renouvellement JWT. Les sessions mobiles utilisent SecureStore pour le jeton de renouvellement.

<div align="center">

| Bienvenue | Rappels | Scanner | Objectifs |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/v3/welcome-dark.png" width="190" alt="Bienvenue" /> | <img src="docs/screenshots/v3/reminders-dark.png" width="190" alt="Rappels" /> | <img src="docs/screenshots/v3/scan-dark.png" width="190" alt="Scanner" /> | <img src="docs/screenshots/v2/goals-sombre.png" width="190" alt="Objectifs" /> |

</div>

## Architecture

```mermaid
flowchart TD
    W["Web · GitHub Pages"] --> C["Client Axios · HTTPS / JWT"]
    M["Mobile · React Native / Expo"] --> C
    C --> A["Django REST · Vercel"]
    A -->|TLS| D[("PostgreSQL · Neon")]
    A -->|Recherche code-barres| O["Open Food Facts"]
    M --> N["Notifications locales"]
```

| Couche | Technologies / hébergement | Responsabilité |
| --- | --- | --- |
| Application | React Native, Expo SDK 58, Expo Router, Axios | Écrans mobiles et Web, navigation et gestion des requêtes |
| Backend | Python 3.13, Django 5.2, Django REST Framework | Validation et logique métier |
| Authentification | Simple JWT, Expo SecureStore | Session et contrôle des accès |
| Base de données | PostgreSQL 17, Neon | Persistance relationnelle et isolation des comptes |
| Infrastructure | Vercel Hobby, GitHub Pages, EAS Build | API HTTPS, publication Web et distribution Android |
| Développement | Docker Compose, GitHub Actions | Environnements reproductibles et contrôles automatisés |

Les écrans utilisent un client HTTP partagé. Django limite l’accès aux données au compte authentifié. Les préférences de rappel sont synchronisées avec le serveur. Sur mobile, la planification des rappels est confiée au système selon les autorisations accordées.

### Organisation du dépôt

| Couche | Points d’entrée |
| --- | --- |
| Navigation et écrans | [Expo Router](src/app/) · [Écrans](src/screens/) · [Composants](src/components/) |
| Données et session | [Services](src/services/) · [Contextes](src/context/) |
| API métier | [Comptes](backend/accounts/) · [Sport](backend/workouts/) · [Nutrition](backend/nutrition/) · [Suivi](backend/progress/) |
| Exploitation | [Docker Compose](compose.yaml) · [Scripts](scripts/) · [GitHub Actions](.github/workflows/) |

### Contrat API

L’URL de base en production est `https://fitlife-v3-api.vercel.app/api/`.

| Méthode | Endpoint | Utilisation |
| --- | --- | --- |
| GET | `/api/health/` | Disponibilité de Django |
| POST | `/api/auth/register/` | Inscription |
| POST | `/api/auth/token/` | Connexion JWT |
| POST | `/api/auth/token/refresh/` | Renouvellement |
| GET / PATCH | `/api/profile/` | Profil personnel |
| GET / POST | `/api/workouts/sessions/` | Séances |
| GET / POST | `/api/nutrition/entries/` | Journal alimentaire |
| GET / PUT / PATCH | `/api/progress/goals/` | Objectifs personnels |
| GET / POST | `/api/nutrition/scans/` | Historique et recherche de produits |
| GET / PUT | `/api/profile/reminders/` | Préférences de rappel |

Consulte le [contrat API complet](docs/api.md) pour les formats JSON, les permissions, la pagination et les erreurs.

<a id="getting-started"></a>
<a id="installation"></a>

## Démarrage local

### Option A — Tester le client mobile avec l’API hébergée

Pour un client Expo compatible avec le SDK et les modules natifs du projet, installe les dépendances puis lance Metro avec l’URL publique. L’APK distribué reste la solution la plus simple pour tester sur Android.

```bash
git clone https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
npm ci
EXPO_PUBLIC_API_URL=https://fitlife-v3-api.vercel.app/api/ npx expo start --clear
```

Les actions effectuées avec ce mode écrivent dans la base de production du compte utilisé. Pour des essais, privilégie un compte de test. Pour le Web, utilise le site GitHub Pages ou l’environnement local ci-dessous, car CORS en production est limité à l’origine GitHub Pages.

### Option B — Développer toute la pile en local

Sur macOS ou Linux, prépare Git, Node.js et npm compatibles avec Expo SDK 58, Python 3.13 et Docker Compose. Démarre Docker avant de lancer PostgreSQL.

#### 1. Préparer le projet

```bash
git clone https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
npm ci
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
cp -n backend/.env.example backend/.env
cp -n .env.example .env.local
```

#### 2. Configurer les deux environnements

| Fichier local | Valeurs à renseigner |
| --- | --- |
| `backend/.env` | Génère une clé `DJANGO_SECRET_KEY` et un mot de passe `POSTGRES_PASSWORD` distincts. Reprends ce mot de passe dans `DATABASE_URL` en respectant l’encodage des URL. |
| `.env.local` | Pour Expo Web sur le même ordinateur, utilise `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001/api/`. |

Pour générer chaque valeur privée séparément, exécute deux fois la commande suivante.

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Conserve ces valeurs dans le fichier local du serveur. Les variables `EXPO_PUBLIC_*` sont lisibles dans l’application. Consulte le [guide PostgreSQL](backend/README.md) si un volume existe déjà.

#### 3. Initialiser les données et lancer le Web

Depuis la racine du projet, avec l’environnement Python activé, exécute les commandes suivantes.

```bash
docker compose --env-file backend/.env up -d --wait db
python backend/manage.py migrate
python backend/manage.py seed_reference_foods
python backend/manage.py seed_exercises
./scripts/start-dev.sh
```

Ouvre [FitLife Web](http://localhost:8081) et crée ton compte. Vérifie [la santé de l’API](http://127.0.0.1:8001/api/health/) en cas de problème. Si le script sélectionne un autre port, utilise l’adresse affichée dans le terminal.

**Pour les démarrages locaux suivants**, lance `./scripts/start-dev.sh` depuis la racine. Après une mise à jour contenant de nouvelles migrations, exécute `backend/.venv/bin/python backend/manage.py migrate` avec PostgreSQL actif.

<details>
<summary><strong>Dépannage mobile et déploiement</strong></summary>

| Symptôme | Vérification |
| --- | --- |
| L’APK s’ouvre mais la connexion échoue | Depuis le téléphone, teste le chemin `/api/health/` du serveur HTTPS. Sur un téléphone physique, `127.0.0.1` désigne le téléphone lui-même. |
| Le Web fonctionne mais l’APK utilise une ancienne API | Vérifie `EXPO_PUBLIC_API_URL` dans l’environnement EAS `preview`. Après correction, génère un nouvel APK et remplace le lien et le QR code ensemble. |
| Compose indique que le mot de passe manque | Vérifie `POSTGRES_PASSWORD` et lance Compose avec `--env-file backend/.env`. |
| Le scanner ne lit aucun produit | Vérifie la permission caméra, puis essaie la saisie manuelle du code-barres. |
| Le rappel ne se déclenche pas | Vérifie l’autorisation système, le jour et l’heure du rappel sur le téléphone. |

Le [guide Vercel et Neon](docs/vercel.md) décrit le déploiement de production. GitHub Actions et EAS `preview` utilisent `EXPO_PUBLIC_API_URL=https://fitlife-v3-api.vercel.app/api/`. Les secrets restent côté serveur. Le [guide Render](docs/render.md) reste disponible.

</details>

## Vérifications

Dernière validation de la livraison V3, décembre 2026. Les résultats automatisés sont documentés dans la [PR de mise en production #38](https://github.com/admoujta/fitlife-fitness-nutrition/pull/38).

| Contrôle | Résultat |
| --- | --- |
| Django et PostgreSQL | 97/97 tests réussis |
| JavaScript | 49/49 tests réussis |
| TypeScript, ESLint | Réussis |
| Expo Doctor | 20/20 contrôles réussis |
| Exports Web, Android et iOS | Réussis |
| API publique | Authentification JWT, isolation entre comptes et persistance vérifiées |
| Android 15 | Installation et connexion vérifiées sur émulateur |
| Web hébergé et test mobile | Fonctionnement confirmé par le responsable du projet |
| Caméra et notifications natives | Validation détaillée sur téléphone à compléter |
| iOS physique | Compilation signée et essai à réaliser |

<details>
<summary><strong>Reproduire les contrôles</strong></summary>

Exécute les commandes depuis la racine avec PostgreSQL local actif et l’environnement Python activé.

```bash
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
python backend/manage.py migrate --check
(cd backend && python manage.py test)
node --experimental-test-module-mocks --test tests/*.test.mjs
npx tsc --noEmit
npm run lint
npx expo-doctor
```

Vérification de l’endpoint public.

```bash
curl -fsS https://fitlife-v3-api.vercel.app/api/health/
```

Le contrôle de santé confirme que Django répond. La connexion, une écriture et sa relecture sont nécessaires pour contrôler également PostgreSQL.

</details>

## Publication et exploitation

- **Web** — GitHub Actions construit le site avec `EXPO_PUBLIC_API_URL` configurée et publie GitHub Pages depuis `main`.
- **Backend** — Vercel exécute Django en région Francfort (`fra1`) et utilise la connexion PostgreSQL Neon avec TLS. Les migrations sont exécutées séparément selon le [guide de production](docs/vercel.md).
- **Android** — Le profil EAS `preview` produit un APK signé. Après changement d’URL ou de configuration native, reconstruire l’APK et mettre à jour son lien.
- **Sécurité** — Requêtes HTTPS, JWT, contrôles de propriété, CORS de production et secrets conservés exclusivement côté serveur. Les variables `EXPO_PUBLIC_*` sont publiques.
- **Limites** — Les offres gratuites peuvent provoquer un délai de démarrage. L’audit du déploiement signale trois alertes npm modérées dans la chaîne SVG. Le test détaillé de la caméra, des notifications et d’iOS reste à compléter.

<a id="equipe"></a>

## Équipe et contributions

Projet académique en développement mobile, réalisé par cinq membres à l’EMSI Casablanca.

| Membre | Contribution principale |
| --- | --- |
| [@mouaddaryf-web](https://github.com/mouaddaryf-web) | Authentification et profil |
| [@hamzaaitsalah9-arch](https://github.com/hamzaaitsalah9-arch) | Fitness, séances et exercices |
| [@mehdithegoat69](https://github.com/mehdithegoat69) | Nutrition et journal alimentaire |
| [@leAymsLamloum](https://github.com/leAymsLamloum) | Dashboard, objectifs et progression |
| **[Moujtahid Adam · @admoujta](https://github.com/admoujta)** | **Chef de projet — Architecture, backend, coordination, intégration et mise en production** |

[Voir l’historique des contributions](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors)

Pour contribuer, crée une branche depuis `develop`, ajoute les tests liés au changement et ouvre une pull request vers `develop`. Indique les migrations éventuelles et joins une capture pour les changements d’interface.

## Documentation et sources

- [Contrat API](docs/api.md) · [Configuration Django](backend/README.md) · [Vercel et Neon](docs/vercel.md) · [Render](docs/render.md)
- [Identité visuelle et écrans V2](docs/fitlife-v2.md) · [Compte et profil](docs/auth-integration.md) · [Fonctionnalités mobiles V3](docs/fitlife-v3.md)
- Les aliments de référence proviennent de [USDA FoodData Central](https://fdc.nal.usda.gov/). Les fiches scannées utilisent les données des [contributeurs Open Food Facts](https://world.openfoodfacts.org/terms-of-use) sous ODbL, avec les images sous CC BY-SA.

- [Licence MIT du dépôt (notice Expo)](LICENSE)

<div align="center">

[Retour en haut](#top) · [Contributeurs](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors) · [Signaler un problème](https://github.com/admoujta/fitlife-fitness-nutrition/issues)

</div>
