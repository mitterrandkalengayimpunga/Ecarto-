-- =====================================================================
-- Test des droits : chaque rôle est simulé (role authenticated + jeton),
-- donc la RLS, les triggers et les verrous s'appliquent comme en vrai.
-- Base locale uniquement. Tout est annulé à la fin (rollback).
--
-- Scénario (S1, 15/12/2026 matin) :
--   le chef de S1 ouvre le poste et affecte vendeur1 → P1, vendeur2 → P3 ;
--   les vendeurs saisissent, rendent leur caisse ; le chef clôture ;
--   le chef demande une correction ; la direction la valide.
-- En parallèle, un poste ouvert à S2 (chef_s2, vendeur3).
-- =====================================================================

begin;
\i supabase/tests/_donnees.sql
-- en_tant_que lit auth.users : il doit pouvoir le faire même en tant que vendeur.
alter function test.en_tant_que(text) security definer;

-- ---------------------------------------------------------------------
-- 1. Le chef de S1 ouvre son poste et affecte ses vendeurs
-- ---------------------------------------------------------------------
select test.en_tant_que('chef_s1');
set local role authenticated;

insert into public.postes (id, station_id, date_poste, periode, client_uuid)
values ('10000000-0000-0000-0000-0000000000a1', 'b0000000-0000-0000-0000-000000000001', '2026-12-15', 'matin', gen_random_uuid());
insert into public.affectations (poste_id, pistolet_id, vendeur_id) values
  ('10000000-0000-0000-0000-0000000000a1', 'f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005'),
  ('10000000-0000-0000-0000-0000000000a1', 'f0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000006');
insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid) values
  ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000001', 'ouverture', 100, gen_random_uuid()),
  ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000002', 'ouverture', 100, gen_random_uuid());

select test.egal((select chef_site_id from public.postes where id = '10000000-0000-0000-0000-0000000000a1'),
                 'd0000000-0000-0000-0000-000000000003'::uuid, 'chef : il devient responsable du poste qu''il ouvre');
select test.egal((select litres from public.jauges where poste_id = '10000000-0000-0000-0000-0000000000a1'
                  and cuve_id = 'e0000000-0000-0000-0000-000000000001'), 10000.00::numeric(12,2),
                 'chef : la base calcule les litres de la jauge (100 cm = 10 000 L)');

select test.refuse($$insert into public.affectations (poste_id, pistolet_id, vendeur_id) values
  ('10000000-0000-0000-0000-0000000000a1', 'f0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000007')$$,
  'chef : affecter un vendeur d''une autre station');
select test.refuse($$insert into public.affectations (poste_id, pistolet_id, vendeur_id) values
  ('10000000-0000-0000-0000-0000000000a1', 'f0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000005')$$,
  'chef : affecter un pistolet d''une autre station');
select test.refuse($$insert into public.postes (station_id, date_poste, periode, client_uuid)
  values ('b0000000-0000-0000-0000-000000000002', '2026-12-15', 'soir', gen_random_uuid())$$,
  'chef : ouvrir un poste dans une autre station');

-- Le chef de S2 ouvre son poste.
select test.en_tant_que('chef_s2');
insert into public.postes (id, station_id, date_poste, periode, client_uuid)
values ('10000000-0000-0000-0000-0000000000b1', 'b0000000-0000-0000-0000-000000000002', '2026-12-15', 'matin', gen_random_uuid());
insert into public.affectations (poste_id, pistolet_id, vendeur_id) values
  ('10000000-0000-0000-0000-0000000000b1', 'f0000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000007');

-- ---------------------------------------------------------------------
-- 2. Les vendeurs ouvrent leur service et saisissent
-- ---------------------------------------------------------------------
select test.en_tant_que('vendeur1');
insert into public.services_vendeur (id, poste_id, vendeur_id, client_uuid)
values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-0000000000a1', 'd0000000-0000-0000-0000-000000000005', gen_random_uuid());
insert into public.releves_index (id, service_id, pistolet_id, index_debut, photo_debut, client_uuid)
values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001',
        1000, 'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/p1-debut.jpg', gen_random_uuid());
