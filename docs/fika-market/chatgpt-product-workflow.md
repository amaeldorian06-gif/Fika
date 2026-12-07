# Préparation des produits Fika — règle ChatGPT

## Décision

ChatGPT, dans la conversation avec le fondateur, est le seul moteur d'analyse et de rédaction des fiches produits.

Fika n'appelle aucun modèle externe pour décider du potentiel d'un produit, analyser une source fournisseur, rédiger une fiche ou choisir des arguments commerciaux. Aucune clé API de modèle n'est requise par le site pour ce travail.

## Parcours

1. Le fondateur transmet à ChatGPT un lien, un texte, un catalogue, une photo ou une référence produit.
2. ChatGPT vérifie les informations disponibles, distingue les faits vérifiés des inconnues et prépare la fiche complète au format Fika.
3. Les informations internes (fournisseur, prix achat, transport, coût rendu et marge) sont séparées du contenu public.
4. La fiche est saisie dans le back-office Fika comme brouillon masqué : active=false et archived=false.
5. Le fondateur vérifie la fiche, le prix, l'approvisionnement et les images.
6. Seul le fondateur active le produit pour le publier.

## Champs et règles

- Aucun nom de fournisseur, marque, caractéristique, certification, nombre de ventes, avis ou délai n'est inventé.
- Le prix fournisseur, les frais de transport et les autres frais restent distincts.
- Le coût rendu ne peut être calculé que lorsque ses composantes nécessaires sont connues.
- Le prix proposé suit uniquement la formule validée par le fondateur : prix unitaire Alibaba converti en FCFA + 3 000 FCFA. Lors de l'importation explicite d'un brouillon, ce prix est recopié dans `priceSale`; le produit reste inactif jusqu'à validation finale.
- Une catégorie doit exister et être active avant publication.
- La disponibilité AVAILABLE implique un stock local effectivement confirmé. Sinon, utiliser PREORDER avec un délai réaliste.
- Les descriptions publiques ne doivent jamais contenir des frais internes de transport ou d'achat.
- Aucun produit ne passe automatiquement de brouillon à publié.

## Limite d'exécution

Le code Fika ne contient plus de moteur IA fournisseur. L'assistant API facturé par clé a été retiré pour respecter la décision ChatGPT-only. Tant qu'un canal d'écriture sécurisé entre cette conversation et Fika n'est pas disponible, la saisie des brouillons reste réalisée dans le back-office par le fondateur. Ce document ne prétend pas qu'une écriture directe par ChatGPT est déjà connectée.
