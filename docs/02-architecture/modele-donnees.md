# Modèle de Données SQLite — PersoDex

## 1. Vue d'ensemble du Schéma
Le schéma de base de données SQLite est conçu pour assurer l'intégrité référentielle, l'idempotence du seeding PokéAPI et la performance des requêtes de filtrage et de comptage pour chaque profil utilisateur.

## 2. Entités et Attributs

### 2.1. `profiles` (Profils utilisateurs locaux)
Stocke les profils utilisateurs et leur protection optionnelle par code PIN (`RG-07`).
- `id` : `TEXT` (UUID ou CUID) — Clé primaire.
- `name` : `TEXT` — Nom unique du profil (ex. *Stéphane*, *Sasha*).
- `pin_code_hash` : `TEXT` (NULLable) — Empreinte hachée du code PIN à 4 chiffres (si activé).
- `created_at` : `DATETIME` — Date de création.
- `updated_at` : `DATETIME` — Date de dernière mise à jour.

### 2.2. `pokemon_species` (Référentiel des espèces nationales)
Référentiel statique alimenté par le script de seed (1 025 espèces) (`RG-02`).
- `id` : `INTEGER` — Clé primaire (Numéro national Pokédex, de 1 à 1025).
- `national_number` : `TEXT` — Numéro formaté sur 4 chiffres (ex. `#0001`, `#1025`).
- `name_fr` : `TEXT` — Nom officiel en français.
- `name_en` : `TEXT` — Nom en anglais (pour recherche croisée).
- `generation` : `INTEGER` — Numéro de génération (1 à 9).
- `types` : `TEXT` (JSON) — Types du Pokémon (ex. `["Plante", "Poison"]`).
- `evolution_chain_id` : `TEXT` (FK vers `evolution_chains.id`) — Référence à la chaîne d'évolution.
- `is_regional` : `BOOLEAN` — Indique s'il s'agit d'une forme régionale (Alola, Galar, Hisui, Paldea).
- `regional_form_of` : `INTEGER` (NULLable, FK vers `pokemon_species.id`) — Espèce de base associée.

### 2.3. `pokemon_forms` (Variantes et Sprites)
- `id` : `TEXT` — Clé primaire.
- `species_id` : `INTEGER` (FK vers `pokemon_species.id`) — Espèce parente.
- `form_name` : `TEXT` — Nom de la variante (ex. *Alola*, *Normal*, *Chromatique*).
- `sprite_normal_path` : `TEXT` — Chemin local du sprite normal (`/data/sprites/normal/0001.png`).
- `sprite_shiny_path` : `TEXT` — Chemin local du sprite chromatique (`/data/sprites/shiny/0001.png`).
- `is_default` : `BOOLEAN` — Vrai si c'est la forme par défaut.

### 2.4. `evolution_chains` (Lignées évolutives)
- `id` : `TEXT` — Clé primaire.
- `chain_data_json` : `TEXT` (JSON) — Structure complète de l'arbre d'évolution.

### 2.5. `user_pokedexes` (Collections de Dex par profil)
Représente un suivi de Pokédex créé par un utilisateur (`RG-04`).
- `id` : `TEXT` — Clé primaire.
- `profile_id` : `TEXT` (FK vers `profiles.id`) — Profil propriétaire.
- `name` : `TEXT` — Nom personnalisé du Dex.
- `model_code` : `TEXT` — Type de modèle (`national`, `shiny_national`, `paldea`, etc.).
- `is_shiny` : `BOOLEAN` — Mode chromatique actif.
- `include_regional` : `BOOLEAN` — Inclusion des formes régionales.
- `created_at` : `DATETIME`
- `updated_at` : `DATETIME`

### 2.6. `pokedex_slots` (Emplacements dans les boîtes PC)
Représente chaque cellule unitaire d'une boîte PC (grille 6×5) (`RG-01`, `RG-03`).
- `id` : `TEXT` — Clé primaire.
- `user_pokedex_id` : `TEXT` (FK vers `user_pokedexes.id`, CASCADE delete).
- `box_number` : `INTEGER` — Numéro de la boîte PC (1, 2, 3, ...).
- `slot_index` : `INTEGER` — Position dans la boîte (0 à 29).
- `species_id` : `INTEGER` (FK vers `pokemon_species.id`).
- `form_id` : `TEXT` (FK vers `pokemon_forms.id`, NULLable).
- `is_captured` : `BOOLEAN` — État de capture (`0` = Non capturé, `1` = Capturé) (`RG-03`).
- `captured_at` : `DATETIME` (NULLable) — Horodatage précis de la capture.

## 3. Relations et Cardinalités
- `profiles` (1) ──< `user_pokedexes` (N)
- `user_pokedexes` (1) ──< `pokedex_slots` (N)
- `pokemon_species` (1) ──< `pokemon_forms` (N)
- `pokemon_species` (1) ─── `evolution_chains` (1)

## 4. Contraintes d'Intégrité et Indexation
- Clés étrangères activées (`PRAGMA foreign_keys = ON;`).
- Contrainte d'unicité : `UNIQUE(user_pokedex_id, box_number, slot_index)`.
- Index de performance : `idx_slots_pokedex`, `idx_slots_captured`, `idx_species_number`, `idx_species_name`.
