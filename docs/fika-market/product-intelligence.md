# Fika Market — Product Intelligence

## Activation

L'importeur IA est un outil privé du back-office Fika Market. Il utilise l'API OpenAI côté serveur.

Configurer la variable secrète suivante dans les environnements Vercel Preview et Production :

- `OPENAI_API_KEY` : clé API OpenAI du compte qui finance les analyses.
- `OPENAI_MODEL` (facultatif) : modèle compatible avec Structured Outputs. Valeur par défaut : `gpt-4o-mini`.

Ne jamais ajouter la clé au code source ni à une variable préfixée `VITE_`.

## Parcours V1

1. Coller le texte provenant d'une annonce, d'un catalogue ou d'un échange avec un fournisseur.
2. L'assistant extrait les champs et sépare les faits des informations manquantes.
3. La proposition est transférée vers l'éditeur normal du catalogue.
4. Le produit est enregistré comme brouillon masqué ; il n'est pas publié automatiquement.

Cette première version accepte du texte collé. L'import direct de pages web, d'images, de PDF et de fichiers Excel/CSV n'est pas encore inclus.

## Règles de fiabilité

- Aucun prix de vente n'est calculé ou inventé.
- Le coût rendu reste vide tant que transport et frais nécessaires ne sont pas connus.
- Une mention de pays ne devient pas automatiquement le nom d'une entreprise fournisseur.
- Les brouillons peuvent conserver un prix de vente à zéro ; une publication exige au moins 100 FCFA, une description courte, une photo et un délai en précommande.
- Les coûts fournisseurs et l'assistant restent derrière la session administrateur.
