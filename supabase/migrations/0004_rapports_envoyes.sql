-- =====================================================================
-- 0004_rapports_envoyes.sql · Envoi du rapport du soir par e-mail
--
-- Chaque soir, une tâche planifiée (Vercel) envoie à la direction de chaque
-- entreprise le rapport de la journée. Cette table garde la trace de chaque
-- envoi et empêche d'envoyer deux fois le même rapport (une tâche planifiée
-- peut être relancée).
-- =====================================================================

create table public.rapports_envoyes (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references public.entreprises(id) on delete restrict,
  date_rapport date not null,
  statut text not null default 'en_cours' check (statut in ('en_cours', 'envoye', 'echec')),
  destinataires text[] not null default '{}',
  erreur text,
  cree_le timestamptz not null default now(),
  envoye_le timestamptz,
  unique (entreprise_id, date_rapport)
);
comment on table public.rapports_envoyes is 'Trace des rapports du soir envoyés par e-mail. Écrite seulement par le serveur.';

alter table public.rapports_envoyes enable row level security;

-- La direction voit l'historique des envois de son entreprise. Personne
-- n'écrit depuis l'application : seul le serveur (clé secrète) écrit.
create policy rapports_lecture on public.rapports_envoyes for select to authenticated
  using (prive.est_direction(entreprise_id));
create policy rapports_ajout on public.rapports_envoyes for insert to authenticated
  with check (false);
create policy rapports_modification on public.rapports_envoyes for update to authenticated
  using (false) with check (false);
create policy rapports_suppression on public.rapports_envoyes for delete to authenticated
  using (false);

revoke all on public.rapports_envoyes from anon;
revoke insert, update, delete, truncate, references, trigger on public.rapports_envoyes from authenticated;
grant select on public.rapports_envoyes to authenticated;

-- Réserve l'envoi d'un rapport. Rend l'identifiant de la réservation, ou
-- null si ce rapport est déjà envoyé ou en cours d'envoi. Un envoi en échec,
-- ou resté « en cours » plus d'une heure (serveur arrêté), peut être retenté.
create function public.reserver_rapport(p_entreprise uuid, p_date date)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  insert into public.rapports_envoyes (entreprise_id, date_rapport)
  values (p_entreprise, p_date)
  on conflict (entreprise_id, date_rapport) do update
    set statut = 'en_cours', erreur = null, cree_le = now()
    where public.rapports_envoyes.statut = 'echec'
       or (public.rapports_envoyes.statut = 'en_cours'
           and public.rapports_envoyes.cree_le < now() - interval '1 hour')
  returning id
$$;

revoke execute on function public.reserver_rapport(uuid, date) from public, anon, authenticated;
grant execute on function public.reserver_rapport(uuid, date) to service_role;
