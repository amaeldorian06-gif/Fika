# Fika — Système opérationnel collectif (pilote Ngaoundéré)

Version 1.0 — 13 décembre 2026  
Statut : architecture cible et règles du pilote. Ce document ne signifie pas que les fonctionnalités signalées « à construire » sont déjà disponibles en production.

## 1. Décision de conception

Fika fonctionne comme un opérateur local de commerce et de services. Fika conserve la relation client, définit l'offre, encaisse selon les conditions annoncées, choisit les partenaires, contrôle l'exécution et assume la communication jusqu'à la clôture.

- Fika Services : Fika vend et coordonne une prestation ; un professionnel indépendant peut exécuter tout ou partie du travail.
- Fika Market : Fika vend ses propres produits et reste responsable de l'approvisionnement, de la confirmation de commande et de la livraison. Ce n'est pas une place de marché de boutiques tierces.
- Périmètre du pilote : Ngaoundéré uniquement.
- Le Growth Servicing n'est pas inclus dans l'offre opérationnelle actuelle.

Le fondateur occupe le rôle d'architecte : il définit les règles, valide les partenaires critiques, les prix planchers, les engagements et les exceptions. Les opérations répétitives sont confiées à des responsables ou partenaires désignés.

## 2. Architecture fonctionnelle

### 2.1 Noyau commun

Les deux univers partagent les référentiels et services transversaux suivants :

1. Clients : identité de contact, historique, consentements, notes internes et demandes.
2. Partenaires : identité, type, coordonnées, statut, compétences/capacités, documents de vérification, tarifs, disponibilité, performance.
3. Acquisition : source de chaque demande, apporteur éventuel, campagne ou code de recommandation.
4. Finance : paiements reçus, dépenses, coûts directs, commissions dues, remboursements, rapprochements.
5. Qualité et confiance : événements horodatés, preuves de livraison, validation client, incidents, réclamations et résolution.
6. Notifications : accusés de réception, alertes internes, changements d'étape et relances contrôlées.
7. Pilotage : volumes, conversion, délai, taux de réussite, marge contributive et réachat.

### 2.2 Flux Fika Services

Demande reçue → qualification → faisabilité et disponibilité vérifiées → devis → acceptation → acompte ou paiement selon conditions → affectation d'un professionnel → acceptation de mission → exécution → contrôle Fika → validation client → solde éventuel → clôture et retour qualité.

Règles :
- Aucune mission n'est promise avant vérification de la capacité, du périmètre, du prix et du délai.
- Le prestataire accepte explicitement la mission, le tarif, les livrables et la date avant le démarrage.
- Les coordonnées du client et ses fichiers ne sont partagés qu'avec les personnes qui en ont besoin pour la mission.
- Fika reste l'interlocuteur client. Le prestataire ne peut pas modifier le prix ou le périmètre avec le client sans accord Fika.
- Tout changement de périmètre fait l'objet d'un avenant/devis accepté.
- Les paiements du client destinés à financer le prestataire sont reçus avant que Fika ne s'engage à avancer les fonds. Les fonds confiés au prestataire sont libérés selon des jalons vérifiables convenus par écrit.
- Les travaux sont contrôlés sur une checklist propre à la prestation ; une correction n'est demandée que si elle relève du brief convenu.
- Une prestation physique nécessite une vérification adaptée au risque : appel, références, test pratique, visite ou contrôle d'identité. Le niveau de vérification affiché ne doit jamais dépasser les preuves réellement collectées.

Statuts recommandés :
NEW → QUALIFYING → QUOTED → AWAITING_CONFIRMATION → PAID → ASSIGNED → IN_PROGRESS → QUALITY_CHECK → READY → DELIVERED → COMPLETED.
États de sortie/exception : CANCELLED, DISPUTED. Une mission peut être mise en pause si un prérequis manque.

### 2.3 Flux Fika Market

Intention/commande → vérification produit et disponibilité fournisseur → calcul du coût rendu estimé → devis/confirmation client → paiement ou acompte → regroupement dans un lot d'approvisionnement si pertinent → achat fournisseur → transport et suivi → réception → inspection → calcul du coût rendu réel → préparation → livraison à Ngaoundéré → preuve de livraison → clôture.

Règles :
- Les produits importés restent en précommande tant que Fika ne possède pas un stock local vérifié.
- Le prix, les variantes, le délai estimé, les frais et les conditions d'annulation sont confirmés avant le paiement.
- Une intention d'achat ou une liste d'attente ne constitue pas une commande ferme.
- Les commandes groupées ne sont consolidées qu'avec consentement et conditions explicites ; les délais ne sont pas raccourcis artificiellement.
- Les dépenses partagées d'un lot (fret, douane, transport local) sont affectées avec une méthode documentée et cohérente.
- Les produits reçus sont inspectés avant d'être déclarés disponibles.
- Fika reste vendeur et responsable de la communication client ; les fournisseurs ne sont pas présentés comme vendeurs tiers.

