-- 0014 · Vérification de l'e-mail de l'entreprise à l'inscription.
--
-- Après une demande, le serveur envoie un lien signé à l'e-mail de
-- l'entreprise. Quand elle clique puis confirme, la date est notée ici.
-- La table reste fermée (serveur seul, clé secrète) : aucune policy ne change.
-- Le lien ne remplace pas la vérification par appel avant d'accepter :
-- il prouve seulement que l'adresse existe et que l'entreprise la lit.

alter table public.demandes_inscription
  add column email_verifie_le timestamptz;

comment on column public.demandes_inscription.email_verifie_le is
  'Date à laquelle l''entreprise a confirmé son e-mail par le lien reçu (null : pas encore).';
