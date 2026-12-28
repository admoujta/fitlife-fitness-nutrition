# FitLife v4.0.0 · notes de version

**Brouillon non publié** · EMSI Casablanca · Android, iOS et Web

Cette version relie la préparation d’une séance, son exécution et le suivi des résultats. Dans Nutrition, les estimations doivent être relues avant que les portions confirmées soient comptabilisées.

## Pour les membres

- Explorer 39 mouvements articulés, identifier les muscles sollicités, ralentir la lecture et avancer par phases. Le tracé 2D et les instructions écrites restent disponibles.
- Conserver ses favoris, suivre ses séries et comparer deux périodes de progression. Saisir son sommeil, son hydratation et ses objectifs.
- Choisir le français, l’anglais ou l’arabe, régler huit rappels locaux et activer le verrou biométrique sur appareil compatible.
- Avec l’[agent du Mac](agent-prive.md) en préproduction, demander un complément au Coach, planifier des séances et corriger les aliments proposés pour une photo. Cette option nécessite un compte pilote et un consentement explicite.

## Compatibilité et mise à jour

Les fichiers publiés et les QR existants concernent la V3. Aucun binaire de distribution V4 n’accompagne ce brouillon. FitLife Dev dispose d’un identifiant indépendant. Une connexion initiale est nécessaire. Une future rotation de signature peut également imposer une reconnexion.

Nutrition Vision utilise un décodeur JPEG dédié sans Pillow. L’agent exige la confirmation du mode local exclusif d’Ollama avant de prendre une tâche et avant de transmettre son contenu au modèle.

Le backend utilise [sept migrations et deux commandes de peuplement](reprise-postgresql.md). Sur une copie restaurée de la V3, les sept migrations ont conservé les lignes d’origine. Le double peuplement et une seconde restauration indépendante ont été vérifiés. Refaire un export après suspension des écritures avant la bascule.

## Avant diffusion

Consulter le [bilan de validation](release-v4.md) pour la sécurité du décodeur JPEG, la rotation, la purge et les contrôles sur appareils. La disponibilité des rappels dépend du système. Les illustrations et les estimations nutritionnelles demandent une vérification humaine.

## Équipe

Mouaad Daryf · Hamza Ait Saleh · Aaquil Mehdi · Aymen Lamloum · Moujtahid Adam. [Rôles et contributions](../README.md#equipe).
