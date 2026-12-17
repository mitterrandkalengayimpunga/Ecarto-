-- =====================================================================
-- 0006_suivi_stations.sql · Agents comptables et suivi en temps réel
--
-- 1. L'agent comptable n'a pas de station « à lui » (station_id vide) :
--    la direction l'affecte à une ou plusieurs stations (stations_suivies).
-- 2. prive.suit_station() : vrai pour la direction (toute l'entreprise) et
--    pour un agent comptable actif affecté à cette station.
-- 3. Les policies de LECTURE passent de est_direction() à suit_station().
--    Les policies d'ÉCRITURE ne changent pas : est_direction() ne compte
--    que les 3 rôles de la direction, donc l'agent ne modifie rien.
-- 4. Temps réel : les tables de saisie et le journal sont publiés vers
--    Supabase Realtime. Chaque abonné ne reçoit que les lignes que la RLS
--    lui permet de lire.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Membres : l'agent comptable n'a pas de station propre
-- ---------------------------------------------------------------------

alter table public.membres drop constraint membres_station_selon_role;
alter table public.membres add constraint membres_station_selon_role check (
  (role in ('vendeur', 'chef_site') and station_id is not null)
  or (role in ('comptable', 'directeur_financier', 'directeur_general', 'agent_comptable')
      and station_id is null)
);


-- ---------------------------------------------------------------------
-- 2. Stations suivies par chaque agent comptable
-- ---------------------------------------------------------------------

create table public.stations_suivies (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  membre_id uuid not null references public.membres(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  cree_le timestamptz not null default now(),
  unique (membre_id, station_id)
);
create index on public.stations_suivies (station_id);
create index on public.stations_suivies (entreprise_id);
comment on table public.stations_suivies is 'Stations qu''un agent comptable peut suivre. Gérée par la direction.';

-- L'entreprise vient de la station ; le membre doit être un agent comptable
-- de la même entreprise.
create function prive.coherence_stations_suivies()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select s.entreprise_id into new.entreprise_id
  from public.stations s where s.id = new.station_id;
  if new.entreprise_id is null then
    raise exception 'Station inconnue.';
  end if;
  if not exists (
    select 1 from public.membres m
    where m.id = new.membre_id
      and m.entreprise_id = new.entreprise_id
      and m.role = 'agent_comptable') then
    raise exception 'Seul un agent comptable de cette entreprise est affecté à une station.';
  end if;
  return new;
end;
$$;
create trigger a_coherence before insert or update on public.stations_suivies
  for each row execute function prive.coherence_stations_suivies();
create trigger z_journal after insert or update or delete on public.stations_suivies
  for each row execute function prive.journaliser();

-- Un agent qui change de rôle perd ses affectations : on refuse plutôt
-- de laisser des lignes orphelines.
create function prive.role_agent_et_suivi()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'agent_comptable' and new.role <> 'agent_comptable'
     and exists (select 1 from public.stations_suivies ss where ss.membre_id = new.id) then
    raise exception 'Retirez d''abord les stations suivies par cet agent comptable.';
  end if;
  return new;
end;
$$;
create trigger b_role_agent before update on public.membres
  for each row execute function prive.role_agent_et_suivi();


-- ---------------------------------------------------------------------
-- 3. Qui suit une station
-- ---------------------------------------------------------------------

create function prive.suit_station(p_entreprise uuid, p_station uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select prive.est_direction(p_entreprise)
      or exists (
        select 1
        from public.stations_suivies ss
        join public.membres m on m.id = ss.membre_id
        where ss.entreprise_id = p_entreprise
          and ss.station_id = p_station
          and m.user_id = (select auth.uid())
          and m.actif
          and m.role = 'agent_comptable')
$$;
grant execute on function prive.suit_station(uuid, uuid) to authenticated, service_role;


-- ---------------------------------------------------------------------
-- 4. RLS de stations_suivies
-- ---------------------------------------------------------------------

alter table public.stations_suivies enable row level security;

create policy suivies_lecture on public.stations_suivies for select to authenticated
  using (prive.est_direction(entreprise_id) or membre_id = prive.mon_membre_id(entreprise_id));
create policy suivies_ajout on public.stations_suivies for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy suivies_modification on public.stations_suivies for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy suivies_suppression on public.stations_suivies for delete to authenticated
  using (prive.est_direction(entreprise_id));

revoke all on public.stations_suivies from anon;
revoke truncate, references, trigger on public.stations_suivies from authenticated;
grant select, insert, update, delete on public.stations_suivies to authenticated;


-- ---------------------------------------------------------------------
-- 5. Lecture : direction OU agent comptable affecté à la station
-- ---------------------------------------------------------------------

drop policy stations_lecture on public.stations;
create policy stations_lecture on public.stations for select to authenticated
  using (prive.suit_station(entreprise_id, id) or prive.est_chef_de(entreprise_id, id));

drop policy membres_lecture on public.membres;
create policy membres_lecture on public.membres for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or user_id = (select auth.uid())
    or (role = 'vendeur' and prive.est_chef_de(entreprise_id, station_id))
    or (station_id is not null and prive.suit_station(entreprise_id, station_id)));

drop policy cuves_lecture on public.cuves;
create policy cuves_lecture on public.cuves for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_cuves()));

