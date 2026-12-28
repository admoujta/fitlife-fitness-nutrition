# FitLife AI et Nutrition Vision

## Décision de diffusion à 0 DH

Le [pilote de préproduction](agent-prive.md) met en œuvre une file PostgreSQL chiffrée et un agent sortant. Les trois parcours ont réussi dans Expo Web avec le backend distant. L’[étude initiale](etude-ia-distante.md) conserve les observations du banc local précédent.

**Conserver la génération désactivée sur la production V3 et hors pilote.** Le mode `private_mac` est réservé à un projet isolé, des secrets indépendants et des membres du groupe de recette. Aucun tunnel, port Ollama ou proxy public. Les autres membres peuvent continuer à saisir manuellement des repas et des séances.

| Possibilité | Confidentialité, coût et limites | Décision |
| --- | --- | --- |
| Ollama et Qwen3-VL sur le Mac | Utilise du matériel et de l’électricité locaux. Modèle contrôlé par Django et accessible sur la seule boucle locale. La [FAQ Ollama](https://docs.ollama.com/faq) documente `OLLAMA_NO_CLOUD=1`. | Démonstration privée sur données de test. Aucun accès Internet entrant. |
| API hébergée gratuite | Les [conditions Gemini](https://ai.google.dev/gemini-api/terms) excluent les données sensibles, confidentielles ou personnelles des services gratuits concernés. Un quota offert ne suffit pas à valider le traitement de photos et de profils. | Exclue pour les membres. Aucun appel Google dans cette recette. |
| Inférence sur le téléphone | [LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM) prend en charge des entrées visuelles et plusieurs plateformes. L’exécution sur appareil éviterait un serveur d’inférence facturé et permettrait de garder le contenu sur le téléphone. Elle exige un modèle mobile compatible, des tests de licence, mémoire, autonomie, langues, intégrité des téléchargements et absence de transmission par la télémétrie. | Piste à étudier ultérieurement. Aucune intégration dans V4, aucune compatibilité présumée avec le fichier Ollama actuel. |
| Agent privé sur Mac | Appels HTTPS sortants, file Neon, calcul local et disponibilité limitée aux sessions ouvertes. | [Pilote de préproduction testé](agent-prive.md). Aucun accès public ni disponibilité permanente. |

La configuration de démonstration et les essais historiques d’autres fournisseurs sont documentés ci-dessous. Ils ne constituent pas une autorisation d’activation.

## Activer le service

L’IA est désactivée à l’installation. Les historiques, leur suppression et la confirmation d’une analyse existante restent disponibles quand le fournisseur est hors ligne. La validation historique du 22 décembre a utilisé trois requêtes Gemini sur un projet Free Tier confirmé sans facturation liée. Aucun achat, abonnement ou appel OpenAI réel.

1. Préparer le [backend Django](../backend/README.md) avec `backend/requirements.txt`. La migration additive `intelligence.0001_initial` crée les tables des conversations, messages, analyses et compteurs de requêtes. La migration `intelligence.0002_programs` ajoute le destinataire, les propositions, les suggestions et les séances planifiées. La migration `intelligence.0003_mobile_retries` protège les nouvelles tentatives après une coupure. Appliquer les migrations sur la base de développement et lancer `python manage.py seed_exercises` depuis `backend/`. Les programmes utilisent les exercices présents dans le catalogue.
2. Laisser `FITLIFE_AI_PROVIDER=disabled` et `FITLIFE_AI_KEY` vide pour les simulations. Pour la démonstration locale Google, suivre la section Gemini. Après accord explicite sur le budget et le traitement des données, le responsable peut sélectionner `openai` et fournir une clé d’API de projet à portée minimale dans le gestionnaire de secrets du **backend uniquement**. En local, utiliser le fichier ignoré `backend/.env`. Éviter les journaux, commandes contenant la clé, variables Expo et fichiers suivis. Voir [la procédure de rotation](secrets.md).
3. Redémarrer le backend concerné et ouvrir FitLife AI avec un compte de test. L’état `configured` indique la présence d’une configuration reconnue. Seule une requête autorisée vérifie l’accès effectif au modèle. Une clé refusée renvoie une erreur explicite, sans enregistrer de réponse. Pour désactiver les nouveaux appels, remettre le fournisseur à `disabled` et redémarrer le backend.
4. Pour un autre fournisseur, implémenter `name`, `demo` et `generate(instructions=…, data=…, schema=…, image=…)` dans un adaptateur enregistré dans [providers.py](../backend/intelligence/providers.py). Fixer l’hôte HTTPS côté serveur et garder le même contrat JSON. Revoir les coûts, les conditions, la notice et le consentement client en cas de changement du destinataire des données.

## Ollama local

**Option retenue avec un budget de 0 DH de service.** Le Mac exécute Django, PostgreSQL et [Qwen3-VL 4B Instruct](https://ollama.com/library/qwen3-vl:4b-instruct) via Ollama. Les [poids du modèle](https://huggingface.co/Qwen/Qwen3-VL-4B-Instruct) sont distribués sous Apache 2.0. Compter environ 3,3 Go à télécharger, puis du temps de calcul et de l’électricité sur la machine existante. Aucun abonnement ni clé. Le téléphone envoie la demande au serveur FitLife, qui exécute le modèle. Ce mode ne fonctionne pas sur Vercel avec Neon.

Sur iPhone ou Android, suivre [le lancement local de FitLife Dev](recette-mobile-v4.md). Les instructions suivantes démarrent le client Web.

### Démarrer sur le Mac de démonstration

1. Préparer une installation [locale isolée](../README.md#installation) et les deux catalogues. Utiliser un Mac de confiance, une base locale et des comptes fictifs pour les essais. Arrêter tout ancien serveur Django FitLife avant un changement de mode. Le script refuse de réutiliser un serveur Django si le fournisseur est précisé dans la commande.
2. Installer [Ollama](https://ollama.com/download), puis le lancer dans un premier terminal avec le [cloud désactivé](https://docs.ollama.com/faq). Vérifier dans son journal la désactivation et l’écoute sur la boucle locale. Ne pas publier ce port.

```bash
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=2 ollama serve
```

3. Dans un autre terminal, depuis la racine du projet, télécharger le modèle une fois puis démarrer FitLife. L’empreinte attendue commence par `84f7ed8042fa`. En cas de nouvelle révision, examiner les changements et refaire les essais avant de modifier l’empreinte complète dans le code.

```bash
export OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1
ollama pull qwen3-vl:4b-instruct
ollama list
FITLIFE_AI_PROVIDER=ollama FITLIFE_AI_KEY= FITLIFE_GEMINI_PAID_KEY= ./scripts/start-dev.sh
```

4. Ouvrir la vue Coach. Le statut doit afficher Ollama. Choisir la langue, saisir un message et vérifier le destinataire avant de consentir. Dans Vision, cadrer uniquement les aliments. Corriger les portions et privilégier la référence du catalogue ou l’étiquette quand elle est connue. Pour arrêter, fermer les deux processus puis relancer Django avec `FITLIFE_AI_PROVIDER=disabled`.

### Frontière de confidentialité

- Le serveur refuse les hôtes de base hors boucle locale, Vercel et Render dans ce mode. Il contrôle le nom et l’empreinte du modèle via [les modèles locaux](https://docs.ollama.com/api/tags), puis utilise exclusivement `127.0.0.1:11434/api/chat` sans redirection, outil, proxy ou repli cloud. Le contrôle de la machine, du pare-feu et des sauvegardes reste à la charge de l’exploitant. Une adresse locale ne garantit pas à elle seule l’intégrité du serveur.
- Les messages, plans et corrections sont conservés en base. Les photos sont réencodées en mémoire avant le calcul, sans conservation en base. Éviter les journaux de corps, captures de trafic et caches de débogage. Pour les données personnelles, utiliser HTTPS sur un serveur privé maîtrisé, sans debug, avec contrôle des accès et des sauvegardes. Ne pas exposer Metro, PostgreSQL ou Ollama sur Internet.
- Les six derniers messages sont filtrés selon le destinataire et le partage de contexte. L’option de partage inclut niveau, objectif sportif, cible hebdomadaire, compteurs de deux semaines et détail limité des trois dernières séances terminées. Les autres fonctionnalités réseau comme la recherche par code-barres restent indépendantes.
- Les [réponses structurées](https://docs.ollama.com/capabilities/structured-outputs) sont validées côté Django. Délai socket local de 90 s pour la génération, 2 s pour l’inventaire et délai client de 100 s. Les mêmes quotas PostgreSQL s’appliquent. Une erreur ne crée ni réponse ni analyse fictive. Les conseils restent généraux. Les portions, ingrédients cachés et valeurs nutritives ne peuvent pas être établis avec certitude par une image. Le format du modèle sépare le poids de la portion des valeurs pour 100 g. L’interface et Django refusent une estimation dont les protéines, glucides et lipides dépassent ensemble 100 g pour 100 g. Les noms arabes sont contrôlés côté serveur en mode local.

### Contrat local

`GET /api/ai/status/` renvoie `local_inference: true` lorsque le modèle local est disponible. Les deux envois exigent `consent: true` et `local_inference: true`. Les consentements cloud ne sont pas interchangeables. Exemples de structures pour le chat et Vision, à envoyer séparément sur les mêmes routes que dans le tableau HTTP.

```json
{"language":"fr","content":"Prépare une séance à la maison","share_context":false,"plan":{"days":1,"equipment":"bodyweight"},"consent":true,"local_inference":true}
```

```json
{"language":"fr","image":"<JPEG en Base64>","consent":true,"local_inference":true}
```

Le bloc `plan` est facultatif. Il accepte de 1 à 4 séances et `bodyweight`, `dumbbells` ou `gym`. Le modèle propose des mouvements parmi les exercices admissibles. Django vérifie le volume proposé, rend les consignes et conserve le plan uniquement après [confirmation des dates](api.md#extensions-v4).

### Essai réel reproductible

Charger dans le processus une `DATABASE_URL` de test sur `127.0.0.1` avec droit de création de base, activer le venv et préparer trois JPEG publics autorisés. Le script utilise des utilisateurs de test et supprime sa base temporaire. Les noms des aliments et les conseils générés sont imprimés pour revue. Ne pas utiliser de contenu privé. Pour Chrome, préparer aussi l’export de la dernière section.

```bash
python scripts/check-ollama-live.py premier.jpg deuxieme.jpg troisieme.jpg
NODE_PATH=/chemin/qa/node_modules FITLIFE_QA_PHOTO=premier.jpg node scripts/check-ai.mjs /tmp/fitlife-ai-web --ollama-live
```

## Gemini personnel

**Inactif pour le projet Free Tier confirmé.** Les [conditions Google](https://ai.google.dev/gemini-api/terms) excluent la transmission de données personnelles aux services gratuits. Le budget fixé à 0 DH exclut l’activation payante. N’envoyer ni texte libre ni photo personnelle dans le mode gratuit.

Le code prévoit un mode distinct pour un éventuel autre déploiement. Il exigerait la vérification du [niveau de facturation](https://ai.google.dev/gemini-api/docs/billing#verify-billing), de la correspondance clé-projet, des régions, des conditions de traitement, de l’accès adulte et un accord budgétaire séparé. Le [tarif standard](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) consulté indique 0,25 USD par million de jetons texte ou image en entrée et 1,50 USD en sortie. Les quotas applicatifs ne garantissent pas un plafond monétaire.

Les contrôles côté serveur exigent le mode `gemini_paid`, une clé dédiée `FITLIFE_GEMINI_PAID_KEY`, une approbation `FITLIFE_GEMINI_PAID_APPROVED=yes` et le groupe Django `fitlife-gemini-adults` attribué après vérification. Le corps reprend le contrat local en remplaçant le champ `local_inference` par `google_paid`. Ne jamais utiliser une clé gratuite pour ce mode. Ces contrôles ne vérifient pas la facturation chez Google. Aucun accès n’a été accordé en production.

## Google Gemini en démonstration locale

Le modèle fixé côté Django est [Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite). Il accepte texte et image. Le [tarif standard consulté](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) indique l’entrée et la sortie gratuites sur le Free Tier. Le même modèle peut coûter de l’argent sur un projet payant. Avant tout essai, vérifier dans [AI Studio](https://aistudio.google.com/projects) le projet associé à la clé et l’absence de facturation liée. Les [plafonds effectifs](https://ai.google.dev/gemini-api/docs/rate-limits) dépendent du projet et peuvent changer. FitLife ne peut pas vérifier le niveau de facturation à partir de la clé seule et ne modifie jamais la facturation.

Les [conditions Google](https://ai.google.dev/gemini-api/terms) limitent cette démonstration de développement à des adultes de 18 ans ou plus dans une [région admise](https://ai.google.dev/gemini-api/docs/available-regions), dont le Maroc. Ne pas proposer cette démo gratuite aux utilisateurs de l’EEE, du Royaume-Uni ou de Suisse, ni dans un service susceptible d’être utilisé par des mineurs. L’attestation dans l’interface repose sur la déclaration de la personne. FitLife ne contrôle pas son âge ou sa localisation. Google peut utiliser les entrées et sorties gratuites pour améliorer ses produits et les faire examiner par des humains. Ne transmettre aucune information personnelle, sensible ou confidentielle.

### Configuration

Dans le fichier ignoré `backend/.env` du poste local, conserver `DEBUG=True`, utiliser une base de développement et définir `FITLIFE_AI_PROVIDER=gemini`. Fournir uniquement dans `FITLIFE_AI_KEY` la clé du projet gratuit. Ne jamais la copier dans un terminal, une variable Expo ou la PR. Relancer le serveur local et ouvrir Coach ou Nutrition puis Vision avec un compte fictif. Le statut doit indiquer **Google Gemini**. Les environnements avec `DEBUG=False` refusent ce fournisseur. Un seul fournisseur est sélectionné à la fois et aucun échec ne déclenche de basculement vers OpenAI. Revenir à `disabled` pour arrêter les appels.

### Limites imposées par le serveur

- Le Coach propose cinq questions guidées en français, anglais et arabe. L’application envoie un identifiant. Django reconstruit la question et les précédentes questions autorisées parmi les six derniers messages. Seuls des textes de référence et les noms des mouvements du catalogue de référence peuvent partir. Aucun titre, identifiant de compte, profil sportif, texte libre ou ancienne réponse ne part vers Google. Une relance reprend les intentions des questions précédentes. Elle ne reproduit pas nécessairement les exercices exacts d’une réponse antérieure.
- Vision propose une photo publique, consultable avant accord. Django fournit et analyse la même copie réencodée sans métadonnées. Les clés `image`, `content` et `share_context` sont interdites dans les requêtes Gemini. Les résultats restent modifiables et leur ajout au journal exige toujours une confirmation. Aucune correction du membre ne repart chez Google.
- Photo [Red Apple](https://commons.wikimedia.org/wiki/File:Red_Apple.jpg) d’Abhijit Tembhekar, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). La [miniature Wikimedia](../backend/intelligence/red-apple.jpg) de 960 × 870 pixels est redimensionnée par rapport à l’original puis recompressée par FitLife lors du chargement. Sa licence propre s’applique.
- Chaque envoi requiert le consentement Google et l’attestation de majorité. Le serveur utilise `generateContent` en HTTPS, une clé en en-tête, une [sortie JSON structurée](https://ai.google.dev/gemini-api/docs/generate-content/structured-output) et les mêmes validations métier que pour OpenAI. Les quotas FitLife restent partagés entre fournisseurs. Le serveur respecte le délai numérique `Retry-After` d’un refus 429, borné entre 1 et 86 400 secondes, avec 60 secondes par défaut. Il n’effectue aucune relance automatique.

### Contrat de démonstration

Les routes exigent un JWT. Les requêtes de génération comportent les booléens stricts `consent` et `google_demo`. Une demande destinée à l’autre fournisseur est rejetée avant tout appel externe.

| Requête sous `/api/ai/` | Corps ou résultat |
| --- | --- |
| `GET status/` | `demo: true`, fournisseur, quota et questions localisées indexées par `plan`, `short`, `weights`, `recovery` et `habits`. |
| `POST conversations/{id}/messages/` | `{"prompt":"plan","language":"fr","consent":true,"google_demo":true}` |
| `GET vision/sample/` | Champ `image` contenant le JPEG public en Base64. Aucun appel à Google. |
| `POST vision/` | `{"sample":"apple","language":"ar","consent":true,"google_demo":true}` |

### Résultats et reproduction

Le 22 décembre 2026, le [test réel volontaire](../scripts/check-gemini-live.py) a exercé les routes JWT sur une base locale temporaire. Trois réponses HTTP 201 ont passé la validation. Le Coach a proposé deux séances en français, puis une seule après relance en anglais. Vision a identifié la pomme en arabe. Aucune entrée de repas créée. Cet échantillon ne mesure ni la fiabilité générale du modèle ni l’exactitude nutritionnelle.

Pour le reproduire seulement après confirmation du Free Tier, utiliser la configuration locale ci-dessus. Charger dans le processus une `DATABASE_URL` locale sur `127.0.0.1` avec droit de création de bases, puis lancer `backend/.venv/bin/python scripts/check-gemini-live.py --free-tier-confirmed` depuis la racine. Le script crée une base jetable, effectue au plus trois appels espacés de quinze secondes et efface la base. Les tests habituels restent simulés.

## OpenAI · Coûts et conditions consultés le 21 décembre 2026

L’adaptateur utilise l’API Chat Completions et le modèle **GPT-5.4 mini** pour l’entrée texte et image, avec une sortie JSON contrainte. Selon la [fiche du modèle](https://developers.openai.com/api/docs/models/gpt-5.4-mini), le niveau gratuit ne donne pas accès au modèle. Le niveau Build affiche 5 000 requêtes et 2 millions de jetons par minute. Les plafonds propres au projet, ses crédits, sa région et son éligibilité doivent être vérifiés dans son tableau de bord avant activation.

| Tarif standard affiché par million de jetons | USD |
| --- | ---: |
| Entrée | 0,75 |
| Entrée en cache | 0,075 |
| Sortie | 4,50 |

Une demande de 2 000 jetons en entrée sans cache et 400 en sortie coûterait environ 0,0033 USD. Une photo de 1 024 × 1 024 pixels ajoute environ 1 229 jetons d’entrée, soit 0,00092 USD, d’après le [calcul des coûts Vision](https://developers.openai.com/api/docs/guides/images-vision#calculating-costs). Ces exemples excluent les taxes et les éventuels suppléments régionaux. Les compteurs de FitLife limitent le nombre de demandes. La facture dépend des jetons effectivement consommés.

Les [conditions du service API](https://openai.com/policies/services-agreement/) couvrent l’intégration dans une application et le traitement des données personnelles. Ne pas transmettre de données médicales protégées sans vérifier l’éligibilité du service et les accords requis. Le [règlement d’utilisation](https://openai.com/policies/usage-policies/) encadre notamment les conseils réservés à des professionnels et les comportements alimentaires dangereux. Garder le produit dans le domaine du bien-être général.

## OpenAI · Trajet des données et consentement

```mermaid
sequenceDiagram
    participant App as Expo
    participant API as Django REST
    participant DB as PostgreSQL
    participant AI as Fournisseur autorisé
    App->>API: JWT et demande consentie
    API->>DB: Vérifier le compte et réserver le quota
    opt Partage sportif explicite
        API->>DB: Lire les statistiques de ce compte
    end
    API->>AI: Données limitées ou JPEG réencodé
    AI-->>API: Objet structuré
    API->>API: Vérifier la réponse
    API->>DB: Écrire un échange ou des aliments estimés
    API-->>App: Résultat vérifié par le serveur
    opt Confirmation manuelle du repas
        App->>API: Portions corrigées et confirmation
        API->>DB: Inscrire le repas dans une transaction
    end
```

- **Coach.** Le fournisseur reçoit la demande et jusqu’à six messages récents du même fil. Sans partage sportif, les échanges ayant utilisé ce partage sont exclus. Avec partage, Django ajoute le niveau et l’objectif du profil, la cible hebdomadaire, les nombres de séances terminées sur deux périodes consécutives de sept jours UTC et les durées arrondies et nombres de séries des trois dernières séances terminées. Le calcul part des enregistrements du compte. Les champs identité, notes libres, titres des séances et données de sommeil restent hors de cet extrait. Le contenu tapé par le membre peut lui-même inclure des données sensibles.
- **Programme.** Le modèle choisit le sujet, les conseils, les exercices et le déroulé de une à quatre séances. Chaque séance comporte jusqu’à cinq mouvements distincts, chacun en une à trois séries. Le serveur produit les statistiques et le texte du Coach en français, anglais ou arabe à partir de ces choix validés. Les sujets médicaux sont orientés vers un professionnel. Ce format limite les sujets et les formulations possibles. Les programmes se modifient en poursuivant la conversation. Ils ne créent aucune séance automatiquement.
- **Vision.** Le client présente l’aperçu avant consentement. Le serveur accepte un JPEG Base64 de 1 500 000 octets décodés au maximum, 4 096 pixels par côté et six mégapixels au total. simplejpeg décode et réencode en mémoire sans métadonnées, avec un grand côté limité à 1 024 pixels. En mode Mac privé, la file stocke temporairement la charge chiffrée jusqu’au retrait ou au nettoyage. L’analyse enregistrée ne contient que les résultats corrigibles. Utiliser des photos de repas sans personne ni donnée sensible.
- **Conservation.** Le membre peut supprimer une analyse ou une conversation. L’effacement de l’analyse préserve les repas déjà confirmés et les aliments associés. Les requêtes envoyées à OpenAI utilisent `store=false`. Selon les [règles de traitement des données de l’API](https://developers.openai.com/api/docs/guides/your-data), l’entraînement sur le contenu est désactivé par défaut. Les journaux de surveillance des abus peuvent conserver du contenu jusqu’à 30 jours, avec des exceptions notamment juridiques et de sécurité ou d’examen d’images signalées. Supprimer l’historique FitLife n’efface pas les journaux du fournisseur.

## Contrat HTTP

Le tableau décrit les routes communes et les corps de génération OpenAI. Les modes Ollama et Gemini ont chacun leur contrat de consentement ci-dessus. Toutes les routes sont relatives à `/api/ai/` et exigent un JWT d’accès. Les écritures acceptent du JSON. Le champ `language` vaut `fr`, `en` ou `ar`. Les indicateurs de consentement et de confirmation doivent être le booléen JSON `true`.

| Route | Contrat |
| --- | --- |
| `GET status/` | `configured`, `provider` et `remaining` pour le quota glissant sur 24 h. |
| `GET conversations/` | Les fils privés du plus récent au plus ancien, avec `id`, `title` et `updated_at`. |
| `POST conversations/` | `title` de 1 à 80 caractères. Renvoie le fil créé avec le statut 201. Jusqu’à 100 fils par compte. |
| `DELETE conversations/{id}/` | Supprime le fil et ses messages, statut 204. |
| `GET conversations/{id}/messages/` | Jusqu’aux 100 derniers messages en ordre chronologique avec `id`, `role`, `content` et `created_at`. |
| `POST conversations/{id}/messages/` | `content` de 1 à 1 000 caractères, `language`, `consent` et `share_context` facultatif, faux par défaut. Renvoie la liste actualisée, statut 201. |
| `GET vision/` | Les 50 dernières analyses en ordre antéchronologique avec `id`, `items`, `created_at` et `confirmed_at`. |
| `POST vision/` | `image` en Base64 brut sans préfixe, `language` et `consent`. Renvoie l’analyse, statut 201. |
| `POST vision/{id}/confirm/` | `confirm`, `meal_type` et `items` corrigés. Renvoie l’analyse confirmée, statut 201. |
| `DELETE vision/{id}/` | Supprime uniquement l’analyse, statut 204. |

Le client envoie un UUID facultatif `request_id` à la création d’un fil, à l’envoi d’un message et à l’analyse d’une image. Un même envoi conserve son identifiant si la réponse se perd. La création du fil est unique par compte. La réservation d’inférence précède la consommation du quota. Une demande simultanée renvoie 409. Une réussite déjà enregistrée restitue le fil ou l’analyse sans nouvelle génération. Un échec du fournisseur reste décompté et libère la réservation. Après un arrêt du processus, une réservation inachevée est récupérable après dix minutes. L’identifiant est interne à Django. Les demandes sans identifiant restent compatibles mais ne bénéficient pas de cette protection.

La confirmation accepte `date` au format AAAA-MM-JJ, au plus tard aujourd’hui en UTC. Sans date, le serveur utilise le jour UTC courant. Le client récupère une analyse déjà confirmée si la réponse s’est perdue. Les écrans visibles rechargent les totaux depuis PostgreSQL, les autres le font à leur réouverture.

Ollama utilise [`keep_alive`](https://docs.ollama.com/faq) à dix minutes pour limiter les rechargements du modèle entre deux demandes. Le client affiche une activité pendant la requête. Le serveur valide la réponse complète avant affichage avec `stream` désactivé. Le compteur est rechargé après tentative, y compris en cas de délai ou de refus.

Pour remonter dans les messages ou analyses, passer `?before=` avec le plus petit identifiant reçu. La confirmation utilise les quatre types de repas du [journal V3](api.md). Une à huit lignes sont acceptées. Une estimation comporte `name` de 1 à 80 caractères, `confidence` parmi `low`, `medium` et `high`, une portion `grams` de 0,01 à 5 000 g et les valeurs **pour 100 g** `calories` de 0 à 1 000 kcal, `protein`, `carbs` et `fat` de 0 à 100 g, avec deux décimales au plus. Pour remplacer une estimation par un aliment existant, transmettre uniquement `food` et `grams`. Le serveur recharge les valeurs authentiques de la fiche autorisée, y compris celles du scanner Open Food Facts. Une estimation confirmée devient un aliment propre au compte, identifié par le préfixe `ai:` dans `source_reference`. La confirmation et la création des lignes du journal sont atomiques.

## Limites et contrôles

- PostgreSQL partage entre instances les limites glissantes de quatre demandes par minute et vingt par 24 h pour chaque compte, et cent par 24 h pour tout le service. Une tentative réservée compte même si le décodage ou le fournisseur échoue. La suppression d’un échange ne restitue pas le quota.
- La requête Vision reste sous la limite standard de [4,5 Mo des fonctions Vercel](https://vercel.com/docs/functions/limitations#request-body-size). Aucun verrou de base n’est conservé pendant l’attente du fournisseur. Le transport HTTPS fixe un délai de 20 secondes par opération et limite la réponse à 64 Kio et la génération à 1 200 jetons de sortie. L’interface attend la validation complète du [JSON structuré](https://developers.openai.com/api/docs/guides/structured-outputs) avant affichage. Aucun flux brut de texte ne contourne ces contrôles.
- L’adaptateur isole les consignes des textes utilisateurs et refuse les formats inattendus. Il ne propose ni outil, ni exécution de code, ni navigation vers une URL choisie par le modèle. Voir les recommandations OWASP sur [les injections de consignes](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) et [la validation des fichiers](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
- Les erreurs courantes sont 400 pour les champs invalides, 401 pour un JWT invalide, 404 pour une ressource absente ou privée, 409 pour un conflit ou une seconde confirmation, 413 pour une requête trop volumineuse, 422 pour un refus ou une image inexploitable, 429 pour une limitation, 502 pour une sortie invalide ou une erreur amont, 503 pour une configuration absente ou refusée et 504 pour un délai dépassé.
- Depuis `backend/` avec l’environnement Python activé et une base locale isolée, lancer `python manage.py test intelligence`. La suite utilise de vrais contrôles JWT et PostgreSQL avec un transport HTTPS simulé. La pertinence des programmes générés et la précision de reconnaissance sur des repas réels restent à mesurer avec un accès autorisé.

## Parcours de validation Web sans frais

Installer Chrome et rendre Playwright disponible dans un dossier de test externe. Utiliser Node 26, l’environnement `backend/.venv` et une variable `DATABASE_URL` déjà chargée dans le processus pointant vers PostgreSQL sur `127.0.0.1`. Le rôle local doit pouvoir créer une base de test. Depuis la racine, remplacer le chemin de QA si nécessaire.

```bash
EXPO_NO_DOTENV=1 EXPO_PUBLIC_API_URL=https://local.example/api/ npx expo export --platform web --output-dir /tmp/fitlife-ai-web
NODE_PATH=/chemin/qa/node_modules node scripts/check-ai.mjs /tmp/fitlife-ai-web
NODE_PATH=/chemin/qa/node_modules node scripts/check-ai.mjs /tmp/fitlife-ai-web --mock-personal
for language in fr en ar; do
  NODE_PATH=/chemin/qa/node_modules node scripts/check-ai.mjs /tmp/fitlife-ai-web --gemini "$language"
done
```

[Le test](../scripts/check-ai.mjs) intercepte l’origine de test dans Chrome. Le [serveur temporaire](../scripts/ai_web_server.py) crée une base aléatoire, simule le transport HTTPS du fournisseur et détruit sa base en fin de parcours. Le premier état vérifie l’absence de fournisseur. Les suivants contrôlent consentement, délai, reprise, panne, quota, historique et ajout de deux aliments. Le sélecteur reçoit une icône du dépôt ou une photo publique via `FITLIFE_QA_PHOTO`. Seul le mode explicite `--ollama-live` utilise le modèle local réel. Ce scénario ne mesure ni la caméra d’un téléphone ni l’exactitude d’une estimation.

## Activation automatique des nouveaux comptes

La variable serveur `FITLIFE_AI_AUTO_ENABLE=yes` permet
d'autoriser automatiquement les nouveaux comptes actifs
lorsque `FITLIFE_AI_PROVIDER=private_mac`.

Les utilisateurs sont ajoutés au groupe Django
`fitlife-private-mac` sans recevoir de droits administrateur.

Cette configuration étend le pilote initial aux nouvelles
inscriptions lorsqu'elle est activée.

Les protections existantes sont conservées :

- 20 requêtes par utilisateur sur 24 heures.
- 100 requêtes globales sur 24 heures.
- 4 requêtes par minute et par utilisateur.
- Consentement utilisateur obligatoire.
- Relais privé chiffré.

Le Mac, Ollama et l'agent FitLife doivent rester disponibles.

La désactivation de cette variable bloque les nouvelles
autorisations automatiques, mais ne révoque pas les accès
déjà accordés.

Les comptes existants nécessitent une activation séparée.
