# File d’attente ChatGPT → Fika Market

## Circuit

1. ChatGPT recherche et prépare les fiches dans la conversation avec le fondateur.
2. ChatGPT écrit uniquement les champs publics validés par le contrat dans `fika-product-drafts/manifest.json`, sur la branche `fika-market-product-inbox`.
3. Le back-office Fika lit cette file au moyen d’une route admin protégée par la session habituelle.
4. Le fondateur choisit la catégorie puis clique sur « Créer le brouillon masqué ».
5. Fika crée un vrai `MarketProduct` avec `active=false`, `archived=false`, prix à zéro et sans fournisseur affecté.
6. Le brouillon apparaît ensuite dans le catalogue administrateur ; le fondateur peut modifier la fiche, charger les photos, renseigner ses prix et publier manuellement.

## Référence stable

Chaque élément possède un identifiant de file et une référence Fika interne de la forme `FKGPT-YYYYMMDD-NNN`. Cette référence interne sert à éviter une deuxième importation du même élément. Il est préférable de la conserver même si une référence fabricant est ajoutée dans les caractéristiques.

## Frontière des données

Le dépôt GitHub Fika est public. La file distante contient donc uniquement des informations publiques ou destinées à l’être : nom, catégorie, descriptions, caractéristiques, mots-clés, images publiques, sources ouvertes et informations à confirmer.

**Ne jamais écrire dans ce manifeste** : nom ou coordonnées privées d’un fournisseur, prix d’achat, coût de transport, coût rendu, marge, conditions négociées, accès, mots de passe, données de clients ou informations non publiques.

Les prix de vente ne sont pas préremplis. Un produit importé dans Fika commence toujours masqué et non archivé. Le serveur refuse le statut `AVAILABLE` dans la file ChatGPT : le stock local doit être confirmé dans le back-office.

## Limites assumées

Cette passerelle utilise le dépôt public comme boîte de dépôt faute de connexion directe autorisée entre cette conversation et la base Supabase. Elle permet le transfert réel des fiches, sans clé API de modèle et sans modèle externe appelé par Fika. Le manifeste ne contient jamais de secret et l’importation vers la base reste derrière l’authentification administrateur.

Pour rendre le transport lui-même privé à l’avenir, il faudra un canal d’écriture authentifié (par exemple un connecteur privé ou un service dédié) ; il ne faut pas simuler cette confidentialité avec une clé codée dans le site.
