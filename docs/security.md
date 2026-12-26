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

Les événements enregistrent la catégorie, une empreinte HMAC du sujet, la fenêtre et les compteurs de demandes et refus. Ces empreintes sont des données pseudonymisées. Planifier quotidiennement `python backend/manage.py purge_security` dans un environnement autorisé. Cette commande retire les fenêtres de plus de sept jours et les révocations expirées. Elle n’est pas programmée par la branche. Vérifier séparément la conservation des journaux Vercel et des sauvegardes. Masquer les en-têtes, corps et erreurs HTTP détaillées dans les traces de navigateur et de serveur. Restreindre l’accès aux notes, conversations et analyses en base.

## Dépendances

Au contrôle du 22 décembre 2026, `pip-audit --disable-pip --no-deps -r backend/requirements.txt` ne trouve aucune vulnérabilité connue parmi les versions listées. `npm audit` signale 15 entrées transitives, dont 12 de sévérité élevée et 3 modérées. Plusieurs entrées remontent la même chaîne de dépendances.

| Origine | Exposition et suite |
| --- | --- |
| `plist` 3.1.1 via les outils Expo et Xcode | [Récursion sur un plist binaire](https://github.com/advisories/GHSA-rwwr-mcmf-whxp). Limiter les entrées de compilation aux fichiers revus et isoler les builds. |
| `css-what` 6.2.2 via `css-select` et `react-native-svg` | [Délimiteurs CSS](https://github.com/advisories/GHSA-4x64-245j-54h4), [analyse imbriquée](https://github.com/advisories/GHSA-2xp8-p559-r942) et [sérialisation](https://github.com/advisories/GHSA-9j36-46c5-8qff). Les tracés Fitness sont produits localement. Exclure les sélecteurs et documents SVG non fiables. |

La correction forcée proposée rétrograde Expo à 46 ou React Native SVG à 10. Ces versions sont incompatibles avec la cible actuelle. Surveiller les versions amont corrigeant les chaînes, relancer l’audit puis Expo Doctor, les exports et les tests sur appareil. Examiner le risque résiduel avant diffusion.

## Second facteur et biométrie

Un second facteur serveur est réalisable. Prévoir un défi à usage unique après vérification du mot de passe, reporter l’émission de la paire JWT jusqu’à validation, protéger l’enrôlement et la récupération, limiter les tentatives et révoquer les sessions après réinitialisation. Étudier les clés d’accès et, selon les clients, TOTP avec codes de récupération. Cette évolution change le contrat des clients V3. Voir les [recommandations OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html).

Un verrou local facultatif peut utiliser [Expo LocalAuthentication SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/) avant restauration et au retour d’arrière-plan. Prévoir une fenêtre de réauthentification, la perte de l’enrôlement et une reconnexion de secours. Valider Face ID dans une compilation de développement. Le verrou protège l’accès sur l’appareil et laisse inchangé le protocole serveur. Ces deux extensions restent à implémenter.
