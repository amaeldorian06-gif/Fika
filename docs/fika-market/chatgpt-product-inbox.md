# File d’attente ChatGPT → Fika Market

## Circuit

1. ChatGPT recherche et prépare les fiches dans la conversation avec le fondateur.
2. Chaque fiche est chiffrée avant d'être écrite dans `fika-product-drafts/manifest.json` sur la branche `fika-market-product-inbox`.
3. Le back-office Fika lit la file via une route protégée par la session administrateur.
4. Le serveur déchiffre le contenu en mémoire, vérifie le contrat et affiche les fiches au fondateur.
5. Chaque fiche doit inclure les URL HTTPS de ses visuels produit originaux dans `images[]` (jusqu'à 6).
6. Depuis la file, le fondateur déclenche « Téléverser dans Fika » : le serveur accepte uniquement les domaines Alibaba/AliExpress autorisés, vérifie le type réel et la taille (5 Mo maximum), puis copie les fichiers dans le bucket `market-products`. Les URL Supabase sont conservées dans un snapshot Fika associé à la référence du brouillon.
7. Le fondateur choisit la catégorie puis clique sur « Intégrer ».
8. Fika crée un vrai `MarketProduct` avec `active=false`, `archived=false`, prix à zéro et sans fournisseur affecté.
9. Le fondateur vérifie les photos, modifie la fiche, renseigne prix et disponibilité, puis publie manuellement.

## Transport chiffré

Le dépôt Fika est public. Le manifeste ne contient donc **aucun nom de produit, aucune description, référence fabricant, image, source ni information commerciale lisible**. Il ne contient que des identifiants opaques, dates et enveloppes cryptographiques.

Le contenu de chaque fiche est chiffré avec AES-256-GCM. La clé AES aléatoire de chaque fiche est enveloppée avec RSA-OAEP SHA-256. Seule la clé publique est publiée dans `docs/fika-market/product-inbox-public-key.pem` ; la clé privée est stockée comme variable Vercel sensible `FIKA_MARKET_DRAFTS_PRIVATE_KEY_B64` et n'est jamais écrite dans GitHub ni envoyée au navigateur.

Pour préparer la file, produire d'abord un manifeste temporaire en clair dans l'environnement de travail privé, puis le chiffrer avant tout commit :

```bash
node scripts/encrypt-market-product-drafts.mjs plain-manifest.json > manifest.json
```

Le fichier `plain-manifest.json` ne doit jamais être commité, partagé ou placé dans une branche publique. Le manifeste chiffré doit respecter la version 2 du schéma.

## Référence stable et validation

Chaque fiche possède un identifiant opaque de file et une référence Fika interne de la forme `FKGPT-YYYYMMDD-NNN`. Cette référence interne sert à éviter une deuxième importation. Une référence fabricant ou un code modèle vérifié se place dans les caractéristiques de la fiche, pas à la place de l'identifiant interne.

Le champ facultatif `suggestedPrice` est un repère indicatif affiché dans la file et ne préremplit jamais le catalogue. À l’import, le prix de vente, le prix fournisseur et le coût rendu restent à zéro. Le statut `AVAILABLE` est refusé dans le flux ChatGPT : le stock local doit être confirmé dans le back-office.

## Frontière des données

Ne jamais placer de coordonnées de fournisseurs, coûts d'achat, transport, coût rendu, marge, conditions négociées, secrets ou données clients dans le contenu destiné au client. Les données fournisseur/économie restent exclusivement dans les champs internes de l'administration Fika. Le manifeste GitHub étant public, son contenu chiffré et les métadonnées opaques sont la seule partie qui peut y être écrite.

Aucun modèle externe ni clé d'API de modèle n'est requis. ChatGPT effectue la recherche et la rédaction ; Fika ne fait qu'afficher et importer le brouillon après action explicite du fondateur.
