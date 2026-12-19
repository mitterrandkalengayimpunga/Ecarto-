-- =====================================================================
-- Compte du directeur créé au dépôt de la demande (migration 0009).
-- Base locale, annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000030', 'operateur2@test.cd'),
  ('c0000000-0000-0000-0000-000000000031', 'dg_demande@pk.cd'),
  ('c0000000-0000-0000-0000-000000000032', 'intrus@pk.cd');
insert into public.operateurs (user_id, nom_complet) values
  ('c0000000-0000-0000-0000-000000000030', 'Opérateur Ecarto 2');

set local role service_role;
insert into public.demandes_inscription (id, raison_sociale, forme_juridique, rccm, adresse, ville, province,
  telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email, dg_user_id)
values ('e2000000-0000-0000-0000-000000000001', 'Kasaï Énergie SARL', 'SARL', 'CD/KNG/RCCM/24-B-07777',
  '5, av. Lumumba', 'Kananga', 'Kasaï-Central', '+243 81 555 0000', 'contact@pk.cd', 3, 'station',
  'Paul Mbuyi', '+243 99 555 0001', 'dg_demande@pk.cd', 'c0000000-0000-0000-0000-000000000031');

select test.refuse($$insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse,
  ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email, dg_user_id)
  values ('Autre', 'SARL', 'CD/KNG/RCCM/24-B-08888', 'av. X 1', 'Kinshasa', 'Kinshasa', '+243 81 000 0000',
  'x@pk.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'dg_demande@pk.cd',
  'c0000000-0000-0000-0000-000000000031')$$, 'un compte ne sert qu''à une seule demande');

select test.refuse($$select public.accepter_demande('c0000000-0000-0000-0000-000000000030',
  'e2000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000032', 'DG9')$$,
  'acceptation : un autre compte que celui de la demande est refusé');

select public.accepter_demande('c0000000-0000-0000-0000-000000000030',
  'e2000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', 'dg9');
select test.egal((select role::text from public.membres where user_id = 'c0000000-0000-0000-0000-000000000031'),
  'directeur_general', 'acceptation : le compte choisi à la demande devient directeur général');
reset role;

-- Refus : le serveur supprime le compte bloqué, la demande perd le lien.
insert into auth.users (id, email) values ('c0000000-0000-0000-0000-000000000033', 'refuse@pk.cd');
set local role service_role;
insert into public.demandes_inscription (id, raison_sociale, forme_juridique, rccm, adresse, ville, province,
  telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email, dg_user_id)
values ('e2000000-0000-0000-0000-000000000002', 'Refus SARL', 'SARL', 'CD/KNG/RCCM/24-B-09999',
  '5, av. Lumumba', 'Kananga', 'Kasaï-Central', '+243 81 555 0000', 'contact@pk.cd', 3, 'station',
  'Luc Ilunga', '+243 99 555 0002', 'refuse@pk.cd', 'c0000000-0000-0000-0000-000000000033');
reset role;
delete from auth.users where id = 'c0000000-0000-0000-0000-000000000033';
select test.egal((select dg_user_id is null from public.demandes_inscription
  where id = 'e2000000-0000-0000-0000-000000000002'), true, 'refus : compte supprimé, la demande reste lisible');

-- 0010 : l'e-mail du directeur est facultatif (le compte est celui de l'entreprise).
set local role service_role;
insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse, ville, province,
  telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone)
values ('Sans Mail SARL', 'SARL', 'CD/KNG/RCCM/24-B-05555', '5, av. Lumumba', 'Kananga', 'Kasaï-Central',
  '+243 81 555 0000', 'compte@sansmail.cd', 2, 'station', 'Ana Tshala', '+243 99 555 0003');
select test.egal((select dg_email is null from public.demandes_inscription where rccm = 'CD/KNG/RCCM/24-B-05555'),
  true, 'demande : e-mail du directeur facultatif');
select test.refuse($$insert into public.demandes_inscription (raison_sociale, forme_juridique, rccm, adresse,
  ville, province, telephone, email, nombre_stations, offre, dg_nom_complet, dg_telephone, dg_email)
  values ('Mauvais Mail', 'SARL', 'CD/KNG/RCCM/24-B-06666', 'av. X 1', 'Kinshasa', 'Kinshasa', '+243 81 000 0000',
  'x@pk.cd', 2, 'station', 'Jean X', '+243 81 000 0001', 'pas-un-email')$$, 'demande : e-mail du directeur, si donné, bien formé');
reset role;

\echo 'demande_compte.sql : tous les cas passent.'
rollback;
