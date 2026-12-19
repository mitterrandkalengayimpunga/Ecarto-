-- =====================================================================
-- Demandes d'inscription en ligne (migration 0008). Base locale, annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000020', 'operateur@test.cd'),
  ('c0000000-0000-0000-0000-000000000021', 'dg_nouveau@test.cd'),
  ('c0000000-0000-0000-0000-000000000022', 'dg_autre@test.cd');
insert into public.operateurs (user_id, nom_complet) values
  ('c0000000-0000-0000-0000-000000000020', 'Opérateur Ecarto');

-- ---- Le public et les clients n'y touchent pas ------------------------
set local role anon;
select test.refuse($$insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse,
  ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
  values ('X', 'SARL', 'CD/KNG/RCCM/23-B-00001', 'av. X 1', 'Kinshasa', 'Kinshasa', '+243 81 000 0000',
  'x@x.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'jx@x.cd')$$, 'anonyme : n''écrit pas directement une demande');
reset role;
set local role authenticated;
select test.en_tant_que('dg_a');
select test.refuse($$select * from public.demandes_inscription$$, 'client : ne lit pas les demandes');
select test.refuse($$select public.accepter_demande('c0000000-0000-0000-0000-000000000020',
  gen_random_uuid(), 'c0000000-0000-0000-0000-000000000021', 'DG1')$$, 'client : n''accepte pas une demande');
reset role;

-- ---- Le serveur dépose et contrôle ------------------------------------
set local role service_role;
insert into public.demandes_inscription (id, raison_sociale, sigle, forme_juridique, rccm, id_nat, nif,
  adresse, ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
values ('e1000000-0000-0000-0000-000000000001', 'Pétrole Kasaï SARL', 'PK', 'SARL', 'CD/KNG/RCCM/23-B-01234',
  '01-93-N12345X', 'A1234567B', '12, av. du Commerce, Gombe', 'Kinshasa', 'Kinshasa', '+243 81 234 5678',
  'contact@pk.cd', 4, 'station', 'Marie Kabila', '+243 99 111 2222', 'dg_nouveau@test.cd');
select test.refuse($$insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse,
  ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
  values ('Doublon', 'SARL', 'CD/KNG/RCCM/23-B-01234', 'av. X 1', 'Kinshasa', 'Kinshasa', '+243 81 000 0000',
  'x@x.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'jx@x.cd')$$, 'serveur : une seule demande en attente par RCCM');
select test.refuse($$insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse,
  ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
  values ('Mauvais', 'SARL', 'rccm<script>', 'av. X 1', 'Kinshasa', 'Kinshasa', '+243 81 000 0000',
  'x@x.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'jx@x.cd')$$, 'serveur : RCCM au mauvais format refusé');
select test.refuse($$update public.demandes_inscription set statut = 'acceptee'
  where id = 'e1000000-0000-0000-0000-000000000001'$$, 'serveur : pas d''acceptation sans opérateur ni entreprise');

select test.refuse($$select public.accepter_demande('c0000000-0000-0000-0000-000000000001',
  'e1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000021', 'DG1')$$,
  'serveur : un non-opérateur n''accepte pas');

create temporary table nouvelle as
  select public.accepter_demande('c0000000-0000-0000-0000-000000000020',
    'e1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000021', 'dg1') as id;
select test.egal((select rccm from public.entreprises where id = (select id from nouvelle)),
  'CD/KNG/RCCM/23-B-01234', 'acceptation : l''entreprise garde son RCCM');
select test.egal((select nif || ' ' || ville from public.entreprises where id = (select id from nouvelle)),
  'A1234567B Kinshasa', 'acceptation : NIF et adresse repris');
select test.egal((select role::text || ' ' || matricule from public.membres where entreprise_id = (select id from nouvelle)),
  'directeur_general DG1', 'acceptation : le directeur général est créé');
select test.egal((select statut::text from public.demandes_inscription where id = 'e1000000-0000-0000-0000-000000000001'),
  'acceptee', 'acceptation : la demande est marquée acceptée');
select test.egal((select code_connexion ~ '^[0-9A-F]{6}$' from public.entreprises where id = (select id from nouvelle)),
  true, 'acceptation : code de connexion des pompistes créé');
select test.refuse($$select public.accepter_demande('c0000000-0000-0000-0000-000000000020',
  'e1000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000022', 'DG2')$$,
  'acceptation : pas deux fois');

-- Même RCCM déposé à nouveau : la demande passe, l'acceptation est refusée.
insert into public.demandes_inscription (id, raison_sociale, forme_juridique, rccm, adresse, ville, province,
  telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
values ('e1000000-0000-0000-0000-000000000002', 'Copie SARL', 'SARL', 'CD/KNG/RCCM/23-B-01234', 'av. X 1',
  'Kinshasa', 'Kinshasa', '+243 81 000 0000', 'x@x.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'dg_autre@test.cd');
select test.refuse($$select public.accepter_demande('c0000000-0000-0000-0000-000000000020',
  'e1000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000022', 'DG2')$$,
  'acceptation : RCCM déjà inscrit refusé');
update public.demandes_inscription set statut = 'refusee', traitee_par = 'c0000000-0000-0000-0000-000000000020',
  traitee_le = now(), motif_refus = 'RCCM déjà inscrit' where id = 'e1000000-0000-0000-0000-000000000002';
select test.egal((select statut::text from public.demandes_inscription where id = 'e1000000-0000-0000-0000-000000000002'),
  'refusee', 'refus : avec un motif');
reset role;

-- Le nouveau directeur lit l'identité de son entreprise.
set local role authenticated;
select test.en_tant_que('dg_nouveau');
select test.egal((select rccm from public.entreprises), 'CD/KNG/RCCM/23-B-01234',
  'directeur : lit le RCCM de son entreprise');
reset role;

\echo 'demandes.sql : tous les cas passent.'
rollback;
