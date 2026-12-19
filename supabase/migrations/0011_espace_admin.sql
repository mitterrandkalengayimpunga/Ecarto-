-- =====================================================================
-- 0011_espace_admin.sql · Espace admin du propriétaire d'Ecarto (/admin)
--
-- 1. admins : qui peut ouvrir /admin. Aucun ajout possible depuis le
--    site : on ajoute un admin à la main, en SQL.
-- 2. est_admin() : la vérification, utilisée par les pages et les règles.
-- 3. journal_admin : chaque action de l'admin, avec sa référence.
--    Lu par les admins, écrit par le serveur seul, jamais modifié.
-- 4. abonnements : un par entreprise cliente. Essai de 14 jours créé
--    automatiquement à l'inscription de l'entreprise. Plan Station :
--    40 $ par station et par mois (le montant se calcule, il ne se stocke
--    pas). « Expiré » et « Expire bientôt » se calculent aussi à partir
--    des dates.
-- 5. paiements : chaque encaissement d'un abonnement (M-Pesa, Orange
--    Money, Airtel Money, virement, manuel), avec une référence unique.
-- 6. membres.derniere_activite : pour savoir qui utilise vraiment Ecarto
--    (mise à jour au plus une fois toutes les 5 minutes).
-- 7. Les actions de l'admin (activer, prolonger, changer de plan,
--    suspendre) : une fonction chacune, tout ou rien, réservée au serveur,
--    qui revérifie que l'auteur est admin et écrit le journal.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Admins
-- ---------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cree_le timestamptz not null default now()
);
comment on table public.admins is
  'Propriétaires d''Ecarto (espace /admin). Ajout uniquement en SQL, jamais depuis le site.';

alter table public.admins enable row level security;
-- Aucune règle n'ouvre la table aux utilisateurs : ni lecture, ni ajout.
create policy admins_lecture on public.admins for select to authenticated using (false);
create policy admins_ajout on public.admins for insert to authenticated with check (false);
create policy admins_modification on public.admins for update to authenticated using (false) with check (false);
create policy admins_suppression on public.admins for delete to authenticated using (false);
revoke all on public.admins from anon, authenticated;
grant select on public.admins to service_role;


-- ---------------------------------------------------------------------
-- 2. est_admin()
-- La vraie vérification est dans le schéma privé (security definer, elle
-- lit admins que personne ne peut lire). public.est_admin() n'est qu'une
-- porte d'appel pour le serveur (security invoker).
-- ---------------------------------------------------------------------

create function prive.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke execute on function prive.est_admin() from public, anon;
grant execute on function prive.est_admin() to authenticated, service_role;

create function public.est_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select prive.est_admin();
$$;
revoke execute on function public.est_admin() from public, anon;
grant execute on function public.est_admin() to authenticated;


-- ---------------------------------------------------------------------
-- 3. Journal de l'admin
-- ---------------------------------------------------------------------

create table public.journal_admin (
  id bigint generated always as identity primary key,
  admin_id uuid not null references public.admins(user_id) on delete restrict,
  action text not null check (length(action) between 2 and 60),
  entreprise_id uuid references public.entreprises(id) on delete restrict,
  cible text,
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);
create index on public.journal_admin (cree_le desc);
create index on public.journal_admin (entreprise_id, cree_le desc);
create index on public.journal_admin (admin_id);
comment on table public.journal_admin is
  'Actions de l''admin. Lue par les admins, écrite par le serveur seul, jamais modifiée ni effacée.';

alter table public.journal_admin enable row level security;
create policy journal_admin_lecture on public.journal_admin for select to authenticated
  using ((select prive.est_admin()));
create policy journal_admin_ajout on public.journal_admin for insert to authenticated with check (false);
create policy journal_admin_modification on public.journal_admin for update to authenticated
  using (false) with check (false);
create policy journal_admin_suppression on public.journal_admin for delete to authenticated using (false);
revoke all on public.journal_admin from anon, authenticated;
grant select on public.journal_admin to authenticated;
grant select, insert on public.journal_admin to service_role;

-- Comme le journal d'audit : ni modification ni effacement, même par le serveur.
create trigger immuable before update or delete on public.journal_admin
  for each row execute function prive.journal_immuable();
create trigger immuable_truncate before truncate on public.journal_admin
  for each statement execute function prive.journal_immuable();


-- ---------------------------------------------------------------------
-- 4. Abonnements
-- ---------------------------------------------------------------------

create table public.abonnements (
  entreprise_id uuid primary key references public.entreprises(id) on delete restrict,
  plan text not null default 'station' check (plan in ('station', 'reseau')),
  statut text not null default 'essai' check (statut in ('essai', 'actif', 'suspendu')),
  essai_fin timestamptz,
  fin_periode timestamptz,
  motif_suspension text check (motif_suspension is null or length(motif_suspension) <= 300),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint abonnement_coherent check (
    (statut = 'essai' and essai_fin is not null)
    or (statut = 'actif' and fin_periode is not null)
    or (statut = 'suspendu' and motif_suspension is not null))
);
comment on table public.abonnements is
  'Abonnement de chaque entreprise cliente. Écrit par le serveur seul (actions de l''admin).';
