-- =====================================================================
-- 0002_ecarto.sql · Le détecteur d'écarts
--
-- Contenu :
--   1. Types (énumérations)
--   2. Tables
--   3. Fonctions de droits (schéma prive, security definer)
--   4. Triggers : entreprise imposée, cohérence, verrous, calculs, journal
--   5. Corrections tracées
--   6. RLS : 4 policies par table
--   7. Vues des écarts (security_invoker)
--   8. Stockage des photos
--
-- Rôles :
--   TERRAIN   vendeur (ses propres saisies), chef_site (sa station)
--   DIRECTION comptable, directeur_financier, directeur_general (toute l'entreprise)
--
-- Plan validé : docs/plan-0002.md
-- =====================================================================


-- =====================================================================
-- 1. TYPES
-- =====================================================================

create type public.role_membre as enum
  ('vendeur', 'chef_site', 'comptable', 'directeur_financier', 'directeur_general');
create type public.produit as enum ('essence', 'gasoil', 'petrole');
create type public.periode_poste as enum ('matin', 'soir', 'nuit');
create type public.statut_poste as enum ('ouvert', 'cloture');
create type public.statut_service as enum ('en_cours', 'caisse_rendue');
create type public.moment_jauge as enum ('ouverture', 'fermeture');
create type public.moyen_paiement as enum ('especes', 'mobile_money', 'carte', 'bon_credit');
create type public.statut_correction as enum ('en_attente', 'validee', 'refusee');


-- =====================================================================
-- 2. TABLES
-- entreprise_id (et station_id pour les saisies) sont IMPOSÉS par trigger
-- à partir du parent : la valeur envoyée par le téléphone est ignorée.
-- =====================================================================

-- Une entreprise cliente (2 à 10 stations).
create table public.entreprises (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(trim(nom)) > 0),
  devise text not null default 'CDF',
  fuseau text not null default 'Africa/Kinshasa',
  -- Seuils d'alerte (réglages de la direction)
  seuil_cuve_pct numeric(5,2) not null default 0.50 check (seuil_cuve_pct >= 0),
  seuil_caisse bigint not null default 0 check (seuil_caisse >= 0),
  cree_le timestamptz not null default now()
);
comment on table public.entreprises is 'Entreprise cliente. Aucune donnée ne circule entre deux entreprises.';
comment on column public.entreprises.seuil_cuve_pct is 'Écart cuve toléré, en % des litres vendus (hypothèse : 0,5 %).';
comment on column public.entreprises.seuil_caisse is 'Écart caisse toléré par vendeur, en francs.';

create table public.stations (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  nom text not null check (length(trim(nom)) > 0),
  ville text,
  adresse text,
  cree_le timestamptz not null default now(),
  unique (id, entreprise_id)
);

-- Un membre relie un compte (auth.users) à une entreprise, avec un rôle.
create table public.membres (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  role public.role_membre not null,
  matricule text not null check (length(trim(matricule)) > 0),
  nom_complet text not null check (length(trim(nom_complet)) > 0),
  station_id uuid references public.stations(id) on delete restrict,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  unique (entreprise_id, user_id),
  unique (entreprise_id, matricule),
  -- Terrain : une station obligatoire. Direction : aucune station.
  constraint membres_station_selon_role check (
    (role in ('vendeur', 'chef_site') and station_id is not null)
    or (role in ('comptable', 'directeur_financier', 'directeur_general') and station_id is null)
  )
);
comment on table public.membres is 'Un membre n''est jamais supprimé : il est désactivé (actif = false).';

create table public.cuves (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  nom text,
  produit public.produit not null,
  capacite_litres numeric(12,2) not null check (capacite_litres > 0),
  bareme jsonb not null default '[]'::jsonb check (jsonb_typeof(bareme) = 'array'),
  cree_le timestamptz not null default now()
);
comment on column public.cuves.bareme is 'Barème de jaugeage : liste de {"cm": n, "litres": n}, croissante.';

create table public.pistolets (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  cuve_id uuid not null references public.cuves(id) on delete restrict,
  numero text not null,
  dernier_index numeric(12,2) not null default 0 check (dernier_index >= 0),
  index_max numeric(12,2) check (index_max > 0),
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  unique (station_id, numero)
);
comment on column public.pistolets.index_max is 'Valeur à laquelle le compteur repasse à zéro.';

create table public.prix_produits (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  produit public.produit not null,
  prix_litre bigint not null check (prix_litre > 0),
  depuis date not null,
  cree_le timestamptz not null default now(),
  unique (entreprise_id, produit, depuis)
);
comment on table public.prix_produits is 'Prix du litre en francs entiers, valable à partir de « depuis ».';

create table public.postes (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  chef_site_id uuid references public.membres(id) on delete restrict,
  date_poste date not null,
  periode public.periode_poste not null,
  statut public.statut_poste not null default 'ouvert',
  observation text,
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  cloture_le timestamptz,
  cloture_par uuid references public.membres(id) on delete restrict,
  cree_le timestamptz not null default now(),
  unique (station_id, date_poste, periode)
);
comment on column public.postes.saisi_le is 'Heure du téléphone.';
comment on column public.postes.recu_le is 'Heure de réception par le serveur.';

create table public.affectations (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  poste_id uuid not null references public.postes(id) on delete restrict,
  pistolet_id uuid not null references public.pistolets(id) on delete restrict,
  vendeur_id uuid not null references public.membres(id) on delete restrict,
  cree_le timestamptz not null default now(),
  unique (poste_id, pistolet_id)
);

create table public.services_vendeur (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  poste_id uuid not null references public.postes(id) on delete restrict,
  vendeur_id uuid not null references public.membres(id) on delete restrict,
  statut public.statut_service not null default 'en_cours',
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  rendu_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (poste_id, vendeur_id)
);

create table public.releves_index (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  service_id uuid not null references public.services_vendeur(id) on delete restrict,
  pistolet_id uuid not null references public.pistolets(id) on delete restrict,
  index_debut numeric(12,2) not null check (index_debut >= 0),
  index_fin numeric(12,2) check (index_fin >= 0),
  photo_debut text,
  photo_fin text,
  remise_zero boolean not null default false,
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  cree_le timestamptz not null default now(),
  unique (service_id, pistolet_id)
);
comment on column public.releves_index.remise_zero is 'Compteur repassé à zéro pendant le service. Signalé par le chef de site seulement.';

create table public.jauges (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  poste_id uuid not null references public.postes(id) on delete restrict,
  cuve_id uuid not null references public.cuves(id) on delete restrict,
  moment public.moment_jauge not null,
  mesure_cm numeric(8,2) not null check (mesure_cm >= 0),
  litres numeric(12,2) not null default 0,
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  cree_le timestamptz not null default now(),
  unique (poste_id, cuve_id, moment)
);
comment on column public.jauges.litres is 'Calculé par la base à partir du barème. La valeur envoyée est ignorée.';

