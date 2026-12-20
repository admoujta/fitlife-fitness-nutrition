<div align="center">

<img src="assets/brand/logo.png" width="104" alt="Logo FitLife">

# FitLife

**Entraînement, nutrition et progression dans un même journal.**

![Version](https://img.shields.io/badge/FitLife-3.0.0-8B5CF6?style=flat-square)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-090B14?style=flat-square)
![Django](https://img.shields.io/badge/Django-5.2-047857?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?style=flat-square)

[**FitLife Web**](https://admoujta.github.io/fitlife-fitness-nutrition/) · [**Installer sur Android**](#android) · [**Démarrage local**](#installation) · [**API**](docs/api.md) · [**Équipe**](#equipe)

</div>

FitLife relie les gestes du quotidien aux objectifs de la semaine. Enregistre une séance, scanne un aliment ou ajoute un verre d’eau. Le tableau de bord rassemble ces données et les graphiques permettent de comparer les périodes de 7, 30 et 90 jours.

<div align="center">
  <img src="docs/screenshots/v2/dashboard-sombre.png" width="23%" alt="Tableau de bord et anneaux de progression">
  <img src="docs/screenshots/v2/workouts-sombre.png" width="23%" alt="Séances et historique sportif">
  <img src="docs/screenshots/v3/product-dark.png" width="23%" alt="Fiche nutritionnelle après lecture du code-barres">
  <img src="docs/screenshots/v2/progress-sombre.png" width="23%" alt="Graphiques de progression">
</div>

<p align="center"><sub>Midnight Neon · Captures Web des versions V2 et V3 · <a href="docs/fitlife-v3.md">Voir le scanner et les rappels en mode clair et sombre</a></sub></p>

<a id="android"></a>

## Essayer FitLife

<table>
<tr>
<td align="center" width="32%">
<a href="https://expo.dev/accounts/admoujta/projects/fitlife-fitness-nutrition/builds/c3fa5ee7-84dd-4dbe-9696-6f33d30bb4a7"><img src="docs/images/fitlife-android.png" width="210" alt="Scanner pour ouvrir la page d’installation Android sur Expo"></a>
<br><strong>Android · APK de test</strong>
</td>
<td>

**[Ouvrir la page d’installation Expo](https://expo.dev/accounts/admoujta/projects/fitlife-fitness-nutrition/builds/c3fa5ee7-84dd-4dbe-9696-6f33d30bb4a7)**

1. Sur Android, scanne le QR code ou ouvre le lien.
2. Télécharge l’APK depuis la page du projet Expo.
3. Ouvre le fichier et confirme l’installation de FitLife.

Cette version fonctionne sans Expo Go. Le QR code correspond à la compilation Android n° 2 du profil `preview` (v3.0.0). Expo indique une expiration de l’artefact le 3 janvier 2027.

</td>
</tr>
</table>

L’APK et [FitLife Web](https://admoujta.github.io/fitlife-fitness-nutrition/) utilisent la même [API Django sur Vercel](https://fitlife-v3-api.vercel.app/api/health/). Utilise le même compte pour retrouver tes séances, tes repas et tes objectifs. Pour cette démonstration académique, privilégie des données de test.

- **Android** — Connexion, reprise de session et recherche par saisie du code-barres vérifiées sur un émulateur Android 15.
- **iPhone** — Le profil EAS `preview` utilise aussi l’API publique. L’installation sur iPhone nécessite une compilation iOS signée.

<details>
<summary>Vérifier le fichier APK n° 2</summary>

Empreinte SHA-256 de l’APK signé

```text
c954d3fbf982d0304c9bc0f07008e8f1d7af55083fab20b099385c85b9328c35
```
</details>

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

## Architecture

```mermaid
flowchart LR
    A["Expo · React Native<br/>Android / iOS / Web"] --> B["Client Axios<br/>Session JWT"]
    B --> C["API Django REST · Vercel"]
    C --> D[("PostgreSQL · Neon")]
    C -->|Code-barres| E["Open Food Facts"]
```

Les écrans utilisent un client HTTP partagé. Django contrôle les accès aux données personnelles et conserve les journaux dans PostgreSQL. Les préférences de rappel sont synchronisées avec le serveur. Le téléphone programme les notifications localement selon les autorisations accordées.

| Couche | Points d’entrée |
| --- | --- |
| Navigation et écrans | [Expo Router](src/app/) · [Écrans](src/screens/) · [Composants](src/components/) |
| Données et session | [Services](src/services/) · [Contextes](src/context/) |
| API métier | [Comptes](backend/accounts/) · [Sport](backend/workouts/) · [Nutrition](backend/nutrition/) · [Suivi](backend/progress/) |
| Exploitation | [Docker Compose](compose.yaml) · [Scripts](scripts/) · [GitHub Actions](.github/workflows/) |

<a id="installation"></a>

## Démarrage local

Sur macOS ou Linux, prépare Git, Node.js et npm compatibles avec Expo SDK 58, Python 3.13 et Docker Compose. Démarre Docker avant de lancer PostgreSQL.

### 1. Préparer le projet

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

### 2. Configurer les deux environnements

| Fichier local | Valeurs à renseigner |
| --- | --- |
| `backend/.env` | Génère une clé `DJANGO_SECRET_KEY` et un mot de passe `POSTGRES_PASSWORD` distincts. Reprends ce mot de passe dans `DATABASE_URL` en respectant l’encodage des URL. |
| `.env.local` | Pour Expo Web sur le même ordinateur, utilise `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001/api/`. |

Pour générer chaque valeur privée séparément, exécute deux fois la commande suivante.

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Conserve ces valeurs dans le fichier local du serveur. Les variables `EXPO_PUBLIC_*` sont lisibles dans l’application. Consulte le [guide PostgreSQL](backend/README.md) si un volume existe déjà.

### 3. Initialiser les données et lancer le Web

Depuis la racine du projet, avec l’environnement Python activé, exécute les commandes suivantes.

```bash
docker compose --env-file backend/.env up -d --wait db
python backend/manage.py migrate
python backend/manage.py seed_reference_foods
python backend/manage.py seed_exercises
./scripts/start-dev.sh
```

Ouvre [FitLife Web](http://localhost:8081) et crée ton compte. Vérifie [la santé de l’API](http://127.0.0.1:8001/api/health/) en cas de problème. Si le script sélectionne un autre port, utilise l’adresse affichée dans le terminal.

**Pour les démarrages suivants**, lance `./scripts/start-dev.sh` depuis la racine. Après une mise à jour contenant de nouvelles migrations, exécute `backend/.venv/bin/python backend/manage.py migrate` avec PostgreSQL actif.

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

Exécute les contrôles depuis la racine, avec PostgreSQL actif et l’environnement Python activé.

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

La validation de cette version comprend **97 tests Django et 49 tests JavaScript réussis**, ainsi que les exports Web, Android et iOS. Le parcours de scan a été testé dans Chrome avec une vidéo simulée et une requête réelle à Open Food Facts. La caméra et les notifications restent à valider sur téléphone physique.

<a id="equipe"></a>

## Équipe

Projet académique réalisé par cinq membres à l’EMSI Casablanca.

| Membre | Contribution principale |
| --- | --- |
| [@mouaddaryf-web](https://github.com/mouaddaryf-web) | Authentification et profil |
| [@hamzaaitsalah9-arch](https://github.com/hamzaaitsalah9-arch) | Entraînements et exercices |
| [@mehdithegoat69](https://github.com/mehdithegoat69) | Nutrition et journal alimentaire |
| [@leAymsLamloum](https://github.com/leAymsLamloum) | Tableau de bord, objectifs et progression |
| [Moujtahid Adam · @admoujta](https://github.com/admoujta) | Coordination, architecture backend, intégration et déploiement |

Pour contribuer, crée une branche depuis `develop`, ajoute les tests liés au changement et ouvre une pull request vers `develop`. Indique les migrations éventuelles et joins une capture pour les changements d’interface.

## Documentation et sources

- [Contrat API](docs/api.md) · [Configuration Django](backend/README.md) · [Vercel et Neon](docs/vercel.md) · [Render](docs/render.md)
- [Identité visuelle et écrans V2](docs/fitlife-v2.md) · [Compte et profil](docs/auth-integration.md) · [Fonctionnalités mobiles V3](docs/fitlife-v3.md)
- Les aliments de référence proviennent de [USDA FoodData Central](https://fdc.nal.usda.gov/). Les fiches scannées utilisent les données des [contributeurs Open Food Facts](https://world.openfoodfacts.org/terms-of-use) sous ODbL, avec les images sous CC BY-SA.

<div align="center">

[Retour en haut](#fitlife) · [Contributeurs](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors) · [Signaler un problème](https://github.com/admoujta/fitlife-fitness-nutrition/issues)

</div>
