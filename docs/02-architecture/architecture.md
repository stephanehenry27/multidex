# Architecture Logicielle — PersoDex

## 1. Introduction et Objectifs
L'architecture de **PersoDex** est conçue pour être pragmatique, maintenable, hautement performante et auto-hébergeable via Docker. Elle sépare clairement les préoccupations entre l'interface utilisateur (UI), la gestion des états de collection, la logique métier des boîtes PC, et la persistance locale (SQLite).

## 2. Structure des Dossiers du Projet (Next.js App Router)
```text
multidex/
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── drizzle/                      # ORM et Schéma SQLite
│   ├── schema.ts
│   └── migrations/
├── scripts/
│   └── seed.ts                   # Ingestion PokéAPI et téléchargement de sprites
├── data/                         # Volume Docker monté (/app/data)
│   ├── persodex.db               # Base de données SQLite
│   └── sprites/                  # Sprites locaux (Normal & Shiny)
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── layout.tsx            # Layout racine & Providers globaux
│   │   ├── page.tsx              # Écran d'accueil (Sélection / Création de profil)
│   │   ├── profiles/
│   │   │   └── [profileId]/      # Contexte profil actif
│   │   │       ├── page.tsx      # Tableau de bord des Dex
│   │   │       ├── settings/     # Paramètres profil, Import/Export JSON
│   │   │       └── dex/
│   │   │           └── [dexId]/  # Vue grille principale d'un Dex
│   │   └── api/                  # Endpoints API REST / Route Handlers
│   │       ├── profiles/
│   │       ├── pokedexes/
│   │       └── slots/
│   ├── components/
│   │   ├── ui/                   # Composants génériques (Boutons, Modales, Inputs, Badges)
│   │   ├── profiles/             # Gestion des profils et PIN pad
│   │   ├── dex/                  # Grille 6×5, Boîtes PC, En-têtes, Barre de progression
│   │   └── drawer/               # Fiche détail Pokémon & Chaîne d'évolution
│   ├── lib/                      # Utilitaires, connexion DB, services métier
│   │   ├── db.ts                 # Initialisation SQLite / ORM
│   │   ├── pokedex.ts            # Logique métier des boîtes et calculs
│   │   └── export.ts             # Génération JSON / CSV
│   └── types/                    # Définitions TypeScript partagées
└── docs/
    ├── 00-entree/
    ├── 01-cadrage/
    ├── 02-architecture/          # architecture.md, modele-donnees.md, contrat-api.yaml, parcours-ux.md
    └── 03-pilotage/
```

## 3. Découpage en Modules et Services
1. **Module Profils & Authentification (`src/app/api/profiles`)** :
   - Gestion de la liste des profils locaux et vérification optionnelle du code PIN à 4 chiffres (`RG-07`).
   - Stockage de la session active en `localStorage` / cookie sécurisé léger.
2. **Module Référentiel Pokémon & Seeding (`scripts/seed.ts` & `src/lib/pokemon.ts`)** :
   - Ingestion initiale des 1 025 espèces, types, générations et chaînes d'évolution depuis PokéAPI.
   - Téléchargement local des sprites PNG/WebP dans `/app/data/sprites/` pour garantir l'autonomie hors-ligne et la performance (< 100ms).
3. **Module Gestion des Dex & Boîtes PC (`src/lib/pokedex.ts`)** :
   - Génération dynamique des slots de boîtes de 30 emplacements (grille 6×5) selon le modèle choisi (National, Shiny, Régional) et les options (formes régionales) (`RG-01`, `RG-04`).
   - Calcul des métriques de progression (capturés, manquants, pourcentage).
4. **Module Progression & Capture (`src/app/api/pokedexes/[dexId]`)** :
   - Mutation instantanée de l'état de capture (`Capturé` ↔ `Non capturé`) avec mise à jour optimiste côté client (`RG-03`).
   - Action de masse « Tout cocher » par boîte PC avec gestion des boîtes pleines et confirmation de réinitialisation (`RG-05`).
5. **Module Export / Import (`src/lib/export.ts` & API Routes)** :
   - Export JSON complet de la sauvegarde du profil (`RG-08`).
   - Import JSON avec écrasement prioritaire en cas de conflit (`QO-03`, `RG-08`).
   - Export CSV des Pokémon manquants pour un Dex donné (`RG-08`, `QO-05`).

