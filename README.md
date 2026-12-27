<a id="top"></a>

<div align="center">

<img src="assets/brand/logo.png" width="120" alt="FitLife" />

# FITLIFE

### Fitness. Nutrition. Intelligence.

**Un seul espace pour bouger, mieux manger et suivre ses progrès.**

Application multiplateforme · Android · iOS · Web

[![Release](https://img.shields.io/badge/RELEASE-4.0.0-8B5CF6?style=for-the-badge)](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0)
[![Web](https://img.shields.io/badge/WEB-Ouvrir-8B5CF6?style=for-the-badge&logo=googlechrome&logoColor=white)](https://admoujta.github.io/fitlife-fitness-nutrition/)
[![Android](https://img.shields.io/badge/ANDROID-APK-16A34A?style=for-the-badge&logo=android&logoColor=white)](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk)
[![iOS](https://img.shields.io/badge/iOS-Safari-21262D?style=for-the-badge&logo=apple&logoColor=white)](https://admoujta.github.io/fitlife-fitness-nutrition/)

![Expo](https://img.shields.io/badge/Expo-SDK%2058-090B14?logo=expo)
![Django](https://img.shields.io/badge/Django-5.2-092E20?logo=django)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![AI](https://img.shields.io/badge/AI-Qwen3--VL-8B5CF6)
[![API](https://img.shields.io/badge/API-Readiness-090B14?logo=vercel)](https://fitlife-v3-api.vercel.app/api/ready/)

[Découvrir](#découvrir-la-v4) · [Installer](#android) · [Intelligence artificielle](#intelligence-artificielle) · [Architecture](#architecture) · [Développer](#installation) · [Tests](#vérifications) · [Équipe](#equipe)

**EMSI Casablanca — Projet de développement mobile · 2026–2027**

</div>

---

<div align="center">

| Exercices animés | Aliments de référence | Rappels locaux | Tests automatisés réussis |
| :---: | :---: | :---: | :---: |
| **39** | **67** | **8** | **304** |

<sub>168 tests Django et 136 tests JavaScript issus des validations V4.</sub>

</div>

## Découvrir la V4

| Tableau de bord | Sommeil | Squat en 3D | Arabe |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/v4/accueil-v4.png" alt="Accueil V4" width="200"> | <img src="docs/screenshots/v4/sommeil-v4.png" alt="Journal de sommeil" width="200"> | <img src="docs/screenshots/v4/mouvement-squat.png" alt="Squat au point bas" width="200"> | <img src="docs/screenshots/v4/arabe-v4.png" alt="Lecture de droite à gauche" width="200"> |

Captures Web sur données de test. Les 39 exercices disposent d’une démonstration articulée. L’application propose huit rappels locaux, trois langues dont l’arabe RTL, et les thèmes clair, sombre et automatique.

La V4 est publiée en production. Le Coach IA s’appuie sur Qwen3-VL 4B et un [agent privé](docs/agent-prive.md). L’accès est automatiquement accordé aux nouveaux comptes actifs lorsque la configuration de production le permet.

[Coach et Vision](docs/ai.md) · [Moteur 3D](docs/fitness-v4.md) · [Langues et RTL](docs/i18n.md) · [Sécurité](docs/security.md) · [API](docs/api.md)

<a id="android"></a>

## Installer FitLife V4

<div align="center">

| Android | iPhone et Web |
| :---: | :---: |
| <a href="https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk"><img src="docs/qrcodes/android-v4.png" width="190" alt="QR APK Android V4" /></a> | <a href="https://admoujta.github.io/fitlife-fitness-nutrition/"><img src="docs/qrcodes/web-v4.png" width="190" alt="QR FitLife Web" /></a> |
| **[Télécharger l’APK signé](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk)** | **[Ouvrir FitLife](https://admoujta.github.io/fitlife-fitness-nutrition/)** |
| Build 3 · environ 59 Mo | Safari, Chrome ou navigateur compatible |

</div>

**Android :** télécharge l’APK, autorise temporairement l’installation depuis la source utilisée si nécessaire, puis ouvre FitLife. Le certificat de signature correspond à celui de la V3. La recette physique V4 reste à compléter.

**iPhone :** ouvre le lien dans Safari, puis Partager → Sur l’écran d’accueil. La version native V4 a été installée et ouverte via Xcode sur iPhone 14 ; aucun IPA V4 public ni distribution App Store ne sont proposés actuellement.

**Web :** accès immédiat avec le même compte et les mêmes données de production.

<details>
<summary>Intégrité du fichier Android (SHA-256)</summary>

```text
f8fe32ae2f4a1fb00ace1a6dec7c1ddd8e89ed6e1352b7f9dbeaa52995ad31b9
```

```bash
shasum -a 256 FitLife-v4.0.0.apk
```

[Release officielle V4](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0)

</details>

## Intelligence artificielle

| Coach conversationnel | Vision alimentaire |
| --- | --- |
| Questions, recommandations et programmes personnalisables | Analyse de photos et estimation nutritionnelle |
| Confirmation du programme avant son utilisation | Ajustement et confirmation du repas avant enregistrement |

Le modèle multimodal **Qwen3-VL 4B**, exécuté par Ollama sur un Mac privé, fournit les réponses via un relais chiffré. Les nouveaux comptes actifs sont autorisés automatiquement en production. Les estimations alimentaires ne remplacent pas une mesure précise ni un avis médical.

> [!NOTE]
> Le service IA dépend de la disponibilité du Mac et de son agent. Quotas : 20 requêtes par utilisateur et 100 globalement par période de 24 heures. Le consentement reste nécessaire. L’autorisation des anciens comptes est à vérifier.

[Documentation IA](docs/ai.md) · [Agent privé](docs/agent-prive.md) · [Sécurité](docs/security.md)

--- 

## Le projet

FitLife réunit le suivi des entraînements, le journal alimentaire et les objectifs personnels dans une interface commune. Le tableau de bord rend les données du quotidien accessibles, tandis que les historiques aident à consulter l’évolution de son activité sur plusieurs périodes.

L’application React Native utilise une API Django REST partagée et une base PostgreSQL distante. Les utilisateurs peuvent accéder à leurs données depuis le navigateur, Android et une installation iOS signée, avec le même compte.

<div align="center">

| Tableau de bord | Fitness | Nutrition | Progression |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/v2/dashboard-sombre.png" width="190" alt="Tableau de bord et anneaux" /> | <img src="docs/screenshots/v2/workouts-sombre.png" width="190" alt="Entraînements" /> | <img src="docs/screenshots/v3/product-dark.png" width="190" alt="Produit et code-barres" /> | <img src="docs/screenshots/v2/progress-sombre.png" width="190" alt="Statistiques et progression" /> |

<sub>Midnight Neon · Captures Web des versions V2 et V3 · <a href="docs/fitlife-v3.md">Galerie des fonctionnalités mobiles</a></sub>

</div>

## Parcours utilisateur V4

| Écran | Actions disponibles |
| --- | --- |
| **Accueil** | Lire les anneaux d’activité, consulter le bilan de la semaine et accéder aux actions rapides. |
| **Entraînements** | Filtrer 39 exercices, enregistrer les séries, chronométrer la récupération et reprendre une séance. |
| **Nutrition** | Choisir parmi 67 aliments de référence, scanner un produit, ajuster les grammes et enregistrer un repas. |
| **Progression** | Comparer 7, 30 ou 90 jours, sélectionner une date et suivre volume, sommeil, poids et hydratation. |
| **Objectifs** | Ajuster les cibles personnelles et consulter les badges obtenus. |
| **Profil** | Modifier son compte, choisir la langue et le thème, régler huit types de rappels locaux et activer la biométrie sur appareil compatible. |
| **Sport** | Manipuler la silhouette, filtrer par muscle, consulter les guides et choisir ses favoris. |
| **Sommeil** | Depuis l’accueil, saisir une nuit, comparer 7, 30 ou 90 jours et relire ses notes. |
| **Coach** | Gérer ses fils, demander un plan, confirmer les dates, démarrer une séance puis saisir ses séries réelles. La génération exige un fournisseur autorisé. |
| **Vision** | Depuis Nutrition, prévisualiser une photo, consentir à l’analyse si disponible, ajuster puis confirmer le repas. |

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
flowchart LR
    Web["Web · GitHub Pages"] -->|HTTPS + JWT| API["Django REST · Vercel"]
    App["Android / iOS · Expo"] -->|HTTPS + JWT| API
    API -->|TLS| PG[("PostgreSQL · Neon")]
    API --> OFF["Open Food Facts"]
    API --> Queue["Relais IA · file chiffrée"]
    Agent["Agent privé Mac"] -->|HTTPS sortant| Queue
    Agent -->|Localhost| Model["Ollama · Qwen3-VL 4B"]
    App --- OS["Biométrie · SecureStore · rappels"]
    CI["GitHub Actions"] -.-> Web
```

| Couche | Technologies / hébergement | Responsabilité |
| --- | --- | --- |
| Application | React Native, Expo SDK 58, Expo Router, Axios | Écrans mobiles et Web, navigation et gestion des requêtes |
| Backend | Python 3.13, Django 5.2, Django REST Framework | Validation et logique métier |
| Authentification | Simple JWT, SecureStore, LocalAuthentication | Session et contrôle des accès |
| Base de données | PostgreSQL 17, Neon | Persistance relationnelle et isolation des comptes |
| Infrastructure | Vercel Hobby, Neon Free, GitHub Pages | API HTTPS, stockage et client Web. Les builds de développement sont locaux. |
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

Pour le développement, utiliser une API et une base isolées. L’URL de base de production V4 est `https://fitlife-v3-api.vercel.app/api/`.

| Méthode | Endpoint | Utilisation |
| --- | --- | --- |
| GET | `/api/health/` | Disponibilité de Django |
| GET | `/api/ready/` | Connexion PostgreSQL |
| GET | `/api/docs/` et `/api/schema/` | Swagger et OpenAPI, personnel administrateur hors développement |
| GET / POST | `/api/ai/programs/` | Plans confirmés et dates |
| POST | `/api/ai/sessions/{id}/start/` | Ouvrir une séance planifiée |
| POST | `/api/auth/register/` | Inscription |
| POST | `/api/auth/token/` | Connexion JWT |
| POST | `/api/auth/token/refresh/` | Renouvellement |
| GET / PATCH | `/api/profile/` | Profil personnel |
| GET / POST | `/api/workouts/sessions/` | Séances |
| GET / POST | `/api/nutrition/entries/` | Journal alimentaire |
| GET / PUT / PATCH | `/api/progress/goals/` | Objectifs personnels |
| GET / POST | `/api/nutrition/scans/` | Historique et recherche de produits |
| POST | `/api/auth/logout/` | Révocation du jeton de renouvellement |
| GET / PATCH | `/api/preferences/` | Langue |
| GET | `/api/sleep/` | Journal et statistiques |
| POST | `/api/ai/conversations/{id}/messages/` | Question du Coach avec consentement |
| POST | `/api/ai/vision/` puis `/api/ai/vision/{id}/confirm/` | Estimation, puis repas confirmé |
| GET | `/api/ai/status/` | État du fournisseur et quota |
| GET / PUT | `/api/profile/reminders/` | Préférences de rappel |

Consulte le [contrat API complet](docs/api.md) pour les formats JSON, les permissions, la pagination et les erreurs.

<a id="getting-started"></a>
<a id="installation"></a>

## Démarrage local

### Développer la V4 sur une base isolée

Utilise un nouveau répertoire et une base de test indépendante de V3. Le fichier Compose utilise le nom fixe `fitlife-postgres` et le port `5433`. Si cette instance existe déjà, utilise une instance de test indépendante et adapte le nom, le port et le volume dans une copie locale de la configuration. Vérifie la destination de `DATABASE_URL` avant toute migration. Laisse `FITLIFE_AI_PROVIDER=disabled` et `FITLIFE_AI_KEY` vide.

Sur macOS ou Linux, prépare Git, Node.js et npm compatibles avec Expo SDK 58, Python 3.13 et Docker Compose. Démarre Docker avant de lancer PostgreSQL.

#### 1. Préparer le projet

```bash
git clone https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
git switch main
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

Génère des secrets indépendants avec ton gestionnaire de secrets. Hors debug, renseigne également `DJANGO_JWT_SIGNING_KEY`, distincte de `DJANGO_SECRET_KEY`. Conserve ces valeurs dans le fichier local du serveur. Les variables `EXPO_PUBLIC_*` sont lisibles dans l’application. Consulte le [guide PostgreSQL](backend/README.md) si un volume existe déjà.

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

**Pour une soutenance sans coût d’API**, installer le [modèle local](docs/ai.md#ollama-local) et lancer le serveur Ollama avec le cloud désactivé. Démarrer ensuite le script avec `FITLIFE_AI_PROVIDER=ollama ./scripts/start-dev.sh` sur une base locale.

**Pour les démarrages locaux suivants**, lance `./scripts/start-dev.sh` depuis la racine. Après une mise à jour contenant de nouvelles migrations, exécute `backend/.venv/bin/python backend/manage.py migrate` avec PostgreSQL actif.

<details>
<summary><strong>Dépannage mobile et déploiement</strong></summary>

| Symptôme | Vérification |
| --- | --- |
| L’APK s’ouvre mais la connexion échoue | Depuis le téléphone, teste le chemin `/api/health/` du serveur HTTPS. Sur un téléphone physique, `127.0.0.1` désigne le téléphone lui-même. |
| Le Web fonctionne mais l’APK utilise une ancienne API | Vérifie `EXPO_PUBLIC_API_URL` dans l’environnement EAS `preview`. Après correction, publie une nouvelle version de l’APK et actualise le QR code correspondant. |
| Compose indique que le mot de passe manque | Vérifie `POSTGRES_PASSWORD` et lance Compose avec `--env-file backend/.env`. |
| Le scanner ne lit aucun produit | Vérifie la permission caméra, puis essaie la saisie manuelle du code-barres. |
| Le rappel ne se déclenche pas | Vérifie l’autorisation système, le jour et l’heure du rappel sur le téléphone. |

Le [guide Vercel et Neon](docs/vercel.md) décrit le déploiement de production. GitHub Actions et EAS `preview` utilisent `EXPO_PUBLIC_API_URL=https://fitlife-v3-api.vercel.app/api/`. Les secrets restent côté serveur. Le [guide Render](docs/render.md) reste disponible.

</details>

## Vérifications

| Contrôle V4 | Résultat local du 27 décembre 2026 |
| --- | --- |
| Django et PostgreSQL 17 | 168 tests réussis. Sept migrations et seconde restauration vérifiées sur une copie V3 |
| JavaScript | 136 tests réussis dont 55 sur le moteur anatomique |
| Expo | TypeScript, ESLint, Doctor 20/20, exports Web, iOS et Android |
| API | [OpenAPI 3.0.3](docs/openapi-v4.yaml) validé, 49 chemins et 79 opérations |
| Production | Déploiement Vercel et sonde ready confirmés ; inscription avec accès IA testée |
| À valider | [Recette physique complète](docs/recette-mobile-v4.md) et contrôle des anciens comptes |

Le [rapport de validation](docs/release-v4.md) distingue les essais réels, les simulations et les conditions de diffusion. [Préparation Vercel et Neon](docs/vercel.md) · [Historique](CHANGELOG.md)

<details>
<summary>Historique des validations V3</summary>

Dernière validation documentée de la livraison V3, 20 décembre 2026. Les résultats automatisés sont documentés dans la [PR de mise en production #38](https://github.com/admoujta/fitlife-fitness-nutrition/pull/38).

| Contrôle | Résultat |
| --- | --- |
| Django et PostgreSQL | 97/97 tests réussis |
| JavaScript | 49/49 tests réussis |
| TypeScript, ESLint | Réussis |
| Expo Doctor | 20/20 contrôles réussis |
| Exports Web, Android et iOS | Réussis |
| API publique | Authentification JWT, isolation entre comptes et persistance vérifiées |
| Android 15 | Installation et connexion vérifiées sur émulateur |
| Web hébergé | Fonctionnement confirmé par le responsable du projet |
| Android physique | Installation et accès à l’API publique confirmés par le responsable du projet |
| Caméra et notifications natives | Validation détaillée sur téléphone à compléter |
| iOS physique | Installation directe Xcode et installation de l’IPA après signature personnelle confirmées sur iPhone 14 par le responsable du projet |

</details>

<details>
<summary><strong>Reproduire les contrôles locaux de V4</strong></summary>

Exécute les commandes depuis la racine avec PostgreSQL local actif et l’environnement Python activé.

```bash
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
python backend/manage.py migrate --check
python backend/manage.py spectacular --validate --fail-on-warn --file /tmp/fitlife-openapi.yml
(cd backend && DEBUG=True python manage.py test --noinput)
node --experimental-test-module-mocks --test tests/*.test.mjs
npx tsc --noEmit
npx expo lint --no-cache
npx --yes expo-doctor@1.21.9
npm audit
python -m pip check
```

Vérification locale du serveur de développement.

```bash
curl -fsS http://127.0.0.1:8001/api/health/
curl -fsS http://127.0.0.1:8001/api/ready/
```

La sonde health confirme que Django répond et ready vérifie la connexion PostgreSQL. Une écriture et sa relecture complètent ce contrôle.

</details>

## Publication et exploitation de la V4

- **Web** — GitHub Actions construit le site avec `EXPO_PUBLIC_API_URL` configurée et publie GitHub Pages depuis `main`.
- **Backend** — Vercel exécute Django en région Francfort (`fra1`) et utilise la connexion PostgreSQL Neon avec TLS. Les migrations sont exécutées séparément selon le [guide de production](docs/vercel.md).
- **Android** — Le profil EAS `preview` produit un APK signé. Après changement d’URL ou de configuration native, reconstruire l’APK et publier une nouvelle release avec ses empreintes et QR codes.
- **iOS** — Installation native via Xcode ; accès public via Safari.
- **Versions** — APK V4 signé, empreinte SHA-256 documentée et QR codes actualisés.
- **Sécurité** — Requêtes HTTPS, JWT, contrôles de propriété, CORS de production et secrets conservés exclusivement côté serveur. Les variables `EXPO_PUBLIC_*` sont publiques.
- **Limites** — Démarrage à froid possible sur les offres gratuites ; disponibilité de l’agent IA, recette physique Android V4, caméra et notifications à compléter.

<a id="equipe"></a>

## Équipe et contributions

Projet académique en développement mobile, réalisé par cinq membres à l’EMSI Casablanca. Le tableau reprend les responsabilités historiques. Les travaux transversaux sont détaillés dans le [rapport initial](docs/validation-v4-26-decembre.md) et le [bilan V4](docs/release-v4.md).

| Membre | Contribution principale |
| --- | --- |
| [Mouaad Daryf · @mouaddaryf-web](https://github.com/mouaddaryf-web) | Authentification et profil |
| [Hamza Ait Saleh · @hamzaaitsalah9-arch](https://github.com/hamzaaitsalah9-arch) | Fitness, séances et exercices |
| [Aaquil Mehdi · @mehdithegoat69](https://github.com/mehdithegoat69) | Nutrition et journal alimentaire |
| [Aymen Lamloum · @leAymsLamloum](https://github.com/leAymsLamloum) | Dashboard, objectifs et progression |
| **[Moujtahid Adam · @admoujta](https://github.com/admoujta)** | **Chef de projet — Architecture, backend, coordination, intégration et mise en production** |

[Voir l’historique des contributions](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors)

Pour contribuer, crée une branche depuis `develop`, ajoute les tests liés au changement et ouvre une pull request vers `develop`. Indique les migrations éventuelles et joins une capture pour les changements d’interface.

## Documentation et sources

- [Installation V4](#android) · [Release v4.0.0](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0) · [Notes de version](docs/notes-v4.0.0.md) · [Soutenance](docs/soutenance-emsi.md)
- [Contrat API](docs/api.md) · [Configuration Django](backend/README.md) · [Vercel et Neon](docs/vercel.md) · [Render](docs/render.md)
- [Identité visuelle et écrans V2](docs/fitlife-v2.md) · [Compte et profil](docs/auth-integration.md) · [Fonctionnalités mobiles V3](docs/fitlife-v3.md)
- Les aliments de référence proviennent de [USDA FoodData Central](https://fdc.nal.usda.gov/). Les fiches scannées utilisent les données des [contributeurs Open Food Facts](https://world.openfoodfacts.org/terms-of-use) sous ODbL, avec les images sous CC BY-SA.

- [Licence MIT du dépôt (notice Expo)](LICENSE)

<div align="center">

[Retour en haut](#top) · [Contributeurs](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors) · [Signaler un problème](https://github.com/admoujta/fitlife-fitness-nutrition/issues)

</div>
