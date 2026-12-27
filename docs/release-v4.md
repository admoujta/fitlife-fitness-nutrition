# FitLife v4.0.0 · bilan du 27 décembre 2026

**Diffusion en attente.** La [PR #45](https://github.com/admoujta/fitlife-fitness-nutrition/pull/45) reste en brouillon. La V3 reste publique. Aucune bascule de la production.

[Notes de version](notes-v4.0.0.md) · [Soutenance EMSI](soutenance-emsi.md) · [Matrice mobile](recette-mobile-v4.md) · [Rapport historique du 26 décembre](validation-v4-26-decembre.md)

## Candidat sans Pillow · 27 décembre, 20 h 16 UTC

Le backend et ses tests utilisent simplejpeg 1.10.1 et NumPy 2.5.5. Le [contrôle de sécurité](security.md#dépendances) a vérifié le retrait de Pillow sans exclusion de l’avis. Les 164 tests Django et les 136 tests JavaScript passent. Lint, TypeScript, Expo Doctor 20/20, schéma OpenAPI et audits des dépendances épinglées ont réussi. HSTS reste actif sans préchargement. Les résultats historiques sur Pillow ci-dessous précèdent son remplacement.

Sur la nouvelle Preview protégée, avec `cloud.disabled=true` vérifié sur le Mac, Expo Web a obtenu quatre réponses réelles. Coach en 13,42 s, suivi en 13,07 s, programme de deux séances en 13,25 s et analyse de la salade publique en 31,81 s. La correction à 123 g et la confirmation ont abouti. Ces mesures concernent une exécution ponctuelle, avant publication.

Une nouvelle sauvegarde chiffrée à 20 h 16 UTC a servi à répéter les sept migrations avec le nouvel environnement. Les 25 tables initiales ont conservé toutes leurs lignes. Le peuplement répété, la seconde restauration et la compatibilité V3 sur données synthétiques ont réussi. Le contrôle de bascule après gel des écritures reste distinct de cette répétition.

## Contrôle de bascule du 27 décembre à 20 h 05 UTC

- Sauvegarde V3 fraîche par connexion Neon directe en lecture seule. Déchiffrement et restauration isolée vérifiés. Les 25 tables V3 ont conservé toutes leurs lignes après les sept migrations et deux passages du peuplement. Une seconde restauration a retrouvé l’instantané de référence.
- Le code V3 fonctionne sur une base synthétique au schéma V4 pour la santé, la connexion, le profil, les repas et les séances. Le retour applicatif doit conserver les clés neuves. La remise en service de l’ancienne base ne doit jamais écraser les écritures ultérieures.
- Contrôles locaux réussis, 162 tests Django, 136 JavaScript, lint, TypeScript, OpenAPI et audit npm. `pip-audit` maintient CVE-2026-137940. Aucun appel à ImageMath dans FitLife. Le test de rejet TIFF avant décodage est passé. Le préchargement HSTS reste désactivé (`security.W021`).
- L’agent refuse la prise de tâches si Ollama ne confirme pas le mode local exclusif. Le serveur initial ne remplissait pas cette condition. Une instance éphémère dédiée a répondu à un chat et à une photo publique en mode local exclusif. Aucun appel de production dans cet essai.
- La [recette sur appareils](recette-mobile-v4.md) reste à faire sur iPhone et Android. Elle couvre la biométrie, les rappels application fermée, les claviers, la caméra et la galerie, les trois langues, les thèmes et les gestes 3D.

### Ordre après accord du responsable

1. Vérifier la tête de la PR #45, la CI et les références de déploiement. Préserver les artefacts V3 et l’accès de secours. Suspendre les écritures et refaire la sauvegarde chiffrée. Contrôler la restauration avant toute migration distante.
2. Générer des secrets de production indépendants dans le coffre, sans clé de secours compromise. Préparer une paire de clés distincte pour chaque extrémité de l’agent. Ne reprendre ni le secret d’automatisation Preview ni les clés du pilote. Restreindre `fitlife-private-mac` au compte de contrôle jusqu’à validation de l’ouverture. Prévoir la reconnexion des membres.
3. Appliquer le plan vérifié et les peuplements sur la connexion directe. Déployer le backend sur le projet Vercel existant avec connexion mutualisée et contrôler santé, TLS, renouvellement, refus des anciens JWT, purge et conservation des données. Garder la compatibilité V3 pendant la transition.
4. Fusionner par commit de fusion si les contrôles passent. Surveiller le workflow Pages sur `main` et vérifier la version servie. Contrôler les trois parcours depuis le site publié avec un compte dédié et une photo publique. Vérifier le solde et les écritures en base.
5. En cas d’échec, interrompre la diffusion et suivre le [retour arrière](reprise-postgresql.md#retour-arrière). Si tout est validé, créer le tag annoté `v4.0.0` au SHA de fusion testé, puis publier les [notes](notes-v4.0.0.md). Aucun binaire natif ne doit être déclaré validé par ces essais Web.

## Complément de préproduction · agent privé

Les PR #44 et #46 sont intégrées à `develop` (6382935). La PR de release #45 contient aussi l’[agent privé et sa recette](agent-prive.md). Deux parcours complets ont obtenu huit réponses réelles dans Expo Web avec Django Preview et Neon, sans copie V3. Le septième changement de schéma est `intelligence.0004_private_jobs`. Les accès de préproduction sont indépendants. La rotation de production, la configuration de purge V3, Pillow et les essais physiques restent ouverts.

Résultats après intégration, 162 tests Django et 136 JavaScript réussis, TypeScript et lint réussis, Expo Doctor 20/20 et schéma validé sur 49 chemins et 79 opérations. Le bilan initial ci-dessous décrit la version antérieure au pilote.

## État initial des environnements

| Cible | Constat | Décision |
| --- | --- | --- |
| GitHub | `develop` à `fd0d3a7` possède le même arbre que `645b765`. `main` est restée à `5045855`. Le [dernier contrôle de la PR](https://github.com/admoujta/fitlife-fitness-nutrition/actions/runs/52093241242) a réussi, avec déploiement ignoré. | Les contrôles distants ne couvrent pas les compléments locaux. Obtenir l’accord de publication avant de pousser ou d’ouvrir une PR de suivi. |
| GitHub Pages | Le site V3 répond 200. La variable publique du dépôt vise l’API HTTPS V3. Le workflow publie sur `main` hors PR. | Une fusion vers `main` peut déclencher la publication. Attendre les deux autorisations. |
| Vercel | Projet existant sur Hobby, déploiement de production READY. Santé V3 à 200, origine Pages acceptée en prévol, HSTS à 3 600 s avec sous-domaines. | Préserver le projet et ses domaines. Vérifier les limites et l’éligibilité du projet académique au [forfait Hobby](https://vercel.com/docs/plans/hobby) avant diffusion. |
| Neon | Offre Free, PostgreSQL 17. Source lue avec TLS vérifié et transaction en lecture seule. | Aucune migration, aucun peuplement et aucune branche créée sur Neon. [Sauvegarde et reprise](reprise-postgresql.md). |

L’inventaire Vercel en lecture seule montre `DATABASE_URL`, `DJANGO_SECRET_KEY` et `DJANGO_JWT_SIGNING_KEY` comme variables sensibles de production, datées du 20 décembre. Les valeurs n’ont pas été déchiffrées. Ces métadonnées ne prouvent ni la rotation ni la différence entre les clés. Les identifiants de connexion directe de la sauvegarde ont été utilisés en mémoire par les outils locaux, hors dépôt et sans affichage.

## Contrôles exécutés

| Périmètre | Résultat et portée |
| --- | --- |
| Données V3 | Sauvegarde chiffrée et comparaison des 25 tables publiques avec la copie. Six migrations, conservation des lignes d’origine et double peuplement sans doublon. Retour à l’état V3 dans une autre base, puis répétition des commandes du guide sur une troisième base. Aucun basculement réel. |
| Django | 152 tests réussis sur PostgreSQL 17 avec la configuration CI. Aucune migration de modèle en attente de génération. [Schéma OpenAPI](openapi-v4.yaml) validé avec 48 chemins et 78 opérations. |
| Sécurité de l’API | Avec `DEBUG=False` en local, redirection HTTP, HTTPS, HSTS, CORS autorisé et refusé, refus des lectures anonymes privées, cache privé, IA désactivée et purge fermée sans secret. Renouvellement, révocation, remplacement de clés jetables, rejet des anciennes signatures et nouvelle connexion vérifiés. |
| Client | 133 tests JavaScript, ESLint et TypeScript réussis. Expo Doctor 20/20. Exports Android, iOS et Web réussis. Construction Pages en copie isolée sans publication. |
| Chrome | 243 écrans ou états inspectés sans problème détecté sur la matrice FR, EN, AR et clair, sombre, automatique. Historique de 104 messages et petit écran dans les trois langues. Les dimensions réduites ne reproduisent pas un clavier natif. |
| Fitness | 55 tests inclus dans la suite JavaScript. Une vérification par mouvement à 121 instants, ouverture des 39 lecteurs et changement de phase sur le Web. Rotation, zoom, déplacement, retour au défilement, plein écran et mode 2D testés avec gestes simulés. [Détail et limites de fluidité](fitness-v4.md). |
| Biométrie et rappels | Simulations des méthodes, démarrage, annulation, délai de cinq minutes et changement de compte. Huit rappels, dédoublonnage, fuseau et navigation simulés. Inspection des permissions de l’APK de développement et des descriptions iOS du simulateur existants. Aucune livraison système observée sur téléphone. |
| Coach et Vision | Pannes, consentement, quota, reprise, galerie et sélection caméra Web avec fournisseurs simulés. Avec Ollama réel dans Chrome, programme, démarrage de séance, analyse d’une photo publique, correction, confirmation et relecture de cinq lignes après reconnexion. |
| Dépendances | `npm audit` sans alerte, `pip check` réussi. `pip-audit` retourne une alerte Pillow. `check --deploy` conserve l’avertissement HSTS `security.W021`. |

La première invocation de la suite Django avec `DEBUG=False` a échoué sur des requêtes de test envoyées en HTTP et redirigées en 301. La suite complète a été rejouée avec `DEBUG=True` comme dans GitHub Actions. Les contrôles HTTPS du tableau sont des essais séparés sur une base locale avec des clés jetables.

### Inférence réelle sur le Mac

Dernière série obtenue avec `qwen3-vl:4b-instruct`. Les mesures incluent le trajet par l’API Django locale. Chaque réponse et chaque analyse a renvoyé HTTP 201. Aucune écriture de repas automatique dans cette série.

| Langue | Coach | Vision sur photo publique |
| --- | ---: | ---: |
| Français | 10,7 s | 26,2 s |
| Anglais | 7,8 s | 31,4 s |
| Arabe | 5,7 s | 6,6 s |

Les trois photos publiques sont référencées dans le [rapport initial](validation-v4-26-decembre.md#inférence-réelle-sur-le-mac). Les temps varient avec la charge et le contenu. Aucun contrôle clinique des estimations. Les tests des fournisseurs distants ont utilisé des simulations. Le script d’appel réel à Gemini est volontairement exclu.

## Conditions avant diffusion

1. **Clés et purge.** Obtenir une preuve privée de rotation ou une autorisation de remplacement. Conserver des clés JWT et Django distinctes. `CRON_SECRET` est absent des métadonnées observées. La route planifiée refuse alors l’appel. Prévoir un secret indépendant après accord et vérifier la purge sur données fictives. [Procédure](secrets.md).
2. **JPEG et HTTPS.** Pillow a été retiré. Vérifier après bascule le traitement réel de la photo publique, le comportement HTTPS et le domaine avant toute décision de préchargement HSTS.
3. **Appareils.** iPhone 14 hors ligne et aucun Android connecté. Rejouer [toute la recette](recette-mobile-v4.md#recette-physique-à-compléter), notamment les 39 mouvements, les gestes de bord, la mémoire et la cadence, Face ID, Touch ID ou biométrie Android, les rappels application fermée, les claviers et la caméra. Vérifier les signatures des builds candidats.
4. **Intégration.** Après accord, soumettre les compléments à `develop` par une nouvelle PR. Contrôler la compatibilité V3 en préproduction isolée et attendre les résultats CI du commit retenu. Conserver le backend V3 de secours et la base intacte. Refaire une sauvegarde au moment de la bascule, vérifier le plan puis suivre le [guide d’exploitation](vercel.md#mise-en-service-v4-après-validation).
5. **Publication.** Autorisations explicites requises pour les modifications distantes, la fusion, le déploiement, les signatures et la publication des artefacts. Ne pas publier les binaires de développement ni l’archive PostgreSQL.

## Budget

**0 DH de nouveaux services engagés.** Utilisation des comptes existants, des outils locaux et de la machine disponible. Ce chiffre exclut matériel, électricité et connexion. Aucun achat, aucune nouvelle souscription ni compilation cloud. L’inférence publique reste coupée. [Étude des options gratuites et de leurs limites](ai.md#décision-de-diffusion-à-0-dh).
