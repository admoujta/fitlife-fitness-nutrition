# FitLife Dev · validation mobile V4

[PR #44](https://github.com/admoujta/fitlife-fitness-nutrition/pull/44) intégrée à `develop`. Les compléments de préparation restent locaux sur `feature/fitlife-v4`. [Rapport à jour](release-v4.md). La V3 publiée garde son identifiant. Le profil de développement installe **FitLife Dev**, identifiant `com.admoujta.fitlife.dev`, schéma `fitlife-dev`. Il faut se connecter une première fois dans cette application distincte. Conserver les binaires et identifiants de production actuels.

## Démarrage du Mac et du téléphone

Utiliser le même réseau Wi-Fi privé, un compte de test et des photos publiques de repas. Le trafic HTTP local peut être lu sur le réseau. Pour les photos privées, utiliser une liaison HTTPS de confiance et désactiver les outils d’inspection réseau. Le client de production exige HTTPS. Ne jamais publier le port 11434, PostgreSQL ni le serveur de développement.

Depuis la racine, avec les prérequis de l’[installation locale](../README.md#installation) et un `backend/.env` pointant vers PostgreSQL **de développement local**. La migration additive `intelligence.0003_mobile_retries` conserve les conversations et les analyses déjà présentes. Sauvegarder toute base de travail avant migration.

```bash
npm ci
docker compose --env-file backend/.env up -d --wait --no-recreate db
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python backend/manage.py migrate --plan
backend/.venv/bin/python backend/manage.py migrate --noinput
backend/.venv/bin/python backend/manage.py seed_exercises
backend/.venv/bin/python backend/manage.py seed_reference_foods
```

Dans un terminal dédié, si Ollama ne tourne pas encore, lancer le [serveur local sans cloud](ai.md#ollama-local).

```bash
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=2 ollama serve
```

Dans un autre terminal, vérifier `ollama list`. Si le modèle manque, le télécharger une fois avec `ollama pull qwen3-vl:4b-instruct`. Le serveur vérifie l’empreinte complète avant toute inférence. Aller ensuite à la racine du dépôt.

```bash
./scripts/start-mobile.sh --check
./scripts/start-mobile.sh
```

Le script lit l’IPv4 privée de `en0`. Pour une autre interface, utiliser par exemple `FITLIFE_LAN_IP="$(ipconfig getifaddr en1)" ./scripts/start-mobile.sh`. Il force le fournisseur Ollama sans clé distante, contrôle la base locale et les migrations, puis lance Django sur l’adresse du Mac au port 8001 et Metro en mode client de développement sur 8082. Un port déjà occupé entraîne un arrêt explicite. Autoriser le réseau local, ouvrir FitLife Dev et scanner le QR de Metro. Vérifier la disponibilité depuis le téléphone sur l’adresse indiquée suivie de `ready/`. Le téléphone contacte uniquement Django pour l’IA. La boucle locale du téléphone ne désigne pas le Mac.

## Compiler le client de développement

[Face ID dans Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/) et la [protection SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) nécessitent un client natif adapté sur iOS. Expo Go affiche une indication d’installation. Après un changement de permission ou de module natif, recompiler le client.

### Option locale sur Mac

Un ancien dossier natif ignoré par Git peut contenir un autre identifiant. Préparer une copie propre du commit depuis la racine sans l’écraser. Garder le lanceur précédent dans le dépôt principal.

```bash
BUILD_DIR="$(mktemp -d)"
git archive HEAD | tar -x -C "$BUILD_DIR"
cd "$BUILD_DIR"
npm ci
export FITLIFE_VARIANT=development EXPO_NO_DOTENV=1
```

Choisir la plateforme. Pour iOS, connecter et déverrouiller l’iPhone, activer le mode développeur et utiliser une équipe Xcode de signature déjà autorisée. Pour Android, activer le débogage USB et autoriser le Mac.

```bash
npx expo run:ios --device --no-bundler
```

```bash
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npx expo run:android --device --no-bundler
```

Pour compiler uniquement pour le simulateur iOS, utiliser `npx expo run:ios --device generic --no-bundler --output ./sim`. Un binaire de simulateur ne s’installe pas sur un iPhone.

### Option EAS pour distribution interne

Commandes documentées uniquement. Vérifier au préalable l’autorisation de transférer le code, la gratuité du quota disponible, l’équipe et le provisionnement de l’identifiant de développement. Le profil `development` choisit automatiquement la variante. Aucun envoi vers les stores.

```bash
npx eas-cli@latest build --platform ios --profile development
npx eas-cli@latest build --platform android --profile development
```

## Recette physique à compléter

**Non exécutée sur les deux plateformes.** Utiliser deux comptes fictifs et noter pour chaque appareil le modèle, le système, le commit, le thème, la langue, le résultat observé et une preuve sans données privées. Distinguer le refus de permission, l’application fermée normalement et l’arrêt forcé.

| Essai | iPhone | Android |
| --- | --- | --- |
| Verrou, annulation et retour après cinq minutes | À faire | À faire |
| Huit rappels, routage et changement de compte | À faire | À faire |
| Clavier, brouillon et réponse longue | À faire | À faire |
| Caméra, galerie et confirmation unique | À faire | À faire |
| 39 mouvements, gestes système et cadence | À faire | À faire |



| Parcours | Vérifications sur appareil |
| --- | --- |
| Verrou | Activer la méthode proposée dans le profil, forcer la fermeture et rouvrir. Annuler, vérifier le maintien du verrou, réessayer. Vérifier la reprise à 4 min 59 puis à 5 min sans activité, en arrière-plan et à l’écran. Tester le changement des empreintes, la reconnexion par mot de passe, la désactivation et une nouvelle ouverture. |
| Coach | Tester les claviers FR, EN et AR, un texte sur plusieurs lignes et les suggestions. Remonter dans le fil pendant la génération. Couper puis rétablir le réseau et réessayer le même brouillon. Contrôler le compteur de requêtes, l’historique et l’absence de double envoi. |
| Vision | Refuser puis autoriser la caméra. Annuler et sélectionner une photo depuis la galerie. Corriger nom et portion, remplacer par une référence USDA, confirmer une seule fois. Vérifier journal, accueil, profil, progression et macros après modification, changement de jour UTC, suppression et reconnexion. |
| Fitness | Ouvrir le squat et les favoris, faire défiler jusqu’aux dernières performances. Ouvrir l’anatomie du catalogue et suivre la [matrice des 39 démonstrations](fitness-v4.md#les-39-démonstrations). Vérifier le texte agrandi, la réduction des animations, le thème clair et le thème sombre. |
| Rappels | Tester l’autorisation refusée, acceptée, puis révoquée. Choisir le jour local et une heure proche pour chacun des huit types. Vérifier premier plan, arrière-plan, application fermée, redémarrage, fuseau et ouverture par toucher. Tester également le bouton de notification immédiate et le changement de compte. |

Eau et poids ouvrent Progression, l’entraînement ouvre Fitness, petit-déjeuner, déjeuner et dîner ouvrent le journal prérempli, le coucher ouvre Sommeil et les objectifs ouvrent Objectifs. Les horaires sont locaux. La livraison, notamment en veille ou après un arrêt forcé, dépend du système et doit être constatée sur chaque appareil.

## Résultats locaux des 26 et 27 décembre 2026

- PostgreSQL 17 temporaire, isolé des comptes existants. Les 151 tests Django passent, avec contrôle des migrations et validation du schéma OpenAPI sans avertissement. Une migration de 0002 vers 0003 sur une base jetable a préservé les deux conversations, le message, le programme et l’analyse témoins. Les cas ajoutés couvrent le rejeu après perte de réponse, une seconde demande pendant une réservation active, l’échec du fournisseur, la date UTC, les totaux, les macros, les modifications et l’isolation des comptes.
- 85 tests JavaScript réussis. Les simulations de LocalAuthentication et SecureStore couvrent Face ID, Touch ID, méthodes Android, absence d’enrôlement, annulation, clé invalidée, reprise, désactivation et limite de cinq minutes. Les simulations des huit rappels contrôlent horaires, permissions, canal Android, ouverture à froid et en activité, nettoyage et changement de compte.
- ESLint, TypeScript sur les services, Expo Doctor (20/20), audit npm sans vulnérabilité signalée et exports Expo Web, iOS et Android réussis.
- Dans Chrome, 243 écrans ou états contrôlés en français, anglais et arabe RTL avec les thèmes clair, sombre et automatique. Essais supplémentaires de 104 messages dont plusieurs réponses longues, zone de saisie sur 320 × 430, pagination, squat, boutons et lecture du curl sur 320 × 568. Un premier essai a révélé un arrêt en milieu de fil. Le contrôle repasse après correction. Réduire la fenêtre teste la mise en page, sans reproduire un clavier natif.
- Parcours avec fournisseurs distants simulés dans un processus Django de test. Perte réseau avant et après écriture, dépassement de quota, délai, reprise du brouillon, une seule paire de messages, galerie, sélecteur Web de caméra, estimation, substitution USDA et perte de réponse après confirmation. Les deux lignes de journal sont restées uniques. Un essai de démonstration a dépassé le délai sous forte charge. La répétition séparée a réussi dans les trois langues.
- Ollama réel sur le Mac, sans appel distant. Trois demandes en français, anglais et arabe et trois photos publiques ont renvoyé HTTP 201. Mesures ponctuelles pendant des compilations natives, respectivement 16,5 / 11,4 / 8,6 s pour le chat et 52,9 / 46,4 / 25,1 s pour Vision. Le parcours Chrome → Django → Ollama → PostgreSQL a aussi validé la planification, le démarrage de séance, la correction d’une salade et la relecture de cinq aliments après reconnexion. Ces tests vérifient les échanges. Les valeurs estimées demandent une vérification humaine.
- Android ARM64, compilation Debug de FitLife Dev réussie. Signature de développement vérifiée par `apksigner`. Le manifeste fusionné contient les permissions biométriques, caméra, notifications, redémarrage et le mode `adjustResize`. Aucune permission microphone. La configuration native iOS générée contient les descriptions Face ID, appareil photo, photothèque et réseau local.
- L’iPhone 14 était indiqué hors ligne et ADB ne signalait aucun appareil Android. Aucune installation sur appareil, aucune signature de distribution et aucun build EAS distant. La recette physique ci-dessus reste ouverte. Aucun changement en production.
