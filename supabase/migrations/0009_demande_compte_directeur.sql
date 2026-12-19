-- =====================================================================
-- 0009_demande_compte_directeur.sql · Mot de passe choisi à l'inscription
--
-- Le directeur général choisit son mot de passe dès la demande
-- d'inscription. Ecarto ne l'enregistre jamais : le serveur crée tout de
-- suite son compte Auth (Supabase garde le mot de passe chiffré), mais
-- BLOQUÉ (banni) tant que l'équipe Ecarto n'a pas accepté la demande.
--   - Acceptation : le compte est débloqué et rattaché à l'entreprise.
--   - Refus : le compte est supprimé.
-- La demande garde l'identifiant de ce compte (dg_user_id).
-- =====================================================================

alter table public.demandes_inscription
  add column dg_user_id uuid unique references auth.users(id) on delete set null;
comment on column public.demandes_inscription.dg_user_id is
  'Compte Auth du directeur, créé bloqué au dépôt de la demande. Débloqué à l''acceptation, supprimé au refus.';


-- accepter_demande : même travail que dans 0008, avec une garde de plus :
-- si la demande porte déjà le compte du directeur, c'est celui-là et pas
-- un autre qui devient directeur général.
create or replace function public.accepter_demande(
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
  if d.dg_user_id is not null and d.dg_user_id <> p_dg_user_id then
    raise exception 'Le compte ne correspond pas à celui de la demande.' using errcode = '42501';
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
