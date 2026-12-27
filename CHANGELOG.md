# Historique de FitLife

## 4.0.0 · non publiée

Candidat vérifié le 27 décembre 2026. [Notes de version](docs/notes-v4.0.0.md) · [Contrôles et limites](docs/release-v4.md) · [Reprise PostgreSQL](docs/reprise-postgresql.md).

- [Agent Mac en préproduction](docs/agent-prive.md), consentement dédié, suivi asynchrone, chiffrement, reprises et arrêt sur inactivité. Les trois parcours ont été vérifiés avec Expo Web, Vercel, Neon et Ollama.
- 39 démonstrations articulées, gestes de rotation distincts du défilement, mise en évidence musculaire, lecture par phases, vitesses, plein écran et solution 2D.
- Contrôle de la signature JPEG avant ouverture par Pillow. Test de refus d’un TIFF entier avant décodage ou transmission. Le suivi de CVE-2026-137940 reste ouvert.
- Schéma OpenAPI et répétition de la restauration, des six migrations et du retour à l’état V3 sur PostgreSQL isolé.

- [FitLife Dev](docs/recette-mobile-v4.md) utilise un identifiant distinct, détecte les méthodes biométriques et préserve le verrou en cas d’annulation.
- Coach avec saisie multiligne fixe, historique virtualisé et reprise après coupure. Vision conserve le jour UTC et actualise les totaux. La migration `intelligence.0003_mobile_retries` protège les nouvelles tentatives.
- Fiches sans grandes photos et anatomie optionnelle. Nettoyage des anciens rappels à l’ouverture.
- API documentée avec Swagger local, sonde PostgreSQL, erreurs JSON, supervision des erreurs serveur et purge protégée.
- Chat libre et photos sur serveur local avec Ollama et Qwen3-VL. Le mode personnel Gemini est séparé et inactif. Historique séparé par destinataire lors de l’envoi, suggestions, choix du matériel et confirmation des dates. La migration `intelligence.0002_programs` complète les quatre migrations V4 précédentes.
- Rappels par compte et fuseau, ouverture de l’écran concerné, verrou biométrique local facultatif et restauration protégée.
- Comparaison des périodes, séries et charges mesurées, sommeil, mesures absentes, filtres et quatre illustrations originales.
- Contrôles Django, PostgreSQL, OpenAPI, npm et Expo dans Actions. [Résultats et validations en attente](docs/release-v4.md).

## Étape V4 du 22 décembre 2026

### Démonstration Google Gemini

- Ajout de Gemini 3.1 Flash-Lite à côté d’OpenAI. Démonstration locale pour adultes avec cinq questions guidées et une photo publique.
- Consentement distinct pour Google dans les trois langues. Le serveur exclut le profil, les messages libres et les photos privées. Aucune migration supplémentaire.
- [Validation réelle et limites](docs/ai.md#résultats-et-reproduction), scénarios Chrome et tests automatisés.

### Nouveautés

- Onglet Coach, fils privés, suggestions, programmes et contexte sportif facultatif. Fournisseur désactivé à l’installation.
- Nutrition Vision avec aperçu local, analyse consentie, portions modifiables, substitution par le catalogue, confirmation et historique. Le scanner reste disponible.
- Modèle 3D original, vue 2D, quatre démonstrations, 39 guides et favoris personnels.
- Nuits déclarées, graphiques sur 7, 30 et 90 jours et rappel de coucher facultatif.
- Français, anglais, arabe RTL et préférences par compte. Navigation et composants Midnight Neon actualisés.

### Protection et exploitation

- Révocation du renouvellement JWT, limites de requêtes et compteurs pseudonymisés. Contrôles des images et des sorties du fournisseur.
- Quatre migrations supplémentaires et réexécution de `seed_exercises` sur la base cible. Les migrations historiques restent intactes.
- [Rapport et limites](docs/fitlife-v4.md) · [Sécurité](docs/security.md) · [Validation isolée](docs/vercel.md).

## 3.0.0 publiée · 20 décembre 2026

Distribution Android et iOS de test, Web, rappels et scanner Open Food Facts. [Présentation](docs/fitlife-v3.md) · [Fichiers de la version](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v3.0.0).
