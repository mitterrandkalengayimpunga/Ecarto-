-- =====================================================================
-- 0003_inscription_clients.sql · Inscrire une entreprise cliente
--
-- Quand une entreprise prend l'abonnement, un OPÉRATEUR d'Ecarto (l'équipe
-- qui vend et met en route l'outil) l'inscrit depuis l'espace « Ecarto » :
-- nom de l'entreprise + directeur général (nom, matricule, téléphone, e-mail).
--
-- Déroulé (fonction serveur, clé secrète côté serveur uniquement) :
--   1. le serveur vérifie que l'utilisateur connecté est un opérateur actif ;
--   2. il crée le compte du directeur général (Supabase Auth) ;
--   3. il appelle public.inscrire_entreprise(), qui crée l'entreprise et
--      le membre directeur_general dans UNE transaction, et le journalise.
--
-- Un opérateur n'est membre d'aucune entreprise : il ne lit AUCUNE donnée
-- de vente. Il n'a de droit que sur l'inscription.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Les opérateurs d'Ecarto
-- Ajoutés à la main (SQL) par l'équipe Ecarto, jamais depuis l'application.
-- ---------------------------------------------------------------------

create table public.operateurs (
  user_id uuid primary key references auth.users(id) on delete restrict,
  nom_complet text not null check (length(trim(nom_complet)) > 0),
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);
comment on table public.operateurs is 'Équipe Ecarto : inscrit les entreprises clientes. Ne voit aucune donnée de vente.';

alter table public.operateurs enable row level security;

-- Chacun ne voit que sa propre ligne (pour savoir s'il est opérateur).
create policy operateurs_lecture on public.operateurs for select to authenticated
  using (user_id = (select auth.uid()));
create policy operateurs_ajout on public.operateurs for insert to authenticated
  with check (false);
create policy operateurs_modification on public.operateurs for update to authenticated
  using (false) with check (false);
create policy operateurs_suppression on public.operateurs for delete to authenticated
  using (false);

revoke all on public.operateurs from anon;
revoke insert, update, delete, truncate, references, trigger on public.operateurs from authenticated;
grant select on public.operateurs to authenticated;


-- ---------------------------------------------------------------------
-- 2. Téléphone des membres (pour joindre la direction, rapport du soir)
-- ---------------------------------------------------------------------

alter table public.membres add column telephone text
  check (telephone is null or telephone ~ '^\+?[0-9 ]{6,20}$');
comment on column public.membres.telephone is 'Numéro joignable (WhatsApp), format libre : chiffres, espaces, + au début.';


-- ---------------------------------------------------------------------
-- 3. L'inscription : entreprise + directeur général, tout ou rien.
-- Réservée à la clé secrète du serveur (service_role).
-- ---------------------------------------------------------------------

create function public.inscrire_entreprise(
  p_operateur uuid,
  p_nom_entreprise text,
  p_dg_user_id uuid,
  p_dg_nom_complet text,
  p_dg_matricule text,
  p_dg_telephone text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_entreprise uuid;
begin
  -- Double contrôle : le serveur l'a déjà vérifié, la base le revérifie.
  if not exists (select 1 from public.operateurs o where o.user_id = p_operateur and o.actif) then
    raise exception 'Inscription réservée à un opérateur Ecarto actif.' using errcode = '42501';
  end if;

  if exists (select 1 from public.membres m where m.user_id = p_dg_user_id) then
    raise exception 'Ce compte est déjà membre d''une entreprise.' using errcode = '23505';
  end if;

  insert into public.entreprises (nom)
  values (trim(p_nom_entreprise))
  returning id into v_entreprise;

  insert into public.membres
    (entreprise_id, user_id, role, matricule, nom_complet, telephone)
  values
    (v_entreprise, p_dg_user_id, 'directeur_general', upper(trim(p_dg_matricule)),
     trim(p_dg_nom_complet), nullif(trim(p_dg_telephone), ''));

  -- Les triggers ont journalisé les deux lignes (sans auteur : clé du serveur).
  -- On ajoute qui a fait l'inscription.
  insert into public.journal_audit (entreprise_id, user_id, action, table_cible, ligne_id, details)
  values (v_entreprise, p_operateur, 'inscription_entreprise', 'entreprises', v_entreprise::text,
          jsonb_build_object('directeur_general', p_dg_user_id));

  return v_entreprise;
end;
$$;

revoke execute on function public.inscrire_entreprise(uuid, text, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.inscrire_entreprise(uuid, text, uuid, text, text, text)
  to service_role;
