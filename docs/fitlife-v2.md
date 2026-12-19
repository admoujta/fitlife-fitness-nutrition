# FitLife V2 · Midnight Neon

## Aperçu sur Expo Web

Captures Chrome à 390 × 844 avec des comptes de validation temporaires. Les journaux de test diffèrent entre les deux versions. Aucune statistique de démonstration n’est embarquée dans l’application.

| Écran | Avant | Sombre | Clair |
| --- | --- | --- | --- |
| Accueil | ![Accueil avant](screenshots/v2/dashboard-avant.png) | ![Accueil sombre](screenshots/v2/dashboard-sombre.png) | ![Accueil clair](screenshots/v2/dashboard-clair.png) |
| Entraînements | ![Entraînements avant](screenshots/v2/workouts-avant.png) | ![Entraînements sombre](screenshots/v2/workouts-sombre.png) | ![Entraînements clair](screenshots/v2/workouts-clair.png) |
| Nutrition | ![Nutrition avant](screenshots/v2/nutrition-avant.png) | ![Nutrition sombre](screenshots/v2/nutrition-sombre.png) | ![Nutrition clair](screenshots/v2/nutrition-clair.png) |
| Progression | ![Progression avant](screenshots/v2/progress-avant.png) | ![Progression sombre](screenshots/v2/progress-sombre.png) | ![Progression clair](screenshots/v2/progress-clair.png) |
| Objectifs | ![Objectifs avant](screenshots/v2/goals-avant.png) | ![Objectifs sombre](screenshots/v2/goals-sombre.png) | ![Objectifs clair](screenshots/v2/goals-clair.png) |

[Accueil sur ordinateur](screenshots/v2/desktop.png) · [Fin de séance](screenshots/v2/completed.png) · [Hydratation](screenshots/v2/water.png)

## Démarrage local

Avec Docker Desktop actif, les fichiers d’environnement locaux configurés selon le README et le virtualenv Python installé, exécuter à la racine du dépôt.

```bash
npm ci
docker compose --env-file backend/.env up -d --wait --no-recreate db
(
  cd backend
  source .venv/bin/activate
  python manage.py showmigrations nutrition workouts progress
  python manage.py migrate --plan
  python manage.py migrate
  python manage.py seed_reference_foods
  python manage.py seed_exercises
)
FITLIFE_API_PORT=8001 ./scripts/start-dev.sh
```

Ouvrir [Expo Web](http://localhost:8081/) puis se connecter avec un compte local. [La santé du backend](http://127.0.0.1:8001/api/health/) reste publique. Sur téléphone physique, configurer une adresse réseau accessible selon les indications du README. Le client de production exige HTTPS.

Les migrations additives `nutrition.0004`, `nutrition.0005`, `progress.0002` et `workouts.0003` conservent les tables historiques. Les commandes de catalogue complètent les traductions vides et préservent les valeurs existantes. Les 67 fiches nutritionnelles proviennent de la [base USDA décrite dans l’API](api.md). Le catalogue inclut notamment semoule de couscous, dattes, sardines, pois chiches et huile d’olive. Les plats composés nécessitent une recette pesée et une source vérifiable avant import.

Les 39 mouvements sont accompagnés de descriptions originales en français. La [bibliothèque d’exercices ACE](https://www.acefitness.org/resources/everyone/exercise-library/) sert de référence générale. Les trois illustrations générées pour FitLife sont stockées dans `assets/fitness/`. Les autres exercices utilisent une icône de groupe.

## Lecture des écrans

- **Accueil** compare les calories et l’eau du jour aux cibles quotidiennes et les séances à la semaine en cours. Les quatre raccourcis ouvrent les parcours correspondants. Toucher le graphique pour consulter une journée.
- **Entraînements** propose la recherche par groupe et matériel, la reprise d’une séance, la modification des séries et le bilan. Le chronomètre dérive de l’heure de début enregistrée par Django. Le minuteur de repos reste local à l’écran. Le volume additionne les produits charge × répétitions renseignés.
- **Nutrition** regroupe les aliments en quatre repas. Le calcul par portion conserve l’arrondi du journal. Le diagramme utilise les parts relatives estimées à 4, 4 et 9 kcal par gramme de protéines, glucides et lipides. Le total calorique provient des fiches alimentaires.
- **Progression** compare deux intervalles de 7, 30 ou 90 jours via une requête analytique. L’intensité du calendrier indique le nombre de types de suivi renseignés. Le poids affiche les 90 derniers jours et l’écart entre les deux dernières mesures.
- **Objectifs** sépare les cibles principales du suivi facultatif. Les badges sont recalculés à partir des repas et séances présents. Le premier objectif sportif correspond à une semaine ayant atteint la cible active depuis la semaine de sa dernière sauvegarde. Une semaine active demande trois jours distincts d’entraînement sur les sept derniers jours. Un objectif à zéro est désactivé.

## Design et intégration du module 1

`src/constants/theme.js` regroupe couleurs, espacements, typographie Manrope et durées. Le violet identifie la progression, le lime le sport, l’orange la nutrition, le cyan l’eau et le rose les objectifs. `ThemeProvider` mémorise uniquement la préférence d’apparence dans AsyncStorage. Les jetons restent sous la responsabilité du client partagé.

Les composants de `src/components/ui/` gèrent cartes, boutons, formulaires, confirmations et retours de réussite. Les graphiques SVG sont dans `src/components/charts/`. Les animations sont limitées aux interactions, aux chargements et aux transitions. La préférence système de réduction des animations est respectée. Le flou de la navigation utilise une surface teintée de repli sur Android.

Le fournisseur de thème entoure actuellement les écrans connectés. Après livraison du membre 1, harmoniser connexion, inscription et profil en remontant le fournisseur au-dessus de la navigation, puis adopter les champs et boutons communs. Vérifier les parcours de restauration, de déconnexion et de renouvellement JWT sur appareil. Le suivi du poids reste indépendant du profil. Définir une règle explicite avant toute synchronisation.

## Contrôles reproductibles

```bash
(cd backend && source .venv/bin/activate && python -m compileall -q workouts nutrition progress config && python manage.py check && python manage.py makemigrations --check --dry-run && python manage.py migrate --check && python manage.py test)
node --experimental-test-module-mocks --test tests/*.test.mjs
npx tsc --noEmit
npx expo lint
npx expo-doctor
npx expo export --platform all --output-dir .expo/fitlife-v2/export
git diff --check
```

La configuration TypeScript couvre les services. Le contrôle visuel Web a couvert 360 × 800, 390 × 844, 430 × 932, 768 × 1024 et 1440 × 900 dans les deux thèmes. L’export des bundles natifs ne vérifie ni les gestes, ni le clavier, ni le retour haptique sur appareil.
