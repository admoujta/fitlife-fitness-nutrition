# Soutenance EMSI Casablanca · FitLife V4

**Durée proposée de 10 minutes, à cinq voix.** Montrer comment une séance et un repas saisis sur un compte fictif se retrouvent dans le bilan, puis comment l’équipe vérifie la conservation des données.

## Répétition avant le jury

Préparer une base de démonstration locale, indépendante de la sauvegarde V3. Créer deux comptes fictifs A et B, utiliser le même jour UTC et noter les calories et le nombre de séances de départ. Préparer une photo publique de repas sans personne ni métadonnées privées. Fermer les outils réseau et masquer les consoles qui pourraient afficher des identifiants.

Pour démontrer le [parcours distant protégé](agent-prive.md), utiliser le compte jetable, lancer l’agent et exécuter la recette Web documentée. Montrer la question de suivi, le programme de deux séances, la photo publique et la correction à 123 g. Arrêter l’agent et vérifier l’état hors ligne. Ne pas projeter les clés ni les fichiers de configuration. Le parcours ci-dessous reste disponible en local.

1. Suivre le [démarrage local](../README.md#installation) et préparer [Ollama hors cloud](ai.md#ollama-local). Vérifier le modèle avec `ollama list`. Pour le Web, lancer `FITLIFE_AI_PROVIDER=ollama FITLIFE_AI_KEY= FITLIFE_GEMINI_PAID_KEY= ./scripts/start-dev.sh`.
2. Vérifier la santé et la disponibilité PostgreSQL. Ouvrir le Coach et lire le fournisseur affiché. Répéter une question et une analyse sur le compte B pour mesurer le temps et garder le quota du compte A.
3. Choisir le Web local ou le [client de développement](recette-mobile-v4.md) préalablement testé. Précharger les [captures de secours](fitness-v4.md) et le [bilan de recette](release-v4.md). Ne jamais présenter une capture comme une action en direct.

## Déroulé proposé

| Temps | Intervenant | Action et preuve à montrer |
| --- | --- | --- |
| 0–1 min | Moujtahid Adam | Présenter le besoin et les deux environnements sur le [schéma](../README.md#architecture). Montrer que la V3 reste publique et que le jury voit une V4 isolée. |
| 1–2 min | Mouaad Daryf | Se connecter avec A, changer de thème et passer en arabe puis revenir au français. Expliquer les rôles du JWT, de SecureStore et du verrou local. Montrer la biométrie réelle uniquement si elle a été vérifiée. |
| 2–4 min | Hamza Ait Saleh | Ouvrir le squat, pivoter, passer au point bas et comparer avec le tirage vertical. Ajouter un favori. Demander au Coach « Propose deux séances débutant sans matériel ». Montrer que le plan reste à confirmer. Ouvrir une séance, saisir une série témoin, puis terminer. |
| 4–6 min | Aaquil Mehdi | Ouvrir Vision, vérifier le destinataire et choisir la photo publique. Comparer une estimation et une référence du catalogue, corriger une portion et confirmer une seule fois. Relever le total du jour. |
| 6–8 min | Aymen Lamloum | Comparer le journal à l’accueil et aux objectifs. Montrer la séance terminée et la comparaison sur sept jours. Modifier la portion et vérifier que les indicateurs changent ensemble. |
| 8–10 min | Moujtahid Adam et équipe | Se reconnecter avec A et retrouver les données, puis avec B pour montrer l’isolation. Présenter tests, sauvegarde restaurée, coût de service et limites. Expliquer pourquoi le déploiement attend encore une décision. |

## En cas d’imprévu

- Si l’inférence tarde, montrer les contrôles de l’exercice ou le catalogue alimentaire. En cas d’échec, garder le brouillon et utiliser la reprise prévue. Si le service reste indisponible, saisir une séance et une portion manuellement.
- Si le téléphone n’est pas disponible, effectuer la démonstration dans Chrome. Identifier explicitement les points restant à valider sur appareil, notamment la livraison d’un rappel application fermée et les gestes de bord.
- Si le réseau est indisponible, utiliser les données locales et les captures identifiées. Ne pas exposer Ollama, utiliser la base V3 ou basculer vers une API payante.

**Question de clôture proposée** — Comment prouver que les données ont été conservées après les migrations ? Montrer la comparaison des 25 tables avant migration, le double peuplement et la restauration indépendante du même instantané.
