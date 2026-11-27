# Spécifications Fonctionnelles & Exigences — PersoDex

## 1. Glossaire Métier

* **Profil utilisateur** : Entité locale de l'application (ex. *Stéphane*, *Sasha*) représentant un joueur. Un profil regroupe l'ensemble des collections de Pokédex et leur progression. Il peut être protégé optionnellement par un code PIN à 4 chiffres.
* **Living Dex** : Collection complète de référence visant à posséder au moins un spécimen de chaque espèce (et/ou variante) enregistrée, organisée par boîtes PC.
* **Living Dex National** : Living Dex couvrant la totalité des espèces nationales (de #0001 à #1025).
* **Shiny Living Dex** : Living Dex de référence regroupant les versions chromatiques (shiny) de toutes les espèces.
* **Pokédex Régional / par jeu** : Collection restreinte aux espèces disponibles dans une région ou un jeu spécifique (ex. Paldea, Hisui, Galar, etc.).
* **Boîte PC** : Unité d'affichage et d'organisation des Pokémon dans l'application, structurée en grille fixe de 30 emplacements (6 colonnes × 5 lignes).
* **Slot (Cellule Pokémon)** : Emplacement unitaire dans une boîte PC correspondant à une espèce/variante spécifique. Il affiche son sprite, son numéro formaté sur 4 chiffres (`#0001`), son nom français et son état de capture.
* **État de capture** : Statut binaire d'un slot de Pokémon au sein d'un Dex : `Capturé` ou `Non capturé`.
* **Mode Chromatique (Shiny)** : Option de collection ou d'affichage activant les sprites de variantes chromatiques.
* **Formes régionales et alternatives** : Variantes d'une même espèce selon la région (Alola, Galar, Hisui, Paldea) ou variations morphologiques/sexuelles marquées.
* **Fiche détail (Tiroir / Drawer)** : Panneau latéral d'inspection fournissant les informations approfondies d'un Pokémon (sprites HD, numéros, types, chaîne évolutive et méthodes d'obtention).

---

## 2. Règles de Gestion

* **RG-01 : Structure des boîtes PC**
  * Chaque boîte PC contient exactement 30 emplacements (slots), disposés en grille de 6 colonnes par 5 lignes.
  * Les boîtes sont numérotées ou nommées séquentiellement (`Boîte 1 (#0001 - #0030)`, etc.).

* **RG-02 : Numérotation et Formatage des espèces**
  * Chaque Pokémon est identifié par son numéro Pokédex national (et régional le cas échéant), toujours formaté sur 4 chiffres avec des zéros non significatifs (ex. `#0001`, `#0025`, `#1025`).
  * Les libellés (noms, types, descriptions, zones) sont intégralement en langue française.

* **RG-03 : Gestion de l'État de Capture**
  * L'état de capture d'un Pokémon dans un Dex est strictement binaire : `Capturé` ou `Non capturé`.
  * La bascule d'état (clic/tap sur un slot) modifie instantanément l'interface (mise à jour optimiste) et déclenche la persistance synchrone en base de données SQLite via l'API.

* **RG-04 : Options et Paramètres de Création d'un Dex**
  * Lors de la création d'un Dex pour un profil, l'utilisateur paramètre :
    1. Un nom personnalisé pour le Dex.
    2. Un modèle de base (National ou Jeu/Région spécifique).
    3. Le Mode Chromatique (Shiny) : Actif (`Oui`) ou Inactif (`Non`).
    4. L'inclusion des formes régionales et alternatives : Active (`Oui`) ou Inactive (`Non`).

* **RG-05 : Action de Masse sur une Boîte (« Tout cocher / Tout décocher »)**
  * L'en-tête de chaque boîte propose une action rapide globale.
  * Si la boîte n'est pas entièrement remplie (compteur < 30/30), l'action coche tous les slots non capturés de la boîte au statut `Capturé` (arbitrage QO-01).
  * Si la boîte est déjà pleine (30/30), l'action requiert une confirmation utilisateur avant de réinitialiser l'ensemble des slots de la boîte au statut `Non capturé`.

* **RG-06 : Tableau de bord, Recherche et Filtres**
  * La vue d'un Dex intègre un bandeau fixe (sticky) affichant :
    * La progression globale (pourcentage, ratio `Capturés / Total`, nombre de `Manquants`).
    * Une barre de recherche instantanée filtrant par nom français, nom anglais ou numéro Pokédex.
    * Des filtres par statut (`Tous`, `Manquants uniquement`, `Capturés uniquement`).
    * Des filtres par Génération (Gen 1 à Gen 9) ou Type.
    * Une option d'affichage pour masquer les boîtes complètes (30/30).

* **RG-07 : Gestion des Profils et Sécurité Légère**
  * L'application supporte plusieurs profils locaux, sélectionnables depuis l'accueil ou le menu d'en-tête.
  * Chaque profil peut être optionnellement sécurisé par un code PIN numérique à 4 chiffres.

* **RG-08 : Import, Export et Sauvegarde**
  * **Export JSON complet :** Téléchargement de l'intégralité des données du profil (Dex, progressions, dates de capture).
  * **Import JSON :** Restauration ou fusion d'une sauvegarde profil (en cas de conflit sur un Pokémon, priorité au fichier importé - arbitrage QO-03).
  * **Export CSV :** Génération d'un fichier CSV listant les Pokémon manquants du Dex actif.

---

## 3. Exigences Fonctionnelles

### EXG-01 : Gestion Multi-Profils et Authentification Légère
* **Objectif :** Permettre à plusieurs utilisateurs (ex. cercle familial) de gérer leurs propres collections sur la même instance sans authentification complexe.
* **Règles associées :** `RG-07`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'application est ouverte sur l'écran d'accueil
  Quand l'utilisateur sélectionne un profil existant ou en crée un nouveau
  Alors l'application bascule sur le contexte de ce profil
  Et si le profil est protégé par un code PIN, l'application demande la saisie du code à 4 chiffres avant d'accorder l'accès.
  ```

### EXG-02 : Création et Configuration des Collections (Dex)
* **Objectif :** Offrir la liberté de créer et configurer différents types de suivis de Pokédex adaptés aux besoins du joueur.
* **Règles associées :** `RG-04`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'utilisateur est connecté à son profil
  Quand il accède à l'assistant de création d'un nouveau Dex
  Et qu'il renseigne un nom personnalisé, choisit un modèle (ex. National ou Paldea), active ou non le mode Shiny et l'inclusion des formes régionales
  Alors le nouveau Dex est créé et initialisé avec l'ensemble des slots correspondants aux critères choisis (avec slots additionnels pour les formes régionales si activé - arbitrage QO-02).
  ```

### EXG-03 : Grille Principale par Boîtes PC et Interactions de Capture
* **Objectif :** Reproduire fidèlement l'ergonomie des boîtes PC des jeux vidéo pour visualiser et modifier l'état de capture en un clic.
* **Règles associées :** `RG-01`, `RG-02`, `RG-03`, `RG-05`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'utilisateur consulte un Dex affiché sous forme de boîtes de 30 emplacements (6×5)
  Quand il clique sur le slot d'un Pokémon non capturé
  Alors l'état du Pokémon bascule immédiatement en « Capturé » (mise à jour visuelle optimiste)
  Et la modification est persistée en base de données.

  Étant donné une boîte partiellement remplie
  Quand l'utilisateur clique sur le bouton « Tout cocher » de l'en-tête de la boîte
  Alors tous les Pokémon de la boîte passent au statut « Capturé ».

  Étant donné une boîte complète (30/30)
  Quand l'utilisateur clique sur le bouton de réinitialisation de la boîte
  Alors une boîte de dialogue de confirmation s'affiche avant de décacher l'ensemble des Pokémon de la boîte.
  ```

### EXG-04 : Tableau de Bord, Recherche et Filtrage d'un Dex
* **Objectif :** Permettre un suivi analytique de la progression et un accès rapide aux Pokémon recherchés grâce à des filtres ergonomiques.
* **Règles associées :** `RG-06`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'utilisateur se trouve sur la page d'un Dex
  Quand il saisit « Pikachu » ou « 0025 » dans la barre de recherche instantanée
  Alors la grille filtre immédiatement les slots affichés pour ne conserver que les correspondances.

  Quand l'utilisateur active l'option « Masquer les boîtes déjà complètes »
  Alors seules les boîtes contenant au moins un Pokémon manquant restent visibles.
  ```

### EXG-05 : Fiche Détail et Chaîne d'Évolution Interactive
* **Objectif :** Fournir des informations encyclopédiques et contextuelles sur chaque espèce via un panneau latéral sans quitter la grille.
* **Règles associées :** `RG-02`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'utilisateur clique sur l'icône de détail (ou clic droit) d'un Pokémon dans la grille
  Quand le tiroir latéral (drawer) s'ouvre
  Alors il affiche les sprites HD (Normal et Shiny), les numéros, les types avec badges, la chaîne d'évolution complète avec l'état de capture de chaque maillon, ainsi que les zones et méthodes d'obtention.
  ```

### EXG-06 : Sauvegarde, Restauration et Export de Données
* **Objectif :** Garantir la portabilité des données utilisateur via des exports JSON et CSV.
* **Règles associées :** `RG-08`
* **Critères d'acceptation (Gherkin) :**
  ```gherkin
  Étant donné que l'utilisateur est dans les paramètres de son profil
  Quand il déclenche l'export JSON complet
  Alors un fichier de sauvegarde contenant tous ses Dex et dates de capture est téléchargé.

  Quand il déclenche l'export CSV des manquants pour un Dex donné
  Alors un fichier tabulaire listant l'ensemble des Pokémon non capturés de ce Dex est généré.
  ```
