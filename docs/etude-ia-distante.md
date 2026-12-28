# FitLife V4.0.0 · IA depuis l’application déployée

> Archive de conception. L’[intégration réalisée et les essais sur Vercel](agent-prive.md) remplacent les prévisions ci-dessous. Les mesures locales restent séparées des mesures distantes.

Étude du 27 décembre 2026 sur `feature/fitlife-v4`, code applicatif `42e1294`. Décision proposée pour la soutenance EMSI.

**Un pilote à horaires annoncés est techniquement plausible avec 0 DH de services supplémentaires.** Il reste à intégrer et à tester sur Internet. Le service ne peut pas être garanti en continu. Le candidat actuel refuse Ollama quand Django tourne sur Vercel ou utilise une base distante. Ce garde-fou reste en place. Aucune modification des services, des secrets ou de la production V3.

## Ce que le banc d’essai démontre

Deux processus sur le même Mac ont échangé sur la boucle locale en HTTPS, certificat éphémère explicitement approuvé et vérifié, TLS 1.3 négocié. Le client de test a demandé un JWT à Django puis appelé les routes V4. Un adaptateur expérimental dans une copie isolée a remplacé le transport du fournisseur. Les requêtes HTTP sont restées ouvertes jusqu’au résultat. Le banc utilisait les champs de consentement locaux existants pour des comptes jetables. Ces champs ne conviennent pas à une machine distante.

Le processus de calcul a récupéré les tâches par requêtes sortantes, sans identifiants PostgreSQL ni clé Django. Identifiant aléatoire, jeton machine distinct, chiffrement authentifié des tâches et des réponses par PyNaCl Box avec clés éphémères. File dans PostgreSQL 17 local, prise atomique, date limite et rejet des résultats répétés. Le processus a appelé le fournisseur Ollama existant sur `127.0.0.1:11434`, avec vérification de l’empreinte de `qwen3-vl:4b-instruct`. Aucun appel Gemini. Le banc ne fait pas partie du service livré.

