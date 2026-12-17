# Ecarto · Les prompts

Trois prompts, dans l'ordre. Ils suivent la méthode du live 2 (cahier des charges, puis Claude Code avec Supabase et Vercel). Règle à chaque prompt : aucune clé dans la conversation.

Les droits d'accès, à garder en tête dans chaque prompt :
- **Terrain** : le vendeur et le chef de site n'ont accès qu'à leur interface (le vendeur à ses propres saisies, le chef de site à sa station).
- **Direction** : le comptable, le directeur financier et le directeur général ont autorité sur l'ensemble de l'application.

---

## Prompt 1 · Préparer les 17 conversations (avant de construire)

> À lancer dans un Projet sur claude.ai, avec cahier-des-charges.md dans les connaissances du projet.

```
Tu es un consultant qui a passé dix ans dans la distribution de produits pétroliers en Afrique centrale, et qui connaît la méthode The Mom Test.

Lis cahier-des-charges.md (sections 4 et 10).

Je vais rencontrer 17 personnes à Kinshasa, dans des entreprises qui exploitent de 2 à 10 stations : des directeurs généraux, des directeurs financiers, des comptables, des chefs de site et quelques vendeurs.

1. Écris-moi trois guides d'entretien de 20 minutes, un par groupe : la direction (DG, directeur financier, comptable), les chefs de site, les vendeurs. 8 questions au maximum par guide, sur leur façon de travailler aujourd'hui, ce que l'entreprise a déjà perdu, ce qu'elle a déjà payé pour s'en protéger, et qui décide d'un achat. Aucune question ne doit parler de mon application.
2. Pour les vendeurs et les chefs de site, ajoute deux questions qui me disent s'ils contourneraient un outil de contrôle, et ce qui les ferait l'accepter.
3. Pour chaque question, dis quelle question ouverte du cahier des charges elle vérifie.
4. Écris le message WhatsApp de 60 mots au maximum pour demander ce rendez-vous à un directeur recommandé par un ami (recommandation, douleur, demande de 20 minutes un jour précis).
5. Donne-moi un tableau de notes à remplir après chaque conversation : le rôle de la personne, la perte chiffrée par elle-même, ce que l'entreprise paie déjà, l'outil actuel, le décideur, la phrase exacte qu'elle a dite, et « accepterait un pilote payant : oui / non / peut-être ».

N'invente aucun chiffre du secteur. Si tu proposes un ordre de grandeur, écris « hypothèse ».
```

---

## Prompt 2 · Coller le cahier des charges et nommer le produit (prompt 2.3 adapté)

> Dans Claude Code, une fois le kit ouvert et Supabase branché (prompts 2.1 et 2.2 du live).

```
Crée le fichier docs/cahier-des-charges.md et colles-y exactement le texte ci-dessous, sans rien changer.

Ensuite, d'après ce cahier des charges, propose-moi les nouvelles valeurs de src/config/site.ts : nom (Ecarto, provisoire), slogan, description, pays (RDC), devise (CDF), et les deux plans : « Station » à 40 $ par station et par mois, « Réseau » à 60 $ par station et par mois. Les prix sont une hypothèse à tester : garde ceux du cahier des charges.

Montre-moi la proposition et attends mon accord avant de modifier le fichier.

[colle ici le contenu de cahier-des-charges.md]
```

---

## Prompt 3 · Les tables, les rôles et le videur (prompt 2.4 adapté)

> Le prompt principal. Il remplace la version Loyo. Ecarto demande plus que la règle « une ligne = un utilisateur » de l'exemple Stoki : cinq rôles travaillent dans la même entreprise, avec deux niveaux d'accès. C'est dit à voix haute dans le prompt.