comment on column public.abonnements.fin_periode is
  'Fin de la période payée. Dépassée = expiré (calculé, pas stocké).';

alter table public.abonnements enable row level security;
-- La direction de l'entreprise voit son abonnement ; l'admin passe par le serveur.
create policy abonnements_lecture on public.abonnements for select to authenticated
  using ((select prive.est_direction(entreprise_id)));
create policy abonnements_ajout on public.abonnements for insert to authenticated with check (false);
create policy abonnements_modification on public.abonnements for update to authenticated
  using (false) with check (false);
create policy abonnements_suppression on public.abonnements for delete to authenticated using (false);
revoke all on public.abonnements from anon, authenticated;
grant select on public.abonnements to authenticated;
grant select, insert, update on public.abonnements to service_role;

-- Essai de 14 jours dès qu'une entreprise est inscrite.
create function prive.abonnement_essai()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.abonnements (entreprise_id, statut, essai_fin)
  values (new.id, 'essai', now() + interval '14 days')
  on conflict (entreprise_id) do nothing;
  return new;
end;
$$;
revoke execute on function prive.abonnement_essai() from public, anon, authenticated;

create trigger z_abonnement_essai after insert on public.entreprises
  for each row execute function prive.abonnement_essai();

-- Entreprises déjà inscrites : essai de 14 jours à partir d'aujourd'hui.
insert into public.abonnements (entreprise_id, statut, essai_fin)
  select id, 'essai', now() + interval '14 days' from public.entreprises
  on conflict (entreprise_id) do nothing;


-- ---------------------------------------------------------------------
-- 5. Paiements
-- ---------------------------------------------------------------------

create table public.paiements (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  -- Montant en centimes de la devise (entier) : 40 $ = 4000.
  montant_centimes bigint not null check (montant_centimes > 0),
  devise text not null default 'USD' check (devise in ('USD', 'CDF')),
  fournisseur text not null check (fournisseur in ('mpesa', 'orange_money', 'airtel_money', 'virement', 'manuel')),
  reference text not null check (length(trim(reference)) between 3 and 80),
  statut text not null default 'confirme' check (statut in ('confirme', 'a_verifier', 'annule')),
  jours integer check (jours is null or jours between 1 and 366),
  recu_le timestamptz not null default now(),
  enregistre_par uuid references public.admins(user_id) on delete restrict,
  cree_le timestamptz not null default now(),
  -- Une référence ne sert qu'une fois par moyen de paiement.
  unique (fournisseur, reference)
);
create index on public.paiements (entreprise_id, recu_le desc);
create index on public.paiements (recu_le desc);
create index on public.paiements (enregistre_par);
comment on table public.paiements is
  'Encaissements des abonnements Ecarto. Écrits par le serveur seul (activation par l''admin).';

alter table public.paiements enable row level security;
create policy paiements_lecture on public.paiements for select to authenticated
  using ((select prive.est_direction(entreprise_id)));
create policy paiements_ajout on public.paiements for insert to authenticated with check (false);
create policy paiements_modification on public.paiements for update to authenticated
  using (false) with check (false);
create policy paiements_suppression on public.paiements for delete to authenticated using (false);
revoke all on public.paiements from anon, authenticated;
grant select on public.paiements to authenticated;
grant select, insert, update on public.paiements to service_role;


-- ---------------------------------------------------------------------
-- 6. Dernière activité des membres
-- ---------------------------------------------------------------------

alter table public.membres add column derniere_activite timestamptz;
create index on public.membres (derniere_activite desc);