insert into public.encaissements (id, service_id, moyen, montant, client_uuid)
values ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'especes', 320000, gen_random_uuid());

select test.en_tant_que('vendeur2');
insert into public.services_vendeur (id, poste_id, vendeur_id, client_uuid)
values ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-0000000000a1', 'd0000000-0000-0000-0000-000000000006', gen_random_uuid());
insert into public.releves_index (id, service_id, pistolet_id, index_debut, photo_debut, client_uuid)
values ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000003',
        500, 'p3-debut.jpg', gen_random_uuid());
insert into public.encaissements (id, service_id, moyen, montant, client_uuid)
values ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'mobile_money', 155000, gen_random_uuid());

-- Un envoi en double (même client_uuid) est refusé : le téléphone l'ignore.
select test.refuse($$insert into public.encaissements (service_id, moyen, montant, client_uuid)
  select service_id, moyen, montant, client_uuid from public.encaissements
  where id = '40000000-0000-0000-0000-000000000002'$$, 'vendeur : doublon d''envoi rejeté');

-- ---------------------------------------------------------------------
-- 3. Ce que voit et ne voit pas le VENDEUR
-- ---------------------------------------------------------------------
select test.en_tant_que('vendeur1');

select test.egal((select count(*) from public.stations), 0::bigint, 'vendeur : ne voit aucune station');
select test.egal((select count(*) from public.membres), 1::bigint, 'vendeur : ne voit que sa propre fiche');
select test.egal((select count(*) from public.services_vendeur), 1::bigint, 'vendeur : ne voit que son service');
select test.egal((select count(*) from public.affectations), 1::bigint, 'vendeur : ne voit que son affectation');
select test.egal((select count(*) from public.releves_index), 1::bigint, 'vendeur : ne voit que son relevé');
select test.egal((select count(*) from public.encaissements), 1::bigint, 'vendeur : ne voit que sa caisse');
select test.egal((select array_agg(id::text) from public.pistolets), array['f0000000-0000-0000-0000-000000000001'], 'vendeur : ne voit que son pistolet');
select test.egal((select count(*) from public.cuves), 1::bigint, 'vendeur : ne voit que la cuve de son pistolet');
select test.egal((select count(*) from public.prix_produits where produit <> 'essence'), 0::bigint, 'vendeur : ne voit pas le prix des produits qu''il ne vend pas');
select test.egal((select count(*) from public.prix_produits where produit = 'essence'), 2::bigint, 'vendeur : voit le prix de son produit');
select test.egal((select count(*) from public.jauges), 0::bigint, 'vendeur : ne voit pas les jauges');
select test.egal((select count(*) from public.livraisons), 0::bigint, 'vendeur : ne voit pas les livraisons');
select test.egal((select count(*) from public.corrections), 0::bigint, 'vendeur : ne voit pas les corrections');
select test.egal((select count(*) from public.journal_audit), 0::bigint, 'vendeur : ne voit pas le journal');
select test.egal((select count(*) from public.postes), 1::bigint, 'vendeur : ne voit que son poste');
select test.egal((select count(*) from public.ecarts_vendeurs), 1::bigint, 'vendeur : ne voit que sa ligne d''écart');

select test.refuse($$insert into public.releves_index (service_id, pistolet_id, index_debut, client_uuid)
  values ('20000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000003', 500, gen_random_uuid())$$,
  'vendeur : saisir dans le service d''un autre vendeur');
select test.egal(test.lignes($$update public.encaissements set montant = 0 where id = '40000000-0000-0000-0000-000000000002'$$),
                 0::bigint, 'vendeur : modifier la caisse d''un autre vendeur (aucune ligne touchée)');
select test.refuse($$insert into public.releves_index (service_id, pistolet_id, index_debut, client_uuid)
  values ('20000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002', 0, gen_random_uuid())$$,
  'vendeur : saisir un pistolet qui ne lui est pas affecté');
