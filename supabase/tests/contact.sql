-- =====================================================================
-- Messages de contact (migration 0013). Base locale, annulé.
-- =====================================================================
begin;
\i supabase/tests/_donnees.sql
alter function test.en_tant_que(text) security definer;
grant usage on schema test to anon, service_role;
grant execute on all functions in schema test to anon, service_role;

-- ---- Ni visiteur ni client n'y touchent ----------------------------
set local role anon;
select test.refuse($$select count(*) from public.messages_contact$$, 'visiteur : ne lit pas les messages');
select test.refuse($$insert into public.messages_contact (nom, sujet, message, telephone)
  values ('Robot', 'autre', 'message direct sans serveur', '+243810000000')$$, 'visiteur : n''écrit pas directement');
reset role;

set local role authenticated;
select test.en_tant_que('dg_a');
select test.refuse($$select count(*) from public.messages_contact$$, 'client : ne lit pas les messages');
select test.refuse($$insert into public.messages_contact (nom, sujet, message, telephone)
  values ('Client', 'autre', 'message direct sans serveur', '+243810000000')$$, 'client : n''écrit pas directement');
reset role;

-- ---- Le serveur écrit, avec des contrôles --------------------------
set local role service_role;
insert into public.messages_contact (nom, sujet, message, telephone)
  values ('Jean Test', 'demo', 'Je voudrais une démonstration.', '+243810000000');
select test.egal((select count(*) from public.messages_contact), 1::bigint, 'serveur : message enregistré');
select test.refuse($$insert into public.messages_contact (nom, sujet, message)
  values ('Sans contact', 'demo', 'Aucun moyen de répondre.')$$, 'serveur : refus sans téléphone ni e-mail');
select test.refuse($$insert into public.messages_contact (nom, sujet, message, email)
  values ('Sujet faux', 'pirate', 'Sujet hors liste autorisée.', 'a@b.cd')$$, 'serveur : refus d''un sujet inconnu');
select test.refuse($$insert into public.messages_contact (nom, sujet, message, email)
  values ('Court', 'autre', 'court', 'a@b.cd')$$, 'serveur : refus d''un message trop court');
reset role;

rollback;