Statuts recommandés :
REQUESTED → SUPPLIER_CHECK → AWAITING_CLIENT → CONFIRMED → PAID/DEPOSIT_PAID → PROCUREMENT → IN_TRANSIT → RECEIVED → INSPECTED → READY → DELIVERING → DELIVERED → COMPLETED.
États d'exception : CANCELLED, DELAYED, REFUND_PENDING, REFUNDED, SUPPLY_FAILED.

## 3. Réseau de partenaires et gouvernance

### 3.1 Types de partenaires

- EXPERT_SERVICE : exécute une prestation Fika Services.
- COURIER : réalise une livraison locale.
- SUPPLIER : approvisionne Fika Market.
- REFERRER : apporte un prospect ou une commande.
- OPERATIONS_ASSISTANT : réalise des tâches administratives déléguées.
- QUALITY_REVIEWER : contrôle un livrable ou une réception, si le volume le justifie.

Un même individu peut avoir plusieurs capacités, mais chaque rôle et chaque rémunération doivent être explicitement séparés.

### 3.2 Dossier partenaire obligatoire

Chaque fiche doit contenir : nom/raison sociale, type, téléphone, zone/pays, spécialité ou capacité, statut, disponibilité datée, tarifs/conditions, moyen de paiement convenu, références, vérifications réalisées, date de dernière vérification, documents utiles avec accès restreint, incidents, missions/commandes, qualité, ponctualité et notes internes.

Statuts : PROSPECT, UNDER_REVIEW, ACTIVE, PAUSED, SUSPENDED, ARCHIVED. Un partenaire suspendu ne peut pas être affecté à une nouvelle mission.

### 3.3 Admission et performance

1. Vérifier l'identité et les coordonnées.
2. Vérifier les références et les compétences adaptées au type de travail.
3. Réaliser une mission test rémunérée et limitée.
4. Signer les conditions de collaboration et de confidentialité adaptées.
5. Commencer par des missions de faible risque.
6. Réévaluer après chaque mission et périodiquement.

Score interne de partenaire, sans l'utiliser comme vérité absolue :
- qualité et conformité : 35 % ;
- respect des délais : 25 % ;
- communication : 15 % ;
- fiabilité/présence : 15 % ;
- gestion des corrections et incidents : 10 %.

Afficher les données brutes en plus du score : nombre de missions, taille d'échantillon, annulations, retards, corrections. Un score basé sur une seule mission ne doit pas être présenté comme fiable.

## 4. Apporteurs d'affaires et distribution locale

Le programme d'apporteurs doit rester distinct du réseau de prestataires.

Parcours : inscription → validation → attribution d'un code/lien → prospect référé → demande qualifiée → commande payée → période de contestation/annulation écoulée → commission approuvée → commission payée.

Règles :
- La commission est définie par univers ou campagne avant le début.
- Elle est calculée sur la base définie au contrat (par défaut : revenu net encaissé attribuable, hors remboursements, frais de livraison refacturés et budgets publicitaires).
- Aucun paiement pour un prospect non qualifié, une commande fictive, auto-référée, annulée ou remboursée.
- La source est enregistrée à la première attribution valable ; les conflits d'attribution sont arbitrés à partir des traces.
- Le client n'est jamais forcé à passer par un apporteur pour commander.
- Le programme ne doit pas rémunérer le simple recrutement d'autres apporteurs ; la commission correspond à une vente réelle.
- Les taux ne sont pas codés en dur : ils sont configurables par campagne et approuvés par le fondateur.

## 5. Modèle de rémunération et protection de la trésorerie

### Services
Prix client = coût prestataire + coûts directs Fika + réserve de risque justifiée + marge Fika. Le devis précise le périmètre et les jalons. La rémunération du prestataire est fixée avant l'affectation ; aucun travail ne commence sans acceptation écrite.

### Market
Marge contributive par commande = encaissements nets conservés − coût rendu réel des produits − coûts directs de livraison/emballage/paiement − commissions attribuables − remboursements et gestes commerciaux. Les dépenses générales sont suivies séparément et ne doivent pas être confondues avec la marge par commande.

### Apporteurs
Commission = taux ou montant convenu × base de commission éligible. Une commission devient « due » après vérification de l'encaissement et de la fin de la période de risque prévue. États : ESTIMATED, APPROVED, PAYABLE, PAID, REVERSED.