select test.refuse($$update public.releves_index set remise_zero = true where id = '30000000-0000-0000-0000-000000000001'$$,
  'vendeur : signaler lui-même une remise à zéro');
select test.refuse($$insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid)
  values ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000001', 'fermeture', 99, gen_random_uuid())$$,
  'vendeur : saisir une jauge');
select test.refuse($$insert into public.stations (entreprise_id, nom) values ('a0000000-0000-0000-0000-000000000001', 'Pirate')$$,
  'vendeur : créer une station');
select test.refuse($$update public.services_vendeur set statut = 'caisse_rendue' where id = '20000000-0000-0000-0000-000000000001'$$,
  'vendeur : rendre une caisse incomplète (index de fin et photo manquants)');

-- Il termine, rend sa caisse : plus rien ne bouge pour lui.
update public.releves_index set index_fin = 1100, photo_fin = 'p1-fin.jpg'
where id = '30000000-0000-0000-0000-000000000001';
update public.services_vendeur set statut = 'caisse_rendue' where id = '20000000-0000-0000-0000-000000000001';
select test.egal((select ecart_caisse from public.ecarts_vendeurs), 0::bigint, 'vendeur : voit son récapitulatif (écart 0 F)');
select test.refuse($$update public.encaissements set montant = 1 where id = '40000000-0000-0000-0000-000000000001'$$,
  'vendeur : modifier sa caisse après l''avoir rendue');
select test.refuse($$insert into public.encaissements (service_id, moyen, montant, client_uuid)
  values ('20000000-0000-0000-0000-000000000001', 'especes', 5000, gen_random_uuid())$$,
  'vendeur : ajouter un encaissement après la remise');
select test.egal(test.lignes($$update public.services_vendeur set statut = 'en_cours' where id = '20000000-0000-0000-0000-000000000001'$$),
                 0::bigint, 'vendeur : rouvrir sa caisse rendue (aucune ligne touchée)');

-- ---------------------------------------------------------------------
-- 4. Ce que voit et ne voit pas le CHEF DE SITE
-- ---------------------------------------------------------------------
select test.en_tant_que('chef_s1');

select test.egal((select count(*) from public.stations), 1::bigint, 'chef : ne voit que sa station');
select test.egal((select count(*) from public.membres), 3::bigint, 'chef : se voit, lui et ses 2 vendeurs');
select test.egal((select count(*) from public.postes), 1::bigint, 'chef : ne voit pas le poste de S2');
select test.egal((select count(*) from public.services_vendeur), 2::bigint, 'chef : voit les services de ses vendeurs');
select test.egal((select count(*) from public.encaissements), 2::bigint, 'chef : voit les caisses de ses vendeurs');
select test.egal((select count(*) from public.journal_audit), 0::bigint, 'chef : ne voit pas le journal');
select test.egal((select count(*) from public.ecarts_postes), 1::bigint, 'chef : voit l''écart de sa station seulement');

select test.refuse($$update public.releves_index set index_fin = 560 where id = '30000000-0000-0000-0000-000000000002'$$,
  'chef : modifier le relevé d''un vendeur');
select test.egal(test.lignes($$update public.encaissements set montant = 0 where id = '40000000-0000-0000-0000-000000000002'$$),
                 0::bigint, 'chef : modifier la caisse d''un vendeur (aucune ligne touchée)');
select test.refuse($$insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid)
  values ('10000000-0000-0000-0000-0000000000b1', 'e0000000-0000-0000-0000-000000000003', 'ouverture', 50, gen_random_uuid())$$,
  'chef : saisir une jauge dans une autre station');
select test.refuse($$insert into public.cuves (station_id, produit, capacite_litres)
  values ('b0000000-0000-0000-0000-000000000001', 'essence', 1000)$$, 'chef : créer une cuve (réglage de la direction)');
