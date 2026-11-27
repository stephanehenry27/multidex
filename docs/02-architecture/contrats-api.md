# Contrats d'API — Résumé et Documentation (PersoDex)

Ce document résume les spécifications des contrats d'API REST détaillés dans `docs/02-architecture/contrat-api.yaml`.

## Formats de Réponse Standardisés
- **Succès** : `2xx` avec `{ "success": true, "data": ... }`
- **Erreur** : `4xx / 5xx` avec `{ "success": false, "error": { "code": "ERROR_CODE", "message": "Description explicite en français" } }`

## Endpoints Clés
1. **Profils (`/api/profiles`)** : Gestion profils et PIN (`EXG-01`).
2. **Collections (`/api/profiles/[profileId]/pokedexes`)** : Création et consultation des Dex (`EXG-02`).
3. **Grille & Capture (`/api/pokedexes/[dexId]`)** : Boîtes PC, filtres et bascule optimiste (`EXG-03`, `EXG-04`).
4. **Actions de Masse (`/api/pokedexes/[dexId]/box/[boxNumber]/batch-toggle`)** : Tout cocher / réinitialiser (`RG-05`).
5. **Import / Export (`/api/pokedexes/[dexId]/export/*`)** : Sauvegarde JSON et export CSV (`EXG-06`).
