-- =====================================================================
-- Saisie du terrain hors ligne : chaque opération de la file d'attente du
-- téléphone (src/lib/terrain/synchro.ts) est rejouée DEUX fois, comme après
-- un envoi interrompu. On vérifie qu'elle n'écrit qu'une fois, avec les
-- droits réels (RLS) du chef de site et du pompiste.
-- Les requêtes reproduisent celles de PostgREST :
--   upsert « merge »  → insert … on conflict (…) do update set col = excluded.col
--   upsert « ignore » → insert … on conflict (…) do nothing
-- Base locale uniquement. Tout est annulé à la fin (rollback).
-- =====================================================================

begin;
\i supabase/tests/_donnees.sql
-- en_tant_que lit auth.users : il doit pouvoir le faire même en tant que pompiste.
alter function test.en_tant_que(text) security definer;

-- Les requêtes de la file d'attente (exécutées avec les droits de l'appelant).
create function test.ouvrir_poste() returns void language sql as $$
  insert into public.postes (id, client_uuid, entreprise_id, station_id, date_poste, periode, saisi_le)
  values ('90000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '2026-12-20', 'matin', now())
  on conflict (client_uuid) do nothing;
$$;
create function test.affecter(p_pistolet uuid, p_vendeur uuid) returns void language sql as $$
  insert into public.affectations (entreprise_id, station_id, poste_id, pistolet_id, vendeur_id)
  values ('a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '90000000-0000-0000-0000-000000000001', p_pistolet, p_vendeur)
  on conflict (poste_id, pistolet_id) do update set vendeur_id = excluded.vendeur_id,
    entreprise_id = excluded.entreprise_id, station_id = excluded.station_id;
$$;
create function test.jauge(p_id uuid, p_cuve uuid, p_moment public.moment_jauge, p_cm numeric) returns void language sql as $$
  insert into public.jauges (id, client_uuid, entreprise_id, station_id, poste_id, cuve_id, moment, mesure_cm, litres, saisi_le)
  values (p_id, p_id, 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '90000000-0000-0000-0000-000000000001', p_cuve, p_moment, p_cm, 0, now())
  on conflict (client_uuid) do update set mesure_cm = excluded.mesure_cm, litres = excluded.litres,
    saisi_le = excluded.saisi_le;
$$;
create function test.livraison() returns void language sql as $$
  insert into public.livraisons (id, client_uuid, entreprise_id, station_id, poste_id, cuve_id, litres, numero_bon, saisi_le)
  values ('92000000-0000-0000-0000-000000000001', '92000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '90000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 1000, 'BL-77', now())
  on conflict (client_uuid) do nothing;
$$;
create function test.ouvrir_service() returns void language sql as $$
  insert into public.services_vendeur (id, client_uuid, entreprise_id, station_id, poste_id, vendeur_id, saisi_le)
  values ('93000000-0000-0000-0000-000000000001', '93000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '90000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005', now())
  on conflict (client_uuid) do nothing;
$$;
create function test.releve(p_debut numeric, p_fin numeric, p_photo_fin text) returns void language sql as $$
  insert into public.releves_index (id, client_uuid, entreprise_id, station_id, service_id, pistolet_id,
                                    index_debut, photo_debut, index_fin, photo_fin, saisi_le)
  values ('94000000-0000-0000-0000-000000000001', '94000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '93000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001',
          p_debut, 'a/b/p/debut.jpg', p_fin, p_photo_fin, now())
  on conflict (client_uuid) do update set
    id = excluded.id, entreprise_id = excluded.entreprise_id, station_id = excluded.station_id,
    service_id = excluded.service_id, pistolet_id = excluded.pistolet_id,
    index_debut = excluded.index_debut, photo_debut = excluded.photo_debut,
    index_fin = excluded.index_fin, photo_fin = excluded.photo_fin, saisi_le = excluded.saisi_le;
$$;
create function test.encaisser(p_montant bigint) returns void language sql as $$
  insert into public.encaissements (id, client_uuid, entreprise_id, station_id, service_id, moyen, montant, saisi_le)
  values ('95000000-0000-0000-0000-000000000001', '95000000-0000-0000-0000-000000000001',
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
          '93000000-0000-0000-0000-000000000001', 'especes', p_montant, now())
  on conflict (client_uuid) do update set montant = excluded.montant, moyen = excluded.moyen,
    saisi_le = excluded.saisi_le;
$$;
grant execute on all functions in schema test to authenticated;

set local role authenticated;

-- ---- Chef de site S1 : ouvre le poste, affecte, jauges, livraison ----------
select test.en_tant_que('chef_s1');

select test.ouvrir_poste();
select test.ouvrir_poste();
select test.egal((select count(*) from public.postes where id = '90000000-0000-0000-0000-000000000001'), 1::bigint,
  'poste envoyé deux fois : une seule ligne');

-- P1 d'abord au pompiste 2, puis corrigé vers le pompiste 1 (deux fois).
select test.affecter('f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000006');
select test.affecter('f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005');
select test.affecter('f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005');
select test.egal((select vendeur_id from public.affectations
                  where poste_id = '90000000-0000-0000-0000-000000000001'
                    and pistolet_id = 'f0000000-0000-0000-0000-000000000001'),
  'd0000000-0000-0000-0000-000000000005'::uuid, 'affectation corrigée : le dernier envoi fait foi');
select test.egal((select count(*) from public.affectations where poste_id = '90000000-0000-0000-0000-000000000001'), 1::bigint,
  'affectation envoyée trois fois : une seule ligne');

select test.jauge('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'ouverture', 100);
select test.jauge('91000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'ouverture', 100);
select test.jauge('91000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 'ouverture', 50);
select test.egal((select count(*) from public.jauges where poste_id = '90000000-0000-0000-0000-000000000001'), 2::bigint,
  'jauge envoyée deux fois : une seule ligne par cuve');
select test.egal((select litres from public.jauges where id = '91000000-0000-0000-0000-000000000001'), 10000.00::numeric,
  'litres de la jauge calculés par la base (la valeur envoyée est ignorée)');

select test.livraison();
select test.livraison();
select test.egal((select count(*) from public.livraisons where poste_id = '90000000-0000-0000-0000-000000000001'), 1::bigint,
  'livraison envoyée deux fois : une seule ligne');

-- ---- Pompiste 1 : service, index, caisse -----------------------------------
select test.en_tant_que('vendeur1');

select test.ouvrir_service();
select test.ouvrir_service();
select test.egal((select count(*) from public.services_vendeur where poste_id = '90000000-0000-0000-0000-000000000001'), 1::bigint,
  'service envoyé deux fois : une seule ligne');

-- Le relevé part à chaque fois avec son état complet.
select test.releve(1000, null, null);
select test.releve(1000, null, null);
select test.releve(1000, 1100, 'a/b/p/fin.jpg');
select test.releve(1000, 1100, 'a/b/p/fin.jpg');
select test.egal((select count(*) from public.releves_index where service_id = '93000000-0000-0000-0000-000000000001'), 1::bigint,
  'relevé envoyé quatre fois : une seule ligne');
select test.egal((select index_fin from public.releves_index where id = '94000000-0000-0000-0000-000000000001'), 1100.00::numeric,
  'relevé : l''index de fin est arrivé');

-- Un autre pompiste ne peut pas écraser ce relevé en réutilisant son identifiant.
select test.en_tant_que('vendeur2');
select test.refuse($$select test.releve(1, 2, 'x.jpg')$$, 'pompiste 2 : écraser le relevé du pompiste 1');
select test.en_tant_que('vendeur1');

select test.encaisser(300000);
select test.encaisser(320000);
select test.encaisser(320000);
select test.egal((select sum(montant) from public.encaissements where service_id = '93000000-0000-0000-0000-000000000001'),
  320000::numeric, 'encaissement corrigé puis renvoyé : compté une seule fois');

-- Remise de la caisse, renvoyée : la deuxième ne touche aucune ligne, sans erreur.
select test.egal(test.lignes($$update public.services_vendeur set statut = 'caisse_rendue'
  where id = '93000000-0000-0000-0000-000000000001' and statut = 'en_cours'$$), 1::bigint, 'remise de la caisse');
select test.egal(test.lignes($$update public.services_vendeur set statut = 'caisse_rendue'
  where id = '93000000-0000-0000-0000-000000000001' and statut = 'en_cours'$$), 0::bigint, 'remise renvoyée : sans effet ni erreur');
select test.refuse($$select test.encaisser(1)$$, 'caisse rendue : l''encaissement ne change plus');

-- ---- Chef : jauges de fermeture puis clôture, renvoyée ---------------------
select test.en_tant_que('chef_s1');
select test.jauge('91000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 'fermeture', 109);
select test.jauge('91000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000002', 'fermeture', 50);
select test.egal(test.lignes($$update public.postes set statut = 'cloture'
  where id = '90000000-0000-0000-0000-000000000001' and statut = 'ouvert'$$), 1::bigint, 'clôture du poste');
select test.egal(test.lignes($$update public.postes set statut = 'cloture'
  where id = '90000000-0000-0000-0000-000000000001' and statut = 'ouvert'$$), 0::bigint, 'clôture renvoyée : sans effet ni erreur');
select test.egal((select ecart_caisse from public.ecarts_postes where poste_id = '90000000-0000-0000-0000-000000000001'),
  0::bigint, 'écart de caisse juste (100 L × 3 200 F = 320 000 F)');
select test.egal((select ecart_cuve from public.ecarts_postes where poste_id = '90000000-0000-0000-0000-000000000001'),
  0.00::numeric, 'écart de cuve nul (10 000 + 1 000 − 10 900 = 100 L)');

-- ---- Passage à zéro du compteur (poste du soir) ----------------------------
-- Le pompiste envoie l'index de début, le chef signale le passage à zéro
-- (renvoyé deux fois), puis le pompiste envoie un index de fin plus petit.
select test.en_tant_que('chef_s1');
insert into public.postes (id, client_uuid, entreprise_id, station_id, date_poste, periode)
values ('90000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000002',
        'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', '2026-12-20', 'soir')
on conflict (client_uuid) do nothing;
insert into public.affectations (entreprise_id, station_id, poste_id, pistolet_id, vendeur_id)
values ('a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
        '90000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005');

select test.en_tant_que('vendeur1');
insert into public.services_vendeur (id, client_uuid, entreprise_id, station_id, poste_id, vendeur_id)
values ('93000000-0000-0000-0000-000000000002', '93000000-0000-0000-0000-000000000002',
        'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
        '90000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000005');
insert into public.releves_index (id, client_uuid, entreprise_id, station_id, service_id, pistolet_id, index_debut, photo_debut)
values ('94000000-0000-0000-0000-000000000002', '94000000-0000-0000-0000-000000000002',
        'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
        '93000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 999990, 'd.jpg');
select test.refuse($$update public.releves_index set index_fin = 10, photo_fin = 'f.jpg'
  where id = '94000000-0000-0000-0000-000000000002'$$, 'fin plus petite que le début sans signal du chef');
select test.refuse($$update public.releves_index set remise_zero = true
  where id = '94000000-0000-0000-0000-000000000002'$$, 'le pompiste ne signale pas lui-même le passage à zéro');

select test.en_tant_que('chef_s1');
select test.egal(test.lignes($$update public.releves_index set remise_zero = true
  where id = '94000000-0000-0000-0000-000000000002'$$), 1::bigint, 'chef : passage à zéro signalé');
select test.egal(test.lignes($$update public.releves_index set remise_zero = true
  where id = '94000000-0000-0000-0000-000000000002'$$), 1::bigint, 'chef : signal renvoyé, sans erreur');

-- Un « upsert » serait refusé : la base contrôle la ligne proposée (sans le
-- signal) avant de voir le conflit. D'où, dans synchro.ts, la mise à jour
-- d'abord quand le relevé existe.
select test.en_tant_que('vendeur1');
select test.refuse($$insert into public.releves_index (id, client_uuid, entreprise_id, station_id, service_id, pistolet_id,
                                  index_debut, photo_debut, index_fin, photo_fin)
values ('94000000-0000-0000-0000-000000000002', '94000000-0000-0000-0000-000000000002',
        'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
        '93000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 999990, 'd.jpg', 10, 'f.jpg')
on conflict (client_uuid) do update set index_fin = excluded.index_fin$$, 'upsert d''un index de fin après passage à zéro');
-- Mise à jour de l'état complet (sans remise_zero, qui reste), renvoyée deux fois.
select test.egal(test.lignes($$update public.releves_index set index_debut = 999990, photo_debut = 'd.jpg', index_fin = 10, photo_fin = 'f.jpg'
  where client_uuid = '94000000-0000-0000-0000-000000000002'$$), 1::bigint, 'pompiste : index de fin après passage à zéro');
select test.egal(test.lignes($$update public.releves_index set index_debut = 999990, photo_debut = 'd.jpg', index_fin = 10, photo_fin = 'f.jpg'
  where client_uuid = '94000000-0000-0000-0000-000000000002'$$), 1::bigint, 'pompiste : renvoi sans erreur');
select test.egal((select litres from public.litres_releves where releve_id = '94000000-0000-0000-0000-000000000002'),
  19.99::numeric, 'passage à zéro : (999 999,99 − 999 990) + 10 = 19,99 L');

reset role;
\echo 'saisie_hors_ligne.sql : tous les cas passent.'
rollback;
