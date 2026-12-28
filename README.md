<a id="top"></a>

<div align="center">

<img src="assets/brand/logo.png" width="104" alt="Logo FitLife">

# FitLife V4

**Entraînements, repas et sommeil dans un même journal.**

Explorez un mouvement en 3D, enregistrez vos séries et retrouvez votre bilan sur téléphone ou sur le Web.

[![Ouvrir FitLife Web](https://img.shields.io/badge/Ouvrir_FitLife-Web_et_iPhone-7045CE?style=for-the-badge&logo=googlechrome&logoColor=white)](https://admoujta.github.io/fitlife-fitness-nutrition/)
[![Télécharger l’APK Android signé](https://img.shields.io/badge/Android-APK_sign%C3%A9-166534?style=for-the-badge&logo=android&logoColor=white)](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk)
[![Version 4.0.0 sur GitHub](https://img.shields.io/badge/GitHub-v4.0.0-171923?style=for-the-badge&logo=github&logoColor=white)](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0)

[![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-15172C?style=flat-square&logo=react&logoColor=61DAFB)](#stack)
[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-15172C?style=flat-square&logo=expo&logoColor=white)](#stack)
[![Django 5.2](https://img.shields.io/badge/Django-5.2-15172C?style=flat-square&logo=django&logoColor=65DBA9)](#stack)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-15172C?style=flat-square&logo=postgresql&logoColor=86BEFF)](#stack)
[![Ollama Qwen3-VL 4B](https://img.shields.io/badge/Ollama-Qwen3--VL_4B-15172C?style=flat-square&logo=ollama&logoColor=C2FF53)](#stack)

[Découvrir](#decouvrir) · [Installer](#android) · [Comprendre l’IA](#ia) · [Stack](#stack) · [Architecture](#architecture) · [Développer](#installation) · [Tests](#tests) · [Équipe](#equipe)

<img src="docs/screenshots/v4/accueil-v4.png" width="23%" alt="Bilan quotidien et raccourcis de l’accueil">
<img src="docs/screenshots/v4/mouvement-squat.png" width="23%" alt="Guide du squat avec les muscles sollicités">
<img src="docs/screenshots/v4/sommeil-v4.png" width="23%" alt="Durées de sommeil au fil de la semaine">
<img src="docs/screenshots/v4/arabe-v4.png" width="22%" alt="Tableau de bord en arabe, de droite à gauche">

<sub>Captures Expo Web en format mobile · Français, anglais et arabe · Thèmes clair, sombre et automatique</sub>

</div>

<a id="decouvrir"></a>

<a id="parcours-utilisateur-v4"></a>

## Découvrir la V4

Pour un premier essai, créez un compte et ouvrez **Entraînements → Explorer les exercices → Squat → Voir le mouvement**. Faites pivoter le modèle, passez au ralenti, puis revenez à la séance pour enregistrer une série. Terminez la séance et ouvrez le bilan pour voir ce qui a changé.

| Module | À essayer |
| --- | --- |
| **Compte et profil** | Choisir la langue, le thème et ses objectifs. Sur mobile compatible, activer le verrouillage biométrique après une première connexion. |
| **Fitness** | Filtrer **39 exercices animés** par groupe musculaire, enregistrer les répétitions, la charge ou la durée et retrouver la séance dans l’historique. |
| **Nutrition** | Rechercher un aliment, scanner un code-barres ou faire analyser une photo. Vérifier les portions avant d’ajouter le repas au journal. |
| **Progression** | Comparer deux périodes, consulter le sommeil, le poids et l’hydratation, ou programmer l’un des **8 rappels** sur mobile. |
| **Intégration et IA** | Demander au Coach un programme de deux séances. Confirmer les dates, puis ouvrir une séance prévue. Seules les séances terminées comptent dans le bilan d’activité. |

<details>
<summary><strong>Voir les guides du squat, du tirage vertical et du rameur</strong></summary>

| Squat | Tirage vertical | Rameur |
| :---: | :---: | :---: |
| <img src="docs/screenshots/v4/mouvement-squat.png" width="230" alt="Squat en flexion"> | <img src="docs/screenshots/v4/mouvement-tirage.png" width="230" alt="Tirage vertical à la poulie"> | <img src="docs/screenshots/v4/mouvement-rameur.png" width="230" alt="Phase de tirage au rameur"> |

Le **vert** indique les muscles principaux et le **cyan** les muscles secondaires. Glissez horizontalement pour tourner le modèle à 360°. Utilisez les flèches pour examiner une phase ou choisissez une vitesse de 0,5×, 1× ou 1,5×. Le lecteur propose aussi le plein écran, un zoom jusqu’à 3× et une vue 2D.

Ces animations illustrent les mouvements. Leur exactitude biomécanique n’a pas fait l’objet d’une validation indépendante.

[Catalogue et contrôles des 39 mouvements](docs/fitness-v4.md) · [Tests du moteur](tests/fitness3d.test.mjs)

</details>

<a id="android"></a>

## Installer FitLife ou l’ouvrir en ligne

| Android | Web et iPhone |
| :---: | :---: |
| <a href="https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk"><img src="docs/qrcodes/android-v4.png" width="166" alt="QR code de téléchargement de l’APK Android V4"></a> | <a href="https://admoujta.github.io/fitlife-fitness-nutrition/"><img src="docs/qrcodes/web-v4.png" width="166" alt="QR code de l’application Web FitLife"></a> |
| [**Télécharger l’APK 4.0.0**](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v4.0.0/FitLife-v4.0.0.apk) | [**Ouvrir FitLife**](https://admoujta.github.io/fitlife-fitness-nutrition/) |
| Build 3 signé · Sans Expo Go | Navigateur · Aucune installation requise |

Sur **iPhone**, ouvrez le site dans Safari et utilisez **Partager → Sur l’écran d’accueil** pour créer un raccourci. Le QR code ouvre le Web. Pour tester Face ID et les notifications natives, utilisez un [client iOS signé avec Xcode](docs/recette-mobile-v4.md). Aucun IPA V4 public n’est proposé ici.

<details>
<summary><strong>Android · Vérifier le téléchargement et la signature</strong></summary>

Téléchargez le fichier depuis la [publication GitHub v4.0.0](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0). Le nom du paquet est `com.admoujta.fitlife`.

Depuis le répertoire de téléchargement, calculez l’empreinte du **fichier** avec `shasum -a 256 FitLife-v4.0.0.apk` sur macOS ou `sha256sum FitLife-v4.0.0.apk` sur Linux. Comparez-la à la valeur publiée avant installation.

```text
f8fe32ae2f4a1fb00ace1a6dec7c1ddd8e89ed6e1352b7f9dbeaa52995ad31b9
```

Avec les outils du SDK Android, `apksigner verify --print-certs FitLife-v4.0.0.apk` contrôle la signature. Le certificat de la V4 et du build 2 de la V3 a pour empreinte SHA-256 `a3e81e89eddcda1021102b8ff3c84e25aa2f9ece2bbb1bae02cc1b211cb9b316`.

</details>

<a id="ia"></a>

## Coach IA et Nutrition Vision

**Le Coach** conserve le fil de la discussion. Une question comme « Peux-tu répartir ma séance sur deux jours ? » peut aboutir à une proposition de programme. Le membre choisit ensuite de l’enregistrer.

**Nutrition Vision** propose une liste d’aliments à partir d’une photo. Une même image peut correspondre à plusieurs portions. Le membre corrige les aliments et les quantités, puis confirme le repas. La confirmation met à jour le journal et le tableau de bord.

| Environnement | Où s’exécute le modèle ? | Conditions |
| --- | --- | --- |
| [Application publiée](https://admoujta.github.io/fitlife-fitness-nutrition/) | Un agent privé sur Mac récupère les tâches depuis Django et utilise Ollama. | Compte autorisé, consentement, quota disponible et agent connecté. [Fonctionnement de l’agent](docs/agent-prive.md) |
| Copie locale de `develop` | Django appelle Ollama sur la machine de développement. | IA désactivée par défaut. [Configuration locale](#ollama) |

**Accès des membres.** Avec `FITLIFE_AI_PROVIDER=private_mac` et `FITLIFE_AI_AUTO_ENABLE=yes`, Django ajoute les nouveaux comptes actifs au groupe `fitlife-private-mac` à l’inscription. Les comptes existants conservent leurs droits. L’autorisation ne remplace pas le consentement. Le [guide de l’agent](docs/agent-prive.md) décrit la configuration du relais.

Si l’agent est hors ligne, vous pouvez toujours ajouter un repas manuellement et enregistrer vos séances lorsque l’API est disponible. La [sonde de disponibilité](https://fitlife-v3-api.vercel.app/api/ready/) contrôle la connexion du serveur à PostgreSQL. Elle ne confirme pas que le modèle répond.

> [!IMPORTANT]
> Le traitement sur le Mac demande un consentement spécifique. Django et le Mac accèdent au contenu pendant le calcul. Pour une démonstration, utilisez un compte fictif et une photo publique sans personne identifiable. [Confidentialité et fournisseurs](docs/ai.md) · [Sécurité](docs/security.md)

<a id="stack"></a>

## Stack technique

| Couche | Technologies | Rôle dans FitLife |
| --- | --- | --- |
| **Application** | React 19.3 · React Native 0.88.2 · Expo SDK 58 · Expo Router · React Native Web | Partager les écrans et la navigation entre Android, iOS et le Web. |
| **Mouvements** | JavaScript · React Native SVG 15.16 | Calculer la position des articulations et projeter le squelette à l’écran selon l’angle choisi. |
| **Fonctions natives** | Expo Camera · Image Picker · Notifications · Local Authentication · SecureStore | Scanner un produit, choisir une photo, programmer les rappels et protéger la session mobile. |
| **API** | Python 3.13 · Django 5.2.20 · Django REST Framework 3.18.3 · Axios | Valider les saisies et synchroniser les journaux du membre. |
| **Accès et contrat** | Simple JWT · drf-spectacular · OpenAPI · Swagger UI | Renouveler les jetons et documenter les requêtes et les réponses. |
| **Données** | PostgreSQL 17 · Psycopg 3 · Docker Compose · Neon | Utiliser une base isolée en local et enregistrer les repas confirmés en transaction sur le serveur. |
| **IA et images** | Ollama · Qwen3-VL 4B Instruct · PyNaCl · simplejpeg · NumPy | Préparer les JPEG, chiffrer les échanges avec l’agent et générer les propositions du Coach et de Vision. |
| **Qualité et livraison** | Node.js 26 · TypeScript · ESLint · GitHub Actions · GitHub Pages · Vercel | Vérifier le client et le serveur, publier le Web sur Pages et héberger Django sur Vercel. |

[Paquets du client](package.json) · [Dépendances Python](backend/requirements.txt) · [Profils EAS](eas.json) · [Workflow GitHub Actions](.github/workflows/deploy-pages.yml)

<a id="architecture-fitlife"></a>

## Architecture

```mermaid
flowchart LR
    W["Web · GitHub Pages"] -->|HTTPS| D["Django REST · Vercel"]
    M["Android et iOS · Expo"] -->|HTTPS| D
    D -->|TLS| P[("PostgreSQL · Neon")]
    D -->|Code-barres| F["Open Food Facts"]
    A["Agent privé · Mac"] -->|HTTPS sortant| D
    A -->|Boucle locale| O["Ollama · Qwen3-VL 4B"]
```

Les flèches indiquent qui ouvre la connexion dans **la version publiée**. Le Mac demande du travail au serveur. Aucun port Ollama n’est exposé au public. Django contrôle les droits du membre et conserve les tâches chiffrées dans PostgreSQL. Le client suit leur avancement sans garder une requête ouverte pendant tout le calcul.

**Exemple de reprise.** Si la connexion se coupe après l’enregistrement d’un repas, l’application réutilise le même identifiant de demande. Le serveur reconnaît l’opération déjà traitée. Le journal ne compte qu’une seule fois les portions confirmées.

<details>
<summary><strong>Explorer le code et les routes de l’API</strong></summary>

| Dans le dépôt | Responsabilité |
| --- | --- |
| [src/screens](src/screens) · [src/components](src/components) | Écrans React Native et composants partagés, dont le [lecteur 3D](src/components/fitness). |
| [src/services](src/services) · [src/i18n](src/i18n) | Appels HTTP, traduction et mise en forme selon la langue. |
| [accounts](backend/accounts) · [workouts](backend/workouts) | Profil, préférences, sommeil, exercices et séries. |
| [nutrition](backend/nutrition) · [progress](backend/progress) | Journal, produits, objectifs et mesures. |
| [intelligence](backend/intelligence) | Conversations, programmes, analyses de repas et quotas. |
| [scripts](scripts) · [tests](tests) | Lancement local, compilation et tests du client. |

| Méthode | Chemin | Usage |
| --- | --- | --- |
| GET | `/api/health/` · `/api/ready/` | Distinguer la réponse de Django de la disponibilité de la base. |
| POST | `/api/auth/token/` · `/api/auth/token/refresh/` | Obtenir puis renouveler l’accès. |
| GET, PATCH | `/api/profile/` | Consulter ou modifier son profil. |
| GET, POST | `/api/workouts/sessions/` | Lister les séances ou en créer une. |
| GET, POST | `/api/nutrition/entries/` | Consulter le journal ou enregistrer une entrée. |
| GET, PUT, PATCH | `/api/progress/goals/` | Lire ou modifier les objectifs du membre. |
| GET | `/api/ai/status/` | Vérifier la disponibilité de l’IA et le quota du compte. |
| POST | `/api/ai/conversations/{id}/messages/` | Envoyer une question au Coach. |
| POST | `/api/ai/vision/` puis `/api/ai/vision/{id}/confirm/` | Analyser la photo puis confirmer les aliments corrigés. |

[Contrat API](docs/api.md) · [Schéma OpenAPI](docs/openapi-v4.yaml) · [Swagger local sur le port par défaut](http://127.0.0.1:8001/api/docs/)

</details>

<a id="getting-started"></a>
<a id="installation"></a>

## Démarrage local

Les commandes suivantes installent **`develop`** sur macOS ou Linux. La [CI](.github/workflows/deploy-pages.yml) utilise Node.js 26, Python 3.13 et PostgreSQL 17. Prévoyez Git, npm, Bash, `lsof` et Docker avec Compose. Le premier lancement fonctionne sans IA et sans clé d’API externe.

### 1. Installer les dépendances

```bash
git clone --branch develop https://github.com/admoujta/fitlife-fitness-nutrition.git
cd fitlife-fitness-nutrition
npm ci
python3.13 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
cp -n backend/.env.example backend/.env
cp -n .env.example .env.local
```

### 2. Configurer une base locale isolée

Dans `backend/.env`, renseignez `DJANGO_SECRET_KEY` et `POSTGRES_PASSWORD` avec deux valeurs différentes. Pour générer une valeur compatible avec une URL, exécutez `python -c "import secrets; print(secrets.token_urlsafe(64))"` séparément pour chaque champ. Reportez le mot de passe PostgreSQL à la place de `YOUR_URL_ENCODED_PASSWORD` dans `DATABASE_URL`.

| Fichier | Valeurs à vérifier |
| --- | --- |
| [backend/.env.example](backend/.env.example) → `backend/.env` | Base `fitlife` sur `127.0.0.1:5433`, `DEBUG=True` et `FITLIFE_AI_PROVIDER=disabled`. |
| [.env.example](.env.example) → `.env.local` | `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001/api/` pour le navigateur du même ordinateur. |

Les variables `EXPO_PUBLIC_*` sont visibles dans le client. Gardez les secrets côté serveur et hors du dépôt.

### 3. Initialiser les catalogues et démarrer

Le [fichier Compose](compose.yaml) utilise le conteneur `fitlife-postgres` et le port `5433`. Si une instance existe déjà, vérifiez son volume et la configuration active avant toute migration. Une variable `DATABASE_URL` déjà exportée dans le terminal peut prendre le dessus sur le fichier local.

```bash
docker compose --env-file backend/.env up -d --wait --no-recreate db
python backend/manage.py shell -c 'from django.conf import settings; d=settings.DATABASES["default"]; print(d["HOST"], d["PORT"], d["NAME"])'
```

Continuez uniquement si la destination affichée est la base de développement prévue, par défaut `127.0.0.1 5433 fitlife`.

```bash
python backend/manage.py migrate
python backend/manage.py seed_reference_foods
python backend/manage.py seed_exercises
./scripts/start-dev.sh
```

Ouvrez [localhost:8081](http://localhost:8081). Le script affiche le port retenu pour Django. Pour les lancements suivants, exécutez `./scripts/start-dev.sh` depuis la racine.

<a id="ollama"></a>

<details>
<summary><strong>Activer Ollama en local et tester le Coach</strong></summary>

Arrêtez le serveur Django précédent avant de changer de fournisseur. Après installation d’[Ollama](https://ollama.com/download), lancez le serveur dans un premier terminal si aucune instance ne tourne déjà.

```bash
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=2 ollama serve
```

Dans un second terminal, à la racine du dépôt, téléchargez le modèle lors du premier essai puis lancez FitLife.

```bash
export OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1
ollama pull qwen3-vl:4b-instruct
ollama list
FITLIFE_AI_PROVIDER=ollama FITLIFE_AI_KEY= FITLIFE_GEMINI_PAID_KEY= ./scripts/start-dev.sh
```

Vérifiez le fournisseur affiché dans le Coach. Si le modèle est refusé, comparez sa révision avec celle du [guide Ollama](docs/ai.md#ollama-local). Le serveur vérifie son empreinte avant l’envoi.

</details>

<details>
<summary><strong>Tester FitLife Dev sur téléphone</strong></summary>

Le client de développement utilise `com.admoujta.fitlife.dev`. Installez-le en suivant le [guide iPhone et Android](docs/recette-mobile-v4.md). Pour ce parcours sur Mac, le script mobile vérifie aussi la présence d’Ollama et du modèle local.

Sur un réseau Wi-Fi privé, avec PostgreSQL et Ollama démarrés, utilisez les commandes suivantes.

```bash
./scripts/start-mobile.sh --check
./scripts/start-mobile.sh
```

Le script utilise les ports 8001 et 8082. Sur téléphone, `127.0.0.1` désigne le téléphone lui-même. Le script sélectionne l’adresse locale du Mac. Réservez les échanges HTTP locaux aux données fictives.

</details>

<a id="tests"></a>

## Vérifications

La [publication V4](docs/release-v4.md) comptait 164 tests Django et 136 tests JavaScript. Les [quatre tests d’inscription](backend/accounts/tests.py) ajoutés après la publication portent le bilan à **304 tests réussis**.

<details>
<summary><strong>Voir le détail des contrôles V4</strong></summary>

Les tests du moteur font partie de la suite JavaScript. Les vérifications visuelles sont comptées séparément.

| Contrôle | Résultat documenté | Périmètre |
| --- | ---: | --- |
| Django | 168 tests réussis | API et persistance sur PostgreSQL 17 |
| JavaScript | 136 tests réussis | Dont 55 tests du moteur anatomique |
| Expo Doctor | 20/20 | Configuration du projet |
| Interface Web | 243 états | Trois langues, trois thèmes et petits écrans |
| Lecteur anatomique | 39 mouvements | 121 positions contrôlées par mouvement |

</details>

Pour vérifier votre copie, lancez les commandes depuis la racine avec PostgreSQL local actif et un utilisateur autorisé à créer une base de test.

```bash
(cd backend && .venv/bin/python manage.py check && .venv/bin/python manage.py test)
node --experimental-test-module-mocks --test tests/*.test.mjs
npx tsc --noEmit
npm run lint
npx --yes expo-doctor@1.21.9
```

Les gestes de bord, la biométrie, la caméra et la livraison des notifications application fermée nécessitent des essais sur appareil. [Matrice de recette mobile](docs/recette-mobile-v4.md) · [GitHub Actions](https://github.com/admoujta/fitlife-fitness-nutrition/actions)

<a id="equipe"></a>

## Équipe et contributions

**EMSI Casablanca · Développement mobile · Année universitaire 2026–2027**

| Membre | Contribution principale |
| --- | --- |
| [Mouaad Daryf · @mouaddaryf-web](https://github.com/mouaddaryf-web) | Authentification et profil |
| [Hamza Ait Saleh · @hamzaaitsalah9-arch](https://github.com/hamzaaitsalah9-arch) | Fitness, séances et exercices |
| [Aaquil Mehdi · @mehdithegoat69](https://github.com/mehdithegoat69) | Nutrition et journal alimentaire |
| [Aymen Lamloum · @leAymsLamloum](https://github.com/leAymsLamloum) | Dashboard, objectifs et progression |
| **[Moujtahid Adam · @admoujta](https://github.com/admoujta)** | **Chef de projet — Architecture, backend, coordination, intégration et mise en production** |

Pour contribuer, créez une branche depuis `develop` et ouvrez une pull request vers `develop`. Précisez le scénario vérifié, les tests ajoutés et les migrations éventuelles. Joignez une capture pour tout changement d’interface.

[Contributeurs](https://github.com/admoujta/fitlife-fitness-nutrition/graphs/contributors) · [Signaler un problème](https://github.com/admoujta/fitlife-fitness-nutrition/issues) · [Scénario de soutenance](docs/soutenance-emsi.md)

## Documentation et sources

- **Application** · [Galerie V3 et V4](docs/fitlife-v4.md) · [Langues et RTL](docs/i18n.md) · [Authentification](docs/auth-integration.md) · [Guide 3D](docs/fitness-v4.md)
- **Serveur** · [Configuration Django](backend/README.md) · [API](docs/api.md) · [IA locale](docs/ai.md) · [Agent distant](docs/agent-prive.md)
- **Exploitation** · [Vercel et Neon](docs/vercel.md) · [Secrets](docs/secrets.md) · [Sauvegarde et restauration](docs/reprise-postgresql.md) · [Sécurité](docs/security.md)
- **Historique** · [Notes préparatoires](docs/notes-v4.0.0.md) · [Publication V4](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v4.0.0) · [Évolutions depuis le tag](https://github.com/admoujta/fitlife-fitness-nutrition/compare/v4.0.0...main)

Les aliments de référence proviennent de [USDA FoodData Central](https://fdc.nal.usda.gov/). Les fiches scannées utilisent les données des [contributeurs Open Food Facts](https://world.openfoodfacts.org/terms-of-use) sous ODbL et leurs images sous CC BY-SA. [Licence du dépôt](LICENSE).

<div align="center">

[Retour en haut](#top)

</div>
