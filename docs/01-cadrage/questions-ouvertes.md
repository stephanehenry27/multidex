# Questions Ouvertes et Zones d'Ombre — PersoDex

Ce document recense les zones d'ombre, ambiguïtés, règles implicites et cas limites identifiés lors de l'analyse de l'expression de besoin, ainsi que leurs arbitrages validés.

| ID | Catégorie | Description de la zone d'ombre / du cas limite | Arbitrage / Décision | Statut |
|---|---|---|---|---|
| **QO-01** | Gestion de boîte | Comportement exact du bouton d'action de boîte lorsque celle-ci est **partiellement remplie** (ex. 15/30) : « Tout cocher » systématique ou basculement intelligent ? | **Tout cocher** : si la boîte n'est pas 30/30, l'action coche tous les manquants de la boîte. | `[RESOLU]` |
| **QO-02** | Modèle de données | Gestion et numérotation des **formes régionales et alternatives** (Alola, Galar, Hisui, Paldea, formes sexuelles) dans un Living Dex National : slot dédié ou optionnel ? | **Slots additionnels** : les formes alternatives et régionales disposent de slots additionnels optionnels dans les boîtes si l'option est activée. | `[RESOLU]` |
| **QO-03** | Sauvegarde et Import | Règles de **fusion (merge)** lors de l'import d'un fichier JSON de sauvegarde sur un profil existant : quelle règle de priorité s'applique ? | **Priorité à l'import** : le fichier importé écrase les données locales en cas de conflit sur un Pokémon. | `[RESOLU]` |
| **QO-04** | Sécurité / Profil | Gestion de la **récupération ou réinitialisation du code PIN à 4 chiffres** en cas d'oubli par l'utilisateur. | Suppression locale du PIN ou réinitialisation via les paramètres globaux (hors périmètre critique initial). | `[NON_BLOQUANT]` |
| **QO-05** | Formats d'export | Structure exacte et colonnes requises pour l'**export CSV des Pokémon manquants**. | Colonnes standards : Numéro, Nom FR, Nom EN, Génération, Types. | `[NON_BLOQUANT]` |
| **QO-06** | Paramétrage Dex | Le nom personnalisé d'un Dex lors de sa création est-il obligatoire ou généré par défaut ? | Nom par défaut généré automatiquement (ex. « Living Dex National ») si laissé vide. | `[NON_BLOQUANT]` |