create table public.livraisons (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  poste_id uuid not null references public.postes(id) on delete restrict,
  cuve_id uuid not null references public.cuves(id) on delete restrict,
  litres numeric(12,2) not null check (litres > 0),
  numero_bon text not null,
  photo_bon text,
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);

create table public.encaissements (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  service_id uuid not null references public.services_vendeur(id) on delete restrict,
  moyen public.moyen_paiement not null,
  montant bigint not null check (montant >= 0),
  client_uuid uuid not null unique,
  saisi_le timestamptz,
  recu_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);

create table public.corrections (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  station_id uuid not null references public.stations(id) on delete restrict,
  poste_id uuid not null references public.postes(id) on delete restrict,
  table_cible text not null
    check (table_cible in ('releves_index', 'jauges', 'livraisons', 'encaissements')),
  ligne_id uuid not null,
  ancienne_valeur jsonb not null default '{}'::jsonb,
  nouvelle_valeur jsonb not null check (jsonb_typeof(nouvelle_valeur) = 'object'),
  raison text not null check (length(trim(raison)) > 0),
  demandee_par uuid references public.membres(id) on delete restrict,
  validee_par uuid references public.membres(id) on delete restrict,
  valide_le timestamptz,
  statut public.statut_correction not null default 'en_attente',
  cree_le timestamptz not null default now()
);
comment on column public.corrections.ancienne_valeur is 'Relevée par la base au moment de la demande.';

-- Le journal d'audit : on n'y efface rien, on n'y modifie rien.
create table public.journal_audit (
  id bigint generated always as identity primary key,
  entreprise_id uuid references public.entreprises(id) on delete restrict,
  user_id uuid,
  action text not null,
  table_cible text not null,
  ligne_id text,
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);

-- Index sur les clés étrangères et les filtres fréquents.
create index on public.stations (entreprise_id);
create index on public.membres (user_id);
create index on public.membres (station_id);
create index on public.cuves (station_id);
create index on public.pistolets (station_id);
create index on public.pistolets (cuve_id);
create index on public.prix_produits (entreprise_id, produit, depuis desc);
create index on public.postes (entreprise_id, date_poste desc);
create index on public.postes (station_id, statut);
create index on public.affectations (vendeur_id);
create index on public.affectations (pistolet_id);
create index on public.services_vendeur (vendeur_id);
create index on public.services_vendeur (station_id);
create index on public.releves_index (pistolet_id);
create index on public.releves_index (station_id);
create index on public.jauges (cuve_id);
create index on public.jauges (station_id);
create index on public.livraisons (poste_id);
create index on public.livraisons (cuve_id);
create index on public.encaissements (service_id);
create index on public.encaissements (station_id);
create index on public.corrections (entreprise_id, statut);
create index on public.corrections (poste_id);
create index on public.journal_audit (entreprise_id, cree_le desc);


