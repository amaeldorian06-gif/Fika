# Fika Market — audit qualité du catalogue public

**Date du relevé : 5 décembre 2026**  
**Source :** GET /api/market/catalog sur le déploiement de production.  
**Portée :** 41 produits publiés retournés par l'API. Cet audit porte sur les champs exposés, pas sur la véracité des caractéristiques, la qualité réelle des produits ou la conformité des fournisseurs.

## 1. Indicateurs observés

| Indicateur | Nombre | Lecture |
|---|---:|---|
| Produits publics retournés | 41 | Base de l'audit |
| Sans description longue | 11 | Fiches à enrichir |
| Description courte suspecte (« 200F de frais de transport ») | 10 | Texte de coût interne utilisé comme argumentaire client |
| Sans tags | 20 | Recherche et filtres moins efficaces |
| Sans spécifications | 39 | Données techniques à compléter lorsque pertinentes |
| Avec une seule image | 10 | Présentation visuelle plus limitée |
| Avec six images ou plus | 5 | Galerie déjà riche |
| Disponibilité AVAILABLE | 25 | Stock réel à vérifier |
| Disponibilité PREORDER | 15 | Délai à confirmer |
| Disponibilité UNAVAILABLE | 1 | Indisponible |

## 2. Fiches prioritaires à corriger

### Descriptions courtes manifestement impropres à l'affichage client

Les dix fiches suivantes utilisent « 200F de frais de transport » comme description courte :

- LIP TINT
- Boîtier 3.0 Toshiba
- Câble sata 3k
- Chargeur Dell
- Chargeur Lenovo USB
- Manettes pc
- Souris hp
- Stick Bluetooth
- Stick wifi
- Support laptop

Le coût de transport ne doit pas être présenté comme la proposition de valeur du produit. Il doit rester dans les données internes de coût.

### Fiches sans description longue

- LIP TINT
- Blender Silvers Criest
- Casque connecté P9
- Diffuseur de parfum maison
- Lampe GD Times
- LED 5m
- Miroir flexible 1,50cm
- Porte clé, airpods écouteurs
- Projecteur Ultra HD
- Quad core 64go /4g SSD
- Souris Bluetooth

## 3. Ordre de remise à niveau recommandé

1. **Corriger les dix descriptions courtes** : rédiger un bénéfice clair et vérifiable, sans frais internes ni promesses non prouvées.
2. **Compléter les onze descriptions longues** à partir de la documentation fournisseur et de preuves vérifiées.
3. **Vérifier la disponibilité réelle des 25 produits marqués AVAILABLE** avant de promettre une livraison immédiate. Si le stock n'est pas physiquement confirmé, le statut doit être réévalué en brouillon ou précommande.
4. **Ajouter les spécifications utiles** en priorité aux produits techniques : mini-onduleur, purificateur, ampoules, appareils électriques, informatique, accessoires électroniques et caméra.
5. **Compléter les tags utiles** pour améliorer la recherche ; ne pas ajouter de mots-clés trompeurs.
6. **Contrôler les images** : correspondance exacte avec la référence, authenticité de la marque, absence de visuels trompeurs et cohérence des variantes.

## 4. Règles de qualité à appliquer aux futures fiches

- Le titre identifie le produit sans gonfler ses capacités.
- La description courte explique l'usage ou le bénéfice principal en une phrase.
- La description longue présente uniquement les caractéristiques vérifiées.
- Les spécifications sont structurées en paires « caractéristique / valeur ».
- Les tags servent à la recherche, pas à ajouter des promesses.
- Les images doivent représenter le modèle vendu et les variantes disponibles.
- Le statut AVAILABLE signifie qu'un stock local réel est confirmé ; sinon, utiliser PREORDER avec délai réaliste.
- Le prix de vente, le coût fournisseur, le transport et la marge sont des champs distincts ; les coûts internes ne sont jamais affichés comme argumentaire public.

## 5. Garde-fous et périmètre

- Aucun produit n'a été modifié, masqué ou publié pendant cet audit.
- Les chiffres peuvent évoluer après les mises à jour du catalogue.
- Une fiche ne doit pas être enrichie par invention : toute information absente doit rester à confirmer.
- Le fondateur conserve la décision finale sur les corrections, le masquage et la publication.
