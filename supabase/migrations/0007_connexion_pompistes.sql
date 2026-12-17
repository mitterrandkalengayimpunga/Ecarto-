-- =====================================================================
-- 0007_connexion_pompistes.sql · Connexion des pompistes sans e-mail
--
-- Le pompiste se connecte avec : le code de son entreprise (6 caractères,
-- sur le lien ou l'affiche de la station), son matricule et son code
-- personnel à 6 chiffres. Côté Supabase Auth, son compte a une adresse
-- technique construite à partir du code entreprise et du matricule ; elle
-- ne reçoit jamais de courrier.
--
-- Un code à 6 chiffres est court : la protection vient du blocage après
-- plusieurs échecs (table connexions_echouees), tenue par le serveur seul.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Code de connexion de l'entreprise
-- Il entre dans l'adresse technique des comptes : il ne change jamais,
-- pas plus que le matricule d'un membre.
-- ---------------------------------------------------------------------

alter table public.entreprises add column code_connexion text;
update public.entreprises
  set code_connexion = upper(substr(md5(gen_random_uuid()::text), 1, 6));
alter table public.entreprises
  alter column code_connexion set not null,
  alter column code_connexion set default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  add constraint entreprises_code_connexion_format check (code_connexion ~ '^[0-9A-F]{6}$'),
  add constraint entreprises_code_connexion_unique unique (code_connexion);
comment on column public.entreprises.code_connexion is
  'Code à 6 caractères que les pompistes saisissent pour se connecter. Ne change jamais.';

create function prive.identifiants_fixes()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_table_name = 'entreprises' then
    if new.code_connexion is distinct from old.code_connexion then
      raise exception 'Le code de connexion de l''entreprise ne change pas.';
    end if;
  else
    if new.matricule is distinct from old.matricule then
      raise exception 'Le matricule d''un membre ne change pas.';
    end if;
  end if;
  return new;
end;
$$;
create trigger c_identifiants_fixes before update on public.entreprises
  for each row execute function prive.identifiants_fixes();
create trigger c_identifiants_fixes before update on public.membres
  for each row execute function prive.identifiants_fixes();


-- ---------------------------------------------------------------------
-- 2. Blocage après des échecs de connexion
-- 5 échecs : 15 minutes de blocage. 10 échecs et plus : 24 heures.
-- Une connexion réussie ou un nouveau code donné par la direction efface
-- le compteur. Personne d'autre que le serveur n'y touche.
-- ---------------------------------------------------------------------

create table public.connexions_echouees (
  identifiant text primary key check (length(identifiant) between 3 and 60),
  echecs integer not null default 0 check (echecs >= 0),
  bloque_jusqua timestamptz,
  maj timestamptz not null default now()
);
comment on table public.connexions_echouees is
  'Compteur d''échecs de connexion des pompistes (code entreprise:matricule). Serveur seulement.';

alter table public.connexions_echouees enable row level security;
create policy echecs_lecture on public.connexions_echouees for select to authenticated using (false);
create policy echecs_ajout on public.connexions_echouees for insert to authenticated with check (false);
create policy echecs_modification on public.connexions_echouees for update to authenticated
  using (false) with check (false);
create policy echecs_suppression on public.connexions_echouees for delete to authenticated using (false);
revoke all on public.connexions_echouees from anon, authenticated;

-- Vrai si l'identifiant peut tenter une connexion maintenant.
create function public.connexion_autorisee(p_identifiant text)
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select not exists (
    select 1 from public.connexions_echouees
    where identifiant = p_identifiant and bloque_jusqua > now())
$$;

-- Note le résultat d'une tentative.
create function public.noter_connexion(p_identifiant text, p_reussie boolean)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if p_reussie then
    delete from public.connexions_echouees where identifiant = p_identifiant;
    return;
  end if;
  insert into public.connexions_echouees as c (identifiant, echecs, maj)
  values (p_identifiant, 1, now())
  on conflict (identifiant) do update
    set echecs = c.echecs + 1,
        maj = now(),
        bloque_jusqua = case
          when c.echecs + 1 >= 10 then now() + interval '24 hours'
          when c.echecs + 1 >= 5 then now() + interval '15 minutes'
          else c.bloque_jusqua
        end;
end;
$$;

revoke all on function public.connexion_autorisee(text) from public, anon, authenticated;
revoke all on function public.noter_connexion(text, boolean) from public, anon, authenticated;
grant execute on function public.connexion_autorisee(text) to service_role;
grant execute on function public.noter_connexion(text, boolean) to service_role;
grant select, insert, update, delete on public.connexions_echouees to service_role;