-- Appelée par le serveur à chaque page ; n'écrit qu'une fois par 5 minutes.
create function public.noter_activite(p_user uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.membres
     set derniere_activite = now()
   where user_id = p_user
     and (derniere_activite is null or derniere_activite < now() - interval '5 minutes');
$$;
revoke execute on function public.noter_activite(uuid) from public, anon, authenticated;
grant execute on function public.noter_activite(uuid) to service_role;


-- ---------------------------------------------------------------------
-- 7. Actions de l'admin (serveur seulement, tout ou rien)
-- ---------------------------------------------------------------------

-- Activer : un paiement reçu (référence obligatoire) ouvre p_jours de plus,
-- à partir de la fin de la période en cours si elle n'est pas finie.
create function public.admin_activer(
  p_admin uuid,
  p_entreprise uuid,
  p_jours integer,
  p_reference text,
  p_fournisseur text,
  p_montant_centimes bigint,
  p_devise text default 'USD'
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_fin timestamptz;
  v_paiement uuid;
begin
  if p_admin is null or not exists (select 1 from public.admins ad where ad.user_id = p_admin) then
    raise exception 'Réservé à un admin d''Ecarto.' using errcode = '42501';
  end if;
  if p_jours is null or p_jours not between 1 and 366 then
    raise exception 'Durée invalide.' using errcode = '22023';
  end if;

  insert into public.abonnements (entreprise_id, statut, essai_fin)
  values (p_entreprise, 'essai', now()) on conflict (entreprise_id) do nothing;

  insert into public.paiements
    (entreprise_id, montant_centimes, devise, fournisseur, reference, jours, enregistre_par)
  values
    (p_entreprise, p_montant_centimes, p_devise, p_fournisseur, upper(trim(p_reference)), p_jours, p_admin)
  returning id into v_paiement;

  update public.abonnements
     set statut = 'actif',
         fin_periode = greatest(now(), coalesce(fin_periode, now())) + make_interval(days => p_jours),
         motif_suspension = null,
         modifie_le = now()
   where entreprise_id = p_entreprise
  returning fin_periode into v_fin;

  insert into public.journal_admin (admin_id, action, entreprise_id, cible, details)
  values (p_admin, 'activer', p_entreprise, 'abonnement',
          jsonb_build_object('jours', p_jours, 'reference', upper(trim(p_reference)),
                             'fournisseur', p_fournisseur, 'montant_centimes', p_montant_centimes,
                             'devise', p_devise, 'paiement', v_paiement, 'fin_periode', v_fin));
  return v_fin;
end;
$$;

-- Prolonger sans paiement (geste commercial, retard de paiement accepté).
create function public.admin_prolonger(p_admin uuid, p_entreprise uuid, p_jours integer, p_motif text)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  a public.abonnements;
  v_fin timestamptz;
begin
  if p_admin is null or not exists (select 1 from public.admins ad where ad.user_id = p_admin) then
    raise exception 'Réservé à un admin d''Ecarto.' using errcode = '42501';
  end if;
  if p_jours is null or p_jours not between 1 and 366 then
    raise exception 'Durée invalide.' using errcode = '22023';
  end if;
  select * into a from public.abonnements where entreprise_id = p_entreprise for update;
  if not found then
    raise exception 'Abonnement introuvable.' using errcode = 'P0002';
  end if;

  if a.statut = 'essai' then
    update public.abonnements
       set essai_fin = greatest(now(), essai_fin) + make_interval(days => p_jours), modifie_le = now()
     where entreprise_id = p_entreprise returning essai_fin into v_fin;
  elsif a.statut = 'actif' then
    update public.abonnements
       set fin_periode = greatest(now(), fin_periode) + make_interval(days => p_jours), modifie_le = now()
     where entreprise_id = p_entreprise returning fin_periode into v_fin;
  else
    raise exception 'Un abonnement suspendu se réactive avec un paiement.' using errcode = '22023';
  end if;

  insert into public.journal_admin (admin_id, action, entreprise_id, cible, details)
  values (p_admin, 'prolonger', p_entreprise, 'abonnement',
          jsonb_build_object('jours', p_jours, 'motif', p_motif, 'jusqu_au', v_fin));
  return v_fin;
end;
$$;

create function public.admin_changer_plan(p_admin uuid, p_entreprise uuid, p_plan text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_avant text;
begin
  if p_admin is null or not exists (select 1 from public.admins ad where ad.user_id = p_admin) then
    raise exception 'Réservé à un admin d''Ecarto.' using errcode = '42501';
  end if;
  select plan into v_avant from public.abonnements where entreprise_id = p_entreprise for update;
  if not found then
    raise exception 'Abonnement introuvable.' using errcode = 'P0002';
  end if;
  update public.abonnements set plan = p_plan, modifie_le = now() where entreprise_id = p_entreprise;
  insert into public.journal_admin (admin_id, action, entreprise_id, cible, details)
  values (p_admin, 'changer_plan', p_entreprise, 'abonnement',
          jsonb_build_object('avant', v_avant, 'apres', p_plan));
end;
$$;

create function public.admin_suspendre(p_admin uuid, p_entreprise uuid, p_motif text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_admin is null or not exists (select 1 from public.admins ad where ad.user_id = p_admin) then
    raise exception 'Réservé à un admin d''Ecarto.' using errcode = '42501';
  end if;
  if p_motif is null or length(trim(p_motif)) < 3 then
    raise exception 'Indiquez le motif de la suspension.' using errcode = '22023';
  end if;
  update public.abonnements
     set statut = 'suspendu', motif_suspension = trim(p_motif), modifie_le = now()
   where entreprise_id = p_entreprise;
  if not found then
    raise exception 'Abonnement introuvable.' using errcode = 'P0002';
  end if;
  insert into public.journal_admin (admin_id, action, entreprise_id, cible, details)
  values (p_admin, 'suspendre', p_entreprise, 'abonnement', jsonb_build_object('motif', trim(p_motif)));
end;
$$;

revoke execute on function public.admin_activer(uuid, uuid, integer, text, text, bigint, text)
  from public, anon, authenticated;
revoke execute on function public.admin_prolonger(uuid, uuid, integer, text) from public, anon, authenticated;
revoke execute on function public.admin_changer_plan(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.admin_suspendre(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_activer(uuid, uuid, integer, text, text, bigint, text) to service_role;
grant execute on function public.admin_prolonger(uuid, uuid, integer, text) to service_role;
grant execute on function public.admin_changer_plan(uuid, uuid, text) to service_role;
grant execute on function public.admin_suspendre(uuid, uuid, text) to service_role;
