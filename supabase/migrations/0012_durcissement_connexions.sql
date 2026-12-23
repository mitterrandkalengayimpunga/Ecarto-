-- =====================================================================
-- 0012 · Durcissement des connexions (revue de sécurité)
--
-- 1. Pompistes : la vérification du blocage et le comptage de l'essai se
--    font désormais en UNE opération verrouillée (tenter_connexion). Avant,
--    des requêtes envoyées en même temps passaient toutes le contrôle avant
--    que le premier échec soit noté.
-- 2. Blocage plus court au-delà de 10 échecs (1 h au lieu de 24 h) : un
--    tiers qui connaît un matricule ne peut plus empêcher un pompiste de
--    travailler toute une journée. La force brute reste hors de portée
--    (5 essais par quart d'heure, puis 1 par heure, pour un million de codes).
-- 3. Limite d'essais par adresse IP (connexion bureau, pompistes,
--    inscription). L'adresse n'est jamais stockée en clair : le serveur
--    n'envoie qu'une empreinte SHA-256.
-- Tout est réservé au serveur (clé secrète) : ni anon ni authenticated.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1 et 2. Essai de connexion d'un pompiste, compté avant la tentative.
-- Renvoie faux si l'identifiant est bloqué (l'essai n'est alors pas compté).
-- Un succès appelle ensuite noter_connexion(..., true), qui efface le compteur.
-- ---------------------------------------------------------------------
create function public.tenter_connexion(p_identifiant text)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  v public.connexions_echouees;
begin
  insert into public.connexions_echouees (identifiant) values (p_identifiant)
  on conflict (identifiant) do nothing;

  -- Le verrou de ligne fait passer les essais simultanés l'un après l'autre.
  select * into v from public.connexions_echouees where identifiant = p_identifiant for update;

  if v.bloque_jusqua > now() then
    return false;
  end if;

  update public.connexions_echouees
     set echecs = v.echecs + 1,
         maj = now(),
         bloque_jusqua = case
           when v.echecs + 1 >= 10 then now() + interval '1 hour'
           when v.echecs + 1 >= 5 then now() + interval '15 minutes'
           else null
         end
   where identifiant = p_identifiant;
  return true;
end;
$$;

revoke all on function public.tenter_connexion(text) from public, anon, authenticated;
grant execute on function public.tenter_connexion(text) to service_role;

-- ---------------------------------------------------------------------
-- 3. Essais par adresse IP (empreinte), sur une fenêtre glissante.
-- ---------------------------------------------------------------------
create table public.essais_ip (
  id bigint generated always as identity primary key,
  cle text not null check (length(cle) between 8 and 120), -- « action:empreinte »
  le timestamptz not null default now()
);
create index essais_ip_cle_le on public.essais_ip (cle, le);
comment on table public.essais_ip is
  'Essais par empreinte d''adresse IP (connexion, inscription). Serveur seulement, purgé après 1 jour.';

alter table public.essais_ip enable row level security;
create policy essais_ip_lecture on public.essais_ip for select to authenticated using (false);
create policy essais_ip_ajout on public.essais_ip for insert to authenticated with check (false);
create policy essais_ip_modification on public.essais_ip for update to authenticated
  using (false) with check (false);
create policy essais_ip_suppression on public.essais_ip for delete to authenticated using (false);
revoke all on public.essais_ip from anon, authenticated;

-- Note un essai et renvoie vrai s'il reste sous la limite (p_max essais
-- sur les p_minutes dernières minutes, celui-ci compris).
create function public.essai_ip_autorise(p_cle text, p_max integer, p_minutes integer)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  n integer;
begin
  if p_max < 1 or p_minutes < 1 or p_minutes > 1440 then
    raise exception 'Limite invalide.';
  end if;
  -- Ménage léger : rien n'est gardé plus d'un jour.
  delete from public.essais_ip where le < now() - interval '1 day';
  insert into public.essais_ip (cle) values (p_cle);
  select count(*) into n from public.essais_ip
   where cle = p_cle and le > now() - make_interval(mins => p_minutes);
  return n <= p_max;
end;
$$;

revoke all on function public.essai_ip_autorise(text, integer, integer) from public, anon, authenticated;
grant execute on function public.essai_ip_autorise(text, integer, integer) to service_role;
grant select, insert, delete on public.essais_ip to service_role;
