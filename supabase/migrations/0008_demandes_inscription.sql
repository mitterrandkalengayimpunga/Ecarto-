-- =====================================================================
-- 0008_demandes_inscription.sql · Inscription des entreprises en ligne
--
-- 1. L'entreprise garde son identité légale : RCCM, Id. Nat., NIF,
--    forme juridique, adresse, contacts.
-- 2. Depuis la page d'accueil, une entreprise dépose une DEMANDE
--    d'inscription (aucun compte n'est créé). L'équipe Ecarto la vérifie
--    (RCCM, abonnement) puis l'accepte : l'entreprise et le compte du
--    directeur général sont alors créés. Ou elle la refuse, avec un motif.
-- 3. Les demandes ne passent que par le serveur (clé secrète) : ni le
--    public ni les clients ne lisent ou n'écrivent la table directement.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Identité légale de l'entreprise
-- ---------------------------------------------------------------------

alter table public.entreprises
  add column sigle text,
  add column forme_juridique text,
  add column rccm text,
  add column id_nat text,
  add column nif text,
  add column adresse text,
  add column ville text,
  add column province text,
  add column telephone text,
  add column email text,
  add constraint entreprises_rccm_format check (rccm is null or rccm ~ '^[A-Z0-9/. -]{6,40}$'),
  add constraint entreprises_telephone_format check (telephone is null or telephone ~ '^\+?[0-9 ]{6,20}$');
create unique index entreprises_rccm_unique on public.entreprises (rccm) where rccm is not null;
comment on column public.entreprises.rccm is 'Registre du commerce et du crédit mobilier (OHADA), ex. CD/KNG/RCCM/23-B-01234.';
comment on column public.entreprises.id_nat is 'Numéro d''identification nationale.';
comment on column public.entreprises.nif is 'Numéro d''impôt (DGI).';


-- ---------------------------------------------------------------------
-- 2. Demandes d'inscription
-- ---------------------------------------------------------------------

create type public.statut_demande as enum ('en_attente', 'acceptee', 'refusee');

create table public.demandes_inscription (
  id uuid primary key default gen_random_uuid(),
  cree_le timestamptz not null default now(),
  statut public.statut_demande not null default 'en_attente',

  -- Entreprise
  raison_sociale text not null check (length(trim(raison_sociale)) between 2 and 120),
  sigle text check (sigle is null or length(sigle) <= 30),
  forme_juridique text not null check (forme_juridique in
    ('SARL', 'SARLU', 'SA', 'SAS', 'SASU', 'SNC', 'SCS', 'GIE', 'Établissement', 'Autre')),
  rccm text not null check (rccm ~ '^[A-Z0-9/. -]{6,40}$'),
  id_nat text check (id_nat is null or length(id_nat) <= 40),
  nif text check (nif is null or length(nif) <= 40),
  adresse text not null check (length(trim(adresse)) between 5 and 200),
  ville text not null check (length(trim(ville)) between 2 and 60),
  province text not null check (length(trim(province)) between 2 and 60),
  telephone text not null check (telephone ~ '^\+?[0-9 ]{6,20}$'),
  email text not null check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(email) <= 120),
  nombre_stations integer not null check (nombre_stations between 1 and 500),
  offre text not null check (offre in ('station', 'reseau')),

  -- Directeur général (son compte sera créé à l'acceptation)
  dg_nom_complet text not null check (length(trim(dg_nom_complet)) between 3 and 100),
  dg_telephone text not null check (dg_telephone ~ '^\+?[0-9 ]{6,20}$'),
  dg_email text not null check (dg_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(dg_email) <= 120),

  message text check (message is null or length(message) <= 1000),

  -- Traitement par l'équipe Ecarto
  traitee_par uuid references public.operateurs(user_id) on delete restrict,
  traitee_le timestamptz,
  motif_refus text check (motif_refus is null or length(motif_refus) <= 500),
  entreprise_id uuid references public.entreprises(id) on delete restrict,

  constraint demande_traitee check (
    (statut = 'en_attente' and traitee_par is null and entreprise_id is null)
    or (statut = 'acceptee' and traitee_par is not null and entreprise_id is not null)
    or (statut = 'refusee' and traitee_par is not null and motif_refus is not null))
);
create index on public.demandes_inscription (statut, cree_le desc);
create index on public.demandes_inscription (entreprise_id);
create index on public.demandes_inscription (traitee_par);
-- Une seule demande en attente par RCCM (évite les doublons et les envois répétés).
create unique index demandes_rccm_en_attente on public.demandes_inscription (rccm)
  where statut = 'en_attente';
comment on table public.demandes_inscription is
  'Demandes d''inscription déposées depuis le site. Serveur seulement (clé secrète).';

alter table public.demandes_inscription enable row level security;
create policy demandes_lecture on public.demandes_inscription for select to authenticated using (false);
create policy demandes_ajout on public.demandes_inscription for insert to authenticated with check (false);
create policy demandes_modification on public.demandes_inscription for update to authenticated
  using (false) with check (false);
create policy demandes_suppression on public.demandes_inscription for delete to authenticated using (false);
revoke all on public.demandes_inscription from anon, authenticated;
grant select, insert, update on public.demandes_inscription to service_role;


-- ---------------------------------------------------------------------
-- 3. Accepter une demande : entreprise + directeur général, tout ou rien
-- Le compte Auth du directeur est créé juste avant par le serveur.
-- ---------------------------------------------------------------------

create function public.accepter_demande(
  p_operateur uuid,
  p_demande uuid,
  p_dg_user_id uuid,
  p_dg_matricule text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  d public.demandes_inscription;
  v_entreprise uuid;
begin
  if not exists (select 1 from public.operateurs o where o.user_id = p_operateur and o.actif) then
    raise exception 'Réservé à un opérateur Ecarto actif.' using errcode = '42501';
  end if;

  select * into d from public.demandes_inscription where id = p_demande for update;
  if not found or d.statut <> 'en_attente' then
    raise exception 'Cette demande n''est plus en attente.' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.entreprises e where e.rccm = d.rccm) then
    raise exception 'Une entreprise avec ce RCCM est déjà inscrite.' using errcode = '23505';
  end if;
  if exists (select 1 from public.membres m where m.user_id = p_dg_user_id) then
    raise exception 'Ce compte est déjà membre d''une entreprise.' using errcode = '23505';
  end if;

  insert into public.entreprises
    (nom, sigle, forme_juridique, rccm, id_nat, nif, adresse, ville, province, telephone, email)
  values
    (d.raison_sociale, d.sigle, d.forme_juridique, d.rccm, d.id_nat, d.nif, d.adresse, d.ville,
     d.province, d.telephone, d.email)
  returning id into v_entreprise;

  insert into public.membres (entreprise_id, user_id, role, matricule, nom_complet, telephone)
  values (v_entreprise, p_dg_user_id, 'directeur_general', upper(trim(p_dg_matricule)),
          d.dg_nom_complet, d.dg_telephone);

  update public.demandes_inscription
    set statut = 'acceptee', traitee_par = p_operateur, traitee_le = now(), entreprise_id = v_entreprise
    where id = p_demande;

  insert into public.journal_audit (entreprise_id, user_id, action, table_cible, ligne_id, details)
  values (v_entreprise, p_operateur, 'inscription_entreprise', 'entreprises', v_entreprise::text,
          jsonb_build_object('directeur_general', p_dg_user_id, 'demande', p_demande));

  return v_entreprise;
end;
$$;

revoke execute on function public.accepter_demande(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.accepter_demande(uuid, uuid, uuid, text) to service_role;
