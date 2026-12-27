# FitLife v4.0.0 · notes de version

**Brouillon non publié** · EMSI Casablanca · Android, iOS et Web

Cette version relie la préparation d’une séance, son exécution et le suivi des résultats. Dans Nutrition, les estimations doivent être relues avant que les portions confirmées soient comptabilisées.

## Pour les membres

- Explorer 39 mouvements articulés, identifier les muscles sollicités, ralentir la lecture et avancer par phases. Le tracé 2D et les instructions écrites restent disponibles.
- Conserver ses favoris, suivre ses séries et comparer deux périodes de progression. Saisir son sommeil, son hydratation et ses objectifs.
- Choisir le français, l’anglais ou l’arabe, régler huit rappels locaux et activer le verrou biométrique sur appareil compatible.
- Sur le serveur local de démonstration, demander un plan au Coach ou analyser une photo de repas. Les estimations peuvent être corrigées avant confirmation. La génération reste désactivée sur le service public.

## Compatibilité et mise à jour

Les fichiers publiés et les QR existants concernent la V3. Aucun binaire de distribution V4 n’accompagne ce brouillon. FitLife Dev dispose d’un identifiant indépendant. Une connexion initiale est nécessaire. Une future rotation de signature peut également imposer une reconnexion.

Le backend utilise [six migrations et deux commandes de peuplement](reprise-postgresql.md). Les utilisateurs, séances et journaux précédents ont été conservés lors de la répétition locale. L’opérateur doit contrôler le plan, la restauration, les anciennes applications et les droits avant toute mise en service. Les changements du [contrat HTTP](api.md) sont décrits dans le [schéma OpenAPI](openapi-v4.yaml).

## Avant diffusion

Consulter le [bilan de validation](release-v4.md) pour le suivi Pillow, la rotation, la purge et les contrôles sur appareils. La disponibilité des rappels dépend du système. Les illustrations et les estimations nutritionnelles demandent une vérification humaine.

## Équipe

Mouaad Daryf · Hamza Ait Saleh · Aaquil Mehdi · Aymen Lamloum · Moujtahid Adam. [Rôles et contributions](../README.md#equipe).
