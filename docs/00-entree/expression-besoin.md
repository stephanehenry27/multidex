# Expression de Besoin — Application Web « PersoDex » (Suivi de Pokédex & Living Dex)

## 1. Contexte et Objectif
L'objectif est de développer une application web auto-hébergée de suivi d'avancement des jeux Pokémon et de leurs Pokédex, inspirée de **Pokédex Tracker** (`pokedextracker.com`) et **PersoDex**.

L'application doit permettre de gérer plusieurs collections simultanées (Living Dex National, Shiny Dex, Pokédex régionaux par jeu), d'organiser les Pokémon par boîtes PC (format 5×6 de 30 emplacements) et de consulter les informations essentielles de capture et d'évolution pour chaque espèce.

---

## 2. Utilisateurs et Profils
* **Usage familial / multi-profils léger :** Possibilité de créer et basculer entre plusieurs profils utilisateurs locaux (ex. : *Stéphane*, *Sasha*, etc.) sans complexité d'authentification externe lourde (sélection de profil sur l'écran d'accueil ou via un menu en en-tête, protégé optionnellement par un code PIN à 4 chiffres par profil).
* **Langue de l'interface et des données :** 100 % en **Français** (noms des Pokémon, types, descriptions de jeux, zones de capture, interface utilisateur).

---

## 3. Périmètre Fonctionnel (Exigences)

### EF-01 : Gestion des Collections (Dex)
L'utilisateur peut créer, consulter et supprimer plusieurs suivis de Pokédex indépendamment par profil :
* **Living Dex National** (1 à 1025).
* **Shiny Living Dex National** (variantes chromatiques).
* **Pokédex par jeu / région** (ex. : *Écarlate / Violet — Paldea*, *Septentria*, *Institut Myrtille*, *Légendes Pokémon : Arceus — Hisui*, *Épée / Bouclier — Galar*, *Diamant Étincelant / Perle Scintillante — Sinnoh*, *Légendes Pokémon : Z-A — Illumis*).
* **Options de création d'un Dex :**
  * Nom personnalisé du Dex.
  * Modèle de base (National ou Jeu spécifique).
  * Mode Chromatique (Shiny) : Oui / Non.
  * Inclusion des formes régionales et alternatives (Alola, Galar, Hisui, Paldea, formes sexuelles marquées) : Oui / Non.

### EF-02 : Vue Principale — Grille par Boîtes PC (Core Feature)
L'affichage principal d'un Dex doit reproduire l'ergonomie des boîtes PC des jeux Pokémon :
* **Découpage par boîtes de 30 Pokémon** (grille de **6 colonnes × 5 lignes** sur desktop, responsive 3×10 ou 5×6 sur mobile/tablette).
* **En-tête de chaque boîte :**
  * Titre de la boîte (ex. : `Boîte 1 (#0001 - #0030)` ou nom personnalisable).
  * Compteur d'avancement de la boîte (`24 / 30`).
  * Bouton d'action rapide : **« Tout cocher / Tout décocher la boîte »** (avec confirmation si la boîte est déjà pleine).
* **Cellule Pokémon (Slot) :**
  * Affichage du sprite (normal ou shiny selon le Dex).
  * Numéro formaté sur 4 digits (`#0001`) et nom français (`Bulbizarre`).
  * État visuel distinct : **Non capturé** (grisé / opacité réduite) vs **Capturé** (fond coloré / bordure active / badge validé).
  * **Interaction principale (Clic gauche / Tap) :** Bascule immédiate (`capturé` ↔ `non capturé`) avec mise à jour optimiste de l'interface (sans rechargement de page).
  * **Interaction secondaire (Icône « i » ou clic droit) :** Ouvre le panneau de détails du Pokémon (EF-04).

### EF-03 : Tableau de Bord et Filtres d'un Dex
En haut de la page d'un Dex, un bandeau fixe (sticky) affiche :
* **Barre de progression globale :** Pourcentage précis (ex. `68,4 %`), compteur `Capturés / Total` et nombre de `Manquants`.
* **Barre de recherche instantanée :** Filtrage par nom français, nom anglais ou numéro Pokédex (ex. `0025` ou `Pikachu`).
* **Filtres d'affichage :**
  * Statut : `Tous`, `Manquants uniquement`, `Capturés uniquement`.
  * Génération (Gen 1 à Gen 9) ou Type (Plante, Feu, Eau, etc.).
  * Option d'affichage : *Masquer les boîtes déjà complètes (30/30)* pour se concentrer uniquement sur les Pokémon manquants.

