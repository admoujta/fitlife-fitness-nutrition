# Agent IA privé · préproduction FitLife V4

Le 27 décembre 2026, l’application Expo Web a envoyé de véritables demandes à Django sur **Vercel Preview**. PostgreSQL 17 sur **Neon Free** a conservé les données du compte de recette. Un agent sur le Mac a exécuté **Qwen3-VL 4B Instruct** avec Ollama. La V3 publique n’utilise aucun de ces accès.

## Démarrer et arrêter sur le Mac de démonstration

Depuis la racine du dépôt, vérifier que le modèle local est installé et qu’Ollama écoute uniquement sur `127.0.0.1:11434`. Si un serveur est déjà lancé, contrôler ses réglages avant de démarrer un second processus. Pour un démarrage dédié, utiliser la [configuration locale](https://docs.ollama.com/faq) suivante dans un premier terminal.

```sh
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=2 ollama serve
```

Dans le terminal du projet, utiliser l’environnement Python existant ou suivre [l’installation du backend](../README.md). Le Mac de recette dispose du fichier de jumelage en dehors du dépôt.

```sh
backend/.venv/bin/python -m pip install -r backend/requirements.txt
scripts/fitlife-agent.sh start
```

Attendre « Mac connecté ». Arrêter par Ctrl-C ou dans un autre terminal.

```sh
scripts/fitlife-agent.sh stop
```

Le processus fonctionne au premier plan. Une session dure au maximum deux heures avant la fin de la prise de nouvelles tâches. Un calcul déjà pris peut se terminer. Après cinq minutes sans travail, il s’arrête tout seul. Pour une séance plus courte, utiliser par exemple `scripts/fitlife-agent.sh start --minutes 30 --idle 120`. Les bornes sont 1 à 120 minutes et 10 à 600 secondes d’inactivité. L’arrêt de l’agent ne coupe pas le serveur Ollama utilisé par d’autres applications. Une coupure brutale peut demander jusqu’à 22 secondes avant une nouvelle connexion.

## Trajet des données

```mermaid
sequenceDiagram
    participant App as FitLife
    participant API as Django sur Vercel
    participant DB as Neon
    participant Mac as Agent Mac
    participant Model as Ollama
    Mac->>API: HTTPS sortant, demande de travail authentifiée
    App->>API: JWT, consentement, demande et UUID
    API->>DB: Insertion unique de la tâche chiffrée
    API-->>App: 202 queued
    Mac->>API: HTTPS sortant, prochaine tâche
    API->>DB: Verrou, quota, bail et effacement de la charge
    API-->>Mac: Tâche chiffrée
    Mac->>Model: 127.0.0.1 uniquement
    Mac->>API: Présence pendant le calcul
    App->>API: GET de sa propre tâche
    API-->>App: 202 running
    Model-->>Mac: Réponse structurée
    Mac->>API: Résultat chiffré et bail
    API->>DB: Validation, écriture unique et effacement du contexte
    App->>API: GET de sa propre tâche
    API-->>App: 200 résultat ou échec explicite
```

- Le client n’envoie rien sans consentement spécifique au Mac. Le profil sportif est optionnel. Le Coach limite le contexte aux six derniers messages autorisés du même destinataire et écarte les tours personnalisés si le partage est désactivé.
- Les tâches et les résultats utilisent des enveloppes authentifiées PyNaCl Box. Les clés de jumelage sont distinctes des secrets Django, JWT et de purge. Le serveur contrôle l’horodatage à 45 s près, la session et l’unicité du nonce. Les réponses sont liées au nonce de la requête. Un JWT utilisateur ne donne aucun droit machine.
- Le Mac n’a besoin ni d’une URL de base de données ni d’un jeton d’administration. Il interroge le serveur toutes les cinq secondes au repos pendant la fenêtre ouverte et signale sa présence toutes les six secondes environ pendant l’inférence. Il ne publie aucun port. L’agent vérifie l’écoute locale, le modèle local et son empreinte. Aucun modèle distant de secours, aucun téléchargement automatique et aucun appel Gemini.
- Django et le Mac voient le contenu en clair pendant son traitement. Les clés de jumelage persistent entre sessions. Une sauvegarde Neon peut conserver des lignes chiffrées après leur effacement logique. Restreindre les accès au Mac, activer le chiffrement du disque, contrôler sauvegardes, journaux, clés et rétention avant un pilote avec de vraies données personnelles. L’agent exige désormais `cloud.disabled` à vrai sur `/api/status` avant l’interrogation et avant l’inférence. Le 27 décembre, il a refusé le service existant dont le cloud restait disponible. Une instance temporaire sur un autre port de boucle locale a confirmé le mode hors cloud avant et après un vrai chat et une photo publique. La recette suivante avec le serveur sur 127.0.0.1:11434 et `cloud.disabled=true` a également réussi, avec quatre réponses réelles sur la Preview sans Pillow. Revérifier le serveur au moment de la bascule.
- Une seule tâche active par compte et deux au total, dont un calcul à la fois. La réservation atomique au retrait applique 4 demandes par minute et 20 par 24 h par membre, 100 sur 24 h au total. Une inférence commencée puis échouée compte. Un refus hors ligne avant prise ne compte pas. L’API limite aussi les soumissions à 12 et les consultations de tâches à 60 par minute et par compte.
- File limitée à 220 s, bail de calcul de 115 s, délai HTTP local Ollama de 90 s. Une réponse tardive ou répétée ne peut pas ajouter de données. Les images JPEG sont contrôlées puis reconstruites sans métadonnées. Les valeurs sont des estimations à confirmer. Les programmes ne sont planifiés qu’après validation de l’utilisateur.
- Retrait, fin, échec, arrêt ou expiration effacent les champs de transit correspondants. Après une panne brutale, la consultation du statut ou de la tâche, le passage de l’agent ou la purge nettoient les données devenues inutiles. La date limite interdit un traitement tardif. Elle ne garantit pas une suppression physique à la seconde si tout est arrêté. Les reçus sans contenu métier expirent après 24 h. La commande `purge_security` retire les lignes expirées. [Vercel Cron](https://vercel.com/docs/cron-jobs) ne lance pas les tâches planifiées sur Preview. La route protégée a été testée manuellement sur cette cible.

## Configuration des environnements

Le mode reste désactivé par défaut. Ne pas réutiliser les secrets, utilisateurs ou sauvegardes V3. Toute configuration supplémentaire nécessite l’autorisation du responsable.

| Élément | Emplacement et portée |
| --- | --- |
| `FITLIFE_AI_PROVIDER=private_mac` | Django de préproduction uniquement. Les autres fournisseurs ne sont jamais appelés dans ce mode. |
| `FITLIFE_RELAY_PRIVATE` et `FITLIFE_AGENT_PUBLIC` | Clé privée du serveur et clé publique du Mac, 32 octets chacune encodés en hexadécimal. Générer deux paires indépendantes avec `nacl.public.PrivateKey.generate()`, de préférence sur leurs hôtes respectifs. Échanger uniquement les clés publiques. |
| `DATABASE_URL` | Connexion Neon mutualisée, certificat vérifié et liaison de canal exigée. Effectuer les migrations sur la connexion directe du projet de recette. |
| `DJANGO_SECRET_KEY`, `DJANGO_JWT_SIGNING_KEY`, `CRON_SECRET` | Trois secrets indépendants et sensibles en Preview. Aucune clé en clair dans les arguments, l’application, les rapports ou Git. |
| Groupe `fitlife-private-mac` | Seuls les comptes actifs explicitement autorisés peuvent accéder au pilote. |
| `~/Library/Application Support/FitLife/agent.json` | Mode 600. Champs `origin` (origine HTTPS exacte sans chemin), `private` (privée Mac), `peer` (publique serveur). Le champ `preview_access` est réservé au [contrôle d’accès automatisé Preview](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/protection-bypass-automation). |
| `EXPO_PUBLIC_API_URL` | Seule l’URL HTTPS terminée par `/api/` est publique. Aucune clé de test dans le bundle. |

Les accès de recette sont limités au projet isolé. Lors d’une nouvelle Preview, vérifier la cible avant de renouveler le jumelage ou de mettre à jour les origines. Une application distribuée ne doit jamais embarquer le secret d’automatisation Vercel.

## Rejouer la recette Web protégée

Le test utilise Chrome, Playwright et un export Web local. Le navigateur charge seulement les fichiers statiques depuis le disque. Les requêtes API passent directement en HTTPS vers la Preview avec le contrôle d’accès d’automatisation. Le navigateur utilise le formulaire de connexion FitLife. L’agent et le backend traitent réellement les quatre demandes. Aucun résultat API injecté. Chaque exécution enregistre un programme et un repas sur un compte de test. N’utiliser qu’une photo publique.

Préparer le fichier privé de recette `browser.json` en mode 600 avec `origin`, `preview_access`, `username` et `password` d’un compte jetable autorisé. Sur le Mac de test, les fichiers de recette sont prêts. Démarrer l’agent puis exécuter depuis le dépôt avec la photo publique indiquée ci-dessous.

```sh
QA="$HOME/Library/Application Support/FitLife"
WEB="$(mktemp -d)"
export EXPO_NO_DOTENV=1
export EXPO_PUBLIC_API_URL="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["origin"]+"/api/")' "$QA/browser.json")"
npx expo export --platform web --output-dir "$WEB/web"
npm install --prefix "$WEB/qa" --no-audit --no-fund --ignore-scripts playwright
NODE_PATH="$WEB/qa/node_modules" node scripts/check-private-mac.mjs "$WEB/web" "$QA/browser.json" "$QA/salade.jpg"
```

La recette vérifie l’autorisation, l’attente, le calcul, la réponse du Coach et le suivi dans le même fil, les deux séances, la galerie, les estimations, la correction à 123 g et la confirmation. Il reste à vérifier les appareils physiques et la caméra native sur une cible accessible aux appareils autorisés.

## Mesures du 27 décembre 2026

Premier passage complet en français dans Chrome à 393 × 852. Compte de test sur une base vide peuplée des références FitLife.

| Étape | Délai mesuré du bouton au résultat |
| --- | ---: |
| Coach | 17,61 s |
| Question de suivi | 9,14 s |
| Proposition de deux séances | 13,00 s |
| Vision sur la [salade publique](https://images.pexels.com/photos/16723273/pexels-photo-16723273.jpeg) | 31,68 s |

Un deuxième passage complet après durcissement du nettoyage a pris 9,27 s, 9,21 s, 12,99 s et 17,43 s dans le même ordre. Ces essais sont ponctuels et ne représentent pas une garantie de latence.

Contrôle de la base après le premier passage, six messages, un programme de deux séances, une analyse confirmée et cinq lignes au journal, dont une à 123 g. Quatre tâches terminées avec les champs de transit vides. Le solde a baissé de 20 à 16. Le Mac est resté allumé. Après arrêt normal puis interruption brutale du processus agent, les demandes hors ligne ont reçu 503 et le solde est resté à 16.

HTTPS, HSTS, connexion Neon vérifiée avec TLS, accès anonyme refusé, révocation du renouvellement après déconnexion, purge autorisée avec le secret de recette et refusée sans celui-ci ou avec un JWT membre. Aucun contrôle d’un secret sur la production.

## Coût et arrêt du pilote

Aucun achat. [Vercel Hobby](https://vercel.com/docs/plans/hobby) pour un usage personnel ou non commercial et [Neon Free](https://neon.com/docs/introduction/plans) dans leurs quotas. La machine et sa connexion restent nécessaires. Deux heures quotidiennes pendant 30 jours à 0,25 CU représentent 15 CU-h hors autres usages et délai de suspension. Un calcul actif permanent atteindrait 180 CU-h, au-delà des 100 CU-h incluses par projet. Les compteurs peuvent être décalés. Vérifier l’usage avant chaque série de démonstrations, limiter les sessions et garder une marge. Aucune garantie de disponibilité continue.

Pour suspendre la démonstration, arrêter l’agent. Pour fermer l’environnement, retirer les autorisations du groupe, désactiver le fournisseur et révoquer les secrets de test après autorisation. Ne pas supprimer les données V3. Pour la production, consulter la [procédure de reprise](reprise-postgresql.md) et la [rotation des secrets](secrets.md).

**Relevé après les deux essais.** Le tableau de consommation Hobby indiquait 3 007 invocations sur 1 000 000, 0,0622 heure CPU sur 4 et 0,0273 Go de transfert d’origine sur 10 pour l’ensemble du compte. Le calcul Neon de recette est limité à 0,25 CU avec [suspension automatique](https://neon.com/docs/introduction/scale-to-zero). Les compteurs de consommation de ce nouveau projet affichaient encore zéro malgré les requêtes vérifiées. Aucune consommation exacte de Neon ne peut être déduite de cette valeur. Après le second passage, le délai d’inactivité de test de 70 s a arrêté l’agent et le statut distant a confirmé l’indisponibilité avec 12 demandes restantes.