-- =====================================================================
-- 3. FONCTIONS DE DROITS (schéma prive)
-- security definer : elles lisent membres sans repasser par la RLS
-- (sinon la RLS de membres s'appellerait elle-même).
-- search_path vide : chaque objet est nommé avec son schéma.
-- Seuls les membres ACTIFS comptent.
-- =====================================================================

-- Rôle de l'utilisateur connecté dans une entreprise (null si aucun).
create function prive.mon_role(p_entreprise uuid)
returns public.role_membre
language sql stable security definer set search_path = ''
as $$
  select m.role
  from public.membres m
  where m.entreprise_id = p_entreprise
    and m.user_id = (select auth.uid())
    and m.actif
$$;

-- Vrai pour comptable, directeur financier et directeur général.
create function prive.est_direction(p_entreprise uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    prive.mon_role(p_entreprise) in ('comptable', 'directeur_financier', 'directeur_general'),
    false)
$$;

-- Station du vendeur ou du chef de site connecté (null pour la direction).
create function prive.ma_station(p_entreprise uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.station_id
  from public.membres m
  where m.entreprise_id = p_entreprise
    and m.user_id = (select auth.uid())
    and m.actif
$$;

-- Identifiant de membre de l'utilisateur connecté.
create function prive.mon_membre_id(p_entreprise uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.id
  from public.membres m
  where m.entreprise_id = p_entreprise
    and m.user_id = (select auth.uid())
    and m.actif
$$;

-- Vrai si l'utilisateur est chef de site actif de CETTE station.
create function prive.est_chef_de(p_entreprise uuid, p_station uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.membres m
    where m.entreprise_id = p_entreprise
      and m.user_id = (select auth.uid())
      and m.actif
      and m.role = 'chef_site'
      and m.station_id = p_station)
$$;

-- Vrai si ce service appartient au vendeur connecté (actif).
create function prive.est_mon_service(p_service uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.services_vendeur s
    join public.membres m on m.id = s.vendeur_id
    where s.id = p_service
      and m.user_id = (select auth.uid())
      and m.actif)
$$;

-- Pistolets affectés au vendeur connecté (tous ses postes : son récapitulatif
-- reste consultable après la remise de sa caisse).
create function prive.mes_pistolets()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct a.pistolet_id
  from public.affectations a
  join public.membres m on m.id = a.vendeur_id
  where m.user_id = (select auth.uid()) and m.actif and m.role = 'vendeur'
$$;

-- Postes où le vendeur connecté est affecté ou a un service.
create function prive.mes_postes()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select a.poste_id
  from public.affectations a
  join public.membres m on m.id = a.vendeur_id
  where m.user_id = (select auth.uid()) and m.actif and m.role = 'vendeur'
  union
  select s.poste_id
  from public.services_vendeur s
  join public.membres m on m.id = s.vendeur_id
  where m.user_id = (select auth.uid()) and m.actif and m.role = 'vendeur'
$$;

-- Cuves des pistolets du vendeur connecté.
create function prive.mes_cuves()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct p.cuve_id
  from public.pistolets p
  where p.id in (select prive.mes_pistolets())
$$;

-- Produits que le vendeur connecté vend (pour lire leur prix, et seulement eux).
create function prive.mes_produits(p_entreprise uuid)
returns setof public.produit
language sql stable security definer set search_path = ''
as $$
  select distinct c.produit
  from public.cuves c
  where c.entreprise_id = p_entreprise
    and c.id in (select prive.mes_cuves())
$$;

-- Conversion d'une mesure en cm en litres, par interpolation linéaire
-- entre deux points du barème. Erreur si le barème manque ou si la
-- mesure sort du barème.
create function prive.litres_du_bareme(p_bareme jsonb, p_cm numeric)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare
  v_prec_cm numeric;
  v_prec_l numeric;
  v_cm numeric;
  v_l numeric;
  v_point jsonb;
begin
  if p_bareme is null or jsonb_array_length(p_bareme) < 2 then
    raise exception 'Barème de jaugeage manquant pour cette cuve (au moins 2 points).'
      using errcode = 'P0001';
  end if;

  for v_point in
    select e from jsonb_array_elements(p_bareme) e order by (e->>'cm')::numeric
  loop
    v_cm := (v_point->>'cm')::numeric;
    v_l := (v_point->>'litres')::numeric;
    if v_cm = p_cm then
      return round(v_l, 2);
    end if;
    if v_cm > p_cm then
      if v_prec_cm is null then
        exit; -- mesure sous le premier point
      end if;
      return round(v_prec_l + (v_l - v_prec_l) * (p_cm - v_prec_cm) / (v_cm - v_prec_cm), 2);
    end if;
    v_prec_cm := v_cm;
    v_prec_l := v_l;
  end loop;

  raise exception 'Mesure de % cm hors du barème de la cuve.', p_cm using errcode = 'P0001';
end;
$$;

-- Vrai seulement pendant l'application d'une correction validée, et
-- seulement pour une modification déclenchée par la base elle-même
-- (profondeur de trigger > 1). Un utilisateur ne peut pas l'activer
-- par une requête directe.
create function prive.correction_en_cours()
returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(current_setting('ecarto.correction', true), '') = 'on'
     and pg_trigger_depth() > 1
$$;

grant execute on all functions in schema prive to authenticated, service_role;


-- =====================================================================
-- 4. TRIGGERS
-- =====================================================================

-- ---------------------------------------------------------------------
-- 4.1 Entreprise et station imposées, cohérence des liens.
-- Une ligne ne peut jamais pointer vers une autre entreprise, ni un
-- vendeur vers un pistolet d'une autre station.
-- ---------------------------------------------------------------------

create function prive.coherence_membres()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.entreprise_id <> old.entreprise_id or new.user_id <> old.user_id then
      raise exception 'Un membre ne change ni d''entreprise ni de compte.';
    end if;
  end if;
  if new.station_id is not null and not exists (
    select 1 from public.stations s
    where s.id = new.station_id and s.entreprise_id = new.entreprise_id) then
    raise exception 'Cette station n''appartient pas à l''entreprise.';
  end if;
  -- Garder au moins un membre actif de la direction.
  if tg_op = 'UPDATE'
     and old.actif and old.role in ('comptable', 'directeur_financier', 'directeur_general')
     and (not new.actif or new.role not in ('comptable', 'directeur_financier', 'directeur_general'))
     and not exists (
       select 1 from public.membres m
       where m.entreprise_id = new.entreprise_id and m.id <> new.id and m.actif
         and m.role in ('comptable', 'directeur_financier', 'directeur_general')) then
    raise exception 'L''entreprise doit garder au moins un membre actif de la direction.';
  end if;
  return new;
end;
$$;

create function prive.coherence_station_enfant()
returns trigger
language plpgsql security definer set search_path = ''
as $$
-- cuves, pistolets : l'entreprise vient de la station.
begin
  select s.entreprise_id into new.entreprise_id
  from public.stations s where s.id = new.station_id;
  if new.entreprise_id is null then
    raise exception 'Station inconnue.';
  end if;
  -- Conditions imbriquées : PL/pgSQL évaluerait new.cuve_id même sur une cuve.
  if tg_table_name = 'pistolets' then
    if not exists (
      select 1 from public.cuves c
      where c.id = new.cuve_id and c.station_id = new.station_id) then
      raise exception 'Le pistolet doit tirer dans une cuve de sa station.';
    end if;
  end if;
  return new;
end;
$$;

create function prive.coherence_postes()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select s.entreprise_id into new.entreprise_id
  from public.stations s where s.id = new.station_id;
  if new.entreprise_id is null then
    raise exception 'Station inconnue.';
  end if;
  if tg_op = 'INSERT' then
    new.statut := 'ouvert';
    new.recu_le := now();
    new.cloture_le := null;
    new.cloture_par := null;
    -- Le chef de site qui ouvre le poste en devient le responsable.
    if new.chef_site_id is null then
      new.chef_site_id := (
        select m.id from public.membres m
        where m.entreprise_id = new.entreprise_id
          and m.user_id = auth.uid() and m.actif and m.role = 'chef_site');
    end if;
  elsif new.station_id <> old.station_id or new.client_uuid <> old.client_uuid then
    raise exception 'Un poste ne change pas de station.';
  end if;
  if new.chef_site_id is not null and not exists (
    select 1 from public.membres m
    where m.id = new.chef_site_id and m.role = 'chef_site'
      and m.station_id = new.station_id) then
    raise exception 'Le chef de site doit être celui de cette station.';
  end if;
  return new;
end;
$$;

create function prive.coherence_enfant_poste()
returns trigger
language plpgsql security definer set search_path = ''
as $$
-- affectations, services_vendeur, jauges, livraisons, corrections :
-- l'entreprise et la station viennent du poste.
declare
  v_entreprise uuid;
  v_station uuid;
begin
  select p.entreprise_id, p.station_id into v_entreprise, v_station
  from public.postes p where p.id = new.poste_id;
  if v_entreprise is null then
    raise exception 'Poste inconnu.';
  end if;
  if tg_op = 'UPDATE' and new.poste_id <> old.poste_id then
    raise exception 'Une saisie ne change pas de poste.';
  end if;
  new.entreprise_id := v_entreprise;
  new.station_id := v_station;

  if tg_table_name = 'affectations' then
    if not exists (select 1 from public.pistolets p
                   where p.id = new.pistolet_id and p.station_id = v_station and p.actif) then
      raise exception 'Ce pistolet n''est pas un pistolet actif de la station du poste.';
    end if;
    if not exists (select 1 from public.membres m
                   where m.id = new.vendeur_id and m.role = 'vendeur' and m.actif
                     and m.station_id = v_station) then
      raise exception 'Ce vendeur n''est pas un vendeur actif de la station du poste.';
    end if;

  elsif tg_table_name = 'services_vendeur' then
    if not exists (select 1 from public.membres m
                   where m.id = new.vendeur_id and m.role = 'vendeur' and m.actif
                     and m.station_id = v_station) then
      raise exception 'Ce vendeur n''est pas un vendeur actif de la station du poste.';
    end if;
    if tg_op = 'INSERT' then
      if not exists (select 1 from public.affectations a
                     where a.poste_id = new.poste_id and a.vendeur_id = new.vendeur_id) then
        raise exception 'Aucun pistolet n''est affecté à ce vendeur pour ce poste.';
      end if;
      new.statut := 'en_cours';
      new.rendu_le := null;
      new.recu_le := now();
    elsif new.vendeur_id <> old.vendeur_id then
      raise exception 'Un service ne change pas de vendeur.';
    end if;

  elsif tg_table_name in ('jauges', 'livraisons') then
    if not exists (select 1 from public.cuves c
                   where c.id = new.cuve_id and c.station_id = v_station) then
      raise exception 'Cette cuve n''est pas une cuve de la station du poste.';
    end if;
  end if;
  return new;
end;
$$;

create function prive.coherence_enfant_service()
returns trigger
language plpgsql security definer set search_path = ''
as $$
-- releves_index, encaissements : l'entreprise et la station viennent du service.
declare
  v_entreprise uuid;
  v_station uuid;
  v_poste uuid;
  v_vendeur uuid;
begin
  select s.entreprise_id, s.station_id, s.poste_id, s.vendeur_id
    into v_entreprise, v_station, v_poste, v_vendeur
  from public.services_vendeur s where s.id = new.service_id;
  if v_entreprise is null then
    raise exception 'Service inconnu.';
  end if;
  if tg_op = 'UPDATE' and new.service_id <> old.service_id then
    raise exception 'Une saisie ne change pas de service.';
  end if;
  new.entreprise_id := v_entreprise;
  new.station_id := v_station;

  if tg_table_name = 'releves_index' then
    if tg_op = 'UPDATE' and new.pistolet_id <> old.pistolet_id then
      raise exception 'Un relevé ne change pas de pistolet.';
    end if;
    if not exists (select 1 from public.affectations a
                   where a.poste_id = v_poste and a.pistolet_id = new.pistolet_id
                     and a.vendeur_id = v_vendeur) then
      raise exception 'Ce pistolet n''est pas affecté à ce vendeur pour ce poste.';
    end if;
  end if;
  return new;
end;
$$;

create trigger a_coherence before insert or update on public.membres
  for each row execute function prive.coherence_membres();
create trigger a_coherence before insert or update on public.cuves
  for each row execute function prive.coherence_station_enfant();
create trigger a_coherence before insert or update on public.pistolets
  for each row execute function prive.coherence_station_enfant();
create trigger a_coherence before insert or update on public.postes
  for each row execute function prive.coherence_postes();
create trigger a_coherence before insert or update on public.affectations
  for each row execute function prive.coherence_enfant_poste();
create trigger a_coherence before insert or update on public.services_vendeur
  for each row execute function prive.coherence_enfant_poste();
create trigger a_coherence before insert or update on public.jauges
  for each row execute function prive.coherence_enfant_poste();
create trigger a_coherence before insert or update on public.livraisons
  for each row execute function prive.coherence_enfant_poste();
create trigger a_coherence before insert or update on public.releves_index
  for each row execute function prive.coherence_enfant_service();
create trigger a_coherence before insert or update on public.encaissements
  for each row execute function prive.coherence_enfant_service();

-- La station d'une cuve ou d'un pistolet ne change pas d'entreprise :
-- interdit de déplacer une station.
create function prive.station_fixe()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.entreprise_id <> old.entreprise_id then
    raise exception 'Une station ne change pas d''entreprise.';
  end if;
  return new;
end;
$$;
create trigger station_fixe before update on public.stations
  for each row execute function prive.station_fixe();

-- ---------------------------------------------------------------------
-- 4.2 Verrous.
-- Poste clôturé : plus rien ne change, direction comprise.
-- Caisse rendue : plus rien ne change dans le service.
-- Seule une correction validée passe (prive.correction_en_cours()).
-- ---------------------------------------------------------------------

create function prive.verrou_poste()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.statut = 'cloture' then
    raise exception 'Ce poste est clôturé : il ne se modifie plus. Faites une demande de correction.'
      using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger v_verrou before update or delete on public.postes
  for each row execute function prive.verrou_poste();

create function prive.verrou_enfants()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ligne record;
  v_poste uuid;
  v_statut_poste public.statut_poste;
  v_statut_service public.statut_service;
begin
  v_ligne := case when tg_op = 'DELETE' then old else new end;

  if tg_table_name in ('releves_index', 'encaissements') then
    select s.poste_id, s.statut into v_poste, v_statut_service
    from public.services_vendeur s where s.id = v_ligne.service_id;
  else
    v_poste := v_ligne.poste_id;
  end if;

  select p.statut into v_statut_poste from public.postes p where p.id = v_poste;

  if prive.correction_en_cours() then
    return v_ligne;
  end if;

  if v_statut_poste = 'cloture' then
    raise exception 'Ce poste est clôturé : il ne se modifie plus. Faites une demande de correction.'
      using errcode = 'P0001';
  end if;

  if v_statut_service = 'caisse_rendue' then
    raise exception 'Cette caisse est rendue : elle ne se modifie plus.'
      using errcode = 'P0001';
  end if;

  if tg_table_name = 'services_vendeur' and tg_op <> 'INSERT' then
    if old.statut = 'caisse_rendue' then
      raise exception 'Cette caisse est rendue : elle ne se modifie plus.'
        using errcode = 'P0001';
    end if;
  end if;

  return v_ligne;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['affectations', 'services_vendeur', 'releves_index',
                           'jauges', 'livraisons', 'encaissements']
  loop
    execute format(
      'create trigger v_verrou before insert or update or delete on public.%I
         for each row execute function prive.verrou_enfants()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 4.3 Remise de la caisse : tout doit être saisi.
-- ---------------------------------------------------------------------

create function prive.remise_caisse()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.statut = 'en_cours' and new.statut = 'caisse_rendue' then
    -- Chaque pistolet affecté a un relevé complet, avec ses deux photos.
    if exists (
      select 1 from public.affectations a
      left join public.releves_index r
        on r.service_id = new.id and r.pistolet_id = a.pistolet_id
      where a.poste_id = new.poste_id and a.vendeur_id = new.vendeur_id
        and (r.id is null or r.index_fin is null
             or r.photo_debut is null or r.photo_fin is null)) then
      raise exception 'Caisse incomplète : chaque pistolet doit avoir son index de fin et ses deux photos.'
        using errcode = 'P0001';
    end if;
    new.rendu_le := now();
  end if;
  return new;
end;
$$;
create trigger c_remise_caisse before update on public.services_vendeur
  for each row execute function prive.remise_caisse();

-- ---------------------------------------------------------------------
-- 4.4 Clôture du poste.
-- ---------------------------------------------------------------------

create function prive.cloture_poste()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.statut = 'ouvert' and new.statut = 'cloture' then
    if exists (select 1 from public.services_vendeur s
               where s.poste_id = new.id and s.statut <> 'caisse_rendue') then
      raise exception 'Clôture impossible : une caisse n''est pas rendue.' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from public.cuves c
      where c.station_id = new.station_id
        and (select count(*) from public.jauges j
             where j.poste_id = new.id and j.cuve_id = c.id) < 2) then
      raise exception 'Clôture impossible : il manque une jauge d''ouverture ou de fermeture.'
        using errcode = 'P0001';
    end if;
    new.cloture_le := now();
    new.cloture_par := prive.mon_membre_id(new.entreprise_id);
  end if;
  return new;
end;
$$;
-- Les triggers d'une table passent par ordre alphabétique : a_ (cohérence),
-- puis b_ (clôture), puis v_ (verrou, qui ne regarde que l'ancien statut).
create trigger b_cloture before update on public.postes
  for each row execute function prive.cloture_poste();

-- Après la clôture, chaque pistolet garde son dernier index connu.
create function prive.apres_cloture()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.statut = 'ouvert' and new.statut = 'cloture' then
    update public.pistolets p
    set dernier_index = r.index_fin
    from public.releves_index r
    join public.services_vendeur s on s.id = r.service_id
    where s.poste_id = new.id and r.pistolet_id = p.id and r.index_fin is not null;
  end if;
  return null;
end;
$$;
create trigger apres_cloture after update on public.postes
  for each row execute function prive.apres_cloture();

-- ---------------------------------------------------------------------
-- 4.5 Index : jamais négatif, sauf remise à zéro signalée par le chef.
-- Le chef de site ne touche qu'à « remise_zero ». Le vendeur ne le touche jamais.
-- ---------------------------------------------------------------------

create function prive.controle_index()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_role public.role_membre := prive.mon_role(new.entreprise_id);
  v_index_max numeric;
begin
  if not prive.correction_en_cours() then
    if v_role = 'vendeur' then
      if (tg_op = 'INSERT' and new.remise_zero)
         or (tg_op = 'UPDATE' and new.remise_zero is distinct from old.remise_zero) then
        raise exception 'Seul le chef de site signale une remise à zéro du compteur.';
      end if;
    elsif v_role = 'chef_site' then
      if tg_op = 'INSERT'
         or (new.index_debut, new.index_fin, new.photo_debut, new.photo_fin)
            is distinct from (old.index_debut, old.index_fin, old.photo_debut, old.photo_fin) then
        raise exception 'Le chef de site ne modifie pas les relevés : il signale seulement une remise à zéro.';
      end if;
    end if;
  end if;

  if new.index_fin is not null and new.index_fin < new.index_debut and not new.remise_zero then
    raise exception 'L''index de fin (%) est inférieur à l''index de début (%). Si le compteur est repassé à zéro, le chef de site doit le signaler.',
      new.index_fin, new.index_debut using errcode = 'P0001';
  end if;

  if new.remise_zero then
    select p.index_max into v_index_max from public.pistolets p where p.id = new.pistolet_id;
    if v_index_max is null then
      raise exception 'Remise à zéro impossible : la valeur maximale du compteur de ce pistolet n''est pas réglée.';
    end if;
    if new.index_debut > v_index_max or coalesce(new.index_fin, 0) > v_index_max then
      raise exception 'Index supérieur à la valeur maximale du compteur.';
    end if;
  end if;
  return new;
end;
$$;
-- « b_ » : après la cohérence (a_, entreprise imposée), avant le verrou (v_).
create trigger b_controle_index before insert or update on public.releves_index
  for each row execute function prive.controle_index();

-- ---------------------------------------------------------------------
-- 4.6 Jauge : les litres sont calculés par la base à partir du barème.
-- ---------------------------------------------------------------------

create function prive.calcul_jauge()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_bareme jsonb;
  v_capacite numeric;
begin
  select c.bareme, c.capacite_litres into v_bareme, v_capacite
  from public.cuves c where c.id = new.cuve_id;
  new.litres := prive.litres_du_bareme(v_bareme, new.mesure_cm);
  if new.litres > v_capacite then
    raise exception 'La jauge donne % L, plus que la capacité de la cuve (% L).', new.litres, v_capacite;
  end if;
  return new;
end;
$$;
create trigger d_calcul_jauge before insert or update on public.jauges
  for each row execute function prive.calcul_jauge();

-- ---------------------------------------------------------------------
-- 4.7 Membres : jamais supprimés.
-- ---------------------------------------------------------------------

create function prive.interdit_suppression()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'Suppression interdite sur % : désactivez ou corrigez.', tg_table_name;
end;
$$;
create trigger jamais_supprime before delete on public.membres
  for each row execute function prive.interdit_suppression();

-- ---------------------------------------------------------------------
-- 4.8 Journal d'audit, rempli par trigger. Immuable.
-- ---------------------------------------------------------------------

create function prive.journaliser()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ligne jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_action text := lower(tg_op);
  v_details jsonb;
begin
  if tg_op = 'UPDATE' then
    -- Lu en jsonb : toutes les tables n'ont pas de colonne « statut ».
    v_details := jsonb_build_object('avant', to_jsonb(old), 'apres', to_jsonb(new));
    v_action := case concat_ws(':', tg_table_name,
                               v_details->'avant'->>'statut', v_details->'apres'->>'statut')
      when 'postes:ouvert:cloture'                 then 'cloture_poste'
      when 'services_vendeur:en_cours:caisse_rendue' then 'remise_caisse'
      when 'corrections:en_attente:validee'        then 'validation_correction'
      when 'corrections:en_attente:refusee'        then 'refus_correction'
      else 'update'
    end;
  else
    v_details := jsonb_build_object('ligne', v_ligne);
  end if;

  if prive.correction_en_cours() then
    v_action := 'correction_appliquee';
    v_details := v_details || jsonb_build_object(
      'correction_id', current_setting('ecarto.correction_id', true));
  end if;

  insert into public.journal_audit (entreprise_id, user_id, action, table_cible, ligne_id, details)
  values (
    case when tg_table_name = 'entreprises' then (v_ligne->>'id')::uuid
         else (v_ligne->>'entreprise_id')::uuid end,
    auth.uid(),
    v_action,
    tg_table_name,
    v_ligne->>'id',
    v_details);
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['entreprises', 'stations', 'membres', 'cuves', 'pistolets',
                           'prix_produits', 'postes', 'affectations', 'services_vendeur',
                           'releves_index', 'jauges', 'livraisons', 'encaissements',
                           'corrections']
  loop
    execute format(
      'create trigger z_journal after insert or update or delete on public.%I
         for each row execute function prive.journaliser()', t);
  end loop;
end $$;

create function prive.journal_immuable()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'Le journal d''audit ne se modifie pas et ne s''efface pas.';
end;
$$;
create trigger immuable before update or delete on public.journal_audit
  for each row execute function prive.journal_immuable();
create trigger immuable_truncate before truncate on public.journal_audit
  for each statement execute function prive.journal_immuable();


-- =====================================================================
-- 5. CORRECTIONS TRACÉES
-- Le chef de site (ou la direction) demande. La direction valide ou refuse.
-- À la validation, la base applique la nouvelle valeur, même sur un poste
-- clôturé, et le journal en garde la trace.
-- Champs corrigeables (liste fermée) :
--   releves_index : index_debut, index_fin, remise_zero
--   jauges        : mesure_cm
--   livraisons    : litres, numero_bon
--   encaissements : montant, moyen
-- =====================================================================

create function prive.champs_corrigeables(p_table text)
returns text[]
language sql immutable set search_path = ''
as $$
  select case p_table
    when 'releves_index' then array['index_debut', 'index_fin', 'remise_zero']
    when 'jauges'        then array['mesure_cm']
    when 'livraisons'    then array['litres', 'numero_bon']
    when 'encaissements' then array['montant', 'moyen']
  end
$$;

create function prive.demande_correction()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_ligne jsonb;
  v_poste uuid;
  v_cle text;
begin
  select p.entreprise_id, p.station_id into new.entreprise_id, new.station_id
  from public.postes p where p.id = new.poste_id;
  if new.entreprise_id is null then
    raise exception 'Poste inconnu.';
  end if;

  -- La ligne visée doit exister et appartenir à ce poste.
  if new.table_cible in ('releves_index', 'encaissements') then
    execute format(
      'select to_jsonb(t), s.poste_id from public.%I t
         join public.services_vendeur s on s.id = t.service_id where t.id = $1',
      new.table_cible) into v_ligne, v_poste using new.ligne_id;
  else
    execute format('select to_jsonb(t), t.poste_id from public.%I t where t.id = $1',
      new.table_cible) into v_ligne, v_poste using new.ligne_id;
  end if;
  if v_ligne is null or v_poste <> new.poste_id then
    raise exception 'La ligne à corriger n''appartient pas à ce poste.';
  end if;

  -- Seuls les champs de la liste fermée.
  if new.nouvelle_valeur = '{}'::jsonb then
    raise exception 'La correction ne contient aucune valeur.';
  end if;
  for v_cle in select jsonb_object_keys(new.nouvelle_valeur) loop
    if not v_cle = any (prive.champs_corrigeables(new.table_cible)) then
      raise exception 'Le champ « % » ne se corrige pas.', v_cle;
    end if;
  end loop;

  -- L'ancienne valeur est relevée par la base, pas envoyée par le téléphone.
  select coalesce(jsonb_object_agg(k, v_ligne->k), '{}'::jsonb) into new.ancienne_valeur
  from jsonb_object_keys(new.nouvelle_valeur) k;

  new.demandee_par := prive.mon_membre_id(new.entreprise_id);
  new.statut := 'en_attente';
  new.validee_par := null;
  new.valide_le := null;
  return new;
end;
$$;
create trigger a_demande before insert on public.corrections
  for each row execute function prive.demande_correction();

create function prive.decision_correction()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.statut <> 'en_attente' then
    raise exception 'Cette correction a déjà été traitée.';
  end if;
  if (new.poste_id, new.table_cible, new.ligne_id, new.ancienne_valeur,
      new.nouvelle_valeur, new.raison, new.demandee_par)
     is distinct from
     (old.poste_id, old.table_cible, old.ligne_id, old.ancienne_valeur,
      old.nouvelle_valeur, old.raison, old.demandee_par) then
    raise exception 'Une demande de correction ne se modifie pas : on la valide ou on la refuse.';
  end if;
  if new.statut not in ('validee', 'refusee') then
    raise exception 'Décision attendue : validee ou refusee.';
  end if;
  new.entreprise_id := old.entreprise_id;
  new.station_id := old.station_id;
  new.validee_par := prive.mon_membre_id(new.entreprise_id);
  new.valide_le := now();
  return new;
end;
$$;
create trigger a_decision before update on public.corrections
  for each row execute function prive.decision_correction();

create function prive.appliquer_correction()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v jsonb := new.nouvelle_valeur;
begin
  if not (old.statut = 'en_attente' and new.statut = 'validee') then
    return null;
  end if;

  perform set_config('ecarto.correction', 'on', true);
  perform set_config('ecarto.correction_id', new.id::text, true);

  if new.table_cible = 'releves_index' then
    update public.releves_index set
      index_debut = coalesce((v->>'index_debut')::numeric, index_debut),
      index_fin   = case when v ? 'index_fin' then (v->>'index_fin')::numeric else index_fin end,
      remise_zero = coalesce((v->>'remise_zero')::boolean, remise_zero)
    where id = new.ligne_id;
  elsif new.table_cible = 'jauges' then
    update public.jauges set
      mesure_cm = coalesce((v->>'mesure_cm')::numeric, mesure_cm)
    where id = new.ligne_id;
  elsif new.table_cible = 'livraisons' then
    update public.livraisons set
      litres     = coalesce((v->>'litres')::numeric, litres),
      numero_bon = coalesce(v->>'numero_bon', numero_bon)
    where id = new.ligne_id;
  elsif new.table_cible = 'encaissements' then
    update public.encaissements set
      montant = coalesce((v->>'montant')::bigint, montant),
      moyen   = coalesce((v->>'moyen')::public.moyen_paiement, moyen)
    where id = new.ligne_id;
  end if;

  perform set_config('ecarto.correction', 'off', true);
  perform set_config('ecarto.correction_id', '', true);
  return null;
end;
$$;
create trigger appliquer after update on public.corrections
  for each row execute function prive.appliquer_correction();


-- =====================================================================
-- 6. RLS : activée sur CHAQUE table, 4 policies chacune.
-- Les policies « (false) » sont écrites exprès : l'interdiction se lit
-- dans le code au lieu d'être sous-entendue.
-- =====================================================================

alter table public.entreprises      enable row level security;
alter table public.stations         enable row level security;
alter table public.membres          enable row level security;
alter table public.cuves            enable row level security;
alter table public.pistolets        enable row level security;
alter table public.prix_produits    enable row level security;
alter table public.postes           enable row level security;
alter table public.affectations     enable row level security;
alter table public.services_vendeur enable row level security;
alter table public.releves_index    enable row level security;
alter table public.jauges           enable row level security;
alter table public.livraisons       enable row level security;
alter table public.encaissements    enable row level security;
alter table public.corrections      enable row level security;
alter table public.journal_audit    enable row level security;

-- ---- entreprises : chacun lit la sienne ; la direction règle ; création hors application.
create policy entreprises_lecture on public.entreprises for select to authenticated
  using (prive.mon_role(id) is not null);
create policy entreprises_ajout on public.entreprises for insert to authenticated
  with check (false);
create policy entreprises_modification on public.entreprises for update to authenticated
  using (prive.est_direction(id)) with check (prive.est_direction(id));
create policy entreprises_suppression on public.entreprises for delete to authenticated
  using (false);

-- ---- stations : direction tout ; chef de site lit sa station ; vendeur rien.
create policy stations_lecture on public.stations for select to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, id));
create policy stations_ajout on public.stations for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy stations_modification on public.stations for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy stations_suppression on public.stations for delete to authenticated
  using (prive.est_direction(entreprise_id));

-- ---- membres : direction tout (sans suppression) ; chacun sa ligne ;
--      chef de site : les vendeurs de sa station, en lecture.
create policy membres_lecture on public.membres for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or user_id = (select auth.uid())
    or (role = 'vendeur' and prive.est_chef_de(entreprise_id, station_id)));
create policy membres_ajout on public.membres for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy membres_modification on public.membres for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy membres_suppression on public.membres for delete to authenticated
  using (false);

-- ---- cuves : direction tout ; chef lit sa station ; vendeur lit les cuves de ses pistolets.
create policy cuves_lecture on public.cuves for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_cuves()));
create policy cuves_ajout on public.cuves for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy cuves_modification on public.cuves for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy cuves_suppression on public.cuves for delete to authenticated
  using (prive.est_direction(entreprise_id));

