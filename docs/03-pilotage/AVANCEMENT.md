# Avancement du Projet

## Phase Actuelle
- **Phase** : `MAINTENANCE`
- **Statut** : `TERMINE`
- **Version Actuelle** : `v0.8.5` (Hotfix Seeding : Robustesse et typage strict dans `scripts/seed.js` pour éliminer le Segmentation Fault better-sqlite3 lors de l'alimentation PokéAPI)

## Lots Réalisés / Planifiés
- **Lots 1 à 7** : `VALIDE` (`v0.1.0` à `v0.8.0`).
- **Hotfix v0.8.4** : `VALIDE`. Migration de l'image Docker vers `node:20-slim`.
- **Hotfix v0.8.5** : `VALIDE`. Correction du script d'alimentation (`scripts/seed.js`) : gestion robuste des valeurs `undefined` et sanitisation des types pour éviter tout crash natif (Segmentation fault) dans `better-sqlite3`.

## Historique des Validations QA & Reviewer
- Hotfix v0.8.4 & v0.8.5 : `VALIDE`.
