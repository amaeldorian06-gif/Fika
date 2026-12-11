# Fika Market — proposition de taxonomie V1

**Statut : proposition de travail, non appliquée à la base de production.**  
**Périmètre : Ngaoundéré uniquement au lancement.**  
**Modèle commercial : Fika est le vendeur et l'organisateur de la livraison ; aucun catalogue de boutiques tierces.**

## 1. Principes de conception

1. Les catégories décrivent la nature du produit ; elles ne décrivent ni le client ni le canal d'approvisionnement.
2. B2B et B2C sont des parcours/segments transversaux. Un même produit peut intéresser un foyer et un professionnel.
3. Les collections éditoriales (« Essentiels du quotidien », « Sélection professionnelle », « Solutions solaires », « Nouveautés ») servent à mettre en avant des produits sans créer des catégories artificielles.
4. Chaque catégorie peut avoir un niveau de sous-catégories ; le modèle de données actuel prend en charge une racine et un niveau enfant.
5. Une catégorie peut être visible avant d'avoir des produits publiés. Le site doit alors annoncer honnêtement « Sélection en préparation » et permettre une demande produit.
6. La taxonomie ne constitue pas une preuve de demande. Les catégories phares définitives doivent être choisies après observation des demandes, devis, commandes et recherches réelles à Ngaoundéré.

## 2. Signaux de marché disponibles

- Le guide commercial du Département du commerce des États-Unis, actualisé en avril 2026, décrit au Cameroun une demande e-commerce B2C autour de l'électronique, de la mode et des articles ménagers ; il cite aussi les équipements industriels, fournitures de bureau et achats en gros dans le B2B. Il signale les freins de confiance et de paiement numérique. Source : https://www.trade.gov/country-commercial-guides/cameroon-ecommerce
- Le document AERC Working Paper 055-2026 reprend une enquête ISSEA 2020 menée auprès de ménages de Yaoundé : les achats e-commerce rapportés concernent notamment l'électronique (23,39 %), la mode (21,20 %), les téléphones/tablettes (13,85 %), la santé/beauté (12,40 %) et le mobilier maison/bureau (9,81 %). Ce signal est ancien et urbain (Yaoundé), pas une mesure de la demande à Ngaoundéré ; il sert uniquement à formuler des hypothèses à tester localement. Source : https://publication.aercafricalibrary.org/server/api/core/bitstreams/9cf45d00-4c20-4ad7-80c4-91fbe4986886/content
- Les documents FECIS 2026 sur l'Adamaoua mettent en avant l'élevage, l'agriculture, l'irrigation, le stockage, la transformation agroalimentaire, la logistique et l'énergie solaire. Source régionale : https://www.fecis.cm/fr/investir/regions/adamaoua
- Le plan d'investissement public 2026 pour l'Adamaoua mentionne notamment des magasins de stockage, des équipements aquacoles et laitiers, des accessoires de tracteur et un forage solaire à Ngaoundéré. Ce sont des signaux de besoins institutionnels et de filières, pas une preuve directe de commandes de particuliers. Source : https://minepat.gov.cm/download/plan-de-travail-annuel-des-projets-dinvestissement-par-region/
- Un article d'octobre 2026 décrit le développement du commerce en direct sur TikTok au Cameroun, notamment pour la mode, la beauté, les accessoires et les petits appareils. Cela soutient l'intérêt de démonstrations visuelles et de contenus sociaux, sans prouver un volume de ventes à Ngaoundéré. Source : https://techgriot.co/english/social-media/2026/10/tiktok-live-is-becoming-the-new-market-stall-for-cameroonian-shoppers/

## 3. Taxonomie proposée

Les catégories ci-dessous sont des rayons à explorer. L'ordre est une proposition de navigation, pas un classement de ventes.

| Rayon principal | Sous-catégories initiales possibles | Rôle à tester |
|---|---|---|
| Téléphones & accessoires | Smartphones ; coques et protections ; chargeurs et câbles ; batteries externes ; audio et écouteurs | Rayon de fréquence et de découverte |
| Électronique & maison connectée | Téléviseurs ; audio ; petits appareils connectés ; sécurité et surveillance domestique | Rayon de valeur et de démonstration |
| Informatique & bureau | Ordinateurs et tablettes ; périphériques ; impression ; consommables ; fournitures de bureau | B2B et étudiants/professionnels |
| Maison, cuisine & rangement | Ustensiles ; cuisson ; rangement ; entretien ; literie et décoration utile | Besoins fréquents des foyers |
| Électroménager & confort | Ventilation ; réfrigération ; cuisson électrique ; petits appareils ; entretien du linge | Besoins du foyer, prix et SAV à contrôler |
| Énergie & solaire | Éclairage rechargeable ; kits solaires ; panneaux ; batteries ; onduleurs et régulateurs | Rayon stratégique à différencier localement |
| Mode, chaussures & accessoires | Vêtements ; chaussures ; sacs ; montres et bijoux ; accessoires | Rayon visuel et social |
| Beauté & soins personnels | Soin du corps ; soin capillaire ; hygiène ; soin bucco-dentaire ; parfums | Consommation récurrente, vigilance sur authenticité et conformité |
| Bébé, enfants & école | Puériculture ; repas et sécurité ; jouets ; fournitures scolaires ; sacs | Rayon familial et saisonnier |
| Agriculture, élevage & jardin | Petit outillage ; irrigation ; pulvérisation ; stockage ; équipement d'élevage ; matériel de transformation | Priorité d'exploration B2B/Adamaoua |
| Équipements professionnels & commerce | Pesage ; emballage ; présentation/étalage ; caisse et point de vente ; équipement de restauration ; équipement d'atelier | Rayon B2B prioritaire |
| Bricolage, construction & maintenance | Outillage manuel ; outillage électrique ; plomberie ; électricité ; quincaillerie ; protection individuelle | Rayon professionnel et domestique |
| Auto, moto & mobilité | Entretien ; accessoires ; éclairage ; rangement ; sécurité ; pièces clairement identifiées | Demande à mesurer avant élargissement |
| Sport, loisirs & plein air | Fitness ; jeux ; camping ; loisirs créatifs ; accessoires de plein air | Rayon secondaire, à tester après les essentiels |