select test.egal(test.lignes($$update public.prix_produits set prix_litre = 1$$), 0::bigint, 'chef : changer un prix (aucune ligne touchée)');
select test.refuse($$insert into public.membres (entreprise_id, user_id, role, matricule, nom_complet, station_id)
  values ('a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000009', 'vendeur', 'X', 'X', 'b0000000-0000-0000-0000-000000000001')$$,
  'chef : créer un compte');

-- Il peut signaler une remise à zéro (et seulement cela).
select test.egal(test.lignes($$update public.releves_index set remise_zero = true where id = '30000000-0000-0000-0000-000000000002'$$),
                 1::bigint, 'chef : signaler une remise à zéro');
update public.releves_index set remise_zero = false where id = '30000000-0000-0000-0000-000000000002';

-- Clôture impossible tant qu'une caisse n'est pas rendue.
select test.refuse($$update public.postes set statut = 'cloture' where id = '10000000-0000-0000-0000-0000000000a1'$$,
  'chef : clôturer avec une caisse non rendue');

select test.en_tant_que('vendeur2');
update public.releves_index set index_fin = 550, photo_fin = 'p3-fin.jpg' where id = '30000000-0000-0000-0000-000000000002';
update public.services_vendeur set statut = 'caisse_rendue' where id = '20000000-0000-0000-0000-000000000002';

select test.en_tant_que('chef_s1');
select test.refuse($$update public.postes set statut = 'cloture' where id = '10000000-0000-0000-0000-0000000000a1'$$,
  'chef : clôturer sans les jauges de fermeture');
insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid) values
  ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000001', 'fermeture', 99, gen_random_uuid()),
  ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000002', 'fermeture', 99.5, gen_random_uuid());
update public.postes set statut = 'cloture', observation = 'RAS' where id = '10000000-0000-0000-0000-0000000000a1';
select test.egal((select statut::text from public.postes where id = '10000000-0000-0000-0000-0000000000a1'), 'cloture', 'chef : clôture le poste complet');
select test.refuse($$update public.postes set observation = 'modifiée' where id = '10000000-0000-0000-0000-0000000000a1'$$,
  'chef : modifier un poste clôturé');

-- Il demande une correction : le vendeur 2 a en fait encaissé 150 000 F.
insert into public.corrections (id, poste_id, table_cible, ligne_id, nouvelle_valeur, raison)
values ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-0000000000a1', 'encaissements',
        '40000000-0000-0000-0000-000000000002', '{"montant": 150000}', 'Erreur de saisie, reçu mobile money vérifié');
select test.egal((select ancienne_valeur from public.corrections where id = '50000000-0000-0000-0000-000000000001'),
                 '{"montant": 155000}'::jsonb, 'chef : la base relève elle-même l''ancienne valeur');
select test.refuse($$insert into public.corrections (poste_id, table_cible, ligne_id, nouvelle_valeur, raison)
  values ('10000000-0000-0000-0000-0000000000a1', 'encaissements', '40000000-0000-0000-0000-000000000002', '{"service_id": "x"}', 'pirate')$$,
  'chef : corriger un champ hors liste');
select test.egal(test.lignes($$update public.corrections set statut = 'validee' where id = '50000000-0000-0000-0000-000000000001'$$),
                 0::bigint, 'chef : valider sa propre demande (aucune ligne touchée)');

-- ---------------------------------------------------------------------
-- 5. La DIRECTION voit tout son entreprise, et seulement elle
-- ---------------------------------------------------------------------
select test.en_tant_que('compta_a');

select test.egal((select count(*) from public.stations), 2::bigint, 'direction : voit ses 2 stations, pas celle de B');
select test.egal((select count(*) from public.membres), 7::bigint, 'direction : voit ses 7 membres, pas ceux de B');
select test.egal((select count(*) from public.postes), 2::bigint, 'direction : voit les postes de S1 et S2');
select test.egal((select count(*) > 0 from public.journal_audit), true, 'direction : lit le journal');
select test.egal((select count(*) from public.journal_audit where entreprise_id <> 'a0000000-0000-0000-0000-000000000001'), 0::bigint, 'direction : aucune ligne de journal de B');
select test.egal((select count(*) from public.journal_audit where action = 'remise_caisse'), 2::bigint, 'journal : 2 remises de caisse tracées');
select test.egal((select count(*) from public.journal_audit where action = 'cloture_poste'), 1::bigint, 'journal : la clôture est tracée');

