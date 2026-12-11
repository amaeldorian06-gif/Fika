# Fika Market — audit public du catalogue

**Date du relevé : 5 décembre 2026**  
**Source :** endpoint public de catalogue du déploiement de production, GET /api/market/catalog.  
**Portée :** uniquement les catégories actives et les produits publiés retournés par l'API publique. Les brouillons, catégories masquées/archivées et relations administratives non exposées ne sont pas inclus.

## 1. État observé

- 5 catégories principales actives exposées.
- 41 produits publiés retournés par l'API.
- 1 produit publié appartient à une catégorie principale absente de la liste publique des catégories.
- Une sous-catégorie visible utilise le slug technique e2e-nav-accessoires.
- Une catégorie principale générique « Accessoires » ne compte aucun produit publié.

## 2. Catégories visibles et produits publiés

| Slug | Nom public | Produits publiés rattachés à la racine | Sous-catégories visibles |
|---|---|---:|---|
| mode-accessoires | Beauté, Mode & Parfum | 4 | Sacs et maroquinerie ; Fragrance et parfum (slug technique e2e-nav-accessoires) |
| telephones-technologie | Informatique & Bureautique | 20 | Ordinateurs et périphériques ; Gadgets et petits équipements ; Supports et accessoires ; Chargeurs et câbles |
| maison-cuisine | Maison & Cuisine | 7 | Décoration et ambiance |
| accessoires | Accessoires | 0 | Aucune |
| equipements-electroniques-et-menagers | Équipements | 9 | Aucune |

Les 40 produits comptés dans les catégories racines visibles, plus un produit de la catégorie principale beaute-soins, donnent les 41 produits publiés renvoyés par l'API.

## 3. Anomalies et décisions à prendre

### A. Produit publié dans une catégorie principale absente

- Slug de catégorie : beaute-soins
- Nombre de produits publics observés : 1
- Risque : la fiche peut apparaître dans les résultats, mais son rayon n'est pas proposé dans la navigation des catégories.
- Action recommandée : retrouver la catégorie dans le back-office, décider si elle doit être réactivée comme rayon « Beauté & soins » ou si le produit doit être reclassé. Ne pas supprimer la catégorie ni déplacer le produit sans validation.

### B. Sous-catégorie avec un slug de test

- Slug : e2e-nav-accessoires
- Nom public : Fragrance et parfum
- Cette chaîne apparaît dans le script e2e/seed.mjs comme slug de catégorie de test.
- Risque : fuite d'un identifiant technique dans l'URL et dans les données publiques.
- Action recommandée : vérifier l'historique et les produits rattachés, puis renommer proprement en fragrance-et-parfum si la sous-catégorie est réellement utilisée. Vérifier également le script de nettoyage e2e avant de toucher à la donnée.

### C. Catégorie principale « Accessoires » vide

- Aucun produit publié et aucune sous-catégorie visible dans le relevé.
- Risque : un rayon trop générique qui peut faire doublon avec les catégories spécialisées.
- Action recommandée : la conserver masquée jusqu'à ce qu'elle ait un périmètre clair, ou la remplacer par des sous-catégories utiles après vérification des brouillons et des relations existantes.

### D. Libellés qui mélangent plusieurs univers

- « Beauté, Mode & Parfum » regroupe des usages différents.
- « Informatique & Bureautique » est rattaché au slug telephones-technologie, alors que le nom public n'annonce pas les téléphones.
- « Équipements » est trop générique pour aider un visiteur à choisir.
- Action recommandée : harmoniser les noms et slugs uniquement après comparaison avec les produits, brouillons et URLs existants. Préserver les IDs et prévoir des redirections si un slug public change.

## 4. Ce que la Pull Request de découverte change

La PR #20 ne modifie aucune donnée de catégorie. Elle fait apparaître toutes les catégories actives, même sans produit publié, avec le libellé « Sélection en préparation ». Elle rend donc aussi visibles les rayons qui nécessitent un arbitrage, notamment « Accessoires ».

**Ne pas fusionner la PR #20 avant d'avoir décidé si l'affichage public de la catégorie vide « Accessoires » est souhaité.** Une option plus sûre est de compléter la PR par un filtre explicite des catégories génériques/masquées, mais ce filtre doit venir d'une décision de taxonomie, pas d'une suppression arbitraire.

## 5. Garde-fous

- Aucun produit n'a été créé, modifié ou publié pendant cet audit.
- Aucun enregistrement de catégorie n'a été modifié.
- Ne pas supprimer physiquement les catégories : préserver les relations historiques.
- Toute réaffectation doit être faite après contrôle du produit et de ses commandes.
- Les catégories proposées dans taxonomy-v1-proposal.md restent une proposition, pas une consigne de création massive.