### EF-04 : Fiche Détail d'un Pokémon (Panneau Latéral / Modale)
Lorsqu'on inspecte un Pokémon, un tiroir latéral (drawer) affiche :
* Sprite haute définition (Normal + Shiny côte à côte) et cri audio (optionnel).
* Numéro National, numéro Régional (si applicable), Nom FR / EN, Génération, Types (avec badges colorés).
* **Chaîne d'évolution complète :** Affichage visuel de la lignée évolutive (ex. `Bulbizarre → (Niv. 16) → Herbizarre → (Niv. 32) → Florizarre`) avec indication directe des maillons déjà capturés ou manquants dans le Dex actif.
* **Données de localisation / obtention :** Méthodes d'obtention par version (zones de capture, évolution, échange, œuf, événement).

### EF-05 : Import, Export et Sauvegarde
* **Export JSON complet :** Téléchargement de la sauvegarde intégrale d'un profil (tous ses Dex et dates de capture).
* **Import JSON :** Restauration ou fusion d'une sauvegarde.
* **Export CSV :** Export de la liste des Pokémon manquants d'un Dex pour consultation externe ou impression.

---

## 4. Contraintes Techniques et Architecture Cible

### CT-01 : Stack Technique
* **Architecture :** Application Fullstack conteneurisée (Docker).
* **Backend & Frontend :** **Next.js (App Router, TypeScript)** ou **SvelteKit (TypeScript)** avec **Tailwind CSS**.
* **Base de données :** **SQLite** persistante (via Drizzle ORM ou Prisma) stockée dans un volume monté (`/app/data/persodex.db`). Aucune dépendance à un serveur de base de données externe lourd.
* **Déploiement :** Fourniture d'un `Dockerfile` multi-stage optimisé et d'un `docker-compose.yml` exposant l'application sur le port `3080` (modifiable via variable d'environnement).

### CT-02 : Alimentation des Données (Seeding PokéAPI)
* L'application ne doit **pas** dépendre d'appels temps réel à PokéAPI lors de la navigation utilisateur (latence et rate-limiting).
* Fournir un **script d'initialisation (`scripts/seed.ts` ou `scripts/seed.py`)** exécutable au premier démarrage ou via commande CLI qui :
  1. Récupère les données des 1 025 espèces depuis `pokeapi.co` (noms français officiels, générations, types, chaînes d'évolution, listes des Pokédex régionaux).
  2. Télécharge les sprites (PNG/WebP normaux et shiny) en local dans `/app/data/sprites/` pour un chargement instantané en réseau local.
  3. Peuple la base SQLite de manière idempotente (peut être relancé sans écraser la progression des utilisateurs).

### CT-03 : Qualité, Tests et Standards
* **Persistance garantie :** Toute action de capture/décapture doit être persistée en base SQLite via une API REST/RPC propre (`POST /api/dex/[dexId]/toggle`).
* **Tests automatisés :**
  * Tests unitaires sur la logique de découpage en boîtes de 30, le calcul des pourcentages et l'import/export JSON.
  * Tests d'intégration sur les endpoints API et le script de seed (avec mock PokéAPI).
* **Performance :** L'affichage d'un Living Dex complet de 1 025 Pokémon (35 boîtes) doit rester fluide (< 100 ms d'interaction au clic, lazy-loading des images hors écran).

---

## 5. Découpage Suggéré en Lots (Pour Planification)
1. **Lot 1 — Socle technique & Modèle de données :** Initialisation du projet TypeScript, configuration SQLite + ORM, schéma de base de données (Profils, Référentiel Pokémon, Modèles de Dex, Progression) et configuration Docker.
2. **Lot 2 — Ingestion PokéAPI & Assets locaux :** Script de seed complet (1 025 Pokémon FR, générations, types, lignées évolutives, Pokédex régionaux) + téléchargement local des sprites.
3. **Lot 3 — Gestion des Profils & Création de Dex :** Écran d'accueil multi-profils, tableau de bord des Dex de l'utilisateur, assistant de création d'un nouveau Dex (National, Shiny, Régional).
4. **Lot 4 — Grille Boîtes PC & Interactions temps réel :** Composant grille 5×6 par boîtes de 30, clic optimiste de capture, action « Tout cocher la boîte », barre de progression globale/boîte, recherche et filtres (`Manquants`, `Capturés`, `Masquer boîtes complètes`).
5. **Lot 5 — Fiche Détail Pokémon & Import/Export :** Tiroir latéral avec lignée évolutive interactive, informations d'obtention, export/import JSON et export CSV des manquants.