## 4. Gestion d'État
- **État Serveur (Server Components / Server Actions / API Routes)** :
  - Chargement initial des données de profil et de Dex via rendu serveur (SSR) ou requêtes API.
  - Mutations de capture et de configuration persistées immédiatement en base SQLite.
- **État Client (React Context / Zustand / Local State)** :
  - Gestion des filtres actifs (recherche instantanée, filtre de statut, filtre de type, option de masquage des boîtes complètes) (`RG-06`).
  - État d'ouverture du tiroir de détails (Drawer) et sélection du Pokémon actif.
  - Mise à jour optimiste locale immédiate lors du clic sur un slot pour un ressenti ultra-fluide.

## 5. Gestion Centralisée des Erreurs
- **Erreurs API** : Format de réponse JSON unifié pour toutes les routes API :
  ```json
  {
    "success": false,
    "error": {
      "code": "SLOT_NOT_FOUND",
      "message": "Le slot demandé n'existe pas dans ce Dex."
    }
  }
  ```
- **Gestion Client** :
  - Intercepteur fetch / client API affichant un toast d'erreur non bloquant en cas d'échec réseau.
  - Annulation de la mise à jour optimiste (rollback) si la requête de capture échoue.
  - Error Boundaries React au niveau des sections critiques (Grille Boîtes, Tiroir Détail).

## 6. Authentification et Habilitations (Multi-Profils Local)
- Application conçue pour un usage local / familial sans serveur d'authentification tiers.
- Identification par nom de profil et optionnelle sécurisation par code PIN à 4 chiffres stocké sous forme hachée (`RG-07`).
- Contrôle d'accès simple au niveau des routes API pour garantir qu'un profil ne modifie que ses propres collections.

## 7. Décisions Structurantes (ADR)
1. **Choix de Next.js (App Router + TypeScript)** : Permet d'avoir une stack fullstack unifiée (SSR, API Routes, composants React modernes) avec d'excellentes performances.
2. **SQLite + ORM léger (Drizzle)** : Base de données fichier unique embarquée dans un volume Docker (`/app/data/persodex.db`), idéale pour l'auto-hébergement sans lourdeur d'infrastructure.
3. **Assets locaux (Sprites)** : Téléchargement des sprites lors du script de seed pour éliminer toute dépendance temps réel à PokéAPI et garantir un affichage instantané et hors-ligne.
4. **Mise à jour optimiste** : Essentielle pour l'ergonomie d'un tracker de collection où l'utilisateur clique frénétiquement sur de nombreux Pokémon.

## 8. Matrice de Couverture Exigences / Composants
| Exigence | Intitulé | Écrans / Vues | Modèles de Données | Endpoints API / Services |
| :--- | :--- | :--- | :--- | :--- |
| **EXG-01** | Gestion Multi-Profils & PIN | Écran d'accueil, Modale PIN | `profiles` | `GET/POST /api/profiles`, `POST /api/profiles/[id]/auth` |
| **EXG-02** | Création de Collections (Dex) | Assistant création Dex | `user_pokedexes`, `pokedex_models`, `pokedex_slots` | `GET/POST /api/profiles/[id]/pokedexes` |
| **EXG-03** | Grille Boîtes PC & Capture | Vue Grille Boîtes (5×6) | `pokedex_slots` | `POST /api/pokedexes/[dexId]/slots/[slotId]/toggle`, `POST /api/pokedexes/[dexId]/box/[boxNumber]/batch-toggle` |
| **EXG-04** | Tableau de bord & Filtres | Bandeau sticky, Recherche, Filtres | `pokedex_slots`, `pokemon_species` | `GET /api/pokedexes/[dexId]` (avec query params de filtrage) |
| **EXG-05** | Fiche Détail & Évolution | Tiroir latéral (Drawer) | `pokemon_species`, `pokemon_forms`, `evolution_chains` | `GET /api/pokemon/[speciesId]` |
| **EXG-06** | Sauvegarde & Export | Écran Paramètres, Profil | `profiles`, `user_pokedexes`, `pokedex_slots` | `GET /api/pokedexes/[dexId]/export/json`, `GET /api/pokedexes/[dexId]/export/csv`, `POST /api/pokedexes/import` |
