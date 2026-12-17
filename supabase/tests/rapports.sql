-- =====================================================================
-- Rapport du soir : trace des envois (migration 0004).
-- Base locale uniquement, transaction annulée à la fin.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

-- ---- Le serveur réserve, envoie, ne renvoie pas deux fois ------------
set local role service_role;
create temporary table r1 as
  select public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-17') as id;
select test.egal((select id is not null from r1), true, 'serveur : première réservation acceptée');
select test.egal(public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-17'),
  null::uuid, 'serveur : pas de seconde réservation pendant l''envoi');

update public.rapports_envoyes set statut = 'echec', erreur = 'réseau' where id = (select id from r1);
select test.egal(public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-17') is not null,
  true, 'serveur : un envoi en échec peut être retenté');

update public.rapports_envoyes set statut = 'envoye', envoye_le = now(), destinataires = '{dg@test.cd}'
  where id = (select id from r1);
select test.egal(public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-17'),
  null::uuid, 'serveur : un rapport envoyé ne repart pas');

update public.rapports_envoyes set statut = 'en_cours', cree_le = now() - interval '2 hours'
  where id = (select id from r1);
select test.egal(public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-17') is not null,
  true, 'serveur : un envoi bloqué depuis plus d''une heure peut être retenté');
update public.rapports_envoyes set statut = 'envoye' where id = (select id from r1);

select public.reserver_rapport('a0000000-0000-0000-0000-000000000002', '2026-12-17');

-- ---- Qui lit, qui écrit ----------------------------------------------
reset role;
set local role authenticated;
select test.en_tant_que('dg_a');
select test.egal((select count(*) from public.rapports_envoyes), 1::bigint,
  'direction A : voit seulement les envois de son entreprise');
select test.refuse($$insert into public.rapports_envoyes (entreprise_id, date_rapport)
  values ('a0000000-0000-0000-0000-000000000001', '2026-12-18')$$, 'direction : écrire un envoi');
select test.refuse($$update public.rapports_envoyes set statut = 'echec'$$, 'direction : modifier un envoi');
select test.refuse($$select public.reserver_rapport('a0000000-0000-0000-0000-000000000001', '2026-12-18')$$,
  'direction : réserver un envoi');

select test.en_tant_que('chef_s1');
select test.egal((select count(*) from public.rapports_envoyes), 0::bigint, 'chef de site : ne voit pas les envois');
select test.en_tant_que('vendeur1');
select test.egal((select count(*) from public.rapports_envoyes), 0::bigint, 'vendeur : ne voit pas les envois');

\echo 'rapports.sql : tous les cas passent.'
rollback;