| Essai isolé en français | Appel complet | Calcul Ollama | Contrôle effectué |
| --- | ---: | ---: | --- |
| Coach, régularité à domicile | 11,91 s | 10,85 s | HTTP 201, réponse de 323 caractères. Même identifiant rejoué sans nouveau message ni débit supplémentaire. |
| Programme sans matériel | 8,85 s | 7,86 s | HTTP 201, deux séances. Confirmation enregistrée en base, seconde confirmation refusée avec 409. |
| Nutrition Vision, [photo publique de salade](https://images.pexels.com/photos/16723273/pexels-photo-16723273.jpeg) | 24,01 s | 22,94 s | HTTP 201, cinq propositions, aucun repas enregistré automatiquement. |

Les cinq propositions sont tomate, concombre, laitue, poivron vert et oignon. La qualité des portions et des nutriments n’a pas été mesurée. Le membre doit pouvoir corriger et confirmer les estimations. Ces durées incluent une interrogation par seconde côté Mac. Elles ne mesurent ni Internet, ni le démarrage de Vercel ou Neon, ni le rendu sur téléphone.

- Refus sans JWT et refus d’un JWT membre sur la route machine, HTTP 401. Accès à la conversation d’un autre membre, 404. Consentement refusé, 400. Lecture d’une tâche avec une clé différente impossible. Deuxième dépôt du même résultat, 409.
- Avant démarrage et après arrêt du processus, HTTP 503 sans débit supplémentaire, vérifié en base. Le solde réel passe de 20 à 17 pour les trois inférences. L’API actuelle renvoie toutefois `remaining: 0` quand le fournisseur est indisponible. Distinguer indisponibilité et quota épuisé dans le futur contrat.
- La table de transit était vide après les succès. Les messages, les analyses structurées et le programme confirmé suivent les règles métier existantes. Aucune photo privée utilisée.
- Deux analyses de la même photo demandées simultanément ont pris 16,07 et 30,86 s. À six secondes, la vérification basée uniquement sur la dernière récupération déclarait le Mac absent pendant le calcul. Un signal de présence indépendant a corrigé ce défaut sur le banc. Le prochain essai doit aussi distinguer un processus vivant d’un modèle bloqué.

## Architecture proposée pour le pilote

```mermaid
sequenceDiagram
    participant A as FitLife mobile ou Web
    participant D as Django sur Vercel
    participant N as Neon
    participant M as Agent privé du Mac
    participant O as Ollama local
    M->>D: HTTPS sortant, présence signée et capacité
    A->>D: HTTPS, JWT, consentement, identifiant de requête
    D->>N: Transaction courte, tâche chiffrée à durée limitée
    D-->>A: 202 et identifiant opaque
    M->>D: HTTPS sortant, demande de tâche
    D->>N: Réservation exclusive
    D-->>M: Tâche chiffrée, délai, identifiant de réservation
    M->>O: API sur 127.0.0.1 uniquement
    O-->>M: Réponse structurée
    M->>D: HTTPS sortant, résultat chiffré et lié à la tâche
    D->>N: Validation, écriture unique, suppression du transit
    A->>D: HTTPS, JWT, état de sa propre tâche
    D-->>A: En attente, résultat validé ou échec explicite
```

1. **Limiter le pilote.** Uniquement comptes volontaires autorisés, fenêtre de deux heures maximum par jour, un calcul actif et une seule attente. Fermer l’admission hors fenêtre, si le dernier signal est périmé ou si le modèle est indisponible. Retourner 503 avant réservation dans ces cas et 429 si la file est pleine. Aucun repli vers un fournisseur distant.
2. **Changer le contrat de manière explicite.** Définir un mode distinct du mode local, informer de l’identité de l’opérateur du Mac et des destinataires, recueillir le consentement correspondant. Retourner 202 rapidement et consulter l’état avec temporisation progressive uniquement à l’écran actif. Reprendre avec le même identifiant après perte du réseau. Le client utilise aujourd’hui 35 s à distance et 100 s en local. Les mesures simultanées laissent trop peu de marge pour conserver un appel synchrone.
3. **Conserver l’autorité de Django.** Lier tâche, compte, conversation et empreinte de la demande. Rendre la réservation persistante et atomique avec le quota. Le contexte actuel de `retries.claim` supprime les réservations inachevées à la sortie de la requête. Il faut une migration dédiée, un état durable, une échéance, un bail exclusif et une seule finalisation. Débiter une fois par tentative effectivement prise en charge, y compris si le modèle échoue. Conserver les plafonds V4 de 4 par minute et 20 par 24 h par membre, 100 par 24 h au total. Vérifier les droits et la version de la conversation à la remise. Ignorer les résultats tardifs, annulés ou liés à un compte supprimé. Aucun appel d’outil ni écriture métier par le modèle.
4. **Séparer les identités.** Le Mac initie toutes les connexions. Aucun tunnel ni transfert de port. Identité machine révocable distincte par environnement, clé en trousseau, requêtes signées par une bibliothèque éprouvée avec méthode, chemin, corps, horodatage et nonce à usage unique. Accès limité à la présence, à la réservation et au dépôt. Aucune clé de signature Django/JWT, aucun accès Neon, GitHub ou Vercel administrateur sur l’agent. Le jeton éphémère du banc doit être remplacé avant tout essai Internet.
5. **Contrôler le calcul.** Distinguer disponibilité du modèle, activité du processus et capacité restante. Séparer le signal de présence de la boucle de calcul. Fixer un délai de prise en charge et une durée maximale de calcul. Après expiration, invalider le bail, nettoyer les données et signaler l’échec. Ne publier aucune réponse inventée. Conserver la saisie manuelle et les brouillons.

## Confidentialité et réseau

- HTTPS avec validation du certificat et du nom d’hôte du téléphone à Vercel et du Mac à Vercel. [Connexion Neon](https://neon.com/docs/connect/connect-securely) mutualisée avec `sslmode=verify-full`, certificat racine et `channel_binding=require` dans les réglages V4. Le PostgreSQL local du banc ne valide pas ce trajet distant. HTTP réservé à la boucle locale du Mac pour Ollama.
- Django et le processus du Mac voient le contenu déchiffré. Il n’y a pas de chiffrement de bout en bout depuis le téléphone. Restreindre les administrateurs, isoler le compte système, chiffrer le disque, exclure corps, en-têtes, jetons et photos des journaux, traces et rapports d’erreurs. Vérifier également la rétention chez les hébergeurs avant toute donnée personnelle.
- Ne transmettre que la demande, la langue et les éléments nécessaires. Exclure les identifiants et coordonnées. Autoriser le contexte du profil séparément. Le texte libre et les photos restent potentiellement identifiants même après filtrage. Aucune donnée vers [Gemini Free Tier](https://ai.google.dev/gemini-api/terms).
- Filtrer le JPEG avant décodage, maximum 1 500 000 octets, 6 millions de pixels et 4 096 pixels par côté. Réencoder en RGB sur 1 024 pixels au maximum, sans EXIF. La limite HTTP FitLife de 2 100 000 octets est inférieure à la [limite Vercel par défaut](https://vercel.com/docs/functions/limitations). Vérifier aussi la taille finale chiffrée et encodée dans les deux sens.
- La file introduirait une conservation temporaire supplémentaire. Chiffrer les charges avant écriture, lier identifiant, sens, réservation et échéance au contenu authentifié. Prévoir des clés de session courtes hors de Neon, détruites en fin de fenêtre. Effacer la charge dès prise en charge et à expiration, y compris en cas de panne. Une échéance logique seule ne supprime pas les lignes ni les copies dans les sauvegardes. Vérifier les délais réels, la destruction des clés et le nettoyage de reprise. Pour le premier essai, limiter les images à des photos publiques.
- Seule l’écoute sur la boucle locale et l’utilisation du modèle local attendu sont établies. L’arrêt global des fonctions cloud d’Ollama n’a pas été confirmé sur le processus existant. Avant le pilote, appliquer [le mode local exclusif](https://docs.ollama.com/faq) avec `OLLAMA_NO_CLOUD=1` ou `disable_ollama_cloud`, contrôler le redémarrage, interdire les sorties réseau du processus Ollama et limiter celles de l’agent au domaine de l’API. Vérifier que le port 11434 reste inaccessible depuis une autre machine.

## Coût et disponibilité

[Les conditions Vercel Hobby](https://vercel.com/legal/terms) limitent l’usage à un cadre personnel ou non commercial. Vérifier l’éligibilité du projet et les soldes de consommation avant le pilote. Les chiffres ci-dessous sont des projections sur 30 jours, sans engagement de disponibilité.

| Hypothèse | Consommation estimée | Décision |
| --- | ---: | --- |
| Interroger Neon en permanence avec un calcul maintenu à 0,25 CU | 180 CU-h par mois | Dépasse les [100 CU-h par projet Neon Free](https://neon.com/docs/introduction/plans). À exclure. |
| Deux heures par jour à 0,25 CU | 15 CU-h avant autres usages, montée en charge et délai de suspension | Vérifier le solde et garder une marge pour les usages ordinaires. |
| Une interrogation HTTPS toutes les 5 s pendant ces deux heures | 43 200 appels par mois | Doubler à 86 400 si la présence est envoyée séparément à la même cadence. Compter aussi les clients, résultats, autres routes, CPU, mémoire et transfert dans les [limites Hobby](https://vercel.com/docs/plans/hobby). |
| Un Mac en veille, déconnecté ou sans modèle utilisable | Aucune inférence | Échec explicite. L’accès aux fonctions classiques doit rester indépendant. |

Le pilote utilise le Mac, la connexion et l’électricité existants. Fixer une limite de durée, arrêter automatiquement le pilote avant épuisement des quotas partagés et ne souscrire aucune extension. Une surveillance de l’usage réel est indispensable. Pour élargir les horaires, une piste séparée consiste à déposer uniquement un identifiant opaque dans [Vercel Queues](https://vercel.com/docs/queues) et à interroger la file côté Vercel sans connexion Neon au repos. Garder le [jeton OIDC](https://vercel.com/docs/queues/api) côté Vercel. [Le comptage des opérations](https://vercel.com/docs/queues/pricing), les requêtes à vide, la cohérence avec Neon et les reprises doivent être testés avant cette option. Aucun service de file activé.

## Sécurité et décision de déploiement

| Contrôle | Résultat au 27 décembre | Condition avant ouverture |
| --- | --- | --- |
| Django et JWT | Vercel indique deux variables sensibles distinctes par leur nom. Les métadonnées ne prouvent ni les valeurs ni la rotation de la clé historique. JWT d’accès 15 min et renouvellement 24 h. Déconnexion avec révocation du renouvellement. | Obtenir une preuve privée ou autoriser la [rotation](secrets.md). Ne pas placer l’ancienne clé compromise dans [les clés de secours Django](https://docs.djangoproject.com/en/5.2/ref/settings/#secret-key-fallbacks). Conserver une [clé JWT indépendante](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/settings.html#signing-key). Prévoir une reconnexion. |
| Purge | `CRON_SECRET` absent des métadonnées Production. En local, absence, mauvais secret, ancien secret et JWT membre refusés avec 404. Appel valide 200. | Après accord, créer trois valeurs indépendantes si rotation complète, chacune issue de 64 octets aléatoires encodés en Base64 URL dans un coffre. Réserver `CRON_SECRET` à Vercel Production et à la purge. Redéployer après autorisation, contrôler [l’en-tête Bearer](https://vercel.com/docs/cron-jobs/manage-cron-jobs) sans l’enregistrer et vérifier la purge. Planification `15 3 * * *`, dans l’heure de 03 h UTC sur [Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing). Ne pas l’utiliser pour piloter les inférences. |
| HTTPS et CORS | V3, santé HTTPS 200, HSTS 3 600 s avec sous-domaines. Prévol de connexion, origine GitHub Pages autorisée, aucune autorisation pour une origine témoin inconnue. | Refaire en préproduction V4. `check --deploy` conserve `security.W021`. Ne pas activer le préchargement HSTS sans maîtrise durable des domaines. |
| Pillow | 13.0.0. Une alerte [CVE-2026-137940](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9) sur division ou modulo entiers ImageMath. Aucune utilisation trouvée dans le backend. Liste JPEG stricte et test de rejet TIFF. | Alerte ouverte. 13.1.0 annoncée corrigée, absente des versions stables proposées par [PyPI](https://pypi.org/project/pillow/) lors du contrôle. Dès publication, épingler une version corrigée compatible, relancer `pip check`, `pip-audit`, Django et les photos de référence avant les photos privées. |

**Répétition locale de rotation.** Deux processus Django successifs, réglages de production hors Vercel et secrets jetables. L’ancienne signature Django a été rejetée, les anciens JWT d’accès et de renouvellement ont reçu 401 et l’ancien jeton de purge 404. Nouvelle connexion et renouvellement réussis, renouvellement refusé après déconnexion. Aucun test de secret contre V3.

**Régression locale.** 154 tests Django et 133 tests JavaScript réussis, lint Expo et TypeScript réussis. Aucune migration manquante, `pip check` réussi, `npm audit` sans alerte. Les deux nouveaux tests couvrent les signatures retirées et les exigences sur le secret de purge. Le banc séparé avec présence indépendante a terminé les deux analyses en 15,92 et 30,78 s. À six secondes, deux tâches étaient présentes et le service était signalé en ligne. Après arrêt du processus, il a été signalé indisponible.

## Ordre de validation

1. Valider le périmètre non commercial, les horaires, le responsable du Mac, la conservation et le consentement. Conserver l’IA distante désactivée par défaut.
2. Intégrer et tester le contrat asynchrone, les permissions, l’agent isolé et la migration dans une branche dédiée, derrière une option serveur désactivée. Examiner les journaux et les règles de suppression. Ne jamais remplacer l’adresse locale d’Ollama par une URL publique.
3. Après accord pour une préproduction isolée, utiliser des secrets et une base de test indépendants de V3. Vérifier les trois parcours dans l’application déployée, sur iPhone, Android et Web, en Wi-Fi et réseau mobile. Mesurer latences médiane et 95e centile, échecs, CPU et consommation réelle. Tester simultanéité, pertes réseau, veille, relance, révocation, changement de compte, suppression et reprise sans doublon. Aucun de ces essais Internet ou physiques n’est couvert par ce banc.
4. Lever les réserves sur les secrets et Pillow. Obtenir les autorisations distinctes de rotation, fusion et déploiement. Suivre la [procédure de release](release-v4.md) et le [plan PostgreSQL](reprise-postgresql.md).
5. En cas de défaut, fermer l’admission, révoquer l’identité machine, arrêter l’agent, invalider les tâches et supprimer le transit. Maintenir la saisie manuelle et les données confirmées. Revenir au code compatible avec le schéma en conservant les nouvelles clés. Ne restaurer une sauvegarde qu’après validation de la perte potentielle des écritures récentes.
