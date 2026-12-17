-- =====================================================================
-- Agents comptables et suivi des stations (migrations 0005 et 0006).
-- L'agent comptable ne suit que les stations auxquelles la direction
-- l'a affecté, en lecture seule. Base locale uniquement, tout est annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;

-- Deux agents comptables de l'entreprise A, sans station propre.
insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000010', 'agent1@test.cd'),
  ('c0000000-0000-0000-0000-000000000011', 'agent2@test.cd');
insert into public.membres (id, entreprise_id, user_id, role, matricule, nom_complet, station_id) values
  ('d0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000010', 'agent_comptable', 'A-AG1', 'Agent 1', null),
  ('d0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000011', 'agent_comptable', 'A-AG2', 'Agent 2', null);

-- Un poste à S1 et un à S2, ouverts par leurs chefs, avec une photo chacun.
set local role authenticated;
select test.en_tant_que('chef_s1');
insert into public.postes (id, station_id, date_poste, periode, client_uuid)
values ('20000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', '2026-12-17', 'matin', gen_random_uuid());
insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid) values
  ('20000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'ouverture', 100, gen_random_uuid());
select test.en_tant_que('chef_s2');
insert into public.postes (id, station_id, date_poste, periode, client_uuid)
values ('20000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', '2026-12-17', 'matin', gen_random_uuid());
reset role;
insert into storage.objects (bucket_id, name, owner_id) values
  ('photos', 'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000001/x.jpg', 'c0000000-0000-0000-0000-000000000003'),
  ('photos', 'a0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000002/y.jpg', 'c0000000-0000-0000-0000-000000000004');
set local role authenticated;

-- ---- Rôle et cohérence ----------------------------------------------
select test.en_tant_que('dg_a');
select test.refuse($$insert into public.membres (entreprise_id, user_id, role, matricule, nom_complet, station_id)
  values ('a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000009', 'agent_comptable', 'A-AGX', 'X',
          'b0000000-0000-0000-0000-000000000001')$$,
  'direction : un agent comptable n''a pas de station propre');

-- ---- La direction affecte les agents ---------------------------------
insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000010', 'b0000000-0000-0000-0000-000000000001');
select test.egal((select entreprise_id from public.stations_suivies
                  where membre_id = 'd0000000-0000-0000-0000-000000000010'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'direction : l''entreprise vient de la station');
select test.refuse($$insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002')$$,
  'direction : seul un agent comptable suit une station');
select test.refuse($$insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000010', 'b0000000-0000-0000-0000-000000000003')$$,
  'direction : pas de station d''une autre entreprise');
select test.refuse($$insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000010', 'b0000000-0000-0000-0000-000000000001')$$,
  'direction : pas deux fois la même station');
select test.egal((select count(*) from public.journal_audit where table_cible = 'stations_suivies'),
  1::bigint, 'journal : l''affectation est tracée');

select test.en_tant_que('dg_b');
select test.refuse($$insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000011', 'b0000000-0000-0000-0000-000000000002')$$,
  'autre entreprise : n''affecte pas les agents de A');

-- ---- L'agent 1 voit S1, et seulement S1 ------------------------------
select test.en_tant_que('agent1');
select test.egal((select count(*) from public.stations), 1::bigint, 'agent : voit sa seule station');
select test.egal((select nom from public.stations), 'S1 Gombe', 'agent : c''est S1');
select test.egal((select count(*) from public.postes), 1::bigint, 'agent : voit les postes de S1 seulement');
select test.egal((select count(*) from public.jauges), 1::bigint, 'agent : voit les jauges de S1');
select test.egal((select count(*) from public.cuves), 2::bigint, 'agent : voit les cuves de S1');
select test.egal((select count(*) from public.pistolets), 3::bigint, 'agent : voit les pistolets de S1');
select test.egal((select count(*) from public.prix_produits), 3::bigint, 'agent : lit les prix de l''entreprise');
select test.egal((select count(*) from public.membres where station_id is not null), 3::bigint,
  'agent : voit le chef et les vendeurs de S1');
select test.egal((select count(*) from public.membres where station_id is null), 1::bigint,
  'agent : ne voit pas la direction, seulement lui-même');
select test.egal((select count(*) from public.stations_suivies), 1::bigint, 'agent : voit ses affectations');
select test.egal((select count(*) from public.journal_audit), 0::bigint, 'agent : ne lit pas le journal');
select test.egal((select count(*) from public.rapports_envoyes), 0::bigint, 'agent : ne lit pas les envois de rapports');
select test.egal((select count(*) from storage.objects), 1::bigint, 'agent : voit les photos de S1 seulement');
select test.egal((select count(*) from public.ecarts_postes), 1::bigint, 'agent : les écarts suivent ses stations');

-- ---- … en lecture seule ----------------------------------------------
select test.egal(test.lignes($$update public.postes set observation = 'x'$$), 0::bigint,
  'agent : ne modifie pas un poste');
select test.egal(test.lignes($$update public.stations set nom = 'x'$$), 0::bigint,
  'agent : ne modifie pas une station');
select test.refuse($$insert into public.postes (station_id, date_poste, periode, client_uuid)
  values ('b0000000-0000-0000-0000-000000000001', '2026-12-18', 'matin', gen_random_uuid())$$,
  'agent : n''ouvre pas de poste');
select test.refuse($$insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid) values
  ('20000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'ouverture', 50, gen_random_uuid())$$,
  'agent : ne saisit pas de jauge');
select test.refuse($$insert into public.corrections (poste_id, table_cible, ligne_id, nouvelle_valeur, raison)
  select poste_id, 'jauges', id, '{"mesure_cm": 90}', 'essai' from public.jauges$$,
  'agent : ne demande pas de correction');
select test.refuse($$insert into public.stations_suivies (membre_id, station_id) values
  ('d0000000-0000-0000-0000-000000000010', 'b0000000-0000-0000-0000-000000000002')$$,
  'agent : ne s''affecte pas lui-même');
select test.egal(test.lignes($$delete from public.stations_suivies$$), 0::bigint,
  'agent : ne retire pas ses affectations');
select test.egal(test.lignes($$update public.membres set role = 'comptable'$$), 0::bigint,
  'agent : ne change pas son rôle');

-- ---- L'agent 2, sans affectation, ne voit rien ------------------------
select test.en_tant_que('agent2');
select test.egal((select count(*) from public.stations), 0::bigint, 'agent sans station : aucune station');
select test.egal((select count(*) from public.postes), 0::bigint, 'agent sans station : aucun poste');
select test.egal((select count(*) from storage.objects), 0::bigint, 'agent sans station : aucune photo');

-- ---- Un agent désactivé ne voit plus rien ----------------------------
select test.en_tant_que('dg_a');
update public.membres set actif = false where id = 'd0000000-0000-0000-0000-000000000010';
select test.en_tant_que('agent1');
select test.egal((select count(*) from public.postes), 0::bigint, 'agent désactivé : plus aucun poste');
select test.en_tant_que('dg_a');
update public.membres set actif = true where id = 'd0000000-0000-0000-0000-000000000010';

-- ---- Changer de rôle exige de retirer les stations d'abord -----------
select test.refuse($$update public.membres set role = 'comptable'
  where id = 'd0000000-0000-0000-0000-000000000010'$$,
  'direction : un agent affecté ne change pas de rôle sans retrait');
delete from public.stations_suivies where membre_id = 'd0000000-0000-0000-0000-000000000010';
update public.membres set role = 'comptable' where id = 'd0000000-0000-0000-0000-000000000010';
select test.egal((select role::text from public.membres where id = 'd0000000-0000-0000-0000-000000000010'),
  'comptable', 'direction : après retrait, l''agent devient comptable général');

-- ---- La direction et les chefs ne perdent rien -----------------------
select test.egal((select count(*) from public.postes), 2::bigint, 'direction : voit toujours toutes les stations');
select test.egal((select count(*) from storage.objects), 2::bigint, 'direction : voit toutes les photos');
select test.en_tant_que('chef_s2');
select test.egal((select count(*) from public.postes), 1::bigint, 'chef : voit toujours sa seule station');

-- ---- Temps réel -------------------------------------------------------
reset role;
select test.egal((select count(*) from pg_publication_tables where pubname = 'supabase_realtime'
                  and tablename in ('postes', 'services_vendeur', 'releves_index', 'jauges', 'livraisons',
                                    'encaissements', 'corrections', 'journal_audit')),
  8::bigint, 'temps réel : les saisies et le journal sont publiés');

\echo 'suivi.sql : tous les cas passent.'
rollback;