-- ---- pistolets : direction tout ; chef lit sa station ; vendeur lit ses pistolets.
create policy pistolets_lecture on public.pistolets for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_pistolets()));
create policy pistolets_ajout on public.pistolets for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy pistolets_modification on public.pistolets for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy pistolets_suppression on public.pistolets for delete to authenticated
  using (prive.est_direction(entreprise_id));

-- ---- prix_produits : direction tout ; chef lit ; vendeur lit les prix de SES produits.
create policy prix_lecture on public.prix_produits for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.mon_role(entreprise_id) = 'chef_site'
    or produit in (select prive.mes_produits(entreprise_id)));
create policy prix_ajout on public.prix_produits for insert to authenticated
  with check (prive.est_direction(entreprise_id));
create policy prix_modification on public.prix_produits for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy prix_suppression on public.prix_produits for delete to authenticated
  using (prive.est_direction(entreprise_id));

-- ---- postes : direction et chef (sa station) écrivent ; vendeur lit ses postes.
--      Un poste clôturé est verrouillé par trigger, pour tout le monde.
create policy postes_lecture on public.postes for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or id in (select prive.mes_postes()));
create policy postes_ajout on public.postes for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy postes_modification on public.postes for update to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id))
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy postes_suppression on public.postes for delete to authenticated
  using (prive.est_direction(entreprise_id) and statut = 'ouvert');

