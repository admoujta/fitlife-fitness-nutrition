# Sécurité de FitLife V4

La revue porte sur le code du dépôt, les versions verrouillées et une installation locale de test. Elle suit les recommandations [OWASP pour les API REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html). Les environnements distants, la configuration effective des coffres et les binaires signés nécessitent un contrôle distinct.

**Action prioritaire** — Confirmer dans chaque coffre la rotation de l’ancienne clé Django trouvée dans Git. [Constat et procédure de rotation](secrets.md). Aucune valeur historique ne doit être réutilisée.

## Comptes et accès

| Risque | Mesure et limite |
| --- | --- |
| Réutilisation après déconnexion | Le serveur enregistre l’identifiant du jeton de renouvellement présenté et son expiration. Il refuse les renouvellements révoqués ou associés à un compte supprimé. Les autres appareils conservent leur session. |
| Vol de session | Accès de 15 min en mémoire. Renouvellement de 24 h sans rotation, stocké dans SecureStore sur mobile, en mémoire sur Web. Clés de signature distinctes en production. La déconnexion locale est immédiate. Un échec réseau peut laisser le renouvellement actif. Un jeton d’accès délivré reste utilisable jusqu’à expiration. |
| Accès entre comptes | DRF exige une authentification par défaut. Santé, inscription, connexion, renouvellement et révocation suivent leur propre contrat. Les données privées sont recherchées dans le périmètre du compte. Le catalogue de référence est partagé. Les tests couvrent notamment fils, messages, analyses, sélection d’un aliment privé, favoris, préférences et nuits. |
| SQL et contenus actifs | Requêtes métier via ORM, paramètres liés pour le verrou PostgreSQL des comptes, validation des données par sérialiseurs. Rendu des valeurs comme texte sans HTML injecté. Ne pas introduire de rendu HTML, CSS, SVG ou de liens exécutables issus des réponses du modèle. |
| Origines et cache | CORS limité à deux origines locales en développement et à l’origine Pages en production. CSRF Django conservé pour les sessions et l’administration. Jeton Bearer pour les nouveaux flux mobiles. Les réponses traitées par la protection API portent `private, no-store`. |
| Fichiers et IA | Limite de taille déclarée de 65 536 octets, portée à 2 100 000 pour le chemin Vision. Vérification du JPEG décodé et réencodage en mémoire. Consentement, schémas fermés, statistiques calculées côté serveur, validation des choix et confirmation transactionnelle. [Parcours des données et limites](ai.md). |

## Abus et journalisation

Les compteurs de [core/security.py](../backend/core/security.py) utilisent PostgreSQL et des fenêtres fixes de dix minutes. Toutes les tentatives comptent, y compris les réussites. Les seuils par adresse sont de 10 inscriptions, 40 connexions, 80 renouvellements, 80 déconnexions et 20 connexions administrateur. Un identifiant de connexion normalisé admet 12 tentatives, indépendamment de l’adresse. Une limitation produit un statut 429 et un délai `Retry-After`. Prévoir une surveillance des blocages légitimes sur réseau partagé et des pics aux changements de fenêtre.

Sur Vercel uniquement, l’adresse vient de [l’en-tête de la plateforme](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for). Ailleurs, elle vient de `REMOTE_ADDR`. Vérifier le chemin du proxy en préproduction. La limite générale DRF de 600 requêtes par minute utilise le cache de chaque processus. Elle ne garantit aucun plafond global. Les quotas IA sont distincts et partagés via PostgreSQL.

Les événements enregistrent la catégorie, une empreinte HMAC du sujet, la fenêtre et les compteurs de demandes et refus. Ces empreintes sont des données pseudonymisées. La commande `python backend/manage.py purge_security` retire les fenêtres de plus de sept jours et les révocations expirées. [Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) est configuré dans la branche pour un passage quotidien prévu à 03 h 15 UTC en production. Sans `CRON_SECRET` distinct et sans déploiement approuvé, la tâche ne peut pas s’exécuter sur V3. Vérifier la première exécution, la dernière fenêtre supprimée et les échecs HTTP dans l’environnement concerné.

