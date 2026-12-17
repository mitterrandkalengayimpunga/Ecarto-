-- =====================================================================
-- Connexion des pompistes (migration 0007). Base locale, tout est annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to service_role;
grant execute on all functions in schema test to service_role;

-- ---- Code entreprise ------------------------------------------------
select test.egal((select count(*) from public.entreprises where code_connexion ~ '^[0-9A-F]{6}$'),
  2::bigint, 'entreprise : chacune reçoit un code de 6 caractères');
select test.egal((select count(distinct code_connexion) from public.entreprises), 2::bigint,
  'entreprise : codes différents');

set local role authenticated;
select test.en_tant_que('vendeur1');
select test.egal((select count(*) from public.entreprises where code_connexion is not null), 1::bigint,
  'pompiste : lit le code de son entreprise');
select test.en_tant_que('dg_a');
select test.refuse($$update public.entreprises set code_connexion = 'ABCDEF'
  where id = 'a0000000-0000-0000-0000-000000000001'$$, 'direction : ne change pas le code entreprise');
select test.refuse($$update public.membres set matricule = 'A-V9'
  where id = 'd0000000-0000-0000-0000-000000000005'$$, 'direction : ne change pas un matricule');
update public.membres set station_id = 'b0000000-0000-0000-0000-000000000002'
  where id = 'd0000000-0000-0000-0000-000000000005';
select test.egal((select station_id from public.membres where id = 'd0000000-0000-0000-0000-000000000005'),
  'b0000000-0000-0000-0000-000000000002'::uuid, 'direction : change un pompiste de station');
update public.entreprises set seuil_caisse = 500 where id = 'a0000000-0000-0000-0000-000000000001';
select test.egal((select seuil_caisse from public.entreprises where id = 'a0000000-0000-0000-0000-000000000001'),
  500::bigint, 'direction : règle toujours ses seuils');

-- ---- Le compteur d'échecs : serveur seulement -----------------------
select test.refuse($$select public.connexion_autorisee('X:Y')$$, 'utilisateur : n''appelle pas la vérification');
select test.refuse($$select public.noter_connexion('X:Y', true)$$, 'utilisateur : n''efface pas ses échecs');
select test.refuse($$select * from public.connexions_echouees$$, 'utilisateur : ne lit pas les échecs');
reset role;
set local role anon;
select test.refuse($$select public.noter_connexion('X:Y', true)$$, 'anonyme : n''efface pas ses échecs');
reset role;

set local role service_role;
select test.egal(public.connexion_autorisee('ABC123:A-V1'), true, 'serveur : aucun échec, connexion permise');
select public.noter_connexion('ABC123:A-V1', false) from generate_series(1, 4);
select test.egal(public.connexion_autorisee('ABC123:A-V1'), true, 'serveur : 4 échecs, encore permise');
select public.noter_connexion('ABC123:A-V1', false);
select test.egal(public.connexion_autorisee('ABC123:A-V1'), false, 'serveur : 5 échecs, bloquée');
select test.egal((select bloque_jusqua < now() + interval '16 minutes' from public.connexions_echouees),
  true, 'serveur : blocage de 15 minutes');
select test.egal(public.connexion_autorisee('ABC123:A-V2'), true, 'serveur : un autre pompiste n''est pas bloqué');
select public.noter_connexion('ABC123:A-V1', false) from generate_series(1, 5);
select test.egal((select bloque_jusqua > now() + interval '23 hours' from public.connexions_echouees),
  true, 'serveur : 10 échecs, blocage de 24 heures');
select public.noter_connexion('ABC123:A-V1', true);
select test.egal(public.connexion_autorisee('ABC123:A-V1'), true, 'serveur : un succès efface le compteur');
reset role;

\echo 'pompistes.sql : tous les cas passent.'
rollback;
