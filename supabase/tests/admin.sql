-- =====================================================================
-- Espace admin (migration 0011). Base locale, annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000040', 'proprietaire@test.cd');
insert into public.admins (user_id) values ('c0000000-0000-0000-0000-000000000040');

-- L'entreprise de test (A) a reçu son essai de 14 jours à l'inscription.
select test.egal((select statut || ' ' || (essai_fin > now() + interval '13 days')::text
  from public.abonnements where entreprise_id = (select entreprise_id from public.membres m
  join auth.users u on u.id = m.user_id where u.email like 'dg_a%' limit 1)),
  'essai true', 'inscription : essai de 14 jours créé');

create temporary table cible as
  select m.entreprise_id as id from public.membres m join auth.users u on u.id = m.user_id
  where u.email like 'dg_a%' limit 1;
grant select on cible to authenticated, service_role, anon;

-- ---- Un client n'est pas admin et ne touche à rien -----------------
set local role authenticated;
select test.en_tant_que('dg_a');
select test.egal((select public.est_admin()), false, 'client : est_admin() faux');
select test.refuse($$select count(*) from public.admins$$, 'client : ne lit pas la liste des admins');
select test.refuse($$insert into public.admins (user_id) values (auth.uid())$$, 'client : ne se nomme pas admin');
select test.egal((select count(*) from public.journal_admin), 0::bigint, 'client : ne lit pas le journal admin');
select test.refuse($$update public.abonnements set statut = 'actif', fin_periode = now() + interval '1 year'$$,
  'client : ne prolonge pas lui-même son abonnement');
select test.refuse($$insert into public.paiements (entreprise_id, montant_centimes, fournisseur, reference)
  select id, 4000, 'manuel', 'FAUX-1' from cible$$, 'client : n''invente pas de paiement');
select test.refuse($$select public.admin_activer(auth.uid(), (select id from cible), 30, 'X-1', 'manuel', 4000)$$,
  'client : n''appelle pas l''activation');
select test.egal((select statut from public.abonnements where entreprise_id = (select id from cible)),
  'essai', 'direction : voit l''état de son abonnement');
reset role;

-- ---- L'admin --------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000040","role":"authenticated"}', true);
select test.egal((select public.est_admin()), true, 'admin : est_admin() vrai');
reset role;

set local role service_role;
select test.refuse($$select public.admin_activer('c0000000-0000-0000-0000-000000000001', (select id from cible),
  30, 'TEST-000', 'manuel', 4000)$$, 'serveur : un non-admin ne peut pas activer');
select public.admin_activer('c0000000-0000-0000-0000-000000000040', (select id from cible), 30, 'test-001', 'manuel', 8000);
select test.egal((select statut || ' ' || (fin_periode > now() + interval '29 days')::text
  from public.abonnements where entreprise_id = (select id from cible)), 'actif true', 'activer : abonnement actif 30 jours');
select test.egal((select fournisseur || ' ' || reference || ' ' || montant_centimes from public.paiements
  where entreprise_id = (select id from cible)), 'manuel TEST-001 8000', 'activer : paiement noté avec sa référence');
select test.egal((select action || ' ' || (details->>'reference') from public.journal_admin
  where entreprise_id = (select id from cible)), 'activer TEST-001', 'activer : ligne au journal admin');
select test.refuse($$select public.admin_activer('c0000000-0000-0000-0000-000000000040', (select id from cible),
  30, 'TEST-001', 'manuel', 8000)$$, 'activer : une référence ne sert qu''une fois');

select public.admin_prolonger('c0000000-0000-0000-0000-000000000040', (select id from cible), 30, 'Geste commercial');
select test.egal((select fin_periode > now() + interval '59 days' from public.abonnements
  where entreprise_id = (select id from cible)), true, 'prolonger : 30 jours de plus');
select public.admin_changer_plan('c0000000-0000-0000-0000-000000000040', (select id from cible), 'reseau');
select test.egal((select plan from public.abonnements where entreprise_id = (select id from cible)),
  'reseau', 'changer de plan');
select test.refuse($$select public.admin_suspendre('c0000000-0000-0000-0000-000000000040', (select id from cible), '')$$,
  'suspendre : motif obligatoire');
select public.admin_suspendre('c0000000-0000-0000-0000-000000000040', (select id from cible), 'Impayé');
select test.egal((select statut from public.abonnements where entreprise_id = (select id from cible)),
  'suspendu', 'suspendre');
select test.refuse($$select public.admin_prolonger('c0000000-0000-0000-0000-000000000040', (select id from cible), 30, 'x')$$,
  'suspendu : se réactive avec un paiement, pas une prolongation');
select test.egal((select count(*) from public.journal_admin where entreprise_id = (select id from cible)),
  4::bigint, 'journal : chaque action notée');
select test.refuse($$delete from public.journal_admin$$, 'journal : ne s''efface pas, même par le serveur');
reset role;

-- L'admin lit le journal.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-0000-0000-000000000040","role":"authenticated"}', true);
select test.egal((select count(*) from public.journal_admin), 4::bigint, 'admin : lit le journal');
reset role;

-- Activité : notée au plus une fois toutes les 5 minutes.
set local role service_role;
select public.noter_activite('c0000000-0000-0000-0000-000000000001');
reset role;
select test.egal((select derniere_activite is not null from public.membres
  where user_id = 'c0000000-0000-0000-0000-000000000001'), true, 'activité : notée');

\echo 'admin.sql : tous les cas passent.'
rollback;
