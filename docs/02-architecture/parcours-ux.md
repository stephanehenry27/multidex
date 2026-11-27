# Parcours UX et Organisation des Composants — PersoDex

## 1. Principes Ergonomiques et UX
- **Fidélité aux jeux vidéo** : Organisation par boîtes PC de 30 emplacements (grille de 6 colonnes par 5 lignes).
- **Vitesse d'interaction (< 100ms)** : Mises à jour optimistes de l'état de capture au clic ou tap.
- **Français intégral** : Tous les libellés et messages d'erreur sont en français (`RG-02`).
- **Responsive design** : Grille adaptative sur Desktop, Tablette et Mobile.

## 2. Écrans et Vues Principales
1. **Écran d'Accueil / Sélection de Profil** : Gestion multi-profils locaux et pavé numérique PIN si protégé (`EXG-01`).
2. **Tableau de Bord des Dex** : Synthèse des collections du profil et assistant de création (`EXG-02`, `RG-04`).
3. **Assistant de Création de Dex** : Wizard (Nom, Modèle, Shiny, Formes régionales).
4. **Vue Grille Boîtes PC** : Bandeau sticky (barre de progression globale, recherche instantanée, filtres de statut/génération/type, option masquage boîtes complètes) et boîtes de 30 slots avec en-tête d'action rapide « Tout cocher » / réinitialisation (`EXG-03`, `EXG-04`, `RG-05`, `RG-06`).
5. **Tiroir de Détails (Drawer)** : Sprites HD (Normal/Shiny), types, chaîne d'évolution interactive et localisations (`EXG-05`).
6. **Écran Paramètres & Sauvegarde** : Export/Import JSON et export CSV des manquants (`EXG-06`, `RG-08`).

## 3. États Systématiques
- **Chargement** : Skeletons animés.
- **Vide** : Messages explicites d'absence de données / résultats de recherche.
- **Erreur** : Toast de notification non bloquant avec rollback en cas d'échec de capture.
- **Validation** : Feedback visuel immédiat et modale de confirmation pour la réinitialisation de boîtes pleines (`RG-05`).
