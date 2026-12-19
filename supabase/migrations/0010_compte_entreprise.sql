-- =====================================================================
-- 0010_compte_entreprise.sql · Le compte de connexion est celui de
-- l'entreprise
--
-- À l'inscription, l'entreprise se connecte avec SON e-mail professionnel
-- (demandes_inscription.email) et le mot de passe choisi. Le compte créé
-- (dg_user_id, bloqué jusqu'à la validation) porte cet e-mail.
-- L'e-mail du directeur général devient un simple contact, facultatif.
-- =====================================================================

alter table public.demandes_inscription alter column dg_email drop not null;

comment on column public.demandes_inscription.email is
  'E-mail professionnel de l''entreprise : identifiant de connexion du compte de l''entreprise.';
comment on column public.demandes_inscription.dg_email is
  'E-mail de contact du directeur général (facultatif, ne sert pas à la connexion).';
comment on column public.demandes_inscription.dg_user_id is
  'Compte Auth de l''entreprise (e-mail de l''entreprise), créé bloqué au dépôt. Débloqué à l''acceptation (rôle directeur_general), supprimé au refus.';