-- ---- affectations : direction et chef écrivent ; vendeur lit les siennes.
create policy affectations_lecture on public.affectations for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));
create policy affectations_ajout on public.affectations for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy affectations_modification on public.affectations for update to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id))
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy affectations_suppression on public.affectations for delete to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));

-- ---- services_vendeur : le vendeur ouvre et rend SON service ; chef et direction aussi.
create policy services_lecture on public.services_vendeur for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));
create policy services_ajout on public.services_vendeur for insert to authenticated
  with check (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));
create policy services_modification on public.services_vendeur for update to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or (vendeur_id = prive.mon_membre_id(entreprise_id) and statut = 'en_cours'))
  with check (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or vendeur_id = prive.mon_membre_id(entreprise_id));
create policy services_suppression on public.services_vendeur for delete to authenticated
  using (false);

-- ---- releves_index : le vendeur écrit les siens tant que son service est en cours ;
--      le chef lit sa station et ne signale que la remise à zéro (contrôlé par trigger).
create policy releves_lecture on public.releves_index for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id));
create policy releves_ajout on public.releves_index for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_mon_service(service_id));
create policy releves_modification on public.releves_index for update to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id))
  with check (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id));
create policy releves_suppression on public.releves_index for delete to authenticated
  using (false);

-- ---- jauges et livraisons : chef (sa station) et direction ; vendeur rien.
create policy jauges_lecture on public.jauges for select to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy jauges_ajout on public.jauges for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy jauges_modification on public.jauges for update to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id))
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy jauges_suppression on public.jauges for delete to authenticated
  using (false);

