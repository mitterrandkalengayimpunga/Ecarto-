-- =====================================================================
-- Test des calculs d'écart, sur des cas calculés à la main.
-- Base locale uniquement. Tout est annulé à la fin (rollback).
--
-- Cas 1 · Poste juste (S1, 10/12/2026 matin)
--   Vendeur 1, P1 essence : 1 000 → 1 100 = 100 L × 3 200 F = 320 000 F, encaissé 320 000 F
--   Vendeur 2, P3 gasoil  :   500 →   550 =  50 L × 3 100 F = 155 000 F, encaissé 155 000 F
--   C1 : 100 cm (10 000 L) → 99 cm (9 900 L)   = 100 L sortis
--   C2 : 100 cm (10 000 L) → 99,5 cm (9 950 L) =  50 L sortis
--   Attendu : écart cuve 0 L, écart caisse 0 F, pas d'alerte.
--
-- Cas 2 · 40 litres manquants en cuve (S1, 10/12/2026 soir)
--   Vendeur 1, P1 essence : 1 100 → 1 300 = 200 L × 3 200 F = 640 000 F, encaissé 640 000 F
--   C1 : 99 cm (9 900 L) + livraison 5 000 L → 146,6 cm (14 660 L) = 240 L sortis
--   C2 : 99,5 cm → 99,5 cm = 0 L
--   Attendu : écart cuve 240 − 200 = 40 L, écart caisse 0 F, alerte.
--
-- Cas 3 · Vendeur à qui il manque 25 000 F (S1, 11/12/2026 matin)
--   Vendeur 1, P1 essence :  1 300 → 1 330 =  30 L × 3 200 F =  96 000 F, encaissé 96 000 F
--   Vendeur 2, P3 gasoil  :    550 →   650 = 100 L × 3 100 F = 310 000 F,
--                            encaissé 200 000 F espèces + 85 000 F mobile money = 285 000 F
--   C1 : 146,6 cm → 146,3 cm = 30 L ; C2 : 99,5 cm → 98,5 cm = 100 L
--   Attendu : écart cuve 0 L ; écart caisse du vendeur 2 = 25 000 F ; du poste = 25 000 F.
--
-- Cas 4 · Prix à la date du poste et remise à zéro du compteur (S1, 30/11/2026 matin)
--   Vendeur 1, P2 essence : 999 990 → 10 avec remise à zéro (max 999 999,99)
--     = (999 999,99 − 999 990) + 10 = 19,99 L × 3 000 F (prix de novembre) = 59 970 F
--   C1 : 50 cm (5 000 L) → 49,8 cm (4 980 L) = 20 L ; C2 : 50 → 50 cm.
--   Attendu : écart cuve 20 − 19,99 = 0,01 L ; écart caisse 0 F.
-- =====================================================================

begin;
\i supabase/tests/_donnees.sql

-- Outils de saisie (exécutés comme administrateur : on teste ici les CALCULS ;
-- les droits sont testés dans droits.sql).
create function test.poste(p_id uuid, p_date date, p_periode public.periode_poste) returns void
language sql as $$
  insert into public.postes (id, station_id, date_poste, periode, client_uuid)
  values (p_id, 'b0000000-0000-0000-0000-000000000001', p_date, p_periode, gen_random_uuid());
$$;

create function test.service(p_poste uuid, p_vendeur uuid, p_pistolet uuid,
                             p_debut numeric, p_fin numeric, p_remise boolean,
                             p_especes bigint, p_mobile bigint) returns uuid
