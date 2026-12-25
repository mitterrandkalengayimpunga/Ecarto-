-- =====================================================================
-- 0013 · Messages du formulaire de contact (page publique /contact)
-- Écrits et lus par le serveur seul (clé secrète) : aucun visiteur ni
-- client ne lit ou ne modifie cette table. L'équipe Ecarto les lit dans
-- /administration.
-- =====================================================================

create table public.messages_contact (
  id uuid primary key default gen_random_uuid(),
  recu_le timestamptz not null default now(),
  nom text not null check (length(nom) between 2 and 120),
  entreprise text check (length(entreprise) <= 160),
  telephone text check (length(telephone) <= 30),
  email text check (length(email) <= 254),
  sujet text not null check (sujet in ('demo', 'tarifs', 'assistance', 'partenariat', 'autre')),
  message text not null check (length(message) between 10 and 2000),
  traite boolean not null default false,
  -- Au moins un moyen de répondre.
  check (coalesce(telephone, '') <> '' or coalesce(email, '') <> '')
);
create index messages_contact_recu on public.messages_contact (traite, recu_le desc);
comment on table public.messages_contact is
  'Messages du formulaire de contact public. Serveur seulement (clé secrète).';

alter table public.messages_contact enable row level security;
create policy messages_contact_lecture on public.messages_contact for select to authenticated using (false);
create policy messages_contact_ajout on public.messages_contact for insert to authenticated with check (false);
create policy messages_contact_modification on public.messages_contact for update to authenticated
  using (false) with check (false);
create policy messages_contact_suppression on public.messages_contact for delete to authenticated using (false);
revoke all on public.messages_contact from anon, authenticated;
