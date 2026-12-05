# Fika Market — Product Intelligence

## Activation

L'importeur IA est un outil privé du back-office Fika Market. Il utilise Ollama Cloud côté serveur.

Configurer les variables secrètes suivantes dans les environnements Vercel Preview et Production :

- `OLLAMA_API_KEY` : clé API Ollama, conservée exclusivement côté serveur.
- `OLLAMA_MODEL` (facultatif) : identifiant du modèle Cloud. Valeur par défaut : `gemma4:31b`.

L'endpoint utilisé est `https://ollama.com/v1/responses`. Ne jamais exposer la clé dans le navigateur, dans une variable préfixée `VITE_`, ni dans le dépôt Git.

Ollama Cloud accepte les requêtes Responses stateless, mais ne prend pas en charge les Structured Outputs avec validation native de schéma. Le schéma JSON est donc inclus dans les instructions du modèle ; la réponse reste systématiquement contrôlée par Zod côté serveur avant d'être transmise à l'éditeur.

Documentation officielle :
- [OpenAI compatibility — accès direct Cloud](https://docs.ollama.com/api/openai-compatibility)
- [Structured Outputs — limites Cloud](https://docs.ollama.com/capabilities/structured-outputs)

## Parcours V1

1. Coller le texte provenant d'une annonce, d'un catalogue ou d'un échange avec un fournisseur.
2. L'assistant extrait les champs et sépare les faits des informations manquantes.
3. La proposition est transférée vers l'éditeur normal du catalogue.
4. Le produit est enregistré comme brouillon masqué ; il n'est pas publié automatiquement.

Cette première version accepte du texte collé. L'import direct de pages web, d'images, de PDF et de fichiers Excel/CSV n'est pas encore inclus.

## Règles de fiabilité

- Chaque montant est accepté uniquement si la même somme apparaît dans la source en FCFA/XAF et si son libellé identifie sa nature (prix fournisseur, transport, frais d'importation/douane, prix de vente).
- Un prix fournisseur ne peut donc pas « autoriser » un faux prix de transport ou de vente. Les montants non vérifiables restent vides.
- Le coût rendu est calculé côté serveur à partir du prix fournisseur, du transport et des autres frais explicitement vérifiés. La valeur proposée par le modèle n'est jamais utilisée.
- Les montants en USD, EUR, CNY ou autre devise étrangère ne sont pas convertis implicitement : il faut une conversion distincte avec un taux daté.
- Le nom du fournisseur, la marque, le pays d'origine et les preuves ne sont conservés que s'ils sont présents littéralement dans la source.
- Une mention de pays ne devient pas automatiquement le nom d'une entreprise fournisseur.
- Les brouillons peuvent conserver un prix de vente à zéro ; une publication exige au moins 100 FCFA, une description courte, une photo et un délai en précommande.
- Les coûts fournisseurs et l'assistant restent derrière la session administrateur.
- Une sortie qui ne respecte pas le schéma attendu est rejetée ; elle ne préremplit pas une fiche.