-- Même la direction ne modifie pas un poste clôturé.
select test.refuse($$update public.postes set observation = 'x' where id = '10000000-0000-0000-0000-0000000000a1'$$,
  'direction : modifier un poste clôturé');
select test.refuse($$update public.encaissements set montant = 1 where id = '40000000-0000-0000-0000-000000000002'$$,
  'direction : modifier une caisse d''un poste clôturé');
select test.refuse($$insert into public.livraisons (poste_id, cuve_id, litres, numero_bon, client_uuid)
  values ('10000000-0000-0000-0000-0000000000a1', 'e0000000-0000-0000-0000-000000000001', 10, 'X', gen_random_uuid())$$,
  'direction : ajouter une livraison à un poste clôturé');
select test.egal(test.lignes($$delete from public.postes where id = '10000000-0000-0000-0000-0000000000a1'$$),
                 0::bigint, 'direction : supprimer un poste clôturé (aucune ligne touchée)');

-- Le journal ne se modifie ni ne s'efface.
select test.refuse($$update public.journal_audit set action = 'x'$$, 'direction : modifier le journal');
select test.refuse($$delete from public.journal_audit$$, 'direction : effacer le journal');
select test.refuse($$insert into public.journal_audit (action, table_cible) values ('faux', 'x')$$, 'direction : écrire une fausse ligne de journal');

-- Un membre ne se supprime pas : il se désactive.
select test.egal(test.lignes($$delete from public.membres where id = 'd0000000-0000-0000-0000-000000000007'$$),
                 0::bigint, 'direction : supprimer un membre (aucune ligne touchée)');
-- Aucune ligne ne pointe vers une autre entreprise.
select test.refuse($$insert into public.cuves (station_id, produit, capacite_litres)
  values ('b0000000-0000-0000-0000-000000000003', 'essence', 1000)$$, 'direction : créer une cuve chez l''entreprise B');
select test.refuse($$insert into public.membres (entreprise_id, user_id, role, matricule, nom_complet, station_id)
  values ('a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000009', 'vendeur', 'A-X', 'X', 'b0000000-0000-0000-0000-000000000003')$$,
  'direction : rattacher un vendeur à une station de B');

-- La direction valide la correction : la base l'applique malgré la clôture, et la trace.
update public.corrections set statut = 'validee' where id = '50000000-0000-0000-0000-000000000001';
select test.egal((select montant from public.encaissements where id = '40000000-0000-0000-0000-000000000002'), 150000::bigint,
                 'direction : la correction validée est appliquée');
select test.egal((select validee_par from public.corrections where id = '50000000-0000-0000-0000-000000000001'),
                 'd0000000-0000-0000-0000-000000000002'::uuid, 'direction : le valideur est enregistré');
select test.egal((select count(*) from public.journal_audit where action = 'correction_appliquee'), 1::bigint, 'journal : la correction appliquée est tracée');
select test.egal((select count(*) from public.journal_audit where action = 'validation_correction'), 1::bigint, 'journal : la validation est tracée');
select test.egal((select ecart_caisse from public.ecarts_vendeurs where service_id = '20000000-0000-0000-0000-000000000002'), 5000::bigint,
                 'direction : l''écart du vendeur 2 devient 5 000 F');
select test.refuse($$update public.corrections set statut = 'refusee' where id = '50000000-0000-0000-0000-000000000001'$$,
  'direction : revenir sur une correction déjà traitée');