Ne jamais :
- payer une commission sur une simple intention ;
- payer un prestataire sur la base d'une capture d'écran non vérifiée ;
- confondre chiffre d'affaires, trésorerie encaissée et bénéfice ;
- utiliser l'acompte d'un client pour financer une autre commande ;
- masquer les frais, délais, risques ou conditions de remboursement.

## 6. Matrice de décision — qui décide quoi ?

| Décision | Fondateur / architecte | Opérations | Partenaire |
|---|---|---|---|
| Offre, prix plancher, règles de commission | Approuve | Propose | Consulté si concerné |
| Admission/suspension partenaire | Approuve les cas sensibles | Vérifie et recommande | Fournit les preuves |
| Qualification demande | Définit les critères | Exécute | Répond sur faisabilité |
| Devis standard dans limites | Définit limites | Prépare/envoie | Confirme son coût |
| Exception de prix, délai ou remboursement | Approuve | Documente | Consulté |
| Affectation mission | Définit règles | Affecte | Accepte/refuse |
| Contrôle qualité | Définit critères | Contrôle | Corrige si nécessaire |
| Publication produit Market | Valide | Prépare la fiche | Fournit les informations |
| Achat/engagement fournisseur | Fixe limites | Prépare | Confirme offre |
| Paiement et rapprochement | Contrôle les exceptions | Enregistre et vérifie selon habilitation | Fournit référence/preuve |

Tant qu'une personne unique exécute plusieurs rôles, les contrôles compensatoires doivent être conservés : justificatifs, journal horodaté et revue régulière des paiements.

## 7. Systèmes logiciels à maintenir ou construire

### Déjà présents dans le dépôt (à ne pas reconstruire)

- CRM clients, demandes et notes.
- Catalogue Services et demandes entrantes.
- Experts et niveaux de vérification.
- Commandes Services, devis, paiements manuels, coûts, tâches, affectations et livraisons.
- Fika Market : fournisseurs, produits, commandes, devis, paiements, remboursements, dépenses, lots d'approvisionnement et livraisons.
- Inbox de brouillons produits avec validation manuelle du fondateur.
- Alertes e-mail et plusieurs vues de pilotage.
- Historiques d'événements et exports.

### À construire après audit de l'existant

P0 — pour démarrer le pilote :
1. Registre unifié des partenaires avec type/capacités, statut, disponibilité, vérifications, tarifs et historique. Réutiliser Expert et MarketSupplier quand cela évite une migration risquée ; ne pas fusionner les tables sans analyse des relations.
2. Registre d'acquisition : apporteur, code, campagne, source, date d'attribution, prospect, commande attribuée et preuve de conversion.
3. Grand livre des commissions : règle/version appliquée, base, montant calculé, état, approbateur, paiement et annulation.
4. Vue « file d'actions » : tâches en retard, demandes sans réponse, commandes bloquées, prestataires à confirmer, paiements à rapprocher et livraisons en attente.
5. Fiches de mission et checklists qualité par famille de service.

P1 — après les premières transactions :
6. Portail partenaire minimal : voir une mission, accepter/refuser, déposer livrable/preuve, signaler blocage ; accès limité à ses seules missions.
7. Relances automatiques configurables avec journal anti-doublon.
8. Analyse de cohorte : source d'acquisition, conversion, réachat, coût d'acquisition et marge contributive.
9. Alertes de seuil : retards, taux de correction, annulations, concentration du chiffre sur un partenaire.

P2 — seulement si le volume le justifie :
10. Paiements prestataires semi-automatisés ou connecteurs locaux, après validation de leur disponibilité, coûts et conformité.
11. Routage intelligent des missions selon compétence, disponibilité, coût, fiabilité et charge.
12. Prévisions d'approvisionnement et regroupement assisté des précommandes.

## 8. Modèle minimal de données pour les nouvelles fonctions

Ne pas ajouter une migration avant d'avoir comparé les modèles existants et les migrations de production.

### Referral / attribution
- ReferralPartner : id, customer/person link si pertinent, code unique, status, commissionPlanId, createdAt.
- ReferralAttribution : id, referralPartnerId, customerId ou leadId, source, campaign, attributedAt, attributionStatus, evidenceNote.
- CommissionPlan : id, name, universe (SERVICES/MARKET/BOTH), basis, rateOrAmount, effectiveFrom, effectiveTo, approvedBy.
- CommissionEntry : id, referralPartnerId, attributionId, orderId ou marketOrderId, basisAmount, amount, status, approvedBy, paidAt, reversalReason.
- CommissionPayment : id, partnerId, amount, method, reference, confirmedAt, createdById.

Une commission doit référencer une seule commande source, jamais deux ; l'unicité d'une attribution payée doit être garantie en base. Les montants sont des entiers FCFA. Les taux et règles sont historisés afin de ne pas recalculer les anciennes ventes avec les nouveaux taux.