create policy livraisons_lecture on public.livraisons for select to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy livraisons_ajout on public.livraisons for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy livraisons_modification on public.livraisons for update to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id))
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy livraisons_suppression on public.livraisons for delete to authenticated
  using (false);

-- ---- encaissements : le vendeur écrit les siens ; le chef lit seulement.
create policy encaissements_lecture on public.encaissements for select to authenticated
  using (
    prive.est_direction(entreprise_id)
    or prive.est_chef_de(entreprise_id, station_id)
    or prive.est_mon_service(service_id));
create policy encaissements_ajout on public.encaissements for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_mon_service(service_id));
create policy encaissements_modification on public.encaissements for update to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_mon_service(service_id))
  with check (prive.est_direction(entreprise_id) or prive.est_mon_service(service_id));
create policy encaissements_suppression on public.encaissements for delete to authenticated
  using (false);

-- ---- corrections : le chef demande pour sa station ; seule la direction décide.
create policy corrections_lecture on public.corrections for select to authenticated
  using (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy corrections_ajout on public.corrections for insert to authenticated
  with check (prive.est_direction(entreprise_id) or prive.est_chef_de(entreprise_id, station_id));
create policy corrections_modification on public.corrections for update to authenticated
  using (prive.est_direction(entreprise_id)) with check (prive.est_direction(entreprise_id));
create policy corrections_suppression on public.corrections for delete to authenticated
  using (false);

-- ---- journal_audit : la direction lit. Personne n'écrit à la main :
--      seuls les triggers y inscrivent (sinon on pourrait y glisser de fausses lignes).
create policy journal_lecture on public.journal_audit for select to authenticated
  using (prive.est_direction(entreprise_id));
create policy journal_ajout on public.journal_audit for insert to authenticated
  with check (false);
create policy journal_modification on public.journal_audit for update to authenticated
  using (false) with check (false);
create policy journal_suppression on public.journal_audit for delete to authenticated
  using (false);

-- Droits au niveau des tables. TRUNCATE contourne la RLS : on le retire partout.
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke insert, update, delete on public.journal_audit from authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete, truncate on public.journal_audit from authenticated;


-- =====================================================================
-- 7. VUES DES ÉCARTS (calculées, jamais stockées)
-- security_invoker = true : la RLS des tables s'applique à celui qui lit.
-- Un vendeur ne voit que sa ligne, un chef de site que sa station.
-- =====================================================================

-- Litres vendus par relevé (gère la remise à zéro du compteur).
create view public.litres_releves
with (security_invoker = true) as
select
  r.id as releve_id,
  r.entreprise_id,
  r.station_id,
  r.service_id,
  s.poste_id,
  s.vendeur_id,
  r.pistolet_id,
  c.id as cuve_id,
  c.produit,
  case
    when r.index_fin is null then null
    when r.remise_zero then (p.index_max - r.index_debut) + r.index_fin
    else r.index_fin - r.index_debut
  end::numeric(12,2) as litres
from public.releves_index r
join public.services_vendeur s on s.id = r.service_id
join public.pistolets p on p.id = r.pistolet_id
join public.cuves c on c.id = p.cuve_id;

-- Par service de vendeur : litres, argent attendu, encaissé, écart.
create view public.ecarts_vendeurs
with (security_invoker = true) as
with ventes as (
  select
    l.service_id,
    sum(l.litres) as litres_vendus,
    sum(l.litres * pr.prix_litre) as attendu_brut,
    bool_or(pr.prix_litre is null) as prix_manquant
  from public.litres_releves l
  join public.postes po on po.id = l.poste_id
  left join lateral (
    select pp.prix_litre
    from public.prix_produits pp
    where pp.entreprise_id = l.entreprise_id
      and pp.produit = l.produit
      and pp.depuis <= po.date_poste
    order by pp.depuis desc
    limit 1
  ) pr on true
  where l.litres is not null
  group by l.service_id
),
caisse as (
  select e.service_id, sum(e.montant) as encaisse
  from public.encaissements e
  group by e.service_id
)
select
  s.id as service_id,
  s.entreprise_id,
  s.station_id,
  s.poste_id,
  s.vendeur_id,
  po.date_poste,
  po.periode,
  s.statut,
  coalesce(v.litres_vendus, 0)::numeric(12,2) as litres_vendus,
  round(coalesce(v.attendu_brut, 0))::bigint as montant_attendu,
  coalesce(c.encaisse, 0)::bigint as montant_encaisse,
  (round(coalesce(v.attendu_brut, 0)) - coalesce(c.encaisse, 0))::bigint as ecart_caisse,
  coalesce(v.prix_manquant, false) as prix_manquant
from public.services_vendeur s
join public.postes po on po.id = s.poste_id
left join ventes v on v.service_id = s.id
left join caisse c on c.service_id = s.id;

-- Par poste et par cuve : litres sortis selon la jauge contre litres vendus.
create view public.ecarts_cuves
with (security_invoker = true) as
select
  po.id as poste_id,
  po.entreprise_id,
  po.station_id,
  c.id as cuve_id,
  c.produit,
  o.litres as stock_ouverture,
  coalesce(lv.litres, 0)::numeric(12,2) as litres_livres,
  f.litres as stock_fermeture,
  (o.litres + coalesce(lv.litres, 0) - f.litres)::numeric(12,2) as litres_sortis,
  coalesce(vd.litres, 0)::numeric(12,2) as litres_vendus,
  ((o.litres + coalesce(lv.litres, 0) - f.litres) - coalesce(vd.litres, 0))::numeric(12,2) as ecart_litres
from public.postes po
join public.cuves c on c.station_id = po.station_id
left join public.jauges o on o.poste_id = po.id and o.cuve_id = c.id and o.moment = 'ouverture'
left join public.jauges f on f.poste_id = po.id and f.cuve_id = c.id and f.moment = 'fermeture'
left join lateral (
  select sum(l.litres) as litres from public.livraisons l
  where l.poste_id = po.id and l.cuve_id = c.id
) lv on true
left join lateral (
  select sum(lr.litres) as litres from public.litres_releves lr
  where lr.poste_id = po.id and lr.cuve_id = c.id
) vd on true;

-- Par poste : l'écart à trois.
create view public.ecarts_postes
with (security_invoker = true) as
select
  po.id as poste_id,
  po.entreprise_id,
  po.station_id,
  po.date_poste,
  po.periode,
  po.statut,
  coalesce(cu.litres_vendus, 0)::numeric(12,2) as litres_vendus_index,
  cu.litres_sortis::numeric(12,2) as litres_sortis_cuves,
  cu.ecart_litres::numeric(12,2) as ecart_cuve,
  coalesce(vd.attendu, 0)::bigint as montant_attendu,
  coalesce(vd.encaisse, 0)::bigint as montant_encaisse,
  (coalesce(vd.attendu, 0) - coalesce(vd.encaisse, 0))::bigint as ecart_caisse,
  -- Alerte : écart cuve au-delà du seuil (% des litres vendus) ou écart caisse.
  (
    abs(coalesce(cu.ecart_litres, 0))
      > coalesce(cu.litres_vendus, 0) * en.seuil_cuve_pct / 100
    or abs(coalesce(vd.attendu, 0) - coalesce(vd.encaisse, 0)) > en.seuil_caisse
  ) as alerte
from public.postes po
join public.entreprises en on en.id = po.entreprise_id
left join lateral (
  select
    sum(ec.litres_vendus) as litres_vendus,
    -- null tant qu'une jauge manque
    case when bool_and(ec.litres_sortis is not null) then sum(ec.litres_sortis) end as litres_sortis,
    case when bool_and(ec.ecart_litres is not null) then sum(ec.ecart_litres) end as ecart_litres
  from public.ecarts_cuves ec where ec.poste_id = po.id
) cu on true
left join lateral (
  select sum(ev.montant_attendu) as attendu, sum(ev.montant_encaisse) as encaisse
  from public.ecarts_vendeurs ev where ev.poste_id = po.id
) vd on true;

grant select on public.litres_releves, public.ecarts_vendeurs,
                public.ecarts_cuves, public.ecarts_postes to authenticated;
revoke all on public.litres_releves, public.ecarts_vendeurs,
              public.ecarts_cuves, public.ecarts_postes from anon;


-- =====================================================================
-- 8. STOCKAGE DES PHOTOS
-- Espace privé « photos ». Chemin : entreprise_id/station_id/poste_id/fichier
-- Vendeur : ses fichiers. Chef de site : sa station. Direction : tout.
-- Personne ne modifie ni ne supprime une photo.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Transforme un morceau de chemin en uuid, ou null s'il n'en est pas un.
create function prive.uuid_ou_null(p text)
returns uuid
language plpgsql immutable set search_path = ''
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function prive.uuid_ou_null(text) to authenticated, service_role;

create policy photos_lecture on storage.objects for select to authenticated
  using (
    bucket_id = 'photos'
    and (
      prive.est_direction(prive.uuid_ou_null((storage.foldername(name))[1]))
      or prive.est_chef_de(prive.uuid_ou_null((storage.foldername(name))[1]),
                           prive.uuid_ou_null((storage.foldername(name))[2]))
      or owner_id = (select auth.uid())::text
    ));

create policy photos_ajout on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and prive.mon_role(prive.uuid_ou_null((storage.foldername(name))[1])) in ('vendeur', 'chef_site')
    and prive.ma_station(prive.uuid_ou_null((storage.foldername(name))[1]))
        = prive.uuid_ou_null((storage.foldername(name))[2]));

create policy photos_modification on storage.objects for update to authenticated
  using (bucket_id = 'photos' and false);

create policy photos_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and false);