drop policy pistolets_lecture on public.pistolets;
create policy pistolets_lecture on public.pistolets for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_pistolets()));

-- Les prix valent pour toute l'entreprise : l'agent les lit tous.
drop policy prix_lecture on public.prix_produits;
create policy prix_lecture on public.prix_produits for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.mon_role(entreprise_id) in ('chef_site', 'agent_comptable')
    or produit in (select prive.mes_produits(entreprise_id)));

drop policy postes_lecture on public.postes;
create policy postes_lecture on public.postes for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_postes()));

drop policy affectations_lecture on public.affectations;
create policy affectations_lecture on public.affectations for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));

drop policy services_lecture on public.services_vendeur;
create policy services_lecture on public.services_vendeur for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));

drop policy releves_lecture on public.releves_index;
create policy releves_lecture on public.releves_index for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id));

drop policy jauges_lecture on public.jauges;
create policy jauges_lecture on public.jauges for select to authenticated
  using (prive.suit_station(entreprise_id, station_id) or prive.est_chef_de(entreprise_id, station_id));

drop policy livraisons_lecture on public.livraisons;
create policy livraisons_lecture on public.livraisons for select to authenticated
  using (prive.suit_station(entreprise_id, station_id) or prive.est_chef_de(entreprise_id, station_id));

drop policy encaissements_lecture on public.encaissements;
create policy encaissements_lecture on public.encaissements for select to authenticated
  using (
    prive.suit_station(entreprise_id, station_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id));

drop policy corrections_lecture on public.corrections;
create policy corrections_lecture on public.corrections for select to authenticated
  using (prive.suit_station(entreprise_id, station_id) or prive.est_chef_de(entreprise_id, station_id));

drop policy photos_lecture on storage.objects;
create policy photos_lecture on storage.objects for select to authenticated
  using (
    bucket_id = 'photos'
    and (
      prive.suit_station(prive.uuid_ou_null((storage.foldername(name))[1]),
                         prive.uuid_ou_null((storage.foldername(name))[2]))
      or prive.est_chef_de(prive.uuid_ou_null((storage.foldername(name))[1]),
                           prive.uuid_ou_null((storage.foldername(name))[2]))
      or owner_id = (select auth.uid())::text
    ));


-- ---------------------------------------------------------------------
-- 6. Temps réel
-- La direction suit l'activité des stations (journal) au moment où elle
-- se produit ; chacun voit ses tableaux se mettre à jour seuls.
-- ---------------------------------------------------------------------

alter publication supabase_realtime add table
  public.postes,
  public.services_vendeur,
  public.releves_index,
  public.jauges,
  public.livraisons,
  public.encaissements,
  public.corrections,
  public.journal_audit;