```
Lis CLAUDE.md, puis docs/cahier-des-charges.md (sections 4, 5, 6 et 7).

Mon produit : Ecarto, le détecteur d'écarts des stations-service. Il compare à chaque poste les index des pompes, la jauge des cuves et la caisse de chaque vendeur.
Ce soir : la base, les rôles, le videur et une première liste. Pas encore le design ni le mode hors connexion.

ATTENTION, une différence avec l'exemple Stoki : ici, un compte n'est pas une entreprise. Une entreprise a plusieurs membres, avec cinq rôles et deux niveaux d'accès :
- le TERRAIN n'a accès qu'à son interface :
  - 'vendeur' : seulement ses propres services, relevés d'index, encaissements et photos, et les pistolets qui lui sont affectés pour le poste ouvert ;
  - 'chef_site' : seulement sa station (postes, affectations, cuves, jauges, livraisons, services et caisses de ses vendeurs) ;
- la DIRECTION a autorité sur l'ensemble de l'application :
  - 'comptable', 'directeur_financier', 'directeur_general' : mêmes droits, sur toute l'entreprise, y compris réglages, utilisateurs, corrections et journal d'audit.
La RLS se décide donc par le rôle dans l'entreprise, pas par user_id = auth.uid().

Tables (noms en français, sans reprendre profils, produits, abonnements, paiements) :
- entreprises : nom, devise (défaut 'CDF'), fuseau (défaut 'Africa/Kinshasa').
- stations : entreprise_id, nom, ville, adresse.
- membres : entreprise_id, user_id, role (les 5 rôles ci-dessus), matricule, station_id (obligatoire pour vendeur et chef_site, vide pour la direction), actif (booléen).
- cuves : station_id, produit ('essence', 'gasoil', 'petrole'), capacite_litres, bareme (jsonb : liste de {cm, litres}).
- pistolets : station_id, cuve_id, numero, dernier_index.
- prix_produits : entreprise_id, produit, prix_litre (entier), depuis (date).
- postes : station_id, chef_site_id, date_poste, periode ('matin', 'soir', 'nuit'), statut ('ouvert', 'cloture'), observation, client_uuid (unique), saisi_le (heure du téléphone), recu_le (heure du serveur, défaut now()).
- affectations : poste_id, pistolet_id, vendeur_id.
- services_vendeur : poste_id, vendeur_id, statut ('en_cours', 'caisse_rendue'), client_uuid (unique).
- releves_index : service_id, pistolet_id, index_debut, index_fin, photo_debut, photo_fin, client_uuid (unique).
- jauges : poste_id, cuve_id, moment ('ouverture', 'fermeture'), mesure_cm, litres, client_uuid (unique).
- livraisons : poste_id, cuve_id, litres, numero_bon, photo_bon, client_uuid (unique).
- encaissements : service_id, moyen ('especes', 'mobile_money', 'carte', 'bon_credit'), montant (entier), client_uuid (unique).
- corrections : poste_id, table_cible, ligne_id, ancienne_valeur (jsonb), nouvelle_valeur (jsonb), raison, demandee_par, validee_par, statut ('en_attente', 'validee', 'refusee').
- journal_audit : entreprise_id, user_id, action, table_cible, ligne_id, details (jsonb), cree_le.

Règles :
1. Fonctions SQL security definer, commentées, avec search_path fixé : mon_role(entreprise_id), est_direction(entreprise_id), ma_station(entreprise_id), est_mon_service(service_id). Seuls les membres actifs comptent.
2. RLS activée sur CHAQUE table, avec 4 policies (select, insert, update, delete) et with check sur insert et update :
   - direction : tout dans son entreprise ;
   - chef_site : lecture et écriture sur sa station seulement ; lecture seule sur stations, cuves, pistolets et prix de sa station ; aucun accès à membres (sauf les vendeurs de sa station, en lecture), corrections des autres stations, journal_audit ;
   - vendeur : lecture de ses affectations du poste ouvert et des pistolets correspondants ; lecture et écriture de ses propres services, relevés et encaissements tant que son service est 'en_cours' ; rien d'autre ;
   - membres, prix_produits, cuves, pistolets, stations, corrections (validation) : écriture réservée à la direction.
3. Une ligne ne peut jamais pointer vers une ligne d'une autre entreprise, ni un vendeur vers un pistolet d'une autre station. Vérifie-le par des triggers.
4. Verrous, par triggers dans la base :
   - un service 'caisse_rendue' ne se modifie plus par le vendeur ;
   - un poste 'cloture' ne se modifie plus par PERSONNE, direction comprise : ni le poste, ni ses affectations, services, relevés, jauges, livraisons, encaissements. Une erreur passe par corrections, et seule la direction peut valider une correction, qui s'applique alors par une fonction tracée.
5. journal_audit : rempli par trigger à chaque insert, update, clôture, remise de caisse et validation de correction. Aucune policy update ni delete, pour personne.
6. Un membre n'est jamais supprimé : on le désactive (actif = false).
7. Montants en entiers. Litres en numeric(12,2).
8. Les écarts ne se stockent pas : crée deux vues (security_invoker = true) :
   - ecarts_vendeurs : par service, litres vendus, argent attendu (prix valable à la date du poste), encaissé, écart ;
   - ecarts_postes : par poste, litres vendus par les index, litres sortis des cuves, écart cuve, argent attendu, encaissé, écart caisse.
   La RLS des tables sous-jacentes s'applique : un vendeur ne voit que sa ligne, un chef de site que sa station.
9. Un espace de stockage privé « photos », rangé par entreprise_id/station_id/, avec des policies : le vendeur n'ouvre que ses photos, le chef de site celles de sa station, la direction toutes.

Ce que tu fais :
1. Montre-moi les tables, leurs colonnes, les fonctions, les policies par rôle (un tableau rôle × table : lire / écrire / rien), les triggers et les vues. Attends mon accord.
2. Crée une NOUVELLE migration supabase/migrations/0002_ecarto.sql, commentée en français. Ne modifie pas 0001_init.sql.
3. Écris supabase/tests/ecarts.sql : 3 cas calculés à la main (un poste juste, un poste avec 40 litres manquants en cuve, un vendeur avec 25 000 CDF manquants en caisse) et le résultat attendu des vues.
4. Écris supabase/tests/droits.sql : pour chaque rôle, simule l'utilisateur et vérifie ce qu'il voit. Un vendeur ne voit ni un autre vendeur ni une autre station ; un chef de site ne voit pas une autre station ; la direction voit tout ; personne ne modifie un poste clôturé ni le journal d'audit.
5. Mets à jour src/lib/types.ts.
6. Dans le tableau de bord, remplace la liste des produits par la liste des stations (voir, ajouter, supprimer), visible seulement pour la direction. Un vendeur ou un chef de site qui ouvre cette page voit « Accès réservé à la direction ». Garde le design actuel.
7. Lance npm run verifier, corrige, et écris la migration 0002 sans l'appliquer : je veux la relire d'abord.
```

