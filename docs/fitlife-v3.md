# FitLife V3 · Expérience mobile

Le [logo vectoriel](../assets/brand/fitlife.svg) réunit un F violet, une coche lime ascendante et un point cyan. Le [PNG transparent](../assets/brand/logo.png), les icônes et le visuel de démarrage se trouvent dans `assets/brand/`. La palette Midnight Neon, Manrope et les thèmes clair, sombre et système sont conservés.

Au premier affichage, le splash natif passe le relais à la vérification de session. Une session valide ouvre les écrans protégés. Un visiteur arrive sur la bienvenue animée. En cas de panne réseau, il peut réessayer. La réduction des animations désactive notamment le zoom du logo et le balayage du scanner.

## Installation

Suivre [la préparation de PostgreSQL et des fichiers locaux](../README.md#getting-started). Conserver le volume PostgreSQL existant. Depuis la racine du dépôt avec Python 3.13 et une version de Node compatible avec Expo SDK 58, exécuter ces commandes sur macOS ou Linux.

```sh
npm ci
cp -n .env.example .env.local
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
docker compose --env-file backend/.env up -d --wait db
cd backend
python manage.py check
python manage.py showmigrations accounts nutrition
python manage.py migrate --plan
python manage.py migrate
python manage.py migrate --check
python manage.py makemigrations --check --dry-run
python manage.py runserver 127.0.0.1:8001
```

Dans un second terminal à la racine, utiliser `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001/api/` dans `.env.local` et lancer `npx expo start --web --port 8081`. Sur un téléphone, suivre [les instructions réseau](api.md#connexion-expo). Une variable `EXPO_PUBLIC_*` est visible dans le bundle. Ne jamais y mettre de secret.

**Distribution.** Renseigner une URL d’API HTTPS joignable avant l’export ou le build. Le client refuse HTTP hors développement. Pour le Web, servir si possible l’API sous la même origine. Les réglages de caméra, notifications, icônes et splash nécessitent un nouveau binaire. Pour un projet EAS configuré avec ses identifiants Android et iOS, construire avec `npx eas-cli@latest build --platform all`. Vérifier le lancement à froid sur la version distribuable. Voir [le splash SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/) et [les builds EAS](https://docs.expo.dev/eas/).

## Rappels et permissions

Dans **Profil → Notifications**, ouvrir un rappel, l’activer, sélectionner les jours et enregistrer l’heure locale. Les sept choix sont l’hydratation, l’entraînement, les trois repas, le poids et les objectifs du jour. Ils sont désactivés à la première utilisation.

| Plateforme | Comportement |
| --- | --- |
| Android | Canal local `fitlife-local`. Autorisation de notification lors de l’activation ou du test. Accès caméra sur action explicite. |
| iOS | Demande d’autorisation pour les rappels ou leur test. La description de l’accès caméra est en français. |
| Web | Consultation et modification des préférences. Aucune alerte native. Caméra selon le navigateur et le contexte sécurisé. La saisie du code reste accessible. |

Le système décide de l’heure effective de livraison selon les réglages de batterie et de concentration. En cas de refus, ouvrir les réglages système puis revenir dans FitLife. Utiliser **Tester une notification** sur le téléphone. Aucun jeton de notification distante ni abonnement payant n’est nécessaire.

À la connexion et au retour au premier plan, le téléphone relit les préférences et met à jour la planification locale selon son fuseau. Une modification Web prend effet sur chaque téléphone à la prochaine synchronisation. Une entrée hebdomadaire est créée par jour choisi, soit 49 au maximum. Les identifiants comprennent le compte, le type, le jour, l’heure et la zone. La déconnexion retire les rappels FitLife planifiés et affichés sur cet appareil. Les préférences restent dans PostgreSQL.

## Scanner et journal

1. Dans **Nutrition → Scanner**, saisir le code ou activer la caméra arrière. Utiliser la lampe si l’appareil le permet. L’application ne demande pas le micro.
2. Centrer le code dans le cadre. Seul le code est transmis à Django pour la recherche. L’aperçu s’arrête dès la lecture. Les images de produits sont chargées depuis le serveur d’images Open Food Facts.
3. Vérifier le nom, la marque, le Nutri-Score et les valeurs sur l’emballage. Un tiret indique une valeur inconnue. Si la fiche manque ou est incomplète, recopier les valeurs par 100 g. Une déclaration par 100 ml ne permet pas à elle seule de calculer une portion en grammes.
4. Choisir la quantité et le repas, puis confirmer l’ajout au jour sélectionné dans Nutrition. Le cœur ajoute un favori. L’historique donne accès aux 50 derniers codes du compte.

Les aliments du catalogue restent partagés. Chaque fiche complète issue du scanner appartient à son compte. Elle est conservée lors d’un nouveau scan du même code pour stabiliser les anciens calculs. Une modification ultérieure du produit chez le fournisseur ne met donc pas automatiquement à jour cette fiche.

## Données et exploitation

- Les migrations additives `accounts.0003_reminders` et `nutrition.0007_scanned_products` ajoutent les préférences, l’historique, le cache, le compteur de requêtes et un propriétaire facultatif aux aliments. Voir [les contrats JWT](api.md#fitlife-v3).
- Le serveur appelle l’API produit v2 en HTTPS avec un User-Agent FitLife, une sélection de champs et un délai réseau de 5 s. Le cache PostgreSQL des données publiques dure 24 h pour une fiche et 15 min pour une absence. Une réservation de 10 s limite les recherches simultanées du même code. Les saisies personnelles sont exclues du cache.
- Le budget partagé par les processus utilisant la même base est de 12 requêtes sur 60 secondes. Le [plafond du fournisseur](https://openfoodfacts.github.io/openfoodfacts-server/api/#rate-limits) est de 15 lectures de produits par minute et par IP. Coordonner les autres services qui partageraient la même IP sortante.
- **Avant diffusion**, le responsable du projet doit renseigner le [formulaire d’utilisation demandé par Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/#before-you-start). Aucune déclaration au nom de l’équipe n’a été envoyée lors de cette intégration.
- © Contributeurs Open Food Facts. La base est sous ODbL, les contenus individuels sous Database Contents License et les images sous CC BY-SA. Conserver l’attribution et appliquer les conditions de partage à l’identique lors d’une redistribution. Consulter les [conditions de réutilisation](https://world.openfoodfacts.org/terms-of-use). La [fiche source du produit illustré](https://world.openfoodfacts.org/product/3017620422003) est accessible depuis l’aperçu.

## Captures Web

Captures de l’export Web dans Google Chrome, fenêtre de 390 × 844 pixels. Les écrans natifs de permission et de démarrage restent à vérifier sur téléphone.

| Interface | Sombre | Clair |
| --- | --- | --- |
| Bienvenue | ![Bienvenue sombre](screenshots/v3/welcome-dark.png) | ![Bienvenue claire](screenshots/v3/welcome-light.png) |
| Notifications | ![Rappels sombres](screenshots/v3/reminders-dark.png) | ![Rappels clairs](screenshots/v3/reminders-light.png) |
| Heure et jours | ![Horaire sombre](screenshots/v3/schedule-dark.png) | ![Horaire clair](screenshots/v3/schedule-light.png) |
| Scanner | ![Scanner sombre](screenshots/v3/scan-dark.png) | ![Scanner clair](screenshots/v3/scan-light.png) |
| Calcul de portion | ![Produit sombre](screenshots/v3/product-dark.png) | ![Produit clair](screenshots/v3/product-light.png) |

## Vérifications

Reproduire les [contrôles du dépôt](../README.md#5--run-checks). La validation V3 a donné 91 tests Django et 49 tests JavaScript réussis, TypeScript et ESLint sans erreur, Expo Doctor à 20/20 et trois exports générés.

- **Chrome et Django** — inscription, connexion, renouvellement et expiration des JWT, profil, objectifs, tableau de bord, nutrition, hydratation, poids, séance et séries, déconnexion, séparation des comptes. Vérification des préférences et du scanner en clair et sombre sur l’export Web avec une API HTTPS locale.
- **Caméra** — accès refusé, API absente, lecture d’un EAN-13 par Chrome sur flux vidéo synthétique, une seule requête et arrêt du flux. Recherche réelle, produit inconnu, saisie manuelle, portions, favoris, historique et journal.
- **Notifications** — tests JavaScript avec les interfaces natives simulées, dont refus, autorisation, canal bloqué, retour au premier plan, replanification et changement de compte.
- **À vérifier sur appareils iOS et Android** — démarrage à froid et reprise de session, icônes, réduction des animations, retour haptique, autofocus et lampe, permission système et notification de test. Programmer un rappel proche, changer d’heure et de fuseau, revenir au premier plan, puis se déconnecter et vérifier l’absence d’alerte résiduelle. Aucun simulateur ni appareil physique n’a été utilisé pour cette validation.