**Règle anti-doublon :** « Pour la maison », « Pour les professionnels », « Pour les étudiants », « Pour les enfants » et « Cadeaux » doivent être des collections ou des parcours de découverte, pas des catégories concurrentes. Un produit ne doit avoir qu'une catégorie principale et, si utile, une sous-catégorie.

## 4. Priorités de validation — pas encore des catégories phares définitives

### Priorité A — tester en premier
- Téléphones & accessoires
- Maison, cuisine & rangement
- Énergie & solaire
- Informatique & bureau
- Beauté & soins personnels

Justification : recoupement entre signaux e-commerce nationaux et besoins d'usage quotidiens. La priorité finale dépendra des demandes et de la capacité à obtenir un coût rendu fiable.

### Priorité B — avantage local et B2B
- Agriculture, élevage & jardin
- Équipements professionnels & commerce
- Bricolage, construction & maintenance
- Électroménager & confort

Justification : filières et besoins économiques documentés dans l'Adamaoua. Il faudra vérifier la fréquence d'achat, les budgets, le service après-vente, les contraintes de transport et la disponibilité des pièces.

### Priorité C — élargissement contrôlé
- Mode, chaussures & accessoires
- Bébé, enfants & école
- Auto, moto & mobilité
- Sport, loisirs & plein air
- Électronique & maison connectée

Ces rayons peuvent apporter de la variété, mais ne doivent pas disperser le capital ni le temps opérationnel avant d'avoir des signaux de demande.

## 5. Collections éditoriales à créer progressivement

- **Les essentiels Fika** : produits d'usage fréquent, réellement disponibles ou avec délai confirmé.
- **Solutions solaires** : produits d'énergie testés, avec caractéristiques et garanties documentées.
- **Pour les professionnels** : équipement de commerce, bureau, atelier, restauration et filières agricoles.
- **Maison pratique** : cuisine, rangement, confort et entretien.
- **Études & travail** : informatique, fournitures et accessoires utiles.
- **Nouveautés** : produits récemment publiés, sans fausse urgence.
- **Petits budgets** : seuil de prix réel, configurable, sans prix barré fictif.

Une collection n'affiche jamais un produit brouillon, masqué, archivé ou indisponible.

## 6. Interactions boutique — feuille de route

### Socle à consolider
- Recherche tolérante aux accents, avec suggestions et demande produit quand aucun résultat n'existe.
- Navigation par catégories et sous-catégories, sans rayon caché simplement parce qu'il est vide.
- Filtres contextuels et tri compréhensible ; conserver l'état au retour d'une fiche.
- Fiches produits complètes : galerie, variantes réellement disponibles, spécifications, disponibilité, délai confirmé et conditions de livraison.
- Demande produit en un geste, avec retour clair sur la prise en charge.
- Mobile-first, chargement progressif, images optimisées, états de chargement et erreurs soignés.

### Différenciation à déployer après validation opérationnelle
- Favoris/liste d'envies persistants.
- Comparaison de produits lorsque les spécifications sont comparables.
- Alertes de retour en disponibilité, uniquement si Fika peut réellement suivre le stock.
- Avis vérifiés après commande livrée ; aucun témoignage fictif.
- Démonstrations vidéo courtes et sessions de présentation en direct, avec inventaire synchronisé.
- Historique récemment consulté, sans collecter de données inutiles.

## 7. Mesure : comment une catégorie devient « phare »

Suivre chaque semaine, par catégorie :
- recherches et recherches sans résultat ;
- demandes produits qualifiées ;
- devis envoyés et acceptés ;
- commandes confirmées et livrées ;
- marge réellement constatée après coût rendu, paiement et livraison ;
- délai réel, annulations, retours et incidents ;
- taux de conversion entre recherche, demande, devis et commande.

Une catégorie ne devient « phare » que si elle combine demande répétée, marge viable, approvisionnement fiable et livraison maîtrisée. Le nombre de produits listés ou les vues seules ne suffisent pas.

## 8. Garde-fous de publication

- Tous les nouveaux produits arrivent en brouillon/masqué (active=false, archived=false).
- La validation finale et la publication restent exclusivement sous le contrôle du fondateur.
- Les prix, ventes, certifications, avis, disponibilité et délais ne sont jamais inventés.
- « Verified Supplier » n'est pas une certification produit.
- Aucun produit n'est ajouté à la production par ce document.
- Les catégories proposées ne doivent être créées dans la base qu'après comparaison avec la taxonomie réelle et validation des doublons.

## 9. Décision de suite

1. Récupérer la liste réelle des catégories et sous-catégories en production.
2. Comparer cette liste à la proposition et préserver les identifiants/liens existants.
3. Valider les rayons principaux et les priorités A/B/C.
4. Créer ou réorganiser les catégories par opérations additives et réversibles.
5. Lancer les recherches produits par catégorie et conserver toutes les fiches en brouillon masqué.
6. Mesurer les premières demandes et commandes avant de qualifier les catégories de « phares ».