Ce qu'il faut relire dans le plan avant de dire oui :
- une nouvelle migration 0002, rien dans 0001 ;
- la RLS sur chaque table, 4 policies, with check sur insert et update ;
- le tableau rôle × table : le vendeur ne voit que lui, le chef de site que sa station, la direction tout ;
- un poste clôturé ne se modifie plus, même par la direction ;
- le journal d'audit ne s'efface pas ;
- aucune clé dans le code.

Si le tableau rôle × table montre un accès en trop, réponse type :
```
Non. Un [vendeur / chef de site] n'a accès qu'à son interface, comme dit la section 4 du cahier des charges. Corrige la policy de [table] avant d'écrire.
```

---

## Prompt 4 · Les comptes des vendeurs (après la migration appliquée)

```
Lis docs/cahier-des-charges.md (sections 4 et 7).

Les vendeurs n'ont pas d'adresse e-mail. Je veux qu'ils se connectent avec leur matricule et un code personnel à 6 chiffres.

1. Propose-moi la méthode la plus sûre avec Supabase Auth, et ses limites. Attends mon accord.
2. Crée l'écran « Utilisateurs », réservé à la direction : créer un vendeur ou un chef de site (nom, matricule, station, code provisoire), le désactiver, le changer de station.
3. La création se fait par une fonction serveur. La clé secrète (service role) reste côté serveur, dans les variables d'environnement, jamais dans le navigateur ni dans le code. Ne m'affiche jamais une clé.
4. Après connexion, chaque rôle arrive sur SON interface : vendeur → « Mon service », chef de site → « Ma station aujourd'hui », direction → « Tableau général ». Un rôle qui tape l'adresse d'une autre interface est renvoyé vers la sienne.
5. Lance npm run verifier et montre-moi le résultat.
```

---

## Pour plus tard (après le pilote vendu)

- **Les écrans du terrain hors connexion** : PWA, file d'attente IndexedDB, photos compressées à environ 200 Ko sur le téléphone, envoi par upsert sur client_uuid (un doublon est ignoré), écran « saisies en attente de réseau ». Si les stations n'ont qu'un téléphone partagé : un changement de vendeur en deux touches.
- **Le rapport du soir** : page en lecture seule, lien wa.me pré-rempli, export Excel.
- **v1.1** : envoi automatique du rapport à heure fixe (tâche planifiée Vercel).
- **Offre Réseau** : zones et chefs de département.
