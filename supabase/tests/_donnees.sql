-- =====================================================================
-- Données de test communes (chargées par ecarts.sql et droits.sql,
-- dans une transaction annulée à la fin). Base locale uniquement.
--
-- Entreprise A (a…01) : station S1 Gombe (b…01), station S2 Limete (b…02)
-- Entreprise B (a…02) : station S3 (b…03)
--
-- Utilisateurs (c…NN) et membres (d…NN) :
--   01 dg_a (directeur général A)   02 compta_a (comptable A)
--   03 chef_s1                      04 chef_s2
--   05 vendeur1 (S1)                06 vendeur2 (S1)
--   07 vendeur3 (S2)                08 dg_b (directeur général B)
--   09 vendeur_b (S3)
--
-- Cuves (e…0N) : C1 essence S1, C2 gasoil S1, C3 essence S2, C4 essence S3.
--   Barème simple : 100 litres par cm (0 cm = 0 L, 200 cm = 20 000 L).
-- Pistolets (f…0N) : P1 et P2 sur C1, P3 sur C2, P4 sur C3, P5 sur C4.
-- Prix A : essence 3 000 F (dès 01/01/2026) puis 3 200 F (dès 01/12/2026),
--          gasoil 3 100 F (dès 01/01/2026). Prix B : essence 2 900 F.
-- =====================================================================

-- ---- Outils de test ----------------------------------------------------
create schema test;
grant usage on schema test to authenticated, anon;

-- Se faire passer pour un utilisateur (par son nom court).
create function test.en_tant_que(p_nom text) returns void
language plpgsql as $$
declare v uuid;
begin
  select id into v from auth.users where email = p_nom || '@test.cd';
  if v is null then raise exception 'Utilisateur de test inconnu : %', p_nom; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
end $$;

-- Vérifier une égalité.
create function test.egal(p_obtenu anyelement, p_attendu anyelement, p_message text) returns void
language plpgsql as $$
begin
  if p_obtenu is distinct from p_attendu then
    raise exception 'ÉCHEC « % » : obtenu %, attendu %', p_message, p_obtenu, p_attendu;
  end if;
  raise notice 'ok  %', p_message;
end $$;

-- Vérifier qu'une instruction est refusée.
create function test.refuse(p_sql text, p_message text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'ok  % (refusé : %)', p_message, sqlerrm;
    return;
  end;
  raise exception 'ÉCHEC « % » : l''instruction aurait dû être refusée : %', p_message, p_sql;
end $$;

-- Exécuter et rendre le nombre de lignes touchées (0 = la RLS a filtré).
create function test.lignes(p_sql text) returns bigint
language plpgsql as $$
declare n bigint;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;

grant execute on all functions in schema test to authenticated, anon;

-- ---- Entreprises, stations, comptes -------------------------------------
insert into public.entreprises (id, nom) values
  ('a0000000-0000-0000-0000-000000000001', 'Entreprise A'),
  ('a0000000-0000-0000-0000-000000000002', 'Entreprise B');

insert into public.stations (id, entreprise_id, nom, ville) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'S1 Gombe', 'Kinshasa'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'S2 Limete', 'Kinshasa'),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 'S3', 'Lubumbashi');

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000001', 'dg_a@test.cd'),
  ('c0000000-0000-0000-0000-000000000002', 'compta_a@test.cd'),
  ('c0000000-0000-0000-0000-000000000003', 'chef_s1@test.cd'),
  ('c0000000-0000-0000-0000-000000000004', 'chef_s2@test.cd'),
  ('c0000000-0000-0000-0000-000000000005', 'vendeur1@test.cd'),
  ('c0000000-0000-0000-0000-000000000006', 'vendeur2@test.cd'),
  ('c0000000-0000-0000-0000-000000000007', 'vendeur3@test.cd'),
  ('c0000000-0000-0000-0000-000000000008', 'dg_b@test.cd'),
  ('c0000000-0000-0000-0000-000000000009', 'vendeur_b@test.cd');

insert into public.membres (id, entreprise_id, user_id, role, matricule, nom_complet, station_id) values
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'directeur_general', 'A-DG', 'DG A', null),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'comptable', 'A-CPT', 'Comptable A', null),
  ('d0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'chef_site', 'A-CS1', 'Chef S1', 'b0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000004', 'chef_site', 'A-CS2', 'Chef S2', 'b0000000-0000-0000-0000-000000000002'),
  ('d0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000005', 'vendeur', 'A-V1', 'Vendeur 1', 'b0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000006', 'vendeur', 'A-V2', 'Vendeur 2', 'b0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000007', 'vendeur', 'A-V3', 'Vendeur 3', 'b0000000-0000-0000-0000-000000000002'),
  ('d0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000008', 'directeur_general', 'B-DG', 'DG B', null),
  ('d0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000009', 'vendeur', 'B-V1', 'Vendeur B', 'b0000000-0000-0000-0000-000000000003');

-- ---- Cuves, pistolets, prix ---------------------------------------------
insert into public.cuves (id, station_id, nom, produit, capacite_litres, bareme) values
  ('e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'C1', 'essence', 20000, '[{"cm":0,"litres":0},{"cm":100,"litres":10000},{"cm":200,"litres":20000}]'),
  ('e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'C2', 'gasoil',  20000, '[{"cm":0,"litres":0},{"cm":100,"litres":10000},{"cm":200,"litres":20000}]'),
  ('e0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 'C3', 'essence', 20000, '[{"cm":0,"litres":0},{"cm":200,"litres":20000}]'),
  ('e0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000003', 'C4', 'essence', 20000, '[{"cm":0,"litres":0},{"cm":200,"litres":20000}]');

insert into public.pistolets (id, station_id, cuve_id, numero, dernier_index, index_max) values
  ('f0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'P1', 1000, 999999.99),
  ('f0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', 'P2', 0, 999999.99),
  ('f0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002', 'P3', 500, 999999.99),
  ('f0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000003', 'P4', 0, 999999.99),
  ('f0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000004', 'P5', 0, 999999.99);

insert into public.prix_produits (entreprise_id, produit, prix_litre, depuis) values
  ('a0000000-0000-0000-0000-000000000001', 'essence', 3000, '2026-01-01'),
  ('a0000000-0000-0000-0000-000000000001', 'essence', 3200, '2026-12-01'),
  ('a0000000-0000-0000-0000-000000000001', 'gasoil',  3100, '2026-01-01'),
  ('a0000000-0000-0000-0000-000000000002', 'essence', 2900, '2026-01-01');
