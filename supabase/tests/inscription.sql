-- =====================================================================
-- Inscription d'une entreprise cliente (migration 0003).
-- Base locale uniquement, transaction annulée à la fin.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
-- en_tant_que lit auth.users : il doit pouvoir le faire sous n'importe quel rôle.
alter function test.en_tant_que(text) security definer;

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-0000000000a1', 'ops@test.cd'),
  ('c0000000-0000-0000-0000-0000000000a2', 'ops_inactif@test.cd'),
  ('c0000000-0000-0000-0000-0000000000a3', 'nouveau_dg@test.cd'),
  ('c0000000-0000-0000-0000-0000000000a4', 'autre_dg@test.cd');
insert into public.operateurs (user_id, nom_complet, actif) values
  ('c0000000-0000-0000-0000-0000000000a1', 'Opérateur Ecarto', true),
  ('c0000000-0000-0000-0000-0000000000a2', 'Ancien opérateur', false);

grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

-- ---------------------------------------------------------------------
-- 1. Table des opérateurs : chacun ne voit que sa ligne, personne n'écrit.
-- ---------------------------------------------------------------------
set local role authenticated;
select test.en_tant_que('ops');
select test.egal((select count(*) from public.operateurs), 1::bigint, 'opérateur : voit sa propre ligne');

select test.en_tant_que('dg_a');
select test.egal((select count(*) from public.operateurs), 0::bigint, 'directeur : ne voit aucun opérateur');
select test.refuse($$insert into public.operateurs (user_id, nom_complet)
  values ('c0000000-0000-0000-0000-000000000001', 'Moi')$$, 'directeur : se déclarer opérateur');

select test.en_tant_que('ops');
select test.refuse($$update public.operateurs set actif = true$$,
  'opérateur : modifier la table des opérateurs');
select test.refuse($$delete from public.operateurs$$,
  'opérateur : vider la table des opérateurs');

-- Un opérateur ne lit aucune donnée d'entreprise.
select test.egal((select count(*) from public.entreprises), 0::bigint, 'opérateur : ne voit aucune entreprise');
select test.egal((select count(*) from public.stations), 0::bigint, 'opérateur : ne voit aucune station');
select test.egal((select count(*) from public.membres), 0::bigint, 'opérateur : ne voit aucun membre');

-- ---------------------------------------------------------------------
-- 2. La fonction d'inscription est fermée aux utilisateurs connectés.
-- ---------------------------------------------------------------------
select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a1',
  'Pirate SARL', 'c0000000-0000-0000-0000-0000000000a3', 'X', 'X1', null)$$,
  'opérateur connecté : appeler la fonction sans passer par le serveur');

reset role;
set local role anon;
select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a1',
  'Pirate SARL', 'c0000000-0000-0000-0000-0000000000a3', 'X', 'X1', null)$$,
  'anonyme : appeler la fonction');

-- ---------------------------------------------------------------------
-- 3. Par le serveur (service_role)
-- ---------------------------------------------------------------------
reset role;
set local role service_role;

select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-000000000001',
  'Pirate SARL', 'c0000000-0000-0000-0000-0000000000a3', 'X', 'X1', null)$$,
  'serveur : inscription au nom de quelqu''un qui n''est pas opérateur');
select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a2',
  'Pirate SARL', 'c0000000-0000-0000-0000-0000000000a3', 'X', 'X1', null)$$,
  'serveur : inscription par un opérateur désactivé');
select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a1',
  'Doublon SARL', 'c0000000-0000-0000-0000-000000000001', 'X', 'X1', null)$$,
  'serveur : compte déjà membre d''une entreprise');
select test.refuse($$select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a1',
  'Tel SARL', 'c0000000-0000-0000-0000-0000000000a4', 'X', 'X1', 'appelez-moi')$$,
  'serveur : téléphone invalide');
select test.egal((select count(*) from public.entreprises where nom = 'Tel SARL'), 0::bigint,
  'tout ou rien : pas d''entreprise orpheline après un échec');

create temporary table resultat as
select public.inscrire_entreprise('c0000000-0000-0000-0000-0000000000a1',
  '  Pétrole Kasaï SARL ', 'c0000000-0000-0000-0000-0000000000a3',
  'Jean Mukendi', ' dg001 ', '+243 81 000 0000') as id;

select test.egal((select nom from public.entreprises where id = (select id from resultat)),
  'Pétrole Kasaï SARL', 'entreprise créée, nom nettoyé');
select test.egal((select role::text || ' ' || matricule || ' ' || coalesce(telephone, '')
                  from public.membres where entreprise_id = (select id from resultat)),
  'directeur_general DG001 +243 81 000 0000', 'directeur général créé, matricule en majuscules');
select test.egal((select count(*) from public.journal_audit
                  where entreprise_id = (select id from resultat)
                    and action = 'inscription_entreprise'
                    and user_id = 'c0000000-0000-0000-0000-0000000000a1'),
  1::bigint, 'journal : l''inscription garde le nom de l''opérateur');

-- ---------------------------------------------------------------------
-- 4. Le nouveau directeur général voit son entreprise, et rien d'autre.
-- ---------------------------------------------------------------------
reset role;
grant select on resultat to authenticated;
set local role authenticated;
select test.en_tant_que('nouveau_dg');
select test.egal((select count(*) from public.entreprises), 1::bigint, 'nouveau DG : voit son entreprise seulement');
select test.egal((select count(*) from public.stations), 0::bigint, 'nouveau DG : ne voit pas les stations des autres');
select test.egal(test.lignes($$insert into public.stations (entreprise_id, nom)
  select id, 'Station Kananga' from resultat$$), 1::bigint, 'nouveau DG : ajoute sa première station');

\echo 'inscription.sql : tous les cas passent.'
rollback;