-- Désactiver un vendeur : il ne voit plus rien.
update public.membres set actif = false where id = 'd0000000-0000-0000-0000-000000000007';
select test.en_tant_que('vendeur3');
select test.egal((select count(*) from public.postes) + (select count(*) from public.pistolets), 0::bigint, 'vendeur désactivé : ne voit plus rien');

-- ---------------------------------------------------------------------
-- 6. Une autre entreprise ne voit rien de A
-- ---------------------------------------------------------------------
select test.en_tant_que('dg_b');
select test.egal((select count(*) from public.stations), 1::bigint, 'entreprise B : ne voit que sa station');
select test.egal((select count(*) from public.postes) + (select count(*) from public.encaissements)
               + (select count(*) from public.ecarts_postes), 0::bigint, 'entreprise B : ne voit rien de A');
select test.egal((select count(*) from public.journal_audit where entreprise_id = 'a0000000-0000-0000-0000-000000000001'), 0::bigint, 'entreprise B : ne lit pas le journal de A');
select test.refuse($$update public.membres set actif = false where id = 'd0000000-0000-0000-0000-000000000008'$$,
  'entreprise B : désactiver le dernier membre de la direction');

-- ---------------------------------------------------------------------
-- 7. Les photos
-- ---------------------------------------------------------------------
select test.en_tant_que('vendeur1');
insert into storage.objects (bucket_id, name)
values ('photos', 'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/10000000-0000-0000-0000-0000000000a1/p1.jpg');
select test.refuse($$insert into storage.objects (bucket_id, name)
  values ('photos', 'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000002/x/p.jpg')$$,
  'photos : un vendeur dépose dans une autre station');
select test.refuse($$insert into storage.objects (bucket_id, name)
  values ('photos', 'a0000000-0000-0000-0000-000000000002/b0000000-0000-0000-0000-000000000003/x/p.jpg')$$,
  'photos : un vendeur dépose chez une autre entreprise');
select test.egal((select count(*) from storage.objects), 1::bigint, 'photos : le vendeur voit sa photo');
select test.egal(test.lignes($$delete from storage.objects$$), 0::bigint, 'photos : personne ne supprime une photo');

select test.en_tant_que('vendeur2');
select test.egal((select count(*) from storage.objects), 0::bigint, 'photos : un autre vendeur ne la voit pas');
select test.en_tant_que('chef_s1');
select test.egal((select count(*) from storage.objects), 1::bigint, 'photos : le chef de la station la voit');
select test.en_tant_que('chef_s2');
select test.egal((select count(*) from storage.objects), 0::bigint, 'photos : le chef d''une autre station ne la voit pas');
select test.en_tant_que('dg_a');
select test.egal((select count(*) from storage.objects), 1::bigint, 'photos : la direction la voit');
select test.en_tant_que('dg_b');
select test.egal((select count(*) from storage.objects), 0::bigint, 'photos : une autre entreprise ne la voit pas');

-- ---------------------------------------------------------------------
-- 8. Un visiteur non connecté ne lit rien
-- ---------------------------------------------------------------------
reset role;
set local role anon;
select test.refuse($$select * from public.stations$$, 'visiteur : lire les stations');
select test.refuse($$select * from public.ecarts_postes$$, 'visiteur : lire les écarts');

-- ---------------------------------------------------------------------
-- 9. Même la clé secrète du serveur (service_role, qui passe la RLS)
--    ne supprime pas un membre et n'efface pas le journal.
-- ---------------------------------------------------------------------
reset role;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;
grant delete, update on public.membres, public.journal_audit to service_role;
set local role service_role;
select test.refuse($$delete from public.membres where id = 'd0000000-0000-0000-0000-000000000007'$$, 'serveur : supprimer un membre');
select test.refuse($$delete from public.journal_audit$$, 'serveur : effacer le journal');
select test.refuse($$update public.postes set observation = 'x' where id = '10000000-0000-0000-0000-0000000000a1'$$,
  'serveur : modifier un poste clôturé');

\echo 'droits.sql : tous les cas passent.'
rollback;