Hors debug, le journal applicatif de chaque erreur API 5xx contient le statut et le motif de route. Les logs Django de requêtes et de sécurité détaillées sont écartés. Configurer une alerte sur les 5xx répétés, les 503 de disponibilité et les échecs de purge. Examiner aussi les compteurs de refus. Les journaux des proxies, du navigateur, de Vercel et les sauvegardes ont leur propre rétention. Aucun service externe d’alerte n’a été activé.

## Vie privée et conservation

Les fils, programmes, mesures, repas et analyses sont accessibles uniquement à leur propriétaire dans l’application. Restreindre aussi l’accès administratif et aux sauvegardes. Supprimer un fil retire ses messages. Les plans confirmés restent supprimables séparément. Supprimer un plan conserve ses entraînements réels. Supprimer une analyse ne retire pas les repas déjà confirmés ni leurs fiches alimentaires. Ces données métier ne sont pas couvertes par la purge de sécurité. Définir la durée métier, la procédure de suppression de compte et l’expiration des sauvegardes avant ouverture publique.

Les services gratuits de Google restent exclus du traitement de données privées. [Ollama local](ai.md#ollama-local) exige un serveur de confiance, une base locale, le consentement correspondant et un modèle identifié. Le filtrage des instructions et du JSON réduit le risque de contenu inapproprié sans garantir la justesse du texte ni celle des estimations.

## Dépendances

Au 27 décembre 2026, `npm audit` ne signale plus de vulnérabilité. Expo a été réaligné sur SDK 58. La surcharge ciblée de `css-select` 7 pour `react-native-svg` 15.16.0 résout la chaîne [css-what](https://github.com/advisories/GHSA-4x64-245j-54h4) sans rétrograder Expo. La montée de version majeure de cette dépendance transitive reste à vérifier sur appareils. Ne pas accepter de SVG ou de CSS fournis par les membres. Retirer la surcharge quand la dépendance amont le permettra.

La version candidate retire Pillow du backend et de la suite de tests. [L’avis CVE-2026-137940](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9) annonçait un correctif en 13.1.0, absent de [PyPI](https://pypi.org/project/pillow/) lors du contrôle. Le remplacement supprime la dépendance concernée. Aucune exclusion de CVE n’a été ajoutée. Un environnement propre, `pip check` et `pip-audit --disable-pip --no-deps -r backend/requirements.txt` ont confirmé la résolution dans les dépendances épinglées.

[simplejpeg](https://pypi.org/project/simplejpeg/) 1.10.1 et NumPy 2.5.5 assurent le traitement JPEG. Le serveur borne le poids, examine les dimensions avant le décodage, limite le grand côté à 1 024 pixels avec la réduction native du décodeur et reconstruit une image RGB sans métadonnées. Les tests couvrent TIFF, PNG, troncature, dépassements, métadonnées et octets ajoutés. Sur un environnement existant, recréer le venv à partir des dépendances épinglées ou y désinstaller Pillow avant le contrôle. Les audits Python ne couvrent pas toutes les bibliothèques natives embarquées. Garder également une veille sur libjpeg-turbo.

`check --deploy` signale `security.W021`. HSTS est configuré sans inscription au préchargement. Confirmer la maîtrise des domaines, des sous-domaines et de la politique HTTPS avant de modifier cette décision.

## Second facteur et biométrie

Un second facteur serveur est réalisable. Prévoir un défi à usage unique après vérification du mot de passe, reporter l’émission de la paire JWT jusqu’à validation, protéger l’enrôlement et la récupération, limiter les tentatives et révoquer les sessions après réinitialisation. Étudier les clés d’accès et, selon les clients, TOTP avec codes de récupération. Cette évolution change le contrat des clients V3. Voir les [recommandations OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html).

Le verrou facultatif utilise [LocalAuthentication](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/) et [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/). À l’activation, le renouvellement passe dans un emplacement exigeant une authentification du système. Après cinq minutes sans interaction, l’accès est verrouillé, y compris au retour de l’arrière-plan. Une annulation ne déverrouille pas la session. La reconnexion par mot de passe reste possible via le changement de compte. La déconnexion retire la préférence de cette session. Aucun gabarit biométrique n’est transmis à Django. Ce verrou ne constitue pas un second facteur serveur. Voir la [recette native](installation-mobile.md).