### Opérations
- PartnerAvailability : partenaire, début/fin, capacité, statut, dernière confirmation.
- MissionChecklist : service/famille, version, items attendus.
- MissionEvidence : tâche/commande, type de preuve, URL privée, auteur, horodatage.
- OperationalAlert : source, type, priorité, dueAt, status, assignedTo, resolvedAt.

Les données personnelles et documents d'identité sont privés ; ne jamais les placer dans des dépôts publics, logs ou URLs publiques.

## 9. Tableau de bord du fondateur

Afficher séparément Services, Market et consolidé :

- demandes reçues, qualifiées, devisés, converties et abandonnées ;
- commandes payées, en cours, bloquées, livrées et remboursées ;
- encaissements confirmés, paiements en attente, dépenses payées et engagements à venir ;
- marge contributive estimée et réelle, sans la présenter comme bénéfice net ;
- commissions estimées, approuvées, payables et payées ;
- délai médian de réponse, d'affectation et de livraison ;
- taux de réalisation à temps, taux de correction, annulation et réclamation ;
- réachat et recommandations par source ;
- dépendance envers les principaux partenaires et fournisseurs.

Chaque chiffre doit afficher sa période, son univers, son état (estimé/confirmé) et sa définition. Aucune donnée fictive ou valeur par défaut ne doit être présentée comme une performance réelle.

## 10. Pilote de 30 jours à Ngaoundéré

Le pilote valide les deux univers simultanément, mais avec des offres limitées.

### Fika Services
- 3 familles de prestations maximum, sélectionnées selon demandes observées et prestataires réellement vérifiés.
- 2 prestataires qualifiés par famille si possible : titulaire et solution de remplacement.
- 1 fiche mission, 1 grille de coût et 1 checklist qualité par famille.

### Fika Market
- 5 à 10 produits maximum, choisis sur signaux de demande vérifiables.
- Précommande et conditions transparentes ; aucun achat de stock spéculatif.
- Un fournisseur principal et un fournisseur de secours lorsque possible.
- Coût rendu estimé avant devis puis coût réel après réception.

### Distribution
- 3 à 5 apporteurs maximum pour le test.
- Code individuel et attribution contrôlée.
- Commission pilote écrite, payable uniquement sur transaction éligible encaissée.

### Critères de décision à J+30
Ne pas fixer arbitrairement un objectif de volume avant le relevé de référence. Décider de poursuivre, corriger ou arrêter selon :
- demandes qualifiées et ventes réellement encaissées ;
- marge contributive positive après coûts directs ;
- respect des délais annoncés ;
- absence de litige non résolu ;
- taux de conversion et retours clients ;
- capacité à exécuter sans intervention constante du fondateur.

## 11. Cadence de pilotage

- Chaque jour ouvré : file d'actions urgentes (15 minutes maximum par opérateur).
- Chaque semaine : revue des commandes bloquées, partenaires, dépenses et qualité.
- Chaque mois : revue des marges, canaux d'acquisition, commissions, concentration fournisseurs et décisions d'offre.
- Le fondateur intervient sur les règles, exceptions, partenariats stratégiques et allocation des ressources — pas sur chaque relance ou mise à jour de statut.

## 12. Principes non négociables

1. Ngaoundéré uniquement pendant le pilote.
2. Fika demeure le vendeur/interlocuteur client ; les freelances ne sont pas des vendeurs indépendants sur la plateforme.
3. Aucun partenaire n'est présenté comme vérifié sans preuve correspondante.
4. Aucune commande n'est financée par la trésorerie d'une autre.
5. Aucune commission sans transaction éligible vérifiée.
6. Aucun produit Market publié sans validation explicite du fondateur.
7. Aucune prestation promise sans capacité, prix, périmètre et délai confirmés.
8. Toute action financière et tout changement de statut critique sont traçables.
9. Les accès sont accordés selon le besoin réel ; un partenaire ne voit jamais les données des autres.
10. Automatiser uniquement un processus stable, mesuré et compris.

## 13. Ordre de livraison technique recommandé

1. Audit des écrans, routes et modèles existants par rapport à cette architecture.
2. Spécification de la base et règles d'attribution/commissions.
3. Registre partenaire unifié ou adaptateur sans fusion risquée.
4. File d'actions et alertes opérationnelles.
5. Registre de recommandations et commissions, tests d'idempotence et audit.
6. Portail partenaire limité, si les missions pilotes le nécessitent.
7. Tableau de bord consolidé avec définitions vérifiables.

La première livraison de code doit rester une PR isolée, testée, avec migration réversible et sans modifier les règles de publication des produits ou les parcours de paiement existants.