language plpgsql as $$
declare v_service uuid := gen_random_uuid();
begin
  insert into public.affectations (poste_id, pistolet_id, vendeur_id, entreprise_id, station_id)
  values (p_poste, p_pistolet, p_vendeur,
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
  insert into public.services_vendeur (id, poste_id, vendeur_id, client_uuid, entreprise_id, station_id)
  values (v_service, p_poste, p_vendeur, gen_random_uuid(),
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
  insert into public.releves_index (service_id, pistolet_id, index_debut, index_fin, remise_zero,
                                    photo_debut, photo_fin, client_uuid, entreprise_id, station_id)
  values (v_service, p_pistolet, p_debut, p_fin, p_remise, 'debut.jpg', 'fin.jpg', gen_random_uuid(),
          'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
  if p_especes > 0 then
    insert into public.encaissements (service_id, moyen, montant, client_uuid, entreprise_id, station_id)
    values (v_service, 'especes', p_especes, gen_random_uuid(),
            'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
  end if;
  if p_mobile > 0 then
    insert into public.encaissements (service_id, moyen, montant, client_uuid, entreprise_id, station_id)
    values (v_service, 'mobile_money', p_mobile, gen_random_uuid(),
            'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
  end if;
  update public.services_vendeur set statut = 'caisse_rendue' where id = v_service;
  return v_service;
end $$;

create function test.jauges(p_poste uuid, p_cuve uuid, p_ouverture numeric, p_fermeture numeric) returns void
language sql as $$
  insert into public.jauges (poste_id, cuve_id, moment, mesure_cm, client_uuid, entreprise_id, station_id) values
    (p_poste, p_cuve, 'ouverture', p_ouverture, gen_random_uuid(),
     'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001'),
    (p_poste, p_cuve, 'fermeture', p_fermeture, gen_random_uuid(),
     'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
$$;

create function test.cloturer(p_poste uuid) returns void
language sql as $$
  update public.postes set statut = 'cloture' where id = p_poste;
$$;

-- ---- Cas 1 ---------------------------------------------------------------
select test.poste('10000000-0000-0000-0000-000000000001', '2026-12-10', 'matin');
select test.service('10000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000005',
                    'f0000000-0000-0000-0000-000000000001', 1000, 1100, false, 320000, 0);
select test.service('10000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000006',
                    'f0000000-0000-0000-0000-000000000003', 500, 550, false, 155000, 0);
select test.jauges('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 100, 99);
select test.jauges('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 100, 99.5);
select test.cloturer('10000000-0000-0000-0000-000000000001');

-- ---- Cas 2 ---------------------------------------------------------------
select test.poste('10000000-0000-0000-0000-000000000002', '2026-12-10', 'soir');
select test.service('10000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000005',
                    'f0000000-0000-0000-0000-000000000001', 1100, 1300, false, 640000, 0);
select test.jauges('10000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 99, 146.6);
select test.jauges('10000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002', 99.5, 99.5);
insert into public.livraisons (poste_id, cuve_id, litres, numero_bon, client_uuid, entreprise_id, station_id)
values ('10000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000001', 5000, 'BL-001',
        gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001');
select test.cloturer('10000000-0000-0000-0000-000000000002');

-- ---- Cas 3 ---------------------------------------------------------------
select test.poste('10000000-0000-0000-0000-000000000003', '2026-12-11', 'matin');
select test.service('10000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000005',
                    'f0000000-0000-0000-0000-000000000001', 1300, 1330, false, 96000, 0);
select test.service('10000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000006',
                    'f0000000-0000-0000-0000-000000000003', 550, 650, false, 200000, 85000);
select test.jauges('10000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 146.6, 146.3);
select test.jauges('10000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', 99.5, 98.5);
select test.cloturer('10000000-0000-0000-0000-000000000003');

-- ---- Cas 4 ---------------------------------------------------------------
select test.poste('10000000-0000-0000-0000-000000000004', '2026-11-30', 'matin');
select test.service('10000000-0000-0000-0000-000000000004', 'd0000000-0000-0000-0000-000000000005',
                    'f0000000-0000-0000-0000-000000000002', 999990, 10, true, 59970, 0);
select test.jauges('10000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', 50, 49.8);
select test.jauges('10000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000002', 50, 50);
select test.cloturer('10000000-0000-0000-0000-000000000004');

-- ---- Lecture des vues par la direction (la RLS s'applique) ---------------
select test.en_tant_que('dg_a');
set local role authenticated;

-- Cas 1
select test.egal((select litres_vendus_index from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), 150.00::numeric(12,2), 'cas 1 : 150 L vendus selon les index');
select test.egal((select litres_sortis_cuves from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), 150.00::numeric(12,2), 'cas 1 : 150 L sortis des cuves');
select test.egal((select ecart_cuve from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), 0.00::numeric(12,2), 'cas 1 : écart cuve 0 L');
select test.egal((select montant_attendu from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), 475000::bigint, 'cas 1 : 475 000 F attendus');
select test.egal((select ecart_caisse from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), 0::bigint, 'cas 1 : écart caisse 0 F');
select test.egal((select alerte from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000001'), false, 'cas 1 : pas d''alerte');

-- Cas 2
select test.egal((select litres_vendus_index from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000002'), 200.00::numeric(12,2), 'cas 2 : 200 L vendus selon les index');
select test.egal((select litres_sortis_cuves from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000002'), 240.00::numeric(12,2), 'cas 2 : 240 L sortis des cuves');
select test.egal((select ecart_cuve from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000002'), 40.00::numeric(12,2), 'cas 2 : 40 L manquants en cuve');
select test.egal((select ecart_litres from public.ecarts_cuves where poste_id = '10000000-0000-0000-0000-000000000002' and cuve_id = 'e0000000-0000-0000-0000-000000000001'), 40.00::numeric(12,2), 'cas 2 : les 40 L manquent dans la cuve C1');
select test.egal((select ecart_caisse from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000002'), 0::bigint, 'cas 2 : écart caisse 0 F');
select test.egal((select alerte from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000002'), true, 'cas 2 : alerte levée');

-- Cas 3
select test.egal((select ecart_cuve from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000003'), 0.00::numeric(12,2), 'cas 3 : écart cuve 0 L');
select test.egal((select montant_attendu from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000003' and vendeur_id = 'd0000000-0000-0000-0000-000000000006'), 310000::bigint, 'cas 3 : vendeur 2 doit 310 000 F');
select test.egal((select montant_encaisse from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000003' and vendeur_id = 'd0000000-0000-0000-0000-000000000006'), 285000::bigint, 'cas 3 : vendeur 2 a encaissé 285 000 F');
select test.egal((select ecart_caisse from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000003' and vendeur_id = 'd0000000-0000-0000-0000-000000000006'), 25000::bigint, 'cas 3 : il manque 25 000 F au vendeur 2');
select test.egal((select ecart_caisse from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000003' and vendeur_id = 'd0000000-0000-0000-0000-000000000005'), 0::bigint, 'cas 3 : vendeur 1 juste');
select test.egal((select ecart_caisse from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000003'), 25000::bigint, 'cas 3 : écart caisse du poste 25 000 F');
select test.egal((select alerte from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000003'), true, 'cas 3 : alerte levée');

-- Cas 4
select test.egal((select litres_vendus from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000004'), 19.99::numeric(12,2), 'cas 4 : remise à zéro, 19,99 L vendus');
select test.egal((select montant_attendu from public.ecarts_vendeurs where poste_id = '10000000-0000-0000-0000-000000000004'), 59970::bigint, 'cas 4 : prix de novembre (3 000 F) appliqué');
select test.egal((select ecart_cuve from public.ecarts_postes where poste_id = '10000000-0000-0000-0000-000000000004'), 0.01::numeric(12,2), 'cas 4 : écart cuve 0,01 L');

-- Après les clôtures, chaque pistolet garde son dernier index.
reset role;
select test.egal((select dernier_index from public.pistolets where id = 'f0000000-0000-0000-0000-000000000001'), 1330.00::numeric(12,2), 'P1 garde son dernier index (1 330)');
select test.egal((select dernier_index from public.pistolets where id = 'f0000000-0000-0000-0000-000000000003'), 650.00::numeric(12,2), 'P3 garde son dernier index (650)');

-- Le barème par interpolation.
select test.egal(prive.litres_du_bareme('[{"cm":0,"litres":0},{"cm":200,"litres":20000}]', 37.5), 3750.00::numeric, 'barème : 37,5 cm = 3 750 L');
select test.refuse($$select prive.litres_du_bareme('[{"cm":0,"litres":0},{"cm":200,"litres":20000}]', 250)$$, 'barème : mesure hors barème refusée');
select test.refuse($$select prive.litres_du_bareme('[]', 10)$$, 'barème : barème vide refusé');

-- Index de fin inférieur sans remise à zéro : refusé.
select test.refuse($$
  insert into public.postes (id, station_id, date_poste, periode, client_uuid)
  values ('10000000-0000-0000-0000-000000000009', 'b0000000-0000-0000-0000-000000000001', '2026-12-12', 'matin', gen_random_uuid());
  select test.service('10000000-0000-0000-0000-000000000009', 'd0000000-0000-0000-0000-000000000005',
                      'f0000000-0000-0000-0000-000000000001', 1330, 1200, false, 0, 0);
$$, 'index de fin inférieur sans remise à zéro');

\echo 'ecarts.sql : tous les cas passent.'
rollback;
